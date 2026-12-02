// In-app notifications. notify() never throws: a failed notification must not break the action.
import { prisma } from './db';

export interface NotificationInput {
  type: string;
  title: string;
  body?: string;
  link?: string | null;
  /** Internal reference (song id, follower id, …) used to avoid duplicates. */
  refId?: string | null;
}

export async function notify(userId: string | null | undefined, n: NotificationInput): Promise<void> {
  if (!userId) return;
  try {
    await prisma.notification.create({
      data: { userId, type: n.type, title: n.title.slice(0, 200), body: (n.body || '').slice(0, 1000), link: n.link ?? null, refId: n.refId ?? null },
    });
  } catch (err) {
    console.error('⚠️ [NOTIFY] could not create notification:', (err as Error).message);
  }
}

/** Notifies the account that owns an artist profile (if any). */
export async function notifyArtist(artistId: string, n: NotificationInput): Promise<void> {
  const a = await prisma.artist.findUnique({ where: { id: artistId }, select: { userId: true } }).catch(() => null);
  await notify(a?.userId, n);
}

/**
 * Tells an artist's followers about a new song, once per song ever (taking it down and putting it back
 * doesn't repeat it). Songs of one album approved on the same day send one alert, not one each.
 */
export async function announceRelease(song: { id: string; title: string; artistId: string; artistName: string; albumTitle: string }): Promise<void> {
  try {
    const claimed = await prisma.song.updateMany({ where: { id: song.id, approved: true, announcedAt: null }, data: { announcedAt: new Date() } });
    if (claimed.count === 0) return;
    const isAlbum = !/^singles?$/i.test(song.albumTitle.trim());
    if (isAlbum) {
      const sameAlbum = await prisma.song.findFirst({
        where: { id: { not: song.id }, artistId: song.artistId, albumTitle: song.albumTitle, announcedAt: { gt: new Date(Date.now() - 86400_000) } },
        select: { id: true },
      });
      if (sameAlbum) return;
    }
    const followers = await prisma.follow.findMany({ where: { artistId: song.artistId }, select: { userId: true } });
    await prisma.notification.createMany({
      data: followers.map((f) => ({
        userId: f.userId,
        type: 'new_release',
        title: `New from ${song.artistName}`.slice(0, 200),
        body: isAlbum ? `"${song.title}" from ${song.albumTitle} is out now.` : `"${song.title}" is out now.`,
        link: isAlbum ? `/album/${song.id}` : `/song/${song.id}`,
        refId: song.id,
      })),
    });
  } catch (err) {
    console.error('⚠️ [NOTIFY] could not announce a release:', (err as Error).message);
  }
}
