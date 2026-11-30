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
