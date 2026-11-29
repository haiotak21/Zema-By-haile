// Demo catalog for development: `npx prisma db seed` (idempotent — safe to run repeatedly).
//
// ⚠️ The demo data uses real Ethiopian artists' names with made-up stats and placeholder audio.
// Do NOT seed a production database with it (licensing / misrepresentation). Production catalogs
// should come only from artists who sign up and upload their own music.
import 'dotenv/config';
import type { Prisma } from '@prisma/client';
import { prisma } from '../server/db';
import { initialArtists, initialSongs, initialLyrics } from './seed-data';

export async function seed() {
  for (const a of initialArtists) {
    const data = {
      name: a.name,
      stageName: a.stageName,
      bio: a.bio,
      imageUrl: a.imageUrl,
      verified: a.verified,
      genre: a.genre,
      totalPlays: a.totalPlays,
      regionStats: (a.regionStats ?? undefined) as Prisma.InputJsonValue | undefined,
    };
    await prisma.artist.upsert({ where: { id: a.id }, create: { id: a.id, ...data }, update: data });
  }

  for (const s of initialSongs) {
    const data = {
      title: s.title,
      amharicTitle: s.amharicTitle ?? null,
      artistId: s.artistId,
      artistName: s.artistName,
      albumTitle: s.albumTitle ?? 'Single',
      genre: s.genre,
      scaleType: s.scaleType ?? null,
      duration: s.duration,
      hlsMasterUrl: s.fileUrls['128k'] || s.fileUrls['64k'] || '/api/audio/synthesize/tizita',
      fileUrls: s.fileUrls as Prisma.InputJsonValue,
      coverArtUrl: s.coverUrl,
      playCount: s.playCount,
      isFeatured: Boolean(s.isFeatured),
      isTrending: Boolean(s.isTrending),
      approved: s.approved,
      moderationStatus: s.approved ? 'approved' : 'pending',
      releaseDate: new Date(s.releaseDate),
    };
    await prisma.song.upsert({ where: { id: s.id }, create: { id: s.id, ...data }, update: data });
  }

  for (const l of initialLyrics) {
    const data = {
      content: l.plainText,
      lrcLines: l.lrcLines as unknown as Prisma.InputJsonValue,
      isSynced: l.lrcLines.length > 0,
      language: l.language,
      status: l.status,
      uploadedBy: l.uploadedBy,
    };
    await prisma.lyric.upsert({ where: { songId: l.songId }, create: { id: l.id, songId: l.songId, ...data }, update: data });
  }

  console.log(`🌱 Seeded ${initialArtists.length} artists, ${initialSongs.length} songs, ${initialLyrics.length} lyrics.`);
}

// Run directly (prisma db seed / tsx prisma/seed.ts), but not when imported by tests.
if (process.argv[1] && /seed\.ts$/.test(process.argv[1])) {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SEED !== 'true') {
    console.error('Refusing to seed demo data in production (set ALLOW_DEMO_SEED=true to override).');
    process.exit(1);
  }
  seed()
    .then(() => prisma.$disconnect())
    .catch(async (err) => {
      console.error(err);
      await prisma.$disconnect();
      process.exit(1);
    });
}
