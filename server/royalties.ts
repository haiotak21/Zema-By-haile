// Artist royalties: a pro-rata share of Zema Pro revenue, split by counted plays.
//
//   month revenue  = every successful Pro payment, spread evenly over the days it pays for
//                    (a 365-day plan bought in March counts ~1/12 in each of the next 12 months)
//   artist pool    = month revenue × ARTIST_REVENUE_SHARE_PERCENT
//   artist earning = pool × (artist's counted plays ÷ all counted plays)
//
// Counted plays: plays by signed-in listeners (guests can be faked from many IPs), excluding an
// artist playing their own songs. Months are calendar months in Addis Ababa time (UTC+3).
// Amounts are integers in santim (1 ETB = 100 santim) so nothing is lost to rounding: the
// pool is split with the largest-remainder method and always adds up exactly.
import { prisma } from './db';
import { getPlans, type PlanId } from './routes/payments';

const TZ_OFFSET_MS = 3 * 3600_000;
const DAY = 86400_000;

/** The configured artist share (e.g. 60 for 60%), or null if the owner hasn't decided it yet. */
export function getSharePercent(): number | null {
  const raw = process.env.ARTIST_REVENUE_SHARE_PERCENT?.trim();
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 && n <= 95 ? n : null;
}

export const PERIOD_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;

/** UTC instants for the start (inclusive) and end (exclusive) of an Addis Ababa calendar month. */
export function monthBounds(period: string): { start: Date; end: Date } {
  const m = PERIOD_RE.exec(period);
  if (!m) throw new Error(`Invalid period "${period}" (expected YYYY-MM)`);
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  return { start: new Date(Date.UTC(y, mo, 1) - TZ_OFFSET_MS), end: new Date(Date.UTC(y, mo + 1, 1) - TZ_OFFSET_MS) };
}

/** "YYYY-MM" of a moment, in Addis Ababa time. */
export function periodOf(t: Date | number): string {
  return new Date(new Date(t).getTime() + TZ_OFFSET_MS).toISOString().slice(0, 7);
}

export function previousPeriod(period: string): string {
  const { start } = monthBounds(period);
  return periodOf(start.getTime() - 1);
}

/** Pro revenue earned inside [start, end), in santim. */
export async function recognisedRevenueSantim(start: Date, end: Date): Promise<number> {
  const plans = getPlans();
  const payments = await prisma.payment.findMany({
    where: { status: 'success', verifiedAt: { not: null, lt: end, gte: new Date(start.getTime() - 400 * DAY) } },
    select: { amount: true, plan: true, verifiedAt: true },
  });
  let total = 0;
  for (const p of payments) {
    const days = plans[p.plan as PlanId]?.durationDays ?? 30;
    const from = p.verifiedAt!.getTime();
    const to = from + days * DAY;
    const overlap = Math.max(0, Math.min(to, end.getTime()) - Math.max(from, start.getTime()));
    total += (p.amount * 100 * overlap) / (to - from);
  }
  return Math.floor(total);
}

/** Counted plays per artist inside [start, end). */
export async function countedPlaysByArtist(start: Date, end: Date) {
  const rows = await prisma.$queryRaw<{ artistId: string; stageName: string; plays: bigint }[]>`
    SELECT s."artistId", a."stageName", COUNT(*) AS plays
    FROM "PlayEvent" pe
    JOIN "Song" s ON s.id = pe."songId"
    JOIN "Artist" a ON a.id = s."artistId"
    WHERE pe."createdAt" >= ${start} AND pe."createdAt" < ${end}
      AND pe."userId" IS NOT NULL
      AND (a."userId" IS NULL OR pe."userId" <> a."userId")
    GROUP BY 1, 2`;
  return rows.map((r) => ({ artistId: r.artistId, stageName: r.stageName, plays: Number(r.plays) }));
}

/** Splits `total` in proportion to `weights` so the parts are integers that add up exactly to `total`. */
export function splitLargestRemainder(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum === 0 || total <= 0) return weights.map(() => 0);
  const exact = weights.map((w) => (total * w) / sum);
  const parts = exact.map(Math.floor);
  let left = total - parts.reduce((a, b) => a + b, 0);
  const order = exact.map((x, i) => [x - Math.floor(x), i] as const).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (const [, i] of order) {
    if (left <= 0) break;
    parts[i] += 1;
    left -= 1;
  }
  return parts;
}

export interface PeriodStatement {
  period: string;
  start: string;
  end: string;
  closed: boolean;
  closedAt?: Date;
  sharePercent: number | null;
  revenueSantim: number;
  poolSantim: number;
  totalPlays: number;
  artists: {
    artistId: string;
    stageName: string;
    plays: number;
    amountSantim: number;
    payoutId?: string;
    status?: string;
    paidAt?: Date | null;
    paymentReference?: string | null;
  }[];
}

/** Live calculation for an open month, or the frozen numbers of a closed one. */
export async function getPeriodStatement(period: string): Promise<PeriodStatement> {
  const { start, end } = monthBounds(period);
  const closed = await prisma.royaltyPeriod.findUnique({
    where: { period },
    include: { payouts: { include: { artist: { select: { stageName: true } } }, orderBy: { amountSantim: 'desc' } } },
  });
  if (closed) {
    return {
      period,
      start: start.toISOString(),
      end: end.toISOString(),
      closed: true,
      closedAt: closed.closedAt,
      sharePercent: closed.sharePercent,
      revenueSantim: closed.revenueSantim,
      poolSantim: closed.poolSantim,
      totalPlays: closed.totalPlays,
      artists: closed.payouts.map((p) => ({
        artistId: p.artistId,
        stageName: p.artist.stageName,
        plays: p.plays,
        amountSantim: p.amountSantim,
        payoutId: p.id,
        status: p.status,
        paidAt: p.paidAt,
        paymentReference: p.paymentReference,
      })),
    };
  }

  const sharePercent = getSharePercent();
  const [revenueSantim, plays] = await Promise.all([recognisedRevenueSantim(start, end), countedPlaysByArtist(start, end)]);
  const poolSantim = sharePercent === null ? 0 : Math.floor((revenueSantim * sharePercent) / 100);
  const amounts = splitLargestRemainder(poolSantim, plays.map((p) => p.plays));
  return {
    period,
    start: start.toISOString(),
    end: end.toISOString(),
    closed: false,
    sharePercent,
    revenueSantim,
    poolSantim,
    totalPlays: plays.reduce((a, p) => a + p.plays, 0),
    artists: plays.map((p, i) => ({ ...p, amountSantim: amounts[i] })).sort((a, b) => b.amountSantim - a.amountSantim || b.plays - a.plays),
  };
}

export class RoyaltyError extends Error {
  constructor(
    message: string,
    public status = 400
  ) {
    super(message);
  }
}

/** Freezes a finished month: stores the totals and one pending payout per artist with earnings. */
export async function closePeriod(period: string, actorId: string) {
  if (!PERIOD_RE.test(period)) throw new RoyaltyError('Invalid month (expected YYYY-MM)');
  if (getSharePercent() === null) throw new RoyaltyError('Set ARTIST_REVENUE_SHARE_PERCENT on the server first.');
  const { end } = monthBounds(period);
  if (end.getTime() > Date.now()) throw new RoyaltyError('This month is not over yet. Months can be closed after they end (Addis Ababa time).');
  const statement = await getPeriodStatement(period);
  if (statement.closed) throw new RoyaltyError('This month is already closed.', 409);

  try {
    return await prisma.$transaction(async (tx) => {
      const row = await tx.royaltyPeriod.create({
        data: {
          period,
          revenueSantim: statement.revenueSantim,
          sharePercent: statement.sharePercent!,
          poolSantim: statement.poolSantim,
          totalPlays: statement.totalPlays,
          closedBy: actorId,
        },
      });
      const earners = statement.artists.filter((a) => a.amountSantim > 0);
      if (earners.length) {
        await tx.revenuePayout.createMany({
          data: earners.map((a) => ({
            artistId: a.artistId,
            periodId: row.id,
            plays: a.plays,
            amountSantim: a.amountSantim,
            amount: Math.floor(a.amountSantim / 100),
            status: 'pending',
          })),
        });
      }
      return { period: row, payouts: earners.length };
    });
  } catch (err: any) {
    if (err?.code === 'P2002') throw new RoyaltyError('This month is already closed.', 409);
    throw err;
  }
}
