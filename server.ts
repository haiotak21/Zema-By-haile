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

const app = express();
const PORT = 3000;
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

// --- API ROUTES ---

// Health Check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'Zema Ethiopian Music Engine' });
});

// Authentication Routes
app.post('/api/auth/register', (req, res) => {
  const { name, email, phone, role } = req.body;
  if (!name || (!email && !phone)) {
    return res.status(400).json({ error: 'Name and email or phone are required' });
  }

  const newUser: User = {
    id: `user-${Date.now()}`,
    name,
    email: email || `${phone}@zema.et`,
    phone,
    role: role || 'listener',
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

  mockUsers.push(newUser);
  const token = signJWT({ id: newUser.id, email: newUser.email, role: newUser.role, name: newUser.name });
  setAuthCookie(res, token);
  res.json({ token, user: newUser });
});

app.post('/api/auth/login', (req, res) => {
  const { emailOrPhone, password } = req.body;
  const clean = (emailOrPhone || '').trim().toLowerCase();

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
    const token = signJWT({ id: superAdminUser.id, email: superAdminUser.email, role: superAdminUser.role, name: superAdminUser.name });
    setAuthCookie(res, token);
    return res.json({ token, user: superAdminUser });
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
    const token = signJWT({ id: adminUser.id, email: adminUser.email, role: adminUser.role, name: adminUser.name });
    setAuthCookie(res, token);
    return res.json({ token, user: adminUser });
  }

  const user = mockUsers.find((u) => u.email === clean || u.phone === clean) || mockUsers[0];
  const token = signJWT({ id: user.id, email: user.email, role: user.role, name: user.name });
  setAuthCookie(res, token);
  res.json({ token, user });
});

app.post('/api/auth/logout', (req, res) => {
  clearAuthCookie(res);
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
app.post('/api/artist/upload-song', upload.single('audioFile'), (req, res) => {
  const { title, amharicTitle, genre, albumTitle, scaleType, lyricsText, artistId } = req.body;

  const newSongId = `song-${Date.now()}`;
  const newLyricsId = `lyrics-${Date.now()}`;

  const currentArtist = artists.find((a) => a.id === artistId) || artists[0];

  const newSong: Song = {
    id: newSongId,
    title: title || 'New Ethiopian Song',
    amharicTitle: amharicTitle || 'አዲስ የኢትዮጵያ ዘፈን',
    artistId: currentArtist.id,
    artistName: currentArtist.stageName || currentArtist.name,
    albumTitle: albumTitle || 'Single',
    genre: genre || 'Ethio-Pop',
    duration: 210,
    fileUrls: {
      '32k': '/api/audio/synthesize/tizita',
      '64k': '/api/audio/synthesize/tizita',
      '128k': '/api/audio/synthesize/tizita',
      '192k': '/api/audio/synthesize/tizita',
    },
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

  songs.push(newSong);
  res.json({ success: true, song: newSong });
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

// --- CRYPTOGRAPHIC JWT SIGNING & VERIFICATION ENGINE (HMAC SHA256) ---
// 1. Strict Startup Guard: Server refuses to start if JWT_SECRET is missing or empty
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.trim() === '') {
  console.error('❌ FATAL SECURITY FAILURE: JWT_SECRET environment variable is missing or empty!');
  console.error('The server refuses to start without an explicit, cryptographically secure JWT_SECRET.');
  process.exit(1);
}

const JWT_SECRET: string = process.env.JWT_SECRET;

// Cookie Parsing Helper Function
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

// Set HttpOnly Cookie Helper (XSS Protection)
// TODO (Production Launch Checklist): Reduce Access Token TTL to 15-30 minutes in production paired with Refresh Token flow.
const setAuthCookie = (res: express.Response, token: string) => {
  const isProduction = process.env.NODE_ENV === 'production';
  const maxAge = isProduction ? 900 : 86400; // 15 mins in prod, 24 hrs in dev
  const cookieHeader = `zema_token=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${isProduction ? '; Secure' : ''}`;
  res.setHeader('Set-Cookie', cookieHeader);
};

// Clear HttpOnly Cookie Helper
const clearAuthCookie = (res: express.Response) => {
  res.setHeader('Set-Cookie', 'zema_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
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
      return null; // Tampered token signature
    }
  } catch {
    return null;
  }

  const payload = JSON.parse(base64UrlDecode(encodedPayload));
  const now = Math.floor(Date.now() / 1000);
  if (payload.exp && payload.exp < now) return null; // Token expired

  return payload;
}

// Extend Express Request interface for req.user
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

// 1. authenticateJWT Middleware: Strictly verifies HttpOnly zema_token cookie & JWT signature
const authenticateJWT = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const cookies = parseCookies(req);
  const token = cookies.zema_token;

  if (!token) {
    return res.status(401).json({ error: 'Unauthorized: Missing secure httpOnly authentication cookie' });
  }

  const decoded = verifyJWT(token);

  if (!decoded || !decoded.role) {
    return res.status(401).json({ error: 'Unauthorized: Forged, tampered, or expired JWT token signature' });
  }

  // Strictly attach verified user payload from cryptographically signed token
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

// --- SUPER ADMIN ONLY ROUTES (Restricted to SUPER_ADMIN with verified JWT) ---
app.get('/api/admin/system-settings', authenticateJWT, requireRole('superadmin'), (req, res) => {
  res.json({
    maintenanceMode: false,
    maxUploadSizeMb: 25,
    cdnCachingStrategy: 'aggressive',
    rateLimitingPerMinute: 1000,
    rbacVersion: 'v2.4',
  });
});

app.get('/api/admin/manage-admins', authenticateJWT, requireRole('superadmin'), (req, res) => {
  const adminAccounts = mockUsers.filter((u) => u.role === 'admin' || u.role === 'superadmin');
  res.json({ admins: adminAccounts });
});

app.get('/api/admin/revenue-payouts', authenticateJWT, requireRole('superadmin'), (req, res) => {
  res.json({
    totalPlatformRevenueEtb: 14250000,
    pendingArtistPayoutsEtb: 2180000,
    payoutCycleStatus: 'HEALTHY',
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

// Gemini AI Helper Route for Amharic Lyrics Translation & Music Insights
app.post('/api/ai/amharic-helper', async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({ error: 'GEMINI_API_KEY is missing' });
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
const wss = new WebSocketServer({ server, path: '/live' });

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

// Start Server with Vite Middleware
async function startServer() {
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

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Zema Express & WebSocket Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
