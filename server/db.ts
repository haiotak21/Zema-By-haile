import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

export let prisma: PrismaClient | null = null;
export let isPostgresConnected = false;

// Test connection on startup
export async function initDatabaseConnection() {
  if (!process.env.DATABASE_URL) {
    console.warn(`
╔══════════════════════════════════════════════════════════════════════════════╗
║ ⚠️  WARNING: DATABASE_URL IS NOT SET IN ENVIRONMENT                         ║
║ Running Express backend on IN-MEMORY STORE. DATA WILL BE LOST ON RESTART!    ║
║ To persist data, configure PostgreSQL in DATABASE_URL environment variable.  ║
╚══════════════════════════════════════════════════════════════════════════════╝
    `);
    isPostgresConnected = false;
    return false;
  }
  try {
    const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
    const adapter = new PrismaPg(pool);
    prisma = new PrismaClient({ adapter });

    await prisma.$connect();
    console.log('✅ [DATABASE]: Successfully connected to Neon PostgreSQL via Prisma ORM!');
    isPostgresConnected = true;
    return true;
  } catch (error) {
    console.warn(`
╔══════════════════════════════════════════════════════════════════════════════╗
║ ⚠️  WARNING: POSTGRESQL CONNECTION FAILED!                                   ║
║ Reason: ${(error as Error).message.slice(0, 60)}...                          ║
║ Falling back to IN-MEMORY database store.                                    ║
╚══════════════════════════════════════════════════════════════════════════════╝
    `);
    isPostgresConnected = false;
    return false;
  }
}
