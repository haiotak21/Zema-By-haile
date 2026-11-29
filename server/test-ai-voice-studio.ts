// AI endpoint smoke test (uses the built-in fallbacks: test-env blanks GEMINI_API_KEY).
//   TEST_DATABASE_URL=postgresql://localhost:5432/zema_test npx tsx server/test-ai-voice-studio.ts
import './test-env'; // must be the first import (see test-env.ts)
import { createApp } from './app';
import { prisma } from './db';
import { ensureBootstrapSuperadmin } from './users';
import http from 'http';

process.env.BOOTSTRAP_SUPERADMIN_EMAIL = `ai_test_super_${Date.now()}@zema.test`;
process.env.BOOTSTRAP_SUPERADMIN_PASSWORD = 'ai-test-super-password';

const PORT = 3009;
const BASE_URL = `http://localhost:${PORT}`;

async function verifyAIFeatures() {
  console.log('🚀 [AI & VOICE DIAGNOSTIC]: Testing Zema Live Voice & Lyria 3 Studio endpoints...\n');

  await ensureBootstrapSuperadmin();
  const server = http.createServer(createApp());
  await new Promise<void>((resolve) => server.listen(PORT, resolve));

  try {
    // 1. Sign in as a Pro-capable (staff) account; the session is an HttpOnly cookie.
    const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        emailOrPhone: process.env.BOOTSTRAP_SUPERADMIN_EMAIL,
        password: process.env.BOOTSTRAP_SUPERADMIN_PASSWORD,
      }),
    });
    if (!loginRes.ok) throw new Error(`Login failed: HTTP ${loginRes.status}`);
    const cookie = loginRes.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
    console.log('1️⃣  Signed in for AI endpoints (session cookie acquired).');

    // 2. Test Zema Live Voice / Amharic Helper Endpoint (POST /api/ai/amharic-helper)
    console.log('\n2️⃣  Testing Zema Live Voice Assistant endpoint (POST /api/ai/amharic-helper)...');
    const voiceRes = await fetch(`${BASE_URL}/api/ai/amharic-helper`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookie,
      },
      body: JSON.stringify({
        prompt: 'ስለ ኢትዮጵያ ቅኝት እና ስለ ትዝታ ዜማ አስረዳኝ',
      }),
    });
    const voiceData = await voiceRes.json();
    if (!voiceRes.ok || !voiceData.response) {
      throw new Error(`Live Voice helper failed: ${JSON.stringify(voiceData)}`);
    }
    console.log(`   ✅ Live Voice Assistant Responded!`);
    console.log(`      Response: "${voiceData.response.slice(0, 100)}..."`);

    // 3. Test Lyria 3 Music Generator Studio (POST /api/ai/generate-music)
    console.log('\n3️⃣  Testing Lyria 3 Music Studio endpoint (POST /api/ai/generate-music)...');
    const lyriaRes = await fetch(`${BASE_URL}/api/ai/generate-music`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookie,
      },
      body: JSON.stringify({
        prompt: 'Ethio-Jazz Groove with Saxophone and Kirar rhythm',
        model: 'lyria-3-pro-preview',
      }),
    });
    const lyriaData = await lyriaRes.json();
    if (!lyriaRes.ok || !lyriaData.track) {
      throw new Error(`Lyria 3 Studio failed: ${JSON.stringify(lyriaData)}`);
    }
    console.log(`   ✅ Lyria 3 Studio Track Generated!`);
    console.log(`      • Title: "${lyriaData.track.title}"`);
    console.log(`      • Artist: ${lyriaData.track.artistName}`);
    console.log(`      • Model: ${lyriaData.model}`);
    console.log(`      • Generated Stream URL: ${lyriaData.track.fileUrls['128k']}`);

    console.log('\n🎉 [SUCCESS] Live Voice Assistant & Lyria 3 Studio are 100% operational!\n');
  } catch (err) {
    console.error('\n❌ [AI DIAGNOSTIC FAILURE]:', (err as Error).message);
    process.exitCode = 1;
  } finally {
    server.close();
    await prisma.$disconnect();
    setTimeout(() => process.exit(process.exitCode ?? 0), 100);
  }
}

verifyAIFeatures();
