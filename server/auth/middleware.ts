import type express from 'express';
import type { User as DbUser } from '@prisma/client';
import { readAccessToken } from './tokens';
import { findUserById, hasProAccess } from '../users';
import { h } from '../http';

type Role = 'listener' | 'artist' | 'admin' | 'superadmin';

declare global {
  namespace Express {
    interface Request {
      user?: { id: string; email: string; name?: string; role: Role };
      /** Fresh DB row, set by requireRole / requirePro / loadUser. */
      dbUser?: DbUser;
    }
  }
}

/** Stateless check of the 15-minute access cookie (no DB hit). */
export const authenticateJWT: express.RequestHandler = (req, res, next) => {
  const claims = readAccessToken(req);
  if (!claims) return res.status(401).json({ error: 'Unauthorized: missing, invalid or expired session' });
  req.user = { id: claims.id, email: claims.email, name: claims.name, role: claims.role };
  next();
};

/** Sets req.user when a valid session exists; never rejects. */
export const optionalAuth: express.RequestHandler = (req, _res, next) => {
  const claims = readAccessToken(req);
  if (claims) req.user = { id: claims.id, email: claims.email, name: claims.name, role: claims.role };
  next();
};

/** Loads the user from the DB and rejects suspended users or revoked sessions. Use after authenticateJWT. */
export const loadUser = h(async (req, res, next) => {
  const claims = readAccessToken(req);
  const user = claims ? await findUserById(claims.id) : null;
  if (!claims || !user || user.status !== 'active' || user.tokenVersion !== claims.tv) {
    return res.status(401).json({ error: 'Your session has ended. Please sign in again.' });
  }
  req.dbUser = user;
  // Role comes from the database, so a demotion applies immediately.
  req.user = { id: user.id, email: user.email, name: user.name, role: user.role };
  next();
});

/**
 * Role check against the DATABASE (not just the JWT): demoted or suspended staff lose access at once.
 * Includes authentication — use it on its own.
 */
export const requireRole = (...allowed: Role[]): express.RequestHandler[] => [
  authenticateJWT,
  loadUser,
  (req, res, next) => {
    if (!allowed.includes(req.user!.role)) {
      return res.status(403).json({ error: 'Forbidden: insufficient privileges', requiredRoles: allowed });
    }
    next();
  },
];

/** Pro features cost real money per request (Gemini/Lyria). Includes authentication. */
export const requirePro: express.RequestHandler[] = [
  authenticateJWT,
  loadUser,
  (req, res, next) => {
    if (!hasProAccess(req.dbUser!)) {
      return res.status(403).json({ error: 'This feature requires Zema Pro.', code: 'PRO_REQUIRED' });
    }
    next();
  },
];

export const isStaff = (req: express.Request) => req.user?.role === 'admin' || req.user?.role === 'superadmin';

/**
 * For actions that must belong to the real owner of the email (artist applications, payments).
 * Phone-only accounts have no email to verify and are allowed. Use after loadUser.
 */
export const requireVerifiedEmail: express.RequestHandler = (req, res, next) => {
  const u = req.dbUser;
  if (u && !u.emailVerified && !u.email.endsWith('@phone.zema.et')) {
    return res.status(403).json({ error: 'Please confirm your email address first. Check your inbox for our link.', code: 'EMAIL_NOT_VERIFIED' });
  }
  next();
};
