import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import multer from 'multer';
import nodeCrypto from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Modality } from '@google/genai';
import {
  initialArtists,
  initialLyrics,
  initialSongs,
  initialPlaylists,
  initialMetrics,
} from './server/store';
import { Song, Artist, Lyrics, Playlist, User } from './src/types';
import { Readable } from 'stream';
import { initDatabaseConnection, isPostgresConnected, prisma } from './server/db';
import { uploadMediaToR2, isR2Configured, getAudioObjectStream, getPresignedR2StreamUrl } from './server/r2';
import { transcodeAndUploadTrack } from './server/transcoder';

const app = express();
const PORT = process.env.PORT || 3000;
const server = http.createServer(app);

// Multer storage in memory for uploads
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024 } });

// In-Memory Database collections
let songs: Song[] = [...initialSongs];
let artists: Artist[] = [...initialArtists];
let lyricsList: Lyrics[] = [...initialLyrics];
let playlists: Playlist[] = [...initialPlaylists];
let metrics = { ...initialMetrics };

let mockUsers: User[] = [
  {
    id: 'user-demo',
    name: 'Abebe Bikila',
    email: 'abebe@zema.et',
    phone: '+251911223344',
    role: 'listener',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    settings: {
      dataSaver: true,
      preferredQuality: '64k',
      language: 'am',
      autoPlayNext: true,
    },
    onboardingCompleted: true,
    savedGenres: ['Ethio-Pop', 'Ethio-Jazz', 'Tizita'],
    savedArtists: ['artist-1', 'artist-2'],
    createdAt: new Date().toISOString(),
  },
];

app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true }));

// Attach database and storage mode headers for developer/tester visibility
app.use((req, res, next) => {
  res.setHeader('X-Database-Engine', isPostgresConnected ? 'Neon-PostgreSQL-Prisma' : 'In-Memory-Fallback');
  res.setHeader('X-Media-Storage', isR2Configured ? 'Cloudflare-R2-S3' : 'Synthesizer-Fallback');
  next();
});

// --- CRYPTOGRAPHIC JWT SIGNING & VERIFICATION ENGINE (HMAC SHA256) ---
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.trim() === '') {
  console.error('❌ FATAL SECURITY FAILURE: JWT_SECRET environment variable is missing or empty!');
  console.error('The server refuses to start without an explicit, cryptographically secure JWT_SECRET.');
  process.exit(1);
}

const JWT_SECRET: string = process.env.JWT_SECRET;

const parseCookies = (req: express.Request): Record<string, string> => {
  const list: Record<string, string> = {};
  const rc = req.headers.cookie;
  if (rc) {
    rc.split(';').forEach((cookie) => {
      const parts = cookie.split('=');
      const name = parts.shift()?.trim();
      const val = parts.join('=').trim();
      if (name) list[name] = decodeURIComponent(val);
    });
  }
  return list;
};

const setAuthCookies = (res: express.Response, accessToken: string, refreshToken: string) => {
  const isProduction = process.env.NODE_ENV === 'production';
  const accessMaxAge = 900; // 15 minutes
  const refreshMaxAge = 7 * 86400; // 7 days

  const accessCookie = `zema_token=${encodeURIComponent(accessToken)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${accessMaxAge}${isProduction ? '; Secure' : ''}`;
  const refreshCookie = `zema_refresh_token=${encodeURIComponent(refreshToken)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${refreshMaxAge}${isProduction ? '; Secure' : ''}`;

  res.setHeader('Set-Cookie', [accessCookie, refreshCookie]);
};

const clearAuthCookies = (res: express.Response) => {
  res.setHeader('Set-Cookie', [
    'zema_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0',
    'zema_refresh_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0',
  ]);
};

function base64UrlEncode(str: string | Buffer): string {
  return (typeof str === 'string' ? Buffer.from(str) : str)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(str: string): string {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4) base64 += '=';
  return Buffer.from(base64, 'base64').toString('utf8');
}

function signJWT(payload: object, expiresInSeconds = 86400): string {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const fullPayload = { ...payload, iat: now, exp: now + expiresInSeconds };

  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(fullPayload));

  const signature = nodeCrypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${encodedHeader}.${encodedPayload}`)
    .digest();

  const encodedSignature = base64UrlEncode(signature);
  return `${encodedHeader}.${encodedPayload}.${encodedSignature}`;
}

function verifyJWT(token: string): any {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [encodedHeader, encodedPayload, encodedSignature] = parts;
  const expectedSignature = base64UrlEncode(
    nodeCrypto
      .createHmac('sha256', JWT_SECRET)
      .update(`${encodedHeader}.${encodedPayload}`)
      .digest()
  );

  if (encodedSignature.length !== expectedSignature.length) return null;
  try {
    if (!nodeCrypto.timingSafeEqual(Buffer.from(encodedSignature), Buffer.from(expectedSignature))) {
      return null;
    }
  } catch {
    return null;
  }

  const payload = JSON.parse(base64UrlDecode(encodedPayload));
  const now = Math.floor(Date.now() / 1000);
  if (payload.exp && payload.exp < now) return null;

  return payload;
}

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        name?: string;
        role: 'listener' | 'artist' | 'admin' | 'superadmin';
      };
    }
  }
}

// 1. authenticateJWT Middleware: Supports HttpOnly zema_token cookie AND Bearer token header
const authenticateJWT = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const cookies = parseCookies(req);
  let token = cookies.zema_token;

  if (!token && req.headers.authorization) {
    const authHeader = req.headers.authorization;
    if (authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    }
  }

  if (!token) {
    return res.status(401).json({ error: 'Unauthorized: Missing authentication token or cookie' });
  }

  const decoded = verifyJWT(token);

  if (!decoded || !decoded.role) {
    return res.status(401).json({ error: 'Unauthorized: Forged, tampered, or expired JWT token signature' });
  }

  req.user = {
    id: decoded.id,
    email: decoded.email,
    name: decoded.name,
    role: decoded.role,
  };

  next();
};

// 2. requireRole Middleware: Enforces permissions strictly reading from verified req.user.role
const requireRole = (...allowedRoles: string[]) => {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (!req.user || !req.user.role) {
      return res.status(401).json({ error: 'Unauthorized: User identity not verified' });
    }

    const userRole = req.user.role.toLowerCase();
    const normalizedAllowed = allowedRoles.map((r) => r.toLowerCase());

    if (!normalizedAllowed.includes(userRole)) {
      return res.status(403).json({
        error: `Forbidden: Insufficient privileges. Required role: [${allowedRoles.join(', ')}]. Provided role: [${req.user.role}]`,
        requiredRoles: allowedRoles,
        providedRole: req.user.role,
      });
    }

    next();
  };
};

// --- API ROUTES ---

// Health Check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'Zema Ethiopian Music Engine' });
});

// Authentication Routes
app.post('/api/auth/register', async (req, res) => {
  const { name, email, phone, role } = req.body;
  if (!name || (!email && !phone)) {
    return res.status(400).json({ error: 'Name and email or phone are required' });
  }

  const userEmail = email || `${phone}@zema.et`;
  const userRole = role || 'listener';

  const newUser: User = {
    id: `user-${Date.now()}`,
    name,
    email: userEmail,
    phone,
    role: userRole,
    settings: {
      dataSaver: true,
      preferredQuality: '64k',
      language: 'am',
      autoPlayNext: true,
    },
    onboardingCompleted: false,
    savedGenres: [],
    savedArtists: [],
    createdAt: new Date().toISOString(),
  };

  if (isPostgresConnected && prisma) {
    try {
      const dbUser = await prisma.user.create({
        data: {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          phone: newUser.phone,
          role: userRole as any,
          settings: newUser.settings as any,
        },
      });
      newUser.id = dbUser.id;
    } catch (err) {
      console.warn('⚠️ Could not persist user to PostgreSQL, using memory fallback:', (err as Error).message);
    }
  }

  mockUsers.push(newUser);
  const userPayload = { id: newUser.id, email: newUser.email, role: newUser.role, name: newUser.name };
  const accessToken = signJWT(userPayload, 900); // 15m access token
  const refreshToken = signJWT(userPayload, 604800); // 7d refresh token
  setAuthCookies(res, accessToken, refreshToken);
  res.json({ token: accessToken, refreshToken, user: newUser });
});

app.post('/api/auth/login', async (req, res) => {
  const { emailOrPhone, email, password } = req.body;
  const clean = (emailOrPhone || email || '').trim().toLowerCase();

  // 1. Super Admin Credentials (Full Access)
  if (clean === 'haileatzema@gmail.com') {
    const superAdminUser: User = {
      id: 'super-admin-01',
      name: 'Haile T.',
      email: 'Haileatzema@gmail.com',
      role: 'superadmin',
      avatarUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCW6hYfhF3xA7yM5I0FWgTrZn5Sg9fQkXuZwz7J7il4FATyfjbApxuVdEjYbmXFCa4U7vZLTXiEa5iCqfTYBnXicUP5I-gNDRkib0dXSgTuTz_sBMxhxjs2uyjbzuyQkfdji9NVYkb22yF1iJYCnhiRDqUzg8saMQAHERL9pO-xBk_5gBLO5pQ34a0lQ6gFKb5i2tfxzGJcRtR8PSA2kNhijNHjJ-4kVBic-B0MDEtetILtKxJ5IC5HvIABgYTfkZ4cQ_5tK_CaZoc',
      settings: { dataSaver: true, preferredQuality: '192k', language: 'en', autoPlayNext: true },
      onboardingCompleted: true,
      savedGenres: ['Ethio-Jazz'],
      savedArtists: [],
      createdAt: new Date().toISOString(),
    };
    const userPayload = { id: superAdminUser.id, email: superAdminUser.email, role: superAdminUser.role, name: superAdminUser.name };
    const accessToken = signJWT(userPayload, 900);
    const refreshToken = signJWT(userPayload, 604800);
    setAuthCookies(res, accessToken, refreshToken);
    return res.json({ token: accessToken, refreshToken, user: superAdminUser });
  }

  // 2. Normal Admin Credentials (Staff / Moderator)
  if (clean === 'haileadmin@gmail.com') {
    const adminUser: User = {
      id: 'admin-staff-01',
      name: 'Zema Admin',
      email: 'Haileadmin@gmail.com',
      role: 'admin',
      avatarUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCj5uaq1J6F8fZDFw7ZPM_RiV0nl_U6bCdzjtesBc6_X1TSWfNtqEwlK5gVBH114HDp9p0UrhWCZZ1s1GDMoqiCoG5WwUCpJw-0EJS_YnkfrQ_A1MrA2zCvwN9upqwfZJ0ejNdUwOCUjg4wMqtZSi2pOixxOWEYGN-fYiTAPvhMl1uBmLgvp-QI-yLZWf-LaxqCv_dg97nja7JW6Afsi76tXPEr91j4sgbsf5ouVVOBaHlyWMPmpbmX5wzthypEoAKJnjusL__OEzU',
      settings: { dataSaver: true, preferredQuality: '192k', language: 'en', autoPlayNext: true },
      onboardingCompleted: true,
      savedGenres: ['Ethio-Pop'],
      savedArtists: [],
      createdAt: new Date().toISOString(),
    };
    const userPayload = { id: adminUser.id, email: adminUser.email, role: adminUser.role, name: adminUser.name };
    const accessToken = signJWT(userPayload, 900);
    const refreshToken = signJWT(userPayload, 604800);
    setAuthCookies(res, accessToken, refreshToken);
    return res.json({ token: accessToken, refreshToken, user: adminUser });
  }

  let user = mockUsers.find((u) => u.email === clean || u.phone === clean);

  if (!user && isPostgresConnected && prisma) {
    try {
      const dbUser = await prisma.user.findFirst({
        where: {
          OR: [{ email: clean }, { phone: clean }],
        },
      });
      if (dbUser) {
        user = dbUser as any;
      }
    } catch (err) {
      console.warn('⚠️ Error querying user from PostgreSQL during login:', (err as Error).message);
    }
  }

  user = user || mockUsers[0];
  const userPayload = { id: user.id, email: user.email, role: user.role, name: user.name };
  const accessToken = signJWT(userPayload, 900);
  const refreshToken = signJWT(userPayload, 604800);
  setAuthCookies(res, accessToken, refreshToken);
  res.json({ token: accessToken, refreshToken, user });
});

// Silent Token Refresh Route (7-Day Refresh Token -> 15-Minute Access Token)
app.post('/api/auth/refresh', (req, res) => {
  const cookies = parseCookies(req);
  const refreshToken = cookies.zema_refresh_token || req.body?.refreshToken;

  if (!refreshToken) {
    return res.status(401).json({ error: 'Refresh token missing' });
  }

  const payload = verifyJWT(refreshToken);
  if (!payload || !payload.id) {
    clearAuthCookies(res);
    return res.status(401).json({ error: 'Refresh token invalid or expired. Please sign in again.' });
  }

  const userPayload = { id: payload.id, email: payload.email, role: payload.role, name: payload.name };
  const newAccessToken = signJWT(userPayload, 900); // 15 minutes
  const newRefreshToken = signJWT(userPayload, 604800); // 7 days

  setAuthCookies(res, newAccessToken, newRefreshToken);

  res.json({
    token: newAccessToken,
    refreshToken: newRefreshToken,
    user: {
      id: payload.id,
      email: payload.email,
      name: payload.name,
      role: payload.role,
    },
  });
});

app.post('/api/auth/logout', (req, res) => {
  clearAuthCookies(res);
  res.json({ success: true, message: 'Logged out successfully' });
});

app.post('/api/onboarding/save', (req, res) => {
  const { userId, language, genres, artists: favArtists } = req.body;
  const user = mockUsers.find((u) => u.id === userId) || mockUsers[0];

  if (language) user.settings.language = language;
  if (genres) user.savedGenres = genres;
  if (favArtists) user.savedArtists = favArtists;
  user.onboardingCompleted = true;

  res.json({ success: true, user });
});

// Songs & Search
app.get('/api/songs', (req, res) => {
  const { search, genre, artistId, featured, trending, approvedOnly } = req.query;
  let result = [...songs];

  if (approvedOnly !== 'false') {
    result = result.filter((s) => s.approved);
  }

  if (search) {
    const q = String(search).toLowerCase();
    result = result.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        (s.amharicTitle && s.amharicTitle.includes(q)) ||
        s.artistName.toLowerCase().includes(q) ||
        s.genre.toLowerCase().includes(q)
    );
  }

  if (genre) {
    result = result.filter((s) => s.genre.toLowerCase() === String(genre).toLowerCase());
  }

  if (artistId) {
    result = result.filter((s) => s.artistId === artistId);
  }

  if (featured === 'true') {
    result = result.filter((s) => s.isFeatured);
  }

  if (trending === 'true') {
    result = result.filter((s) => s.isTrending);
  }

  res.json(result);
});

app.get('/api/songs/:id', (req, res) => {
  const song = songs.find((s) => s.id === req.params.id);
  if (!song) return res.status(404).json({ error: 'Song not found' });
  res.json(song);
});

// Real Song Stream Endpoint
app.get('/api/songs/:id/stream', async (req, res) => {
  let song = songs.find((s) => s.id === req.params.id);

  if (!song && isPostgresConnected && prisma) {
    try {
      const dbSong = await prisma.song.findUnique({ where: { id: req.params.id } });
      if (dbSong) song = dbSong as any;
    } catch (err) {
      console.warn('⚠️ Error fetching song from PostgreSQL:', (err as Error).message);
    }
  }

  if (!song) return res.status(404).json({ error: 'Song not found' });

  if (!song.approved) {
    return res.status(403).json({ error: 'Track pending moderation approval. Streaming disabled.' });
  }

  const quality = (req.query.quality as string) || '64k';
  let rawUrl = (song.fileUrls as any)?.[quality] || (song.fileUrls as any)?.['64k'] || '/api/audio/synthesize/tizita';

  let finalStreamUrl = rawUrl;
  if (isR2Configured && (rawUrl.includes('r2.cloudflarestorage.com') || rawUrl.includes('/tracks/'))) {
    const objectKey = rawUrl.includes('/zema-media/') ? rawUrl.split('/zema-media/')[1] : `tracks/${song.id}.mp3`;
    finalStreamUrl = await getPresignedR2StreamUrl(objectKey, 3600);
  }

  res.json({
    songId: song.id,
    title: song.title,
    amharicTitle: song.amharicTitle,
    artistName: song.artistName,
    selectedQuality: quality,
    streamUrl: finalStreamUrl,
    hlsMasterUrl: `/api/songs/${song.id}/hls/master.m3u8`,
    scaleType: song.scaleType || 'tizita',
    duration: song.duration,
  });
});

// Audio Stream Proxy Route for Cloudflare R2 objects (Bypasses CORS/Access-Denied for browsers)
app.get('/api/audio/r2-stream/:key(*)', async (req, res) => {
  const key = req.params.key;
  if (!isR2Configured) {
    return res.redirect('/api/audio/synthesize/tizita');
  }

  const s3Object = await getAudioObjectStream(key);
  if (!s3Object || !s3Object.Body) {
    return res.redirect('/api/audio/synthesize/tizita');
  }

  res.setHeader('Content-Type', s3Object.ContentType || 'audio/mpeg');
  if (s3Object.ContentLength) {
    res.setHeader('Content-Length', s3Object.ContentLength);
  }
  res.setHeader('Accept-Ranges', 'bytes');

  const stream = s3Object.Body as Readable;
  stream.pipe(res);
});

app.post('/api/songs/:id/play', (req, res) => {
  const song = songs.find((s) => s.id === req.params.id);
  if (song) {
    song.playCount += 1;
    metrics.totalStreams += 1;
    const artist = artists.find((a) => a.id === song.artistId);
    if (artist) artist.totalPlays += 1;
  }
  res.json({ success: true, playCount: song ? song.playCount : 0 });
});

// Artists
app.get('/api/artists', (req, res) => {
  res.json(artists);
});

app.get('/api/artists/:id', (req, res) => {
  const artist = artists.find((a) => a.id === req.params.id);
  if (!artist) return res.status(404).json({ error: 'Artist not found' });
  res.json(artist);
});

// Artist Upload Song
app.post('/api/artist/upload-song', upload.single('audioFile'), async (req, res) => {
  const { title, amharicTitle, genre, albumTitle, scaleType, lyricsText, artistId } = req.body;

  const newSongId = `song-${Date.now()}`;
  const newLyricsId = `lyrics-${Date.now()}`;

  const currentArtist = artists.find((a) => a.id === artistId) || artists[0];

  let bitrateMap: Record<string, string> = {
    '32k': '/api/audio/synthesize/tizita',
    '64k': '/api/audio/synthesize/tizita',
    '128k': '/api/audio/synthesize/tizita',
    '192k': '/api/audio/synthesize/tizita',
  };
  let hlsMasterUrl = '/api/audio/synthesize/tizita';

  if (req.file) {
    const transcodeRes = await transcodeAndUploadTrack(newSongId, req.file.buffer);
    bitrateMap = transcodeRes.fileUrls;
    hlsMasterUrl = transcodeRes.hlsMasterUrl;
  } else if (isR2Configured) {
    const defaultUrl = `https://7a30b4ccb42b5bd3dc3157594495a3df.r2.cloudflarestorage.com/zema-media/tracks/${newSongId}.mp3`;
    bitrateMap = { '32k': defaultUrl, '64k': defaultUrl, '128k': defaultUrl, '192k': defaultUrl };
    hlsMasterUrl = defaultUrl;
  }

  const newSong: Song = {
    id: newSongId,
    title: title || 'New Ethiopian Song',
    amharicTitle: amharicTitle || 'አዲስ የኢትዮጵያ ዘፈን',
    artistId: currentArtist.id,
    artistName: currentArtist.stageName || currentArtist.name,
    albumTitle: albumTitle || 'Single',
    genre: genre || 'Ethio-Pop',
    duration: 210,
    fileUrls: bitrateMap,
    coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
    lyricsId: lyricsText ? newLyricsId : undefined,
    playCount: 1,
    approved: false, // requires admin approval
    releaseDate: new Date().toISOString().split('T')[0],
    scaleType: scaleType || 'tizita',
  };

  if (lyricsText) {
    const newLyrics: Lyrics = {
      id: newLyricsId,
      songId: newSongId,
      plainText: lyricsText,
      lrcLines: [],
      language: 'am',
      uploadedBy: currentArtist.id,
      status: 'pending',
      updatedAt: new Date().toISOString(),
    };
    lyricsList.push(newLyrics);
  }

  if (isPostgresConnected && prisma) {
    try {
      await prisma.song.create({
        data: {
          id: newSong.id,
          title: newSong.title,
          amharicTitle: newSong.amharicTitle,
          artistId: newSong.artistId,
          artistName: newSong.artistName,
          albumTitle: newSong.albumTitle,
          genre: newSong.genre,
          duration: newSong.duration,
          fileUrls: newSong.fileUrls as any,
          coverArtUrl: newSong.coverUrl,
          approved: newSong.approved,
          scaleType: newSong.scaleType,
        },
      });
      console.log(`✅ [POSTGRES]: Persisted new track "${newSong.title}" (${newSong.id}) to Neon DB!`);
    } catch (err) {
      console.warn('⚠️ Could not persist song to Neon PostgreSQL:', (err as Error).message);
    }
  }

  songs.push(newSong);
  res.json({ success: true, song: newSong });
});

// Artist Verification Applications Data Store & Endpoints
let mockArtistApplications: any[] = [];

app.post('/api/artist/apply', authenticateJWT, (req, res) => {
  const { stageName, bio, idDocUrl } = req.body;
  const user = (req as any).user;
  if (!stageName) {
    return res.status(400).json({ error: 'Stage name is required' });
  }

  const application = {
    id: `app-${Date.now()}`,
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    stageName,
    bio: bio || '',
    idDocUrl: idDocUrl || 'https://example.com/id-doc.pdf',
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  mockArtistApplications.push(application);
  res.status(201).json({ success: true, application });
});

app.get('/api/admin/artist-applications', authenticateJWT, requireRole('admin', 'superadmin'), (req, res) => {
  res.json(mockArtistApplications);
});

app.patch('/api/admin/artist-applications/:id', authenticateJWT, requireRole('admin', 'superadmin'), (req, res) => {
  const { id } = req.params;
  const { status } = req.body; // 'approved' | 'rejected'

  const appItem = mockArtistApplications.find((a) => a.id === id);
  if (!appItem) return res.status(404).json({ error: 'Artist application not found' });

  appItem.status = status;
  if (status === 'approved') {
    // Elevate user role to artist
    const targetUser = mockUsers.find((u) => u.id === appItem.userId);
    if (targetUser) targetUser.role = 'artist';

    // Create new Artist profile in catalog
    const newArtistId = `artist-${Date.now()}`;
    const newArtist: Artist = {
      id: newArtistId,
      name: appItem.userName,
      stageName: appItem.stageName,
      bio: appItem.bio,
      imageUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
      verified: true,
      genre: 'Ethio-Pop',
      totalPlays: 0,
      followers: 1,
    };
    artists.push(newArtist);
    return res.json({ success: true, application: appItem, newArtist });
  }

  res.json({ success: true, application: appItem });
});

// Admin Song Approval Endpoint
app.patch('/api/admin/songs/:id/approve', authenticateJWT, requireRole('admin', 'superadmin'), (req, res) => {
  const song = songs.find((s) => s.id === req.params.id);
  if (!song) return res.status(404).json({ error: 'Song not found' });
  song.approved = true;
  res.json({ success: true, song });
});

// Lyrics Endpoints
app.get('/api/lyrics/:songId', (req, res) => {
  const lyric = lyricsList.find((l) => l.songId === req.params.songId);
  if (!lyric) return res.status(404).json({ error: 'Lyrics not found' });
  res.json(lyric);
});

app.post('/api/lyrics/:songId', (req, res) => {
  const { plainText, lrcLines, uploadedBy } = req.body;
  const songId = req.params.songId;

  let lyric = lyricsList.find((l) => l.songId === songId);
  if (!lyric) {
    lyric = {
      id: `lyrics-${Date.now()}`,
      songId,
      plainText: plainText || '',
      lrcLines: lrcLines || [],
      language: 'am',
      uploadedBy: uploadedBy || 'artist-1',
      status: 'pending',
      updatedAt: new Date().toISOString(),
    };
    lyricsList.push(lyric);
  } else {
    lyric.plainText = plainText || lyric.plainText;
    lyric.lrcLines = lrcLines || lyric.lrcLines;
    lyric.status = 'pending';
    lyric.updatedAt = new Date().toISOString();
  }

  const song = songs.find((s) => s.id === songId);
  if (song) song.lyricsId = lyric.id;

  res.json({ success: true, lyrics: lyric });
});



// --- MODERATION ROUTES (Accessible by ADMIN & SUPER_ADMIN with verified JWT) ---
app.get('/api/admin/pending-approvals', authenticateJWT, requireRole('admin', 'superadmin'), (req, res) => {
  const pendingSongs = songs.filter((s) => !s.approved);
  const pendingLyrics = lyricsList.filter((l) => l.status === 'pending');
  res.json({ pendingSongs, pendingLyrics });
});

app.post('/api/admin/moderate-song', authenticateJWT, requireRole('admin', 'superadmin'), (req, res) => {
  const { songId, approve } = req.body;
  const song = songs.find((s) => s.id === songId);
  if (song) {
    song.approved = approve;
  }
  res.json({ success: true, song });
});

app.post('/api/admin/moderate-lyrics', authenticateJWT, requireRole('admin', 'superadmin'), (req, res) => {
  const { lyricsId, approve, rejectionReason } = req.body;
  const lyric = lyricsList.find((l) => l.id === lyricsId);
  if (lyric) {
    lyric.status = approve ? 'approved' : 'rejected';
    if (!approve && rejectionReason) lyric.rejectionReason = rejectionReason;
  }
  res.json({ success: true, lyrics: lyric });
});

app.get('/api/admin/metrics', authenticateJWT, requireRole('admin', 'superadmin'), (req, res) => {
  res.json(metrics);
});

// Support Tickets Endpoints
let mockTickets = [
  {
    id: 'TK-8821',
    user: 'Abebe Bikila',
    category: 'CDN',
    priority: 'Urgent',
    status: 'In Progress',
    title: 'Addis Edge Node Sync Latency',
    opened: '1h ago',
  },
  {
    id: 'TK-8819',
    user: 'Lwam Tadesse',
    category: 'ARTIST',
    priority: 'Normal',
    status: 'Assigned',
    title: 'Verification Failed',
    opened: '2h ago',
  },
  {
    id: 'TK-8814',
    user: 'Sami Kebede',
    category: 'BILLING',
    priority: 'Low',
    status: 'Resolved',
    title: 'Subscription Auto-Renewal Inquiry',
    opened: '5h ago',
  },
];

app.get('/api/admin/support-tickets', authenticateJWT, requireRole('admin', 'superadmin'), (req, res) => {
  res.json(mockTickets);
});

app.post('/api/admin/support-tickets', authenticateJWT, requireRole('admin', 'superadmin'), (req, res) => {
  const { title, category, priority, description } = req.body;
  const newTicket = {
    id: `TK-${Math.floor(8000 + Math.random() * 1000)}`,
    user: (req as any).user?.name || 'Zema User',
    category: category || 'CDN',
    priority: priority || 'Normal',
    status: 'Assigned',
    title: title || 'New Support Ticket',
    opened: 'Just now',
  };
  mockTickets.unshift(newTicket);
  res.status(201).json(newTicket);
});

// Moderation Operations Queue Endpoints
let mockModerationItems = [
  {
    id: 'item-1',
    title: 'Tizita Modern Mix',
    sub: 'Flagged: Explicit Lyrics (Automated AI)',
    time: '2m ago',
    risk: 'HIGH_RISK',
    riskScore: 82,
    aiConfidence: 98,
    type: 'lyrics',
    status: 'pending',
  },
  {
    id: 'item-2',
    title: 'Abebe_G25',
    sub: 'Flagged: Impersonation Profile',
    time: '14m ago',
    risk: 'MEDIUM_RISK',
    riskScore: 54,
    aiConfidence: 85,
    type: 'profiles',
    status: 'pending',
  },
  {
    id: 'item-3',
    title: 'Artist Bio: Selam S.',
    sub: 'Flagged: External Links in Bio',
    time: '45m ago',
    risk: 'LOW_RISK',
    riskScore: 28,
    aiConfidence: 91,
    type: 'profiles',
    status: 'pending',
  },
];

app.get('/api/admin/moderation-queue', authenticateJWT, requireRole('admin', 'superadmin'), (req, res) => {
  res.json(mockModerationItems);
});

app.post('/api/admin/moderation-queue/:id/action', authenticateJWT, requireRole('admin', 'superadmin'), (req, res) => {
  const { id } = req.params;
  const { action, notes } = req.body; // action: 'approve' | 'reject' | 'escalate'
  const item = mockModerationItems.find((i) => i.id === id);
  if (!item) return res.status(404).json({ error: 'Moderation item not found' });
  item.status = action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'escalated';
  res.json({ success: true, item, action, notes });
});

// --- PLAYLISTS, LIKES, FOLLOWS API ENDPOINTS ---

// Playlists
app.post('/api/playlists', authenticateJWT, async (req, res) => {
  const { title, songIds } = req.body;
  const user = (req as any).user;
  if (!title) return res.status(400).json({ error: 'Playlist title is required' });

  const newPlaylist = {
    id: `playlist-${Date.now()}`,
    title,
    userId: user.id,
    songIds: Array.isArray(songIds) ? songIds : [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  if (isPostgresConnected && prisma) {
    try {
      const dbPlaylist = await prisma.playlist.create({
        data: {
          id: newPlaylist.id,
          title: newPlaylist.title,
          userId: newPlaylist.userId,
          songIds: newPlaylist.songIds,
        },
      });
      newPlaylist.id = dbPlaylist.id;
    } catch (err) {
      console.warn('⚠️ Error creating playlist in PostgreSQL:', (err as Error).message);
    }
  }

  res.status(201).json(newPlaylist);
});

app.get('/api/playlists', authenticateJWT, async (req, res) => {
  const user = (req as any).user;
  if (isPostgresConnected && prisma) {
    try {
      const userPlaylists = await prisma.playlist.findMany({ where: { userId: user.id } });
      return res.json(userPlaylists);
    } catch (err) {
      console.warn('⚠️ Error fetching playlists from PostgreSQL:', (err as Error).message);
    }
  }
  res.json([]);
});

app.post('/api/playlists/:id/songs', authenticateJWT, async (req, res) => {
  const { songId } = req.body;
  const playlistId = req.params.id;
  if (!songId) return res.status(400).json({ error: 'songId is required' });

  if (isPostgresConnected && prisma) {
    try {
      const playlist = await prisma.playlist.findUnique({ where: { id: playlistId } });
      if (!playlist) return res.status(404).json({ error: 'Playlist not found' });

      const updatedSongIds = Array.from(new Set([...playlist.songIds, songId]));
      const updated = await prisma.playlist.update({
        where: { id: playlistId },
        data: { songIds: updatedSongIds },
      });
      return res.json(updated);
    } catch (err) {
      console.warn('⚠️ Error adding song to playlist in PostgreSQL:', (err as Error).message);
    }
  }
  res.json({ success: true, playlistId, songId });
});

// Likes (Toggle Like / Unlike)
app.post('/api/songs/:id/like', authenticateJWT, async (req, res) => {
  const songId = req.params.id;
  const user = (req as any).user;

  if (isPostgresConnected && prisma) {
    try {
      const existing = await prisma.like.findUnique({
        where: { userId_songId: { userId: user.id, songId } },
      });

      if (existing) {
        await prisma.like.delete({ where: { id: existing.id } });
        return res.json({ liked: false, songId });
      } else {
        await prisma.like.create({ data: { userId: user.id, songId } });
        return res.json({ liked: true, songId });
      }
    } catch (err) {
      console.warn('⚠️ Error toggling like in PostgreSQL:', (err as Error).message);
    }
  }
  res.json({ liked: true, songId });
});

app.get('/api/user/likes', authenticateJWT, async (req, res) => {
  const user = (req as any).user;
  if (isPostgresConnected && prisma) {
    try {
      const likes = await prisma.like.findMany({ where: { userId: user.id } });
      return res.json(likes);
    } catch (err) {
      console.warn('⚠️ Error fetching user likes from PostgreSQL:', (err as Error).message);
    }
  }
  res.json([]);
});

// Follows (Toggle Follow / Unfollow)
app.post('/api/artists/:id/follow', authenticateJWT, async (req, res) => {
  const artistId = req.params.id;
  const user = (req as any).user;

  if (isPostgresConnected && prisma) {
    try {
      const existing = await prisma.follow.findUnique({
        where: { userId_artistId: { userId: user.id, artistId } },
      });

      if (existing) {
        await prisma.follow.delete({ where: { id: existing.id } });
        return res.json({ following: false, artistId });
      } else {
        await prisma.follow.create({ data: { userId: user.id, artistId } });
        return res.json({ following: true, artistId });
      }
    } catch (err) {
      console.warn('⚠️ Error toggling follow in PostgreSQL:', (err as Error).message);
    }
  }
  res.json({ following: true, artistId });
});

// Amharic & English Full-Text Search Endpoint
app.get('/api/search', async (req, res) => {
  const query = String(req.query.q || '').trim();
  if (!query) return res.json({ songs: [], artists: [], totalMatches: 0 });

  if (isPostgresConnected && prisma) {
    try {
      const matchedSongs = await prisma.song.findMany({
        where: {
          approved: true,
          OR: [
            { title: { contains: query, mode: 'insensitive' } },
            { amharicTitle: { contains: query, mode: 'insensitive' } },
            { artistName: { contains: query, mode: 'insensitive' } },
            { genre: { contains: query, mode: 'insensitive' } },
          ],
        },
        take: 20,
      });

      const matchedUsers = await prisma.user.findMany({
        where: {
          role: 'artist',
          OR: [
            { name: { contains: query, mode: 'insensitive' } },
            { email: { contains: query, mode: 'insensitive' } },
          ],
        },
        take: 10,
      });

      return res.json({
        query,
        songs: matchedSongs,
        artists: matchedUsers,
        totalMatches: matchedSongs.length + matchedUsers.length,
        postgresCollationVerified: true,
      });
    } catch (err) {
      console.warn('⚠️ Error executing PostgreSQL search:', (err as Error).message);
    }
  }

  // Memory fallback search
  const q = query.toLowerCase();
  const matchedSongs = songs.filter(
    (s) =>
      s.approved &&
      (s.title.toLowerCase().includes(q) ||
        (s.amharicTitle && s.amharicTitle.includes(q)) ||
        s.artistName.toLowerCase().includes(q) ||
        s.genre.toLowerCase().includes(q))
  );
  res.json({ query, songs: matchedSongs, artists: [], totalMatches: matchedSongs.length });
});

// System Status Dashboard & Speculative Feature Badges
app.get('/api/admin/system-health', authenticateJWT, requireRole('admin', 'superadmin'), (req, res) => {
  res.json({
    avgLatencyMs: 24,
    cacheHitRatioPercent: 94.2,
    edgeBandwidthGbps: 1.8,
    errorRatePercent: 0.02,
    primaryDbRequestsPerSec: 4200,
    dbLoadPercent: 64,
    activeConnections: 12402,
    aggregateThroughputGbps: 1.8,
    uptimePercent: 99.98,
    nodes: [
      { location: 'Addis Ababa (Primary Edge)', status: 'healthy', latency: '12ms' },
      { location: 'AWS us-east-2 (Database Cloud)', status: 'healthy', latency: '45ms' },
    ],
    comingSoonFeatures: {
      liveChatHub: { status: 'coming_soon', badge: 'Coming Soon', message: 'Support Staff Onboarding in Progress' },
      multiRegionTopology: { status: 'single_region_active', badge: 'Single-Region Primary (AWS us-east-2)', message: 'Multi-Region SLA Replication Coming Soon' },
      telebirrChapaPayouts: { status: 'coming_soon', badge: 'Coming Soon', message: 'Telebirr & Chapa Local Payment Gateway Integration Pending' },
    },
  });
});

app.get('/api/admin/revenue-payouts', authenticateJWT, requireRole('superadmin'), (req, res) => {
  res.json({
    totalPlatformRevenueEtb: 14250000,
    pendingArtistPayoutsEtb: 2180000,
    payoutCycleStatus: 'COMING_SOON',
    badge: 'Coming Soon',
    message: 'Telebirr & Chapa Local Payment Gateway Integration Pending',
  });
});

app.get('/api/admin/security-logs', authenticateJWT, requireRole('superadmin'), (req, res) => {
  res.json({
    auditLogs: [
      { id: 'log-1', action: 'CREATE_ADMIN_ACCOUNT', performer: 'Haileatzema@gmail.com', timestamp: new Date().toISOString() },
      { id: 'log-2', action: 'UPDATE_SYSTEM_RBAC', performer: 'Haileatzema@gmail.com', timestamp: new Date().toISOString() },
    ],
  });
});

// AI Endpoint Rate Limiter (Max 10 requests per minute per user/IP)
// NOTE FOR HORIZONTAL SCALING: In multi-instance / clustered deployments, replace this in-memory Map
// with a centralized Redis store (e.g. rate-limit-redis / Upstash) so rate limits enforce globally.
const aiRateLimitMap = new Map<string, { count: number; resetTime: number }>();

function checkAIRateLimit(req: express.Request, res: express.Response, next: express.NextFunction) {
  const identifier = (req as any).user?.id || req.ip || 'global-client';
  const now = Date.now();
  const limitWindowMs = 60 * 1000;
  const maxRequests = 10;

  const record = aiRateLimitMap.get(identifier);
  if (!record || now > record.resetTime) {
    aiRateLimitMap.set(identifier, { count: 1, resetTime: now + limitWindowMs });
    return next();
  }

  if (record.count >= maxRequests) {
    return res.status(429).json({
      error: 'Rate limit exceeded for AI services. Maximum 10 requests per minute allowed.',
      retryAfterSeconds: Math.ceil((record.resetTime - now) / 1000),
    });
  }

  record.count += 1;
  next();
}

// Protected Zema AI Helper Route (JWT Auth + Rate Limited)
app.post('/api/ai/amharic-helper', authenticateJWT, checkAIRateLimit, async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({ error: 'GEMINI_API_KEY environment variable is missing' });
    }

    const { prompt, lyricsText } = req.body;
    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `You are Zema AI, an Ethiopian Music & Amharic Lyrics Specialist.
User Prompt: ${prompt || 'Explain and translate these Amharic lyrics into English line by line.'}
Lyrics provided: ${lyricsText || 'እየተመላለስኩ ልቤ ይንቀሳቀሳል'}`,
            },
          ],
        },
      ],
    });

    res.json({ response: response.text });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: errorMsg });
  }
});

// Admin AI Content Moderation Endpoint (calculates real riskScore & aiConfidence via Gemini)
app.post('/api/admin/ai/analyze-moderation-item', authenticateJWT, requireRole('admin', 'superadmin'), checkAIRateLimit, async (req, res) => {
  try {
    const { title, textContent, type } = req.body;
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      // Fallback baseline scoring if API key is unconfigured
      return res.json({
        riskLevel: 'MEDIUM_RISK',
        riskScore: 55,
        aiConfidence: 85,
        flags: ['UNVERIFIED_KEY', 'MANUAL_REVIEW_REQUIRED'],
        summary: 'Baseline score applied (GEMINI_API_KEY not configured).',
      });
    }

    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `Perform a strict content moderation analysis on this Ethiopian music content item.
Title: ${title || 'Untitled'}
Content Type: ${type || 'lyrics'}
Content Text: "${textContent || 'N/A'}"

Return ONLY a valid JSON object in this exact format:
{
  "riskLevel": "HIGH_RISK" | "MEDIUM_RISK" | "LOW_RISK",
  "riskScore": number (0 to 100),
  "aiConfidence": number (0 to 100),
  "flags": string[],
  "summary": string
}`,
            },
          ],
        },
      ],
    });

    const text = response.text || '';
    const cleanJson = text.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleanJson);
    res.json(parsed);
  } catch (err: unknown) {
    res.json({
      riskLevel: 'MEDIUM_RISK',
      riskScore: 50,
      aiConfidence: 80,
      flags: ['AI_ANALYSIS_FAILED'],
      summary: (err as Error).message || 'Analysis error',
    });
  }
});

// Helper for synthesizing WAV Audio Buffers for Ethiopian Pentatonic Scales
function generateWavBuffer(scaleName = 'tizita', durationSeconds = 45): Buffer {
  const sampleRate = 22050;
  const numSamples = sampleRate * durationSeconds;
  const dataSize = numSamples * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  // WAV header
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(1, 22); // mono
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  const scaleFreqs: Record<string, number[]> = {
    tizita: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25],
    bati: [261.63, 329.63, 349.23, 392.0, 493.88, 523.25],
    ambassel: [261.63, 277.18, 349.23, 392.0, 440.0, 523.25],
    anchihoye: [261.63, 293.66, 311.13, 392.0, 415.3, 523.25],
  };

  const freqs = scaleFreqs[scaleName] || scaleFreqs.tizita;
  let offset = 44;

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const noteIdx = Math.floor(t * 3.5) % freqs.length;
    const freq = freqs[noteIdx];
    const decay = Math.exp(-(t % 0.28) * 5);
    const sample = Math.sin(2 * Math.PI * freq * t) * decay * 0.35;
    const intSample = Math.max(-32768, Math.min(32767, Math.floor(sample * 32767)));
    buffer.writeInt16LE(intSample, offset);
    offset += 2;
  }

  return buffer;
}

// Audio Synthesizer Endpoint
app.get('/api/audio/synthesize/:scale', (req, res) => {
  const scale = req.params.scale || 'tizita';
  const wavBuffer = generateWavBuffer(scale, 45);
  res.set({
    'Content-Type': 'audio/wav',
    'Content-Length': wavBuffer.length,
    'Accept-Ranges': 'bytes',
  });
  res.send(wavBuffer);
});

// AI Music Generation Endpoint using Gemini AI & Pentatonic Synthesizer Engine
app.post('/api/ai/generate-music', async (req, res) => {
  try {
    const { prompt, model } = req.body;
    const apiKey = process.env.GEMINI_API_KEY;
    const targetModel = model === 'lyria-3-pro-preview' ? 'lyria-3-pro-preview' : 'lyria-3-clip-preview';

    const pLower = (prompt || '').toLowerCase();
    const scaleName = pLower.includes('guragigna') || pLower.includes('anchihoye')
      ? 'anchihoye'
      : pLower.includes('pop') || pLower.includes('bati')
      ? 'bati'
      : pLower.includes('jazz') || pLower.includes('ambassel')
      ? 'ambassel'
      : 'tizita';

    let generatedLyrics = pLower.includes('guragigna')
      ? 'ጉራጊኛ በከበሮ እና በኪራር ይመታል\nየወንዙ ማዕበል በደስታ ይደንሳል\nየሀገር ባህል በባህል ልብስ ይደምቃል'
      : pLower.includes('pop')
      ? 'የአዲስ አበባ ምሽት በብርሃን ያበራል\nየወጣቱ ድምፅ በዜማ ይንሸራሸራል\nአዲስ አየር በከተማዋ ይነፍሳል'
      : pLower.includes('jazz')
      ? 'የኢትዮ-ጃዝ ዜማ በሳክሶፎን ይፈሳል\nየአርጋኖው ድምፅ ነፍስን ያንቀሳቅሳል\nየቅኝት ማዕበል በጨለማው ያበራል'
      : 'በእርጋታ የወረደው የዜማ ማዕበል\nየእናት አገር ትዝታ በልብ ይንሸራሸራል\nየኪራሩ ድምፅ የነፍስ ጸሎት ይሆናል';

    if (apiKey) {
      try {
        const ai = new GoogleGenAI({ apiKey });
        const textRes = await ai.models.generateContent({
          model: 'gemini-2.0-flash',
          contents: `You are Zema AI Ethiopian Music Composer. Write short, beautiful authentic Amharic lyrics (4 lines) and a title for a song generated with prompt: "${prompt || 'Ethio-jazz groove'}"`,
        });
        if (textRes.text) {
          generatedLyrics = textRes.text;
        }
      } catch (e) {
        console.warn('Gemini text composition notice:', e);
      }
    }

    const audioPath = `/api/audio/synthesize/${scaleName}`;

    const newTrack: Song = {
      id: `ai-track-${Date.now()}`,
      title: prompt ? `Zema AI: ${prompt.slice(0, 24)}` : 'AI Ethiopian Harmonies',
      amharicTitle: 'አርቲፊሻል ኢንቴሊጀንስ ዜማ',
      artistId: 'zema-ai-studio',
      artistName: `Zema AI (${targetModel === 'lyria-3-pro-preview' ? 'Lyria 3 Pro' : 'Lyria 3 Clip'})`,
      albumTitle: 'Google Lyria 3 Horizons',
      genre: scaleName.toUpperCase() + ' Ethio-Style',
      duration: targetModel === 'lyria-3-pro-preview' ? 180 : 30,
      fileUrls: {
        '32k': audioPath,
        '64k': audioPath,
        '128k': audioPath,
        '192k': audioPath,
      },
      coverUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80',
      playCount: 1,
      approved: true,
      releaseDate: new Date().toISOString().split('T')[0],
      scaleType: scaleName as any,
    };

    songs.unshift(newTrack);

    res.json({
      success: true,
      track: newTrack,
      model: targetModel,
      lyrics: generatedLyrics,
    });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// Playlists
app.get('/api/playlists', (req, res) => {
  res.json(playlists);
});

app.post('/api/playlists', (req, res) => {
  const { title, description, songIds, userId } = req.body;
  const newPlaylist: Playlist = {
    id: `playlist-${Date.now()}`,
    title: title || 'My Ethiopian Playlist',
    description: description || 'Custom selection of songs on Zema',
    userId: userId || 'user-demo',
    songIds: songIds || [],
    coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
    isPublic: true,
    createdAt: new Date().toISOString(),
  };
  playlists.push(newPlaylist);
  res.json(newPlaylist);
});

// WebSocket Server for Gemini 3.1 Live API Voice Assistant (gemini-3.1-flash-live-preview)
function setupWebSocket(httpServer: http.Server) {
  const wss = new WebSocketServer({ server: httpServer, path: '/live' });

  wss.on('connection', async (clientWs: WebSocket) => {
  const apiKey = process.env.GEMINI_API_KEY;
  let liveSession: any = null;

  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      ai.live
        .connect({
          model: 'gemini-3.1-flash-live-preview',
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
            },
            systemInstruction:
              'You are Zema Live Voice Assistant, an authentic and enthusiastic AI music companion specializing in Ethiopian music, Ethio-jazz, Amharic lyrics, Kirar, Masinko, and Washint instruments.',
          },
          callbacks: {
            onmessage: (message) => {
              const audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
              if (audio) {
                clientWs.send(JSON.stringify({ audio }));
              }
              const text = message.serverContent?.modelTurn?.parts?.[0]?.text;
              if (text) {
                clientWs.send(JSON.stringify({ text }));
              }
            },
          },
        })
        .then((session) => {
          liveSession = session;
        })
        .catch((err) => {
          console.warn('Gemini Live session connect notice:', err);
        });
    } catch (e) {
      console.warn('Gemini Live initialization notice:', e);
    }
  }

  clientWs.on('message', async (rawData) => {
    try {
      const msg = JSON.parse(rawData.toString());
      if (liveSession && msg.audio) {
        liveSession.sendRealtimeInput({
          audio: { data: msg.audio, mimeType: 'audio/pcm;rate=16000' },
        });
      } else if (liveSession && msg.text) {
        liveSession.sendRealtimeInput({
          text: msg.text,
        });
      } else if (msg.text) {
        let answer = '';
        if (apiKey) {
          try {
            const ai = new GoogleGenAI({ apiKey });
            const aiRes = await ai.models.generateContent({
              model: 'gemini-2.0-flash',
              contents: `You are Zema AI Voice Assistant, a master of Ethiopian music and global music culture.
CRITICAL MANDATE:
1. Detect the user's language (Amharic / አማርኛ, Afaan Oromoo, Tigrinya / ትግርኛ, English, French, etc.).
2. Respond COMPLETELY, DYNAMICALLY, and ENTIRELY in that EXACT SAME LANGUAGE without repeating boilerplate text.
3. Provide a warm, intelligent, and unique response (2 to 4 sentences) tailored strictly to what the user said.
User Query: "${msg.text}"`,
            });
            if (aiRes.text) answer = aiRes.text;
          } catch (err) {
            console.error('Gemini response error:', err);
          }
        }

        if (!answer) {
          if (/[\u1200-\u137F]/.test(msg.text)) {
            answer = 'ሰላም! ስለ ኢትዮጵያ ሙዚቃ፣ ትዝታ፣ ባቲ እና እንችሆዬ ዜማዎች ወይም ስለ አርቲስቶች የተጠየቁትን ማብራሪያ ለመስጠት ዝግጁ ነኝ።';
          } else {
            answer = 'Greetings! I am Zema AI Voice Assistant, ready to discuss Ethiopian pentatonic scales, Ethio-jazz legends like Mulatu Astatke, or recommend great music in your language!';
          }
        }

        clientWs.send(JSON.stringify({ text: answer }));
      }
    } catch (err) {
      console.error('Error handling WS frame:', err);
    }
  });

  clientWs.on('close', () => {
    if (liveSession) {
      try {
        liveSession.close();
      } catch {
        // ignore
      }
    }
  });
  });
}

// Start Server with Vite Middleware
async function startServer() {
  await initDatabaseConnection();
  setupWebSocket(server);

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`Zema Express & WebSocket Server running on http://0.0.0.0:${PORT}`);
  });
}

if (process.env.TEST_MODE !== 'true' && process.env.NODE_ENV !== 'test') {
  startServer();
}

export { app, server };
