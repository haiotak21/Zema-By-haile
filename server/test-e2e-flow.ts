// Zema end-to-end + security regression tests.
//
//   TEST_DATABASE_URL=postgresql://localhost:5432/zema_test npm test
//
// Uses a DISPOSABLE database (wiped at start), a fake Chapa payment server, and no real R2/Gemini.
// Sessions are HttpOnly cookies, so each simulated browser has its own small cookie jar.
import './test-env'; // must be the first import (see test-env.ts)
import http from 'http';
import nodeFs from 'node:fs';
import { execFileSync as nodeExecFileSync } from 'node:child_process';
import ffmpegStatic from 'ffmpeg-static';
import { createApp } from './app';
import { prisma } from './db';
import { ensureBootstrapSuperadmin, createUser } from './users';
import { hashPassword } from './passwords';
import { seed } from '../prisma/seed';
import { testOutbox } from './email';
import { parseFfmpegDuration } from './transcoder';
import { splitLargestRemainder, monthBounds, periodOf } from './royalties';
import { normaliseEthiopianPhone } from './payoutMethods';
import { metaForPath, injectMeta, isSharePath } from './shareMeta';
import { phoneticKey, skeleton, invalidateSearchIndex } from './search';
import { runScheduledPublishing } from './scheduled';
import { isKnownPath as isKnownAppPath } from '../src/lib/routes';

const PORT = 3008;
const CHAPA_PORT = 3018;
const BASE_URL = `http://localhost:${PORT}`;
const RUN = Date.now();

process.env.BOOTSTRAP_SUPERADMIN_EMAIL = `e2e_super_${RUN}@zema.test`;
process.env.BOOTSTRAP_SUPERADMIN_PASSWORD = 'e2e-super-password-123';
process.env.CHAPA_SECRET_KEY = 'CHAPA_TEST_fake';
process.env.CHAPA_API_BASE = `http://localhost:${CHAPA_PORT}/v2`;
process.env.APP_URL = BASE_URL;

let failures = 0;
let passes = 0;
function check(cond: unknown, label: string, detail?: unknown) {
  if (cond) {
    passes++;
    console.log(`   ✅ ${label}`);
  } else {
    failures++;
    console.log(`   ❌ ${label}${detail !== undefined ? ` — ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}`);
  }
}

class Browser {
  cookies: Record<string, string> = {};
  async req(path: string, init: RequestInit & { json?: unknown } = {}) {
    const headers: Record<string, string> = { ...(init.headers as Record<string, string>) };
    const cookie = Object.entries(this.cookies)
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
    if (cookie) headers.Cookie = cookie;
    let body = init.body;
    if (init.json !== undefined) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(init.json);
    }
    const res = await fetch(`${BASE_URL}${path}`, { ...init, headers, body });
    for (const c of res.headers.getSetCookie()) {
      const [pair] = c.split(';');
      const [name, ...rest] = pair.split('=');
      const value = rest.join('=');
      if (/Max-Age=0/.test(c) || value === '') delete this.cookies[name.trim()];
      else this.cookies[name.trim()] = value;
    }
    const text = await res.text();
    let data: any = text;
    try {
      data = JSON.parse(text);
    } catch {
      // not JSON
    }
    return { status: res.status, data, setCookie: res.headers.getSetCookie() };
  }
  signUp(name: string, email: string, password: string) {
    return this.req('/api/auth/register', { method: 'POST', json: { name, email, password } });
  }
  signIn(email: string, password: string) {
    return this.req('/api/auth/login', { method: 'POST', json: { emailOrPhone: email, password } });
  }
}

// A tiny valid WAV file (0.1s of silence) so the upload path receives real audio bytes.
const TINY_PNG = Buffer.from('89504e470d0a1a0a0000000d4948445200000001000000010806000000', 'hex');
const TINY_JPEG = Buffer.from('ffd8ffe000104a46494600010100000100010000ffd9', 'hex');
function applicationForm(fields: Record<string, string>, file: Buffer, name: string): FormData {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) form.append(k, v);
  form.append('idDocument', new Blob([file]), name);
  return form;
}

function tinyWav(): Blob {
  const samples = 800;
  const buf = Buffer.alloc(44 + samples * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + samples * 2, 4);
  buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(8000, 24);
  buf.writeUInt32LE(16000, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(samples * 2, 40);
  return new Blob([buf], { type: 'audio/wav' });
}

// ---- Fake Chapa: records initialized transactions; tests decide what "verify" reports. ----
const chapaTx = new Map<string, { amount: number; currency: string; paidAmount?: number }>();
function startFakeChapa() {
  return http
    .createServer((req, res) => {
      const send = (code: number, body: unknown) => {
        res.writeHead(code, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(body));
      };
      const key = req.url?.startsWith('/v2/') ? 'CHAPA_TEST_fake' : 'CHASECK_TEST-fake';
      if (req.headers.authorization !== `Bearer ${key}`) return send(401, { message: 'bad key' });
      let raw = '';
      req.on('data', (c) => (raw += c));
      req.on('end', () => {
        // v2: cents, short references, Idempotency-Key, HTTPS addresses only, capital-letter statuses.
        const fail = (code: number, error: string) => send(code, { status: 'error', message: error, error: { code: error, details: null } });
        if (req.method === 'POST' && req.url === '/v2/payments/hosted') {
          const b = JSON.parse(raw);
          if (!req.headers['idempotency-key']) return fail(400, 'MISSING_REQUIRED_FIELD');
          if (!Number.isInteger(b.amount) || b.amount < 100 || !b.merchant_reference || b.merchant_reference.length > 20) return fail(400, 'INVALID_VALUE');
          if ([b.callback_url, b.return_url].some((u) => u !== undefined && !u.startsWith('https://'))) return fail(400, 'INVALID_FORMAT');
          if (chapaTx.has(b.merchant_reference)) return fail(409, 'INVALID_STATE');
          chapaTx.set(b.merchant_reference, { amount: b.amount / 100, currency: b.currency });
          return send(200, { status: 'success', data: { checkout_url: `https://checkout.chapa.test/${b.merchant_reference}` } });
        }
        const m2 = /^\/v2\/payments\/([^/]+)\/verify$/.exec(req.url || '');
        if (req.method === 'GET' && m2) {
          const ref = decodeURIComponent(m2[1]);
          const tx = chapaTx.get(ref);
          if (!tx) return fail(404, 'NOT_FOUND');
          const paid = tx.paidAmount !== undefined;
          return send(200, {
            status: 'success',
            data: { status: paid ? 'SUCCESS' : 'PENDING', merchant_reference: ref, chapa_reference: 'CHREF', amount: (tx.paidAmount ?? tx.amount) * 100, currency: tx.currency },
          });
        }
        if (req.method === 'POST' && req.url === '/v1/transaction/initialize') {
          const b = JSON.parse(raw);
          chapaTx.set(b.tx_ref, { amount: Number(b.amount), currency: b.currency });
          return send(200, { status: 'success', data: { checkout_url: `https://checkout.chapa.test/${b.tx_ref}` } });
        }
        const m = /^\/v1\/transaction\/verify\/(.+)$/.exec(req.url || '');
        if (req.method === 'GET' && m) {
          const ref = decodeURIComponent(m[1]);
          const tx = chapaTx.get(ref);
          if (!tx || tx.paidAmount === undefined) return send(200, { status: 'success', data: { status: 'pending', tx_ref: ref } });
          return send(200, {
            status: 'success',
            data: { status: 'success', tx_ref: ref, amount: tx.paidAmount, currency: tx.currency, reference: 'CHAPA-REF' },
          });
        }
        send(404, { message: 'not found' });
      });
    })
    .listen(CHAPA_PORT);
}

/** The most recent link of a given kind emailed to this address (tests read the in-memory outbox). */
function lastLink(to: string, kind: 'verify-email' | 'reset-password'): string | null {
  const mail = [...testOutbox].reverse().find((m) => m.to === to && m.text.includes(`/${kind}?token=`));
  const m = mail && new RegExp(`/${kind}\\?token=([A-Za-z0-9_-]+)`).exec(mail.text);
  return m ? m[1] : null;
}

/** Confirms an account's email the way a user would: by using the emailed link. */
async function confirmEmail(email: string) {
  const token = lastLink(email, 'verify-email');
  const r = await fetch(`${BASE_URL}/api/auth/verify-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  });
  return r.status;
}

async function resetDatabase() {
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  if (tables.length) {
    await prisma.$executeRawUnsafe(`TRUNCATE ${tables.map((t) => `"${t.tablename}"`).join(', ')} RESTART IDENTITY CASCADE`);
  }
}

async function run() {
  console.log(`🚀 [E2E] Zema test server on ${BASE_URL}\n`);
  await resetDatabase();
  await seed();
  await ensureBootstrapSuperadmin();

  const server = http.createServer(createApp()).listen(PORT);
  const chapa = startFakeChapa();
  await new Promise((r) => setTimeout(r, 100));

  try {
    const anon = new Browser();
    const listener = new Browser();
    const listenerEmail = `teddy_${RUN}@zema.test`;
    const listenerPassword = 'listener-pass-123';

    console.log('1️⃣  Registration');
    const weak = await new Browser().signUp('Weak', `weak_${RUN}@zema.test`, 'short');
    check(weak.status === 400, 'Short password rejected', weak.data);

    const escalate = new Browser();
    const esc = await escalate.req('/api/auth/register', {
      method: 'POST',
      json: { name: 'Mallory', email: `mallory_${RUN}@zema.test`, password: 'mallory-pass-123', role: 'superadmin' },
    });
    check(esc.status === 201 && esc.data.user?.role === 'listener', '`role` in sign-up body is ignored (became listener)', esc.data);
    check((await escalate.req('/api/admin/metrics')).status === 403, 'Self-declared superadmin cannot reach admin API');

    const reg = await listener.signUp('Tewodros Kassahun', listenerEmail, listenerPassword);
    check(reg.status === 201 && reg.data.user?.role === 'listener', 'Listener registered', reg.data);
    check(!('token' in reg.data) && !('refreshToken' in reg.data), 'Tokens are not exposed in the JSON body');
    check(reg.data.user && !('passwordHash' in reg.data.user) && !('tokenVersion' in reg.data.user), 'No server-only fields sent to client');
    check(reg.setCookie.some((c) => c.startsWith('zema_token=') && /HttpOnly/i.test(c)), 'HttpOnly access cookie set');
    const dbUser = await prisma.user.findUnique({ where: { id: reg.data.user.id } });
    check(dbUser?.passwordHash?.startsWith('scrypt$'), 'User persisted in Postgres with a hashed password');
    const dup = await new Browser().signUp('Dup', listenerEmail.toUpperCase(), 'another-pass-123');
    check(dup.status === 409, 'Duplicate email (case-insensitive) rejected', dup.status);

    console.log('\n2️⃣  Login');
    check((await new Browser().req('/api/auth/login', { method: 'POST', json: { email: listenerEmail } })).status === 400, 'Login without password rejected');
    const wrongPw = await new Browser().signIn(listenerEmail, 'wrong-password');
    check(wrongPw.status === 401, 'Wrong password rejected', wrongPw.status);
    const unknown = await new Browser().signIn(`nobody_${RUN}@zema.test`, 'whatever-123');
    check(unknown.status === 401 && unknown.data.error === wrongPw.data.error, 'Unknown account gives same error as wrong password');
    check((await new Browser().req('/api/auth/login', { method: 'POST', json: { email: 'haileatzema@gmail.com' } })).status !== 200, 'Old hard-coded superadmin email no longer logs in');
    const login = await new Browser().signIn(listenerEmail.toUpperCase(), listenerPassword);
    check(login.status === 200 && login.data.user?.email === listenerEmail, 'Correct password logs in (email case-insensitive)', login.data);
    const fakeGoogle = await new Browser().req('/api/auth/google', { method: 'POST', json: { idToken: 'forged.token.value' } });
    check(fakeGoogle.status === 401, 'Forged Google ID token rejected', fakeGoogle.status);
    {
      // A well-formed token with the right audience/issuer but signed by us (not Google) must be rejected.
      const { generateKeyPair, SignJWT } = await import('jose');
      const { privateKey } = await generateKeyPair('RS256');
      const pid = 'qualified-stronghold-86rpq';
      const forged = await new SignJWT({ email: 'victim@zema.test', email_verified: true, name: 'Victim' })
        .setProtectedHeader({ alg: 'RS256', kid: 'not-a-google-key' })
        .setSubject('attacker')
        .setAudience(pid)
        .setIssuer(`https://securetoken.google.com/${pid}`)
        .setIssuedAt()
        .setExpirationTime('1h')
        .sign(privateKey);
      const forgedRes = await new Browser().req('/api/auth/google', { method: 'POST', json: { idToken: forged } });
      check(forgedRes.status === 401, 'Google token signed by anyone but Google is rejected', forgedRes.status);
      const unsigned = `${Buffer.from(JSON.stringify({ alg: 'none' })).toString('base64url')}.${Buffer.from(JSON.stringify({ aud: pid, iss: `https://securetoken.google.com/${pid}`, sub: 'x', email: 'victim@zema.test', email_verified: true })).toString('base64url')}.`;
      check((await new Browser().req('/api/auth/google', { method: 'POST', json: { idToken: unsigned } })).status === 401, 'Unsigned ("alg: none") Google token rejected');
    }

    console.log('\n3️⃣  Tokens, refresh & revocation');
    const refreshAsAccess = await fetch(`${BASE_URL}/api/auth/me`, { headers: { Cookie: `zema_token=${listener.cookies.zema_refresh_token}` } });
    check(refreshAsAccess.status === 401, 'Refresh token cannot be used as an access token');
    const accessAsRefresh = await fetch(`${BASE_URL}/api/auth/refresh`, { method: 'POST', headers: { Cookie: `zema_refresh_token=${listener.cookies.zema_token}` } });
    check(accessAsRefresh.status === 401, 'Access token cannot be used as a refresh token');
    const refresh = await listener.req('/api/auth/refresh', { method: 'POST' });
    check(refresh.status === 200 && refresh.data.user?.id === reg.data.user.id, 'Silent refresh via cookie works', refresh.data);

    const twoDevices = new Browser();
    await twoDevices.signUp('Two Devices', `two_${RUN}@zema.test`, 'two-devices-pass');
    const otherDevice = new Browser();
    await otherDevice.signIn(`two_${RUN}@zema.test`, 'two-devices-pass');
    await twoDevices.req('/api/auth/logout-all', { method: 'POST' });
    const otherRefresh = await otherDevice.req('/api/auth/refresh', { method: 'POST' });
    check(otherRefresh.status === 401, '"Sign out everywhere" revokes sessions on other devices', otherRefresh.status);

    const pwUser = new Browser();
    await pwUser.signUp('Pw User', `pw_${RUN}@zema.test`, 'old-password-1');
    const pwOther = new Browser();
    await pwOther.signIn(`pw_${RUN}@zema.test`, 'old-password-1');
    const badChange = await pwUser.req('/api/auth/change-password', { method: 'POST', json: { currentPassword: 'nope', newPassword: 'new-password-1' } });
    check(badChange.status === 401, 'Change password requires the current password');
    const change = await pwUser.req('/api/auth/change-password', { method: 'POST', json: { currentPassword: 'old-password-1', newPassword: 'new-password-1' } });
    check(change.status === 200 && (await pwUser.req('/api/auth/me')).status === 200, 'Password changed; this device stays signed in');
    check((await pwOther.req('/api/auth/refresh', { method: 'POST' })).status === 401, 'Password change signs out other devices');
    check((await new Browser().signIn(`pw_${RUN}@zema.test`, 'new-password-1')).status === 200, 'New password works');

    console.log('\n4️⃣  Unauthenticated access is blocked');
    check((await anon.req('/api/artist/upload-song', { method: 'POST', body: new FormData() })).status === 401, 'Upload requires sign-in');
    check((await anon.req('/api/lyrics/song-1', { method: 'POST', json: { plainText: 'spam' } })).status === 401, 'Editing lyrics requires sign-in');
    check((await anon.req('/api/onboarding/save', { method: 'POST', json: { genres: ['x'] } })).status === 401, 'Onboarding requires sign-in');
    check((await anon.req('/api/ai/generate-music', { method: 'POST', json: { prompt: 'x' } })).status === 401, 'AI music generation requires sign-in');
    check((await anon.req('/api/payments/checkout', { method: 'POST', json: { plan: 'pro_monthly' } })).status === 401, 'Checkout requires sign-in');
    const unknownApi = await anon.req('/api/does-not-exist');
    check(unknownApi.status === 404 && unknownApi.data?.error, 'Unknown API route returns JSON 404');

    console.log('\n5️⃣  Seeded catalog served from Postgres');
    const songs = await anon.req('/api/songs');
    check(Array.isArray(songs.data) && songs.data.length >= 5 && songs.data[0].coverUrl && songs.data[0].fileUrls, 'Song list comes from the DB in the frontend shape', songs.data?.length);
    const artists = await anon.req('/api/artists');
    check(Array.isArray(artists.data) && artists.data.some((a: any) => a.id === 'artist-1'), 'Artists come from the DB');
    const lyrics = await anon.req('/api/lyrics/song-1');
    check(lyrics.status === 200 && typeof lyrics.data.plainText === 'string' && Array.isArray(lyrics.data.lrcLines), 'Lyrics come from the DB');

    console.log('\n6️⃣  Artist application & approval');
    check((await listener.req('/api/artist/upload-song', { method: 'POST', body: new FormData() })).status === 403, 'Listener cannot upload before approval');
    const noId = await listener.req('/api/artist/apply', { method: 'POST', json: { stageName: 'Teddy Test' } });
    check(noId.status === 400 && noId.data.code === 'ID_DOCUMENT_REQUIRED', 'Application without proof of identity rejected');
    const fakeId = await listener.req('/api/artist/apply', { method: 'POST', body: applicationForm({ stageName: 'Teddy Test' }, Buffer.from('<script>alert(1)</script> not an image'), 'id.png') });
    check(fakeId.status === 400, 'A file that only pretends to be an image is rejected');
    const apply = await listener.req('/api/artist/apply', {
      method: 'POST',
      body: applicationForm(
        { stageName: 'Teddy Test', bio: 'E2E artist', genres: JSON.stringify(['Tizita']), socials: JSON.stringify({ instagram: '@teddy' }), portfolioLink: 'https://example.com/teddy' },
        TINY_PNG,
        '../../etc/passport scan.png'
      ),
    });
    check(apply.status === 201 && apply.data.application?.idDocument?.fileName === 'passport scan.png', 'Application submitted with an ID document (safe file name)', apply.data);
    check(
      apply.data.application?.genres?.[0] === 'Tizita' && apply.data.application?.socialLinks?.instagram === '@teddy' && apply.data.application?.portfolioLink === 'https://example.com/teddy',
      'Genres, socials and portfolio link are saved'
    );
    check((await listener.req('/api/artist/apply', { method: 'POST', body: applicationForm({ stageName: 'Again' }, TINY_PNG, 'id.png') })).status === 409, 'Second pending application rejected');
    const myApp = await listener.req('/api/artist/application');
    check(myApp.data.application?.status === 'pending' && myApp.data.application?.idDocument && !('data' in myApp.data.application.idDocument), 'Applicant can see their application status (no file bytes returned)');
    const replaceForm = new FormData();
    replaceForm.append('idDocument', new Blob([TINY_JPEG], { type: 'image/jpeg' }), 'clearer.jpg');
    check((await listener.req('/api/artist/application/id-document', { method: 'POST', body: replaceForm })).data.fileName === 'clearer.jpg', 'Applicant can replace the ID document while pending');

    const superadmin = new Browser();
    const superLogin = await superadmin.signIn(process.env.BOOTSTRAP_SUPERADMIN_EMAIL!, process.env.BOOTSTRAP_SUPERADMIN_PASSWORD!);
    check(superLogin.status === 200 && superLogin.data.user?.role === 'superadmin' && superLogin.data.user?.isPro, 'Bootstrap superadmin logs in (staff have Pro)', superLogin.data);

    const adminBrowser = new Browser();
    const adminEmail = `e2e_admin_${RUN}@zema.test`;
    await adminBrowser.signUp('Staff Admin', adminEmail, 'admin-pass-1234');
    check((await listener.req('/api/admin/users/role', { method: 'PATCH', json: { email: listenerEmail, role: 'admin' } })).status === 403, 'Listener cannot change roles');
    const promote = await superadmin.req('/api/admin/users/role', { method: 'PATCH', json: { email: adminEmail, role: 'admin' } });
    check(promote.status === 200 && promote.data.user?.role === 'admin', 'Superadmin promoted a staff admin', promote.data);
    check((await adminBrowser.req('/api/admin/metrics')).status === 200, 'Promotion applies to admin routes immediately (role read from DB)');
    await adminBrowser.req('/api/auth/refresh', { method: 'POST' }); // the app does this on load; updates the role in the cookie

    const apps = await adminBrowser.req('/api/admin/artist-applications?status=pending');
    check(apps.data.some((a: any) => a.id === apply.data.application.id && a.userEmail === listenerEmail), 'Admin sees pending applications with applicant details');
    check(apps.data.find((a: any) => a.id === apply.data.application.id)?.userEmailVerified === false, 'Admin sees that the applicant has not confirmed their email');
    const listedApp = apps.data.find((a: any) => a.id === apply.data.application.id);
    check(listedApp?.idDocument?.mimeType === 'image/jpeg' && !('data' in listedApp.idDocument), 'Admin list shows ID document details, not the file');
    const docUrl = `/api/admin/artist-applications/${apply.data.application.id}/id-document`;
    check((await new Browser().req(docUrl)).status === 401 && (await listener.req(docUrl)).status === 403, 'Only staff can open ID documents');
    const docRes = await fetch(`${BASE_URL}${docUrl}`, { headers: { Cookie: Object.entries(adminBrowser.cookies).map(([k, v]) => `${k}=${v}`).join('; ') } });
    const docBytes = Buffer.from(await docRes.arrayBuffer());
    check(
      docRes.status === 200 && docRes.headers.get('content-type') === 'image/jpeg' && /no-store/.test(docRes.headers.get('cache-control') || '') && docBytes.equals(TINY_JPEG),
      'Staff can view the ID document (not cached)'
    );
    check(Boolean(await prisma.auditLog.findFirst({ where: { action: 'VIEW_ID_DOCUMENT', targetId: apply.data.application.id } })), 'Viewing an ID document is audited');
    const earlyApprove = await adminBrowser.req(`/api/admin/artist-applications/${apply.data.application.id}`, { method: 'PATCH', json: { status: 'approved' } });
    check(earlyApprove.status === 409 && earlyApprove.data.code === 'EMAIL_NOT_VERIFIED', 'Cannot approve an applicant with an unconfirmed email', earlyApprove.data);
    check((await confirmEmail(listenerEmail)) === 200, 'Applicant confirmed their email via the emailed link');
    const approve = await adminBrowser.req(`/api/admin/artist-applications/${apply.data.application.id}`, { method: 'PATCH', json: { status: 'approved' } });
    check(approve.status === 200 && approve.data.newArtist?.userId === reg.data.user.id, 'Application approved; artist profile linked to user', approve.data);
    check(approve.data.newArtist?.name === 'Teddy Test', 'Public artist name is the stage name, not the legal name');
    check((await adminBrowser.req(`/api/admin/artist-applications/${apply.data.application.id}`, { method: 'PATCH', json: { status: 'approved' } })).status === 409, 'Cannot approve the same application twice');
    const purged = await prisma.artistApplication.findUnique({ where: { id: apply.data.application.id }, include: { idDocument: true } });
    check(purged?.idDocument === null && purged?.idDocumentDeletedAt instanceof Date && (await adminBrowser.req(docUrl)).status === 404, 'ID document deleted once the application is decided');
    const escalateUser = await prisma.user.findFirst({ where: { email: `mallory_${RUN}@zema.test` } });
    if (escalateUser) {
      check((await escalate.req(`/api/admin/users/${escalateUser.id}/confirm-email`, { method: 'POST' })).status === 403, 'Only staff can mark an email as confirmed');
      const manual = await adminBrowser.req(`/api/admin/users/${escalateUser.id}/confirm-email`, { method: 'POST' });
      const manualUser = await prisma.user.findUnique({ where: { id: escalateUser.id } });
      check(
        manual.status === 200 && manualUser?.emailVerified === true && Boolean(await prisma.auditLog.findFirst({ where: { action: 'MANUAL_EMAIL_CONFIRM', targetId: escalateUser.id } })),
        'Staff can mark an email as confirmed (audited)'
      );
      const legacy = await prisma.artistApplication.create({ data: { userId: escalateUser.id, stageName: 'Legacy Applicant' } });
      const legacyApprove = await adminBrowser.req(`/api/admin/artist-applications/${legacy.id}`, { method: 'PATCH', json: { status: 'approved' } });
      check(legacyApprove.status === 409 && legacyApprove.data.code === 'ID_DOCUMENT_MISSING', 'Cannot approve an application without an ID document', legacyApprove.data);
      await prisma.artistApplication.delete({ where: { id: legacy.id } });
    } else {
      check(false, 'Escalation test user exists');
    }
    const artistRefresh = await listener.req('/api/auth/refresh', { method: 'POST' });
    check(artistRefresh.data.user?.role === 'artist', 'Applicant is now an artist after refresh', artistRefresh.data);
    const artistId = approve.data.newArtist.id;

    console.log('\n7️⃣  Upload');
    const noFile = new FormData();
    noFile.append('title', 'No audio');
    check((await listener.req('/api/artist/upload-song', { method: 'POST', body: noFile })).status === 400, 'Upload without an audio file rejected');

    const form = new FormData();
    form.append('audioFile', tinyWav(), 'tikur-sew.wav');
    form.append('title', 'Tikur Sew');
    form.append('amharicTitle', 'ጥቁር ሰው');
    form.append('genre', 'Ethio-Pop');
    form.append('artistId', 'artist-1'); // attempt to upload as a seed artist — must be ignored
    form.append('lyricsText', 'ጥቁር ሰው የነፃነት አርማ');
    form.append('releaseDate', '2012-06-15');
    form.append('recordLabel', 'Addis Records');
    form.append('isrc', `et-zm${RUN % 10}-12-${String(RUN).slice(-5)}`);
    form.append('upc', '036000291452');
    form.append('copyrightOwner', 'Test Artist Music');
    form.append('copyrightYear', '2012');
    form.append('explicit', 'true');
    form.append('credits', JSON.stringify([{ name: 'Abebe Songwriter', role: 'Songwriter' }, { name: '  ', role: 'Producer' }, { name: 'Odd Role', role: 'Boss' }]));
    nodeFs.mkdirSync(`${process.cwd()}/scratch`, { recursive: true });
    const coverPath = `${process.cwd()}/scratch/test-cover-${RUN}.png`;
    nodeExecFileSync(ffmpegStatic as unknown as string, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=blue:s=1200x900', '-frames:v', '1', coverPath]);
    const coverBytes = nodeFs.readFileSync(coverPath);
    nodeFs.rmSync(coverPath, { force: true });
    const badCover = new FormData();
    badCover.append('audioFile', tinyWav(), 'x.wav');
    badCover.append('coverArt', new Blob([Buffer.from('not an image at all')], { type: 'image/png' }), 'c.png');
    for (const [field, value, why] of [
      ['isrc', 'ABC123', 'A wrong ISRC is refused'],
      ['upc', '036000291453', 'A UPC with a wrong check digit is refused'],
      ['releaseDate', '2999-01-01', 'A release date in the future is refused'],
      ['copyrightYear', '1700', 'An impossible copyright year is refused'],
    ] as const) {
      const bad = new FormData();
      bad.append('audioFile', tinyWav(), 'x.wav');
      bad.append(field, value);
      const r = await listener.req('/api/artist/upload-song', { method: 'POST', body: bad });
      check(r.status === 400 && r.data.code === 'BAD_RIGHTS', why, r.data);
    }
    const badCoverRes = await listener.req('/api/artist/upload-song', { method: 'POST', body: badCover });
    check(badCoverRes.status === 400 && /Cover art/.test(badCoverRes.data.error || ''), 'A broken cover image is rejected before the audio is processed', badCoverRes.data);
    form.append('coverArt', new Blob([coverBytes], { type: 'image/png' }), 'cover.png');
    const upload = await listener.req('/api/artist/upload-song', { method: 'POST', body: form });
    check(upload.status === 201 && upload.data.song?.artistId === artistId, 'Upload credited to the signed-in artist, not the artistId in the body', upload.data);
    const songId = upload.data.song?.id;
    const up = upload.data.song || {};
    check(
      up.releaseDate === '2012-06-15' && up.recordLabel === 'Addis Records' && /^ETZM\d12\d{5}$/.test(up.isrc || '') && up.upc === '036000291452' && up.copyrightOwner === 'Test Artist Music' && up.copyrightYear === 2012 && up.explicit === true,
      'Release date, label, ISRC, UPC, copyright and explicit from the form are saved',
      up
    );
    check(JSON.stringify(up.credits) === JSON.stringify([{ name: 'Abebe Songwriter', role: 'Songwriter' }, { name: 'Odd Role', role: 'Musician' }]), 'Credits are saved; empty names dropped, unknown roles become Musician', up.credits);
    const dupIsrc = new FormData();
    dupIsrc.append('audioFile', tinyWav(), 'x.wav');
    dupIsrc.append('isrc', up.isrc || 'x');
    const dupRes = await listener.req('/api/artist/upload-song', { method: 'POST', body: dupIsrc });
    check(dupRes.status === 409 && dupRes.data.code === 'ISRC_TAKEN', 'Two songs cannot share an ISRC', dupRes.data);
    const coverRes = await fetch(`${BASE_URL}${upload.data.song?.coverUrl}`);
    check(upload.data.song?.coverUrl?.startsWith('/api/media/images/') && coverRes.status === 200 && coverRes.headers.get('content-type') === 'image/jpeg', 'Uploaded cover art is saved (square JPEG) and served', upload.data.song?.coverUrl);
    const mySongs = await listener.req('/api/artist/songs');
    check(mySongs.data.length === 1 && mySongs.data[0].id === songId, "Artist's own song list shows only their songs");

    console.log('\n8️⃣  Moderation');
    const pendingPublic = await anon.req('/api/songs?approvedOnly=false');
    check(!pendingPublic.data.some((s: any) => s.id === songId), 'Pending song hidden from the public list');
    check((await adminBrowser.req('/api/songs?approvedOnly=false')).data.some((s: any) => s.id === songId), 'Pending song visible to staff');
    check((await anon.req(`/api/songs/${songId}/stream`)).status === 403, 'Pending song cannot be streamed publicly');
    check((await listener.req(`/api/songs/${songId}/stream`)).status === 200, 'Artist can preview their own pending song');
    check((await anon.req(`/api/lyrics/${songId}`)).status === 404, 'Pending lyrics hidden from the public');
    check((await listener.req('/api/lyrics/song-1', { method: 'POST', json: { plainText: 'hijack' } })).status === 403, "Artist cannot edit another artist's lyrics");
    check((await listener.req(`/api/lyrics/${songId}`, { method: 'POST', json: { plainText: 'ጥቁር ሰው', lrcLines: [{ time: 1, text: 'ጥቁር ሰው' }] } })).status === 200, 'Artist can edit their own lyrics');

    const pending = await adminBrowser.req('/api/admin/pending-approvals');
    check(pending.data.pendingSongs.some((s: any) => s.id === songId) && pending.data.pendingLyrics.some((l: any) => l.songId === songId), 'Pending song and lyrics appear in the admin queue');
    check((await adminBrowser.req(`/api/admin/songs/${songId}/approve`, { method: 'PATCH' })).status === 200, 'Admin approved the song');
    const lyr = pending.data.pendingLyrics.find((l: any) => l.songId === songId);
    check((await adminBrowser.req('/api/admin/moderate-lyrics', { method: 'POST', json: { lyricsId: lyr?.id, approve: true } })).status === 200, 'Admin approved the lyrics');
    const stream = await anon.req(`/api/songs/${songId}/stream?quality=192k`);
    check(stream.status === 200 && stream.data.streamUrl, 'Approved song streams publicly', stream.data);
    check((await anon.req(`/api/lyrics/${songId}`)).status === 200, 'Approved lyrics are public');

    // A second upload gets rejected and leaves the queue.
    const form2 = new FormData();
    form2.append('audioFile', tinyWav(), 'b.wav');
    form2.append('title', 'Rejected One');
    const up2 = await listener.req('/api/artist/upload-song', { method: 'POST', body: form2 });
    check(up2.status === 201 && !up2.data.song?.amharicTitle && up2.data.song?.coverUrl && !up2.data.song.coverUrl.startsWith('/api/media/images/'), 'No Amharic title is invented; songs without a cover get the default');
    const rej = await adminBrowser.req('/api/admin/moderate-song', { method: 'POST', json: { songId: up2.data.song?.id, approve: false, reason: 'Poor audio' } });
    check(rej.status === 200 && rej.data.song?.approved === false, 'Admin rejected a song');
    const afterRej = await adminBrowser.req('/api/admin/pending-approvals');
    check(!afterRej.data.pendingSongs.some((s: any) => s.id === up2.data.song?.id), 'Rejected song leaves the pending queue');

    console.log('\n9️⃣  Plays, library, search');
    const p1 = await anon.req(`/api/songs/${songId}/play`, { method: 'POST' });
    const p2 = await anon.req(`/api/songs/${songId}/play`, { method: 'POST' });
    check(p1.data.playCount === 1 && p2.data.counted === false, 'Rapid repeat plays are not double-counted', [p1.data, p2.data]);
    check((await prisma.playEvent.count({ where: { songId } })) === 1, 'Play recorded as a PlayEvent row');

    const pl = await listener.req('/api/playlists', { method: 'POST', json: { title: 'Ethio-Jazz Favorites', songIds: [songId, 'does-not-exist'] } });
    check(pl.status === 201 && pl.data.songIds?.length === 1, 'Playlist created; unknown song ids dropped', pl.data);
    check((await listener.req(`/api/playlists/${pl.data.id}/songs`, { method: 'POST', json: { songId: 'song-1' } })).data.songIds?.length === 2, 'Song added to own playlist');
    check((await escalate.req(`/api/playlists/${pl.data.id}/songs`, { method: 'POST', json: { songId: 'song-3' } })).status === 403, "Cannot add to someone else's playlist");
    check((await new Browser().req(`/api/playlists/${pl.data.id}`)).status === 404, 'Private playlist hidden from others');
    const myLists = await listener.req('/api/playlists');
    check(Array.isArray(myLists.data) && myLists.data.length === 1, 'Playlists persisted and listed for the owner');
    {
      const open1 = await listener.req(`/api/playlists/${pl.data.id}`);
      const added1 = open1.data.addedAt || {};
      check(open1.data.isOwner === true && open1.data.ownerName && Object.keys(added1).length === 2 && open1.data.hasCustomCover === false, 'A playlist shows its owner and when each song was added', open1.data);
      check(myLists.data[0].covers?.length >= 1, 'Playlist tiles get song covers for the mosaic');
      await new Promise((r) => setTimeout(r, 20));
      await listener.req(`/api/playlists/${pl.data.id}`, { method: 'PATCH', json: { songIds: [...open1.data.songIds].reverse() } });
      const open2 = await listener.req(`/api/playlists/${pl.data.id}`);
      check(open2.data.songIds[0] === open1.data.songIds[1] && open2.data.addedAt[open1.data.songIds[0]] === added1[open1.data.songIds[0]], 'Reordering keeps the dates songs were added');
      const coverForm = new FormData();
      coverForm.append('cover', new Blob([coverBytes], { type: 'image/png' }), 'c.png');
      check((await escalate.req(`/api/playlists/${pl.data.id}/cover`, { method: 'POST', body: coverForm })).status === 403, "Cannot change the picture of someone else's playlist");
      const withCover = await listener.req(`/api/playlists/${pl.data.id}/cover`, { method: 'POST', body: coverForm });
      check(withCover.status === 200 && withCover.data.hasCustomCover && withCover.data.coverUrl.startsWith('/api/media/images/'), 'The owner can give a playlist its own picture', withCover.data);
      const noCover = await listener.req(`/api/playlists/${pl.data.id}/cover`, { method: 'DELETE' });
      check(noCover.data.hasCustomCover === false && !(await prisma.profileImage.findUnique({ where: { id: withCover.data.coverUrl.split('/').pop() } })), 'Removing the picture deletes it');
    }

    const like = await listener.req(`/api/songs/${songId}/like`, { method: 'POST' });
    const likes = await listener.req('/api/user/likes');
    check(like.data.liked === true && likes.data[0]?.song?.id === songId, 'Like persisted with song details');
    const follow = await listener.req('/api/artists/artist-1/follow', { method: 'POST' });
    const a1 = await anon.req('/api/artists/artist-1');
    check(follow.data.following === true && a1.data.followers === 1, 'Follow persisted; follower count is real');
    check((await listener.req('/api/artists/nope/follow', { method: 'POST' })).status === 404, 'Following a missing artist returns 404');

    console.log('\n📊 Artist Studio stats');
    check(parseFfmpegDuration('  Duration: 00:03:25.52, start: 0.000000') === 206 && parseFfmpegDuration('no duration') === null, 'ffmpeg duration parsed');
    const uploaded = await prisma.song.findUnique({ where: { id: songId } });
    check(uploaded?.duration === 1, 'Uploaded song stores its real length (not the 3:30 placeholder)', uploaded?.duration);
    check((await anon.req('/api/artist/stats')).status === 401, 'Stats require sign-in');
    check((await escalate.req('/api/artist/stats')).status === 403, 'Listeners cannot read artist stats');
    process.env.GEO_COUNTRY_HEADER = 'cf-ipcountry';
    const geoPlay = await adminBrowser.req(`/api/songs/${songId}/play`, { method: 'POST', headers: { 'cf-ipcountry': 'ET' } });
    const spoof = await prisma.playEvent.findFirst({ where: { songId, userId: { not: null } } });
    check(geoPlay.data.counted === true && spoof?.country === 'ET', 'Play stores the CDN-reported country', spoof?.country);
    delete process.env.GEO_COUNTRY_HEADER;
    const st = await listener.req('/api/artist/stats');
    const tt = st.data.totals;
    check(
      st.status === 200 && st.data.artist?.stageName === 'Teddy Test' && st.data.rangeDays === 28 && st.data.series?.length === 28,
      'Artist sees their own stats (28 days by default)',
      st.data.artist
    );
    check(tt?.plays === 2 && tt?.listeners === 2 && tt?.allTimePlays === 2 && st.data.series[27].plays === 2, 'Plays and unique listeners come from real play events', tt);
    check(tt?.likes === 1 && tt?.newLikes === 1 && tt?.songs?.live === 1 && tt?.songs?.rejected === 1, 'Likes and song statuses are real', tt);
    check(st.data.topSongs?.[0]?.id === songId && st.data.topSongs[0].plays === 2, 'Top song is the played one');
    check(st.data.audience?.signedIn === 1 && st.data.audience?.guests === 1, 'Signed-in vs guest listeners split');
    check(st.data.countries?.some((c: any) => c.country === 'ET' && c.plays === 1) && st.data.countries?.some((c: any) => c.country === null), 'Plays grouped by country (unknown kept separate)');
    check(st.data.hourly?.length === 24 && st.data.hourly.reduce((a: number, b: number) => a + b, 0) === 2, 'Plays by hour of day');
    check((await listener.req('/api/artist/stats?days=7')).data.series?.length === 7 && (await listener.req('/api/artist/stats?days=5')).data.rangeDays === 28, 'Only allowed ranges accepted');
    const other = await listener.req('/api/artist/stats?artistId=artist-1');
    check(other.data.artist?.stageName === 'Teddy Test', "An artist can't read another artist's stats via artistId");
    const staffView = await adminBrowser.req(`/api/artist/stats?artistId=${st.data.artist?.id}`);
    check(staffView.status === 200 && staffView.data.totals?.plays === 2, 'Staff can view any artist\'s stats');

    const onboard = await listener.req('/api/onboarding/save', { method: 'POST', json: { language: 'om', genres: ['Tizita'], artists: [] } });
    check(onboard.status === 200 && onboard.data.user?.settings?.language === 'om', 'Onboarding saved to own account');
    const settings = await listener.req('/api/user/settings', { method: 'PATCH', json: { dataSaver: false, preferredQuality: '192k' } });
    check(settings.data.user?.settings?.dataSaver === false && settings.data.user?.settings?.preferredQuality === '192k', 'Playback settings persisted');
    const renamedUser = await listener.req('/api/user/profile', { method: 'PATCH', json: { name: '  Tewodros   K.  ' } });
    check(renamedUser.status === 200 && renamedUser.data.user?.name === 'Tewodros K.', 'User changes their display name');
    check((await listener.req('/api/user/profile', { method: 'PATCH', json: { name: 'x' } })).status === 400, 'Too-short names rejected');
    const autoplayOff = await listener.req('/api/user/settings', { method: 'PATCH', json: { autoPlayNext: false } });
    check(autoplayOff.data.user?.settings?.autoPlayNext === false, 'Autoplay setting saved');

    const search = await anon.req(`/api/search?q=${encodeURIComponent('ጥቁር')}`);
    check(search.status === 200 && search.data.songs.some((s: any) => s.id === songId), 'Amharic search finds the song');
    const artistSearch = await anon.req('/api/search?q=Teddy%20Test');
    check(artistSearch.data.artists.some((a: any) => a.id === artistId), 'Search finds artist profiles');
    const leaked = JSON.stringify([search.data, artistSearch.data]);
    check(!leaked.includes('passwordHash') && !leaked.includes('@zema.test'), 'Search results leak no emails or password hashes');

    console.log('\n🔟 Reports, tickets, users, audit');
    const report = await listener.req('/api/reports', { method: 'POST', json: { type: 'song', targetId: 'song-2', reason: 'Not the real artist' } });
    check(report.status === 201, 'User reported a song');
    const queue = await adminBrowser.req('/api/admin/moderation-queue');
    const qItem = queue.data.find((i: any) => i.id === report.data.id);
    check(qItem && qItem.risk && qItem.time, 'Report appears in the moderation queue');
    await adminBrowser.req(`/api/admin/moderation-queue/${report.data.id}/action`, { method: 'POST', json: { action: 'reject' } });
    check(!(await anon.req('/api/songs')).data.some((s: any) => s.id === 'song-2'), 'Upheld report takes the song down');

    const ticket = await listener.req('/api/support/tickets', { method: 'POST', json: { title: 'Cannot download', category: 'SYSTEM', description: 'Offline mode fails' } });
    check(ticket.status === 201 && ticket.data.ticketNo?.startsWith('TK-') && !('internalNotes' in ticket.data), 'User opened a support ticket');
    const upd = await adminBrowser.req(`/api/admin/support-tickets/${ticket.data.id}`, { method: 'PATCH', json: { status: 'Resolved', reply: 'Fixed!', internalNote: 'cache bug' } });
    check(upd.data.status === 'Resolved' && upd.data.messages?.length === 1 && upd.data.internalNotes?.length === 1, 'Staff replied and resolved the ticket');
    const mine = await listener.req('/api/support/tickets');
    check(mine.data[0]?.messages?.[0]?.text === 'Fixed!' && !('internalNotes' in mine.data[0]), 'User sees the reply but not internal notes');
    const userReply = await listener.req(`/api/support/tickets/${ticket.data.id}/messages`, { method: 'POST', json: { text: 'Still failing on my phone' } });
    check(userReply.status === 200 && userReply.data.messages.at(-1)?.from === 'user' && userReply.data.status === 'Assigned', 'User replies in their ticket; a resolved ticket reopens', userReply.data.status);
    check((await escalate.req(`/api/support/tickets/${ticket.data.id}/messages`, { method: 'POST', json: { text: 'x' } })).status === 404, "Can't post in someone else's ticket");
    check((await listener.req(`/api/support/tickets/${ticket.data.id}/messages`, { method: 'POST', json: { text: '   ' } })).status === 400, 'Empty reply rejected');
    check(Boolean(await prisma.notification.findFirst({ where: { type: 'support_reply', userId: reg.data.user.id } })), 'User was notified about the staff reply');

    const users = await adminBrowser.req(`/api/admin/users?q=${encodeURIComponent('mallory')}`);
    const mallory = users.data[0];
    check(mallory?.email === `mallory_${RUN}@zema.test` && !('passwordHash' in mallory), 'Admin can search users (no hashes)');
    check((await adminBrowser.req(`/api/admin/users/${superLogin.data.user.id}/status`, { method: 'PATCH', json: { status: 'suspended' } })).status === 403, 'Admin cannot suspend the superadmin');
    await adminBrowser.req(`/api/admin/users/${mallory.id}/status`, { method: 'PATCH', json: { status: 'suspended' } });
    check((await escalate.req('/api/auth/refresh', { method: 'POST' })).status === 401, 'Suspended user is signed out immediately');
    check((await new Browser().signIn(`mallory_${RUN}@zema.test`, 'mallory-pass-123')).status === 403, 'Suspended user cannot sign in');

    // Demotion takes effect on admin routes immediately (DB role check), not after 15 minutes.
    await superadmin.req('/api/admin/users/role', { method: 'PATCH', json: { email: adminEmail, role: 'listener' } });
    check((await adminBrowser.req('/api/admin/metrics')).status === 403, 'Demoted admin loses admin access immediately');
    await superadmin.req('/api/admin/users/role', { method: 'PATCH', json: { email: adminEmail, role: 'admin' } });

    const metrics = await adminBrowser.req('/api/admin/metrics');
    check(metrics.data.totalUsers >= 6 && metrics.data.plays24h === 2 && typeof metrics.data.pending?.songs === 'number', 'Metrics computed from real data', metrics.data);
    const plays = await adminBrowser.req('/api/admin/analytics/plays?days=7');
    check(plays.data.series?.length === 7 && plays.data.series[6].plays === 2, 'Daily plays series is real', plays.data.series);
    const health = await adminBrowser.req('/api/admin/system-health');
    check(health.data.database?.ok === true && typeof health.data.database.latencyMs === 'number', 'System health checks the real database');
    check((await adminBrowser.req('/api/admin/audit-logs')).status === 403, 'Audit log is superadmin-only');
    const logs = await superadmin.req('/api/admin/audit-logs');
    const actions = new Set((logs.data || []).map((l: any) => l.action));
    check(['APPROVE_ARTIST_APPLICATION', 'APPROVE_SONG', 'REJECT_SONG', 'SUSPEND_USER', 'CHANGE_USER_ROLE'].every((a) => actions.has(a)), 'Staff actions are recorded in the audit log', [...actions]);

    const ann = await adminBrowser.req('/api/admin/announcements', { method: 'POST', json: { title: 'New feature', body: 'Offline mode!', targetRole: 'artist' } });
    check(ann.status === 201, 'Admin posted an announcement');
    check((await listener.req('/api/announcements')).data.some((a: any) => a.id === ann.data.id), 'Targeted announcement visible to artists');
    const listenerOnly = new Browser();
    await listenerOnly.signUp('Plain Listener', `plain_${RUN}@zema.test`, 'plain-pass-123');
    check(!(await listenerOnly.req('/api/announcements')).data.some((a: any) => a.id === ann.data.id), 'Artist-only announcement hidden from listeners');

    console.log('\n💳 Payments (fake Chapa)');
    const buyer = new Browser();
    await buyer.signUp('Pro Buyer', `buyer_${RUN}@zema.test`, 'buyer-pass-123');
    check((await buyer.req('/api/ai/generate-music', { method: 'POST', json: { prompt: 'x' } })).data.code === 'PRO_REQUIRED', 'Not Pro before paying');
    check((await buyer.req('/api/ai/amharic-helper', { method: 'POST', json: { prompt: 'x' } })).data.code === 'PRO_REQUIRED', 'Lyrics AI helper is Pro-only (free listeners are refused)');
    const plans = await anon.req('/api/payments/plans');
    check(plans.data.configured === true && plans.data.plans.length === 2, 'Plans listed', plans.data);
    const unverifiedCheckout = await buyer.req('/api/payments/checkout', { method: 'POST', json: { plan: 'pro_monthly' } });
    check(unverifiedCheckout.data.code === 'EMAIL_NOT_VERIFIED', 'Unverified email cannot start a payment');
    await confirmEmail(`buyer_${RUN}@zema.test`);
    check((await buyer.req('/api/payments/checkout', { method: 'POST', json: { plan: 'free_lunch' } })).status === 400, 'Unknown plan rejected');
    const checkout = await buyer.req('/api/payments/checkout', { method: 'POST', json: { plan: 'pro_monthly' } });
    check(checkout.status === 201 && checkout.data.checkoutUrl?.includes(checkout.data.txRef), 'Checkout returns a Chapa URL', checkout.data);
    const txRef = checkout.data.txRef;

    const early = await buyer.req(`/api/payments/verify/${txRef}`, { method: 'POST' });
    check(early.data.status === 'pending' && early.data.user?.isPro === false, 'Unpaid transaction does not grant Pro', early.data);
    const forgedCallback = await anon.req(`/api/payments/chapa/callback?trx_ref=${txRef}&status=success`);
    check(forgedCallback.data.status === 'pending', 'Forged "success" callback ignored (re-verified with Chapa)', forgedCallback.data);
    check((await listenerOnly.req(`/api/payments/verify/${txRef}`, { method: 'POST' })).status === 404, "Can't verify someone else's payment");

    chapaTx.get(txRef)!.paidAmount = 450;
    const paid = await buyer.req(`/api/payments/verify/${txRef}`, { method: 'POST' });
    check(paid.data.status === 'success' && paid.data.user?.isPro === true, 'Verified payment grants Pro', paid.data);
    const expiry1 = paid.data.user?.proExpiresAt;
    await anon.req(`/api/payments/chapa/callback?trx_ref=${txRef}`);
    await anon.req('/api/payments/chapa/webhook', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event: 'payment.success', merchant_reference: txRef }) });
    const again = await buyer.req(`/api/payments/verify/${txRef}`, { method: 'POST' });
    check(again.data.user?.proExpiresAt === expiry1, 'Callback + webhook + re-verify do not extend Pro twice');
    const days = (new Date(expiry1).getTime() - Date.now()) / 86400_000;
    check(days > 29.9 && days <= 30, 'Monthly plan grants 30 days', days);
    const gen = await buyer.req('/api/ai/generate-music', { method: 'POST', json: { prompt: 'Tizita ballad' } });
    check(gen.status === 200 && gen.data.track, 'Pro user can use AI music', gen.status);
    // Saving AI tracks: private to the owner, real audio only.
    const aiAudio = await fetch(`${BASE_URL}${gen.data.track.fileUrls['128k']}`).then(async (r) => Buffer.from(await r.arrayBuffer())).catch(() => null);
    const wavBytes = aiAudio && aiAudio.subarray(0, 4).toString('latin1') === 'RIFF' ? aiAudio : Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WAVEfmt '), Buffer.alloc(100)]);
    const saveForm = new FormData();
    saveForm.append('audio', new Blob([wavBytes], { type: 'audio/wav' }), 'a.wav');
    saveForm.append('title', 'My Tizita idea');
    saveForm.append('prompt', 'tizita with kirar');
    saveForm.append('model', 'lyria-3-clip-preview');
    const savedAi = await buyer.req('/api/ai/my-tracks', { method: 'POST', body: saveForm });
    check(savedAi.status === 201 && savedAi.data.track?.audioUrl, 'Pro user saves an AI track', savedAi.data);
    const myAi = await buyer.req('/api/ai/my-tracks');
    check(myAi.data.length === 1 && myAi.data[0].title === 'My Tizita idea' && !('audio' in myAi.data[0]) && !JSON.stringify(myAi.data).includes('@'), 'Library lists only your own tracks, without emails');
    check((await listener.req('/api/ai/my-tracks')).data.length === 0, "Other users can't see your AI tracks");
    check((await listener.req(savedAi.data.track.audioUrl)).status === 404 && (await buyer.req(savedAi.data.track.audioUrl)).status === 200, 'Only the owner can play a saved AI track');
    const notAudio = new FormData();
    notAudio.append('audio', new Blob([Buffer.from('<html>not audio</html>')], { type: 'audio/wav' }), 'x.wav');
    check((await buyer.req('/api/ai/my-tracks', { method: 'POST', body: notAudio })).status === 400, 'Non-audio uploads rejected');
    const freeForm = new FormData();
    freeForm.append('audio', new Blob([wavBytes], { type: 'audio/wav' }), 'a.wav');
    check((await listenerOnly.req('/api/ai/my-tracks', { method: 'POST', body: freeForm })).status === 403, 'Saving AI tracks needs Pro');
    check((await listener.req(`/api/ai/my-tracks/${savedAi.data.track.id}`, { method: 'DELETE' })).status === 404 && (await buyer.req(`/api/ai/my-tracks/${savedAi.data.track.id}`, { method: 'DELETE' })).status === 200, 'Only the owner can delete it');

    const cheat = await buyer.req('/api/payments/checkout', { method: 'POST', json: { plan: 'pro_yearly' } });
    chapaTx.get(cheat.data.txRef)!.paidAmount = 1; // paid 1 birr for a 4050 birr plan
    const cheatRes = await buyer.req(`/api/payments/verify/${cheat.data.txRef}`, { method: 'POST' });
    check(cheatRes.data.status === 'failed' && cheatRes.data.user?.proExpiresAt === expiry1, 'Underpayment rejected; Pro not extended', cheatRes.data);
    const revenue = await superadmin.req('/api/admin/revenue-payouts');
    check(revenue.data.totalPlatformRevenueEtb === 450 && revenue.data.successfulPayments === 1, 'Revenue report uses real payments', revenue.data);

    // Webhook alone (the buyer closed the browser), signed the way Chapa v2 signs it.
    const hookBuy = await buyer.req('/api/payments/checkout', { method: 'POST', json: { plan: 'pro_monthly' } });
    const hookRef = hookBuy.data.txRef;
    check(hookRef.length === 20 && /^zema-[a-z0-9]{15}$/.test(hookRef), 'Payment reference fits the 20-character limit', hookRef);
    chapaTx.get(hookRef)!.paidAmount = 450;
    const { createHmac } = await import('node:crypto');
    const hookBody = JSON.stringify({ event: 'payment.success', status: 'success', amount: '45000', merchant_reference: hookRef });
    const sendHook = (sig: string) =>
      anon.req('/api/payments/chapa/webhook', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-chapa-signature': sig }, body: hookBody });
    process.env.CHAPA_WEBHOOK_SECRET = 'hook-secret';
    check((await sendHook('0'.repeat(64))).status === 401, 'Webhook with a wrong signature refused');
    const hooked = await sendHook(createHmac('sha256', 'hook-secret').update(hookBody).digest('hex'));
    delete process.env.CHAPA_WEBHOOK_SECRET;
    check(hooked.data.status === 'success', 'Signed v2 webhook settles the payment by itself', hooked.data);

    // Older accounts (CHASECK keys) keep using Chapa v1.
    const chapaApi = await import('./payments/chapa');
    check((await chapaApi.verifyChapaPayment('zema-unknown')).paid === false, 'A payment Chapa does not know counts as unpaid');
    const v2Env = { key: process.env.CHAPA_SECRET_KEY, base: process.env.CHAPA_API_BASE };
    process.env.CHAPA_SECRET_KEY = 'CHASECK_TEST-fake';
    process.env.CHAPA_API_BASE = `http://localhost:${CHAPA_PORT}/v1`;
    const oldRef = chapaApi.newTxRef('zema-');
    await chapaApi.initializeChapaPayment({ amount: 450, currency: 'ETB', email: 'a@zema.test', firstName: 'A', lastName: 'B', txRef: oldRef, callbackUrl: BASE_URL, returnUrl: BASE_URL, title: 'Zema Pro', description: 'Pro' });
    chapaTx.get(oldRef)!.paidAmount = 450;
    const oldPaid = await chapaApi.verifyChapaPayment(oldRef);
    process.env.CHAPA_SECRET_KEY = v2Env.key;
    process.env.CHAPA_API_BASE = v2Env.base;
    check(oldPaid.paid && oldPaid.amount === 450, 'Older v1 keys still work', oldPaid);

    console.log('\n📧 Email verification & password reset');
    const v = new Browser();
    const vEmail = `verify_${RUN}@zema.test`;
    const vReg = await v.signUp('Verify Me', vEmail, 'verify-pass-123');
    check(vReg.data.verificationEmailSent === true && vReg.data.user.emailVerified === false, 'Sign-up sends a confirmation email; account starts unverified');
    const vTok = lastLink(vEmail, 'verify-email');
    check(vTok && vTok.length >= 40, 'Confirmation email contains a long random link token');
    check(!(await prisma.authToken.findFirst({ where: { tokenHash: vTok! } })), 'Raw token is not stored in the database (only its hash)');
    check((await v.req('/api/auth/verify-email', { method: 'POST', json: { token: 'not-a-real-token' } })).status === 400, 'Invalid confirmation token rejected');
    const resend = await v.req('/api/auth/resend-verification', { method: 'POST' });
    const vTok2 = lastLink(vEmail, 'verify-email');
    check(resend.status === 200 && vTok2 !== vTok, 'Resend issues a new link');
    check((await v.req('/api/auth/verify-email', { method: 'POST', json: { token: vTok } })).status === 400, 'Older confirmation link stops working after a resend');
    const vOk = await v.req('/api/auth/verify-email', { method: 'POST', json: { token: vTok2 } });
    check(vOk.status === 200 && vOk.data.user.emailVerified === true, 'New link confirms the email');
    check((await v.req('/api/auth/verify-email', { method: 'POST', json: { token: vTok2 } })).status === 400, 'Confirmation link works only once');
    check((await v.req('/api/auth/me')).data.user.emailVerified === true, 'Verified status is persisted');

    const before = testOutbox.length;
    const fpUnknown = await anon.req('/api/auth/forgot-password', { method: 'POST', json: { email: `ghost_${RUN}@zema.test` } });
    const fpKnown = await anon.req('/api/auth/forgot-password', { method: 'POST', json: { email: vEmail.toUpperCase() } });
    check(fpUnknown.status === 200 && fpKnown.status === 200 && fpUnknown.data.message === fpKnown.data.message, 'Forgot-password answers identically for unknown and known emails');
    check(testOutbox.length === before + 1, 'Only the real account gets a reset email');
    const rTok = lastLink(vEmail, 'reset-password');
    const otherDevice2 = new Browser();
    await otherDevice2.signIn(vEmail, 'verify-pass-123');
    check((await anon.req('/api/auth/reset-password', { method: 'POST', json: { token: rTok, newPassword: 'short' } })).status === 400, 'Reset rejects a too-short password (token not burned)');
    const reset = await anon.req('/api/auth/reset-password', { method: 'POST', json: { token: rTok, newPassword: 'brand-new-pass-456' } });
    check(reset.status === 200 && reset.setCookie.some((c) => c.startsWith('zema_token=')), 'Password reset with the emailed link signs the user in');
    check((await anon.req('/api/auth/reset-password', { method: 'POST', json: { token: rTok, newPassword: 'another-pass-789' } })).status === 400, 'Reset link works only once');
    check((await otherDevice2.req('/api/auth/refresh', { method: 'POST' })).status === 401, 'Reset signs out every other device');
    check((await new Browser().signIn(vEmail, 'verify-pass-123')).status === 401, 'Old password no longer works');
    check((await new Browser().signIn(vEmail, 'brand-new-pass-456')).status === 200, 'New password works');
    const verifyTok = await prisma.authToken.findFirst({ where: { type: 'verify_email', usedAt: null } });
    if (verifyTok) await prisma.authToken.update({ where: { id: verifyTok.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
    const expUser = new Browser();
    const expEmail = `expired_${RUN}@zema.test`;
    await expUser.signUp('Expired', expEmail, 'expired-pass-123');
    await prisma.authToken.updateMany({ where: { user: { email: expEmail } }, data: { expiresAt: new Date(Date.now() - 1000) } });
    check((await confirmEmail(expEmail)) === 400, 'Expired confirmation link rejected');

    console.log('\n©️  Copyright claims');
    const claimBase = {
      claimantName: 'Mahmoud Ahmed',
      claimantEmail: `rights_${RUN}@label.test`,
      relationship: 'owner',
      contentUrl: 'Upload on Zema',
      originalWork: 'Original 1975 recording, released on Kaifa Records',
      details: 'The full master recording was uploaded without permission.',
      signature: 'mahmoud  ahmed',
      goodFaith: true,
      accurate: true,
    };
    check((await anon.req('/api/copyright-claims', { method: 'POST', json: { claimantName: 'x' } })).status === 400, 'Incomplete claim rejected');
    check((await anon.req('/api/copyright-claims', { method: 'POST', json: { ...claimBase, signature: 'Someone Else' } })).status === 400, 'Signature must match the claimant name');
    check((await anon.req('/api/copyright-claims', { method: 'POST', json: { ...claimBase, accurate: false } })).status === 400, 'Both sworn statements required');
    const claim1 = await anon.req('/api/copyright-claims', { method: 'POST', json: { ...claimBase, songId } });
    check(claim1.status === 201 && /^CR-[0-9A-F]{8}$/.test(claim1.data.reference || ''), 'Claim filed with a reference', claim1.data);
    check(testOutbox.some((m) => m.to === claimBase.claimantEmail && m.subject.includes(claim1.data.reference)), 'Claimant gets a receipt email');
    const claim2 = await anon.req('/api/copyright-claims', { method: 'POST', json: { ...claimBase, contentUrl: 'A song called "Ere Mela Mela" by someone' } });
    check(claim2.status === 201, 'Claim without a linked song accepted');
    check((await anon.req('/api/copyright-claims', { method: 'POST', json: claimBase })).status === 429, 'Claim form is rate-limited');
    const ccAnon = await new Browser().req('/api/admin/copyright-claims');
    const ccArtist = await listener.req('/api/admin/copyright-claims');
    check(ccAnon.status === 401 && ccArtist.status === 403, 'Only staff can read claims', [ccAnon.status, ccArtist.status, ccArtist.data]);
    const queueC = await adminBrowser.req('/api/admin/copyright-claims');
    const c1 = queueC.data.find((c: any) => c.reference === claim1.data.reference);
    const c2 = queueC.data.find((c: any) => c.reference === claim2.data.reference);
    check(c1?.song?.id === songId && c2 && c2.songId === null, 'Staff see claims; the linked song is resolved', queueC.data?.length);
    check((await adminBrowser.req(`/api/admin/copyright-claims/${c2.id}/decision`, { method: 'POST', json: { decision: 'rejected' } })).status === 400, 'Rejecting needs a reason');
    check((await adminBrowser.req(`/api/admin/copyright-claims/${c2.id}/decision`, { method: 'POST', json: { decision: 'upheld' } })).status === 400, "Can't uphold before the song is linked");
    const upheld = await adminBrowser.req(`/api/admin/copyright-claims/${c1.id}/decision`, { method: 'POST', json: { decision: 'upheld', note: 'Confirmed with the label' } });
    const takenDown = await prisma.song.findUnique({ where: { id: songId } });
    check(upheld.status === 200 && takenDown?.approved === false && takenDown?.moderationStatus === 'rejected', 'Upheld claim takes the song down', upheld.data);
    check((await anon.req(`/api/songs/${songId}/stream`)).status === 403, 'Taken-down song no longer streams');
    check(testOutbox.some((m) => m.to === claimBase.claimantEmail && m.subject.startsWith('Decision')) && testOutbox.some((m) => m.to === listenerEmail && m.subject.includes('was removed')), 'Claimant and artist are emailed');
    check(Boolean(await prisma.auditLog.findFirst({ where: { action: 'COPYRIGHT_TAKEDOWN', targetId: songId } })), 'Takedown is in the audit log');
    check((await adminBrowser.req(`/api/admin/copyright-claims/${c1.id}/decision`, { method: 'POST', json: { decision: 'rejected', note: 'x' } })).status === 409, 'A claim can only be decided once');
    check((await adminBrowser.req(`/api/admin/copyright-claims/${c2.id}/decision`, { method: 'POST', json: { decision: 'rejected', note: 'No such song on Zema' } })).status === 200, 'Claim rejected with a reason');

    console.log('\n🎵 My Music');
    const cat = await listener.req('/api/artist/catalog');
    const catSong = cat.data.songs?.find((x: any) => x.id === songId);
    const catRejected = cat.data.songs?.find((x: any) => x.id === up2.data.song?.id);
    check(cat.status === 200 && catSong?.status === 'rejected' && /copyright claim/i.test(catSong.rejectionReason || '') && catSong.canResubmit === false, 'Artist sees the takedown and its reason; it cannot be resubmitted', catSong);
    check(catRejected?.status === 'rejected' && catRejected.rejectionReason === 'Poor audio' && catRejected.canResubmit === true, 'Artist sees why a song was rejected');
    check(cat.data.songs.every((x: any) => x.artistId === undefined || x.artistId === artistId), "Only the artist's own songs");
    check((await listener.req(`/api/artist/songs/${songId}/resubmit`, { method: 'POST' })).status === 403, "A copyright takedown can't be undone by the artist");
    const edited = await listener.req(`/api/artist/songs/${up2.data.song.id}`, { method: 'PATCH', json: { title: 'Rejected One (remastered)', albumTitle: 'Debut', genre: 'Tizita' } });
    check(edited.status === 200 && edited.data.song.title === 'Rejected One (remastered)' && edited.data.song.albumTitle === 'Debut', 'Artist edits song details');
    check((await listener.req(`/api/artist/songs/${up2.data.song.id}`, { method: 'PATCH', json: { title: '' } })).status === 400, 'Empty title rejected');
    check((await escalate.req(`/api/artist/songs/${up2.data.song.id}`, { method: 'PATCH', json: { title: 'hijack' } })).status >= 401, "Others can't edit an artist's song");
    const resub = await listener.req(`/api/artist/songs/${up2.data.song.id}/resubmit`, { method: 'POST' });
    check(resub.status === 200 && resub.data.song.status === 'pending' && !resub.data.song.rejectionReason, 'Fixed song sent back for review');
    check((await adminBrowser.req('/api/admin/pending-approvals')).data.pendingSongs.some((x: any) => x.id === up2.data.song.id), 'Resubmitted song appears in the admin queue');
    await adminBrowser.req(`/api/admin/songs/${up2.data.song.id}/approve`, { method: 'PATCH' });
    check((await anon.req(`/api/songs/${up2.data.song.id}/stream`)).status === 200, 'Approved after resubmission: streams publicly');
    const wd = await listener.req(`/api/artist/songs/${up2.data.song.id}/withdraw`, { method: 'POST' });
    check(wd.status === 200 && wd.data.song.status === 'withdrawn', 'Artist takes a live song off Zema');
    check((await anon.req(`/api/songs/${up2.data.song.id}/stream`)).status === 403 && !(await anon.req('/api/songs')).data.some((x: any) => x.id === up2.data.song.id), 'Taken-down song is hidden from listeners');
    check((await listener.req(`/api/artist/songs/${up2.data.song.id}/withdraw`, { method: 'POST' })).status === 409, "Can't take down twice");
    check((await listener.req(`/api/artist/songs/${up2.data.song.id}/resubmit`, { method: 'POST' })).data.song?.status === 'pending', 'Taken-down song can be submitted again');

    console.log('\n🗑️  Account deletion');
    const buyerId = (await buyer.req('/api/auth/me')).data.user.id;
    check((await buyer.req('/api/auth/delete-account', { method: 'POST', json: { password: 'buyer-pass-123' } })).status === 400, 'Deletion needs typed confirmation');
    check((await buyer.req('/api/auth/delete-account', { method: 'POST', json: { password: 'wrong-pass', confirm: 'DELETE' } })).status === 401, 'Deletion needs the right password');
    check((await superadmin.req('/api/auth/delete-account', { method: 'POST', json: { password: process.env.BOOTSTRAP_SUPERADMIN_PASSWORD, confirm: 'DELETE' } })).status === 400, 'Staff cannot self-delete');
    const del = await buyer.req('/api/auth/delete-account', { method: 'POST', json: { password: 'buyer-pass-123', confirm: 'DELETE' } });
    check(del.status === 200 && (await buyer.req('/api/auth/me')).status === 401, 'Account deleted and signed out');
    check((await prisma.user.count({ where: { id: buyerId } })) === 0, 'User row removed');
    const keptPayments = await prisma.payment.findMany({ where: { userId: null, status: 'success' } });
    check(keptPayments.length >= 1, 'Payment records kept without the user (accounting)', keptPayments.length);
    check((await new Browser().signIn(`buyer_${RUN}@zema.test`, 'buyer-pass-123')).status === 401, 'Deleted account cannot sign in');

    console.log('\n💰 Artist royalties');
    check(splitLargestRemainder(10, [1, 1, 1]).reduce((a, b) => a + b, 0) === 10 && splitLargestRemainder(0, [5]).join() === '0', 'Pool split always adds up exactly');
    check(monthBounds('2020-01').start.toISOString() === '2019-12-31T21:00:00.000Z', 'Months are in Addis Ababa time');
    // A controlled month: Jan 2020 (Addis time).
    const jan = monthBounds('2020-01');
    const at = (day: number, hour = 12) => new Date(jan.start.getTime() + (day - 1) * 86400_000 + hour * 3600_000);
    await prisma.payment.createMany({
      data: [
        { txRef: `roy-m-${RUN}`, plan: 'pro_monthly', amount: 450, status: 'success', verifiedAt: jan.start }, // 30 of its 30 days in January
        { txRef: `roy-y-${RUN}`, plan: 'pro_yearly', amount: 4050, status: 'success', verifiedAt: new Date(jan.start.getTime() - 14 * 86400_000) }, // 31 of 365 days
      ],
    });
    // (Created directly: the sign-up rate limit for this test IP is used up by now.)
    const fanUser = await createUser({ name: 'Royalty Fan', email: `royfan_${RUN}@zema.test`, emailVerified: true });
    const a3User = await createUser({ name: 'Artist Three', email: `roy3_${RUN}@zema.test`, passwordHash: await hashPassword('roy3-pass-123'), role: 'artist', emailVerified: true });
    await prisma.artist.update({ where: { id: 'artist-3' }, data: { userId: a3User.id } });
    const royArtist = new Browser();
    check((await royArtist.signIn(`roy3_${RUN}@zema.test`, 'roy3-pass-123')).status === 200, 'Royalty test artist signed in');
    const songOf = async (artistId: string) => (await prisma.song.findFirst({ where: { artistId } }))!.id;
    const [s1, s2, s3] = [await songOf('artist-1'), await songOf('artist-2'), await songOf('artist-3')];
    const ev = (songId: string, userId: string | null, day: number) => ({ songId, userId, listenerKey: `${userId ?? 'guest'}-${day}-${Math.random()}`, createdAt: at(day) });
    await prisma.playEvent.createMany({
      data: [
        ev(s1, fanUser!.id, 2), ev(s1, fanUser!.id, 3), ev(s1, fanUser!.id, 4), // artist-1: 3 counted
        ev(s2, fanUser!.id, 5), ...[1, 2, 3, 4, 5].map((d) => ev(s2, null, d)), // artist-2: 1 counted, 5 guest plays ignored
        ev(s3, fanUser!.id, 6), ev(s3, a3User.id, 7), ev(s3, a3User.id, 8), // artist-3: 1 counted, own plays ignored
        ev(s1, fanUser!.id, 0), // 31 Dec 2019 12:00 Addis: previous month
      ],
    });
    delete process.env.ARTIST_REVENUE_SHARE_PERCENT;
    const preview0 = await superadmin.req('/api/admin/royalties?period=2020-01');
    const expectedRevenue = Math.floor(45000 + (405000 * 31) / 365);
    check(preview0.data.sharePercent === null && preview0.data.statement.revenueSantim === expectedRevenue && preview0.data.statement.poolSantim === 0, 'Revenue spread over the days paid for; no pool until the share is set', preview0.data.statement);
    check((await superadmin.req('/api/admin/royalties/2020-01/close', { method: 'POST' })).status === 400, "Can't close a month before the artist share is set");
    check((await adminBrowser.req('/api/admin/royalties?period=2020-01')).status === 403, 'Only superadmins see royalties');
    process.env.ARTIST_REVENUE_SHARE_PERCENT = '60';
    const preview = (await superadmin.req('/api/admin/royalties?period=2020-01')).data.statement;
    const byArtist = Object.fromEntries(preview.artists.map((a: any) => [a.artistId, a]));
    const pool = Math.floor((expectedRevenue * 60) / 100);
    check(preview.poolSantim === pool && preview.totalPlays === 5, 'Pool = share × revenue; only counted plays', [preview.poolSantim, preview.totalPlays]);
    check(byArtist['artist-1']?.plays === 3 && byArtist['artist-2']?.plays === 1 && byArtist['artist-3']?.plays === 1, 'Guest plays and self-plays are not counted');
    check(preview.artists.reduce((a: number, x: any) => a + x.amountSantim, 0) === pool && byArtist['artist-1'].amountSantim === Math.ceil((pool * 3) / 5), 'Earnings split by plays and add up to the pool');
    check((await superadmin.req(`/api/admin/royalties/${periodOf(Date.now())}/close`, { method: 'POST' })).status === 400, "The current month can't be closed yet");
    const closedJan = await superadmin.req('/api/admin/royalties/2020-01/close', { method: 'POST' });
    check(closedJan.status === 201 && closedJan.data.statement.closed && closedJan.data.statement.artists.length === 3, 'Month closed into 3 payouts', closedJan.data);
    check((await superadmin.req('/api/admin/royalties/2020-01/close', { method: 'POST' })).status === 409, 'A month can only be closed once');
    process.env.ARTIST_REVENUE_SHARE_PERCENT = '90';
    check((await superadmin.req('/api/admin/royalties?period=2020-01')).data.statement.poolSantim === pool, 'Closed months are frozen (changing the share later does not change them)');
    process.env.ARTIST_REVENUE_SHARE_PERCENT = '60';
    const earn = await royArtist.req('/api/artist/earnings');
    const janStmt = earn.data.statements?.find((x: any) => x.period === '2020-01');
    check(earn.status === 200 && janStmt?.amountSantim === byArtist['artist-3'].amountSantim && janStmt.status === 'pending' && earn.data.totals.unpaidSantim === janStmt.amountSantim, 'Artist sees their own statement', earn.data);
    check(!JSON.stringify(earn.data).includes('artist-1') && !('poolSantim' in (earn.data.estimates?.[0] || {})), "Artist doesn't see other artists' earnings or platform revenue");
    const listenerEarn = await listenerOnly.req('/api/artist/earnings');
    check(listenerEarn.status === 403, 'Listeners have no earnings page', listenerEarn.status);
    check((await superadmin.req(`/api/admin/payouts/${janStmt.id}/paid`, { method: 'POST', json: {} })).status === 400, 'Marking paid needs a transfer reference');
    check((await adminBrowser.req(`/api/admin/payouts/${janStmt.id}/paid`, { method: 'POST', json: { reference: 'x' } })).status === 403, 'Only superadmins record payouts');
    check((await superadmin.req(`/api/admin/payouts/${janStmt.id}/paid`, { method: 'POST', json: { reference: 'TELEBIRR-123' } })).status === 200, 'Payout marked paid');
    check((await superadmin.req(`/api/admin/payouts/${janStmt.id}/paid`, { method: 'POST', json: { reference: 'again' } })).status === 409, 'A payout can only be paid once');
    const earn2 = await royArtist.req('/api/artist/earnings');
    check(earn2.data.statements.find((x: any) => x.period === '2020-01')?.paymentReference === 'TELEBIRR-123' && earn2.data.totals.paidSantim === janStmt.amountSantim, 'Artist sees the payment and its reference');
    const rev = await superadmin.req('/api/admin/revenue-payouts');
    check(rev.data.pendingArtistPayoutsEtb === Math.round((pool - janStmt.amountSantim) / 100), 'Revenue page shows unpaid artist payouts', rev.data.pendingArtistPayoutsEtb);
    delete process.env.ARTIST_REVENUE_SHARE_PERCENT;

    console.log('\n🏦 Payout details');
    check(normaliseEthiopianPhone('0911 234 567') === '+251911234567' && normaliseEthiopianPhone('+251 711-234-567') === '+251711234567' && normaliseEthiopianPhone('0811234567') === null, 'Ethiopian phone numbers normalised');
    const pm0 = await royArtist.req('/api/artist/payout-method');
    check(pm0.status === 200 && pm0.data.payoutMethod === null && pm0.data.needsPassword === true && pm0.data.banks.includes('Commercial Bank of Ethiopia'), 'No payout details yet; bank list provided');
    const bankBody = { method: 'bank', accountHolderName: 'Artist Three', bankName: 'Commercial Bank of Ethiopia', accountNumber: '1000 1234 56789' };
    check((await royArtist.req('/api/artist/payout-method', { method: 'PUT', json: bankBody })).status === 401, 'Changing payout details needs the password');
    check((await royArtist.req('/api/artist/payout-method', { method: 'PUT', json: { ...bankBody, accountNumber: '12ab', password: 'roy3-pass-123' } })).status === 400, 'Invalid account number rejected');
    check((await listenerOnly.req('/api/artist/payout-method', { method: 'PUT', json: { ...bankBody, password: 'x' } })).status === 403, 'Listeners have no payout details');
    const pm1 = await royArtist.req('/api/artist/payout-method', { method: 'PUT', json: { ...bankBody, password: 'roy3-pass-123' } });
    check(pm1.status === 200 && pm1.data.payoutMethod?.accountNumber === '1000123456789', 'Bank payout details saved', pm1.data);
    const pmMail = [...testOutbox].reverse().find((m) => m.to === `roy3_${RUN}@zema.test` && m.subject.includes('payout details'));
    check(Boolean(pmMail) && pmMail!.text.includes('••••6789') && !pmMail!.text.includes('1000123456789'), 'Artist is emailed about the change (account number masked)');
    const pm2 = await royArtist.req('/api/artist/payout-method', { method: 'PUT', json: { method: 'telebirr', accountHolderName: 'Artist Three', phone: '0911 234 567', password: 'roy3-pass-123' } });
    check(pm2.data.payoutMethod?.phone === '+251911234567' && pm2.data.payoutMethod?.accountNumber === null, 'Switched to telebirr');
    check(
      Boolean(await prisma.auditLog.findFirst({ where: { action: 'ADD_PAYOUT_METHOD' } })) && Boolean(await prisma.auditLog.findFirst({ where: { action: 'CHANGE_PAYOUT_METHOD' } })),
      'Payout detail changes are audited'
    );
    const stmtWithPay = (await superadmin.req('/api/admin/royalties?period=2020-01')).data.statement;
    const a3row = stmtWithPay.artists.find((x: any) => x.artistId === 'artist-3');
    check(a3row?.payoutMethod?.phone === '+251911234567' && a3row.payoutMethod.changedRecently === true, 'Superadmin sees where to pay, with a recent-change warning');
    check(stmtWithPay.artists.find((x: any) => x.artistId === 'artist-1')?.payoutMethod === null, 'Artists without details are flagged');

    console.log('\n🎨 Artist profile');
    const prof = await listener.req('/api/artist/profile');
    check(prof.status === 200 && prof.data.profile?.stageName === 'Teddy Test' && prof.data.profile.socialLinks.instagram === '@teddy', 'Artist loads their real profile (from the application)', prof.data);
    check((await listenerOnly.req('/api/artist/profile')).status === 403, 'Listeners have no artist profile');
    const prof2 = await listener.req('/api/artist/profile', { method: 'PATCH', json: { bio: 'ጥቁር ሰው singer', genre: 'Tizita', socialLinks: { instagram: '@teddy', youtube: 'https://youtube.com/@teddy' } } });
    check(prof2.status === 200 && prof2.data.profile.bio === 'ጥቁር ሰው singer' && prof2.data.profile.socialLinks.youtube === 'https://youtube.com/@teddy', 'Bio, genre and links saved');
    check((await listener.req('/api/artist/profile', { method: 'PATCH', json: { socialLinks: { facebook: 'javascript:alert(1)' } } })).status === 400, 'Script links rejected');
    const otherArtist = await prisma.artist.findFirst({ where: { userId: null } });
    check((await listener.req('/api/artist/profile', { method: 'PATCH', json: { stageName: otherArtist!.stageName.toUpperCase() } })).status === 409, "Can't take another artist's stage name");
    const renamed = await listener.req('/api/artist/profile', { method: 'PATCH', json: { stageName: 'Teddy  Renamed' } });
    const renamedSongs = await prisma.song.findMany({ where: { artist: { stageName: 'Teddy Renamed' } } });
    check(renamed.status === 200 && renamed.data.profile.stageName === 'Teddy Renamed' && renamedSongs.length > 0 && renamedSongs.every((x) => x.artistName === 'Teddy Renamed'), 'Stage name changed everywhere (songs too)');
    check(Boolean(await prisma.auditLog.findFirst({ where: { action: 'CHANGE_STAGE_NAME' } })), 'Stage name change audited');
    const renameAgain = await listener.req('/api/artist/profile', { method: 'PATCH', json: { stageName: 'Teddy Again' } });
    check(renameAgain.status === 429 && renameAgain.data.code === 'STAGE_NAME_COOLDOWN' && renamed.data.profile.stageNameChangeAvailableAt, 'Stage name can only change once every 30 days');
    const pngPath = `${process.cwd()}/scratch/test-photo-${RUN}.png`;
    nodeFs.mkdirSync(`${process.cwd()}/scratch`, { recursive: true });
    nodeExecFileSync(ffmpegStatic as unknown as string, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=red:s=800x600', '-frames:v', '1', pngPath]);
    const photoForm = new FormData();
    photoForm.append('photo', new Blob([nodeFs.readFileSync(pngPath)], { type: 'image/png' }), 'me.png');
    const ph1 = await listener.req('/api/artist/profile/photo', { method: 'POST', body: photoForm });
    const img1 = ph1.data.profile?.imageUrl as string;
    const imgRes = await fetch(`${BASE_URL}${img1}`);
    const imgBytes = Buffer.from(await imgRes.arrayBuffer());
    check(
      ph1.status === 200 && img1?.startsWith('/api/media/images/') && imgRes.status === 200 && imgRes.headers.get('content-type') === 'image/jpeg' && /immutable/.test(imgRes.headers.get('cache-control') || '') && imgBytes[0] === 0xff && imgBytes[1] === 0xd8,
      'Photo uploaded, converted to JPEG and served publicly with caching',
      ph1.data
    );
    const photoForm2 = new FormData();
    photoForm2.append('photo', new Blob([nodeFs.readFileSync(pngPath)], { type: 'image/png' }), 'me2.png');
    const ph2 = await listener.req('/api/artist/profile/photo', { method: 'POST', body: photoForm2 });
    check(ph2.status === 200 && (await fetch(`${BASE_URL}${img1}`)).status === 404, 'Replacing the photo deletes the old one');
    const badPhoto = new FormData();
    badPhoto.append('photo', new Blob([Buffer.from('<svg onload=alert(1)>')], { type: 'image/png' }), 'x.png');
    check((await listener.req('/api/artist/profile/photo', { method: 'POST', body: badPhoto })).status === 400, 'Non-images rejected');
    nodeFs.rmSync(pngPath, { force: true });
    const publicArtist = await new Browser().req(`/api/artists/${(await prisma.artist.findFirst({ where: { stageName: 'Teddy Renamed' } }))!.id}`);
    check(publicArtist.data.imageUrl === ph2.data.profile.imageUrl && publicArtist.data.stageName === 'Teddy Renamed', 'Public artist page shows the new name and photo');

    console.log('\n🔗 Share links');
    const liveSong = await prisma.song.findFirst({ where: { approved: true } });
    const songMeta = await metaForPath(`/song/${liveSong!.id}`, 'https://zema.example');
    check(songMeta.title.includes(liveSong!.title) && songMeta.type === 'music.song' && songMeta.url === `https://zema.example/song/${liveSong!.id}` && /^https?:\/\//.test(songMeta.image), 'Song link preview has title, absolute image and URL', songMeta);
    const hiddenSong = await prisma.song.findFirst({ where: { approved: false } });
    check(!hiddenSong || (await metaForPath(`/song/${hiddenSong.id}`, 'https://zema.example')).type === 'website', 'Unpublished songs get no preview');
    const artistMeta = await metaForPath('/artist/artist-1', 'https://zema.example');
    check(artistMeta.type === 'profile' && /^Artist · \d+ songs? · \d+ followers?$/.test(artistMeta.description), 'Artist link preview', artistMeta);
    check(songMeta.card === 'summary' && songMeta.title === (liveSong!.amharicTitle && !liveSong!.title.includes(liveSong!.amharicTitle) ? `${liveSong!.title} (${liveSong!.amharicTitle})` : liveSong!.title) && songMeta.description.startsWith(`${liveSong!.artistName} · `) && /· Song · \d{4}$/.test(songMeta.description), 'Song previews are short, like Spotify: title, then "Artist · Album · Song · Year"', songMeta);
    const albumMeta = await metaForPath(`/album/${liveSong!.id}`, 'https://zema.example');
    check(albumMeta.type === 'music.album' && /\d+ songs?$/.test(albumMeta.description), 'Album previews say how many songs', albumMeta);
    const page = injectMeta('<html><head><title>x</title></head></html>', songMeta);
    check(page.includes('name="twitter:card" content="summary"') && page.includes(' · Zema</title>'), 'Chat apps show a small cover beside the text, not a huge picture');
    const injected = injectMeta('<html><head><title>x</title></head></html>', { ...songMeta, title: '"><script>alert(1)</script>' });
    check(!injected.includes('<script>alert') && injected.includes('&quot;&gt;&lt;script&gt;') && injected.includes('og:image'), 'Preview text is escaped (no script injection)');
    check(isSharePath('/song/abc') && isSharePath('/artist/x-1') && !isSharePath('/song/../etc') && !isSharePath('/admin'), 'Only song/artist paths are share pages');
    const likedBefore = await listenerOnly.req(`/api/songs/${liveSong!.id}/liked`);
    await listenerOnly.req(`/api/songs/${liveSong!.id}/like`, { method: 'POST' });
    const likedAfter = await listenerOnly.req(`/api/songs/${liveSong!.id}/liked`);
    check(likedBefore.data.liked === false && likedAfter.data.liked === true, 'Player heart reads the real saved like');

    console.log('\n🔎 Smart search');
    check(skeleton(phoneticKey('ጥላሁን')) === skeleton(phoneticKey('Tilahun')), 'ጥላሁን and "Tilahun" have the same sound pattern', [phoneticKey('ጥላሁን'), phoneticKey('Tilahun')]);
    check(phoneticKey('Teddy') === phoneticKey('Tedy') && phoneticKey('Tsegaye') === phoneticKey('Segaye') && phoneticKey('Qal') === phoneticKey('kal'), 'Spelling variants unified (dd/d, ts/s, q/k)');
    const searchArtist = await prisma.artist.findFirst({ where: { userId: null } });
    const ge = await prisma.song.create({
      data: { title: 'ትዝታዬ', artistId: searchArtist!.id, artistName: 'ማህሙድ አህመድ', approved: true, moderationStatus: 'approved', genre: 'Tizita' },
    });
    invalidateSearchIndex();
    const srch1 = await anon.req(`/api/search?q=${encodeURIComponent('tizitaye')}`);
    check(srch1.data.songs?.some((x: any) => x.id === ge.id), 'Latin query finds a song titled in Ge\'ez (tizitaye → ትዝታዬ)', srch1.data.songs?.map((x: any) => x.title));
    const srch2 = await anon.req(`/api/search?q=${encodeURIComponent('Mahmud Ahmed')}`);
    check(srch2.data.songs?.some((x: any) => x.id === ge.id), 'Latin artist name finds the Ge\'ez artist (Mahmud Ahmed → ማህሙድ አህመድ)');
    const typo = await anon.req(`/api/search?q=${encodeURIComponent('Teddy Renamd')}`);
    check(typo.data.artists?.some((a: any) => a.stageName === 'Teddy Renamed') || typo.data.songs?.some((x: any) => x.artistName === 'Teddy Renamed'), 'Small typos still find results');
    const hiddenSearch = await prisma.song.create({ data: { title: 'Secret Pending Song', artistId: searchArtist!.id, artistName: 'x', approved: false } });
    invalidateSearchIndex();
    check(!(await anon.req('/api/search?q=Secret%20Pending')).data.songs.some((x: any) => x.id === hiddenSearch.id), 'Unpublished songs never appear in search');
    check((await anon.req('/api/search?q=zzzzqqqqxxxx')).data.totalMatches === 0, 'Nonsense finds nothing');
    await prisma.song.deleteMany({ where: { id: { in: [ge.id, hiddenSearch.id] } } });
    invalidateSearchIndex();

    console.log('\n🔔 Notifications');
    const ln = await listener.req('/api/notifications');
    const types = (ln.data.items || []).map((n: any) => n.type);
    check(
      ['application_approved', 'song_approved', 'lyrics_approved', 'song_rejected', 'copyright_takedown'].every((t) => types.includes(t)),
      'Artist was notified about approval, songs, lyrics and the takedown',
      types
    );
    check(ln.data.unread === ln.data.items.length && ln.data.items.every((n: any) => n.readAt === null), 'New notifications start unread');
    check(ln.data.items.find((n: any) => n.type === 'song_rejected')?.body.includes('Poor audio'), 'Rejection reason included');
    const royN = await royArtist.req('/api/notifications');
    check(royN.data.items.some((n: any) => n.type === 'payout_paid' && n.body.includes('TELEBIRR-123')), 'Artist notified when a payout is sent');
    await listenerOnly.req('/api/artists/artist-3/follow', { method: 'POST' });
    await listenerOnly.req('/api/artists/artist-3/follow', { method: 'POST' });
    await listenerOnly.req('/api/artists/artist-3/follow', { method: 'POST' });
    const followN = (await royArtist.req('/api/notifications')).data.items.filter((n: any) => n.type === 'new_follower');
    check(followN.length === 1 && followN[0].title.includes('Plain Listener'), 'New follower notified once (follow/unfollow toggling does not spam)', followN.length);
    check((await new Browser().req('/api/notifications')).status === 401, 'Notifications need sign-in');
    const otherId = royN.data.items[0].id;
    const markOther = await listener.req('/api/notifications/read', { method: 'POST', json: { ids: [otherId] } });
    check(markOther.data.marked === 0 && (await prisma.notification.findUnique({ where: { id: otherId } }))?.readAt === null, "Can't mark someone else's notifications");
    const firstId = ln.data.items[0].id;
    await listener.req('/api/notifications/read', { method: 'POST', json: { ids: [firstId] } });
    check((await listener.req('/api/notifications/unread-count')).data.unread === ln.data.unread - 1, 'Marking one as read lowers the count');
    await listener.req('/api/notifications/read', { method: 'POST', json: { all: true } });
    check((await listener.req('/api/notifications/unread-count')).data.unread === 0, 'Mark all as read');

    console.log('\n📤 CSV exports');
    const today = new Date().toISOString().slice(0, 10);
    const playsCsv = await adminBrowser.req(`/api/admin/export/plays?from=${today}&to=${today}`);
    const playLines = String(playsCsv.data).replace(/^﻿/, '').trim().split('\r\n');
    check(playsCsv.status === 200 && playLines[0] === 'date,plays,unique_listeners' && playLines.length === 2 && playLines[1].startsWith(today) && Number(playLines[1].split(',')[1]) > 0, 'Admin exports plays per day as CSV', playLines);
    const songsCsv = await adminBrowser.req('/api/admin/export/songs');
    check(songsCsv.status === 200 && String(songsCsv.data).includes('plays_in_range'), 'Admin exports songs as CSV');
    check((await adminBrowser.req('/api/admin/export/payments')).status === 403, 'Only the superadmin can export payments');
    const payCsv = await superadmin.req('/api/admin/export/payments');
    check(payCsv.status === 200 && String(payCsv.data).includes('tx_ref'), 'Superadmin exports payments as CSV');
    check((await superadmin.req('/api/admin/export/users?from=2026-02-01&to=2025-01-01')).status === 400, 'Export rejects a backwards date range');
    check((await superadmin.req('/api/admin/export/secrets')).status === 404, 'Unknown export kind is a 404');
    check((await listener.req('/api/admin/export/users')).status === 403, 'Listeners cannot export');
    const { csvCell } = await import('./routes/adminExport');
    check(csvCell('=HYPERLINK("x")') === `"'=HYPERLINK(""x"")"` && csvCell(-5) === '-5' && csvCell('a,b') === '"a,b"', 'CSV cells are quoted and formulas defused');

    console.log('\n🔔 New-release alerts, albums, collections, history');
    {
      // Created directly: this run has already used the sign-up limit for one address.
      const { createUser } = await import('./users');
      const { hashPassword } = await import('./passwords');
      const join = async (b: Browser, name: string, email: string, password: string) => {
        const u = await createUser({ name, email, passwordHash: await hashPassword(password) });
        await b.signIn(email, password);
        return { data: { user: u } };
      };
      const fan = new Browser();
      const fanEmail = `fan_${RUN}@zema.test`;
      const fanReg = await join(fan, 'Fan One', fanEmail, 'fan-pass-12345');
      const fanId = fanReg.data.user.id;
      const art = await prisma.artist.findFirstOrThrow({ where: { userId: reg.data.user.id } });
      await fan.req(`/api/artists/${art.id}/follow`, { method: 'POST' });
      const mk = (title: string, albumTitle: string, extra = {}) =>
        prisma.song.create({ data: { title, albumTitle, artistId: art.id, artistName: art.stageName, genre: 'E2E-Genre', scaleType: 'bati', moderationStatus: 'pending', ...extra } });
      const a1 = await mk('Album One', 'E2E Album', { occasions: ['wedding'] });
      const a2 = await mk('Album Two', 'E2E Album');
      const single = await mk('Lone Single', 'Single');
      const approveSong = (id: string) => adminBrowser.req(`/api/admin/songs/${id}/approve`, { method: 'PATCH' });
      const approveAny = async (id: string) => {
        const r = await approveSong(id);
        return r.status === 200 ? r : adminBrowser.req('/api/admin/moderate-song', { method: 'POST', json: { songId: id, approve: true } });
      };
      const alerts = () => prisma.notification.findMany({ where: { userId: fanId, type: 'new_release' } });
      check((await approveAny(a1.id)).status === 200 && (await alerts()).length === 1, 'Follower is told when a song goes live', await alerts());
      await approveAny(a2.id);
      check((await alerts()).length === 1, 'Second song of the same album does not send another alert');
      await approveAny(single.id);
      check((await alerts()).length === 2, 'A separate single sends its own alert');
      await adminBrowser.req('/api/admin/moderate-song', { method: 'POST', json: { songId: single.id, approve: false, reason: 'x' } });
      await approveAny(single.id);
      check((await alerts()).length === 2, 'Approving a song again does not repeat the alert');

      const album = await anon.req(`/api/albums/${a2.id}`);
      check(album.status === 200 && album.data.title === 'E2E Album' && album.data.songs.length === 2, 'Album page groups the songs of one album', album.data);
      check((await anon.req(`/api/albums/${single.id}`)).status === 404, '"Single" is not treated as an album');
      const weddings = await anon.req('/api/collections/wedding');
      check(weddings.data.songs?.some((x: any) => x.id === a1.id) && !weddings.data.songs.some((x: any) => x.id === a2.id), 'Wedding collection only has songs tagged for weddings');
      check((await anon.req('/api/collections')).data.some((c: any) => c.slug === 'bati' && c.count >= 3), 'Scale collections count real songs');
      check((await anon.req('/api/collections/nope')).status === 404, 'Unknown collection is a 404');

      check((await fan.req('/api/user/for-you')).data.personal === true, 'Follows are enough for "Made for you"');
      const fy = await fan.req('/api/user/for-you');
      check(fy.data.songs.some((x: any) => x.id === a1.id), '"Made for you" suggests songs by a followed artist');
      await fan.req(`/api/songs/${a1.id}/like`, { method: 'POST' });
      check(!(await fan.req('/api/user/for-you')).data.songs.some((x: any) => x.id === a1.id), 'Songs already liked are not suggested');
      await fan.req(`/api/songs/${a1.id}/play`, { method: 'POST' });
      await fan.req(`/api/songs/${single.id}/play`, { method: 'POST' });
      const recent = await fan.req('/api/user/recent');
      check(recent.data[0]?.id === single.id && recent.data[1]?.id === a1.id, 'Recently played is newest first', recent.data.map((x: any) => x.title));
      check((await new Browser().req('/api/user/recent')).status === 401, 'History needs sign-in');
      check((await fan.req('/api/user/following')).data[0]?.id === art.id, 'Library gets the real followed artists');
      const none = new Browser();
      await join(none, 'Nobody', `none_${RUN}@zema.test`, 'none-pass-12345');
      check((await none.req('/api/user/for-you')).data.personal === false, 'No taste data = no pretend recommendations');

      const pl = await fan.req('/api/playlists', { method: 'POST', json: { title: 'Shared', songIds: [a1.id] } });
      check((await new Browser().req(`/api/playlists/${pl.data.id}`)).status === 404, 'A private playlist link shows nothing to others');
      await fan.req(`/api/playlists/${pl.data.id}`, { method: 'PATCH', json: { isPublic: true } });
      check((await new Browser().req(`/api/playlists/${pl.data.id}`)).data.songs?.length === 1, 'A public playlist opens for everyone');

      console.log('\n💝 Tips');
      const tipUrl = `/api/artists/${art.id}/tip`;
      check((await new Browser().req(tipUrl, { method: 'POST', json: { amount: 50 } })).status === 401, 'Tipping needs sign-in');
      check((await fan.req(tipUrl, { method: 'POST', json: { amount: 50 } })).status === 403, 'Tipping needs a confirmed email');
      await prisma.user.update({ where: { id: fanId }, data: { emailVerified: true } });
      for (const bad of [0, 5, 10.5, -20, 10001, 'abc']) {
        const r = await fan.req(tipUrl, { method: 'POST', json: { amount: bad } });
        if (r.status !== 400) check(false, `Tip amount ${bad} is rejected`, r.status);
      }
      check((await fan.req('/api/artists/artist-1/tip', { method: 'POST', json: { amount: 50 } })).status === 409, 'An artist without an account cannot be tipped');
      check((await listener.req(tipUrl, { method: 'POST', json: { amount: 50 } })).status === 400, "Artists can't tip themselves");
      const t1 = await fan.req(tipUrl, { method: 'POST', json: { amount: 50, message: 'Love it' } });
      check(t1.status === 201 && /^zematip-/.test(t1.data.txRef), 'Tip checkout started', t1.data);
      check((await fan.req(`/api/tips/verify/${t1.data.txRef}`, { method: 'POST' })).data.status === 'pending', 'Unpaid tip stays pending');
      check((await none.req(`/api/tips/verify/${t1.data.txRef}`, { method: 'POST' })).status === 404, "Other people's tips are not visible");
      const periodNow = periodOf(Date.now());
      const revBefore = (await superadmin.req(`/api/admin/royalties?period=${periodNow}`)).data.statement.revenueSantim;
      chapaTx.get(t1.data.txRef)!.paidAmount = 50;
      await Promise.all([anon.req(`/api/payments/chapa/callback?trx_ref=${t1.data.txRef}`), fan.req(`/api/tips/verify/${t1.data.txRef}`, { method: 'POST' })]);
      const tipRow = await prisma.tip.findUniqueOrThrow({ where: { txRef: t1.data.txRef } });
      check(tipRow.status === 'success' && (await prisma.notification.count({ where: { type: 'tip_received', refId: tipRow.id } })) === 1, 'A paid tip is counted once, even when confirmed twice at the same moment');
      check((await superadmin.req(`/api/admin/royalties?period=${periodNow}`)).data.statement.revenueSantim === revBefore, 'Tips do not enter Pro revenue');
      check(!(await prisma.user.findUniqueOrThrow({ where: { id: fanId } })).proExpiresAt, 'A tip does not give Pro');
      const t2 = await fan.req(tipUrl, { method: 'POST', json: { amount: 500 } });
      chapaTx.get(t2.data.txRef)!.paidAmount = 1;
      check((await fan.req(`/api/tips/verify/${t2.data.txRef}`, { method: 'POST' })).data.status === 'failed', 'Underpaid tip is refused');
      const mine = await listener.req('/api/artist/tips');
      check(mine.data.totalEtb === 50 && mine.data.waitingEtb === 50 && mine.data.tips[0].message === 'Love it' && !('userId' in mine.data.tips[0]), 'Artist sees tips, not who sent them', mine.data);
      check((await adminBrowser.req('/api/admin/tips')).status === 403, 'Only the superadmin handles tip money');
      const owed = (await superadmin.req('/api/admin/tips')).data.find((g: any) => g.artistId === art.id);
      check(owed?.totalEtb === 50, 'Superadmin sees what is owed to each artist', owed);
      const pay = () => superadmin.req(`/api/admin/tips/${art.id}/paid`, { method: 'POST', json: { reference: 'TB-1', tipIds: owed.tipIds } });
      check((await pay()).data.amount === 50 && (await pay()).status === 409, 'Tips are marked as sent only once');

      console.log('\n🔐 Two-step login');
      const { totpCode, currentStep } = await import('./totp');
      // RFC 6238 test vector (SHA-1, time 59 s → 94287082; last six digits).
      check(totpCode('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', 1) === '287082', 'Codes match the official RFC 6238 test value');
      check((await fan.req('/api/auth/two-step')).status === 403, 'Two-step settings are for staff');
      const stEmail = `twostep_${RUN}@zema.test`;
      const stPass = 'two-step-pass-123';
      const st = new Browser();
      const stReg = await join(st, 'Two Step', stEmail, stPass);
      await superadmin.req('/api/admin/users/role', { method: 'PATCH', json: { email: stEmail, role: 'admin' } });
      await st.signIn(stEmail, stPass);
      check((await st.req('/api/auth/two-step/setup', { method: 'POST', json: { password: 'wrong' } })).status === 401, 'Setup needs the password');
      const setup = await st.req('/api/auth/two-step/setup', { method: 'POST', json: { password: stPass } });
      const secret = setup.data.secret as string;
      check(/^[A-Z2-7]{32}$/.test(secret) && !(await prisma.user.findUniqueOrThrow({ where: { id: stReg.data.user.id } })).totpSecret!.includes(secret), 'The secret is stored encrypted');
      check((await new Browser().signIn(stEmail, stPass)).status === 200, 'An unfinished setup does not lock anyone out');
      check((await st.req('/api/auth/two-step/enable', { method: 'POST', json: { code: '000000' } })).status === 400, 'A wrong code does not turn it on');
      const on = await st.req('/api/auth/two-step/enable', { method: 'POST', json: { code: totpCode(secret, currentStep() - 1) } });
      check(on.status === 200 && on.data.recoveryCodes.length === 10, 'Turned on, with recovery codes', on.data);
      const tryLogin = (code?: string) => new Browser().req('/api/auth/login', { method: 'POST', json: { emailOrPhone: stEmail, password: stPass, code } });
      const noCode = await tryLogin();
      check(noCode.status === 401 && noCode.data.code === 'TWO_STEP_REQUIRED' && !noCode.setCookie.some((c) => c.startsWith('zema_token=') && !/Max-Age=0/.test(c)), 'Password alone no longer signs in');
      check((await new Browser().req('/api/auth/login', { method: 'POST', json: { emailOrPhone: stEmail, password: 'bad', code: '1' } })).data.code === undefined, 'A wrong password does not reveal that two-step is on');
      const good = totpCode(secret, currentStep());
      const both = await Promise.all([tryLogin(good), tryLogin(good)]);
      check(both.filter((r) => r.status === 200).length === 1, 'A code signs in exactly once', both.map((r) => r.status));
      const rec = on.data.recoveryCodes[0];
      check((await tryLogin(rec.toLowerCase())).status === 200 && (await tryLogin(rec)).status === 401, 'A recovery code works once');
      await new Browser().req('/api/auth/forgot-password', { method: 'POST', json: { email: stEmail } });
      const reset = await new Browser().req('/api/auth/reset-password', { method: 'POST', json: { token: lastLink(stEmail, 'reset-password'), newPassword: stPass } });
      check(reset.data.signInRequired === true && !reset.data.user, 'Resetting the password does not skip the second step', reset.data);
      check((await adminBrowser.req(`/api/admin/users/${stReg.data.user.id}/reset-two-step`, { method: 'POST' })).status === 403, 'Only the superadmin can reset it for someone');
      check((await superadmin.req(`/api/admin/users/${stReg.data.user.id}/reset-two-step`, { method: 'POST' })).status === 200 && (await tryLogin()).status === 200, 'Superadmin reset lets a locked-out colleague in');

      console.log('\n🚨 Error alerts');
      const { reportError } = await import('./errorAlerts');
      const boom = () => reportError('server', 'GET /api/boom', new Error('Broken for abc@example.com 123'));
      await boom();
      await boom();
      const ev = await prisma.errorEvent.findFirst({ where: { message: { contains: '/api/boom' } } });
      check(ev?.count === 2 && !ev.message.includes('abc@example.com'), 'Same error is grouped, and emails are removed from it', ev);
      check((await prisma.notification.count({ where: { type: 'error_alert', refId: ev!.id } })) === 1, 'Superadmin is alerted once, not for every repeat');
      for (let i = 0; i < 2; i++) await anon.req('/api/client-errors', { method: 'POST', json: { message: 'App crash', page: '/home' } });
      const appEv = await prisma.errorEvent.findFirst({ where: { source: 'app' } });
      check(appEv?.count === 2 && appEv.alertedAt === null, 'A rare app error is recorded without an alert');
      check((await adminBrowser.req('/api/admin/errors')).status === 403, 'Error list is for the superadmin');
      check((await superadmin.req(`/api/admin/errors/${ev!.id}/resolve`, { method: 'POST' })).status === 200 && !(await superadmin.req('/api/admin/errors')).data.some((x: any) => x.id === ev!.id), 'An error can be closed');
    }

    console.log('\n🧪 Tester report fixes (audio addresses, artist profiles, 404s)');
    {
      const { r2KeyFromUrl } = await import('./r2');
      const { needsAudioRepair } = await import('./audioRepair');
      const { toSongDTO, toArtistDTO } = await import('./dto');
      const { isKnownPath } = await import('../src/lib/routes');
      const { bestFileFor } = await import('../src/lib/quality');
      const older = { '32k': 'a', '64k': 'b', '128k': 'c', '192k': 'd' };
      check(bestFileFor(older, '320k') === 'd' && bestFileFor({ ...older, '320k': 'e' }, '320k') === 'e' && bestFileFor({ '128k': 'c' }, '32k') === 'c', 'Very high quality falls back to the best file an older song has');
      const raw = 'https://abc123.r2.cloudflarestorage.com/zema-media/tracks/song-x.mp3';
      check(r2KeyFromUrl(raw) === 'tracks/song-x.mp3' && r2KeyFromUrl('/api/audio/r2-stream/tracks%2Fs%2F32k.mp3') === 'tracks/s/32k.mp3', 'Old private storage addresses are understood');
      check(r2KeyFromUrl('https://evil.example/zema-media/tracks/x.mp3') === null && r2KeyFromUrl('https://abc.r2.cloudflarestorage.com/other-bucket/x.mp3') === null, 'Only our own storage is treated as ours');
      const dto = toSongDTO({ ...(await prisma.song.findFirstOrThrow()), fileUrls: { '32k': raw, '64k': raw, '128k': raw, '192k': raw } } as any);
      check(!JSON.stringify(dto.fileUrls).includes('cloudflarestorage') && dto.fileUrls['32k'] === '/api/audio/r2-stream/tracks%2Fsong-x.mp3', 'The private storage address is never sent to browsers');
      check(needsAudioRepair({ '32k': raw, '64k': raw, '128k': raw, '192k': raw }) && !needsAudioRepair({ '32k': 'a', '64k': 'b', '128k': 'c', '192k': 'd' }), 'Songs with one file under four quality names are found for repair');
      const noPhoto = toArtistDTO({ ...(await prisma.artist.findFirstOrThrow()), imageUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400' } as any);
      check(noPhoto.imageUrl.startsWith('data:image/svg+xml'), "Artists without a photo get their initial, not a stranger's stock photo");
      check(isKnownPath('/') && isKnownPath('/trending') && isKnownPath('/song/abc') && !isKnownPath('/random-xyz'), 'Known and unknown addresses are told apart');
      const robots = await anon.req('/robots.txt');
      const sitemap = await anon.req('/sitemap.xml');
      check(robots.status === 200 && String(robots.data).includes('Sitemap:') && String(sitemap.data).includes('<urlset'), 'robots.txt and sitemap.xml are real files');

      // Artist profiles: copies are flagged, the badge is given by staff, test profiles can be removed.
      const copy = await prisma.artist.create({ data: { name: 'Copy', stageName: 'Teddy Renamed'.toUpperCase() } });
      check(copy.verified === false, 'A new artist profile is not verified by default');
      const profiles = await adminBrowser.req('/api/admin/artist-profiles');
      check(profiles.status === 200 && profiles.data.find((p: any) => p.id === copy.id)?.duplicateName === true, 'Staff see profiles that share a name');
      check((await listener.req('/api/admin/artist-profiles')).status === 403, 'Listeners cannot see the artist profile list');
      check((await adminBrowser.req(`/api/admin/artist-profiles/${copy.id}`, { method: 'PATCH', json: { verified: true } })).status === 200 && (await prisma.artist.findUniqueOrThrow({ where: { id: copy.id } })).verified, 'Staff can give the verified badge');
      check((await adminBrowser.req(`/api/admin/artist-profiles/${copy.id}`, { method: 'DELETE' })).status === 403, 'Only the superadmin can remove a profile');
      const owned = await prisma.artist.findFirstOrThrow({ where: { userId: { not: null } } });
      check((await superadmin.req(`/api/admin/artist-profiles/${owned.id}`, { method: 'DELETE' })).status === 409, "A profile that belongs to someone's account can't be removed");
      check((await superadmin.req(`/api/admin/artist-profiles/${copy.id}`, { method: 'DELETE' })).status === 200 && !(await prisma.artist.findUnique({ where: { id: copy.id } })), 'The superadmin removes a test profile');

      // "Remove from artists": both admin types can take an artist (with an account) off Zema.
      const goneUser = await createUser({ name: 'Gone Artist', email: `gone_${RUN}@zema.test`, passwordHash: await hashPassword('gone-pass-123'), role: 'artist', emailVerified: true });
      const goneArtist = await prisma.artist.create({ data: { userId: goneUser.id, name: 'Gone Artist', stageName: `Gone Artist ${RUN}`, verified: true } });
      const goneSong = await prisma.song.create({ data: { title: 'Gone Song', artistId: goneArtist.id, artistName: goneArtist.stageName, approved: true, moderationStatus: 'approved' } });
      const goneBrowser = new Browser();
      await goneBrowser.signIn(`gone_${RUN}@zema.test`, 'gone-pass-123');
      check((await listener.req(`/api/admin/artist-profiles/${goneArtist.id}/remove`, { method: 'POST', json: {} })).status === 403, 'Listeners cannot remove artists');
      const gone = await adminBrowser.req(`/api/admin/artist-profiles/${goneArtist.id}/remove`, { method: 'POST', json: { reason: 'Uploaded music that is not theirs' } });
      check(gone.status === 200 && gone.data.keptForRecords === false, 'An admin removes an artist who has an account', gone.data);
      check(!(await prisma.artist.findUnique({ where: { id: goneArtist.id } })) && !(await prisma.song.findUnique({ where: { id: goneSong.id } })), 'With no money records, the profile and songs are deleted');
      check((await prisma.user.findUniqueOrThrow({ where: { id: goneUser.id } })).role === 'listener', 'The removed artist keeps their account as a listener');
      check((await goneBrowser.req('/api/auth/me')).status === 401, 'The removed artist is signed out so the new role takes effect');
      check(Boolean(await prisma.notification.findFirst({ where: { userId: goneUser.id, type: 'artist_removed' } })), 'The removed artist is told in their notifications');

      const keptUser = await createUser({ name: 'Kept Artist', email: `kept_${RUN}@zema.test`, role: 'artist', emailVerified: true });
      const keptArtist = await prisma.artist.create({ data: { userId: keptUser.id, name: 'Kept', stageName: `Kept Artist ${RUN}` } });
      const keptSong = await prisma.song.create({ data: { title: 'Kept Song', artistId: keptArtist.id, artistName: keptArtist.stageName, approved: true, moderationStatus: 'approved' } });
      await prisma.tip.create({ data: { artistId: keptArtist.id, txRef: `tip-kept-${RUN}`, amount: 50, status: 'success', verifiedAt: new Date() } });
      const kept = await superadmin.req(`/api/admin/artist-profiles/${keptArtist.id}/remove`, { method: 'POST', json: {} });
      const keptRow = await prisma.artist.findUnique({ where: { id: keptArtist.id } });
      check(kept.status === 200 && kept.data.keptForRecords === true && Boolean(keptRow?.removedAt) && keptRow?.userId === null, 'An artist with tips is hidden, not deleted, so the money records stay', kept.data);
      check((await prisma.song.findUniqueOrThrow({ where: { id: keptSong.id } })).approved === false, "A removed artist's songs come off the site");
      check((await anon.req(`/api/artists/${keptArtist.id}`)).status === 404 && !(await anon.req('/api/artists')).data.some((a: any) => a.id === keptArtist.id), 'A removed artist is gone from public artist pages and lists');
      check((await adminBrowser.req('/api/admin/artist-profiles')).data.find((p: any) => p.id === keptArtist.id)?.removed === true, 'Staff can tell a hidden removed profile apart');
      check((await superadmin.req(`/api/admin/artist-profiles/${keptArtist.id}/remove`, { method: 'POST', json: {} })).status === 404, 'An artist cannot be removed twice');

      // Nobody can apply with a name another artist already uses.
      const copycat = new Browser();
      await createUser({ name: 'Copy Cat', email: `copycat_${RUN}@zema.test`, passwordHash: await hashPassword('copycat-pass-123') });
      await copycat.signIn(`copycat_${RUN}@zema.test`, 'copycat-pass-123');
      const taken = await copycat.req('/api/artist/apply', { method: 'POST', body: applicationForm({ stageName: 'teddy renamed' }, TINY_PNG, 'id.png') });
      check(taken.status === 409 && taken.data.code === 'STAGE_NAME_TAKEN', 'Applying with an existing artist name is refused', taken.data);
    }

    console.log('\n📣 Promotions, news and podcasts');
    {
      const fan = new Browser();
      await createUser({ name: 'Fan', email: `fan2_${RUN}@zema.test`, passwordHash: await hashPassword('fan2-pass-12345') });
      await fan.signIn(`fan2_${RUN}@zema.test`, 'fan2-pass-12345');
      const pro = new Browser();
      const proUser = await createUser({ name: 'Pro Fan', email: `profan_${RUN}@zema.test`, passwordHash: await hashPassword('profan-pass-123') });
      await prisma.user.update({ where: { id: proUser.id }, data: { proExpiresAt: new Date(Date.now() + 86400_000) } });
      await pro.signIn(`profan_${RUN}@zema.test`, 'profan-pass-123');

      // --- Banners and ads (superadmin only) ---
      const promoForm = (fields: Record<string, string>, withImage = true) => {
        const f = new FormData();
        for (const [k, v] of Object.entries(fields)) f.append(k, v);
        if (withImage) f.append('image', new Blob([coverBytes], { type: 'image/png' }), 'banner.png');
        return f;
      };
      check((await adminBrowser.req('/api/admin/promotions', { method: 'POST', body: promoForm({ title: 'X' }) })).status === 403, 'Only the superadmin can create banners and ads');
      check((await fan.req('/api/admin/promotions')).status === 403, 'Listeners cannot see the ad list');
      const noImage = await superadmin.req('/api/admin/promotions', { method: 'POST', body: promoForm({ title: 'No picture' }, false) });
      check(noImage.status === 400, 'A banner needs a picture', noImage.data);
      const evilLink = await superadmin.req('/api/admin/promotions', { method: 'POST', body: promoForm({ title: 'Evil', link: 'javascript:alert(1)' }) });
      check(evilLink.status === 400, 'javascript: links are refused', evilLink.data);
      const protoRel = await superadmin.req('/api/admin/promotions', { method: 'POST', body: promoForm({ title: 'Evil', link: '//evil.example' }) });
      check(protoRel.status === 400, 'Links to other sites must be full https addresses');
      const promo = await superadmin.req('/api/admin/promotions', { method: 'POST', body: promoForm({ title: 'New album out now', link: '/song/abc', placement: 'home_top' }) });
      check(promo.status === 201 && promo.data.imageUrl?.startsWith('/api/media/images/') && promo.data.status === 'running', 'Superadmin creates a promotion with a picture', promo.data);
      const banner = await fetch(`${BASE_URL}${promo.data.imageUrl}`);
      check(banner.status === 200 && banner.headers.get('content-type') === 'image/jpeg', 'The banner picture is served');
      const ad = await superadmin.req('/api/admin/promotions', {
        method: 'POST',
        body: promoForm({ title: 'Buy coffee', link: 'https://coffee.example/shop', isAd: 'true', advertiser: 'Coffee Co', priceEtb: '5000' }),
      });
      check(ad.status === 201 && ad.data.isAd && ad.data.priceEtb === 5000, 'Superadmin creates a paid ad', ad.data);
      const later = await superadmin.req('/api/admin/promotions', { method: 'POST', body: promoForm({ title: 'Next week', startsAt: new Date(Date.now() + 7 * 86400_000).toISOString() }) });
      check(later.data.status === 'scheduled', 'A banner can be scheduled for later');
      const backwards = await superadmin.req('/api/admin/promotions', { method: 'POST', body: promoForm({ title: 'Bad dates', endsAt: new Date(Date.now() - 86400_000).toISOString() }) });
      check(backwards.status === 400, 'An end date before the start is refused');
      const forAnon = await anon.req('/api/promotions?placement=home_top');
      const ids = (r: any) => (r.data as any[]).map((p) => p.id);
      check(forAnon.status === 200 && ids(forAnon).includes(promo.data.id) && ids(forAnon).includes(ad.data.id) && !ids(forAnon).includes(later.data.id), 'Visitors see running banners and ads, not scheduled ones', forAnon.data);
      check(!('priceEtb' in forAnon.data[0]) && !('advertiser' in forAnon.data[0]) && !('impressions' in forAnon.data[0]), 'Prices and numbers are not sent to the app');
      const forPro = await pro.req('/api/promotions?placement=home_top');
      check(ids(forPro).includes(promo.data.id) && !ids(forPro).includes(ad.data.id), 'Pro members see promotions but no paid ads', forPro.data);
      check((await anon.req('/api/promotions?placement=search')).data.length === 0, 'Banners only show in their own place');
      await anon.req('/api/promotions/seen', { method: 'POST', json: { ids: [ad.data.id, 'not-an-id'] } });
      await anon.req(`/api/promotions/${ad.data.id}/click`, { method: 'POST' });
      const adStats = (await superadmin.req('/api/admin/promotions')).data;
      const adRow = adStats.promotions.find((p: any) => p.id === ad.data.id);
      check(adRow?.impressions === 1 && adRow.clicks === 1 && adRow.clickRate === 100 && adStats.totals.adRevenueEtb === 5000, 'Views, taps and ad income are counted', adRow);
      const paused = await superadmin.req(`/api/admin/promotions/${ad.data.id}`, { method: 'PATCH', json: { active: false } });
      check(paused.data.status === 'paused' && !ids(await anon.req('/api/promotions?placement=home_top')).includes(ad.data.id), 'A paused ad stops showing');
      const oldImage = promo.data.imageUrl.split('/').pop();
      const replaced = await superadmin.req(`/api/admin/promotions/${promo.data.id}`, { method: 'PATCH', body: promoForm({ subtitle: 'Listen now' }) });
      check(replaced.status === 200 && replaced.data.subtitle === 'Listen now' && replaced.data.imageUrl !== promo.data.imageUrl && !(await prisma.profileImage.findUnique({ where: { id: oldImage } })), 'Changing the picture deletes the old one');
      check((await superadmin.req(`/api/admin/promotions/${later.data.id}`, { method: 'DELETE' })).status === 200 && !(await prisma.promotion.findUnique({ where: { id: later.data.id } })), 'A banner can be deleted');

      // --- News and the urgent strip (both admin types) ---
      check((await fan.req('/api/admin/news', { method: 'POST', json: { title: 'x', body: 'y' } })).status === 403, 'Listeners cannot post news');
      const fanBefore = await prisma.notification.count({ where: { user: { email: `fan2_${RUN}@zema.test` }, type: 'news' } });
      const newsForm = (fields: Record<string, string>) => {
        const f = new FormData();
        for (const [k, v] of Object.entries(fields)) f.append(k, v);
        return f;
      };
      const post = await adminBrowser.req('/api/admin/news', { method: 'POST', body: newsForm({ title: 'Zema is live', body: 'We launched.\n\nWelcome!', category: 'zema', notifyAudience: 'listener' }) });
      check(post.status === 201 && post.data.status === 'published' && post.data.notifiedAt, 'An admin publishes news and the notification goes out at once', post.data);
      const fanNews = await prisma.notification.findMany({ where: { user: { email: `fan2_${RUN}@zema.test` }, type: 'news' } });
      check(fanNews.length === fanBefore + 1 && fanNews.some((n) => n.link === `/news/${post.data.id}`), 'Listeners got the news notification with a link');
      const artistsGot = await prisma.notification.count({ where: { type: 'news', refId: post.data.id, user: { role: { not: 'listener' } } } });
      check(artistsGot === 0, 'Only the chosen group is notified');
      const sched = await superadmin.req('/api/admin/news', {
        method: 'POST',
        body: newsForm({ title: 'Concert on Friday', body: 'Details soon.', category: 'events', notifyAudience: 'all', publishAt: new Date(Date.now() + 3600_000).toISOString() }),
      });
      check(sched.data.status === 'scheduled' && !sched.data.notifiedAt, 'A post can be scheduled; its notification waits', sched.data);
      const publicList = await anon.req('/api/news');
      check(publicList.data.posts.some((p: any) => p.id === post.data.id) && !publicList.data.posts.some((p: any) => p.id === sched.data.id), 'Scheduled posts are not public yet');
      check((await anon.req(`/api/news/${sched.data.id}`)).status === 404 && (await adminBrowser.req(`/api/news/${sched.data.id}`)).status === 200, 'Only staff can open a scheduled post');
      check((await anon.req(`/api/news/${post.data.id}`)).data.body.includes('Welcome!'), 'Anyone can read a published post');
      // Time passes: the scheduler sends it once.
      await prisma.newsPost.update({ where: { id: sched.data.id }, data: { publishAt: new Date(Date.now() - 1000) } });
      await runScheduledPublishing();
      await runScheduledPublishing();
      const sent = await prisma.notification.count({ where: { refId: sched.data.id } });
      const activeUsers = await prisma.user.count({ where: { status: 'active' } });
      check(sent === activeUsers, 'When a scheduled post goes live, everyone is notified exactly once', { sent, activeUsers });
      const edited = await adminBrowser.req(`/api/admin/news/${sched.data.id}`, { method: 'PATCH', body: newsForm({ notifyAudience: 'artist', title: 'Concert on Saturday' }) });
      check(edited.data.title === 'Concert on Saturday' && edited.data.notifyAudience === 'all', 'A sent notification cannot be sent again to another group');
      check((await anon.req('/api/news?category=events')).data.posts.every((p: any) => p.category === 'events'), 'News can be filtered by category');
      check((await adminBrowser.req(`/api/admin/news/${post.data.id}`, { method: 'DELETE' })).status === 200 && (await prisma.notification.count({ where: { refId: post.data.id } })) === 0, 'Deleting a post removes its notifications');

      const alertRes = await adminBrowser.req('/api/admin/site-alerts', { method: 'POST', json: { message: 'Maintenance tonight', tone: 'danger', link: 'javascript:x' } });
      check(alertRes.status === 400, 'Urgent strip links are checked too');
      const strip = await adminBrowser.req('/api/admin/site-alerts', { method: 'POST', json: { message: 'Maintenance tonight', tone: 'danger' } });
      check(strip.status === 201 && (await anon.req('/api/site-alerts')).data.some((a: any) => a.id === strip.data.id), 'The urgent strip shows to everyone');
      await adminBrowser.req(`/api/admin/site-alerts/${strip.data.id}/end`, { method: 'POST' });
      check(!(await anon.req('/api/site-alerts')).data.some((a: any) => a.id === strip.data.id), 'Ending it takes it down at once');

      // --- Podcasts (staff upload; anyone listens) ---
      const showForm = new FormData();
      showForm.append('title', 'Addis Talks');
      showForm.append('host', 'Hana');
      showForm.append('category', 'Talk');
      showForm.append('cover', new Blob([coverBytes], { type: 'image/png' }), 'cover.png');
      check((await fan.req('/api/admin/podcasts', { method: 'POST', body: showForm })).status === 403, 'Listeners cannot create podcasts');
      const show = await adminBrowser.req('/api/admin/podcasts', { method: 'POST', body: showForm });
      check(show.status === 201 && show.data.coverUrl.startsWith('/api/media/images/'), 'An admin creates a show with a cover', show.data);
      check(!(await anon.req('/api/podcasts')).data.some((s: any) => s.id === show.data.id), 'A show without episodes is not listed yet');
      await fan.req(`/api/podcasts/${show.data.id}/follow`, { method: 'POST' });
      const epForm = (title: string, publishAt?: string) => {
        const f = new FormData();
        f.append('title', title);
        f.append('episodeNumber', '1');
        if (publishAt) f.append('publishAt', publishAt);
        f.append('audioFile', tinyWav(), 'ep.wav');
        return f;
      };
      const notAudio = new FormData();
      notAudio.append('title', 'Bad');
      notAudio.append('audioFile', new Blob([Buffer.from('hello')], { type: 'text/plain' }), 'notes.txt');
      check((await adminBrowser.req(`/api/admin/podcasts/${show.data.id}/episodes`, { method: 'POST', body: notAudio })).status === 400, 'Only audio files are accepted as episodes');
      const ep1 = await adminBrowser.req(`/api/admin/podcasts/${show.data.id}/episodes`, { method: 'POST', body: epForm('Episode one') });
      check(ep1.status === 201 && ep1.data.title === 'Episode one', 'An admin uploads an episode', ep1.data);
      const stored = await prisma.podcastEpisode.findUniqueOrThrow({ where: { id: ep1.data.id } });
      check(Object.keys(stored.fileUrls as object).sort().join(',') === '128k,64k', 'Episodes are stored in two speech qualities');
      const followerNote = await prisma.notification.findFirst({ where: { type: 'new_episode', refId: ep1.data.id, user: { email: `fan2_${RUN}@zema.test` } } });
      check(followerNote?.link === `/podcast/${show.data.id}`, 'Followers are told about a new episode', followerNote);
      const ep2 = await adminBrowser.req(`/api/admin/podcasts/${show.data.id}/episodes`, { method: 'POST', body: epForm('Episode two', new Date(Date.now() + 86400_000).toISOString()) });
      const showPage = await anon.req(`/api/podcasts/${show.data.id}`);
      check(showPage.status === 200 && showPage.data.episodes.length === 1 && showPage.data.show.followers === 1, 'Visitors see live episodes only', showPage.data);
      check((await adminBrowser.req(`/api/podcasts/${show.data.id}`)).data.episodes.length === 2, 'Staff also see scheduled episodes');
      check((await anon.req('/api/podcasts')).data.some((s: any) => s.id === show.data.id && s.episodeCount === 1), 'The show is listed once it has an episode');
      const stream = await anon.req(`/api/podcasts/episodes/${ep1.data.id}/stream?quality=128k`);
      check(stream.status === 200 && typeof stream.data.streamUrl === 'string', 'An episode can be streamed', stream.data);
      check((await anon.req(`/api/podcasts/episodes/${ep2.data.id}/stream`)).status === 404, 'A scheduled episode cannot be streamed yet');
      check((await anon.req(`/api/audio/r2-stream/podcasts%2F${ep2.data.id}%2F128k.mp3`)).status !== 200, 'Nor fetched through the audio proxy');
      await anon.req(`/api/podcasts/episodes/${ep1.data.id}/play`, { method: 'POST' });
      await anon.req(`/api/podcasts/episodes/${ep1.data.id}/play`, { method: 'POST' });
      check((await prisma.podcastEpisode.findUniqueOrThrow({ where: { id: ep1.data.id } })).playCount === 1, 'A play is counted once, not on every resume');
      check((await fan.req('/api/user/podcasts')).data.some((s: any) => s.id === show.data.id), 'Followed shows are listed for the listener');
      await adminBrowser.req(`/api/admin/podcasts/${show.data.id}`, { method: 'PATCH', json: { published: false } });
      check((await anon.req(`/api/podcasts/${show.data.id}`)).status === 404 && (await anon.req(`/api/podcasts/episodes/${ep1.data.id}/stream`)).status === 404, 'A hidden show and its episodes disappear for listeners');
      await adminBrowser.req(`/api/admin/podcasts/${show.data.id}`, { method: 'PATCH', json: { published: true } });
      const meta = await metaForPath(`/podcast/${show.data.id}`, BASE_URL);
      check(meta.title.includes('Addis Talks') && isKnownAppPath(`/podcast/${show.data.id}`) && isKnownAppPath('/podcasts') && isKnownAppPath('/news') && isKnownAppPath(`/news/${sched.data.id}`), 'Podcast and news pages have addresses and link previews');
      check((await adminBrowser.req(`/api/admin/podcasts/episodes/${ep2.data.id}`, { method: 'DELETE' })).status === 200, 'An episode can be deleted');
      check((await adminBrowser.req(`/api/admin/podcasts/${show.data.id}`, { method: 'DELETE' })).status === 200 && (await prisma.podcastEpisode.count({ where: { showId: show.data.id } })) === 0, 'Deleting a show deletes its episodes');
    }

    console.log('\n🚪 Logout');
    await listener.req('/api/auth/logout', { method: 'POST' });
    check((await listener.req('/api/auth/me')).status === 401, 'Session cleared after logout');

    const artistAgain = new Browser();
    await artistAgain.signIn(listenerEmail, listenerPassword);
    const artistRow = await prisma.artist.findFirst({ where: { stageName: 'Teddy Renamed' } });
    check((await artistAgain.req('/api/auth/delete-account', { method: 'POST', json: { password: listenerPassword, confirm: 'DELETE' } })).status === 200, 'Artist deleted their account');
    const orphan = await prisma.artist.findUnique({ where: { id: artistRow!.id }, include: { songs: true } });
    check(orphan?.userId === null && orphan.songs.length > 0 && orphan.songs.every((x) => !x.approved), "Artist's songs are taken off Zema; records kept");

    console.log(failures === 0 ? `\n🎉 [SUCCESS] All ${passes} E2E checks passed.\n` : `\n❌ [FAILED] ${failures} of ${passes + failures} check(s) failed.\n`);
    if (failures) process.exitCode = 1;
  } catch (error) {
    console.error('\n❌ [E2E TEST CRASH]:', (error as Error).stack || (error as Error).message);
    process.exitCode = 1;
  } finally {
    server.close();
    chapa.close();
    await prisma.$disconnect();
    setTimeout(() => process.exit(process.exitCode ?? 0), 100);
  }
}

run();
