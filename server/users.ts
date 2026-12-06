// User data access (PostgreSQL only).
import type { User as DbUser, Prisma } from '@prisma/client';
import { prisma } from './db';
import { hashPassword } from './passwords';
import type { User, UserSettings } from '../src/types';

export type StoredUser = DbUser;

export class EmailTakenError extends Error {
  constructor() {
    super('An account with this email already exists');
  }
}

export const DEFAULT_SETTINGS: UserSettings = {
  // Best sound by default (Auto picks the highest level the connection can carry); Data Saver is a choice.
  dataSaver: false,
  preferredQuality: 'auto',
  language: 'en',
  autoPlayNext: true,
};

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

/** Pro = staff, or a paid subscription that hasn't expired. Decided only on the server. */
export function hasProAccess(u: Pick<DbUser, 'role' | 'proExpiresAt'>): boolean {
  if (u.role === 'admin' || u.role === 'superadmin') return true;
  return Boolean(u.proExpiresAt && u.proExpiresAt.getTime() > Date.now());
}

/** The only shape of a user that is ever sent to a client (no hash, status or token version). */
export function toPublicUser(u: DbUser): User & { proExpiresAt: string | null; emailVerified: boolean } {
  return {
    emailVerified: u.emailVerified,
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone ?? undefined,
    role: u.role,
    isPro: hasProAccess(u),
    proExpiresAt: u.proExpiresAt ? u.proExpiresAt.toISOString() : null,
    avatarUrl: u.avatarUrl ?? undefined,
    settings: { ...DEFAULT_SETTINGS, ...((u.settings as object) || {}) },
    onboardingCompleted: u.onboardingCompleted,
    savedGenres: u.savedGenres,
    savedArtists: u.savedArtists,
    createdAt: u.createdAt.toISOString(),
  };
}

export const findUserById = (id: string) => prisma.user.findUnique({ where: { id } });

export const findUserByEmail = (email: string) =>
  prisma.user.findFirst({ where: { email: { equals: normalizeEmail(email), mode: 'insensitive' } } });

/** Login identifier may be an email or a phone number. */
export function findUserByLogin(identifier: string) {
  const clean = identifier.trim();
  if (clean.includes('@')) return findUserByEmail(clean);
  return prisma.user.findFirst({ where: { phone: clean.replace(/[\s-]/g, '') } });
}

export async function createUser(data: {
  name: string;
  email: string;
  phone?: string;
  passwordHash?: string | null;
  role?: DbUser['role'];
  avatarUrl?: string;
  onboardingCompleted?: boolean;
  emailVerified?: boolean;
}): Promise<DbUser> {
  const email = normalizeEmail(data.email);
  if (await findUserByEmail(email)) throw new EmailTakenError();
  try {
    return await prisma.user.create({
      data: {
        name: data.name,
        email,
        phone: data.phone || null,
        passwordHash: data.passwordHash || null,
        role: data.role || 'listener',
        avatarUrl: data.avatarUrl || null,
        settings: DEFAULT_SETTINGS as unknown as Prisma.InputJsonValue,
        onboardingCompleted: data.onboardingCompleted ?? false,
        emailVerified: data.emailVerified ?? false,
        emailVerifiedAt: data.emailVerified ? new Date() : null,
      },
    });
  } catch (err: any) {
    if (err?.code === 'P2002') throw new EmailTakenError();
    throw err;
  }
}

export async function updateUser(id: string, patch: Prisma.UserUpdateInput): Promise<DbUser | null> {
  try {
    return await prisma.user.update({ where: { id }, data: patch });
  } catch (err: any) {
    if (err?.code === 'P2025') return null;
    throw err;
  }
}

/** Invalidate every session of this user (they must sign in again everywhere). */
export const revokeAllSessions = (id: string) => updateUser(id, { tokenVersion: { increment: 1 } });

/**
 * Creates (or promotes) the first superadmin from environment variables.
 * - If the account does not exist it is created with BOOTSTRAP_SUPERADMIN_PASSWORD.
 * - If it exists, it is promoted to superadmin; its password is left untouched.
 */
export async function ensureBootstrapSuperadmin(): Promise<void> {
  const email = process.env.BOOTSTRAP_SUPERADMIN_EMAIL?.trim();
  const password = process.env.BOOTSTRAP_SUPERADMIN_PASSWORD;
  if (!email) {
    console.warn('⚠️ [AUTH]: BOOTSTRAP_SUPERADMIN_EMAIL is not set — no superadmin account will be ensured.');
    return;
  }

  const existing = await findUserByEmail(email);
  if (existing) {
    if (existing.role !== 'superadmin' || !existing.emailVerified) {
      await updateUser(existing.id, { role: 'superadmin', emailVerified: true, emailVerifiedAt: existing.emailVerifiedAt ?? new Date() });
    }
    console.log(`✅ [AUTH]: Superadmin account ensured for ${normalizeEmail(email)}`);
    return;
  }

  if (!password || password.length < 12) {
    console.error('❌ [AUTH]: BOOTSTRAP_SUPERADMIN_PASSWORD must be set (min 12 chars) to create the superadmin account.');
    return;
  }

  try {
    await createUser({
      name: process.env.BOOTSTRAP_SUPERADMIN_NAME || 'Zema Super Admin',
      email,
      passwordHash: await hashPassword(password),
      role: 'superadmin',
      onboardingCompleted: true,
      emailVerified: true, // configured by the operator
    });
    console.log(`✅ [AUTH]: Created superadmin account for ${normalizeEmail(email)}`);
  } catch (err) {
    if (err instanceof EmailTakenError) return; // created concurrently by another instance
    throw err;
  }
}
