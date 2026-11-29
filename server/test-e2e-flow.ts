// Zema E2E Integration + Security Regression Runner
//
//   Memory store (safe, default for local checks):  DATABASE_URL= npx tsx server/test-e2e-flow.ts
//   Against your real DATABASE_URL (writes test rows):            npx tsx server/test-e2e-flow.ts
//
// Sessions are HttpOnly cookies, so this uses a tiny cookie jar per simulated browser.
import './test-env'; // must be the first import (see test-env.ts)
import { app } from '../server';
import { initDatabaseConnection } from './db';
import { ensureBootstrapSuperadmin } from './users';
import http from 'http';

const PORT = 3008;
const RUN = Date.now();
process.env.GEMINI_API_KEY = ''; // never spend real AI quota in tests
process.env.BOOTSTRAP_SUPERADMIN_EMAIL = `e2e_super_${RUN}@zema.test`;
process.env.BOOTSTRAP_SUPERADMIN_PASSWORD = 'e2e-super-password-123';
const BASE_URL = `http://localhost:${PORT}`;

let failures = 0;
function check(cond: unknown, label: string, detail?: unknown) {
  if (cond) {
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
    let data: any = null;
    const text = await res.text();
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
    return { status: res.status, data, setCookie: res.headers.getSetCookie() };
  }
}

// A tiny valid WAV file (0.1s of silence) so the upload path receives real audio bytes.
function tinyWav(): Blob {
  const sampleRate = 8000;
  const samples = 800;
  const buf = Buffer.alloc(44 + samples * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + samples * 2, 4);
  buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(samples * 2, 40);
  return new Blob([buf], { type: 'audio/wav' });
}

async function run() {
  console.log(`🚀 [E2E] Zema test server on ${BASE_URL}\n`);
  await initDatabaseConnection();
  await ensureBootstrapSuperadmin();

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(PORT, resolve));

  try {
    const listener = new Browser();
    const listenerEmail = `teddy_${RUN}@zema.test`;
    const listenerPassword = 'listener-pass-123';

    console.log('1️⃣  Registration');
    const weak = await new Browser().req('/api/auth/register', {
      method: 'POST',
      json: { name: 'Weak', email: `weak_${RUN}@zema.test`, password: 'short' },
    });
    check(weak.status === 400, 'Short password rejected', weak.data);

    const escalate = new Browser();
    const esc = await escalate.req('/api/auth/register', {
      method: 'POST',
      json: { name: 'Mallory', email: `mallory_${RUN}@zema.test`, password: 'mallory-pass-123', role: 'superadmin' },
    });
    check(esc.status === 201 && esc.data.user?.role === 'listener', '`role` in sign-up body is ignored (became listener)', esc.data);
    const escAdmin = await escalate.req('/api/admin/metrics');
    check(escAdmin.status === 403, 'Self-declared superadmin cannot reach admin API', escAdmin.status);

    const reg = await listener.req('/api/auth/register', {
      method: 'POST',
      json: { name: 'Tewodros Kassahun', email: listenerEmail, password: listenerPassword },
    });
    check(reg.status === 201 && reg.data.user?.role === 'listener', 'Listener registered', reg.data);
    check(!('token' in reg.data) && !('refreshToken' in reg.data), 'Tokens are not exposed in the JSON body');
    check(reg.data.user && !('passwordHash' in reg.data.user), 'Password hash never sent to the client');
    check(reg.setCookie.some((c) => c.startsWith('zema_token=') && /HttpOnly/i.test(c)), 'HttpOnly access cookie set');

    const dup = await new Browser().req('/api/auth/register', {
      method: 'POST',
      json: { name: 'Dup', email: listenerEmail.toUpperCase(), password: 'another-pass-123' },
    });
    check(dup.status === 409, 'Duplicate email (case-insensitive) rejected', dup.status);

    console.log('\n2️⃣  Login');
    const noPw = await new Browser().req('/api/auth/login', { method: 'POST', json: { email: listenerEmail } });
    check(noPw.status === 400, 'Login without password rejected', noPw.status);
    const wrongPw = await new Browser().req('/api/auth/login', {
      method: 'POST',
      json: { emailOrPhone: listenerEmail, password: 'wrong-password' },
    });
    check(wrongPw.status === 401, 'Wrong password rejected', wrongPw.status);
    const unknown = await new Browser().req('/api/auth/login', {
      method: 'POST',
      json: { emailOrPhone: `nobody_${RUN}@zema.test`, password: 'whatever-123' },
    });
    check(unknown.status === 401 && unknown.data.error === wrongPw.data.error, 'Unknown account gives same error as wrong password');
    const oldBackdoor = await new Browser().req('/api/auth/login', {
      method: 'POST',
      json: { email: 'haileatzema@gmail.com' },
    });
    check(oldBackdoor.status !== 200, 'Old hard-coded superadmin email no longer logs in', oldBackdoor.status);
    const login = await new Browser().req('/api/auth/login', {
      method: 'POST',
      json: { emailOrPhone: listenerEmail.toUpperCase(), password: listenerPassword },
    });
    check(login.status === 200 && login.data.user?.email === listenerEmail, 'Correct password logs in (email case-insensitive)', login.data);

    const fakeGoogle = await new Browser().req('/api/auth/google', { method: 'POST', json: { idToken: 'forged.token.value' } });
    check(fakeGoogle.status === 401, 'Forged Google ID token rejected', fakeGoogle.status);

    console.log('\n3️⃣  Token types & refresh');
    const refreshAsAccess = await fetch(`${BASE_URL}/api/auth/me`, {
      headers: { Cookie: `zema_token=${listener.cookies.zema_refresh_token}` },
    });
    check(refreshAsAccess.status === 401, 'Refresh token cannot be used as an access token', refreshAsAccess.status);
    const accessAsRefresh = await fetch(`${BASE_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: { Cookie: `zema_refresh_token=${listener.cookies.zema_token}` },
    });
    check(accessAsRefresh.status === 401, 'Access token cannot be used as a refresh token', accessAsRefresh.status);
    const bodyRefresh = await fetch(`${BASE_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: listener.cookies.zema_refresh_token }),
    });
    check(bodyRefresh.status === 401, 'Refresh token in JSON body is not accepted (cookie only)', bodyRefresh.status);
    const refresh = await listener.req('/api/auth/refresh', { method: 'POST' });
    check(refresh.status === 200 && refresh.data.user?.id === reg.data.user.id, 'Silent refresh via cookie works', refresh.data);

    console.log('\n4️⃣  Unauthenticated access is blocked');
    const anon = new Browser();
    const anonUpload = await anon.req('/api/artist/upload-song', { method: 'POST', body: new FormData() });
    check(anonUpload.status === 401, 'Upload requires sign-in', anonUpload.status);
    const anonLyrics = await anon.req('/api/lyrics/song-1', { method: 'POST', json: { plainText: 'spam' } });
    check(anonLyrics.status === 401, 'Editing lyrics requires sign-in', anonLyrics.status);
    const anonOnboard = await anon.req('/api/onboarding/save', { method: 'POST', json: { userId: reg.data.user.id, genres: ['x'] } });
    check(anonOnboard.status === 401, "Onboarding can't modify another user's profile", anonOnboard.status);
    const anonMusic = await anon.req('/api/ai/generate-music', { method: 'POST', json: { prompt: 'x' } });
    check(anonMusic.status === 401, 'AI music generation requires sign-in', anonMusic.status);

    console.log('\n5️⃣  Pro gating (server-side)');
    const listenerMusic = await listener.req('/api/ai/generate-music', { method: 'POST', json: { prompt: 'x' } });
    check(listenerMusic.status === 403 && listenerMusic.data.code === 'PRO_REQUIRED', 'Non-Pro listener blocked from AI music', listenerMusic.data);

    console.log('\n6️⃣  Artist application & approval');
    const listenerUpload = await listener.req('/api/artist/upload-song', { method: 'POST', body: new FormData() });
    check(listenerUpload.status === 403, 'Listener cannot upload before approval', listenerUpload.status);
    const apply = await listener.req('/api/artist/apply', {
      method: 'POST',
      json: { stageName: 'Teddy Test', bio: 'E2E artist' },
    });
    check(apply.status === 201, 'Application submitted', apply.data);
    const dupApply = await listener.req('/api/artist/apply', { method: 'POST', json: { stageName: 'Again' } });
    check(dupApply.status === 409, 'Second pending application rejected', dupApply.status);

    const superadmin = new Browser();
    const superLogin = await superadmin.req('/api/auth/login', {
      method: 'POST',
      json: { emailOrPhone: process.env.BOOTSTRAP_SUPERADMIN_EMAIL, password: process.env.BOOTSTRAP_SUPERADMIN_PASSWORD },
    });
    check(superLogin.status === 200 && superLogin.data.user?.role === 'superadmin', 'Bootstrap superadmin logs in with password', superLogin.data);

    // Superadmin creates a staff admin from a normal account.
    const adminBrowser = new Browser();
    const adminEmail = `e2e_admin_${RUN}@zema.test`;
    await adminBrowser.req('/api/auth/register', { method: 'POST', json: { name: 'Staff Admin', email: adminEmail, password: 'admin-pass-1234' } });
    const listenerPromote = await listener.req('/api/admin/users/role', { method: 'PATCH', json: { email: listenerEmail, role: 'admin' } });
    check(listenerPromote.status === 403, 'Listener cannot change roles', listenerPromote.status);
    const promote = await superadmin.req('/api/admin/users/role', { method: 'PATCH', json: { email: adminEmail, role: 'admin' } });
    check(promote.status === 200 && promote.data.user?.role === 'admin', 'Superadmin promoted a staff admin', promote.data);
    const adminRefresh = await adminBrowser.req('/api/auth/refresh', { method: 'POST' });
    check(adminRefresh.data.user?.role === 'admin', 'New role takes effect on next refresh (no re-login)', adminRefresh.data);

    const approve = await adminBrowser.req(`/api/admin/artist-applications/${apply.data.application.id}`, {
      method: 'PATCH',
      json: { status: 'approved' },
    });
    check(approve.status === 200 && approve.data.newArtist?.userId === reg.data.user.id, 'Admin approved application; artist linked to user', approve.data);
    const artistRefresh = await listener.req('/api/auth/refresh', { method: 'POST' });
    check(artistRefresh.data.user?.role === 'artist', 'Applicant is now an artist after refresh', artistRefresh.data);
    const artistId = approve.data.newArtist.id;

    console.log('\n7️⃣  Upload');
    const noFile = new FormData();
    noFile.append('title', 'No audio');
    const noFileRes = await listener.req('/api/artist/upload-song', { method: 'POST', body: noFile });
    check(noFileRes.status === 400, 'Upload without an audio file rejected', noFileRes.status);

    const form = new FormData();
    form.append('audioFile', tinyWav(), 'tikur-sew.wav');
    form.append('title', 'Tikur Sew');
    form.append('amharicTitle', 'ጥቁር ሰው');
    form.append('genre', 'Ethio-Pop');
    form.append('artistId', 'artist-1'); // attempt to upload as Teddy Afro's seed profile — must be ignored
    form.append('lyricsText', 'ጥቁር ሰው የነፃነት አርማ');
    const upload = await listener.req('/api/artist/upload-song', { method: 'POST', body: form });
    check(upload.status === 201 && upload.data.song?.artistId === artistId, 'Upload credited to the signed-in artist, not the artistId in the body', upload.data);
    const songId = upload.data.song?.id;

    console.log('\n8️⃣  Moderation visibility');
    const pendingPublic = await anon.req('/api/songs?approvedOnly=false');
    check(Array.isArray(pendingPublic.data) && !pendingPublic.data.some((s: any) => s.id === songId), 'Pending song hidden from the public list');
    const pendingStaff = await adminBrowser.req('/api/songs?approvedOnly=false');
    check(pendingStaff.data.some((s: any) => s.id === songId), 'Pending song visible to staff');
    const anonStream = await anon.req(`/api/songs/${songId}/stream`);
    check(anonStream.status === 403, 'Pending song cannot be streamed publicly', anonStream.status);
    const ownerStream = await listener.req(`/api/songs/${songId}/stream`);
    check(ownerStream.status === 200, 'Artist can preview their own pending song', ownerStream.status);

    const otherArtistLyrics = await listener.req('/api/lyrics/song-1', { method: 'POST', json: { plainText: 'hijack' } });
    check(otherArtistLyrics.status === 403, "Artist cannot edit another artist's lyrics", otherArtistLyrics.status);
    const ownLyrics = await listener.req(`/api/lyrics/${songId}`, { method: 'POST', json: { plainText: 'ጥቁር ሰው' } });
    check(ownLyrics.status === 200, 'Artist can edit their own lyrics', ownLyrics.status);

    const approveSong = await adminBrowser.req(`/api/admin/songs/${songId}/approve`, { method: 'PATCH' });
    check(approveSong.status === 200, 'Admin approved the song', approveSong.status);
    const stream = await anon.req(`/api/songs/${songId}/stream?quality=192k`);
    check(stream.status === 200 && stream.data.streamUrl, 'Approved song streams publicly', stream.data);

    console.log('\n9️⃣  Play counts, onboarding, search');
    const p1 = await anon.req(`/api/songs/${songId}/play`, { method: 'POST' });
    const p2 = await anon.req(`/api/songs/${songId}/play`, { method: 'POST' });
    check(p1.data.playCount === 1 && p2.data.counted === false && p2.data.playCount === 1, 'Rapid repeat plays are not double-counted', [p1.data, p2.data]);

    const onboard = await listener.req('/api/onboarding/save', { method: 'POST', json: { language: 'om', genres: ['Tizita'], artists: [] } });
    check(onboard.status === 200 && onboard.data.user?.settings?.language === 'om', 'Onboarding saved to own account', onboard.data);

    const search = await anon.req(`/api/search?q=${encodeURIComponent('ጥቁር')}`);
    check(search.status === 200 && search.data.songs.some((s: any) => s.id === songId), 'Amharic search finds the song', search.data.totalMatches);
    const leaked = JSON.stringify(search.data).includes('passwordHash') || JSON.stringify(search.data).includes('@zema.test');
    check(!leaked, 'Search results leak no emails or password hashes');

    console.log('\n🔟 Logout');
    await listener.req('/api/auth/logout', { method: 'POST' });
    const afterLogout = await listener.req('/api/auth/me');
    check(afterLogout.status === 401, 'Session cleared after logout', afterLogout.status);

    console.log(failures === 0 ? '\n🎉 [SUCCESS] All E2E checks passed.\n' : `\n❌ [FAILED] ${failures} check(s) failed.\n`);
    if (failures) process.exitCode = 1;
  } catch (error) {
    console.error('\n❌ [E2E TEST CRASH]:', (error as Error).stack || (error as Error).message);
    process.exitCode = 1;
  } finally {
    server.close();
    setTimeout(() => process.exit(process.exitCode ?? 0), 100);
  }
}

run();
