// Tip an artist: listeners pay through Chapa; the superadmin sends the collected tips on to the artist.
import { Router } from 'express';
import nodeCrypto from 'node:crypto';
import { prisma } from '../db';
import { h, str, createRateLimiter, publicBaseUrl, isStringList } from '../http';
import { authenticateJWT, loadUser, requireRole, requireVerifiedEmail } from '../auth/middleware';
import { audit } from '../audit';
import { notifyArtist } from '../notifications';
import { isChapaConfigured, initializeChapaPayment } from '../payments/chapa';
import { settleTip, TIP_MAX, TIP_MIN, TIP_PREFIX } from '../tips';
import { artistForUser } from './catalog';

export const tipsRouter = Router();
const superadmin = requireRole('superadmin');

const tipLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 20,
  key: (req) => `tip|${req.user?.id || req.ip}`,
  message: 'Too many tips started. Please wait an hour and try again.',
});

/** Only artists with their own Zema account can be tipped: otherwise there is nobody to pay. */
tipsRouter.get(
  '/api/artists/:id/tip-info',
  h(async (req, res) => {
    const a = await prisma.artist.findUnique({ where: { id: req.params.id }, select: { userId: true } });
    res.json({ available: Boolean(a?.userId) && isChapaConfigured(), min: TIP_MIN, max: TIP_MAX, currency: 'ETB' });
  })
);

tipsRouter.post(
  '/api/artists/:id/tip',
  authenticateJWT,
  loadUser,
  requireVerifiedEmail,
  tipLimiter,
  h(async (req, res) => {
    if (!isChapaConfigured()) return res.status(503).json({ error: 'Tips are not available yet. Please try again later.', code: 'PAYMENTS_NOT_CONFIGURED' });
    const amount = Number(req.body?.amount);
    if (!Number.isInteger(amount) || amount < TIP_MIN || amount > TIP_MAX) {
      return res.status(400).json({ error: `Choose a whole amount from ${TIP_MIN} to ${TIP_MAX.toLocaleString('en')} ETB.` });
    }
    const artist = await prisma.artist.findUnique({ where: { id: req.params.id } });
    if (!artist) return res.status(404).json({ error: 'Artist not found' });
    if (!artist.userId) return res.status(409).json({ error: "This artist doesn't have a Zema account yet, so they can't receive tips." });
    if (artist.userId === req.user!.id) return res.status(400).json({ error: "You can't tip yourself." });

    const user = req.dbUser!;
    const txRef = `${TIP_PREFIX}${nodeCrypto.randomUUID()}`;
    const base = publicBaseUrl(req);
    const [firstName, ...rest] = user.name.trim().split(/\s+/);
    const tip = await prisma.tip.create({ data: { artistId: artist.id, userId: user.id, txRef, amount, message: str(req.body?.message, 200) } });
    try {
      const checkoutUrl = await initializeChapaPayment({
        amount,
        currency: 'ETB',
        email: user.email.endsWith('@phone.zema.et') ? `user-${user.id.slice(0, 8)}@zema.et` : user.email,
        firstName: firstName || 'Zema',
        lastName: rest.join(' ') || 'User',
        txRef,
        callbackUrl: `${base}/api/payments/chapa/callback`,
        returnUrl: `${base}/artist/${artist.id}?tip=${encodeURIComponent(txRef)}`,
        title: 'Zema tip',
        description: `Tip for ${artist.stageName}`,
      });
      res.status(201).json({ txRef, checkoutUrl });
    } catch (err) {
      console.error('❌ [TIPS] initialize failed:', (err as Error).message);
      await prisma.tip.update({ where: { id: tip.id }, data: { status: 'failed' } });
      res.status(502).json({ error: 'Could not start the payment. Please try again.' });
    }
  })
);

tipsRouter.post(
  '/api/tips/verify/:txRef',
  authenticateJWT,
  h(async (req, res) => {
    const tip = await prisma.tip.findUnique({ where: { txRef: req.params.txRef }, include: { artist: { select: { stageName: true } } } });
    if (!tip || tip.userId !== req.user!.id) return res.status(404).json({ error: 'Tip not found' });
    if (!isChapaConfigured()) return res.status(503).json({ error: 'Payments are not available' });
    res.json({ ...(await settleTip(tip.txRef)), amount: tip.amount, artistName: tip.artist.stageName });
  })
);

// The artist's own tips. Who sent them stays private; the message is shown.
tipsRouter.get(
  '/api/artist/tips',
  requireRole('artist', 'admin', 'superadmin'),
  h(async (req, res) => {
    const artist = await artistForUser(req.user!.id);
    if (!artist) return res.json({ tips: [], totalEtb: 0, waitingEtb: 0 });
    const where = { artistId: artist.id, status: 'success' };
    const [tips, total, waiting] = await Promise.all([
      prisma.tip.findMany({ where, orderBy: { verifiedAt: 'desc' }, take: 50, select: { id: true, amount: true, message: true, verifiedAt: true, paidOutAt: true, payoutReference: true } }),
      prisma.tip.aggregate({ where, _sum: { amount: true } }),
      prisma.tip.aggregate({ where: { ...where, paidOutAt: null }, _sum: { amount: true } }),
    ]);
    res.json({ tips, totalEtb: total._sum.amount ?? 0, waitingEtb: waiting._sum.amount ?? 0 });
  })
);

tipsRouter.get(
  '/api/admin/tips',
  superadmin,
  h(async (_req, res) => {
    const tips = await prisma.tip.findMany({
      where: { status: 'success', paidOutAt: null },
      orderBy: { verifiedAt: 'asc' },
      include: { artist: { select: { id: true, stageName: true, payoutMethod: true } } },
    });
    const groups = new Map<string, { artistId: string; stageName: string; totalEtb: number; tipIds: string[]; payoutMethod: unknown }>();
    for (const t of tips) {
      const m = t.artist.payoutMethod;
      const g = groups.get(t.artistId) ?? {
        artistId: t.artistId,
        stageName: t.artist.stageName,
        totalEtb: 0,
        tipIds: [],
        payoutMethod: m && {
          method: m.method,
          accountHolderName: m.accountHolderName,
          bankName: m.bankName,
          accountNumber: m.accountNumber,
          phone: m.phone,
          changedRecently: Date.now() - m.updatedAt.getTime() < 7 * 86400_000,
        },
      };
      g.totalEtb += t.amount;
      g.tipIds.push(t.id);
      groups.set(t.artistId, g);
    }
    res.json([...groups.values()].sort((a, b) => b.totalEtb - a.totalEtb));
  })
);

// Marks exactly the tips that were on screen, so one that arrives meanwhile isn't lost.
tipsRouter.post(
  '/api/admin/tips/:artistId/paid',
  superadmin,
  h(async (req, res) => {
    const reference = str(req.body?.reference, 200);
    const tipIds = req.body?.tipIds;
    if (!reference) return res.status(400).json({ error: 'Enter the bank or telebirr transfer reference.' });
    if (!isStringList(tipIds, 10_000) || tipIds.length === 0) return res.status(400).json({ error: 'No tips selected.' });
    const unpaid = { id: { in: tipIds }, artistId: req.params.artistId, status: 'success', paidOutAt: null };
    const paid = await prisma.$transaction(async (tx) => {
      const sum = await tx.tip.aggregate({ where: unpaid, _sum: { amount: true }, _count: true });
      if (sum._count !== new Set(tipIds).size) return null;
      const u = await tx.tip.updateMany({ where: unpaid, data: { paidOutAt: new Date(), paidOutBy: req.user!.id, payoutReference: reference } });
      if (u.count !== sum._count) throw new Error('Tips changed while being marked as paid');
      return sum._sum.amount ?? 0;
    });
    if (paid === null) return res.status(409).json({ error: 'Some of these tips were already paid. Refresh the page.' });
    await audit(req.user!.id, 'MARK_TIPS_PAID', req.params.artistId, { amount: paid, count: tipIds.length, reference });
    await notifyArtist(req.params.artistId, { type: 'tips_paid', title: `Tips sent: ${paid} ETB`, body: `Transfer reference: ${reference}.`, link: '/studio' });
    res.json({ success: true, amount: paid });
  })
);
