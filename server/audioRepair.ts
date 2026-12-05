// Older versions stored some songs as one file under all four quality names, so Data Saver saved
// nothing. On startup, each such song is converted once into real 32/64/128/192 kbps files.
// The original file is left in storage untouched.
import { prisma } from './db';
import { isR2Configured, getAudioObjectStream, r2LocationFromUrl, bucketName } from './r2';
import { transcodeAndUploadTrack } from './transcoder';

const QUALITIES = ['32k', '64k', '128k', '192k'] as const;

/** True when the song's quality files aren't four separate files. */
export function needsAudioRepair(fileUrls: unknown): boolean {
  const urls = (fileUrls as Record<string, string>) || {};
  const list = QUALITIES.map((q) => urls[q]);
  if (list.some((u) => !u)) return list.some(Boolean); // some missing but at least one real file
  return new Set(list).size < QUALITIES.length;
}

export async function repairSongAudio(song: { id: string; fileUrls: unknown }): Promise<boolean> {
  const urls = (song.fileUrls as Record<string, string>) || {};
  const source = urls['192k'] || urls['128k'] || urls['64k'] || urls['32k'];
  const loc = r2LocationFromUrl(source);
  if (!loc) return false; // not in our storage (demo or generated audio)
  const obj = await getAudioObjectStream(loc.key, undefined, loc.bucket);
  if (!obj?.Body) throw new Error(`original file ${loc.bucket}/${loc.key} not found`);
  const bytes = Buffer.from(await (obj.Body as { transformToByteArray(): Promise<Uint8Array> }).transformToByteArray());
  const media = await transcodeAndUploadTrack(song.id, bytes);
  await prisma.song.update({
    where: { id: song.id },
    data: { fileUrls: media.fileUrls, hlsMasterUrl: media.hlsMasterUrl, ...(media.durationSec ? { duration: media.durationSec } : {}) },
  });
  return true;
}

/** Runs in the background after startup: one song at a time, so the small server isn't overloaded. */
export async function repairOldSongAudio(): Promise<void> {
  if (!isR2Configured) return;
  const songs = await prisma.song.findMany({ select: { id: true, title: true, fileUrls: true } });
  const broken = songs.filter((s) => needsAudioRepair(s.fileUrls));
  console.log(`[AUDIO REPAIR]: ${broken.length} song(s) to convert; storage bucket "${bucketName}"`);
  for (const s of broken) {
    try {
      if (await repairSongAudio(s)) console.log(`✅ [AUDIO REPAIR]: "${s.title}" now has 32/64/128/192 kbps files`);
    } catch (err) {
      console.error(`❌ [AUDIO REPAIR]: "${s.title}" (${s.id}):`, (err as Error).message);
    }
  }
}
