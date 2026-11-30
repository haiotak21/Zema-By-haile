// Royalty statements: superadmins close months and record payouts; artists see their own earnings.
import { Router } from 'express';
import { prisma } from '../db';
import { h, str, createRateLimiter, publicBaseUrl } from '../http';
import { requireRole, isStaff, authenticateJWT, loadUser } from '../auth/middleware';
import { audit } from '../audit';
import { notifyArtist } from '../notifications';
import { artistForUser } from './catalog';
import { getPeriodStatement, closePeriod, getSharePercent, periodOf, previousPeriod, PERIOD_RE, RoyaltyError } from '../royalties';
import { verifyPassword } from '../passwords';
import { sendEmail, payoutDetailsChangedEmail } from '../email';
import { validatePayoutInput, maskedPayoutSummary, ETHIOPIAN_BANKS } from '../payoutMethods';

export const royaltiesRouter = Router();
const superadmin = requireRole('superadmin');

royaltiesRouter.get(
  '/api/admin/royalties',
  superadmin,
  h(async (req, res) => {
    const current = periodOf(Date.now());
    const period = typeof req.query.period === 'string' && PERIOD_RE.test(req.query.period) ? req.query.period : previousPeriod(current);
    const [statementRaw, closed] = await Promise.all([
      getPeriodStatement(period),
      prisma.royaltyPeriod.findMany({
        orderBy: { period: 'desc' },
        take: 36,
        include: { payouts: { select: { status: true, amountSantim: true } } },
      }),
    ]);
    // Superadmins need the full payout details to send the money. Recently changed details are flagged:
    // a takeover attacker's first move would be to redirect payouts.
    const methods = await prisma.artistPayoutMethod.findMany({
      where: { artistId: { in: statementRaw.artists.map((a) => a.artistId) } },
    });
    const byArtist = new Map(methods.map((m) => [m.artistId, m]));
    const statement = {
      ...statementRaw,
      artists: statementRaw.artists.map((a) => {
        const m = byArtist.get(a.artistId);
        return {
          ...a,
          payoutMethod: m
            ? {
                method: m.method,
                accountHolderName: m.accountHolderName,
                bankName: m.bankName,
                accountNumber: m.accountNumber,
                phone: m.phone,
                updatedAt: m.updatedAt,
                changedRecently: Date.now() - m.updatedAt.getTime() < 7 * 86400_000,
              }
            : null,
        };
      }),
    };
    res.json({
      sharePercent: getSharePercent(),
      currentPeriod: current,
      statement,
      closedPeriods: closed.map((p) => ({
        period: p.period,
        poolSantim: p.poolSantim,
        payouts: p.payouts.length,
        unpaidSantim: p.payouts.filter((x) => x.status !== 'paid').reduce((a, x) => a + x.amountSantim, 0),
        closedAt: p.closedAt,
      })),
    });
  })
);

royaltiesRouter.post(
  '/api/admin/royalties/:period/close',
  superadmin,
  h(async (req, res) => {
    try {
      const result = await closePeriod(req.params.period, req.user!.id);
      await audit(req.user!.id, 'CLOSE_ROYALTY_PERIOD', result.period.id, {
        period: result.period.period,
        poolSantim: result.period.poolSantim,
        payouts: result.payouts,
      });
      res.status(201).json({ success: true, statement: await getPeriodStatement(req.params.period) });
    } catch (err) {
      if (err instanceof RoyaltyError) return res.status(err.status).json({ error: err.message });
      throw err;
    }
  })
);

royaltiesRouter.post(
  '/api/admin/payouts/:id/paid',
  superadmin,
  h(async (req, res) => {
    const reference = str(req.body?.reference, 200);
    if (!reference) return res.status(400).json({ error: 'Enter the bank or telebirr transfer reference.' });
    const updated = await prisma.revenuePayout.updateMany({
      where: { id: req.params.id, status: 'pending' },
      data: { status: 'paid', paidAt: new Date(), paidBy: req.user!.id, paymentReference: reference },
    });
    if (updated.count === 0) {
      const exists = await prisma.revenuePayout.findUnique({ where: { id: req.params.id }, select: { status: true } });
      return res.status(exists ? 409 : 404).json({ error: exists ? `This payout is already ${exists.status}.` : 'Payout not found' });
    }
    await audit(req.user!.id, 'MARK_PAYOUT_PAID', req.params.id, { reference });
    const paid = await prisma.revenuePayout.findUnique({ where: { id: req.params.id }, include: { period: { select: { period: true } } } });
    if (paid) {
      await notifyArtist(paid.artistId, {
        type: 'payout_paid',
        title: `Royalties sent: ${(paid.amountSantim / 100).toFixed(2)} ETB`,
        body: `Your earnings${paid.period ? ` for ${paid.period.period}` : ''} were sent. Transfer reference: ${reference}.`,
        link: '/studio',
        refId: paid.id,
      });
    }
    res.json({ success: true });
  })
);

// ---- The artist's own view ----

royaltiesRouter.get(
  '/api/artist/earnings',
  requireRole('artist', 'admin', 'superadmin'),
  h(async (req, res) => {
    const artist =
      isStaff(req) && typeof req.query.artistId === 'string'
        ? await prisma.artist.findUnique({ where: { id: req.query.artistId } })
        : await artistForUser(req.user!.id);
    const sharePercent = getSharePercent();
    if (!artist) return res.json({ artist: null, sharePercent });

    const current = periodOf(Date.now());
    const last = previousPeriod(current);
    const openPeriods = [current];
    if (!(await prisma.royaltyPeriod.findUnique({ where: { period: last }, select: { id: true } }))) openPeriods.push(last);

    // Estimates for months that aren't closed yet (only this artist's row is returned).
    const estimates = await Promise.all(
      openPeriods.map(async (period) => {
        const s = await getPeriodStatement(period);
        const mine = s.artists.find((a) => a.artistId === artist.id);
        return { period, plays: mine?.plays ?? 0, amountSantim: sharePercent === null ? null : mine?.amountSantim ?? 0 };
      })
    );

    const statements = await prisma.revenuePayout.findMany({
      where: { artistId: artist.id },
      orderBy: { createdAt: 'desc' },
      take: 36,
      include: { period: { select: { period: true } } },
    });
    res.json({
      artist: { id: artist.id, stageName: artist.stageName },
      sharePercent,
      estimates,
      statements: statements.map((p) => ({
        id: p.id,
        period: p.period?.period ?? periodOf(p.createdAt),
        plays: p.plays,
        amountSantim: p.amountSantim,
        status: p.status,
        paidAt: p.paidAt,
        paymentReference: p.paymentReference,
      })),
      totals: {
        paidSantim: statements.filter((p) => p.status === 'paid').reduce((a, p) => a + p.amountSantim, 0),
        unpaidSantim: statements.filter((p) => p.status !== 'paid').reduce((a, p) => a + p.amountSantim, 0),
      },
    });
  })
);

// ---- The artist's payout details ----

const payoutChangeLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 10,
  key: (req) => `payout|${req.user?.id || req.ip}`,
  message: 'Too many changes. Please wait an hour and try again.',
});

royaltiesRouter.get(
  '/api/artist/payout-method',
  requireRole('artist', 'admin', 'superadmin'),
  h(async (req, res) => {
    const artist = await artistForUser(req.user!.id);
    if (!artist) return res.json({ payoutMethod: null, banks: ETHIOPIAN_BANKS, needsPassword: false });
    const [m, me] = await Promise.all([
      prisma.artistPayoutMethod.findUnique({ where: { artistId: artist.id } }),
      prisma.user.findUnique({ where: { id: req.user!.id }, select: { passwordHash: true } }),
    ]);
    res.json({
      payoutMethod: m
        ? { method: m.method, accountHolderName: m.accountHolderName, bankName: m.bankName, accountNumber: m.accountNumber, phone: m.phone, updatedAt: m.updatedAt }
        : null,
      banks: ETHIOPIAN_BANKS,
      needsPassword: Boolean(me?.passwordHash),
    });
  })
);

royaltiesRouter.put(
  '/api/artist/payout-method',
  authenticateJWT,
  loadUser,
  payoutChangeLimiter,
  h(async (req, res) => {
    const user = req.dbUser!;
    if (user.role !== 'artist') return res.status(403).json({ error: 'Only artist accounts have payout details.' });
    const artist = await artistForUser(user.id);
    if (!artist) return res.status(404).json({ error: 'No artist profile is linked to this account.' });

    // Changing where money goes needs the password (Google-only accounts have none; they still get the email).
    if (user.passwordHash && !(await verifyPassword(String(req.body?.password || ''), user.passwordHash))) {
      return res.status(401).json({ error: 'Password is incorrect.', code: 'BAD_PASSWORD' });
    }
    const { value, error } = validatePayoutInput(req.body);
    if (!value) return res.status(400).json({ error });

    const before = await prisma.artistPayoutMethod.findUnique({ where: { artistId: artist.id } });
    const saved = await prisma.artistPayoutMethod.upsert({
      where: { artistId: artist.id },
      create: { artistId: artist.id, ...value, updatedBy: user.id },
      update: { ...value, updatedBy: user.id },
    });
    const summary = maskedPayoutSummary(saved);
    await audit(user.id, before ? 'CHANGE_PAYOUT_METHOD' : 'ADD_PAYOUT_METHOD', artist.id, {
      from: before ? maskedPayoutSummary(before) : null,
      to: summary,
    });
    await sendEmail(payoutDetailsChangedEmail(user.email, user.name, summary, `${publicBaseUrl(req)}/studio`));
    res.json({
      success: true,
      payoutMethod: {
        method: saved.method,
        accountHolderName: saved.accountHolderName,
        bankName: saved.bankName,
        accountNumber: saved.accountNumber,
        phone: saved.phone,
        updatedAt: saved.updatedAt,
      },
    });
  })
);
