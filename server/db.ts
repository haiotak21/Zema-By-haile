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

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: Number(process.env.DB_POOL_MAX || 10) });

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
