// Chapa (Ethiopian payment gateway: Telebirr, CBE Birr, cards…) — https://developer.chapa.co
// Security model: we NEVER trust the browser redirect or the webhook body. A payment only counts
// after we call Chapa's verify endpoint with our secret key and the amount/currency match.

const apiBase = () => (process.env.CHAPA_API_BASE || 'https://api.chapa.co/v1').replace(/\/$/, '');
const secretKey = () => process.env.CHAPA_SECRET_KEY || '';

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
    throw new Error(`Chapa ${path} failed (${res.status}): ${msg}`);
  }
  return data;
}

/** Starts a hosted checkout and returns the URL to send the user to. */
export async function initializeChapaPayment(input: ChapaInitInput): Promise<string> {
  const data = await chapaFetch('/transaction/initialize', {
    method: 'POST',
    body: JSON.stringify({
      amount: String(input.amount),
      currency: input.currency,
      email: input.email,
      first_name: input.firstName,
      last_name: input.lastName,
      tx_ref: input.txRef,
      callback_url: input.callbackUrl,
      return_url: input.returnUrl,
      // Chapa limits: title <= 16 chars, description letters/numbers/spaces/.-_ only
      customization: { title: input.title.slice(0, 16), description: input.description.replace(/[^\w .-]/g, '').slice(0, 50) },
    }),
  });
  const url = data?.data?.checkout_url;
  if (data?.status !== 'success' || typeof url !== 'string') throw new Error('Chapa did not return a checkout URL');
  return url;
}

export interface ChapaVerification {
  paid: boolean;
  amount: number;
  currency: string;
  reference: string | null;
}

/** Asks Chapa (server-to-server) whether this transaction was actually paid. */
export async function verifyChapaPayment(txRef: string): Promise<ChapaVerification> {
  const data = await chapaFetch(`/transaction/verify/${encodeURIComponent(txRef)}`, { method: 'GET' });
  const d = data?.data || {};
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
