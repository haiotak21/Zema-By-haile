import { Router } from 'express';
import type express from 'express';
import type { User as DbUser } from '@prisma/client';
import { h, createRateLimiter, str, isStringList, publicBaseUrl } from '../http';
import { sendEmail, verificationEmail, passwordResetEmail } from '../email';
import { createAuthToken, consumeAuthToken, isPlaceholderEmail } from '../authTokens';
import { issueSession, clearAuthCookies, readRefreshToken } from '../auth/tokens';
import { authenticateJWT, loadUser, requireRole } from '../auth/middleware';
import { hashPassword, verifyPassword, burnPasswordCheck, MIN_PASSWORD_LENGTH } from '../passwords';
import {
  EmailTakenError,
  toPublicUser,
  findUserById,
  findUserByEmail,
  findUserByLogin,
  createUser,
  updateUser,
  normalizeEmail,
  revokeAllSessions,
} from '../users';
import { verifyFirebaseIdToken } from '../firebaseAuth';
import { audit } from '../audit';
import { prisma } from '../db';
import { checkSecondStep } from '../totp';

export const authRouter = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9]{9,15}$/;
const LANGUAGES = ['en', 'am', 'om', 'ti'];

const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  key: (req) => `${req.ip}|${String(req.body?.emailOrPhone || req.body?.email || '').trim().toLowerCase()}`,
  message: 'Too many sign-in attempts. Please wait 15 minutes and try again.',
});

// Emails cost money and can be used to spam someone: limit per IP and per target address.
const emailLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 5,
  key: (req) => `${req.ip}|${String(req.body?.email || req.user?.email || '').trim().toLowerCase()}`,
  message: 'Too many emails requested. Please wait an hour and try again.',
});

/** Accounts with two-step login on also need a code. Answers the request and returns false if it's missing or wrong. */
async function passSecondStep(req: express.Request, res: express.Response, user: DbUser): Promise<boolean> {
  const r = await checkSecondStep(user, req.body?.code);
  if (r === 'ok') return true;
  if (r === 'locked') res.status(429).json({ error: 'Too many wrong codes. Please wait 15 minutes and try again.', code: 'TWO_STEP_LOCKED' });
  else {
    res.status(401).json({
      error: r === 'required' ? 'Enter the 6-digit code from your authenticator app.' : "That code isn't right or was already used. Try the newest one.",
      code: r === 'required' ? 'TWO_STEP_REQUIRED' : 'TWO_STEP_WRONG',
    });
  }
  return false;
}

async function sendVerificationEmail(req: express.Request, user: DbUser): Promise<boolean> {
  if (user.emailVerified || isPlaceholderEmail(user.email)) return false;
  const token = await createAuthToken(user.id, 'verify_email');
  const link = `${publicBaseUrl(req)}/verify-email?token=${encodeURIComponent(token)}`;
  return sendEmail(verificationEmail(user.email, user.name, link));
}

const registerLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 10,
  key: (req) => req.ip || 'unknown',
  message: 'Too many accounts created from this network. Please try again later.',
});

authRouter.post(
  '/api/auth/register',
  registerLimiter,
  h(async (req, res) => {
    const name = str(req.body?.name, 101);
    const rawEmail = str(req.body?.email, 254);
    const phone = String(req.body?.phone || '').replace(/[\s-]/g, '');
    const password = String(req.body?.password || '');
    // NOTE: any `role` in the body is ignored on purpose. Everyone signs up as a listener.

    if (!name || name.length > 100) return res.status(400).json({ error: 'Please enter your name' });
    if (!rawEmail && !phone) return res.status(400).json({ error: 'Email or phone number is required' });
    if (rawEmail && !EMAIL_RE.test(rawEmail)) return res.status(400).json({ error: 'Please enter a valid email address' });
    if (phone && !PHONE_RE.test(phone)) return res.status(400).json({ error: 'Please enter a valid phone number' });
    if (password.length < MIN_PASSWORD_LENGTH || password.length > 200) {
      return res.status(400).json({ error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` });
    }

    if (!rawEmail && (await findUserByLogin(phone))) {
      return res.status(409).json({ error: 'An account with this phone number already exists' });
    }
    try {
      const user = await createUser({
        name,
        email: rawEmail ? normalizeEmail(rawEmail) : `${phone.replace('+', '')}@phone.zema.et`,
        phone: phone || undefined,
        passwordHash: await hashPassword(password),
      });
      issueSession(res, user);
      // A mail outage must not block sign-up: the user can resend from the app.
      const emailSent = await sendVerificationEmail(req, user).catch(() => false);
      res.status(201).json({ user: toPublicUser(user), verificationEmailSent: emailSent });
    } catch (err) {
      if (err instanceof EmailTakenError) return res.status(409).json({ error: err.message });
      throw err;
    }
  })
);

authRouter.post(
  '/api/auth/login',
  loginLimiter,
  h(async (req, res) => {
    const identifier = String(req.body?.emailOrPhone || req.body?.email || '').trim();
    const password = String(req.body?.password || '');
    const INVALID = 'Incorrect email/phone or password';
    if (!identifier || !password) return res.status(400).json({ error: 'Email/phone and password are required' });

    const user = await findUserByLogin(identifier);
    if (!user) {
      await burnPasswordCheck(password);
      return res.status(401).json({ error: INVALID });
    }
    if (!user.passwordHash) {
      await burnPasswordCheck(password);
      return res.status(401).json({ error: 'This account has no password set. Please continue with Google, or contact support.' });
    }
    if (!(await verifyPassword(password, user.passwordHash))) return res.status(401).json({ error: INVALID });
    if (user.status !== 'active') {
      return res.status(403).json({ error: 'This account has been suspended. Please contact support.' });
    }

    if (!(await passSecondStep(req, res, user))) return;
    loginLimiter.reset(req);
    issueSession(res, user);
    res.json({ user: toPublicUser(user) });
  })
);

// Google sign-in: the client signs in with Firebase, then trades the Firebase ID token for a Zema session.
authRouter.post(
  '/api/auth/google',
  loginLimiter,
  h(async (req, res) => {
    const decoded = await verifyFirebaseIdToken(String(req.body?.idToken || ''));
    if (!decoded || !decoded.email) return res.status(401).json({ error: 'Google sign-in could not be verified' });
    if (!decoded.email_verified) return res.status(401).json({ error: 'Your Google email address is not verified' });

    let user = await findUserByEmail(decoded.email);
    if (user && !user.emailVerified) {
      // Google just proved this person owns the address. If the existing account was never verified,
      // its password may have been set by someone else who registered the address first
      // ("pre-hijacking"), so remove that password and end its sessions.
      user = await updateUser(user.id, {
        emailVerified: true,
        emailVerifiedAt: new Date(),
        ...(user.passwordHash ? { passwordHash: null, tokenVersion: { increment: 1 } } : {}),
      });
      if (user) await audit(user.id, 'EMAIL_VERIFIED_VIA_GOOGLE', user.id);
    }
    if (!user) {
      try {
        user = await createUser({
          name: decoded.name || decoded.email.split('@')[0],
          email: decoded.email,
          avatarUrl: decoded.picture,
          passwordHash: null,
          emailVerified: true,
        });
      } catch (err) {
        if (!(err instanceof EmailTakenError)) throw err;
        user = await findUserByEmail(decoded.email);
      }
    }
    if (!user) return res.status(500).json({ error: 'Could not sign in with Google right now.' });
    if (user.status !== 'active') {
      return res.status(403).json({ error: 'This account has been suspended. Please contact support.' });
    }
    if (!(await passSecondStep(req, res, user))) return;
    issueSession(res, user);
    res.json({ user: toPublicUser(user) });
  })
);

// Silent refresh (7-day refresh cookie -> new 15-minute access cookie). Re-reads the user so role
// changes, suspensions and "log out everywhere" (tokenVersion) take effect.
authRouter.post(
  '/api/auth/refresh',
  h(async (req, res) => {
    const claims = readRefreshToken(req);
    const user = claims ? await findUserById(claims.id) : null;
    if (!claims || !user || user.status !== 'active' || user.tokenVersion !== claims.tv) {
      clearAuthCookies(res);
      return res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
    }
    issueSession(res, user);
    res.json({ user: toPublicUser(user) });
  })
);

authRouter.get(
  '/api/auth/me',
  authenticateJWT,
  loadUser,
  (req, res) => {
    res.json({ user: toPublicUser(req.dbUser!) });
  }
);

authRouter.post('/api/auth/logout', (req, res) => {
  clearAuthCookies(res);
  res.json({ success: true, message: 'Logged out successfully' });
});

authRouter.post(
  '/api/auth/logout-all',
  authenticateJWT,
  loadUser,
  h(async (req, res) => {
    await revokeAllSessions(req.dbUser!.id);
    clearAuthCookies(res);
    res.json({ success: true, message: 'Signed out on all devices' });
  })
);

authRouter.post(
  '/api/auth/change-password',
  authenticateJWT,
  loadUser,
  h(async (req, res) => {
    const current = String(req.body?.currentPassword || '');
    const next = String(req.body?.newPassword || '');
    const user = req.dbUser!;
    if (next.length < MIN_PASSWORD_LENGTH || next.length > 200) {
      return res.status(400).json({ error: `New password must be at least ${MIN_PASSWORD_LENGTH} characters` });
    }
    // Google-only accounts may set a first password without a current one.
    if (user.passwordHash && !(await verifyPassword(current, user.passwordHash))) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }
    const updated = await updateUser(user.id, {
      passwordHash: await hashPassword(next),
      tokenVersion: { increment: 1 }, // sign out every other device
    });
    issueSession(res, updated!); // keep this device signed in
    await audit(user.id, 'CHANGE_PASSWORD', user.id);
    res.json({ success: true });
  })
);

const deleteLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  key: (req) => `delete|${req.user?.id || req.ip}`,
  message: 'Too many attempts. Please wait 15 minutes and try again.',
});

/**
 * Permanently deletes the signed-in account (privacy policy: right to deletion).
 * Removed: profile, playlists, likes, follows, applications, sign-in links.
 * Kept without the link to the person: plays (for artists' stats), payments (accounting/tax).
 * An artist's songs are taken off Zema; the songs themselves stay for royalty records.
 */
authRouter.post(
  '/api/auth/delete-account',
  authenticateJWT,
  loadUser,
  deleteLimiter,
  h(async (req, res) => {
    const user = req.dbUser!;
    if (user.role === 'admin' || user.role === 'superadmin') {
      return res.status(400).json({ error: 'Staff accounts cannot be deleted here. Ask a superadmin to change your role to listener first.' });
    }
    if (req.body?.confirm !== 'DELETE') {
      return res.status(400).json({ error: 'Type DELETE to confirm.' });
    }
    if (user.passwordHash && !(await verifyPassword(String(req.body?.password || ''), user.passwordHash))) {
      return res.status(401).json({ error: 'Password is incorrect' });
    }

    const artist = await prisma.artist.findUnique({ where: { userId: user.id }, select: { id: true } });
    await prisma.$transaction(async (tx) => {
      if (artist) {
        await tx.song.updateMany({
          where: { artistId: artist.id },
          data: { approved: false, moderationStatus: 'rejected', rejectionReason: 'The artist deleted their account' },
        });
        await tx.artist.update({ where: { id: artist.id }, data: { imageUrl: null } });
      }
      // Photos they uploaded are personal data: delete them.
      await tx.profileImage.deleteMany({ where: { ownerId: user.id } });
      // Support tickets have no foreign key: remove the name, keep the conversation for the record.
      await tx.supportTicket.updateMany({ where: { userId: user.id }, data: { userName: 'Deleted user' } });
      await tx.user.delete({ where: { id: user.id } });
    });
    await audit(user.id, 'DELETE_ACCOUNT', user.id, { role: user.role, hadArtistProfile: Boolean(artist) });
    clearAuthCookies(res);
    res.json({ success: true });
  })
);

// ---- Email verification ----

authRouter.post(
  '/api/auth/verify-email',
  h(async (req, res) => {
    const userId = await consumeAuthToken(String(req.body?.token || ''), 'verify_email');
    if (!userId) {
      return res.status(400).json({ error: 'This confirmation link is invalid or has expired. Request a new one from the app.', code: 'INVALID_TOKEN' });
    }
    const user = await updateUser(userId, { emailVerified: true, emailVerifiedAt: new Date() });
    if (!user) return res.status(400).json({ error: 'Account not found', code: 'INVALID_TOKEN' });
    res.json({ success: true, user: toPublicUser(user) });
  })
);

authRouter.post(
  '/api/auth/resend-verification',
  authenticateJWT,
  loadUser,
  emailLimiter,
  h(async (req, res) => {
    const user = req.dbUser!;
    if (user.emailVerified) return res.json({ success: true, alreadyVerified: true });
    if (isPlaceholderEmail(user.email)) return res.status(400).json({ error: 'This account has no email address.' });
    const sent = await sendVerificationEmail(req, user);
    if (!sent) return res.status(502).json({ error: 'We could not send the email right now. Please try again later.' });
    res.json({ success: true });
  })
);

// ---- Password reset ----

// Always answers the same way, whether or not the email exists (no account enumeration).
authRouter.post(
  '/api/auth/forgot-password',
  emailLimiter,
  h(async (req, res) => {
    const email = str(req.body?.email, 254);
    const generic = { success: true, message: 'If an account exists for that email, we sent a link to reset the password.' };
    if (!EMAIL_RE.test(email)) return res.json(generic);
    const user = await findUserByEmail(email);
    if (user && user.status === 'active' && !isPlaceholderEmail(user.email)) {
      const token = await createAuthToken(user.id, 'reset_password');
      const link = `${publicBaseUrl(req)}/reset-password?token=${encodeURIComponent(token)}`;
      await sendEmail(passwordResetEmail(user.email, user.name, link));
    }
    res.json(generic);
  })
);

authRouter.post(
  '/api/auth/reset-password',
  loginLimiter,
  h(async (req, res) => {
    const password = String(req.body?.newPassword || '');
    if (password.length < MIN_PASSWORD_LENGTH || password.length > 200) {
      return res.status(400).json({ error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` });
    }
    const userId = await consumeAuthToken(String(req.body?.token || ''), 'reset_password');
    if (!userId) {
      return res.status(400).json({ error: 'This reset link is invalid or has expired. Please request a new one.', code: 'INVALID_TOKEN' });
    }
    const user = await updateUser(userId, {
      passwordHash: await hashPassword(password),
      tokenVersion: { increment: 1 }, // sign out every device (an attacker may have been signed in)
      emailVerified: true, // they just proved they read this inbox
      emailVerifiedAt: new Date(),
    });
    if (!user) return res.status(400).json({ error: 'Account not found', code: 'INVALID_TOKEN' });
    if (user.status !== 'active') return res.status(403).json({ error: 'This account has been suspended. Please contact support.' });
    await audit(user.id, 'RESET_PASSWORD', user.id);
    // An email link alone must not skip the second step: they sign in with the new password and a code.
    if (user.totpEnabledAt) return res.json({ success: true, signInRequired: true });
    issueSession(res, user);
    res.json({ success: true, user: toPublicUser(user) });
  })
);

authRouter.post(
  '/api/onboarding/save',
  authenticateJWT,
  loadUser,
  h(async (req, res) => {
    const { language, genres, artists } = req.body || {};
    const user = req.dbUser!;
    const settings = { ...((user.settings as object) || {}), ...(LANGUAGES.includes(language) ? { language } : {}) };
    const updated = await updateUser(user.id, {
      settings,
      savedGenres: isStringList(genres) ? genres : user.savedGenres,
      savedArtists: isStringList(artists) ? artists : user.savedArtists,
      onboardingCompleted: true,
    });
    res.json({ success: true, user: updated ? toPublicUser(updated) : null });
  })
);

const QUALITIES = ['auto', '32k', '64k', '96k', '128k', '192k', '320k'];

// Persist the user's playback settings (data saver, quality, language, autoplay).
authRouter.patch(
  '/api/user/settings',
  authenticateJWT,
  loadUser,
  h(async (req, res) => {
    const b = req.body || {};
    const user = req.dbUser!;
    const next: Record<string, unknown> = { ...((user.settings as object) || {}) };
    if (typeof b.dataSaver === 'boolean') next.dataSaver = b.dataSaver;
    if (typeof b.autoPlayNext === 'boolean') next.autoPlayNext = b.autoPlayNext;
    if (QUALITIES.includes(b.preferredQuality)) next.preferredQuality = b.preferredQuality;
    if (LANGUAGES.includes(b.language)) next.language = b.language;
    const updated = await updateUser(user.id, { settings: next as any });
    res.json({ user: toPublicUser(updated!) });
  })
);

// The signed-in user's display name (shown on playlists, support requests, etc.).
authRouter.patch(
  '/api/user/profile',
  authenticateJWT,
  loadUser,
  h(async (req, res) => {
    const name = str(req.body?.name, 80).replace(/\s+/g, ' ');
    if (name.length < 2) return res.status(400).json({ error: 'Your name must be at least 2 characters.' });
    const updated = await updateUser(req.dbUser!.id, { name });
    res.json({ user: toPublicUser(updated!) });
  })
);

// Superadmin-only: change a user's role (e.g. create staff admins).
authRouter.patch(
  '/api/admin/users/role',
  requireRole('superadmin'),
  h(async (req, res) => {
    const role = String(req.body?.role || '');
    if (!['listener', 'artist', 'admin'].includes(role)) {
      return res.status(400).json({ error: 'Role must be one of: listener, artist, admin' });
    }
    const target = req.body?.email ? await findUserByEmail(String(req.body.email)) : req.body?.userId ? await findUserById(String(req.body.userId)) : null;
    if (!target) return res.status(404).json({ error: 'User not found' });
    if (target.id === req.user!.id) return res.status(400).json({ error: 'You cannot change your own role' });
    if (target.role === 'superadmin') return res.status(403).json({ error: 'Superadmin roles cannot be changed here' });

    const updated = await updateUser(target.id, { role: role as any });
    await audit(req.user!.id, 'CHANGE_USER_ROLE', target.id, { from: target.role, to: role });
    res.json({ success: true, user: updated ? toPublicUser(updated) : null });
  })
);
