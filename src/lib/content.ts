// Types and helpers for banners, news and podcasts on the listener side.
import type { Song } from '../types';
import { goTo } from './useUrlTab';

export interface Promo {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  mobileImageUrl: string | null;
  link: string;
  isAd: boolean;
}

export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  coverUrl: string | null;
  category: string;
  pinned: boolean;
  publishAt: string;
  authorName: string;
  body?: string;
}

export interface PodcastShow {
  id: string;
  title: string;
  host: string;
  description: string;
  category: string;
  coverUrl: string;
  episodeCount: number;
  latestEpisodeAt: string | null;
  followers: number;
}

export interface PodcastEpisode {
  id: string;
  showId: string;
  title: string;
  description: string;
  episodeNumber: number | null;
  duration: number;
  publishAt: string;
  plays: number;
}

export const NEWS_CATEGORY_LABELS: Record<string, string> = {
  zema: 'Zema updates',
  releases: 'New releases',
  events: 'Events',
  artists: 'Artists',
};

/** An episode as something the player can play (see isEpisode in PlayerContext). */
export const episodeToSong = (ep: PodcastEpisode, show: Pick<PodcastShow, 'id' | 'title' | 'coverUrl'>): Song => ({
  id: `ep-${ep.id}`,
  kind: 'episode',
  title: ep.title,
  artistId: show.id,
  artistName: show.title,
  albumTitle: show.title,
  genre: 'Podcast',
  duration: ep.duration,
  fileUrls: {},
  coverUrl: show.coverUrl,
  playCount: ep.plays,
  approved: true,
  releaseDate: ep.publishAt,
});

/** Opens a banner's or alert's link: Zema pages in the app, outside sites in a new tab. */
export function openLink(link: string) {
  if (!link) return;
  if (link.startsWith('/')) goTo(link);
  else window.open(link, '_blank', 'noopener,noreferrer');
}

export const fmtDate = (d: string) => new Date(d).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
export const fmtLength = (sec: number) => {
  if (!sec) return '';
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  return h ? `${h} h ${m} min` : `${Math.max(1, m)} min`;
};
