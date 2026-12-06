export type UserRole = 'listener' | 'artist' | 'pro' | 'admin' | 'superadmin' | 'guest';

export type Language = 'en' | 'am' | 'om' | 'ti';

export type Bitrate = 'auto' | '32k' | '64k' | '96k' | '128k' | '192k' | '320k';

export type NetworkCondition = 'good' | 'slow' | 'offline';

export interface UserSettings {
  dataSaver: boolean;
  preferredQuality: Bitrate;
  language: Language;
  autoPlayNext: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  isPro?: boolean;
  /** When paid Pro access ends (null/absent = none; staff have Pro without an end date). */
  proExpiresAt?: string | null;
  /** False until the user confirms their email address (phone-only accounts can't). */
  emailVerified?: boolean;
  avatarUrl?: string;
  settings: UserSettings;
  onboardingCompleted: boolean;
  savedGenres: string[];
  savedArtists: string[];
  createdAt: string;
}

export interface Artist {
  id: string;
  userId?: string; // the user account that owns this artist profile (seed artists have none)
  name: string;
  stageName: string;
  bio: string;
  imageUrl: string;
  verified: boolean;
  genre: string;
  socialLinks?: {
    youtube?: string;
    instagram?: string;
    tiktok?: string;
    facebook?: string;
    telegram?: string;
  };
  totalPlays: number;
  followers: number;
  regionStats?: Record<string, number>;
}

export interface LRCLine {
  time: number; // in seconds
  text: string;
  amharicText?: string;
}

export interface Lyrics {
  id: string;
  songId: string;
  plainText: string;
  lrcLines: LRCLine[];
  language: string;
  uploadedBy: string;
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string;
  updatedAt: string;
}

export interface Song {
  id: string;
  title: string;
  amharicTitle?: string;
  artistId: string;
  artistName: string;
  albumTitle?: string;
  genre: string;
  duration: number; // seconds
  fileUrls: {
    '32k'?: string;
    '64k'?: string;
    '128k'?: string;
    '192k'?: string;
    /** Very high quality; only songs uploaded since it was added have it. */
    '320k'?: string;
  };
  coverUrl: string;
  lyricsId?: string;
  playCount: number;
  approved: boolean;
  isFeatured?: boolean;
  isTrending?: boolean;
  releaseDate: string;
  scaleType?: 'tizita' | 'bati' | 'ambassel' | 'anchihoye' | 'modern';
  /** Rights details the artist gave on upload (missing when not given). */
  explicit?: boolean;
  recordLabel?: string;
  isrc?: string;
  upc?: string;
  copyrightOwner?: string;
  copyrightYear?: number;
  credits?: { name: string; role: string }[];
  /** A podcast episode played in the same player: its id is "ep-<episode id>" and artistId is the show's id. */
  kind?: 'episode';
}

export interface Playlist {
  id: string;
  title: string;
  description?: string;
  userId: string;
  songIds: string[];
  coverUrl?: string;
  isPublic: boolean;
  createdAt: string;
}

export interface OfflineTrack {
  song: Song;
  lyrics?: Lyrics;
  downloadedAt: number;
  sizeBytes: number;
  /** The audio itself, stored on the device. */
  audio: Blob;
  /** Quality it was downloaded at, e.g. "64k". */
  quality: string;
}

export interface SystemMetrics {
  totalUsers?: number;
  activeArtists?: number;
  totalStreams: number;
  averageBufferingMs: number;
  bitrateDistribution?: Record<string, number>;
  cdnBandwidthMbps: number;
  downloadSuccessRate: number;
}
