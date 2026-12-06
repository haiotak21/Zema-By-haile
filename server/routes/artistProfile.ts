// The artist's own public profile (stage name, bio, genre, photo, social links) + public image serving.
import { Router, type Request, type Response, type NextFunction } from 'express';
import multer from 'multer';
import type { Prisma } from '@prisma/client';
import { prisma } from '../db';
import { h, str, createRateLimiter } from '../http';
import { requireRole } from '../auth/middleware';
import { audit } from '../audit';
import { artistForUser } from './catalog';
import { processProfilePhoto, PHOTO_MAX_BYTES } from '../images';
import { avatarFor } from '../../src/lib/covers';
import { toPublicUser } from '../users';
import { invalidateSearchIndex } from '../search';

export const artistProfileRouter = Router();

const STAGE_NAME_COOLDOWN_MS = 30 * 86400_000;
const IMAGE_PREFIX = '/api/media/images/';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: PHOTO_MAX_BYTES, files: 1 } });
const photoUpload = (req: Request, res: Response, next: NextFunction) =>
  upload.single('photo')(req, res, (err: any) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'The photo is too large (max 6 MB).' });
    return res.status(400).json({ error: `Upload failed: ${err.message}` });
  });

const photoLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 20,
  key: (req) => `photo|${req.user?.id || req.ip}`,
  message: 'Too many photo uploads. Please wait an hour.',
});

const SOCIAL_KEYS = ['instagram', 'tiktok', 'facebook', 'youtube'] as const;

function toProfile(a: { stageName: string; bio: string; genre: string; imageUrl: string | null; socialLinks: unknown; verified: boolean; stageNameChangedAt: Date | null }) {
  const social = (a.socialLinks && typeof a.socialLinks === 'object' ? a.socialLinks : {}) as Record<string, string>;
  const nextChange = a.stageNameChangedAt ? new Date(a.stageNameChangedAt.getTime() + STAGE_NAME_COOLDOWN_MS) : null;
  return {
    stageName: a.stageName,
    bio: a.bio,
    genre: a.genre,
    imageUrl: avatarFor(a.imageUrl, a.stageName),
    hasCustomPhoto: Boolean(a.imageUrl?.startsWith(IMAGE_PREFIX)),
    socialLinks: Object.fromEntries(SOCIAL_KEYS.map((k) => [k, social[k] || ''])),
    verified: a.verified,
    stageNameChangeAvailableAt: nextChange && nextChange.getTime() > Date.now() ? nextChange : null,
  };
}

artistProfileRouter.get(
  '/api/artist/profile',
  requireRole('artist'),
  h(async (req, res) => {
    const artist = await artistForUser(req.user!.id);
    if (!artist) return res.status(404).json({ error: 'No artist profile is linked to this account.' });
    // Photos uploaded before the account picture followed the artist photo: copy it over once.
    if (artist.imageUrl?.startsWith(IMAGE_PREFIX)) {
      await prisma.user.updateMany({ where: { id: req.user!.id, avatarUrl: null }, data: { avatarUrl: artist.imageUrl } });
    }
    res.json({ profile: toProfile(artist) });
  })
);

artistProfileRouter.patch(
  '/api/artist/profile',
  requireRole('artist'),
  h(async (req, res) => {
    const artist = await artistForUser(req.user!.id);
    if (!artist) return res.status(404).json({ error: 'No artist profile is linked to this account.' });
    const b = req.body || {};
    const data: Prisma.ArtistUpdateInput = {};

    if (b.bio !== undefined) data.bio = str(b.bio, 2000);
    if (b.genre !== undefined) {
      const genre = str(b.genre, 40);
      if (!genre) return res.status(400).json({ error: 'Choose your main genre.' });
      data.genre = genre;
    }
    if (b.socialLinks !== undefined) {
      if (!b.socialLinks || typeof b.socialLinks !== 'object') return res.status(400).json({ error: 'socialLinks must be an object' });
      const links: Record<string, string> = {};
      for (const k of SOCIAL_KEYS) {
        const v = str(b.socialLinks[k], 200);
        if (v && /^(javascript|data):/i.test(v)) return res.status(400).json({ error: `The ${k} link is not valid.` });
        if (v) links[k] = v;
      }
      data.socialLinks = links;
    }

    let stageNameChange: { from: string; to: string } | null = null;
    if (b.stageName !== undefined) {
      const stageName = str(b.stageName, 100).replace(/\s+/g, ' ');
      if (stageName.length < 2) return res.status(400).json({ error: 'Your stage name must be at least 2 characters.' });
      if (stageName !== artist.stageName) {
        if (artist.stageNameChangedAt && Date.now() - artist.stageNameChangedAt.getTime() < STAGE_NAME_COOLDOWN_MS) {
          const when = new Date(artist.stageNameChangedAt.getTime() + STAGE_NAME_COOLDOWN_MS).toLocaleDateString('en-GB');
          return res.status(429).json({ error: `You can change your stage name again on ${when}.`, code: 'STAGE_NAME_COOLDOWN' });
        }
        // No two artists may share a stage name (stops impersonation of well-known artists).
        const taken = await prisma.artist.findFirst({
          where: { id: { not: artist.id }, removedAt: null, stageName: { equals: stageName, mode: 'insensitive' } },
          select: { id: true },
        });
        if (taken) return res.status(409).json({ error: 'Another artist already uses that name. If it is you, contact support.' });
        data.stageName = stageName;
        data.name = stageName;
        data.stageNameChangedAt = new Date();
        stageNameChange = { from: artist.stageName, to: stageName };
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const a = await tx.artist.update({ where: { id: artist.id }, data });
      // Song lists show a copy of the artist name; keep it in step.
      if (stageNameChange) await tx.song.updateMany({ where: { artistId: artist.id }, data: { artistName: stageNameChange.to } });
      return a;
    });
    if (stageNameChange) {
      invalidateSearchIndex();
      await audit(req.user!.id, 'CHANGE_STAGE_NAME', artist.id, stageNameChange);
    }
    res.json({ success: true, profile: toProfile(updated) });
  })
);

artistProfileRouter.post(
  '/api/artist/profile/photo',
  requireRole('artist'),
  photoLimiter,
  photoUpload,
  h(async (req, res) => {
    const artist = await artistForUser(req.user!.id);
    if (!artist) return res.status(404).json({ error: 'No artist profile is linked to this account.' });
    if (!req.file) return res.status(400).json({ error: 'Choose a photo to upload.' });
    const { jpeg, error } = await processProfilePhoto(req.file.buffer);
    if (!jpeg) return res.status(400).json({ error });

    const img = await prisma.profileImage.create({ data: { ownerId: req.user!.id, size: jpeg.length, data: jpeg } });
    const oldId = artist.imageUrl?.startsWith(IMAGE_PREFIX) ? artist.imageUrl.slice(IMAGE_PREFIX.length) : null;
    const newUrl = `${IMAGE_PREFIX}${img.id}`;
    const updated = await prisma.artist.update({ where: { id: artist.id }, data: { imageUrl: newUrl } });
    // The artist's account picture (top bar, comments, admin lists) follows the artist photo, unless the
    // person chose a different picture for their account (for example their Google photo).
    const account = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
    const followsArtistPhoto = !account.avatarUrl || account.avatarUrl === artist.imageUrl;
    const user = followsArtistPhoto ? await prisma.user.update({ where: { id: account.id }, data: { avatarUrl: newUrl } }) : account;
    if (oldId) await prisma.profileImage.deleteMany({ where: { id: oldId, ownerId: req.user!.id } });
    res.json({ success: true, profile: toProfile(updated), user: toPublicUser(user) });
  })
);

// Public, immutable images (a new upload always gets a new id).
artistProfileRouter.get(
  '/api/media/images/:id',
  h(async (req, res) => {
    if (!/^[0-9a-f-]{36}$/i.test(req.params.id)) return res.status(404).end();
    const img = await prisma.profileImage.findUnique({ where: { id: req.params.id } });
    if (!img) return res.status(404).end();
    res.setHeader('Content-Type', img.mimeType);
    res.setHeader('Content-Length', String(img.size));
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.end(Buffer.from(img.data));
  })
);
