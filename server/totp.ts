// Two-step login for staff: standard authenticator-app codes (RFC 6238: SHA-1, 6 digits, 30 s).
// The secret is stored encrypted, every code works once, and one-use recovery codes cover a lost phone.
import nodeCrypto from 'node:crypto';
import type { User as DbUser } from '@prisma/client';
import { prisma } from './db';

const STEP_SECONDS = 30;
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function toBase32(buf: Buffer): string {
  let bits = '';
  for (const b of buf) bits += b.toString(2).padStart(8, '0');
  return (bits.match(/.{1,5}/g) || []).map((x) => B32[parseInt(x.padEnd(5, '0'), 2)]).join('');
}
function fromBase32(s: string): Buffer {
  const bits = [...s.replace(/=+$/, '')].map((c) => B32.indexOf(c).toString(2).padStart(5, '0')).join('');
  return Buffer.from((bits.match(/.{8}/g) || []).map((x) => parseInt(x, 2)));
}

export const newTotpSecret = () => toBase32(nodeCrypto.randomBytes(20));
export const currentStep = () => Math.floor(Date.now() / 1000 / STEP_SECONDS);

export function totpCode(secret: string, step: number): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const mac = nodeCrypto.createHmac('sha1', fromBase32(secret)).update(counter).digest();
  const at = mac[mac.length - 1] & 15;
  return String((mac.readUInt32BE(at) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}

/** The matching time step (one step of clock drift allowed either way), or null. */
export function matchTotp(secret: string, code: string, after = 0): number | null {
  if (!/^\d{6}$/.test(code)) return null;
  const now = currentStep();
  for (const step of [now, now - 1, now + 1]) {
    if (step > after && nodeCrypto.timingSafeEqual(Buffer.from(totpCode(secret, step)), Buffer.from(code))) return step;
  }
  return null;
}

// ---- Storage ----

const key = () => nodeCrypto.createHash('sha256').update(`zema-totp:${process.env.TOTP_ENCRYPTION_KEY || process.env.JWT_SECRET || 'zema-dev'}`).digest();

export function sealSecret(secret: string): string {
  const iv = nodeCrypto.randomBytes(12);
  const c = nodeCrypto.createCipheriv('aes-256-gcm', key(), iv);
  const data = Buffer.concat([c.update(secret, 'utf8'), c.final()]);
  return [iv, c.getAuthTag(), data].map((b) => b.toString('base64url')).join('.');
}
export function openSecret(sealed: string): string | null {
  try {
    const [iv, tag, data] = sealed.split('.').map((x) => Buffer.from(x, 'base64url'));
    const d = nodeCrypto.createDecipheriv('aes-256-gcm', key(), iv);
    d.setAuthTag(tag);
    return Buffer.concat([d.update(data), d.final()]).toString('utf8');
  } catch {
    return null; // the encryption key changed: use a recovery code and set it up again
  }
}

const normalizeRecovery = (c: string) => c.toUpperCase().replace(/[^A-Z2-7]/g, '');
export const hashRecovery = (c: string) => nodeCrypto.createHash('sha256').update(normalizeRecovery(c)).digest('hex');
/** Ten codes like ABCDE-FGHIJ (50 random bits each). */
export const newRecoveryCodes = () =>
  Array.from({ length: 10 }, () => {
    const s = toBase32(nodeCrypto.randomBytes(7)).slice(0, 10);
    return `${s.slice(0, 5)}-${s.slice(5)}`;
  });

// ---- Checking at sign-in ----

// Wrong codes are limited per account (not per network), so guessing from many addresses doesn't help.
const MAX_WRONG = 8;
const WINDOW_MS = 15 * 60_000;
const wrong = new Map<string, { count: number; until: number }>();

export type SecondStep = 'ok' | 'required' | 'wrong' | 'locked';

/** Checks the second step for an account that has it on. A correct code is used up. */
export async function checkSecondStep(user: DbUser, code: unknown): Promise<SecondStep> {
  if (!user.totpEnabledAt || !user.totpSecret) return 'ok';
  const given = typeof code === 'string' ? code.trim().slice(0, 40) : '';
  if (!given) return 'required';

  const w = wrong.get(user.id);
  if (w && w.until > Date.now() && w.count >= MAX_WRONG) return 'locked';

  const digits = given.replace(/\s/g, '');
  const secret = openSecret(user.totpSecret);
  const step = secret ? matchTotp(secret, digits, user.totpLastStep) : null;
  let ok = false;
  if (step !== null) {
    // Conditional update: the same code can't sign in twice, even at the same moment.
    ok = (await prisma.user.updateMany({ where: { id: user.id, totpLastStep: { lt: step } }, data: { totpLastStep: step } })).count === 1;
  } else if (normalizeRecovery(given).length === 10) {
    const hash = hashRecovery(given);
    // Removed in one statement, so a recovery code also works only once.
    ok = (await prisma.$executeRaw`UPDATE "User" SET "totpRecoveryHashes" = array_remove("totpRecoveryHashes", ${hash}) WHERE id = ${user.id} AND ${hash} = ANY("totpRecoveryHashes")`) === 1;
  }
  if (ok) {
    wrong.delete(user.id);
    return 'ok';
  }
  wrong.set(user.id, w && w.until > Date.now() ? { ...w, count: w.count + 1 } : { count: 1, until: Date.now() + WINDOW_MS });
  return 'wrong';
}
