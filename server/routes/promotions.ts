// Banners and ads. The superadmin creates them; the app shows the ones that are running now.
// Paid ads (isAd) are not shown to Pro members: no ads is one of the reasons to pay for Pro.
import { Router, type Request } from 'express';
import type { Promotion } from '@prisma/client';
import { prisma } from '../db';
import { h, str, createRateLimiter } from '../http';
import { optionalAuth, requireRole } from '../auth/middleware';
import { findUserById, hasProAccess } from '../users';
import { audit } from '../audit';
import { formUpload, uploadedFile, saveImage, deleteImage, cleanLink, parseDate, bool } from '../contentHelpers';

export const promotionsRouter = Router();
const superadmin = requireRole('superadmin');

export const PLACEMENTS = ['home_top', 'home_middle', 'search'] as const;
// Wide banner for computers (3:1) and a taller one for phones (2:1).
const WIDE = { w: 1500, h: 500 };
const PHONE = { w: 1000, h: 500 };

const toPublic = (p: Promotion) => ({
  id: p.id,
  title: p.title,
  subtitle: p.subtitle,
  imageUrl: p.imageUrl,
  mobileImageUrl: p.mobileImageUrl,
  link: p.link,
  isAd: p.isAd,
  placement: p.placement,
});

const toAdmin = (p: Promotion) => {
  const now = Date.now();
  const status = !p.active ? 'paused' : p.startsAt.getTime() > now ? 'scheduled' : p.endsAt && p.endsAt.getTime() <= now ? 'ended' : 'running';
  return {
    ...toPublic(p),
    advertiser: p.advertiser,
    priceEtb: p.priceEtb,
    startsAt: p.startsAt,
    endsAt: p.endsAt,
    active: p.active,
    sortOrder: p.sortOrder,
    impressions: p.impressions,
    clicks: p.clicks,
    clickRate: p.impressions ? Math.round((p.clicks / p.impressions) * 1000) / 10 : 0,
    status,
    createdAt: p.createdAt,
  };
};

/** Banners running now for a placement. Pro members don't get paid ads. */
promotionsRouter.get(
  '/api/promotions',
  optionalAuth,
  h(async (req, res) => {
    const placement = String(req.query.placement || 'home_top');
    if (!(PLACEMENTS as readonly string[]).includes(placement)) return res.status(400).json({ error: 'Unknown placement' });
    const user = req.user ? await findUserById(req.user.id) : null;
    const pro = Boolean(user && hasProAccess(user));
    const now = new Date();
    const rows = await prisma.promotion.findMany({
      where: {
        placement,
        active: true,
        startsAt: { lte: now },
        OR: [{ endsAt: null }, { endsAt: { gt: now } }],
        ...(pro ? { isAd: false } : {}),
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      take: 10,
    });
    res.setHeader('Cache-Control', 'private, no-store');
    res.json(rows.map(toPublic));
  })
);

// Views and taps, for the advertiser's report. Limited per visitor so nobody can inflate them much.
const statsLimiter = createRateLimiter({ windowMs: 60_000, max: 60, key: (req) => `promo:${req.ip}`, message: 'Too many requests.' });
const idsFrom = (req: Request) =>
  (Array.isArray(req.body?.ids) ? req.body.ids : [req.params.id]).filter((x: unknown): x is string => typeof x === 'string' && /^[0-9a-f-]{36}$/i.test(x)).slice(0, 10);

promotionsRouter.post(
  '/api/promotions/seen',
  statsLimiter,
  h(async (req, res) => {
    const ids = idsFrom(req);
    if (ids.length) await prisma.promotion.updateMany({ where: { id: { in: ids } }, data: { impressions: { increment: 1 } } });
    res.json({ success: true });
  })
);

promotionsRouter.post(
  '/api/promotions/:id/click',
  statsLimiter,
  h(async (req, res) => {
    const ids = idsFrom(req);
    if (ids.length) await prisma.promotion.updateMany({ where: { id: ids[0] }, data: { clicks: { increment: 1 } } });
    res.json({ success: true });
  })
);

// ---------------------------------------------------------------------------
// Superadmin
// ---------------------------------------------------------------------------
promotionsRouter.get(
  '/api/admin/promotions',
  superadmin,
  h(async (_req, res) => {
    const rows = await prisma.promotion.findMany({ orderBy: [{ active: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'desc' }], take: 500 });
    const list = rows.map(toAdmin);
    const ads = rows.filter((p) => p.isAd);
    res.json({
      promotions: list,
      totals: {
        running: list.filter((p) => p.status === 'running').length,
        impressions: rows.reduce((n, p) => n + p.impressions, 0),
        clicks: rows.reduce((n, p) => n + p.clicks, 0),
        adRevenueEtb: ads.reduce((n, p) => n + p.priceEtb, 0),
      },
    });
  })
);

const images = formUpload(
  [
    { name: 'image', maxCount: 1 },
    { name: 'mobileImage', maxCount: 1 },
  ],
  10
);

/** Reads the form into Prisma data; returns an error message for the superadmin when something is wrong. */
function readFields(b: Record<string, unknown>, creating: boolean): { data?: Record<string, unknown>; error?: string } {
  const data: Record<string, unknown> = {};
  if (b.title !== undefined || creating) {
    const title = str(b.title, 120);
    if (!title) return { error: 'Give the banner a title.' };
    data.title = title;
  }
  if (b.subtitle !== undefined) data.subtitle = str(b.subtitle, 200);
  if (b.link !== undefined) {
    const link = cleanLink(b.link);
    if (link === null) return { error: 'The link must be a Zema page (like /song/…) or a full https:// address.' };
    data.link = link;
  }
  if (b.placement !== undefined) {
    if (!(PLACEMENTS as readonly string[]).includes(String(b.placement))) return { error: 'Choose where the banner shows.' };
    data.placement = b.placement;
  }
  const isAd = bool(b.isAd);
  if (isAd !== undefined) data.isAd = isAd;
  const active = bool(b.active);
  if (active !== undefined) data.active = active;
  if (b.advertiser !== undefined) data.advertiser = str(b.advertiser, 120) || null;
  if (b.priceEtb !== undefined) {
    const price = Number(b.priceEtb || 0);
    if (!Number.isInteger(price) || price < 0 || price > 100_000_000) return { error: 'The price must be a whole number of birr.' };
    data.priceEtb = price;
  }
  if (b.sortOrder !== undefined) {
    const order = Number(b.sortOrder || 0);
    if (!Number.isInteger(order) || Math.abs(order) > 10_000) return { error: 'The order must be a whole number.' };
    data.sortOrder = order;
  }
  const startsAt = parseDate(b.startsAt);
  if (startsAt === 'bad') return { error: 'The start date is not valid.' };
  if (startsAt !== undefined) data.startsAt = startsAt ?? new Date();
  const endsAt = parseDate(b.endsAt);
  if (endsAt === 'bad') return { error: 'The end date is not valid.' };
  if (endsAt !== undefined) data.endsAt = endsAt;
  return { data };
}

promotionsRouter.post(
  '/api/admin/promotions',
  superadmin,
  images,
  h(async (req, res) => {
    const { data, error } = readFields(req.body || {}, true);
    if (error) return res.status(400).json({ error });
    if (data!.endsAt && (data!.endsAt as Date) <= ((data!.startsAt as Date) ?? new Date())) return res.status(400).json({ error: 'The end date must be after the start date.' });
    const file = uploadedFile(req, 'image');
    if (!file) return res.status(400).json({ error: 'Choose a banner picture.' });
    const wide = await saveImage(file, WIDE.w, WIDE.h, req.user!.id);
    if (!wide.url) return res.status(400).json({ error: wide.error });
    const phoneFile = uploadedFile(req, 'mobileImage');
    let mobileImageUrl: string | null = null;
    if (phoneFile) {
      const phone = await saveImage(phoneFile, PHONE.w, PHONE.h, req.user!.id);
      if (!phone.url) {
        await deleteImage(wide.url);
        return res.status(400).json({ error: phone.error });
      }
      mobileImageUrl = phone.url;
    }
    const p = await prisma.promotion.create({
      data: { ...(data as any), imageUrl: wide.url, mobileImageUrl, createdBy: req.user!.id },
    });
    await audit(req.user!.id, 'CREATE_PROMOTION', p.id, { title: p.title, isAd: p.isAd, advertiser: p.advertiser, priceEtb: p.priceEtb });
    res.status(201).json(toAdmin(p));
  })
);

promotionsRouter.patch(
  '/api/admin/promotions/:id',
  superadmin,
  images,
  h(async (req, res) => {
    const existing = await prisma.promotion.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Banner not found' });
    const { data, error } = readFields(req.body || {}, false);
    if (error) return res.status(400).json({ error });
    const startsAt = (data!.startsAt as Date | undefined) ?? existing.startsAt;
    const endsAt = data!.endsAt !== undefined ? (data!.endsAt as Date | null) : existing.endsAt;
    if (endsAt && endsAt <= startsAt) return res.status(400).json({ error: 'The end date must be after the start date.' });
    const replaced: string[] = [];
    const file = uploadedFile(req, 'image');
    if (file) {
      const wide = await saveImage(file, WIDE.w, WIDE.h, req.user!.id);
      if (!wide.url) return res.status(400).json({ error: wide.error });
      data!.imageUrl = wide.url;
      replaced.push(existing.imageUrl);
    }
    const phoneFile = uploadedFile(req, 'mobileImage');
    if (phoneFile) {
      const phone = await saveImage(phoneFile, PHONE.w, PHONE.h, req.user!.id);
      if (!phone.url) return res.status(400).json({ error: phone.error });
      data!.mobileImageUrl = phone.url;
      if (existing.mobileImageUrl) replaced.push(existing.mobileImageUrl);
    } else if (bool(req.body?.removeMobileImage)) {
      data!.mobileImageUrl = null;
      if (existing.mobileImageUrl) replaced.push(existing.mobileImageUrl);
    }
    const p = await prisma.promotion.update({ where: { id: existing.id }, data: data as any });
    for (const url of replaced) await deleteImage(url);
    await audit(req.user!.id, 'EDIT_PROMOTION', p.id, { changed: Object.keys(data!) });
    res.json(toAdmin(p));
  })
);

promotionsRouter.delete(
  '/api/admin/promotions/:id',
  superadmin,
  h(async (req, res) => {
    const p = await prisma.promotion.findUnique({ where: { id: req.params.id } });
    if (!p) return res.status(404).json({ error: 'Banner not found' });
    await prisma.promotion.delete({ where: { id: p.id } });
    await deleteImage(p.imageUrl);
    await deleteImage(p.mobileImageUrl);
    await audit(req.user!.id, 'DELETE_PROMOTION', p.id, { title: p.title, impressions: p.impressions, clicks: p.clicks });
    res.json({ success: true });
  })
);
