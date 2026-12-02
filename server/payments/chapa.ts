// Chapa (Ethiopian payment gateway: Telebirr, CBE Birr, cards…).
// Two API versions, chosen by the kind of key:
//   CHAPA_TEST_… / CHAPA_LIVE_…  → v2 (https://docs.chapa.global/docs/v2), amounts in cents
//   CHASECK_TEST-… / CHASECK-…   → v1 (https://developer.chapa.co), amounts in birr
// Security model: we NEVER trust the browser redirect or the webhook body. A payment only counts
// after we call Chapa's verify endpoint with our secret key and the amount/currency match.

import { randomInt } from 'node:crypto';

const secretKey = () => (process.env.CHAPA_SECRET_KEY || '').trim();
const isV2 = () => secretKey().startsWith('CHAPA_');
const apiBase = () =>
  (process.env.CHAPA_API_BASE || (isV2() ? 'https://api.chapa.global/v2' : 'https://api.chapa.co/v1')).replace(/\/$/, '');

export const isChapaTestKey = () => /^(CHASECK_TEST-|CHAPA_TEST_)/.test(secretKey());

const REF_LENGTH = 20; // v2 refuses longer merchant references
const REF_CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789';
/** A new random payment reference: the prefix, then random letters and digits up to 20 characters. */
export function newTxRef(prefix: string): string {
  let ref = prefix;
  while (ref.length < REF_LENGTH) ref += REF_CHARS[randomInt(REF_CHARS.length)];
  return ref;
}

export const isChapaConfigured = () => Boolean(secretKey());

export interface ChapaInitInput {
  amount: number;
  currency: string;
  email: string;
  firstName: string;
  lastName: string;
  txRef: string;
  callbackUrl: string;
  returnUrl: string;
  title: string;
  description: string;
}

class ChapaError extends Error {
  constructor(message: string, readonly httpStatus: number, readonly code?: string) {
    super(message);
  }
}

async function chapaFetch(path: string, init: RequestInit): Promise<any> {
  const res = await fetch(`${apiBase()}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${secretKey()}`, 'Content-Type': 'application/json', ...(init.headers || {}) },
    signal: AbortSignal.timeout(15_000),
  });
  let data: any = null;
  try {
    data = await res.json();
  } catch {
    // non-JSON
  }
  if (!res.ok) {
    const msg = typeof data?.message === 'string' ? data.message : JSON.stringify(data?.message ?? data ?? res.status);
    throw new ChapaError(`Chapa ${path} failed (${res.status}): ${msg}`, res.status, data?.error?.code);
  }
  return data;
}

/** Starts a hosted checkout and returns the URL to send the user to. */
export async function initializeChapaPayment(input: ChapaInitInput): Promise<string> {
  // Chapa limits: title <= 16 chars, description letters/numbers/spaces/.-_ only
  const customization = { title: input.title.slice(0, 16), description: input.description.replace(/[^\w .-]/g, '').slice(0, 50) };
  const customer = { first_name: input.firstName, last_name: input.lastName, email: input.email };
  // v2 only takes HTTPS addresses, so on http://localhost they are left out.
  const httpsOnly = (url: string) => (url.startsWith('https://') ? url : undefined);
  const data = isV2()
    ? await chapaFetch('/payments/hosted', {
        method: 'POST',
        headers: { 'Idempotency-Key': input.txRef },
        body: JSON.stringify({
          amount: Math.round(input.amount * 100),
          currency: input.currency,
          merchant_reference: input.txRef,
          customer,
          callback_url: httpsOnly(input.callbackUrl),
          return_url: httpsOnly(input.returnUrl),
          customization,
        }),
      })
    : await chapaFetch('/transaction/initialize', {
        method: 'POST',
        body: JSON.stringify({
          amount: String(input.amount),
          currency: input.currency,
          ...customer,
          tx_ref: input.txRef,
          callback_url: input.callbackUrl,
          return_url: input.returnUrl,
          customization,
        }),
      });
  const url = data?.data?.checkout_url;
  if (data?.status !== 'success' || typeof url !== 'string') throw new Error('Chapa did not return a checkout URL');
  return url;
}

export interface ChapaVerification {
  paid: boolean;
  /** In birr, whichever API version answered. */
  amount: number;
  currency: string;
  reference: string | null;
}

/** Asks Chapa (server-to-server) whether this transaction was actually paid. */
export async function verifyChapaPayment(txRef: string): Promise<ChapaVerification> {
  const v2 = isV2();
  const ref = encodeURIComponent(txRef);
  let data: any;
  try {
    data = await chapaFetch(v2 ? `/payments/${ref}/verify` : `/transaction/verify/${ref}`, { method: 'GET' });
  } catch (err) {
    // Chapa doesn't know the payment (yet): not paid, rather than a server error.
    if (err instanceof ChapaError && (err.httpStatus === 404 || err.code === 'NOT_FOUND')) {
      return { paid: false, amount: 0, currency: '', reference: null };
    }
    throw err;
  }
  const d = data?.data || {};
  if (v2) {
    // The outer "success" only means the question was answered; data.status says whether money was paid.
    return {
      paid: data?.status === 'success' && d.status === 'SUCCESS' && d.merchant_reference === txRef,
      amount: Number(d.amount) / 100,
      currency: String(d.currency || ''),
      reference: d.chapa_reference ? String(d.chapa_reference) : null,
    };
  }
  return {
    paid: data?.status === 'success' && d.status === 'success' && d.tx_ref === txRef,
    amount: Number(d.amount),
    currency: String(d.currency || ''),
    reference: d.reference ? String(d.reference) : null,
  };
}

/** Optional webhook signature check (HMAC-SHA256 of the raw body with CHAPA_WEBHOOK_SECRET). */
export async function isValidChapaSignature(rawBody: Buffer, signatures: (string | undefined)[]): Promise<boolean> {
  const secret = process.env.CHAPA_WEBHOOK_SECRET;
  if (!secret) return true; // not configured: we still re-verify every payment with the API
  const { createHmac, timingSafeEqual } = await import('node:crypto');
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  return signatures.some((sig) => {
    if (!sig || sig.length !== expected.length) return false;
    return timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  });
}
