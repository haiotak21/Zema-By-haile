// Things that happen when scheduled content goes live: notifications for news posts sent to a group,
// and new-episode alerts for a podcast's followers. Runs right after publishing and once a minute, and
// each item is claimed in the database first, so it is sent once even with several servers running.
import type { Prisma } from '@prisma/client';
import { prisma } from './db';

export const NEWS_AUDIENCES = ['all', 'listener', 'artist', 'pro'] as const;
const BATCH = 5000;

function audienceWhere(audience: string): Prisma.UserWhereInput {
  const base: Prisma.UserWhereInput = { status: 'active' };
  if (audience === 'listener' || audience === 'artist') return { ...base, role: audience };
  if (audience === 'pro') return { ...base, proExpiresAt: { gt: new Date() } };
  return base;
}

/** Creates the same notification for every user matching `where`, in batches. Returns how many. */
async function notifyMany(where: Prisma.UserWhereInput, n: { type: string; title: string; body: string; link: string; refId: string }): Promise<number> {
  let cursor: string | undefined;
  let sent = 0;
  for (;;) {
    const users = await prisma.user.findMany({
      where,
      select: { id: true },
      orderBy: { id: 'asc' },
      take: BATCH,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
    });
    if (!users.length) break;
    await prisma.notification.createMany({
      data: users.map((u) => ({ userId: u.id, type: n.type, title: n.title.slice(0, 200), body: n.body.slice(0, 1000), link: n.link, refId: n.refId })),
    });
    sent += users.length;
    cursor = users[users.length - 1].id;
    if (users.length < BATCH) break;
  }
  return sent;
}

async function sendDueNews(): Promise<void> {
  const due = await prisma.newsPost.findMany({
    where: { notifyAudience: { not: null }, notifiedAt: null, publishAt: { lte: new Date() } },
    take: 20,
  });
  for (const post of due) {
    const claimed = await prisma.newsPost.updateMany({ where: { id: post.id, notifiedAt: null }, data: { notifiedAt: new Date() } });
    if (!claimed.count) continue;
    await notifyMany(audienceWhere(post.notifyAudience!), {
      type: 'news',
      title: post.title,
      body: post.summary || post.body.slice(0, 200),
      link: `/news/${post.id}`,
      refId: post.id,
    });
  }
}

async function announceDueEpisodes(): Promise<void> {
  const due = await prisma.podcastEpisode.findMany({
    where: { announcedAt: null, publishAt: { lte: new Date() }, show: { published: true } },
    include: { show: { select: { id: true, title: true } } },
    take: 20,
  });
  for (const ep of due) {
    const claimed = await prisma.podcastEpisode.updateMany({ where: { id: ep.id, announcedAt: null }, data: { announcedAt: new Date() } });
    if (!claimed.count) continue;
    await notifyMany(
      { status: 'active', podcastFollows: { some: { showId: ep.showId } } },
      { type: 'new_episode', title: `New episode of ${ep.show.title}`, body: ep.title, link: `/podcast/${ep.show.id}`, refId: ep.id }
    );
  }
}

/** Never throws: a failed notification must not break publishing. */
export async function runScheduledPublishing(): Promise<void> {
  try {
    await sendDueNews();
    await announceDueEpisodes();
  } catch (err) {
    console.error('⚠️ [SCHEDULED] could not send notifications:', (err as Error).message);
  }
}

let timer: NodeJS.Timeout | null = null;
export function startScheduledPublishing(): void {
  if (timer) return;
  timer = setInterval(() => void runScheduledPublishing(), 60_000);
  timer.unref();
}
