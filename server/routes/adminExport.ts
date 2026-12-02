// CSV exports for staff: plays per day, songs, users and (superadmin only) payments, for a date range.
// Replaces the old "Detailed analytics" / "Report generation" previews with real data people can open in Excel.
import { Router } from 'express';
import { prisma } from '../db';
import { h } from '../http';
import { requireRole } from '../auth/middleware';
import { audit } from '../audit';

export const adminExportRouter = Router();

const DAY = 86400_000;
const MAX_RANGE_DAYS = 366;

/** One CSV cell. Quotes when needed and defuses spreadsheet formulas (=, +, -, @ at the start). */
export function csvCell(v: unknown): string {
  if (v === null || v === undefined) return '';
  let s = v instanceof Date ? v.toISOString() : String(v);
  if (/^[=+\-@\t\r]/.test(s) && typeof v !== 'number') s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export const toCsv = (header: string[], rows: unknown[][]) =>
  '﻿' + [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';

/** from/to as YYYY-MM-DD (UTC); `to` is inclusive. Defaults to the last 30 days. */
function parseRange(q: Record<string, unknown>): { from: Date; to: Date } | { error: string } {
  const day = (s: unknown) => (typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(`${s}T00:00:00Z`) : null);
  const today = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00Z');
  const to = day(q.to) ?? today;
  const from = day(q.from) ?? new Date(to.getTime() - 29 * DAY);
  if (isNaN(from.getTime()) || isNaN(to.getTime())) return { error: 'Dates must look like 2026-12-31.' };
  if (from > to) return { error: '"From" must be before "to".' };
  if ((to.getTime() - from.getTime()) / DAY > MAX_RANGE_DAYS) return { error: `Choose at most ${MAX_RANGE_DAYS} days.` };
  return { from, to: new Date(to.getTime() + DAY) }; // exclusive end
}

const KINDS = {
  plays: { roles: ['admin', 'superadmin'] },
  songs: { roles: ['admin', 'superadmin'] },
  users: { roles: ['admin', 'superadmin'] },
  payments: { roles: ['superadmin'] },
  tips: { roles: ['superadmin'] },
} as const;
type Kind = keyof typeof KINDS;

adminExportRouter.get(
  '/api/admin/export/:kind',
  requireRole('admin', 'superadmin'),
  h(async (req, res) => {
    const kind = req.params.kind as Kind;
    if (!(kind in KINDS)) return res.status(404).json({ error: 'Unknown export' });
    if (!(KINDS[kind].roles as readonly string[]).includes(req.user!.role)) return res.status(403).json({ error: 'Only the super admin can export money records.' });
    const range = parseRange(req.query as Record<string, unknown>);
    if ('error' in range) return res.status(400).json({ error: range.error });
    const { from, to } = range;
    const inRange = { gte: from, lt: to };

    let csv: string;
    if (kind === 'plays') {
      const rows = await prisma.$queryRaw<{ day: Date; plays: bigint; listeners: bigint }[]>`
        SELECT date_trunc('day', "createdAt") AS day, COUNT(*) AS plays, COUNT(DISTINCT "listenerKey") AS listeners
        FROM "PlayEvent" WHERE "createdAt" >= ${from} AND "createdAt" < ${to}
        GROUP BY 1 ORDER BY 1`;
      const byDay = new Map(rows.map((r) => [new Date(r.day).toISOString().slice(0, 10), r]));
      const out: unknown[][] = [];
      for (let t = from.getTime(); t < to.getTime(); t += DAY) {
        const d = new Date(t).toISOString().slice(0, 10);
        const r = byDay.get(d);
        out.push([d, Number(r?.plays ?? 0), Number(r?.listeners ?? 0)]);
      }
      csv = toCsv(['date', 'plays', 'unique_listeners'], out);
    } else if (kind === 'songs') {
      const [songs, counts] = await Promise.all([
        prisma.song.findMany({
          select: { id: true, title: true, artistName: true, genre: true, moderationStatus: true, playCount: true, releaseDate: true, createdAt: true, _count: { select: { likes: true } } },
          orderBy: { playCount: 'desc' },
        }),
        prisma.playEvent.groupBy({ by: ['songId'], where: { createdAt: inRange }, _count: { _all: true } }),
      ]);
      const plays = new Map(counts.map((c) => [c.songId, c._count._all]));
      csv = toCsv(
        ['song_id', 'title', 'artist', 'genre', 'status', 'plays_in_range', 'plays_all_time', 'likes', 'release_date', 'uploaded_at'],
        songs.map((s) => [s.id, s.title, s.artistName, s.genre, s.moderationStatus, plays.get(s.id) ?? 0, s.playCount, s._count.likes, s.releaseDate.toISOString().slice(0, 10), s.createdAt]),
      );
    } else if (kind === 'users') {
      const users = await prisma.user.findMany({
        where: { createdAt: inRange },
        select: { id: true, name: true, email: true, role: true, status: true, emailVerified: true, proExpiresAt: true, createdAt: true },
        orderBy: { createdAt: 'asc' },
      });
      csv = toCsv(
        ['user_id', 'name', 'email', 'role', 'status', 'email_verified', 'pro_until', 'joined_at'],
        users.map((u) => [u.id, u.name, u.email, u.role, u.status, u.emailVerified ? 'yes' : 'no', u.proExpiresAt, u.createdAt]),
      );
    } else if (kind === 'tips') {
      const tips = await prisma.tip.findMany({ where: { createdAt: inRange }, include: { artist: { select: { stageName: true } } }, orderBy: { createdAt: 'asc' } });
      csv = toCsv(
        ['created_at', 'tx_ref', 'artist', 'amount', 'currency', 'status', 'verified_at', 'paid_out_at', 'payout_reference'],
        tips.map((t) => [t.createdAt, t.txRef, t.artist.stageName, t.amount, t.currency, t.status, t.verifiedAt, t.paidOutAt, t.payoutReference]),
      );
    } else {
      const payments = await prisma.payment.findMany({
        where: { createdAt: inRange },
        select: { txRef: true, plan: true, amount: true, currency: true, status: true, provider: true, verifiedAt: true, createdAt: true, user: { select: { email: true } } },
        orderBy: { createdAt: 'asc' },
      });
      csv = toCsv(
        ['created_at', 'tx_ref', 'plan', 'amount', 'currency', 'status', 'provider', 'verified_at', 'user_email'],
        payments.map((p) => [p.createdAt, p.txRef, p.plan, p.amount, p.currency, p.status, p.provider, p.verifiedAt, p.user?.email ?? '(deleted account)']),
      );
    }

    const fromS = from.toISOString().slice(0, 10);
    const toS = new Date(to.getTime() - DAY).toISOString().slice(0, 10);
    await audit(req.user!.id, 'EXPORT_CSV', null, { kind, from: fromS, to: toS });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="zema-${kind}-${fromS}-to-${toS}.csv"`);
    res.setHeader('Cache-Control', 'no-store');
    res.send(csv);
  }),
);
