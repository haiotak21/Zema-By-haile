// Link previews for Telegram, WhatsApp, Facebook, X, etc. Those apps don't run JavaScript, so the
// server puts the song's / artist's title, description and image straight into index.html.
import { prisma } from './db';

export interface PageMeta {
  title: string;
  description: string;
  image: string;
  url: string;
  type: 'website' | 'music.song' | 'profile';
}

const SITE_TITLE = 'Zema · ዜማ — Ethiopian music';
const SITE_DESCRIPTION = 'Stream Ethiopian music — Tizita, Ethio-Jazz, Amharic pop and more — with synced lyrics and low-data playback.';

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const absolute = (base: string, url: string | null | undefined) => (!url ? '' : /^https?:\/\//i.test(url) ? url : `${base}${url.startsWith('/') ? '' : '/'}${url}`);

const SONG_PATH = /^\/song\/([A-Za-z0-9_-]{1,64})\/?$/;
const ARTIST_PATH = /^\/artist\/([A-Za-z0-9_-]{1,64})\/?$/;

const ALBUM_PATH = /^\/album\/([A-Za-z0-9_-]{1,64})\/?$/;
const PLAYLIST_PATH = /^\/playlist\/([A-Za-z0-9_-]{1,64})\/?$/;
const PODCAST_PATH = /^\/podcast\/([A-Za-z0-9_-]{1,64})\/?$/;
const NEWS_PATH = /^\/news\/([A-Za-z0-9_-]{1,64})\/?$/;

/** Is this one of the shareable page paths? */
export const isSharePath = (path: string) => [SONG_PATH, ARTIST_PATH, ALBUM_PATH, PLAYLIST_PATH, PODCAST_PATH, NEWS_PATH].some((r) => r.test(path));

/** Meta tags for a page path (falls back to the site defaults). Never throws. */
export async function metaForPath(path: string, base: string): Promise<PageMeta> {
  const fallback: PageMeta = { title: SITE_TITLE, description: SITE_DESCRIPTION, image: `${base}/icon-512.png`, url: `${base}${path}`, type: 'website' };
  try {
    const s = SONG_PATH.exec(path);
    if (s) {
      const song = await prisma.song.findFirst({ where: { id: s[1], approved: true } });
      if (!song) return fallback;
      const name = song.amharicTitle && !song.title.includes(song.amharicTitle) ? `${song.title} (${song.amharicTitle})` : song.title;
      return {
        title: clip(`${name} — ${song.artistName}`, 90),
        description: clip(`Listen to "${song.title}" by ${song.artistName} on Zema${song.albumTitle && song.albumTitle !== 'Single' ? ` · ${song.albumTitle}` : ''}.`, 200),
        image: absolute(base, song.coverArtUrl) || fallback.image,
        url: `${base}/song/${song.id}`,
        type: 'music.song',
      };
    }
    const al = ALBUM_PATH.exec(path);
    if (al) {
      const song = await prisma.song.findFirst({ where: { id: al[1], approved: true } });
      if (!song) return fallback;
      return {
        title: clip(`${song.albumTitle} — ${song.artistName}`, 90),
        description: clip(`Listen to the album "${song.albumTitle}" by ${song.artistName} on Zema.`, 200),
        image: absolute(base, song.coverArtUrl) || fallback.image,
        url: `${base}/album/${song.id}`,
        type: 'website',
      };
    }
    const pl = PLAYLIST_PATH.exec(path);
    if (pl) {
      const list = await prisma.playlist.findFirst({ where: { id: pl[1], isPublic: true } });
      if (!list) return fallback;
      const first = await prisma.song.findFirst({ where: { id: { in: list.songIds }, approved: true }, select: { coverArtUrl: true } });
      return {
        title: clip(`${list.title} — playlist on Zema`, 90),
        description: clip(list.description?.trim() || `${list.songIds.length} songs on Zema.`, 200),
        image: absolute(base, first?.coverArtUrl) || fallback.image,
        url: `${base}/playlist/${list.id}`,
        type: 'website',
      };
    }
    const pod = PODCAST_PATH.exec(path);
    if (pod) {
      const show = await prisma.podcastShow.findFirst({ where: { id: pod[1], published: true } });
      if (!show) return fallback;
      return {
        title: clip(`${show.title} — podcast on Zema`, 90),
        description: clip(show.description.trim() || `Hosted by ${show.host}. Listen on Zema.`, 200),
        image: absolute(base, show.coverUrl) || fallback.image,
        url: `${base}/podcast/${show.id}`,
        type: 'website',
      };
    }
    const news = NEWS_PATH.exec(path);
    if (news) {
      const post = await prisma.newsPost.findFirst({ where: { id: news[1], publishAt: { lte: new Date() } } });
      if (!post) return fallback;
      return {
        title: clip(post.title, 90),
        description: clip(post.summary.trim() || post.body.replace(/\s+/g, ' '), 200),
        image: absolute(base, post.coverUrl) || fallback.image,
        url: `${base}/news/${post.id}`,
        type: 'website',
      };
    }
    const a = ARTIST_PATH.exec(path);
    if (a) {
      const artist = await prisma.artist.findUnique({ where: { id: a[1] } });
      if (!artist) return fallback;
      return {
        title: clip(`${artist.stageName} on Zema`, 90),
        description: clip(artist.bio?.trim() || `Listen to ${artist.stageName}'s music on Zema.`, 200),
        image: absolute(base, artist.imageUrl) || fallback.image,
        url: `${base}/artist/${artist.id}`,
        type: 'profile',
      };
    }
  } catch (err) {
    console.warn('⚠️ [META] could not build link preview:', (err as Error).message);
  }
  return fallback;
}

/** Replaces <title> and adds Open Graph / Twitter tags to the app's index.html. */
export function injectMeta(html: string, meta: PageMeta): string {
  const t = escapeHtml(meta.title);
  const d = escapeHtml(meta.description);
  const img = escapeHtml(meta.image);
  const url = escapeHtml(meta.url);
  const tags = [
    `<meta name="description" content="${d}" />`,
    `<meta property="og:site_name" content="Zema" />`,
    `<meta property="og:type" content="${meta.type}" />`,
    `<meta property="og:title" content="${t}" />`,
    `<meta property="og:description" content="${d}" />`,
    `<meta property="og:image" content="${img}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${t}" />`,
    `<meta name="twitter:description" content="${d}" />`,
    `<meta name="twitter:image" content="${img}" />`,
    `<link rel="canonical" href="${url}" />`,
  ].join('\n    ');
  return html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${t}</title>\n    ${tags}`);
}
