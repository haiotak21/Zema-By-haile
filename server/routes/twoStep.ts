// Staff turn two-step login on or off here. Sign-in itself checks it in routes/auth.ts.
import { Router } from 'express';
import { prisma } from '../db';
import { h, createRateLimiter } from '../http';
import { requireRole } from '../auth/middleware';
import { issueSession } from '../auth/tokens';
import { verifyPassword } from '../passwords';
import { audit } from '../audit';
import { checkSecondStep, hashRecovery, matchTotp, newRecoveryCodes, newTotpSecret, openSecret, sealSecret } from '../totp';

export const twoStepRouter = Router();
const staff = requireRole('admin', 'superadmin');
const limiter = createRateLimiter({ windowMs: 15 * 60_000, max: 15, key: (req) => `2step|${req.user?.id || req.ip}`, message: 'Too many attempts. Please wait 15 minutes and try again.' });

twoStepRouter.get('/api/auth/two-step', staff, (req, res) => {
  const u = req.dbUser!;
  res.json({ enabled: Boolean(u.totpEnabledAt), recoveryCodesLeft: u.totpEnabledAt ? u.totpRecoveryHashes.length : 0, needsPassword: Boolean(u.passwordHash) });
});

// Step 1: a new secret to scan. Nothing changes at sign-in until a code from it is confirmed.
twoStepRouter.post(
  '/api/auth/two-step/setup',
  staff,
  limiter,
  h(async (req, res) => {
    const u = req.dbUser!;
    if (u.totpEnabledAt) return res.status(409).json({ error: 'Two-step login is already on.' });
    if (u.passwordHash && !(await verifyPassword(String(req.body?.password || ''), u.passwordHash))) return res.status(401).json({ error: 'Password is incorrect' });
    const secret = newTotpSecret();
    await prisma.user.update({ where: { id: u.id }, data: { totpSecret: sealSecret(secret) } });
    res.json({ secret, otpauthUrl: `otpauth://totp/${encodeURIComponent(`Zema:${u.email}`)}?secret=${secret}&issuer=Zema&algorithm=SHA1&digits=6&period=30` });
  })
);

// Step 2: prove the app works, then show the recovery codes once. Other devices are signed out.
twoStepRouter.post(
  '/api/auth/two-step/enable',
  staff,
  limiter,
  h(async (req, res) => {
    const u = req.dbUser!;
    if (u.totpEnabledAt) return res.status(409).json({ error: 'Two-step login is already on.' });
    const secret = u.totpSecret ? openSecret(u.totpSecret) : null;
    if (!secret) return res.status(400).json({ error: 'Start the setup again.' });
    const step = matchTotp(secret, String(req.body?.code || '').replace(/\s/g, ''));
    if (step === null) return res.status(400).json({ error: "That code isn't right. Check that your phone's clock is automatic and try the newest code." });
    const codes = newRecoveryCodes();
    const updated = await prisma.user.update({
      where: { id: u.id },
      data: { totpEnabledAt: new Date(), totpLastStep: step, totpRecoveryHashes: codes.map(hashRecovery), tokenVersion: { increment: 1 } },
    });
    issueSession(res, updated);
    await audit(u.id, 'TWO_STEP_ENABLED', u.id);
    res.json({ success: true, recoveryCodes: codes });
  })
);

const off = { totpSecret: null, totpEnabledAt: null, totpLastStep: 0, totpRecoveryHashes: [] as string[] };

twoStepRouter.post(
  '/api/auth/two-step/disable',
  staff,
  limiter,
  h(async (req, res) => {
    const u = req.dbUser!;
    if (!u.totpEnabledAt) return res.status(409).json({ error: 'Two-step login is already off.' });
    if (u.passwordHash && !(await verifyPassword(String(req.body?.password || ''), u.passwordHash))) return res.status(401).json({ error: 'Password is incorrect' });
    if ((await checkSecondStep(u, req.body?.code)) !== 'ok') return res.status(401).json({ error: 'Enter a current code or a recovery code.' });
    await prisma.user.update({ where: { id: u.id }, data: off });
    await audit(u.id, 'TWO_STEP_DISABLED', u.id);
    res.json({ success: true });
  })
);

// A colleague lost their phone and recovery codes: the superadmin can turn it off for them.
twoStepRouter.post(
  '/api/admin/users/:id/reset-two-step',
  requireRole('superadmin'),
  h(async (req, res) => {
    if (req.params.id === req.user!.id) return res.status(400).json({ error: 'Turn off your own two-step login under Security.' });
    const r = await prisma.user.updateMany({ where: { id: req.params.id, totpEnabledAt: { not: null } }, data: { ...off, tokenVersion: { increment: 1 } } });
    if (r.count === 0) return res.status(404).json({ error: 'This account does not use two-step login.' });
    await audit(req.user!.id, 'TWO_STEP_RESET_BY_ADMIN', req.params.id);
    res.json({ success: true });
  })
);
