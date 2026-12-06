import { Router, type Request, type Response, type NextFunction } from 'express';
import multer from 'multer';
import type { Prisma } from '@prisma/client';
import { prisma } from '../db';
import { h, str, isStringList } from '../http';
import { authenticateJWT, loadUser, requireRole } from '../auth/middleware';
import { toSongDTO, toLyricsDTO, DEFAULT_COVER } from '../dto';
import { transcodeAndUploadTrack } from '../transcoder';
import { artistForUser, canManageSong } from './catalog';
import { idDocUpload, prepareIdDocument, parseJsonField } from '../idDocuments';
import { processProfilePhoto } from '../images';
import { cleanOccasions } from '../../src/lib/collections';
import { parseSongRights } from '../../src/lib/songRights';

export const artistRouter = Router();

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 60 * 1024 * 1024, files: 2 } });

// Audio plus an optional cover image. Multer errors (file too large, wrong field) would otherwise be an HTML 500.
const audioUpload = (req: Request, res: Response, next: NextFunction) => {
  upload.fields([
    { name: 'audioFile', maxCount: 1 },
    { name: 'coverArt', maxCount: 1 },
  ])(req, res, (err: any) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: 'A file is too large (max 60 MB). Export the song as MP3 or M4A (320 kbps is fine) and try again.' });
    }
    return res.status(400).json({ error: `Upload failed: ${err.message}` });
  });
};
const uploadedFile = (req: Request, field: string) => (req.files as Record<string, Express.Multer.File[]> | undefined)?.[field]?.[0];

const SCALES = ['tizita', 'bati', 'ambassel', 'anchihoye', 'modern'];

// Auth + role are checked (against the DB) BEFORE the file is read into memory.
artistRouter.post(
  '/api/artist/upload-song',
  requireRole('artist', 'admin', 'superadmin'),
  audioUpload,
  h(async (req, res) => {
    const b = req.body || {};
    const audioFile = uploadedFile(req, 'audioFile');
    if (!audioFile) return res.status(400).json({ error: 'Please attach an audio file' });
    // Phones and browsers label the same file differently (an .m4a can be audio/mp4, audio/x-m4a or even
    // video/mp4), so the name is accepted too. ffmpeg then decides whether it really is audio.
    const audioName = /\.(mp3|m4a|aac|wav|flac|ogg|oga|opus|aif|aiff|wma|mp4)$/i.test(audioFile.originalname || '');
    if (!audioFile.mimetype.startsWith('audio/') && !(audioName && /^(video\/mp4|application\/octet-stream|)$/.test(audioFile.mimetype))) {
      return res.status(400).json({ error: 'Only audio files can be uploaded (MP3, M4A, WAV, FLAC, AAC or OGG).' });
    }

    // Release and rights details are checked before the slow audio conversion too.
    const parsed = parseSongRights(b);
    if (parsed.error !== undefined) return res.status(400).json({ error: parsed.error, code: 'BAD_RIGHTS' });
    const rights = { value: parsed.value! };
    if (rights.value.isrc && (await prisma.song.findFirst({ where: { isrc: rights.value.isrc }, select: { id: true } }))) {
      return res.status(409).json({ error: 'Another song on Zema already has this ISRC. Every recording has its own code: check it with your distributor.', code: 'ISRC_TAKEN' });
    }

    // Cover art is checked and processed BEFORE the slow audio conversion, so a bad image fails fast.
    let coverArtUrl = DEFAULT_COVER;
    const coverFile = uploadedFile(req, 'coverArt');
    let coverJpeg: Buffer | undefined;
    if (coverFile) {
      const processed = await processProfilePhoto(coverFile.buffer);
      if (!processed.jpeg) return res.status(400).json({ error: `Cover art: ${processed.error}` });
      coverJpeg = processed.jpeg;
    }

    // Artists always upload as themselves; staff may upload on behalf of a specific artist.
    const artist =
      req.user!.role === 'artist'
        ? await artistForUser(req.user!.id)
        : await prisma.artist.findUnique({ where: { id: String(b.artistId || '') } });
    if (!artist) {
      return res.status(req.user!.role === 'artist' ? 409 : 400).json({
        error: req.user!.role === 'artist' ? 'Your artist profile was not found. Please contact support.' : 'Staff uploads must specify a valid artistId',
      });
    }

    const songId = crypto.randomUUID();
    let media;
    try {
      media = await transcodeAndUploadTrack(songId, audioFile.buffer);
    } catch (err) {
      console.error('❌ Transcode/upload failed:', (err as Error).message);
      const storage = /storage|Could not store/i.test((err as Error).message);
      if ((err as { unreadable?: boolean }).unreadable) {
        return res.status(400).json({ error: "This file couldn't be read as audio. Try exporting it again as MP3 or M4A.", code: 'UNREADABLE_AUDIO' });
      }
      return res.status(storage ? 503 : 500).json({
        error: storage
          ? 'Song uploads are temporarily unavailable. Please try again later.'
          : "Zema couldn't convert this song right now. Please try again in a minute; if it keeps failing, contact support.",
      });
    }

    if (coverJpeg) {
      const img = await prisma.profileImage.create({ data: { ownerId: req.user!.id, size: coverJpeg.length, data: coverJpeg } });
      coverArtUrl = `/api/media/images/${img.id}`;
    }

    const lyricsText = str(b.lyricsText, 20000).replace(/\r\n?/g, '\n'); // forms send Windows line endings
    const song = await prisma.song.create({
      data: {
        id: songId,
        title: str(b.title, 200) || 'New Ethiopian Song',
        amharicTitle: str(b.amharicTitle, 200) || null,
        artistId: artist.id,
        artistName: artist.stageName,
        albumTitle: str(b.albumTitle, 200) || 'Single',
        genre: str(b.genre, 60) || 'Ethio-Pop',
        // Not guessed: a song only joins the Tizita collection if the artist says so.
        scaleType: SCALES.includes(b.scaleType) ? b.scaleType : 'modern',
        occasions: cleanOccasions(parseJsonField(b.occasions)),
        ...(media.durationSec ? { duration: media.durationSec } : {}), // else the schema default
        hlsMasterUrl: media.hlsMasterUrl,
        fileUrls: media.fileUrls as Prisma.InputJsonValue,
        coverArtUrl,
        releaseDate: new Date(`${rights.value.releaseDate}T00:00:00Z`),
        recordLabel: rights.value.recordLabel,
        isrc: rights.value.isrc,
        upc: rights.value.upc,
        copyrightOwner: rights.value.copyrightOwner,
        copyrightYear: rights.value.copyrightYear,
        explicit: rights.value.explicit,
        credits: rights.value.credits as unknown as Prisma.InputJsonValue,
        approved: false, // requires admin approval
        ...(lyricsText
          ? { lyric: { create: { content: lyricsText, status: 'pending', uploadedBy: req.user!.id } } }
          : {}),
      },
      include: { lyric: { select: { id: true } } },
    });
    res.status(201).json({ success: true, song: toSongDTO(song) });
  })
);

// The signed-in artist's own songs (all moderation states).
artistRouter.get(
  '/api/artist/songs',
  requireRole('artist', 'admin', 'superadmin'),
  h(async (req, res) => {
    const artist = await artistForUser(req.user!.id);
    if (!artist) return res.json([]);
    const rows = await prisma.song.findMany({
      where: { artistId: artist.id },
      include: { lyric: { select: { id: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(rows.map(toSongDTO));
  })
);

artistRouter.post(
  '/api/lyrics/:songId',
  requireRole('artist', 'admin', 'superadmin'),
  h(async (req, res) => {
    const { plainText, lrcLines } = req.body || {};
    const song = await prisma.song.findUnique({ where: { id: req.params.songId } });
    if (!song) return res.status(404).json({ error: 'Song not found' });
    if (!(await canManageSong(req, song))) return res.status(403).json({ error: 'You can only edit lyrics for your own songs' });

    if (plainText !== undefined && (typeof plainText !== 'string' || plainText.length > 20000)) {
      return res.status(400).json({ error: 'plainText must be text up to 20,000 characters' });
    }
    const validLines =
      lrcLines === undefined ||
      (Array.isArray(lrcLines) &&
        lrcLines.length <= 1000 &&
        lrcLines.every((l: any) => l && typeof l.time === 'number' && typeof l.text === 'string' && l.text.length <= 500));
    if (!validLines) return res.status(400).json({ error: 'lrcLines must be a list of { time, text }' });

    const lines = lrcLines as Prisma.InputJsonValue | undefined;
    const lyric = await prisma.lyric.upsert({
      where: { songId: song.id },
      create: {
        songId: song.id,
        content: plainText || '',
        lrcLines: lines ?? [],
        isSynced: Array.isArray(lrcLines) && lrcLines.length > 0,
        status: 'pending',
        uploadedBy: req.user!.id,
      },
      update: {
        ...(plainText !== undefined ? { content: plainText } : {}),
        ...(lines !== undefined ? { lrcLines: lines, isSynced: (lrcLines as unknown[]).length > 0 } : {}),
        status: 'pending', // every edit goes back through moderation
        rejectionReason: null,
        uploadedBy: req.user!.id,
      },
    });
    res.json({ success: true, lyrics: toLyricsDTO(lyric) });
  })
);

// ---- Artist verification applications ----

artistRouter.post(
  '/api/artist/apply',
  authenticateJWT,
  loadUser,
  idDocUpload,
  h(async (req, res) => {
    const b = req.body || {};
    const stageName = str(b.stageName, 100);
    if (!stageName) return res.status(400).json({ error: 'Stage name is required' });
    if (req.user!.role !== 'listener') {
      return res.status(400).json({ error: 'Only listener accounts can apply to become an artist' });
    }
    const pending = await prisma.artistApplication.findFirst({ where: { userId: req.user!.id, status: 'pending' } });
    if (pending) return res.status(409).json({ error: 'You already have an application under review' });
    // No two artists may share a stage name (stops copies and impersonation of well-known artists).
    const nameTaken = await prisma.artist.findFirst({ where: { removedAt: null, stageName: { equals: stageName, mode: 'insensitive' } }, select: { id: true } });
    if (nameTaken) return res.status(409).json({ error: 'Another artist already uses that name. If it is you, contact support.', code: 'STAGE_NAME_TAKEN' });

    const idDoc = prepareIdDocument(req.file);
    if (!idDoc.doc) return res.status(400).json({ error: idDoc.error, code: 'ID_DOCUMENT_REQUIRED' });

    const genres = parseJsonField<unknown>(b.genres);
    const socials = parseJsonField<Record<string, unknown>>(b.socials);
    const application = await prisma.artistApplication.create({
      data: {
        userId: req.user!.id,
        stageName,
        bio: str(b.bio, 2000),
        genres: isStringList(genres, 10, 40) ? (genres as string[]) : [],
        socialLinks:
          socials && typeof socials === 'object'
            ? { instagram: str(socials.instagram, 200), tiktok: str(socials.tiktok, 200), facebook: str(socials.facebook, 200) }
            : undefined,
        portfolioLink: str(b.portfolioLink, 300) || null,
        idDocument: { create: idDoc.doc },
      },
      include: { idDocument: { select: { fileName: true, size: true } } },
    });
    res.status(201).json({ success: true, application });
  })
);

// Add or replace the ID document on your own pending application (e.g. a clearer photo).
artistRouter.post(
  '/api/artist/application/id-document',
  authenticateJWT,
  loadUser,
  idDocUpload,
  h(async (req, res) => {
    const pending = await prisma.artistApplication.findFirst({ where: { userId: req.user!.id, status: 'pending' } });
    if (!pending) return res.status(404).json({ error: 'You have no application under review' });
    const idDoc = prepareIdDocument(req.file);
    if (!idDoc.doc) return res.status(400).json({ error: idDoc.error });
    await prisma.artistIdDocument.upsert({
      where: { applicationId: pending.id },
      create: { applicationId: pending.id, ...idDoc.doc },
      update: { ...idDoc.doc, createdAt: new Date() },
    });
    res.json({ success: true, fileName: idDoc.doc.fileName });
  })
);

artistRouter.get(
  '/api/artist/application',
  authenticateJWT,
  h(async (req, res) => {
    const application = await prisma.artistApplication.findFirst({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      include: { idDocument: { select: { fileName: true, size: true, createdAt: true } } },
    });
    res.json({ application });
  })
);
