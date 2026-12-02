// Error alerts: the app reports crashes here, and superadmins see and close them.
import { Router } from 'express';
import { prisma } from '../db';
import { h, str, createRateLimiter } from '../http';
import { requireRole } from '../auth/middleware';
import { reportError } from '../errorAlerts';

export const errorsRouter = Router();

const limiter = createRateLimiter({ windowMs: 10 * 60_000, max: 10, key: (req) => `err|${req.ip}`, message: 'Too many error reports.' });

errorsRouter.post(
  '/api/client-errors',
  limiter,
  h(async (req, res) => {
    const message = str(req.body?.message, 300);
    if (message) {
      const e = new Error(message);
      e.stack = str(req.body?.stack, 2000);
      await reportError('app', str(req.body?.page, 100).replace(/[^\w/-]/g, '') || '/', e);
    }
    res.status(204).end();
  })
);

errorsRouter.get(
  '/api/admin/errors',
  requireRole('superadmin'),
  h(async (_req, res) => {
    res.json(await prisma.errorEvent.findMany({ where: { resolvedAt: null }, orderBy: { lastSeen: 'desc' }, take: 50, omit: { fingerprint: true } }));
  })
);

errorsRouter.post(
  '/api/admin/errors/:id/resolve',
  requireRole('superadmin'),
  h(async (req, res) => {
    const u = await prisma.errorEvent.updateMany({ where: { id: req.params.id, resolvedAt: null }, data: { resolvedAt: new Date(), count: 0, alertedAt: null } });
    res.status(u.count ? 200 : 404).json(u.count ? { success: true } : { error: 'Not found' });
  })
);
