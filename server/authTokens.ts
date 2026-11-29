// One-time email tokens (verify email, reset password). The raw token only ever exists in the email
// link; the database stores its SHA-256 hash, so a database leak can't be used to take over accounts.
import nodeCrypto from 'node:crypto';
import { prisma } from './db';

export type AuthTokenType = 'verify_email' | 'reset_password';

export const TOKEN_TTL_MS: Record<AuthTokenType, number> = {
  verify_email: 24 * 3600_000,
  reset_password: 3600_000,
};

const hash = (raw: string) => nodeCrypto.createHash('sha256').update(raw).digest('hex');

/** Creates a fresh token and cancels any earlier unused token of the same type for this user. */
export async function createAuthToken(userId: string, type: AuthTokenType): Promise<string> {
  const raw = nodeCrypto.randomBytes(32).toString('base64url');
  await prisma.$transaction([
    prisma.authToken.deleteMany({ where: { userId, type, usedAt: null } }),
    prisma.authToken.create({
      data: { userId, type, tokenHash: hash(raw), expiresAt: new Date(Date.now() + TOKEN_TTL_MS[type]) },
    }),
  ]);
  return raw;
}

/**
 * Marks the token used and returns its user id — or null if it is unknown, expired, already used,
 * or of another type. The conditional update makes double-use impossible even under concurrency.
 */
export async function consumeAuthToken(raw: string, type: AuthTokenType): Promise<string | null> {
  if (!raw || typeof raw !== 'string' || raw.length > 200) return null;
  const tokenHash = hash(raw);
  const token = await prisma.authToken.findUnique({ where: { tokenHash } });
  if (!token || token.type !== type || token.usedAt || token.expiresAt.getTime() < Date.now()) return null;
  const claimed = await prisma.authToken.updateMany({ where: { id: token.id, usedAt: null }, data: { usedAt: new Date() } });
  return claimed.count === 1 ? token.userId : null;
}

/** Phone-only sign-ups get a placeholder address that can't receive mail. */
export const isPlaceholderEmail = (email: string) => email.endsWith('@phone.zema.et');
