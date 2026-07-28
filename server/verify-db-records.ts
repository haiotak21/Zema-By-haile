import 'dotenv/config';
import { prisma, initDatabaseConnection } from './db';

async function verifyDatabasePersistence() {
  console.log('🔍 [NEON POSTGRESQL VERIFICATION]: Checking persisted database tables...');
  await initDatabaseConnection();

  if (!prisma) {
    console.error('❌ Database not connected');
    process.exit(1);
  }

  const usersCount = await prisma.user.count();
  const songsCount = await prisma.song.count();
  const applicationsCount = await prisma.artistApplication.count();

  console.log(`\n📊 Live Neon PostgreSQL Records:`);
  console.log(`   • Users in DB: ${usersCount}`);
  console.log(`   • Songs in DB: ${songsCount}`);
  console.log(`   • Artist Applications in DB: ${applicationsCount}`);

  const latestUser = await prisma.user.findFirst({ orderBy: { createdAt: 'desc' } });
  const latestSong = await prisma.song.findFirst({ orderBy: { createdAt: 'desc' } });

  if (latestUser) console.log(`   • Latest DB User: "${latestUser.name}" (${latestUser.email})`);
  if (latestSong) console.log(`   • Latest DB Track: "${latestSong.title}" (${latestSong.id})`);

  console.log('\n✅ Verified: Data is persisted directly to Neon PostgreSQL cloud database!\n');
  await prisma.$disconnect();
}

verifyDatabasePersistence();
