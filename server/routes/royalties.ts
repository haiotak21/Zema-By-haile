// Royalty statements: superadmins close months and record payouts; artists see their own earnings.
import { Router } from 'express';
import { prisma } from '../db';
import { h, str } from '../http';
import { requireRole, isStaff } from '../auth/middleware';
import { audit } from '../audit';
import { artistForUser } from './catalog';
import { getPeriodStatement, closePeriod, getSharePercent, periodOf, previousPeriod, PERIOD_RE, RoyaltyError } from '../royalties';

export const royaltiesRouter = Router();
const superadmin = requireRole('superadmin');

royaltiesRouter.get(
  '/api/admin/royalties',
  superadmin,
  h(async (req, res) => {
    const current = periodOf(Date.now());
    const period = typeof req.query.period === 'string' && PERIOD_RE.test(req.query.period) ? req.query.period : previousPeriod(current);
    const [statement, closed] = await Promise.all([
      getPeriodStatement(period),
      prisma.royaltyPeriod.findMany({
        orderBy: { period: 'desc' },
        take: 36,
        include: { payouts: { select: { status: true, amountSantim: true } } },
      }),
    ]);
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
