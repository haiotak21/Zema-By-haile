// Zema server entry point: database check, superadmin bootstrap, WebSocket, Vite (dev) or static (prod).
import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { connectDatabase } from './server/db';
import { createApp } from './server/app';
import { setupWebSocket } from './server/live';
import { ensureBootstrapSuperadmin } from './server/users';
import { checkProductionConfig } from './server/config';
import { prisma } from './server/db';
import fs from 'fs';
import { metaForPath, injectMeta, isSharePath } from './server/shareMeta';
import { publicBaseUrl } from './server/http';
import { reportError } from './server/errorAlerts';
import { repairOldSongAudio } from './server/audioRepair';
import { startScheduledPublishing } from './server/scheduled';
import { isKnownPath } from './src/lib/routes';

const PORT = Number(process.env.PORT || 3000);

const app = createApp();
const server = http.createServer(app);

async function startServer() {
  checkProductionConfig();
  await connectDatabase();
  try {
    await ensureBootstrapSuperadmin();
  } catch (err) {
    // Don't take the whole site down over this; the error is visible in logs.
    console.error('❌ [AUTH]: Could not ensure superadmin account:', (err as Error).message);
  }
  setupWebSocket(server);

  if (process.env.NODE_ENV !== 'production') {
    // Loaded only in development, so production doesn't need Vite installed.
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });
    // Song/artist pages get link-preview tags (so sharing can be tested locally too).
    app.get(['/song/:id', '/artist/:id', '/album/:id', '/playlist/:id'], async (req, res, next) => {
      try {
        const raw = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
        const html = await vite.transformIndexHtml(req.originalUrl, raw);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(injectMeta(html, await metaForPath(req.path, publicBaseUrl(req))));
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    // Vite puts content-hashed files in /assets: safe to cache for a year. index.html must never be cached,
    // or users keep loading an old version after a deploy.
    app.use('/assets', express.static(path.join(distPath, 'assets'), { immutable: true, maxAge: '365d' }));
    app.use('/assets', (_req, res) => res.status(404).end()); // a missing build file is a 404, not the app page
    // The service worker must always be re-checked, or a stale copy keeps serving an old app.
    app.get('/sw.js', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Service-Worker-Allowed', '/');
      res.sendFile(path.join(distPath, 'sw.js'));
    });
    app.use(express.static(distPath, { index: false, maxAge: '1h' }));
    const indexHtml = fs.readFileSync(path.join(distPath, 'index.html'), 'utf8');
    app.get('*', async (req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      // Unknown addresses still get the app (it shows a "not found" page) but with the right status.
      if (!isKnownPath(req.path)) res.status(404);
      // Every page gets link-preview tags; song and artist pages get their own title, text and image.
      const meta = await metaForPath(isSharePath(req.path) ? req.path : '/', publicBaseUrl(req));
      res.end(injectMeta(indexHtml, { ...meta, url: isSharePath(req.path) ? meta.url : `${publicBaseUrl(req)}${req.path}` }));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Zema Express & WebSocket Server running on http://0.0.0.0:${PORT}`);
    // Give the server a moment to settle, then fix older songs that have only one audio quality.
    setTimeout(() => repairOldSongAudio().catch((err) => console.error('❌ [AUDIO REPAIR]:', err.message)), 15_000).unref();
    // Scheduled news posts and podcast episodes send their notifications when they go live.
    startScheduledPublishing();
  });
}

// Hosts send SIGTERM before replacing the server during a deploy: finish in-flight requests, then exit.
let shuttingDown = false;
function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`${signal} received: closing the server…`);
  const force = setTimeout(() => process.exit(0), 10_000);
  force.unref();
  server.close(async () => {
    await prisma.$disconnect().catch(() => {});
    process.exit(0);
  });
}

if (process.env.TEST_MODE !== 'true' && process.env.NODE_ENV !== 'test') {
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
  // A crash: tell the superadmin, then exit so the host restarts a clean server.
  const crash = (err: unknown) => {
    console.error('❌ FATAL:', err);
    const force = setTimeout(() => process.exit(1), 5_000);
    force.unref();
    reportError('server', 'crash', err).finally(() => process.exit(1));
  };
  process.on('uncaughtException', crash);
  process.on('unhandledRejection', crash);
  startServer().catch((err) => {
    console.error('❌ FATAL: server failed to start:', err);
    process.exit(1);
  });
}

export { app, server, setupWebSocket };
