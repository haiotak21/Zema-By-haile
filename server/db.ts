// PostgreSQL (Neon) via Prisma — the ONLY data store. There is no in-memory fallback any more:
// the old fallback silently lost artists, applications, lyrics, tickets and moderation data on restart.
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

if (!process.env.DATABASE_URL) {
  console.error(
    '❌ FATAL: DATABASE_URL is not set. Zema stores all data in PostgreSQL.\n' +
      '   Set DATABASE_URL in .env (see .env.example), then run: npx prisma migrate deploy'
  );
  process.exit(1);
}

// Neon (and most hosted Postgres) silently drops idle connections. Without these settings the pool
// hands out a dead socket and the next query fails with ECONNRESET / "socket disconnected before TLS".
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: Number(process.env.DB_POOL_MAX || 10),
  idleTimeoutMillis: 30_000, // close our idle connections before the server does
  connectionTimeoutMillis: 15_000,
  keepAlive: true,
});
// A dropped idle connection must not crash the server; the pool replaces it on the next query.
pool.on('error', (err) => console.warn(`⚠️ [DATABASE]: idle connection dropped (${err.message})`));

export const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

/** Verifies the connection and that migrations have been applied. Exits the process if not. */
export async function connectDatabase(): Promise<void> {
  try {
    await prisma.$connect();
    await prisma.$queryRaw`SELECT 1 FROM "Artist" LIMIT 1`;
    console.log('✅ [DATABASE]: Connected to PostgreSQL');
  } catch (error) {
    const msg = (error as Error).message;
    console.error(`❌ FATAL: Could not use the database: ${msg.slice(0, 300)}`);
    if (/Artist|relation .* does not exist/i.test(msg)) {
      console.error('   The schema is out of date. Run: npx prisma migrate deploy');
    }
    process.exit(1);
  }
}
