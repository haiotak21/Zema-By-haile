// HMAC-SHA256 JWTs delivered only as HttpOnly cookies.
import type express from 'express';
import type http from 'http';
import nodeCrypto from 'node:crypto';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.trim() === '') {
  console.error('❌ FATAL SECURITY FAILURE: JWT_SECRET environment variable is missing or empty!');
  console.error('The server refuses to start without an explicit, cryptographically secure JWT_SECRET.');
  process.exit(1);
}
const JWT_SECRET: string = process.env.JWT_SECRET;

export const ACCESS_TOKEN_TTL = 900; // 15 minutes
export const REFRESH_TOKEN_TTL = 7 * 86400; // 7 days

export interface AccessClaims {
  typ: 'access';
  id: string;
  email: string;
  role: 'listener' | 'artist' | 'admin' | 'superadmin';
  name?: string;
  tv: number;
}

export interface RefreshClaims {
  typ: 'refresh';
  id: string;
  tv: number;
}

export function parseCookieHeader(rc: string | undefined): Record<string, string> {
  const list: Record<string, string> = {};
  if (!rc) return list;
  for (const cookie of rc.split(';')) {
    const parts = cookie.split('=');
    const name = parts.shift()?.trim();
    const val = parts.join('=').trim();
    if (!name) continue;
    try {
      list[name] = decodeURIComponent(val);
    } catch {
      // malformed cookie value — ignore it rather than crash the request
    }
  }
  return list;
}

export const parseCookies = (req: express.Request | http.IncomingMessage) => parseCookieHeader(req.headers.cookie);

const base64UrlEncode = (input: string | Buffer) =>
  (typeof input === 'string' ? Buffer.from(input) : input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

function base64UrlDecode(str: string): string {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4) base64 += '=';
  return Buffer.from(base64, 'base64').toString('utf8');
}

export function signJWT(payload: object, expiresInSeconds: number): string {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const body = base64UrlEncode(JSON.stringify({ ...payload, iat: now, exp: now + expiresInSeconds }));
  const sig = base64UrlEncode(nodeCrypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest());
  return `${header}.${body}.${sig}`;
}

export function verifyJWT(token: string): any {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expected = base64UrlEncode(nodeCrypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest());
  if (sig.length !== expected.length) return null;
  try {
    if (!nodeCrypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  } catch {
    return null;
  }
  let payload: any;
  try {
    payload = JSON.parse(base64UrlDecode(body));
  } catch {
    return null;
  }
  // Every token we issue has an exp; a token without one is never valid.
  if (typeof payload.exp !== 'number' || payload.exp < Math.floor(Date.now() / 1000)) return null;
  return payload;
}

function setAuthCookies(res: express.Response, accessToken: string, refreshToken: string) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie', [
    `zema_token=${encodeURIComponent(accessToken)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${ACCESS_TOKEN_TTL}${secure}`,
    `zema_refresh_token=${encodeURIComponent(refreshToken)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${REFRESH_TOKEN_TTL}${secure}`,
  ]);
}

export function clearAuthCookies(res: express.Response) {
  res.setHeader('Set-Cookie', [
    'zema_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0',
    'zema_refresh_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0',
  ]);
}

/** Access tokens carry identity + role; refresh tokens carry only the id. Both carry the user's
 *  tokenVersion, so bumping it (logout everywhere / suspension / password change) kills every session. */
export function issueSession(
  res: express.Response,
  user: { id: string; email: string; role: AccessClaims['role'] | string; name: string; tokenVersion: number }
) {
  const access: AccessClaims = {
    typ: 'access',
    id: user.id,
    email: user.email,
    role: user.role as AccessClaims['role'],
    name: user.name,
    tv: user.tokenVersion,
  };
  const refresh: RefreshClaims = { typ: 'refresh', id: user.id, tv: user.tokenVersion };
  setAuthCookies(res, signJWT(access, ACCESS_TOKEN_TTL), signJWT(refresh, REFRESH_TOKEN_TTL));
}

/** Decode a verified *access* token from the cookie or Authorization header. */
export function readAccessToken(req: express.Request | http.IncomingMessage): AccessClaims | null {
  let token = parseCookies(req).zema_token;
  const authHeader = req.headers.authorization;
  if (!token && authHeader && authHeader.startsWith('Bearer ')) token = authHeader.substring(7);
  if (!token) return null;
  const decoded = verifyJWT(token);
  if (!decoded || decoded.typ !== 'access' || !decoded.id || !decoded.role || typeof decoded.tv !== 'number') return null;
  return decoded as AccessClaims;
}

export function readRefreshToken(req: express.Request): RefreshClaims | null {
  const token = parseCookies(req).zema_refresh_token;
  const decoded = token ? verifyJWT(token) : null;
  if (!decoded || decoded.typ !== 'refresh' || !decoded.id || typeof decoded.tv !== 'number') return null;
  return decoded as RefreshClaims;
}
