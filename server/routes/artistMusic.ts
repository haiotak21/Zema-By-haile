// Artist Studio → My Music: the artist's own songs with their real moderation state, and the actions
// an artist can take on them (edit details, change cover, take down, submit again).
import { Router, type Request, type Response, type NextFunction } from 'express';
import multer from 'multer';
import { prisma } from '../db';
import { h, str } from '../http';
import { requireRole, isStaff } from '../auth/middleware';
import { audit } from '../audit';
import { artistForUser } from './catalog';
import { processProfilePhoto } from '../images';
import { invalidateSearchIndex } from '../search';
import { DEFAULT_COVER } from '../dto';
import { cleanOccasions } from '../../src/lib/collections';

export const artistMusicRouter = Router();
const artistOrStaff = requireRole('artist', 'admin', 'superadmin');

// Songs the platform took down can't be put back by the artist (copyright takedowns, deleted accounts).
const LOCKED_REASONS = [/^Removed after copyright claim/i, /deleted their account/i];
const isLocked = (reason: string | null) => Boolean(reason && LOCKED_REASONS.some((r) => r.test(reason)));

const coverUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024, files: 1 } });

/** The song, if the signed-in user may manage it (its artist, or staff). */
async function ownSong(req: Request) {
  const song = await prisma.song.findUnique({ where: { id: req.params.id } });
  if (!song) return null;
  if (isStaff(req)) return song;
  const mine = await artistForUser(req.user!.id);
  return mine && mine.id === song.artistId ? song : null;
}

const toItem = (s: {
  id: string;
  title: string;
  amharicTitle: string | null;
  albumTitle: string;
  genre: string;
  scaleType: string | null;
  occasions: string[];
  duration: number;
  coverArtUrl: string | null;
  playCount: number;
  moderationStatus: string;
  rejectionReason: string | null;
  createdAt: Date;
  releaseDate: Date;
  _count?: { likes: number };
  lyric?: { status: string; rejectionReason: string | null; isSynced: boolean } | null;
}) => ({
  id: s.id,
  title: s.title,
  amharicTitle: s.amharicTitle,
  albumTitle: s.albumTitle,
  genre: s.genre,
  scaleType: s.scaleType,
  occasions: s.occasions,
  duration: s.duration,
  coverUrl: s.coverArtUrl || DEFAULT_COVER,
  plays: s.playCount,
  likes: s._count?.likes ?? 0,
  status: s.moderationStatus as 'approved' | 'pending' | 'rejected' | 'withdrawn',
  rejectionReason: s.rejectionReason,
  canResubmit: (s.moderationStatus === 'rejected' || s.moderationStatus === 'withdrawn') && !isLocked(s.rejectionReason),
  uploadedAt: s.createdAt,
  releaseDate: s.releaseDate.toISOString().slice(0, 10),
  lyrics: s.lyric ? { status: s.lyric.status, rejectionReason: s.lyric.rejectionReason, synced: s.lyric.isSynced } : null,
});

const include = {
  _count: { select: { likes: true } },
  lyric: { select: { status: true, rejectionReason: true, isSynced: true } },
} as const;

artistMusicRouter.get(
  '/api/artist/catalog',
  artistOrStaff,
  h(async (req, res) => {
    const artist = await artistForUser(req.user!.id);
    if (!artist) return res.json({ artist: null, songs: [] });
    const songs = await prisma.song.findMany({ where: { artistId: artist.id }, include, orderBy: { createdAt: 'desc' } });
    res.json({ artist: { id: artist.id, stageName: artist.stageName }, songs: songs.map(toItem) });
  })
);

artistMusicRouter.patch(
  '/api/artist/songs/:id',
  artistOrStaff,
  h(async (req, res) => {
    const song = await ownSong(req);
    if (!song) return res.status(404).json({ error: 'Song not found' });
    const b = req.body || {};
    const data: Record<string, string | string[] | null> = {};
    if (b.title !== undefined) {
      const title = str(b.title, 200);
      if (!title) return res.status(400).json({ error: 'The title cannot be empty.' });
      data.title = title;
    }
    if (b.amharicTitle !== undefined) data.amharicTitle = str(b.amharicTitle, 200) || null;
    if (b.albumTitle !== undefined) data.albumTitle = str(b.albumTitle, 200) || 'Single';
    if (b.genre !== undefined) {
      const genre = str(b.genre, 60);
      if (!genre) return res.status(400).json({ error: 'Choose a genre.' });
      data.genre = genre;
    }
    if (b.scaleType !== undefined) {
      if (!['tizita', 'bati', 'ambassel', 'anchihoye', 'modern'].includes(b.scaleType)) return res.status(400).json({ error: 'Choose a scale.' });
      data.scaleType = b.scaleType;
    }
    if (b.occasions !== undefined) data.occasions = cleanOccasions(b.occasions);
    if (!Object.keys(data).length) return res.status(400).json({ error: 'Nothing to change.' });
    const updated = await prisma.song.update({ where: { id: song.id }, data, include });
    await audit(req.user!.id, 'EDIT_SONG_DETAILS', song.id, { before: { title: song.title, albumTitle: song.albumTitle, genre: song.genre }, after: data });
    if (song.approved) invalidateSearchIndex();
    res.json({ success: true, song: toItem(updated) });
  })
);

artistMusicRouter.post(
  '/api/artist/songs/:id/cover',
  artistOrStaff,
  (req: Request, res: Response, next: NextFunction) =>
    coverUpload.single('cover')(req, res, (err: any) => {
      if (!err) return next();
      return res.status(err.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'The image is too large (max 25 MB).' : `Upload failed: ${err.message}` });
    }),
  h(async (req, res) => {
    const song = await ownSong(req);
    if (!song) return res.status(404).json({ error: 'Song not found' });
    if (!req.file) return res.status(400).json({ error: 'Choose an image.' });
    const { jpeg, error } = await processProfilePhoto(req.file.buffer);
    if (!jpeg) return res.status(400).json({ error });
    const img = await prisma.profileImage.create({ data: { ownerId: req.user!.id, size: jpeg.length, data: jpeg } });
    const oldId = song.coverArtUrl?.startsWith('/api/media/images/') ? song.coverArtUrl.slice('/api/media/images/'.length) : null;
    const updated = await prisma.song.update({ where: { id: song.id }, data: { coverArtUrl: `/api/media/images/${img.id}` }, include });
    if (oldId) await prisma.profileImage.deleteMany({ where: { id: oldId } });
    await audit(req.user!.id, 'CHANGE_SONG_COVER', song.id);
    res.json({ success: true, song: toItem(updated) });
  })
);

// Take a song off Zema (it keeps its plays and earnings history). It can be submitted again later.
artistMusicRouter.post(
  '/api/artist/songs/:id/withdraw',
  artistOrStaff,
  h(async (req, res) => {
    const song = await ownSong(req);
    if (!song) return res.status(404).json({ error: 'Song not found' });
    if (song.moderationStatus !== 'approved' && song.moderationStatus !== 'pending') {
      return res.status(409).json({ error: 'Only live songs or songs in review can be taken down.' });
    }
    const updated = await prisma.song.update({
      where: { id: song.id },
      data: { approved: false, moderationStatus: 'withdrawn', rejectionReason: 'Taken down by the artist', isFeatured: false, isTrending: false },
      include,
    });
    invalidateSearchIndex();
    await audit(req.user!.id, 'WITHDRAW_SONG', song.id);
    res.json({ success: true, song: toItem(updated) });
  })
);

// Send a rejected or taken-down song back to the review queue.
artistMusicRouter.post(
  '/api/artist/songs/:id/resubmit',
  artistOrStaff,
  h(async (req, res) => {
    const song = await ownSong(req);
    if (!song) return res.status(404).json({ error: 'Song not found' });
    if (song.moderationStatus !== 'rejected' && song.moderationStatus !== 'withdrawn') {
      return res.status(409).json({ error: 'Only rejected or taken-down songs can be submitted again.' });
    }
    if (isLocked(song.rejectionReason)) {
      return res.status(403).json({ error: 'This song was removed by Zema and cannot be resubmitted. Contact support if you think this is a mistake.' });
    }
    const updated = await prisma.song.update({
      where: { id: song.id },
      data: { approved: false, moderationStatus: 'pending', rejectionReason: null },
      include,
    });
    await audit(req.user!.id, 'RESUBMIT_SONG', song.id);
    res.json({ success: true, song: toItem(updated) });
  })
);
