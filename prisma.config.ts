import 'dotenv/config';
import { defineConfig } from '@prisma/config';

/**
 * Database updates (prisma migrate) need a direct connection: through Neon's connection pool
 * (a "-pooler" host) the migration lock can stay held and block every later deploy.
 * Uses DIRECT_DATABASE_URL if set, otherwise DATABASE_URL with "-pooler" removed from a Neon host.
 * The app itself keeps using DATABASE_URL (the pool).
 */
function migrationUrl(): string | undefined {
  if (process.env.DIRECT_DATABASE_URL) return process.env.DIRECT_DATABASE_URL;
  const url = process.env.DATABASE_URL;
  if (!url) return url;
  try {
    const u = new URL(url);
    if (u.hostname.endsWith('.neon.tech') && u.hostname.includes('-pooler.')) {
      u.hostname = u.hostname.replace('-pooler.', '.');
      return u.toString();
    }
  } catch {
    // not a URL Prisma would accept either; leave it as it is
  }
  return url;
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: migrationUrl(),
  },
});
