import { Router } from 'express';
import { prisma } from '../db';
import { notify } from '../notifications';
import { h, str } from '../http';
import { authenticateJWT, optionalAuth } from '../auth/middleware';
import { toPlaylistDTO, toSongDTO } from '../dto';

export const libraryRouter = Router();

const MAX_PLAYLIST_SONGS = 1000;

/** Keep only ids of approved songs that exist, preserving order and removing duplicates. */
async function validSongIds(ids: unknown): Promise<string[]> {
  if (!Array.isArray(ids)) return [];
  const unique = Array.from(new Set(ids.filter((x): x is string => typeof x === 'string'))).slice(0, MAX_PLAYLIST_SONGS);
  if (unique.length === 0) return [];
  const found = await prisma.song.findMany({ where: { id: { in: unique }, approved: true }, select: { id: true } });
  const ok = new Set(found.map((s) => s.id));
  return unique.filter((id) => ok.has(id));
}

async function ownPlaylist(id: string, userId: string) {
  const playlist = await prisma.playlist.findUnique({ where: { id } });
  if (!playlist) return { error: 404 as const };
  if (playlist.userId !== userId) return { error: 403 as const };
  return { playlist };
}

libraryRouter.post(
  '/api/playlists',
  authenticateJWT,
  h(async (req, res) => {
    const title = str(req.body?.title, 120);
    if (!title) return res.status(400).json({ error: 'Playlist title is required' });
    const playlist = await prisma.playlist.create({
      data: {
        title,
        description: str(req.body?.description, 500) || null,
        isPublic: req.body?.isPublic === true,
        userId: req.user!.id,
        songIds: await validSongIds(req.body?.songIds),
      },
    });
    res.status(201).json(toPlaylistDTO(playlist));
  })
);

libraryRouter.get(
  '/api/playlists',
  authenticateJWT,
  h(async (req, res) => {
    const rows = await prisma.playlist.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: 'asc' } });
    res.json(rows.map(toPlaylistDTO));
  })
);

// A playlist with its songs. Public playlists are readable by anyone; private ones only by the owner.
libraryRouter.get(
  '/api/playlists/:id',
  optionalAuth,
  h(async (req, res) => {
    const playlist = await prisma.playlist.findUnique({ where: { id: req.params.id } });
    if (!playlist || (!playlist.isPublic && playlist.userId !== req.user?.id)) {
      return res.status(404).json({ error: 'Playlist not found' });
    }
    const songs = await prisma.song.findMany({
      where: { id: { in: playlist.songIds }, approved: true },
      include: { lyric: { select: { id: true } } },
    });
    const byId = new Map(songs.map((s) => [s.id, s]));
    res.json({
      ...toPlaylistDTO(playlist),
      songs: playlist.songIds.map((id) => byId.get(id)).filter(Boolean).map((s) => toSongDTO(s!)),
    });
  })
);

libraryRouter.patch(
  '/api/playlists/:id',
  authenticateJWT,
  h(async (req, res) => {
    const r = await ownPlaylist(req.params.id, req.user!.id);
    if ('error' in r) return res.status(r.error).json({ error: r.error === 404 ? 'Playlist not found' : 'You can only edit your own playlists' });
    const b = req.body || {};
    const updated = await prisma.playlist.update({
      where: { id: r.playlist.id },
      data: {
        ...(typeof b.title === 'string' && b.title.trim() ? { title: str(b.title, 120) } : {}),
        ...(typeof b.description === 'string' ? { description: str(b.description, 500) } : {}),
        ...(typeof b.isPublic === 'boolean' ? { isPublic: b.isPublic } : {}),
        ...(Array.isArray(b.songIds) ? { songIds: await validSongIds(b.songIds) } : {}),
      },
    });
    res.json(toPlaylistDTO(updated));
  })
);

libraryRouter.delete(
  '/api/playlists/:id',
  authenticateJWT,
  h(async (req, res) => {
    const r = await ownPlaylist(req.params.id, req.user!.id);
    if ('error' in r) return res.status(r.error).json({ error: r.error === 404 ? 'Playlist not found' : 'You can only delete your own playlists' });
    await prisma.playlist.delete({ where: { id: r.playlist.id } });
    res.json({ success: true });
  })
);

libraryRouter.post(
  '/api/playlists/:id/songs',
  authenticateJWT,
  h(async (req, res) => {
    const songId = str(req.body?.songId, 100);
    if (!songId) return res.status(400).json({ error: 'songId is required' });
    const r = await ownPlaylist(req.params.id, req.user!.id);
    if ('error' in r) return res.status(r.error).json({ error: r.error === 404 ? 'Playlist not found' : 'You can only edit your own playlists' });
    if ((await validSongIds([songId])).length === 0) return res.status(404).json({ error: 'Song not found' });
    if (r.playlist.songIds.length >= MAX_PLAYLIST_SONGS) return res.status(400).json({ error: 'Playlist is full' });

    const updated = await prisma.playlist.update({
      where: { id: r.playlist.id },
      data: { songIds: Array.from(new Set([...r.playlist.songIds, songId])) },
    });
    res.json(toPlaylistDTO(updated));
  })
);

libraryRouter.delete(
  '/api/playlists/:id/songs/:songId',
  authenticateJWT,
  h(async (req, res) => {
    const r = await ownPlaylist(req.params.id, req.user!.id);
    if ('error' in r) return res.status(r.error).json({ error: r.error === 404 ? 'Playlist not found' : 'You can only edit your own playlists' });
    const updated = await prisma.playlist.update({
      where: { id: r.playlist.id },
      data: { songIds: r.playlist.songIds.filter((id) => id !== req.params.songId) },
    });
    res.json(toPlaylistDTO(updated));
  })
);

// Likes (toggle)
libraryRouter.post(
  '/api/songs/:id/like',
  authenticateJWT,
  h(async (req, res) => {
    const songId = req.params.id;
    const song = await prisma.song.findFirst({ where: { id: songId, approved: true }, select: { id: true } });
    if (!song) return res.status(404).json({ error: 'Song not found' });
    const key = { userId_songId: { userId: req.user!.id, songId } };
    const existing = await prisma.like.findUnique({ where: key });
    if (existing) {
      await prisma.like.delete({ where: { id: existing.id } });
      return res.json({ liked: false, songId });
    }
    try {
      await prisma.like.create({ data: { userId: req.user!.id, songId } });
    } catch (err: any) {
      if (err?.code !== 'P2002') throw err; // double-click race: already liked
    }
    res.json({ liked: true, songId });
  })
);

// Has the signed-in user liked this song? (Used by the player's heart button.)
libraryRouter.get(
  '/api/songs/:id/liked',
  authenticateJWT,
  h(async (req, res) => {
    const like = await prisma.like.findUnique({ where: { userId_songId: { userId: req.user!.id, songId: req.params.id } }, select: { id: true } });
    res.json({ liked: Boolean(like) });
  })
);

libraryRouter.get(
  '/api/user/likes',
  authenticateJWT,
  h(async (req, res) => {
    const likes = await prisma.like.findMany({
      where: { userId: req.user!.id, song: { approved: true } },
      include: { song: { include: { lyric: { select: { id: true } } } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(likes.map((l) => ({ id: l.id, songId: l.songId, createdAt: l.createdAt, song: toSongDTO(l.song) })));
  })
);

// Follows (toggle)
libraryRouter.post(
  '/api/artists/:id/follow',
  authenticateJWT,
  h(async (req, res) => {
    const artistId = req.params.id;
    if (!(await prisma.artist.findUnique({ where: { id: artistId }, select: { id: true } }))) {
      return res.status(404).json({ error: 'Artist not found' });
    }
    const key = { userId_artistId: { userId: req.user!.id, artistId } };
    const existing = await prisma.follow.findUnique({ where: key });
    if (existing) {
      await prisma.follow.delete({ where: { id: existing.id } });
      return res.json({ following: false, artistId });
    }
    try {
      await prisma.follow.create({ data: { userId: req.user!.id, artistId } });
      // One "new follower" notification per follower per day (so follow/unfollow toggling can't spam).
      const target = await prisma.artist.findUnique({ where: { id: artistId }, select: { userId: true } });
      if (target?.userId && target.userId !== req.user!.id) {
        const recent = await prisma.notification.findFirst({
          where: { userId: target.userId, type: 'new_follower', refId: req.user!.id, createdAt: { gt: new Date(Date.now() - 86400_000) } },
          select: { id: true },
        });
        if (!recent) {
          await notify(target.userId, {
            type: 'new_follower',
            title: `${req.user!.name || 'A listener'} started following you`,
            body: 'You have a new follower on Zema.',
            link: '/studio',
            refId: req.user!.id,
          });
        }
      }
    } catch (err: any) {
      if (err?.code !== 'P2002') throw err;
    }
    res.json({ following: true, artistId });
  })
);

libraryRouter.get(
  '/api/user/follows',
  authenticateJWT,
  h(async (req, res) => {
    const follows = await prisma.follow.findMany({ where: { userId: req.user!.id }, select: { artistId: true } });
    res.json(follows.map((f) => f.artistId));
  })
);
