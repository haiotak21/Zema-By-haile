// News posts (with an optional notification to a group) and the urgent strip at the top of the app.
// Both admin types can publish; anyone can read what is published.
import { Router } from 'express';
import type { NewsPost, SiteAlert } from '@prisma/client';
import { prisma } from '../db';
import { h, str } from '../http';
import { requireRole, optionalAuth, isStaff } from '../auth/middleware';
import { audit } from '../audit';
import { formUpload, uploadedFile, saveImage, deleteImage, cleanLink, parseDate, bool } from '../contentHelpers';
import { runScheduledPublishing, NEWS_AUDIENCES } from '../scheduled';

export const newsRouter = Router();
const staff = requireRole('admin', 'superadmin');

export const NEWS_CATEGORIES = ['zema', 'releases', 'events', 'artists'] as const;
const COVER = { w: 1200, h: 630 };

const toListItem = (p: NewsPost) => ({
  id: p.id,
  title: p.title,
  summary: p.summary || p.body.replace(/\s+/g, ' ').slice(0, 180),
  coverUrl: p.coverUrl,
  category: p.category,
  pinned: p.pinned,
  publishAt: p.publishAt,
  authorName: p.authorName,
});
const toPost = (p: NewsPost) => ({ ...toListItem(p), body: p.body });
const toAdminPost = (p: NewsPost) => ({
  ...toPost(p),
  summary: p.summary,
  notifyAudience: p.notifyAudience,
  notifiedAt: p.notifiedAt,
  status: p.publishAt > new Date() ? 'scheduled' : 'published',
  createdAt: p.createdAt,
  updatedAt: p.updatedAt,
});

// ---------------------------------------------------------------------------
// Public
// ---------------------------------------------------------------------------
newsRouter.get(
  '/api/news',
  h(async (req, res) => {
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 50);
    const category = String(req.query.category || '');
    const page = Math.max(Number(req.query.page) || 0, 0);
    const rows = await prisma.newsPost.findMany({
      where: { publishAt: { lte: new Date() }, ...((NEWS_CATEGORIES as readonly string[]).includes(category) ? { category } : {}) },
      orderBy: [{ pinned: 'desc' }, { publishAt: 'desc' }],
      skip: page * limit,
      take: limit + 1,
    });
    res.json({ posts: rows.slice(0, limit).map(toListItem), hasMore: rows.length > limit });
  })
);

newsRouter.get(
  '/api/news/:id',
  optionalAuth,
  h(async (req, res) => {
    const p = await prisma.newsPost.findUnique({ where: { id: req.params.id } });
    // Staff can open a scheduled post to check it before it goes live.
    if (!p || (p.publishAt > new Date() && !isStaff(req))) return res.status(404).json({ error: 'Post not found' });
    res.json(toPost(p));
  })
);

/** Urgent messages running now (the strip at the top of the app). */
newsRouter.get(
  '/api/site-alerts',
  h(async (_req, res) => {
    const now = new Date();
    const rows = await prisma.siteAlert.findMany({
      where: { startsAt: { lte: now }, OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
      orderBy: { createdAt: 'desc' },
      take: 3,
    });
    res.json(rows.map((a) => ({ id: a.id, message: a.message, link: a.link, tone: a.tone })));
  })
);

// ---------------------------------------------------------------------------
// Staff: news
// ---------------------------------------------------------------------------
newsRouter.get(
  '/api/admin/news',
  staff,
  h(async (_req, res) => {
    const rows = await prisma.newsPost.findMany({ orderBy: { publishAt: 'desc' }, take: 300 });
    res.json(rows.map(toAdminPost));
  })
);

const coverUpload = formUpload([{ name: 'cover', maxCount: 1 }], 10);

function readNews(b: Record<string, unknown>, creating: boolean): { data?: Record<string, unknown>; error?: string } {
  const data: Record<string, unknown> = {};
  if (b.title !== undefined || creating) {
    const title = str(b.title, 200);
    if (!title) return { error: 'Give the post a title.' };
    data.title = title;
  }
  if (b.body !== undefined || creating) {
    const body = str(b.body, 20_000);
    if (!body) return { error: 'Write the text of the post.' };
    data.body = body;
  }
  if (b.summary !== undefined) data.summary = str(b.summary, 300);
  if (b.category !== undefined) {
    if (!(NEWS_CATEGORIES as readonly string[]).includes(String(b.category))) return { error: 'Choose a category.' };
    data.category = b.category;
  }
  const pinned = bool(b.pinned);
  if (pinned !== undefined) data.pinned = pinned;
  const publishAt = parseDate(b.publishAt);
  if (publishAt === 'bad') return { error: 'The publish date is not valid.' };
  if (publishAt !== undefined) data.publishAt = publishAt ?? new Date();
  if (b.notifyAudience !== undefined) {
    const a = String(b.notifyAudience || '');
    if (a && !(NEWS_AUDIENCES as readonly string[]).includes(a)) return { error: 'Choose who gets the notification.' };
    data.notifyAudience = a || null;
  }
  return { data };
}

newsRouter.post(
  '/api/admin/news',
  staff,
  coverUpload,
  h(async (req, res) => {
    const { data, error } = readNews(req.body || {}, true);
    if (error) return res.status(400).json({ error });
    const file = uploadedFile(req, 'cover');
    if (file) {
      const cover = await saveImage(file, COVER.w, COVER.h, req.user!.id);
      if (!cover.url) return res.status(400).json({ error: cover.error });
      data!.coverUrl = cover.url;
    }
    const post = await prisma.newsPost.create({ data: { ...(data as any), authorId: req.user!.id, authorName: req.user!.name || 'Zema' } });
    await audit(req.user!.id, 'CREATE_NEWS_POST', post.id, { title: post.title, notify: post.notifyAudience });
    await runScheduledPublishing(); // sends the notification now if it is already live
    res.status(201).json(toAdminPost((await prisma.newsPost.findUnique({ where: { id: post.id } }))!));
  })
);

newsRouter.patch(
  '/api/admin/news/:id',
  staff,
  coverUpload,
  h(async (req, res) => {
    const existing = await prisma.newsPost.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Post not found' });
    const { data, error } = readNews(req.body || {}, false);
    if (error) return res.status(400).json({ error });
    // Once the notification went out, it can't be sent again or to another group.
    if (existing.notifiedAt) delete data!.notifyAudience;
    let oldCover: string | null = null;
    const file = uploadedFile(req, 'cover');
    if (file) {
      const cover = await saveImage(file, COVER.w, COVER.h, req.user!.id);
      if (!cover.url) return res.status(400).json({ error: cover.error });
      data!.coverUrl = cover.url;
      oldCover = existing.coverUrl;
    } else if (bool(req.body?.removeCover)) {
      data!.coverUrl = null;
      oldCover = existing.coverUrl;
    }
    const post = await prisma.newsPost.update({ where: { id: existing.id }, data: data as any });
    await deleteImage(oldCover);
    await audit(req.user!.id, 'EDIT_NEWS_POST', post.id, { changed: Object.keys(data!) });
    await runScheduledPublishing();
    res.json(toAdminPost((await prisma.newsPost.findUnique({ where: { id: post.id } }))!));
  })
);

newsRouter.delete(
  '/api/admin/news/:id',
  staff,
  h(async (req, res) => {
    const p = await prisma.newsPost.findUnique({ where: { id: req.params.id } });
    if (!p) return res.status(404).json({ error: 'Post not found' });
    await prisma.newsPost.delete({ where: { id: p.id } });
    await deleteImage(p.coverUrl);
    // Notifications pointing at it would lead nowhere.
    await prisma.notification.deleteMany({ where: { type: 'news', refId: p.id } });
    await audit(req.user!.id, 'DELETE_NEWS_POST', p.id, { title: p.title });
    res.json({ success: true });
  })
);

// ---------------------------------------------------------------------------
// Staff: urgent strip
// ---------------------------------------------------------------------------
const toAdminAlert = (a: SiteAlert) => {
  const now = Date.now();
  const status = a.startsAt.getTime() > now ? 'scheduled' : a.endsAt && a.endsAt.getTime() <= now ? 'ended' : 'running';
  return { id: a.id, message: a.message, link: a.link, tone: a.tone, startsAt: a.startsAt, endsAt: a.endsAt, status, createdAt: a.createdAt };
};

newsRouter.get(
  '/api/admin/site-alerts',
  staff,
  h(async (_req, res) => {
    const rows = await prisma.siteAlert.findMany({ orderBy: { createdAt: 'desc' }, take: 100 });
    res.json(rows.map(toAdminAlert));
  })
);

newsRouter.post(
  '/api/admin/site-alerts',
  staff,
  h(async (req, res) => {
    const b = req.body || {};
    const message = str(b.message, 300);
    if (!message) return res.status(400).json({ error: 'Write the message.' });
    const link = cleanLink(b.link);
    if (link === null) return res.status(400).json({ error: 'The link must be a Zema page (like /news/…) or a full https:// address.' });
    const tone = ['info', 'warning', 'danger'].includes(b.tone) ? b.tone : 'warning';
    const startsAt = parseDate(b.startsAt);
    const endsAt = parseDate(b.endsAt);
    if (startsAt === 'bad' || endsAt === 'bad') return res.status(400).json({ error: 'A date is not valid.' });
    const start = startsAt ?? new Date();
    if (endsAt && endsAt <= start) return res.status(400).json({ error: 'The end time must be after the start time.' });
    const a = await prisma.siteAlert.create({ data: { message, link: link || null, tone, startsAt: start, endsAt: endsAt ?? null, createdBy: req.user!.id } });
    await audit(req.user!.id, 'CREATE_SITE_ALERT', a.id, { message });
    res.status(201).json(toAdminAlert(a));
  })
);

/** Ends a running strip now (kept in the list as "ended"). */
newsRouter.post(
  '/api/admin/site-alerts/:id/end',
  staff,
  h(async (req, res) => {
    const a = await prisma.siteAlert.findUnique({ where: { id: req.params.id } });
    if (!a) return res.status(404).json({ error: 'Message not found' });
    const now = new Date();
    const updated = await prisma.siteAlert.update({ where: { id: a.id }, data: { endsAt: now, ...(a.startsAt > now ? { startsAt: now } : {}) } });
    await audit(req.user!.id, 'END_SITE_ALERT', a.id);
    res.json(toAdminAlert(updated));
  })
);

newsRouter.delete(
  '/api/admin/site-alerts/:id',
  staff,
  h(async (req, res) => {
    const r = await prisma.siteAlert.deleteMany({ where: { id: req.params.id } });
    if (!r.count) return res.status(404).json({ error: 'Message not found' });
    await audit(req.user!.id, 'DELETE_SITE_ALERT', req.params.id);
    res.json({ success: true });
  })
);
