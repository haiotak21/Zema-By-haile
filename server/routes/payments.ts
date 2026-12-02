import express, { Router } from 'express';
import { prisma } from '../db';
import { h, publicBaseUrl } from '../http';
import { authenticateJWT, loadUser, requireVerifiedEmail } from '../auth/middleware';
import { toPublicUser } from '../users';
import { audit } from '../audit';
import { notify } from '../notifications';
import { settleTip, TIP_PREFIX } from '../tips';
import { isChapaConfigured, newTxRef, initializeChapaPayment, verifyChapaPayment, isValidChapaSignature } from '../payments/chapa';

export const paymentsRouter = Router();

const DAY = 86400_000;

/** Plans and prices (ETB). Prices can be changed with env vars without a deploy of new code. */
export function getPlans() {
  return {
    pro_monthly: { id: 'pro_monthly', name: 'Zema Pro (Monthly)', amount: Number(process.env.PRO_MONTHLY_ETB || 450), currency: 'ETB', durationDays: 30 },
    pro_yearly: { id: 'pro_yearly', name: 'Zema Pro (Yearly)', amount: Number(process.env.PRO_YEARLY_ETB || 4050), currency: 'ETB', durationDays: 365 },
  } as const;
}
export type PlanId = keyof ReturnType<typeof getPlans>;


/**
 * Verifies a payment with Chapa and, if it is genuinely paid for the right amount, grants Pro.
 * Idempotent: calling it again (webhook + callback + client poll) never extends Pro twice.
 */
export async function settlePayment(txRef: string): Promise<{ status: string; reason?: string }> {
  if (txRef.startsWith(TIP_PREFIX)) return settleTip(txRef); // same callback and webhook, separate records
  const payment = await prisma.payment.findUnique({ where: { txRef } });
  if (!payment) return { status: 'not_found' };
  if (payment.status === 'success') return { status: 'success' };

  const v = await verifyChapaPayment(txRef);
  if (!v.paid) return { status: 'pending', reason: 'Payment not completed yet' };
  if (v.currency !== payment.currency || !(v.amount >= payment.amount)) {
    await prisma.payment.update({ where: { id: payment.id }, data: { status: 'failed', providerRef: v.reference } });
    await audit(payment.userId ?? 'deleted-user', 'PAYMENT_AMOUNT_MISMATCH', payment.id, { expected: payment.amount, got: v.amount, currency: v.currency });
    return { status: 'failed', reason: 'Amount or currency mismatch' };
  }

  const plan = getPlans()[payment.plan as PlanId];
  const durationMs = (plan?.durationDays ?? 30) * DAY;

  // Conditional update inside a transaction = only one concurrent caller can settle it.
  const settled = await prisma.$transaction(async (tx) => {
    const claimed = await tx.payment.updateMany({
      where: { id: payment.id, status: { not: 'success' } },
      data: { status: 'success', verifiedAt: new Date(), providerRef: v.reference },
    });
    if (claimed.count === 0) return false;
    // The account may have been deleted after checkout: record the money, there's no one to grant Pro to.
    if (!payment.userId) return true;
    const user = await tx.user.findUnique({ where: { id: payment.userId } });
    if (!user) return true;
    const base = user.proExpiresAt && user.proExpiresAt.getTime() > Date.now() ? user.proExpiresAt.getTime() : Date.now();
    await tx.user.update({ where: { id: user.id }, data: { proExpiresAt: new Date(base + durationMs) } });
    return true;
  });
  if (settled) {
    await audit(payment.userId ?? 'deleted-user', 'PRO_SUBSCRIPTION_PAID', payment.id, { plan: payment.plan, amount: payment.amount });
    await notify(payment.userId, {
      type: 'pro_activated',
      title: 'Welcome to Zema Pro!',
      body: `Your ${plan?.name || 'Pro plan'} payment of ${payment.amount} ETB was confirmed. Thank you for supporting Ethiopian artists.`,
      link: '/settings',
      refId: payment.id,
    });
  }
  return { status: 'success' };
}

paymentsRouter.get('/api/payments/plans', (_req, res) => {
  res.json({ configured: isChapaConfigured(), plans: Object.values(getPlans()) });
});

paymentsRouter.post(
  '/api/payments/checkout',
  authenticateJWT,
  loadUser,
  requireVerifiedEmail,
  h(async (req, res) => {
    if (!isChapaConfigured()) {
      return res.status(503).json({ error: 'Payments are not available yet. Please try again later.', code: 'PAYMENTS_NOT_CONFIGURED' });
    }
    const plan = getPlans()[req.body?.plan as PlanId];
    if (!plan) return res.status(400).json({ error: 'Unknown plan' });

    const user = req.dbUser!;
    // Chapa needs a real email; phone-only accounts get a stable placeholder on our domain.
    const email = user.email.endsWith('@phone.zema.et') ? `user-${user.id.slice(0, 8)}@zema.et` : user.email;
    const [firstName, ...rest] = user.name.trim().split(/\s+/);
    const txRef = newTxRef('zema-');
    const base = publicBaseUrl(req);

    const payment = await prisma.payment.create({
      data: { userId: user.id, txRef, plan: plan.id, amount: plan.amount, currency: plan.currency, status: 'pending' },
    });

    let checkoutUrl: string;
    try {
      checkoutUrl = await initializeChapaPayment({
        amount: plan.amount,
        currency: plan.currency,
        email,
        firstName: firstName || 'Zema',
        lastName: rest.join(' ') || 'User',
        txRef,
        callbackUrl: `${base}/api/payments/chapa/callback`,
        returnUrl: `${base}/?payment=${encodeURIComponent(txRef)}`,
        title: 'Zema Pro',
        description: plan.name,
      });
    } catch (err) {
      console.error('❌ [PAYMENTS] initialize failed:', (err as Error).message);
      await prisma.payment.update({ where: { id: payment.id }, data: { status: 'failed' } });
      return res.status(502).json({ error: 'Could not start the payment. Please try again.' });
    }
    await prisma.payment.update({ where: { id: payment.id }, data: { checkoutUrl } });
    res.status(201).json({ txRef, checkoutUrl });
  })
);

// The app calls this after Chapa redirects the user back (return_url) to confirm and refresh Pro status.
paymentsRouter.post(
  '/api/payments/verify/:txRef',
  authenticateJWT,
  loadUser,
  h(async (req, res) => {
    const payment = await prisma.payment.findUnique({ where: { txRef: req.params.txRef } });
    if (!payment || payment.userId !== req.user!.id) return res.status(404).json({ error: 'Payment not found' });
    if (!isChapaConfigured()) return res.status(503).json({ error: 'Payments are not available' });
    const result = await settlePayment(payment.txRef);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
    res.json({ ...result, user: toPublicUser(user) });
  })
);

paymentsRouter.get(
  '/api/payments/history',
  authenticateJWT,
  h(async (req, res) => {
    const rows = await prisma.payment.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      select: { txRef: true, plan: true, amount: true, currency: true, status: true, createdAt: true, verifiedAt: true },
      take: 50,
    });
    res.json(rows);
  })
);

// Chapa server-to-server callback (GET with ?trx_ref=…). We ignore its claims and re-verify.
paymentsRouter.get(
  '/api/payments/chapa/callback',
  h(async (req, res) => {
    const txRef = String(req.query.merchant_reference || req.query.trx_ref || req.query.tx_ref || '');
    if (!txRef || !isChapaConfigured()) return res.status(400).json({ error: 'Invalid callback' });
    const result = await settlePayment(txRef);
    res.json({ received: true, status: result.status });
  })
);

// Chapa webhook. Raw body is needed for the optional signature check; we re-verify with the API regardless.
paymentsRouter.post(
  '/api/payments/chapa/webhook',
  express.raw({ type: '*/*', limit: '100kb' }),
  h(async (req, res) => {
    const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.from('');
    const sigOk = await isValidChapaSignature(raw, [
      req.get('x-chapa-signature') || undefined,
      req.get('chapa-signature') || undefined,
    ]);
    if (!sigOk) return res.status(401).json({ error: 'Invalid signature' });
    let body: any = {};
    try {
      body = JSON.parse(raw.toString('utf8') || '{}');
    } catch {
      return res.status(400).json({ error: 'Invalid JSON' });
    }
    const txRef = String(body.merchant_reference || body.tx_ref || body.trx_ref || '');
    if (!txRef || !isChapaConfigured()) return res.status(400).json({ error: 'Missing tx_ref' });
    const result = await settlePayment(txRef);
    res.json({ received: true, status: result.status });
  })
);
