// Discovery from real data: albums, Ethiopian collections, recently played and "Made for you".
import { Router } from 'express';
import { prisma } from '../db';
import { h } from '../http';
import { authenticateJWT } from '../auth/middleware';
import { toSongDTO, toArtistDTO } from '../dto';
import { COLLECTIONS } from '../../src/lib/collections';

export const discoverRouter = Router();
const withLyric = { lyric: { select: { id: true } } } as const;
const DAY = 86400_000;

/** Songs without an album all say "Single": that isn't an album. */
export const isRealAlbum = (t: string) => Boolean(t.trim()) && !/^singles?$/i.test(t.trim());

// An album = one artist's approved songs with the same album title. Any of its songs identifies it.
discoverRouter.get(
  '/api/albums/:songId',
  h(async (req, res) => {
    const song = await prisma.song.findFirst({ where: { id: req.params.songId, approved: true } });
    if (!song || !isRealAlbum(song.albumTitle)) return res.status(404).json({ error: 'Album not found' });
    const songs = await prisma.song.findMany({
      where: { approved: true, artistId: song.artistId, albumTitle: { equals: song.albumTitle, mode: 'insensitive' } },
      include: withLyric,
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
    res.json({
      id: songs[0].id,
      title: song.albumTitle,
      artistId: song.artistId,
      artistName: song.artistName,
      coverUrl: toSongDTO(songs[0]).coverUrl,
      releaseDate: toSongDTO(songs[0]).releaseDate,
      durationSec: songs.reduce((a, s) => a + s.duration, 0),
      songs: songs.map(toSongDTO),
    });
  })
);

// ---- Collections (the four qenet scales, and occasions artists tag their songs with) ----

const collectionWhere = (slug: string) => {
  const c = COLLECTIONS.find((x) => x.slug === slug);
  if (!c) return null;
  return c.kind === 'scale' ? { approved: true, scaleType: { equals: c.slug, mode: 'insensitive' as const } } : { approved: true, occasions: { has: c.slug } };
};

discoverRouter.get(
  '/api/collections',
  h(async (_req, res) => {
    const rows = await Promise.all(
      COLLECTIONS.map(async (c) => {
        const where = collectionWhere(c.slug)!;
        const [count, top] = await Promise.all([prisma.song.count({ where }), prisma.song.findFirst({ where, orderBy: { playCount: 'desc' } })]);
        return { slug: c.slug, kind: c.kind, count, coverUrl: top ? toSongDTO(top).coverUrl : null };
      })
    );
    res.json(rows.filter((r) => r.count > 0));
  })
);

discoverRouter.get(
  '/api/collections/:slug',
  h(async (req, res) => {
    const where = collectionWhere(req.params.slug);
    if (!where) return res.status(404).json({ error: 'Collection not found' });
    const songs = await prisma.song.findMany({ where, include: withLyric, orderBy: [{ playCount: 'desc' }, { createdAt: 'desc' }], take: 200 });
    res.json({ slug: req.params.slug, songs: songs.map(toSongDTO) });
  })
);

// ---- Personal ----

discoverRouter.get(
  '/api/user/following',
  authenticateJWT,
  h(async (req, res) => {
    const rows = await prisma.follow.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      include: { artist: { include: { _count: { select: { followers: true } } } } },
    });
    res.json(rows.map((r) => toArtistDTO(r.artist)));
  })
);

discoverRouter.get(
  '/api/user/recent',
  authenticateJWT,
  h(async (req, res) => {
    const rows = await prisma.$queryRaw<{ songId: string }[]>`
      SELECT pe."songId" FROM "PlayEvent" pe JOIN "Song" s ON s.id = pe."songId" AND s.approved
      WHERE pe."userId" = ${req.user!.id} GROUP BY pe."songId" ORDER BY MAX(pe."createdAt") DESC LIMIT 20`;
    const songs = await prisma.song.findMany({ where: { id: { in: rows.map((r) => r.songId) } }, include: withLyric });
    const byId = new Map(songs.map((s) => [s.id, s]));
    res.json(rows.map((r) => byId.get(r.songId)).filter(Boolean).map((s) => toSongDTO(s!)));
  })
);

/**
 * "Made for you": songs scored by the artists, genres and scales this person likes, follows and plays.
 * Songs they already like or play a lot are left out, so it suggests something to discover.
 */
discoverRouter.get(
  '/api/user/for-you',
  authenticateJWT,
  h(async (req, res) => {
    const userId = req.user!.id;
    const [me, likes, follows, plays] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, select: { savedGenres: true } }),
      prisma.like.findMany({ where: { userId }, select: { songId: true, song: { select: { artistId: true, genre: true, scaleType: true } } }, orderBy: { createdAt: 'desc' }, take: 300 }),
      prisma.follow.findMany({ where: { userId }, select: { artistId: true } }),
      prisma.playEvent.groupBy({ by: ['songId'], where: { userId, createdAt: { gt: new Date(Date.now() - 90 * DAY) } }, _count: { _all: true } }),
    ]);
    const played = await prisma.song.findMany({ where: { id: { in: plays.map((p) => p.songId) } }, select: { id: true, artistId: true, genre: true, scaleType: true } });
    const playCount = new Map(plays.map((p) => [p.songId, p._count._all]));

    const weight = new Map<string, number>();
    const add = (k: string, n: number) => weight.set(k, (weight.get(k) ?? 0) + n);
    const learn = (s: { artistId: string; genre: string; scaleType: string | null }, n: number) => {
      add(`a:${s.artistId}`, n * 2);
      add(`g:${s.genre.toLowerCase()}`, n);
      if (s.scaleType) add(`s:${s.scaleType.toLowerCase()}`, n / 2);
    };
    likes.forEach((l) => learn(l.song, 3));
    played.forEach((s) => learn(s, Math.min(playCount.get(s.id) ?? 0, 5)));
    follows.forEach((f) => add(`a:${f.artistId}`, 12));
    (me?.savedGenres ?? []).forEach((g) => add(`g:${g.toLowerCase()}`, 4));
    if (weight.size === 0) return res.json({ personal: false, songs: [] });

    const known = new Set(likes.map((l) => l.songId));
    const pool = await prisma.song.findMany({ where: { approved: true }, include: withLyric, orderBy: [{ playCount: 'desc' }], take: 1000 });
    const scored = pool
      .filter((s) => !known.has(s.id) && (playCount.get(s.id) ?? 0) < 3)
      .map((s) => {
        const taste = (weight.get(`a:${s.artistId}`) ?? 0) + (weight.get(`g:${s.genre.toLowerCase()}`) ?? 0) + (s.scaleType ? weight.get(`s:${s.scaleType.toLowerCase()}`) ?? 0 : 0);
        const fresh = Date.now() - s.createdAt.getTime() < 30 * DAY ? 1.2 : 1;
        return { s, taste, score: taste * fresh + Math.log10(1 + s.playCount) / 10 };
      })
      .filter((x) => x.taste > 0)
      .sort((a, b) => b.score - a.score);
    // At most four songs per artist, so one favourite doesn't fill the list.
    const perArtist = new Map<string, number>();
    const picked = scored.filter(({ s }) => {
      const n = (perArtist.get(s.artistId) ?? 0) + 1;
      perArtist.set(s.artistId, n);
      return n <= 4;
    });
    res.json({ personal: true, songs: picked.slice(0, 20).map(({ s }) => toSongDTO(s)) });
  })
);
