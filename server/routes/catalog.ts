import { Router, type Request } from 'express';
import nodeCrypto from 'node:crypto';
import type { Prisma, Song as DbSong } from '@prisma/client';
import type { Readable } from 'stream';
import { prisma } from '../db';
import { h, str } from '../http';
import { optionalAuth, isStaff } from '../auth/middleware';
import { toSongDTO, toArtistDTO, toLyricsDTO } from '../dto';
import { isR2Configured, getAudioObjectStream, getPresignedR2StreamUrl, r2LocationFromUrl, bucketName } from '../r2';
import { searchCatalog } from '../search';
import { bestFileFor } from '../../src/lib/quality';

export const catalogRouter = Router();


/** The artist profile owned by the signed-in user, if any. */
export async function artistForUser(userId: string | undefined) {
  if (!userId) return null;
  return prisma.artist.findUnique({ where: { userId } });
}

/** Staff, or the artist who owns the song. */
export async function canManageSong(req: Request, song: Pick<DbSong, 'artistId'>): Promise<boolean> {
  if (isStaff(req)) return true;
  if (req.user?.role !== 'artist') return false;
  const mine = await artistForUser(req.user.id);
  return Boolean(mine && mine.id === song.artistId);
}

catalogRouter.get(
  '/api/songs',
  optionalAuth,
  h(async (req, res) => {
    const { search, genre, artistId, featured, trending, approvedOnly } = req.query;
    const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 200);
    const offset = Math.max(Number(req.query.offset) || 0, 0);

    const and: Prisma.SongWhereInput[] = [];
    // Unapproved songs: staff see all; artists see their own; everyone else only approved.
    if (approvedOnly === 'false' && isStaff(req)) {
      // no filter
    } else if (approvedOnly === 'false' && req.user?.role === 'artist') {
      const mine = await artistForUser(req.user.id);
      and.push(mine ? { OR: [{ approved: true }, { artistId: mine.id }] } : { approved: true });
    } else {
      and.push({ approved: true });
    }

    const q = str(search, 100);
    if (q) {
      and.push({
        OR: [
          { title: { contains: q, mode: 'insensitive' } },
          { amharicTitle: { contains: q, mode: 'insensitive' } },
          { artistName: { contains: q, mode: 'insensitive' } },
          { genre: { contains: q, mode: 'insensitive' } },
        ],
      });
    }
    if (genre) and.push({ genre: { equals: String(genre), mode: 'insensitive' } });
    if (artistId) and.push({ artistId: String(artistId) });
    if (featured === 'true') and.push({ isFeatured: true });
    if (trending === 'true') and.push({ isTrending: true });

    const rows = await prisma.song.findMany({
      where: { AND: and },
      include: { lyric: { select: { id: true } } },
      orderBy: [{ playCount: 'desc' }, { createdAt: 'desc' }],
      take: limit,
      skip: offset,
    });
    res.json(rows.map(toSongDTO));
  })
);

catalogRouter.get(
  '/api/songs/:id',
  optionalAuth,
  h(async (req, res) => {
    const song = await prisma.song.findUnique({ where: { id: req.params.id }, include: { lyric: { select: { id: true } } } });
    if (!song || (!song.approved && !(await canManageSong(req, song)))) {
      return res.status(404).json({ error: 'Song not found' });
    }
    res.json(toSongDTO(song));
  })
);

catalogRouter.get(
  '/api/songs/:id/stream',
  optionalAuth,
  h(async (req, res) => {
    const song = await prisma.song.findUnique({ where: { id: req.params.id } });
    if (!song) return res.status(404).json({ error: 'Song not found' });
    // Staff and the song's own artist may preview a track that is still pending moderation.
    if (!song.approved && !(await canManageSong(req, song))) {
      return res.status(403).json({ error: 'Track pending moderation approval. Streaming disabled.' });
    }

    const quality = String(req.query.quality || '64k');
    const urls = (song.fileUrls as Record<string, string>) || {};
    const rawUrl = bestFileFor(urls, quality) || '/api/audio/synthesize/tizita';

    // R2 objects: hand out a short-lived presigned URL so audio streams straight from R2.
    let streamUrl = rawUrl;
    const loc = r2LocationFromUrl(rawUrl);
    if (loc && isR2Configured) streamUrl = await getPresignedR2StreamUrl(loc.key, 3600, loc.bucket);

    res.json({
      songId: song.id,
      title: song.title,
      amharicTitle: song.amharicTitle,
      artistName: song.artistName,
      selectedQuality: quality,
      streamUrl,
      hlsMasterUrl: song.hlsMasterUrl,
      scaleType: song.scaleType || 'tizita',
      duration: song.duration,
    });
  })
);

// Audio proxy for R2 objects. Only track audio, and only for approved songs (or staff / the owner).
catalogRouter.get(
  '/api/audio/r2-stream/:key(*)',
  optionalAuth,
  h(async (req, res) => {
    const key = req.params.key;

    if (key.includes('..')) return res.status(404).json({ error: 'Not found' });
    let bucket = bucketName;
    // podcasts/<episodeId>/<quality>.mp3: a published episode of a published show (staff see all).
    const episodeMatch = /^podcasts\/([A-Za-z0-9_-]+)\/[0-9]+k\.mp3$/.exec(key);
    if (episodeMatch) {
      const ep = await prisma.podcastEpisode.findUnique({ where: { id: episodeMatch[1] }, select: { publishAt: true, show: { select: { published: true } } } });
      if (!ep) return res.status(404).json({ error: 'Not found' });
      if (!isStaff(req) && (!ep.show.published || ep.publishAt > new Date())) return res.status(404).json({ error: 'Not found' });
    } else {
      // tracks/<songId>/<quality>.mp3, or tracks/<songId>.mp3 from older uploads
      const match = /^tracks\/([A-Za-z0-9_-]+)(?:\/|\.mp3$)/.exec(key);
      if (!match) return res.status(404).json({ error: 'Not found' });
      const song = await prisma.song.findUnique({ where: { id: match[1] }, select: { approved: true, artistId: true, fileUrls: true } });
      if (!song) return res.status(404).json({ error: 'Not found' });
      // Another bucket only when this song's own stored address names it (older uploads).
      bucket = typeof req.query.bucket === 'string' ? req.query.bucket : bucketName;
      if (bucket !== bucketName) {
        const stored = Object.values((song.fileUrls as Record<string, string>) || {}).map((u) => r2LocationFromUrl(u));
        if (!stored.some((l) => l && l.bucket === bucket && l.key === key)) return res.status(404).json({ error: 'Not found' });
      }
      if (!song.approved && !(await canManageSong(req, song))) {
        return res.status(403).json({ error: 'Track pending moderation approval.' });
      }
    }

    // Without storage (development) there is nothing to stream: a generated tune stands in.
    if (!isR2Configured) return res.redirect('/api/audio/synthesize/tizita');
    // Byte ranges let the player jump to any second and let iPhones play at all.
    const range = /^bytes=\d*-\d*$/.test(String(req.headers.range || '')) ? String(req.headers.range) : undefined;
    const obj = await getAudioObjectStream(key, range, bucket);
    if (!obj || !obj.Body) return res.status(404).json({ error: 'Audio not found' });
    res.setHeader('Content-Type', obj.ContentType || 'audio/mpeg');
    if (obj.ContentLength) res.setHeader('Content-Length', obj.ContentLength);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'private, max-age=3600');
    if (range && obj.ContentRange) {
      res.status(206);
      res.setHeader('Content-Range', obj.ContentRange);
    }
    (obj.Body as Readable).pipe(res);
  })
);

// Count at most one play per listener per song every 30s. Stored as PlayEvent rows: the source of
// truth for analytics and future royalty payouts. De-dup lives in the DB, so it works across instances.
const PLAY_DEDUPE_MS = 30_000;
const listenerKeyFor = (req: Request) =>
  nodeCrypto
    .createHmac('sha256', process.env.JWT_SECRET || 'zema')
    .update(req.user?.id ? `u:${req.user.id}` : `ip:${req.ip}`)
    .digest('hex');

/**
 * Listener country for stats, from a header set by your CDN/proxy (Cloudflare: GEO_COUNTRY_HEADER=cf-ipcountry).
 * Off unless configured, because without a proxy in front anyone could send that header.
 */
function countryFor(req: Request): string | null {
  const header = process.env.GEO_COUNTRY_HEADER?.trim().toLowerCase();
  if (!header) return null;
  const v = String(req.headers[header] || '').trim().toUpperCase();
  return /^[A-Z]{2}$/.test(v) && v !== 'XX' && v !== 'T1' ? v : null; // XX = unknown, T1 = Tor (Cloudflare)
}

catalogRouter.post(
  '/api/songs/:id/play',
  optionalAuth,
  h(async (req, res) => {
    const song = await prisma.song.findFirst({ where: { id: req.params.id, approved: true } });
    if (!song) return res.json({ success: true, counted: false, playCount: 0 });

    const listenerKey = listenerKeyFor(req);
    const recent = await prisma.playEvent.findFirst({
      where: { listenerKey, songId: song.id, createdAt: { gt: new Date(Date.now() - PLAY_DEDUPE_MS) } },
      select: { id: true },
    });
    if (recent) return res.json({ success: true, counted: false, playCount: song.playCount });

    const [, updated] = await prisma.$transaction([
      prisma.playEvent.create({ data: { songId: song.id, userId: req.user?.id ?? null, listenerKey, country: countryFor(req) } }),
      prisma.song.update({ where: { id: song.id }, data: { playCount: { increment: 1 } } }),
      prisma.artist.update({ where: { id: song.artistId }, data: { totalPlays: { increment: 1 } } }),
    ]);
    res.json({ success: true, counted: true, playCount: updated.playCount });
  })
);

catalogRouter.get(
  '/api/artists',
  h(async (_req, res) => {
    const rows = await prisma.artist.findMany({
      where: { removedAt: null },
      include: { _count: { select: { followers: true } } },
      orderBy: { totalPlays: 'desc' },
      take: 200,
    });
    res.json(rows.map(toArtistDTO));
  })
);

catalogRouter.get(
  '/api/artists/:id',
  h(async (req, res) => {
    const artist = await prisma.artist.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { followers: true } } },
    });
    if (!artist || artist.removedAt) return res.status(404).json({ error: 'Artist not found' });
    res.json(toArtistDTO(artist));
  })
);

catalogRouter.get(
  '/api/lyrics/:songId',
  optionalAuth,
  h(async (req, res) => {
    const lyric = await prisma.lyric.findUnique({ where: { songId: req.params.songId }, include: { song: true } });
    if (!lyric) return res.status(404).json({ error: 'Lyrics not found' });
    // Pending/rejected lyrics (and lyrics of unapproved songs) only for staff or the song's artist.
    const isPublic = lyric.status === 'approved' && lyric.song.approved;
    if (!isPublic && !(await canManageSong(req, lyric.song))) return res.status(404).json({ error: 'Lyrics not found' });
    res.json(toLyricsDTO(lyric));
  })
);

// Amharic & English search across approved songs and artist profiles.
catalogRouter.get(
  '/api/search',
  h(async (req, res) => {
    const query = str(req.query.q, 100);
    if (!query) return res.json({ query, songs: [], artists: [], totalMatches: 0 });

    // Ranked by the phonetic search (Ge'ez ↔ Latin, spelling variants, small typos), then popularity.
    const { songIds, artistIds } = await searchCatalog(query);
    const [songRows, artistRows] = await Promise.all([
      prisma.song.findMany({ where: { id: { in: songIds }, approved: true }, include: { lyric: { select: { id: true } } } }),
      prisma.artist.findMany({ where: { id: { in: artistIds }, removedAt: null }, include: { _count: { select: { followers: true } } } }),
    ]);
    const byId = <T extends { id: string }>(rows: T[], ids: string[]) => {
      const m = new Map(rows.map((r) => [r.id, r]));
      return ids.map((id) => m.get(id)).filter((r): r is T => Boolean(r));
    };
    const songs = byId(songRows, songIds);
    const artists = byId(artistRows, artistIds);

    res.json({
      query,
      songs: songs.map(toSongDTO),
      artists: artists.map(toArtistDTO),
      totalMatches: songs.length + artists.length,
    });
  })
);
