// Small HTTP helpers shared by all routers.
import type express from 'express';
import { reportError } from './errorAlerts';

type AsyncHandler = (req: express.Request, res: express.Response, next: express.NextFunction) => Promise<unknown>;

/** Express 4 doesn't catch rejected promises from async handlers (on Node 26 that crashes the
 *  process). Wrap every async handler so errors reach the JSON error handler instead. */
export const h =
  (fn: AsyncHandler): express.RequestHandler =>
  (req, res, next) => {
    fn(req, res, next).catch(next);
  };

export class HttpError extends Error {
  constructor(public status: number, message: string, public code?: string) {
    super(message);
  }
}

/** Final error handler: never leaks stack traces or internal messages to clients. */
export const errorHandler: express.ErrorRequestHandler = (err, req, res, _next) => {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, ...(err.code ? { code: err.code } : {}) });
  }
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON body' });
  if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'Request body too large' });
  console.error(`❌ [${req.method} ${req.path}]`, err);
  // The route pattern, not the real path: it has no ids or tokens in it.
  void reportError('server', `${req.method} ${req.route?.path ?? '(unmatched)'}`, err);
  if (res.headersSent) return;
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
};

// Simple fixed-window limiter. NOTE: in-memory per instance; use Redis when running several instances.
export function createRateLimiter(opts: {
  windowMs: number;
  max: number;
  key: (req: express.Request) => string;
  message: string;
}) {
  const hits = new Map<string, { count: number; resetTime: number }>();
  const limiter = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const now = Date.now();
    const k = opts.key(req);
    const rec = hits.get(k);
    if (!rec || now > rec.resetTime) {
      hits.set(k, { count: 1, resetTime: now + opts.windowMs });
      if (hits.size > 50_000) for (const [key, v] of hits) if (now > v.resetTime) hits.delete(key);
      return next();
    }
    if (rec.count >= opts.max) {
      const retryAfter = Math.ceil((rec.resetTime - now) / 1000);
      res.setHeader('Retry-After', String(retryAfter));
      return res.status(429).json({ error: opts.message, retryAfterSeconds: retryAfter });
    }
    rec.count += 1;
    next();
  };
  limiter.reset = (req: express.Request) => hits.delete(opts.key(req));
  return limiter;
}

export const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
export const isStringList = (v: unknown, maxItems = 50, maxLen = 100): v is string[] =>
  Array.isArray(v) && v.length <= maxItems && v.every((x) => typeof x === 'string' && x.length <= maxLen);

/** Public origin of the app for links in emails / payment redirects. Prefers APP_URL. */
export function publicBaseUrl(req: express.Request): string {
  const configured = process.env.APP_URL;
  if (configured && /^https?:\/\//.test(configured)) return configured.replace(/\/$/, '');
  return `${req.protocol}://${req.get('host')}`;
}
