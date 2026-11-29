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
import { hashPassword, verifyPassword, burnPasswordCheck, MIN_PASSWORD_LENGTH } from './server/passwords';
import {
  StoredUser,
  EmailTakenError,
  toPublicUser,
  hasProAccess,
  findUserById,
  findUserByEmail,
  findUserByLogin,
  createUser,
  updateUser,
  normalizeEmail,
  ensureBootstrapSuperadmin,
} from './server/users';
import { verifyFirebaseIdToken } from './server/firebaseAuth';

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

// Behind Cloud Run / a load balancer, trust exactly one proxy hop so req.ip is the real client
// (used by rate limiting). Without a proxy, X-Forwarded-For must not be trusted.
if (process.env.TRUST_PROXY ?? (process.env.NODE_ENV === 'production' ? '1' : '')) {
  app.set('trust proxy', Number(process.env.TRUST_PROXY ?? 1));
}

app.use(express.json({ limit: '2mb' }));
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

const parseCookieHeader = (rc: string | undefined): Record<string, string> => {
  const list: Record<string, string> = {};
  if (rc) {
    rc.split(';').forEach((cookie) => {
      const parts = cookie.split('=');
      const name = parts.shift()?.trim();
      const val = parts.join('=').trim();
      if (!name) return;
      try {
        list[name] = decodeURIComponent(val);
      } catch {
        // malformed cookie value — ignore it rather than crash the request
      }
    });
  }
  return list;
};

const parseCookies = (req: express.Request | http.IncomingMessage): Record<string, string> =>
  parseCookieHeader(req.headers.cookie);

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

  let payload: any;
  try {
    payload = JSON.parse(base64UrlDecode(encodedPayload));
  } catch {
    return null;
  }
  const now = Math.floor(Date.now() / 1000);
  // Every token we issue has an exp; a token without one is never valid.
  if (typeof payload.exp !== 'number' || payload.exp < now) return null;

  return payload;
}

const ACCESS_TOKEN_TTL = 900; // 15 minutes
const REFRESH_TOKEN_TTL = 7 * 86400; // 7 days

/** Access tokens carry identity + role; refresh tokens carry only the user id and are typed
 *  separately so one can never be used in place of the other. */
function issueSession(res: express.Response, user: StoredUser) {
  const accessToken = signJWT(
    { typ: 'access', id: user.id, email: user.email, role: user.role, name: user.name },
    ACCESS_TOKEN_TTL
  );
  const refreshToken = signJWT({ typ: 'refresh', id: user.id }, REFRESH_TOKEN_TTL);
  setAuthCookies(res, accessToken, refreshToken);
}

/** Decode a verified *access* token from a cookie header or Authorization header. */
function readAccessToken(req: express.Request | http.IncomingMessage): any | null {
  let token = parseCookies(req).zema_token;
  const authHeader = req.headers.authorization;
  if (!token && authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  }
  if (!token) return null;
  const decoded = verifyJWT(token);
  if (!decoded || decoded.typ !== 'access' || !decoded.id || !decoded.role) return null;
  return decoded;
}

// Simple fixed-window limiter. NOTE: in-memory; use Redis when running more than one instance.
function createRateLimiter(opts: { windowMs: number; max: number; key: (req: express.Request) => string; message: string }) {
  const hits = new Map<string, { count: number; resetTime: number }>();
  const limiter = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const now = Date.now();
    const k = opts.key(req);
    const rec = hits.get(k);
    if (!rec || now > rec.resetTime) {
      hits.set(k, { count: 1, resetTime: now + opts.windowMs });
      if (hits.size > 50_000) {
        for (const [key, v] of hits) if (now > v.resetTime) hits.delete(key);
      }
      return next();
    }
    if (rec.count >= opts.max) {
      res.setHeader('Retry-After', String(Math.ceil((rec.resetTime - now) / 1000)));
      return res.status(429).json({ error: opts.message });
    }
    rec.count += 1;
    next();
  };
  limiter.reset = (req: express.Request) => hits.delete(opts.key(req));
  return limiter;
}

const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  key: (req) => `${req.ip}|${String(req.body?.emailOrPhone || req.body?.email || '').trim().toLowerCase()}`,
  message: 'Too many sign-in attempts. Please wait 15 minutes and try again.',
});

const registerLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 10,
  key: (req) => req.ip || 'unknown',
  message: 'Too many accounts created from this network. Please try again later.',
});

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
  const decoded = readAccessToken(req);
  if (!decoded) {
    return res.status(401).json({ error: 'Unauthorized: missing, invalid or expired session' });
  }

  req.user = {
    id: decoded.id,
    email: decoded.email,
    name: decoded.name,
    role: decoded.role,
  };

  next();
};

/** Like authenticateJWT but never rejects: sets req.user only when a valid session exists. */
const optionalAuth = (req: express.Request, _res: express.Response, next: express.NextFunction) => {
  const decoded = readAccessToken(req);
  if (decoded) req.user = { id: decoded.id, email: decoded.email, name: decoded.name, role: decoded.role };
  next();
};

const isStaff = (req: express.Request) => req.user?.role === 'admin' || req.user?.role === 'superadmin';

/** Pro features cost real money per request (Gemini/Lyria), so access is checked on the server
 *  against the stored user, not the JWT or anything the browser says. */
const requirePro = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
  try {
    const user = req.user ? await findUserById(req.user.id) : null;
    if (!user || user.status !== 'active') return res.status(401).json({ error: 'Unauthorized' });
    if (!hasProAccess(user)) {
      return res.status(403).json({ error: 'This feature requires Zema Pro.', code: 'PRO_REQUIRED' });
    }
    next();
  } catch (err) {
    next(err);
  }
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
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9]{9,15}$/;

app.post('/api/auth/register', registerLimiter, async (req, res) => {
  const name = String(req.body?.name || '').trim();
  const rawEmail = String(req.body?.email || '').trim();
  const phone = String(req.body?.phone || '').replace(/[\s-]/g, '');
  const password = String(req.body?.password || '');
  // NOTE: any `role` in the body is ignored on purpose. Everyone signs up as a listener;
  // artist status comes from an approved application, admin status from a superadmin.

  if (!name || name.length > 100) return res.status(400).json({ error: 'Please enter your name' });
  if (!rawEmail && !phone) return res.status(400).json({ error: 'Email or phone number is required' });
  if (rawEmail && !EMAIL_RE.test(rawEmail)) return res.status(400).json({ error: 'Please enter a valid email address' });
  if (phone && !PHONE_RE.test(phone)) return res.status(400).json({ error: 'Please enter a valid phone number' });
  if (password.length < MIN_PASSWORD_LENGTH) {
    return res.status(400).json({ error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` });
  }

  try {
    if (!rawEmail && (await findUserByLogin(phone))) {
      return res.status(409).json({ error: 'An account with this phone number already exists' });
    }
    const user = await createUser({
      name,
      email: rawEmail ? normalizeEmail(rawEmail) : `${phone.replace('+', '')}@phone.zema.et`,
      phone: phone || undefined,
      passwordHash: await hashPassword(password),
      role: 'listener',
    });
    issueSession(res, user);
    res.status(201).json({ user: toPublicUser(user) });
  } catch (err) {
    if (err instanceof EmailTakenError) return res.status(409).json({ error: err.message });
    console.error('❌ [AUTH]: Registration failed:', (err as Error).message);
    res.status(500).json({ error: 'Could not create account. Please try again.' });
  }
});

app.post('/api/auth/login', loginLimiter, async (req, res) => {
  const identifier = String(req.body?.emailOrPhone || req.body?.email || '').trim();
  const password = String(req.body?.password || '');
  const INVALID = 'Incorrect email/phone or password';

  if (!identifier || !password) return res.status(400).json({ error: 'Email/phone and password are required' });

  try {
    const user = await findUserByLogin(identifier.includes('@') ? identifier : identifier.replace(/[\s-]/g, ''));
    if (!user) {
      await burnPasswordCheck(password);
      return res.status(401).json({ error: INVALID });
    }
    if (!user.passwordHash) {
      await burnPasswordCheck(password);
      return res.status(401).json({ error: 'This account has no password set. Please continue with Google, or contact support.' });
    }
    if (!(await verifyPassword(password, user.passwordHash))) {
      return res.status(401).json({ error: INVALID });
    }
    if (user.status !== 'active') {
      return res.status(403).json({ error: 'This account has been suspended. Please contact support.' });
    }

    loginLimiter.reset(req);
    issueSession(res, user);
    res.json({ user: toPublicUser(user) });
  } catch (err) {
    console.error('❌ [AUTH]: Login failed:', (err as Error).message);
    res.status(500).json({ error: 'Could not sign in right now. Please try again.' });
  }
});

// Google sign-in: the client signs in with Firebase, then trades the Firebase ID token for a Zema session.
app.post('/api/auth/google', loginLimiter, async (req, res) => {
  const decoded = await verifyFirebaseIdToken(String(req.body?.idToken || ''));
  if (!decoded || !decoded.email) return res.status(401).json({ error: 'Google sign-in could not be verified' });
  if (!decoded.email_verified) return res.status(401).json({ error: 'Your Google email address is not verified' });

  try {
    let user = await findUserByEmail(decoded.email);
    if (!user) {
      user = await createUser({
        name: decoded.name || decoded.email.split('@')[0],
        email: decoded.email,
        avatarUrl: decoded.picture,
        passwordHash: null,
        role: 'listener',
      });
    }
    if (user.status !== 'active') {
      return res.status(403).json({ error: 'This account has been suspended. Please contact support.' });
    }
    issueSession(res, user);
    res.json({ user: toPublicUser(user) });
  } catch (err) {
    console.error('❌ [AUTH]: Google sign-in failed:', (err as Error).message);
    res.status(500).json({ error: 'Could not sign in with Google right now.' });
  }
});

// Silent Token Refresh (7-day refresh cookie -> new 15-minute access cookie).
// Re-reads the user so role changes and suspensions take effect within one refresh cycle.
app.post('/api/auth/refresh', async (req, res) => {
  const refreshToken = parseCookies(req).zema_refresh_token;
  const payload = refreshToken ? verifyJWT(refreshToken) : null;

  if (!payload || payload.typ !== 'refresh' || !payload.id) {
    clearAuthCookies(res);
    return res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
  }

  try {
    const user = await findUserById(payload.id);
    if (!user || user.status !== 'active') {
      clearAuthCookies(res);
      return res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
    }
    issueSession(res, user);
    res.json({ user: toPublicUser(user) });
  } catch (err) {
    console.error('❌ [AUTH]: Refresh failed:', (err as Error).message);
    res.status(503).json({ error: 'Could not refresh session right now.' });
  }
});

app.get('/api/auth/me', authenticateJWT, async (req, res) => {
  const user = await findUserById(req.user!.id);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });
  res.json({ user: toPublicUser(user) });
});

app.post('/api/auth/logout', (req, res) => {
  clearAuthCookies(res);
  res.json({ success: true, message: 'Logged out successfully' });
});

const LANGUAGES = ['en', 'am', 'om', 'ti'];

app.post('/api/onboarding/save', authenticateJWT, async (req, res) => {
  const { language, genres, artists: favArtists } = req.body || {};
  const isStringList = (v: unknown) => Array.isArray(v) && v.length <= 50 && v.every((x) => typeof x === 'string' && x.length <= 100);

  try {
    const user = await findUserById(req.user!.id);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const updated = await updateUser(user.id, {
      settings: LANGUAGES.includes(language) ? { ...user.settings, language } : user.settings,
      savedGenres: isStringList(genres) ? genres : user.savedGenres,
      savedArtists: isStringList(favArtists) ? favArtists : user.savedArtists,
      onboardingCompleted: true,
    });
    res.json({ success: true, user: updated ? toPublicUser(updated) : null });
  } catch (err) {
    console.error('❌ Onboarding save failed:', (err as Error).message);
    res.status(500).json({ error: 'Could not save your preferences' });
  }
});

// Superadmin-only: change a user's role (e.g. create staff admins). Replaces hard-coded admin emails.
app.patch('/api/admin/users/role', authenticateJWT, requireRole('superadmin'), async (req, res) => {
  const email = String(req.body?.email || '');
  const role = String(req.body?.role || '');
  if (!['listener', 'artist', 'admin'].includes(role)) {
    return res.status(400).json({ error: 'Role must be one of: listener, artist, admin' });
  }
  const target = email ? await findUserByEmail(email) : null;
  if (!target) return res.status(404).json({ error: 'User not found' });
  if (target.id === req.user!.id) return res.status(400).json({ error: 'You cannot change your own role' });
  if (target.role === 'superadmin') return res.status(403).json({ error: 'Superadmin roles cannot be changed here' });

  const updated = await updateUser(target.id, { role: role as any });
  console.log(`🔐 [AUDIT]: ${req.user!.email} set role of ${target.email} to ${role}`);
  res.json({ success: true, user: updated ? toPublicUser(updated) : null });
});

// Songs & Search
app.get('/api/songs', optionalAuth, (req, res) => {
  const { search, genre, artistId, featured, trending, approvedOnly } = req.query;
  let result = [...songs];

  // Unapproved (pending moderation) songs are visible only to staff, or to an artist for their own songs.
  if (approvedOnly === 'false' && isStaff(req)) {
    // staff see everything
  } else if (approvedOnly === 'false' && req.user?.role === 'artist') {
    result = result.filter((s) => s.approved || canManageSong(req, s));
  } else {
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
app.get('/api/songs/:id/stream', optionalAuth, async (req, res) => {
  const song = await findSong(req.params.id);

  if (!song) return res.status(404).json({ error: 'Song not found' });

  // Staff and the song's own artist may preview a track that is still pending moderation.
  if (!song.approved && !canManageSong(req, song)) {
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
app.get('/api/audio/r2-stream/:key(*)', optionalAuth, async (req, res) => {
  const key = req.params.key;
  if (!isR2Configured) {
    return res.redirect('/api/audio/synthesize/tizita');
  }

  // Only serve track audio (never arbitrary bucket objects), and only for approved songs
  // unless the caller is staff or the song's own artist.
  const match = /^tracks\/([A-Za-z0-9_-]+)\//.exec(key);
  if (!match || key.includes('..')) return res.status(404).json({ error: 'Not found' });
  const song = await findSong(match[1]);
  if (!song) return res.status(404).json({ error: 'Not found' });
  if (!song.approved && !canManageSong(req, song)) {
    return res.status(403).json({ error: 'Track pending moderation approval.' });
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

// Count at most one play per listener (user or IP) per song every 30s, so counts that will
// later drive artist payouts can't be inflated with a simple loop.
// NOTE: in-memory; move to Redis when running more than one instance.
const recentPlays = new Map<string, number>();
const PLAY_DEDUPE_MS = 30_000;

app.post('/api/songs/:id/play', optionalAuth, (req, res) => {
  const song = songs.find((s) => s.id === req.params.id && s.approved);
  const now = Date.now();
  const playKey = `${req.user?.id || req.ip}|${req.params.id}`;
  const last = recentPlays.get(playKey);
  if (song && last && now - last < PLAY_DEDUPE_MS) {
    return res.json({ success: true, counted: false, playCount: song.playCount });
  }
  if (song) {
    recentPlays.set(playKey, now);
    if (recentPlays.size > 100_000) {
      for (const [k, t] of recentPlays) if (now - t > PLAY_DEDUPE_MS) recentPlays.delete(k);
    }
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

// Look up a song in memory first, then Postgres (songs uploaded before a restart only exist in the DB).
async function findSong(id: string): Promise<Song | null> {
  const mem = songs.find((s) => s.id === id);
  if (mem) return mem;
  if (isPostgresConnected && prisma) {
    try {
      const dbSong = await prisma.song.findUnique({ where: { id } });
      if (dbSong) return { ...(dbSong as any), coverUrl: dbSong.coverArtUrl } as Song;
    } catch (err) {
      console.warn('⚠️ Error fetching song from PostgreSQL:', (err as Error).message);
    }
  }
  return null;
}

/**
 * The artist profile that belongs to the signed-in user.
 * Artist profiles are still in memory (no Artist table yet), so after a restart an approved artist
 * has role=artist but no profile; we recreate a minimal one so they can keep uploading.
 * TODO(step 2): persist artists in Postgres and remove this.
 */
function getOrRecreateArtistForUser(user: NonNullable<express.Request['user']>): Artist {
  let artist = artists.find((a) => a.userId === user.id);
  if (!artist) {
    artist = {
      id: `artist-${user.id}`,
      userId: user.id,
      name: user.name || 'Zema Artist',
      stageName: user.name || 'Zema Artist',
      bio: '',
      imageUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
      verified: true,
      genre: 'Ethio-Pop',
      totalPlays: 0,
      followers: 0,
    };
    artists.push(artist);
  }
  return artist;
}

/** Can the signed-in user edit this song (its artist, or staff)? */
function canManageSong(req: express.Request, song: Song): boolean {
  if (isStaff(req)) return true;
  if (req.user?.role !== 'artist') return false;
  return artists.some((a) => a.userId === req.user!.id && a.id === song.artistId);
}

// Multer errors (file too large, wrong field) would otherwise become an HTML 500.
const audioUpload = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  upload.single('audioFile')(req, res, (err: any) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'Audio file is too large (max 25 MB)' });
    return res.status(400).json({ error: `Upload failed: ${err.message}` });
  });
};

// Artist Upload Song — auth + role are checked BEFORE the file is read into memory.
app.post(
  '/api/artist/upload-song',
  authenticateJWT,
  requireRole('artist', 'admin', 'superadmin'),
  audioUpload,
  async (req, res) => {
    const { title, amharicTitle, genre, albumTitle, scaleType, lyricsText, artistId } = req.body;

    if (!req.file) return res.status(400).json({ error: 'Please attach an audio file' });
    if (!req.file.mimetype.startsWith('audio/')) {
      return res.status(400).json({ error: 'Only audio files can be uploaded' });
    }

    // Artists always upload as themselves; staff may upload on behalf of a specific artist.
    let currentArtist: Artist | undefined;
    if (req.user!.role === 'artist') {
      currentArtist = getOrRecreateArtistForUser(req.user!);
    } else {
      currentArtist = artists.find((a) => a.id === artistId);
      if (!currentArtist) return res.status(400).json({ error: 'Staff uploads must specify a valid artistId' });
    }

    const newSongId = `song-${Date.now()}`;
    const newLyricsId = `lyrics-${Date.now()}`;

    let transcodeRes;
    try {
      transcodeRes = await transcodeAndUploadTrack(newSongId, req.file.buffer);
    } catch (err) {
      console.error('❌ Transcode/upload failed:', (err as Error).message);
      return res.status(500).json({ error: 'Could not process the audio file. Please try another file.' });
    }

    const newSong: Song = {
      id: newSongId,
      title: String(title || '').slice(0, 200) || 'New Ethiopian Song',
      amharicTitle: String(amharicTitle || '').slice(0, 200) || 'አዲስ የኢትዮጵያ ዘፈን',
      artistId: currentArtist.id,
      artistName: currentArtist.stageName || currentArtist.name,
      albumTitle: String(albumTitle || '').slice(0, 200) || 'Single',
      genre: String(genre || '').slice(0, 60) || 'Ethio-Pop',
      duration: 210, // TODO: read real duration from the file during transcoding
      fileUrls: transcodeRes.fileUrls,
      coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
      lyricsId: lyricsText ? newLyricsId : undefined,
      playCount: 0,
      approved: false, // requires admin approval
      releaseDate: new Date().toISOString().split('T')[0],
      scaleType: scaleType || 'tizita',
    };

    if (lyricsText) {
      lyricsList.push({
        id: newLyricsId,
        songId: newSongId,
        plainText: String(lyricsText).slice(0, 20000),
        lrcLines: [],
        language: 'am',
        uploadedBy: req.user!.id,
        status: 'pending',
        updatedAt: new Date().toISOString(),
      });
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
            hlsMasterUrl: transcodeRes.hlsMasterUrl,
            fileUrls: newSong.fileUrls as any,
            coverArtUrl: newSong.coverUrl,
            approved: newSong.approved,
            scaleType: newSong.scaleType,
          },
        });
      } catch (err) {
        console.warn('⚠️ Could not persist song to Neon PostgreSQL:', (err as Error).message);
      }
    }

    songs.push(newSong);
    res.status(201).json({ success: true, song: newSong });
  }
);

// Artist Verification Applications
// TODO(step 2): persist to the ArtistApplication table — these are lost on restart.
let mockArtistApplications: any[] = [];

app.post('/api/artist/apply', authenticateJWT, (req, res) => {
  const { stageName, bio } = req.body || {};
  const user = req.user!;
  if (!stageName || typeof stageName !== 'string' || !stageName.trim()) {
    return res.status(400).json({ error: 'Stage name is required' });
  }
  if (user.role !== 'listener') {
    return res.status(400).json({ error: 'Only listener accounts can apply to become an artist' });
  }
  if (mockArtistApplications.some((a) => a.userId === user.id && a.status === 'pending')) {
    return res.status(409).json({ error: 'You already have an application under review' });
  }

  const application = {
    id: `app-${Date.now()}`,
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    stageName: stageName.trim().slice(0, 100),
    bio: typeof bio === 'string' ? bio.slice(0, 2000) : '',
    idDocUrl: null, // TODO: real ID document upload to private storage
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  mockArtistApplications.push(application);
  res.status(201).json({ success: true, application });
});

app.get('/api/artist/application', authenticateJWT, (req, res) => {
  const mine = mockArtistApplications.filter((a) => a.userId === req.user!.id);
  res.json({ application: mine[mine.length - 1] || null });
});

app.get('/api/admin/artist-applications', authenticateJWT, requireRole('admin', 'superadmin'), (req, res) => {
  res.json(mockArtistApplications);
});

app.patch('/api/admin/artist-applications/:id', authenticateJWT, requireRole('admin', 'superadmin'), async (req, res) => {
  const { id } = req.params;
  const { status } = req.body || {};
  if (status !== 'approved' && status !== 'rejected') {
    return res.status(400).json({ error: "status must be 'approved' or 'rejected'" });
  }

  const appItem = mockArtistApplications.find((a) => a.id === id);
  if (!appItem) return res.status(404).json({ error: 'Artist application not found' });
  if (appItem.status !== 'pending') return res.status(409).json({ error: `Application was already ${appItem.status}` });

  if (status === 'approved') {
    const targetUser = await findUserById(appItem.userId);
    if (!targetUser) return res.status(404).json({ error: 'The applicant account no longer exists' });

    // Never downgrade staff; only listeners become artists.
    if (targetUser.role === 'listener') await updateUser(targetUser.id, { role: 'artist' });

    const newArtist: Artist = {
      id: `artist-${targetUser.id}`,
      userId: targetUser.id,
      name: appItem.userName,
      stageName: appItem.stageName,
      bio: appItem.bio,
      imageUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
      verified: true,
      genre: 'Ethio-Pop',
      totalPlays: 0,
      followers: 0,
    };
    artists = artists.filter((a) => a.userId !== targetUser.id);
    artists.push(newArtist);

    appItem.status = 'approved';
    appItem.reviewedBy = req.user!.id;
    appItem.reviewedAt = new Date().toISOString();
    return res.json({ success: true, application: appItem, newArtist });
  }

  appItem.status = 'rejected';
  appItem.reviewedBy = req.user!.id;
  appItem.reviewedAt = new Date().toISOString();
  res.json({ success: true, application: appItem });
});

async function setSongApproved(songId: string, approved: boolean): Promise<Song | null> {
  const song = await findSong(songId);
  if (!song) return null;
  song.approved = approved;
  if (!songs.includes(song)) songs.push(song);
  if (isPostgresConnected && prisma) {
    try {
      await prisma.song.update({ where: { id: songId }, data: { approved } });
    } catch (err: any) {
      if (err?.code !== 'P2025') console.warn('⚠️ Could not persist approval:', err.message);
    }
  }
  return song;
}

// Admin Song Approval Endpoint
app.patch('/api/admin/songs/:id/approve', authenticateJWT, requireRole('admin', 'superadmin'), async (req, res) => {
  const song = await setSongApproved(req.params.id, true);
  if (!song) return res.status(404).json({ error: 'Song not found' });
  res.json({ success: true, song });
});

// Lyrics Endpoints
app.get('/api/lyrics/:songId', (req, res) => {
  const lyric = lyricsList.find((l) => l.songId === req.params.songId);
  if (!lyric) return res.status(404).json({ error: 'Lyrics not found' });
  res.json(lyric);
});

app.post('/api/lyrics/:songId', authenticateJWT, requireRole('artist', 'admin', 'superadmin'), async (req, res) => {
  const { plainText, lrcLines } = req.body || {};
  const songId = req.params.songId;

  const song = await findSong(songId);
  if (!song) return res.status(404).json({ error: 'Song not found' });
  if (!canManageSong(req, song)) return res.status(403).json({ error: 'You can only edit lyrics for your own songs' });

  if (plainText !== undefined && (typeof plainText !== 'string' || plainText.length > 20000)) {
    return res.status(400).json({ error: 'plainText must be text up to 20,000 characters' });
  }
  const validLines =
    lrcLines === undefined ||
    (Array.isArray(lrcLines) &&
      lrcLines.length <= 1000 &&
      lrcLines.every((l: any) => l && typeof l.time === 'number' && typeof l.text === 'string'));
  if (!validLines) return res.status(400).json({ error: 'lrcLines must be a list of { time, text }' });

  let lyric = lyricsList.find((l) => l.songId === songId);
  if (!lyric) {
    lyric = {
      id: `lyrics-${Date.now()}`,
      songId,
      plainText: plainText || '',
      lrcLines: lrcLines || [],
      language: 'am',
      uploadedBy: req.user!.id,
      status: 'pending',
      updatedAt: new Date().toISOString(),
    };
    lyricsList.push(lyric);
  } else {
    lyric.plainText = plainText ?? lyric.plainText;
    lyric.lrcLines = lrcLines ?? lyric.lrcLines;
    lyric.uploadedBy = req.user!.id;
    lyric.status = 'pending';
    lyric.updatedAt = new Date().toISOString();
  }

  song.lyricsId = lyric.id;
  res.json({ success: true, lyrics: lyric });
});



// --- MODERATION ROUTES (Accessible by ADMIN & SUPER_ADMIN with verified JWT) ---
app.get('/api/admin/pending-approvals', authenticateJWT, requireRole('admin', 'superadmin'), (req, res) => {
  const pendingSongs = songs.filter((s) => !s.approved);
  const pendingLyrics = lyricsList.filter((l) => l.status === 'pending');
  res.json({ pendingSongs, pendingLyrics });
});

app.post('/api/admin/moderate-song', authenticateJWT, requireRole('admin', 'superadmin'), async (req, res) => {
  const { songId, approve } = req.body || {};
  const song = await setSongApproved(String(songId || ''), approve === true);
  if (!song) return res.status(404).json({ error: 'Song not found' });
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
      if (playlist.userId !== req.user!.id) return res.status(403).json({ error: 'You can only edit your own playlists' });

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

      // Public endpoint: never return email, phone, password hash or settings, and don't search by email.
      const matchedUsers = await prisma.user.findMany({
        where: {
          role: 'artist',
          name: { contains: query, mode: 'insensitive' },
        },
        select: { id: true, name: true, avatarUrl: true },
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
      { id: 'log-1', action: 'CREATE_ADMIN_ACCOUNT', performer: 'superadmin (sample data)', timestamp: new Date().toISOString() },
      { id: 'log-2', action: 'UPDATE_SYSTEM_RBAC', performer: 'superadmin (sample data)', timestamp: new Date().toISOString() },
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
  const { prompt, lyricsText } = req.body;
  const pText = prompt || lyricsText || '';
  const isAmharic = /[\u1200-\u137F]/.test(pText);

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: 'gemini-2.0-flash',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `You are Zema AI, an Ethiopian Music & Amharic Lyrics Specialist. Provide a warm, helpful, and informative answer in ${isAmharic ? 'Amharic (አማርኛ)' : 'English'}.
User Query: ${pText || 'Explain Tizita scale'}`,
              },
            ],
          },
        ],
      });
      if (response.text) {
        return res.json({ response: response.text });
      }
    }
  } catch (err: unknown) {
    console.warn('⚠️ Gemini API quota/network notice:', (err as Error).message);
  }

  // Graceful Fallback Knowledge Engine
  let fallbackAnswer = '';
  if (isAmharic) {
    fallbackAnswer = 'ሰላም! የትዝታ ቅኝት በኢትዮጵያ ሙዚቃ ውስጥ ትልቅ ቦታ ያለውና የናፍቆትና የፍቅር ስሜትን የሚገልፅ ዋና የፔንታቶኒክ ቅኝት ነው። ስለ ሌሎች ቅኝቶች (ባቲ፣ አምባሰል፣ አንቺሆዬ) እና አርቲስቶች ተጨማሪ ጥያቄ ቢኖርዎት ልረዳዎት ዝግጁ ነኝ።';
  } else {
    fallbackAnswer = 'Greetings! Tizita (ትዝታ) is the classic Ethiopian pentatonic scale that evokes nostalgia, love, and deep emotion. Zema AI is ready to discuss Ethiopian scales (Bati, Ambassel, Anchihoye) and Ethio-jazz legends like Mulatu Astatke!';
  }

  res.json({ response: fallbackAnswer });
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

function createFallbackTrack(prompt: string, targetModel: string) {
  const pLower = (prompt || '').toLowerCase();
  const scaleName = pLower.includes('guragigna') || pLower.includes('anchihoye')
    ? 'anchihoye'
    : pLower.includes('pop') || pLower.includes('bati')
    ? 'bati'
    : pLower.includes('jazz') || pLower.includes('ambassel')
    ? 'ambassel'
    : 'tizita';

  const audioPath = `/api/audio/synthesize/${scaleName}`;
  const lyrics = pLower.includes('guragigna')
    ? 'ጉራጊኛ በከበሮ እና በኪራር ይመታል\nየወንዙ ማዕበል በደስታ ይደንሳል\nየሀገር ባህል በባህል ልብስ ይደምቃል'
    : 'በእርጋታ የወረደው የዜማ ማዕበል\nየእናት አገር ትዝታ በልብ ይንሸራሸራል';

  const track: Song = {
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

  return { success: true, track, lyrics };
}

// AI Music Generation Endpoint using Google Lyria 3 & Pentatonic Synthesizer Engine
// Requires sign-in + Pro + rate limit: every call spends paid Gemini/Lyria quota.
// Generated tracks are returned only to the requester. They are NOT added to the shared public catalog
// (previously every generation became an auto-approved public song, stored as base64 in memory).
app.post('/api/ai/generate-music', authenticateJWT, checkAIRateLimit, requirePro, async (req, res) => {
  try {
    const prompt = String(req.body?.prompt || '').slice(0, 1000);
    const model = req.body?.model;
    const apiKey = process.env.GEMINI_API_KEY;
    const targetModel = model === 'lyria-3-pro-preview' ? 'lyria-3-pro-preview' : 'lyria-3-clip-preview';

    if (apiKey) {
      try {
        const ai = new GoogleGenAI({ apiKey });
        const responseStream = await ai.models.generateContentStream({
          model: targetModel,
          contents: prompt || 'Ethio-jazz groove with Kirar string melody',
        });

        let audioBase64 = '';
        let lyrics = '';
        let mimeType = 'audio/wav';

        for await (const chunk of responseStream) {
          const parts = chunk.candidates?.[0]?.content?.parts;
          if (!parts) continue;
          for (const part of parts) {
            if (part.inlineData?.data) {
              if (!audioBase64 && part.inlineData.mimeType) {
                mimeType = part.inlineData.mimeType;
              }
              audioBase64 += part.inlineData.data;
            }
            if (part.text && !lyrics) lyrics = part.text;
          }
        }

        if (audioBase64) {
          const dataUrl = `data:${mimeType};base64,${audioBase64}`;
          const newTrack: Song = {
            id: `ai-track-${Date.now()}`,
            title: prompt ? `Zema AI: ${prompt.slice(0, 24)}...` : 'AI Ethiopian Creation',
            amharicTitle: 'አርቲፊሻል ኢንቴሊጀንስ ዜማ',
            artistId: 'zema-ai-studio',
            artistName: `Zema AI (${targetModel})`,
            genre: 'Ethio-Jazz AI',
            duration: targetModel === 'lyria-3-pro-preview' ? 180 : 30,
            fileUrls: { '128k': dataUrl },
            coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
            playCount: 1,
            approved: true,
            releaseDate: new Date().toISOString().split('T')[0],
          };

          return res.json({ success: true, track: newTrack, lyrics });
        }
      } catch (e) {
        console.warn('Google Lyria 3 stream notice, using Zema AI Engine fallback:', (e as Error).message);
      }
    }

    const fallbackResult = createFallbackTrack(prompt, targetModel);
    return res.json(fallbackResult);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// WebSocket Server for Gemini 3.1 Live API Voice Assistant (gemini-3.1-flash-live-preview)
function setupWebSocket(httpServer: http.Server) {
  const wss = new WebSocketServer({ server: httpServer, path: '/live', maxPayload: 1024 * 1024 });

  wss.on('connection', async (clientWs: WebSocket, req: http.IncomingMessage) => {
    const reject = (message: string, code: string) => {
      clientWs.send(JSON.stringify({ error: message, code }));
      clientWs.close(1008, code);
    };

    // Browsers attach cookies to WebSocket handshakes, so block other sites from opening
    // a socket with the user's session (cross-site WebSocket hijacking).
    const origin = req.headers.origin;
    if (origin) {
      let originHost = '';
      try {
        originHost = new URL(origin).host;
      } catch {
        // invalid origin header
      }
      if (originHost !== req.headers.host) return reject('Origin not allowed', 'BAD_ORIGIN');
    }

    // Each connection opens a paid Gemini Live session: require a signed-in Pro user.
    const session = readAccessToken(req);
    if (!session) return reject('Please sign in to use Live Voice.', 'UNAUTHORIZED');
    let wsUser: StoredUser | null = null;
    try {
      wsUser = await findUserById(session.id);
    } catch {
      // treated as unauthorized below
    }
    if (!wsUser || wsUser.status !== 'active') return reject('Please sign in to use Live Voice.', 'UNAUTHORIZED');
    if (!hasProAccess(wsUser)) return reject('Live Voice requires Zema Pro.', 'PRO_REQUIRED');

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      clientWs.send(JSON.stringify({ error: 'GEMINI_API_KEY is missing' }));
      return;
    }

    let liveSession: any = null;
    try {
      const ai = new GoogleGenAI({ apiKey });
      liveSession = await ai.live.connect({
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
            if (audio) clientWs.send(JSON.stringify({ audio }));
            const text = message.serverContent?.modelTurn?.parts?.[0]?.text;
            if (text) clientWs.send(JSON.stringify({ text }));
          },
        },
      });
    } catch (err) {
      console.warn('Gemini 3.1 Live session connect notice:', (err as Error).message);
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
        } else if (typeof msg.text === 'string' && msg.text.length <= 2000) {
          let answer = '';
          if (apiKey) {
            try {
              const ai = new GoogleGenAI({ apiKey });
              const aiRes = await ai.models.generateContent({
                model: 'gemini-2.0-flash',
                contents: `You are Zema AI Voice Assistant, a master of Ethiopian music and global music culture.
User Query: "${msg.text}"`,
              });
              if (aiRes.text) answer = aiRes.text;
            } catch (err) {
              console.error('Gemini response error:', err);
            }
          }

          if (!answer) {
            answer = /[\u1200-\u137F]/.test(msg.text)
              ? 'ሰላም! ስለ ኢትዮጵያ ሙዚቃ፣ ትዝታ፣ ባቲ እና እንችሆዬ ዜማዎች ወይም ስለ አርቲስቶች የተጠየቁትን ማብራሪያ ለመስጠት ዝግጁ ነኝ።'
              : 'Greetings! I am Zema AI Voice Assistant, ready to discuss Ethiopian pentatonic scales!';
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
  try {
    await ensureBootstrapSuperadmin();
  } catch (err) {
    // Don't take the whole site down over this; the error is visible in logs.
    console.error('❌ [AUTH]: Could not ensure superadmin account:', (err as Error).message);
  }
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

export { app, server, setupWebSocket };
