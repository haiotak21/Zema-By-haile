// Map database rows to the JSON shapes the frontend already uses (src/types.ts).
import type { Artist as DbArtist, Song as DbSong, Lyric as DbLyric, Playlist as DbPlaylist } from '@prisma/client';
import type { Artist, Song, Lyrics, Playlist, LRCLine } from '../src/types';

export { DEFAULT_COVER } from '../src/lib/covers';
import { DEFAULT_COVER, avatarFor } from '../src/lib/covers';
import { r2LocationFromUrl, r2StreamRoute } from './r2';

/** Stored audio addresses as the browser should see them: our own route, never the private storage address. */
function publicFileUrls(stored: unknown): Song['fileUrls'] {
  const urls = { ...((stored as Record<string, string>) || {}) };
  for (const [q, url] of Object.entries(urls)) {
    const loc = r2LocationFromUrl(url);
    if (loc) urls[q] = r2StreamRoute(loc.key, loc.bucket);
  }
  return urls as Song['fileUrls'];
}

export function toSongDTO(s: DbSong & { lyric?: { id: string } | null }): Song {
  return {
    id: s.id,
    title: s.title,
    amharicTitle: s.amharicTitle ?? undefined,
    artistId: s.artistId,
    artistName: s.artistName,
    albumTitle: s.albumTitle,
    genre: s.genre,
    duration: s.duration,
    fileUrls: publicFileUrls(s.fileUrls),
    coverUrl: s.coverArtUrl || DEFAULT_COVER,
    lyricsId: s.lyric?.id,
    playCount: s.playCount,
    approved: s.approved,
    isFeatured: s.isFeatured,
    isTrending: s.isTrending,
    releaseDate: s.releaseDate.toISOString().slice(0, 10),
    scaleType: (s.scaleType as Song['scaleType']) ?? undefined,
    explicit: s.explicit,
    ...(s.recordLabel ? { recordLabel: s.recordLabel } : {}),
    ...(s.isrc ? { isrc: s.isrc } : {}),
    ...(s.upc ? { upc: s.upc } : {}),
    ...(s.copyrightOwner ? { copyrightOwner: s.copyrightOwner } : {}),
    ...(s.copyrightYear ? { copyrightYear: s.copyrightYear } : {}),
    credits: Array.isArray(s.credits) ? (s.credits as unknown as Song['credits']) : [],
  };
}

export function toArtistDTO(a: DbArtist & { _count?: { followers: number } }): Artist {
  return {
    id: a.id,
    userId: a.userId ?? undefined,
    name: a.name,
    stageName: a.stageName,
    bio: a.bio,
    imageUrl: avatarFor(a.imageUrl, a.stageName),
    verified: a.verified,
    genre: a.genre,
    socialLinks: (a.socialLinks as Artist['socialLinks']) ?? undefined,
    totalPlays: a.totalPlays,
    followers: a._count?.followers ?? 0,
    regionStats: (a.regionStats as Record<string, number>) ?? undefined,
  };
}

export function toLyricsDTO(l: DbLyric): Lyrics {
  return {
    id: l.id,
    songId: l.songId,
    plainText: l.content,
    lrcLines: (l.lrcLines as unknown as LRCLine[]) || [],
    language: l.language,
    uploadedBy: l.uploadedBy,
    status: l.status as Lyrics['status'],
    rejectionReason: l.rejectionReason ?? undefined,
    updatedAt: l.updatedAt.toISOString(),
  };
}

export function toPlaylistDTO(p: DbPlaylist): Playlist {
  return {
    id: p.id,
    title: p.title,
    description: p.description ?? undefined,
    userId: p.userId,
    songIds: p.songIds,
    coverUrl: p.coverUrl ?? DEFAULT_COVER,
    isPublic: p.isPublic,
    createdAt: p.createdAt.toISOString(),
  };
}

/** Relative time like "5m ago" for admin lists. */
export function timeAgo(d: Date): string {
  const s = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
  if (s < 60) return 'Just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}
