// Link previews for Telegram, WhatsApp, Facebook, X, etc. Those apps don't run JavaScript, so the
// server puts the song's / artist's title, description and image straight into index.html.
import { prisma } from './db';

export interface PageMeta {
  title: string;
  description: string;
  image: string;
  url: string;
  type: 'website' | 'music.song' | 'music.album' | 'music.playlist' | 'profile' | 'article';
  /** "summary": a small square cover beside the text (songs, albums, artists…), like Spotify and
   *  Apple Music. "summary_large_image": a big picture (news articles). */
  card?: 'summary' | 'summary_large_image';
}

const SITE_TITLE = 'Zema · ዜማ — Ethiopian music';
const SITE_DESCRIPTION = 'Stream Ethiopian music — Tizita, Ethio-Jazz, Amharic pop and more — with synced lyrics and low-data playback.';

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const absolute = (base: string, url: string | null | undefined) => (!url ? '' : /^https?:\/\//i.test(url) ? url : `${base}${url.startsWith('/') ? '' : '/'}${url}`);
const isAlbumTitle = (t?: string | null) => Boolean(t?.trim()) && !/^singles?$/i.test(t!.trim());
const year = (d?: Date | null) => (d ? String(d.getUTCFullYear()) : '');
const plural = (n: number, one: string, many: string) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;
/** "A · B · C", leaving out empty parts. */
const dots = (...parts: (string | null | undefined | false)[]) => parts.filter(Boolean).join(' · ');

const SONG_PATH = /^\/song\/([A-Za-z0-9_-]{1,64})\/?$/;
const ARTIST_PATH = /^\/artist\/([A-Za-z0-9_-]{1,64})\/?$/;
const ALBUM_PATH = /^\/album\/([A-Za-z0-9_-]{1,64})\/?$/;
const PLAYLIST_PATH = /^\/playlist\/([A-Za-z0-9_-]{1,64})\/?$/;
const PODCAST_PATH = /^\/podcast\/([A-Za-z0-9_-]{1,64})\/?$/;
const NEWS_PATH = /^\/news\/([A-Za-z0-9_-]{1,64})\/?$/;

/** Is this one of the shareable page paths? */
export const isSharePath = (path: string) => [SONG_PATH, ARTIST_PATH, ALBUM_PATH, PLAYLIST_PATH, PODCAST_PATH, NEWS_PATH].some((r) => r.test(path));

/**
 * Meta tags for a page path (falls back to the site defaults). Never throws.
 * Chat apps show: "Zema" (site name), then the title, then the description, with the cover beside it,
 * e.g. "Party Monster" / "The Weeknd · Starboy · Song · 2016".
 */
export async function metaForPath(path: string, base: string): Promise<PageMeta> {
  const fallback: PageMeta = { title: SITE_TITLE, description: SITE_DESCRIPTION, image: `${base}/icon-512.png`, url: `${base}${path}`, type: 'website', card: 'summary' };
  try {
    const s = SONG_PATH.exec(path);
    if (s) {
      const song = await prisma.song.findFirst({ where: { id: s[1], approved: true } });
      if (!song) return fallback;
      const name = song.amharicTitle && !song.title.includes(song.amharicTitle) ? `${song.title} (${song.amharicTitle})` : song.title;
      return {
        title: clip(name, 90),
        description: clip(dots(song.artistName, isAlbumTitle(song.albumTitle) && song.albumTitle, 'Song', year(song.releaseDate)), 200),
        image: absolute(base, song.coverArtUrl) || fallback.image,
        url: `${base}/song/${song.id}`,
        type: 'music.song',
        card: 'summary',
      };
    }
    const al = ALBUM_PATH.exec(path);
    if (al) {
      const song = await prisma.song.findFirst({ where: { id: al[1], approved: true } });
      if (!song) return fallback;
      const count = await prisma.song.count({ where: { artistId: song.artistId, albumTitle: song.albumTitle, approved: true } });
      return {
        title: clip(song.albumTitle, 90),
        description: clip(dots(song.artistName, isAlbumTitle(song.albumTitle) ? 'Album' : 'Single', year(song.releaseDate), plural(count, 'song', 'songs')), 200),
        image: absolute(base, song.coverArtUrl) || fallback.image,
        url: `${base}/album/${song.id}`,
        type: 'music.album',
        card: 'summary',
      };
    }
    const pl = PLAYLIST_PATH.exec(path);
    if (pl) {
      const list = await prisma.playlist.findFirst({ where: { id: pl[1], isPublic: true }, include: { user: { select: { name: true } } } });
      if (!list) return fallback;
      const songs = await prisma.song.findMany({ where: { id: { in: list.songIds }, approved: true }, select: { id: true, coverArtUrl: true } });
      const first = list.songIds.map((id) => songs.find((x) => x.id === id)).find(Boolean);
      return {
        title: clip(list.title, 90),
        description: clip(list.description?.trim() || dots('Playlist', list.user.name, plural(songs.length, 'song', 'songs')), 200),
        image: absolute(base, list.coverUrl || first?.coverArtUrl) || fallback.image,
        url: `${base}/playlist/${list.id}`,
        type: 'music.playlist',
        card: 'summary',
      };
    }
    const pod = PODCAST_PATH.exec(path);
    if (pod) {
      const show = await prisma.podcastShow.findFirst({ where: { id: pod[1], published: true } });
      if (!show) return fallback;
      const episodes = await prisma.podcastEpisode.count({ where: { showId: show.id, publishAt: { lte: new Date() } } });
      return {
        title: clip(show.title, 90),
        description: clip(dots('Podcast', show.host, plural(episodes, 'episode', 'episodes')), 200),
        image: absolute(base, show.coverUrl) || fallback.image,
        url: `${base}/podcast/${show.id}`,
        type: 'website',
        card: 'summary',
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
        type: 'article',
        // A news story reads best with its picture large; without one, the small Zema logo.
        card: post.coverUrl ? 'summary_large_image' : 'summary',
      };
    }
    const a = ARTIST_PATH.exec(path);
    if (a) {
      const artist = await prisma.artist.findUnique({ where: { id: a[1] }, include: { _count: { select: { followers: true, songs: { where: { approved: true } } } } } });
      if (!artist || artist.removedAt) return fallback;
      return {
        title: clip(artist.stageName, 90),
        description: clip(dots('Artist', plural(artist._count.songs, 'song', 'songs'), plural(artist._count.followers, 'follower', 'followers')), 200),
        image: absolute(base, artist.imageUrl) || fallback.image,
        url: `${base}/artist/${artist.id}`,
        type: 'profile',
        card: 'summary',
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
  // The browser tab says which page it is and where; chat apps show the site name on its own line.
  const tab = meta.title === SITE_TITLE ? t : `${t} · Zema`;
  const tags = [
    `<meta name="description" content="${d}" />`,
    `<meta property="og:site_name" content="Zema" />`,
    `<meta property="og:type" content="${meta.type}" />`,
    `<meta property="og:title" content="${t}" />`,
    `<meta property="og:description" content="${d}" />`,
    `<meta property="og:image" content="${img}" />`,
    `<meta property="og:image:alt" content="${t}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta name="twitter:card" content="${meta.card || 'summary'}" />`,
    `<meta name="twitter:title" content="${t}" />`,
    `<meta name="twitter:description" content="${d}" />`,
    `<meta name="twitter:image" content="${img}" />`,
    `<link rel="canonical" href="${url}" />`,
  ].join('\n    ');
  return html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${tab}</title>\n    ${tags}`);
}
