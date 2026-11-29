// Zema server entry point: database check, superadmin bootstrap, WebSocket, Vite (dev) or static (prod).
import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { connectDatabase } from './server/db';
import { createApp } from './server/app';
import { setupWebSocket } from './server/live';
import { ensureBootstrapSuperadmin } from './server/users';

const PORT = Number(process.env.PORT || 3000);

const app = createApp();
const server = http.createServer(app);

async function startServer() {
  await connectDatabase();
  try {
    await ensureBootstrapSuperadmin();
  } catch (err) {
    // Don't take the whole site down over this; the error is visible in logs.
    console.error('❌ [AUTH]: Could not ensure superadmin account:', (err as Error).message);
  }
  setupWebSocket(server);

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath, { index: false, maxAge: '1h' }));
    app.get('*', (_req, res) => res.sendFile(path.join(distPath, 'index.html')));
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Zema Express & WebSocket Server running on http://0.0.0.0:${PORT}`);
  });
}

if (process.env.TEST_MODE !== 'true' && process.env.NODE_ENV !== 'test') {
  startServer().catch((err) => {
    console.error('❌ FATAL: server failed to start:', err);
    process.exit(1);
  });
}

export { app, server, setupWebSocket };
