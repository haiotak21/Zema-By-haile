// Artist Studio statistics, computed from real PlayEvent / Like / Follow rows.
// Days are bucketed in Ethiopian local time (UTC+3, no daylight saving).
import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../db';
import { h } from '../http';
import { requireRole, isStaff } from '../auth/middleware';
import { artistForUser } from './catalog';
import { DEFAULT_COVER } from '../dto';

export const artistStatsRouter = Router();

const TZ_OFFSET_MS = 3 * 3600_000; // Africa/Addis_Ababa
const ALLOWED_RANGES = [7, 28, 90, 365];
const DAY_MS = 86400_000;

/** yyyy-mm-dd of a UTC instant, in Addis Ababa local time. */
const localDay = (t: number) => new Date(t + TZ_OFFSET_MS).toISOString().slice(0, 10);

/** Start (as a UTC instant) of the local day `daysAgo` days before today. */
function localDayStart(daysAgo: number): Date {
  const nowLocal = Date.now() + TZ_OFFSET_MS;
  const todayStartLocal = nowLocal - (nowLocal % DAY_MS);
  return new Date(todayStartLocal - daysAgo * DAY_MS - TZ_OFFSET_MS);
}

const n = (v: bigint | number | null | undefined) => Number(v ?? 0);
const pctChange = (now: number, before: number) => (before === 0 ? (now === 0 ? 0 : null) : Math.round(((now - before) / before) * 1000) / 10);

artistStatsRouter.get(
  '/api/artist/stats',
  requireRole('artist', 'admin', 'superadmin'),
  h(async (req, res) => {
    const days = ALLOWED_RANGES.includes(Number(req.query.days)) ? Number(req.query.days) : 28;

    // Artists see their own stats; staff may look at any artist with ?artistId=.
    const artist =
      isStaff(req) && typeof req.query.artistId === 'string'
        ? await prisma.artist.findUnique({ where: { id: req.query.artistId } })
        : await artistForUser(req.user!.id);
    if (!artist) {
      return res.json({ artist: null, rangeDays: days });
    }

    // "Last N days" = today plus the N-1 previous local days.
    const since = localDayStart(days - 1);
    const prevSince = new Date(since.getTime() - days * DAY_MS);
    const aid = artist.id;
    const shift = Prisma.sql`(pe."createdAt" + interval '3 hours')`;

    const [daily, rangeTotals, prevTotals, perSong, countries, hours, audience, songs, followers, newFollowers, likes, newLikes] =
      await Promise.all([
        prisma.$queryRaw<{ day: Date; plays: bigint; listeners: bigint }[]>`
          SELECT date_trunc('day', ${shift}) AS day, COUNT(*) AS plays, COUNT(DISTINCT pe."listenerKey") AS listeners
          FROM "PlayEvent" pe JOIN "Song" s ON s.id = pe."songId"
          WHERE s."artistId" = ${aid} AND pe."createdAt" >= ${since}
          GROUP BY 1 ORDER BY 1`,
        prisma.$queryRaw<{ plays: bigint; listeners: bigint }[]>`
          SELECT COUNT(*) AS plays, COUNT(DISTINCT pe."listenerKey") AS listeners
          FROM "PlayEvent" pe JOIN "Song" s ON s.id = pe."songId"
          WHERE s."artistId" = ${aid} AND pe."createdAt" >= ${since}`,
        prisma.$queryRaw<{ plays: bigint; listeners: bigint }[]>`
          SELECT COUNT(*) AS plays, COUNT(DISTINCT pe."listenerKey") AS listeners
          FROM "PlayEvent" pe JOIN "Song" s ON s.id = pe."songId"
          WHERE s."artistId" = ${aid} AND pe."createdAt" >= ${prevSince} AND pe."createdAt" < ${since}`,
        prisma.$queryRaw<{ songId: string; plays: bigint; listeners: bigint }[]>`
          SELECT pe."songId", COUNT(*) AS plays, COUNT(DISTINCT pe."listenerKey") AS listeners
          FROM "PlayEvent" pe JOIN "Song" s ON s.id = pe."songId"
          WHERE s."artistId" = ${aid} AND pe."createdAt" >= ${since}
          GROUP BY 1`,
        prisma.$queryRaw<{ country: string | null; plays: bigint; listeners: bigint }[]>`
          SELECT pe."country", COUNT(*) AS plays, COUNT(DISTINCT pe."listenerKey") AS listeners
          FROM "PlayEvent" pe JOIN "Song" s ON s.id = pe."songId"
          WHERE s."artistId" = ${aid} AND pe."createdAt" >= ${since}
          GROUP BY 1 ORDER BY 2 DESC`,
        prisma.$queryRaw<{ hour: number; plays: bigint }[]>`
          SELECT EXTRACT(HOUR FROM ${shift})::int AS hour, COUNT(*) AS plays
          FROM "PlayEvent" pe JOIN "Song" s ON s.id = pe."songId"
          WHERE s."artistId" = ${aid} AND pe."createdAt" >= ${since}
          GROUP BY 1`,
        prisma.$queryRaw<{ signedIn: bigint; guests: bigint }[]>`
          SELECT COUNT(DISTINCT pe."listenerKey") FILTER (WHERE pe."userId" IS NOT NULL) AS "signedIn",
                 COUNT(DISTINCT pe."listenerKey") FILTER (WHERE pe."userId" IS NULL) AS "guests"
          FROM "PlayEvent" pe JOIN "Song" s ON s.id = pe."songId"
          WHERE s."artistId" = ${aid} AND pe."createdAt" >= ${since}`,
        prisma.song.findMany({
          where: { artistId: aid },
          select: {
            id: true,
            title: true,
            amharicTitle: true,
            coverArtUrl: true,
            playCount: true,
            duration: true,
            moderationStatus: true,
            createdAt: true,
            _count: { select: { likes: true } },
          },
        }),
        prisma.follow.count({ where: { artistId: aid } }),
        prisma.follow.count({ where: { artistId: aid, createdAt: { gte: since } } }),
        prisma.like.count({ where: { song: { artistId: aid } } }),
        prisma.like.count({ where: { song: { artistId: aid }, createdAt: { gte: since } } }),
      ]);

    // Fill every day in the range, including days with no plays.
    const byDay = new Map(daily.map((r) => [r.day.toISOString().slice(0, 10), r]));
    const series = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = localDay(localDayStart(i).getTime());
      const row = byDay.get(d);
      series.push({ day: d, plays: n(row?.plays), listeners: n(row?.listeners) });
    }

    const hourly = Array.from({ length: 24 }, () => 0);
    for (const r of hours) hourly[r.hour] = n(r.plays);

    const songStats = new Map(perSong.map((r) => [r.songId, r]));
    const topSongs = songs
      .map((s) => ({
        id: s.id,
        title: s.title,
        amharicTitle: s.amharicTitle,
        coverUrl: s.coverArtUrl || DEFAULT_COVER,
        status: s.moderationStatus,
        duration: s.duration,
        plays: n(songStats.get(s.id)?.plays),
        listeners: n(songStats.get(s.id)?.listeners),
        allTimePlays: s.playCount,
        likes: s._count.likes,
        createdAt: s.createdAt,
      }))
      .sort((a, b) => b.plays - a.plays || b.allTimePlays - a.allTimePlays);

    const plays = n(rangeTotals[0]?.plays);
    const listeners = n(rangeTotals[0]?.listeners);
    const playsPrev = n(prevTotals[0]?.plays);
    const listenersPrev = n(prevTotals[0]?.listeners);

    res.json({
      artist: { id: artist.id, stageName: artist.stageName, imageUrl: artist.imageUrl, verified: artist.verified },
      rangeDays: days,
      timezone: 'Africa/Addis_Ababa',
      totals: {
        plays,
        playsPrev,
        playsChangePct: pctChange(plays, playsPrev),
        listeners,
        listenersPrev,
        listenersChangePct: pctChange(listeners, listenersPrev),
        allTimePlays: songs.reduce((sum, s) => sum + s.playCount, 0),
        followers,
        newFollowers,
        likes,
        newLikes,
        songs: {
          live: songs.filter((s) => s.moderationStatus === 'approved').length,
          pending: songs.filter((s) => s.moderationStatus === 'pending').length,
          rejected: songs.filter((s) => s.moderationStatus === 'rejected').length,
        },
      },
      series,
      topSongs,
      countries: countries.map((c) => ({ country: c.country, plays: n(c.plays), listeners: n(c.listeners) })),
      hourly,
      audience: { signedIn: n(audience[0]?.signedIn), guests: n(audience[0]?.guests) },
    });
  })
);
