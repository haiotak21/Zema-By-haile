// User store. When Postgres is connected it is the single source of truth for users;
// otherwise users live in memory (dev only — they are lost on restart).
// There is deliberately NO silent fallback from a failed DB write to memory: that created
// accounts which vanished on restart.
import { prisma, isPostgresConnected } from './db';
import { hashPassword } from './passwords';
import type { User, UserRole, UserSettings } from '../src/types';

export interface StoredUser extends User {
  passwordHash?: string | null;
  status: string; // "active" | "suspended"
}

export class EmailTakenError extends Error {
  constructor() {
    super('An account with this email already exists');
  }
}

const DEFAULT_SETTINGS: UserSettings = {
  dataSaver: true,
  preferredQuality: '64k',
  language: 'am',
  autoPlayNext: true,
};

const memoryUsers: StoredUser[] = [];

const db = () => (isPostgresConnected && prisma ? prisma : null);

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

function fromDb(row: any): StoredUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone ?? undefined,
    role: row.role as UserRole,
    avatarUrl: row.avatarUrl ?? undefined,
    settings: { ...DEFAULT_SETTINGS, ...(row.settings || {}) },
    onboardingCompleted: row.onboardingCompleted,
    savedGenres: row.savedGenres || [],
    savedArtists: row.savedArtists || [],
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt),
    passwordHash: row.passwordHash,
    status: row.status || 'active',
  };
}

/** Strip server-only fields before sending a user to any client. */
export function toPublicUser(u: StoredUser): User {
  const { passwordHash: _ph, status: _st, ...rest } = u;
  return { ...rest, isPro: hasProAccess(u) };
}

/** Pro access is decided on the server. Until payments exist, only staff (or an explicit flag) have it. */
export function hasProAccess(u: Pick<User, 'role' | 'isPro'>): boolean {
  return Boolean(u.isPro) || u.role === 'pro' || u.role === 'admin' || u.role === 'superadmin';
}

export async function findUserById(id: string): Promise<StoredUser | null> {
  const client = db();
  if (client) {
    const row = await client.user.findUnique({ where: { id } });
    return row ? fromDb(row) : null;
  }
  return memoryUsers.find((u) => u.id === id) || null;
}

export async function findUserByEmail(email: string): Promise<StoredUser | null> {
  const clean = normalizeEmail(email);
  const client = db();
  if (client) {
    const row = await client.user.findFirst({ where: { email: { equals: clean, mode: 'insensitive' } } });
    return row ? fromDb(row) : null;
  }
  return memoryUsers.find((u) => u.email.toLowerCase() === clean) || null;
}

/** Login identifier may be an email or a phone number. */
export async function findUserByLogin(identifier: string): Promise<StoredUser | null> {
  const clean = identifier.trim();
  if (clean.includes('@')) return findUserByEmail(clean);
  const client = db();
  if (client) {
    const row = await client.user.findFirst({ where: { phone: clean } });
    return row ? fromDb(row) : null;
  }
  return memoryUsers.find((u) => u.phone === clean) || null;
}

export async function createUser(data: {
  name: string;
  email: string;
  phone?: string;
  passwordHash?: string | null;
  role?: UserRole;
  avatarUrl?: string;
}): Promise<StoredUser> {
  const email = normalizeEmail(data.email);
  if (await findUserByEmail(email)) throw new EmailTakenError();

  const client = db();
  if (client) {
    try {
      const row = await client.user.create({
        data: {
          name: data.name,
          email,
          phone: data.phone || null,
          passwordHash: data.passwordHash || null,
          role: (data.role || 'listener') as any,
          avatarUrl: data.avatarUrl || null,
          settings: DEFAULT_SETTINGS as any,
        },
      });
      return fromDb(row);
    } catch (err: any) {
      if (err?.code === 'P2002') throw new EmailTakenError();
      throw err;
    }
  }

  const user: StoredUser = {
    id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: data.name,
    email,
    phone: data.phone,
    role: data.role || 'listener',
    avatarUrl: data.avatarUrl,
    settings: { ...DEFAULT_SETTINGS },
    onboardingCompleted: false,
    savedGenres: [],
    savedArtists: [],
    createdAt: new Date().toISOString(),
    passwordHash: data.passwordHash || null,
    status: 'active',
  };
  memoryUsers.push(user);
  return user;
}

export type UserPatch = Partial<
  Pick<StoredUser, 'role' | 'settings' | 'onboardingCompleted' | 'savedGenres' | 'savedArtists' | 'passwordHash' | 'status' | 'name' | 'avatarUrl'>
>;

export async function updateUser(id: string, patch: UserPatch): Promise<StoredUser | null> {
  const client = db();
  if (client) {
    try {
      const row = await client.user.update({ where: { id }, data: patch as any });
      return fromDb(row);
    } catch (err: any) {
      if (err?.code === 'P2025') return null; // not found
      throw err;
    }
  }
  const user = memoryUsers.find((u) => u.id === id);
  if (!user) return null;
  Object.assign(user, patch);
  return user;
}

/**
 * Creates (or promotes) the first superadmin from environment variables, replacing the old
 * hard-coded "type this email and you are superadmin" backdoor.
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
    if (existing.role !== 'superadmin') await updateUser(existing.id, { role: 'superadmin' });
    console.log(`✅ [AUTH]: Superadmin account ensured for ${normalizeEmail(email)}`);
    return;
  }

  if (!password || password.length < 12) {
    console.error('❌ [AUTH]: BOOTSTRAP_SUPERADMIN_PASSWORD must be set (min 12 chars) to create the superadmin account.');
    return;
  }

  try {
    const created = await createUser({
      name: process.env.BOOTSTRAP_SUPERADMIN_NAME || 'Zema Super Admin',
      email,
      passwordHash: await hashPassword(password),
      role: 'superadmin',
    });
    await updateUser(created.id, { onboardingCompleted: true });
    console.log(`✅ [AUTH]: Created superadmin account for ${normalizeEmail(email)}`);
  } catch (err) {
    if (err instanceof EmailTakenError) return; // created concurrently by another instance
    throw err;
  }
}
