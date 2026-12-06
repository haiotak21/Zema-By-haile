// Podcasts: shows and episodes that staff upload, which anyone can listen to. Episodes use the same
// audio pipeline as songs (converted to MP3, stored in R2), in two qualities suited to speech.
import { Router } from 'express';
import crypto from 'node:crypto';
import type { PodcastShow, PodcastEpisode } from '@prisma/client';
import { prisma } from '../db';
import { h, str, createRateLimiter } from '../http';
import { requireRole, optionalAuth, authenticateJWT, isStaff } from '../auth/middleware';
import { audit } from '../audit';
import { DEFAULT_COVER } from '../dto';
import { transcodeAndUploadEpisode } from '../transcoder';
import { isR2Configured, getPresignedR2StreamUrl, r2LocationFromUrl, deleteMediaFromR2 } from '../r2';
import { bestFileFor } from '../../src/lib/quality';
import { formUpload, uploadedFile, saveImage, deleteImage, parseDate, bool } from '../contentHelpers';
import { runScheduledPublishing } from '../scheduled';

export const podcastsRouter = Router();
const staff = requireRole('admin', 'superadmin');
const ID = /^[0-9a-f-]{36}$/i;

const liveEpisode = () => ({ publishAt: { lte: new Date() } });

const toShow = (s: PodcastShow, extra: { episodeCount?: number; latestAt?: Date | null; followers?: number } = {}) => ({
  id: s.id,
  title: s.title,
  host: s.host,
  description: s.description,
  category: s.category,
  coverUrl: s.coverUrl || DEFAULT_COVER,
  episodeCount: extra.episodeCount ?? 0,
  latestEpisodeAt: extra.latestAt ?? null,
  followers: extra.followers ?? 0,
});

const toEpisode = (e: PodcastEpisode) => ({
  id: e.id,
  showId: e.showId,
  title: e.title,
  description: e.description,
  episodeNumber: e.episodeNumber,
  duration: e.duration,
  publishAt: e.publishAt,
  plays: e.playCount,
});

// ---------------------------------------------------------------------------
// Public
// ---------------------------------------------------------------------------
podcastsRouter.get(
  '/api/podcasts',
  h(async (_req, res) => {
    const shows = await prisma.podcastShow.findMany({
      where: { published: true, episodes: { some: liveEpisode() } },
      include: {
        _count: { select: { episodes: { where: liveEpisode() }, followers: true } },
        episodes: { where: liveEpisode(), orderBy: { publishAt: 'desc' }, take: 1, select: { publishAt: true } },
      },
    });
    const list = shows
      .map((s) => toShow(s, { episodeCount: s._count.episodes, followers: s._count.followers, latestAt: s.episodes[0]?.publishAt ?? null }))
      .sort((a, b) => new Date(b.latestEpisodeAt!).getTime() - new Date(a.latestEpisodeAt!).getTime());
    res.json(list);
  })
);

podcastsRouter.get(
  '/api/podcasts/:id',
  optionalAuth,
  h(async (req, res) => {
    if (!ID.test(req.params.id)) return res.status(404).json({ error: 'Podcast not found' });
    const staffView = isStaff(req);
    const show = await prisma.podcastShow.findUnique({
      where: { id: req.params.id },
      include: {
        _count: { select: { followers: true } },
        episodes: { where: staffView ? {} : liveEpisode(), orderBy: { publishAt: 'desc' } },
      },
    });
    if (!show || (!show.published && !staffView)) return res.status(404).json({ error: 'Podcast not found' });
    const following = req.user
      ? Boolean(await prisma.podcastFollow.findUnique({ where: { userId_showId: { userId: req.user.id, showId: show.id } } }))
      : false;
    res.json({
      show: toShow(show, { episodeCount: show.episodes.length, followers: show._count.followers, latestAt: show.episodes[0]?.publishAt ?? null }),
      episodes: show.episodes.map(toEpisode),
      following,
    });
  })
);

podcastsRouter.post(
  '/api/podcasts/:id/follow',
  authenticateJWT,
  h(async (req, res) => {
    const show = ID.test(req.params.id) ? await prisma.podcastShow.findUnique({ where: { id: req.params.id } }) : null;
    if (!show || !show.published) return res.status(404).json({ error: 'Podcast not found' });
    await prisma.podcastFollow.upsert({
      where: { userId_showId: { userId: req.user!.id, showId: show.id } },
      create: { userId: req.user!.id, showId: show.id },
      update: {},
    });
    res.json({ following: true, followers: await prisma.podcastFollow.count({ where: { showId: show.id } }) });
  })
);

podcastsRouter.delete(
  '/api/podcasts/:id/follow',
  authenticateJWT,
  h(async (req, res) => {
    await prisma.podcastFollow.deleteMany({ where: { userId: req.user!.id, showId: req.params.id } });
    res.json({ following: false, followers: await prisma.podcastFollow.count({ where: { showId: req.params.id } }) });
  })
);

/** Shows the signed-in person follows (for their library). */
podcastsRouter.get(
  '/api/user/podcasts',
  authenticateJWT,
  h(async (req, res) => {
    const follows = await prisma.podcastFollow.findMany({
      where: { userId: req.user!.id, show: { published: true } },
      include: { show: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json(follows.map((f) => toShow(f.show)));
  })
);

/** An episode the person may hear: live and in a published show (staff hear everything). */
async function playableEpisode(id: string, staffView: boolean) {
  if (!ID.test(id)) return null;
  const ep = await prisma.podcastEpisode.findUnique({ where: { id }, include: { show: { select: { published: true } } } });
  if (!ep) return null;
  if (!staffView && (!ep.show.published || ep.publishAt > new Date())) return null;
  return ep;
}

podcastsRouter.get(
  '/api/podcasts/episodes/:id/stream',
  optionalAuth,
  h(async (req, res) => {
    const ep = await playableEpisode(req.params.id, isStaff(req));
    if (!ep) return res.status(404).json({ error: 'Episode not found' });
    const quality = String(req.query.quality || '128k');
    const rawUrl = bestFileFor(ep.fileUrls as Record<string, string>, quality);
    if (!rawUrl) return res.status(404).json({ error: 'Episode audio not found' });
    let streamUrl = rawUrl;
    const loc = r2LocationFromUrl(rawUrl);
    if (loc && isR2Configured) streamUrl = await getPresignedR2StreamUrl(loc.key, 3600, loc.bucket);
    res.json({ episodeId: ep.id, streamUrl, duration: ep.duration });
  })
);

// One play per listener per episode every 10 minutes (pausing and resuming shouldn't count again).
const playLimiter = createRateLimiter({ windowMs: 10 * 60_000, max: 1, key: (req) => `ep:${req.ip}:${req.params.id}`, message: 'Already counted.' });
podcastsRouter.post(
  '/api/podcasts/episodes/:id/play',
  playLimiter,
  optionalAuth,
  h(async (req, res) => {
    const ep = await playableEpisode(req.params.id, false);
    if (!ep) return res.status(404).json({ error: 'Episode not found' });
    await prisma.podcastEpisode.update({ where: { id: ep.id }, data: { playCount: { increment: 1 } } });
    res.json({ success: true });
  })
);

// ---------------------------------------------------------------------------
// Staff
// ---------------------------------------------------------------------------
podcastsRouter.get(
  '/api/admin/podcasts',
  staff,
  h(async (_req, res) => {
    const shows = await prisma.podcastShow.findMany({
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { episodes: true, followers: true } } },
    });
    const plays = await prisma.podcastEpisode.groupBy({ by: ['showId'], _sum: { playCount: true } });
    const playsBy = new Map(plays.map((p) => [p.showId, p._sum.playCount ?? 0]));
    res.json(
      shows.map((s) => ({
        ...toShow(s, { episodeCount: s._count.episodes, followers: s._count.followers }),
        published: s.published,
        plays: playsBy.get(s.id) ?? 0,
        hasCover: Boolean(s.coverUrl),
      }))
    );
  })
);

const coverUpload = formUpload([{ name: 'cover', maxCount: 1 }], 10);

function readShow(b: Record<string, unknown>, creating: boolean): { data?: Record<string, unknown>; error?: string } {
  const data: Record<string, unknown> = {};
  if (b.title !== undefined || creating) {
    const title = str(b.title, 150);
    if (!title) return { error: 'Give the show a name.' };
    data.title = title;
  }
  if (b.host !== undefined || creating) {
    const host = str(b.host, 150);
    if (!host) return { error: 'Who hosts the show?' };
    data.host = host;
  }
  if (b.description !== undefined) data.description = str(b.description, 4000);
  if (b.category !== undefined) data.category = str(b.category, 60);
  const published = bool(b.published);
  if (published !== undefined) data.published = published;
  return { data };
}

podcastsRouter.post(
  '/api/admin/podcasts',
  staff,
  coverUpload,
  h(async (req, res) => {
    const { data, error } = readShow(req.body || {}, true);
    if (error) return res.status(400).json({ error });
    const file = uploadedFile(req, 'cover');
    if (file) {
      const cover = await saveImage(file, 800, 800, req.user!.id);
      if (!cover.url) return res.status(400).json({ error: cover.error });
      data!.coverUrl = cover.url;
    }
    const show = await prisma.podcastShow.create({ data: { ...(data as any), createdBy: req.user!.id } });
    await audit(req.user!.id, 'CREATE_PODCAST', show.id, { title: show.title });
    res.status(201).json({ ...toShow(show), published: show.published, plays: 0, hasCover: Boolean(show.coverUrl) });
  })
);

podcastsRouter.patch(
  '/api/admin/podcasts/:id',
  staff,
  coverUpload,
  h(async (req, res) => {
    const existing = ID.test(req.params.id) ? await prisma.podcastShow.findUnique({ where: { id: req.params.id } }) : null;
    if (!existing) return res.status(404).json({ error: 'Podcast not found' });
    const { data, error } = readShow(req.body || {}, false);
    if (error) return res.status(400).json({ error });
    let oldCover: string | null = null;
    const file = uploadedFile(req, 'cover');
    if (file) {
      const cover = await saveImage(file, 800, 800, req.user!.id);
      if (!cover.url) return res.status(400).json({ error: cover.error });
      data!.coverUrl = cover.url;
      oldCover = existing.coverUrl;
    }
    const show = await prisma.podcastShow.update({ where: { id: existing.id }, data: data as any });
    await deleteImage(oldCover);
    await audit(req.user!.id, 'EDIT_PODCAST', show.id, { changed: Object.keys(data!) });
    res.json({ ...toShow(show), published: show.published, hasCover: Boolean(show.coverUrl) });
  })
);

podcastsRouter.delete(
  '/api/admin/podcasts/:id',
  staff,
  h(async (req, res) => {
    const show = ID.test(req.params.id) ? await prisma.podcastShow.findUnique({ where: { id: req.params.id }, include: { episodes: true } }) : null;
    if (!show) return res.status(404).json({ error: 'Podcast not found' });
    await prisma.podcastShow.delete({ where: { id: show.id } }); // episodes and follows go with it
    await deleteImage(show.coverUrl);
    await deleteMediaFromR2(show.episodes.flatMap((e) => Object.values((e.fileUrls as Record<string, string>) || {})));
    await audit(req.user!.id, 'DELETE_PODCAST', show.id, { title: show.title, episodes: show.episodes.length });
    res.json({ success: true });
  })
);

// Long recordings: up to 200 MB (about 3 hours of MP3).
const episodeUpload = formUpload([{ name: 'audioFile', maxCount: 1 }], 200);

podcastsRouter.post(
  '/api/admin/podcasts/:id/episodes',
  staff,
  episodeUpload,
  h(async (req, res) => {
    const show = ID.test(req.params.id) ? await prisma.podcastShow.findUnique({ where: { id: req.params.id } }) : null;
    if (!show) return res.status(404).json({ error: 'Podcast not found' });
    const b = req.body || {};
    const title = str(b.title, 200);
    if (!title) return res.status(400).json({ error: 'Give the episode a title.' });
    const audio = uploadedFile(req, 'audioFile');
    if (!audio) return res.status(400).json({ error: 'Choose the episode audio file.' });
    const audioName = /\.(mp3|m4a|aac|wav|flac|ogg|oga|opus|aif|aiff|wma|mp4)$/i.test(audio.originalname || '');
    if (!audio.mimetype.startsWith('audio/') && !(audioName && /^(video\/mp4|application\/octet-stream|)$/.test(audio.mimetype))) {
      return res.status(400).json({ error: 'Only audio files can be uploaded (MP3, M4A, WAV, FLAC, AAC or OGG).' });
    }
    const publishAt = parseDate(b.publishAt);
    if (publishAt === 'bad') return res.status(400).json({ error: 'The publish date is not valid.' });
    const num = b.episodeNumber === undefined || b.episodeNumber === '' ? null : Number(b.episodeNumber);
    if (num !== null && (!Number.isInteger(num) || num < 0 || num > 100_000)) return res.status(400).json({ error: 'The episode number must be a whole number.' });

    const id = crypto.randomUUID();
    let media;
    try {
      media = await transcodeAndUploadEpisode(id, audio.buffer);
    } catch (err) {
      console.error('❌ Episode transcode/upload failed:', (err as Error).message);
      if ((err as { unreadable?: boolean }).unreadable) {
        return res.status(400).json({ error: "This file couldn't be read as audio. Try exporting it again as MP3 or M4A.", code: 'UNREADABLE_AUDIO' });
      }
      const storage = /storage|Could not store/i.test((err as Error).message);
      return res.status(storage ? 503 : 500).json({ error: storage ? 'Uploads are temporarily unavailable. Please try again later.' : "Zema couldn't convert this file right now. Please try again in a minute." });
    }
    const ep = await prisma.podcastEpisode.create({
      data: {
        id,
        showId: show.id,
        title,
        description: str(b.description, 8000),
        episodeNumber: num,
        duration: media.durationSec ?? 0,
        fileUrls: media.fileUrls,
        publishAt: publishAt ?? new Date(),
      },
    });
    await audit(req.user!.id, 'UPLOAD_PODCAST_EPISODE', ep.id, { show: show.title, title });
    await runScheduledPublishing(); // tells followers now if it is already live
    res.status(201).json(toEpisode(ep));
  })
);

podcastsRouter.patch(
  '/api/admin/podcasts/episodes/:id',
  staff,
  h(async (req, res) => {
    const ep = ID.test(req.params.id) ? await prisma.podcastEpisode.findUnique({ where: { id: req.params.id } }) : null;
    if (!ep) return res.status(404).json({ error: 'Episode not found' });
    const b = req.body || {};
    const data: Record<string, unknown> = {};
    if (b.title !== undefined) {
      const title = str(b.title, 200);
      if (!title) return res.status(400).json({ error: 'The title cannot be empty.' });
      data.title = title;
    }
    if (b.description !== undefined) data.description = str(b.description, 8000);
    if (b.episodeNumber !== undefined) {
      const num = b.episodeNumber === '' || b.episodeNumber === null ? null : Number(b.episodeNumber);
      if (num !== null && (!Number.isInteger(num) || num < 0 || num > 100_000)) return res.status(400).json({ error: 'The episode number must be a whole number.' });
      data.episodeNumber = num;
    }
    const publishAt = parseDate(b.publishAt);
    if (publishAt === 'bad') return res.status(400).json({ error: 'The publish date is not valid.' });
    if (publishAt !== undefined) data.publishAt = publishAt ?? new Date();
    const updated = await prisma.podcastEpisode.update({ where: { id: ep.id }, data: data as any });
    await audit(req.user!.id, 'EDIT_PODCAST_EPISODE', ep.id, { changed: Object.keys(data) });
    await runScheduledPublishing();
    res.json(toEpisode(updated));
  })
);

podcastsRouter.delete(
  '/api/admin/podcasts/episodes/:id',
  staff,
  h(async (req, res) => {
    const ep = ID.test(req.params.id) ? await prisma.podcastEpisode.findUnique({ where: { id: req.params.id } }) : null;
    if (!ep) return res.status(404).json({ error: 'Episode not found' });
    await prisma.podcastEpisode.delete({ where: { id: ep.id } });
    await deleteMediaFromR2(Object.values((ep.fileUrls as Record<string, string>) || {}));
    await prisma.notification.deleteMany({ where: { type: 'new_episode', refId: ep.id } });
    await audit(req.user!.id, 'DELETE_PODCAST_EPISODE', ep.id, { title: ep.title });
    res.json({ success: true });
  })
);
