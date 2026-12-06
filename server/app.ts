// Builds the Express app (no listening, no Vite) so tests can mount it directly.
import firebaseConfig from '../firebase-applet-config.json';
import express from 'express';
import { prisma } from './db';
import { errorHandler } from './http';
import { authRouter } from './routes/auth';
import { catalogRouter } from './routes/catalog';
import { artistRouter } from './routes/artist';
import { artistStatsRouter } from './routes/artistStats';
import { libraryRouter } from './routes/library';
import { adminRouter } from './routes/admin';
import { adminExportRouter } from './routes/adminExport';
import { adminArtistsRouter } from './routes/adminArtists';
import { seoRouter } from './routes/seo';
import { tipsRouter } from './routes/tips';
import { discoverRouter } from './routes/discover';
import { errorsRouter } from './routes/errors';
import { twoStepRouter } from './routes/twoStep';
import { aiRouter } from './routes/ai';
import { paymentsRouter } from './routes/payments';
import { legalRouter } from './routes/legal';
import { royaltiesRouter } from './routes/royalties';
import { notificationsRouter } from './routes/notifications';
import { artistProfileRouter } from './routes/artistProfile';
import { artistMusicRouter } from './routes/artistMusic';
import { promotionsRouter } from './routes/promotions';
import { newsRouter } from './routes/news';
import { podcastsRouter } from './routes/podcasts';
import { isR2Configured } from './r2';

const WEBHOOK_PATHS = new Set(['/api/payments/chapa/webhook']);

/**
 * Which places the page may load code, audio and connections from. Blocks injected scripts and
 * stops the page being framed by other sites. Production only: the development server needs inline scripts.
 */
const storageOrigin = (() => {
  try {
    return process.env.S3_ENDPOINT ? new URL(process.env.S3_ENDPOINT).origin : '';
  } catch {
    return '';
  }
})();
const FIREBASE_AUTH_DOMAIN = `https://${firebaseConfig.authDomain}`;
export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  // Google sign-in (Firebase) loads Google's sign-in script and a hidden frame.
  "script-src 'self' https://apis.google.com https://www.gstatic.com",
  "style-src 'self' 'unsafe-inline'",
  // Covers and photos can come from other sites (artists' links, Google profile pictures).
  "img-src 'self' data: blob: https:",
  // Songs stream straight from storage with a signed link; downloads play from blob: URLs.
  `media-src 'self' blob: data: https://*.r2.cloudflarestorage.com ${storageOrigin}`.trim(),
  "font-src 'self'",
  "connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://apis.google.com",
  `frame-src ${FIREBASE_AUTH_DOMAIN} https://accounts.google.com`,
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ');

export function createApp() {
  const app = express();
  app.disable('x-powered-by');

  // Behind Cloud Run / a load balancer, trust exactly one proxy hop so req.ip is the real client
  // (used by rate limiting). Without a proxy, X-Forwarded-For must not be trusted.
  const trust = process.env.TRUST_PROXY ?? (process.env.NODE_ENV === 'production' ? '1' : '0');
  app.set('trust proxy', Number(trust) || false);

  // Baseline security headers.
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    // Browsers only ever use https for this site once they've seen it (production only).
    if (process.env.NODE_ENV === 'production') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
      res.setHeader('Content-Security-Policy', CONTENT_SECURITY_POLICY);
    }
    res.setHeader('X-Media-Storage', isR2Configured ? 'Cloudflare-R2' : 'Synthesizer-Fallback');
    next();
  });

  // JSON bodies everywhere except webhooks, which need the raw bytes for signature checks.
  app.use(express.json({ limit: '2mb', type: (req) => !WEBHOOK_PATHS.has((req as any).path ?? (req.url || '').split('?')[0]) && /json/i.test(String(req.headers['content-type'] || '')) }));
  app.use(express.urlencoded({ extended: false, limit: '100kb' }));

  app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'Zema Ethiopian Music Engine' }));
  app.get('/api/ready', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ status: 'ready' });
    } catch {
      res.status(503).json({ status: 'database unavailable' });
    }
  });

  app.use(authRouter);
  app.use(paymentsRouter);
  app.use(catalogRouter);
  app.use(artistRouter);
  app.use(artistStatsRouter);
  app.use(libraryRouter);
  app.use(adminRouter);
  app.use(adminExportRouter);
  app.use(adminArtistsRouter);
  app.use(seoRouter);
  app.use(tipsRouter);
  app.use(discoverRouter);
  app.use(errorsRouter);
  app.use(twoStepRouter);
  app.use(aiRouter);
  app.use(legalRouter);
  app.use(royaltiesRouter);
  app.use(notificationsRouter);
  app.use(artistProfileRouter);
  app.use(artistMusicRouter);
  app.use(promotionsRouter);
  app.use(newsRouter);
  app.use(podcastsRouter);

  // Unknown API routes get JSON 404s (not the SPA's index.html).
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));
  app.use(errorHandler);
  return app;
}
