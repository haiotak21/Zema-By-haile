// The signed-in user's notifications (bell icon).
import { Router } from 'express';
import { prisma } from '../db';
import { h } from '../http';
import { authenticateJWT } from '../auth/middleware';

export const notificationsRouter = Router();

notificationsRouter.get(
  '/api/notifications',
  authenticateJWT,
  h(async (req, res) => {
    const limit = Math.min(Math.max(Number(req.query.limit) || 30, 1), 100);
    const [items, unread] = await Promise.all([
      prisma.notification.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: 'desc' }, take: limit }),
      prisma.notification.count({ where: { userId: req.user!.id, readAt: null } }),
    ]);
    res.json({ unread, items });
  })
);

notificationsRouter.get(
  '/api/notifications/unread-count',
  authenticateJWT,
  h(async (req, res) => {
    res.json({ unread: await prisma.notification.count({ where: { userId: req.user!.id, readAt: null } }) });
  })
);

// Body: { ids: string[] } to mark some, or { all: true } to mark everything read.
notificationsRouter.post(
  '/api/notifications/read',
  authenticateJWT,
  h(async (req, res) => {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.filter((x: unknown) => typeof x === 'string').slice(0, 200) : [];
    if (!ids.length && req.body?.all !== true) return res.status(400).json({ error: 'Send ids or all: true' });
    const r = await prisma.notification.updateMany({
      where: { userId: req.user!.id, readAt: null, ...(ids.length ? { id: { in: ids } } : {}) },
      data: { readAt: new Date() },
    });
    res.json({ success: true, marked: r.count });
  })
);
