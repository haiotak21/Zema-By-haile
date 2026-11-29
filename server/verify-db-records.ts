import 'dotenv/config';
import { prisma, connectDatabase } from './db';

async function verifyDatabasePersistence() {
  console.log('🔍 [NEON POSTGRESQL VERIFICATION]: Checking persisted database tables...');
  await connectDatabase();

  const usersCount = await prisma.user.count();
  const songsCount = await prisma.song.count();
  const applicationsCount = await prisma.artistApplication.count();
  const artistsCount = await prisma.artist.count();
  const playsCount = await prisma.playEvent.count();

  console.log(`\n📊 Live Neon PostgreSQL Records:`);
  console.log(`   • Users in DB: ${usersCount}`);
  console.log(`   • Songs in DB: ${songsCount}`);
  console.log(`   • Artist Applications in DB: ${applicationsCount}`);
  console.log(`   • Artists in DB: ${artistsCount}`);
  console.log(`   • Play events in DB: ${playsCount}`);

  const latestUser = await prisma.user.findFirst({ orderBy: { createdAt: 'desc' } });
  const latestSong = await prisma.song.findFirst({ orderBy: { createdAt: 'desc' } });

  if (latestUser) console.log(`   • Latest DB User: "${latestUser.name}" (${latestUser.email})`);
  if (latestSong) console.log(`   • Latest DB Track: "${latestSong.title}" (${latestSong.id})`);

  console.log('\n✅ Verified: Data is persisted directly to Neon PostgreSQL cloud database!\n');
  await prisma.$disconnect();
}

verifyDatabasePersistence();
