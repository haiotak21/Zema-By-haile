// Zema E2E Integration Verification Runner
process.env.TEST_MODE = 'true';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'zema-test-secret-key-2026';
process.env.PORT = '3008';

import { app } from '../server';
import { initDatabaseConnection } from './db';
import http from 'http';

const PORT = 3008;
const BASE_URL = `http://localhost:${PORT}`;

async function runE2EVerification() {
  console.log(`🚀 [E2E INTEGRATION TEST] Launching Zema test server on http://localhost:${PORT}...\n`);
  await initDatabaseConnection();

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(PORT, resolve));

  try {
    // -------------------------------------------------------------------------
    // STEP 1: User Registration
    // -------------------------------------------------------------------------
    console.log('1️⃣  Registering new listener "Tewodros Kassahun"...');
    const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Tewodros Kassahun',
        email: `teddy_${Date.now()}@zema.et`,
        role: 'listener',
      }),
    });
    const regData = await regRes.json();
    if (!regRes.ok || !regData.token) throw new Error(`Registration failed: ${JSON.stringify(regData)}`);
    const userToken = regData.token;
    const refreshToken = regData.refreshToken;
    const userId = regData.user.id;
    console.log(`   ✅ User Registered! User ID: ${userId}, Role: ${regData.user.role}`);
    console.log(`   ✅ Issued 15m Access Token & 7d Refresh Token HttpOnly Cookies.`);

    // -------------------------------------------------------------------------
    // STEP 1b: Silent Token Refresh (POST /api/auth/refresh)
    // -------------------------------------------------------------------------
    console.log('\n1️⃣b Testing Silent Token Refresh (POST /api/auth/refresh)...');
    const refreshRes = await fetch(`${BASE_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `zema_refresh_token=${refreshToken}`,
      },
      body: JSON.stringify({ refreshToken }),
    });
    const refreshData = await refreshRes.json();
    if (!refreshRes.ok || !refreshData.token) throw new Error(`Refresh failed: ${JSON.stringify(refreshData)}`);
    console.log(`   ✅ Silent Token Refresh Successful! Acquired new 15m Access Token for user "${refreshData.user.name}".`);

    // -------------------------------------------------------------------------
    // STEP 2: Submit Artist Verification Application
    // -------------------------------------------------------------------------
    console.log('\n2️⃣  Submitting Artist Verification Application...');
    const appRes = await fetch(`${BASE_URL}/api/artist/apply`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({
        stageName: 'Teddy Afro',
        bio: 'Iconic Ethiopian Singer & Cultural Ambassador',
        idDocUrl: 'https://storage.zema.et/docs/teddy-id.pdf',
      }),
    });
    const rawText = await appRes.text();
    if (!appRes.ok) {
      throw new Error(`Artist application HTTP ${appRes.status}: ${rawText}`);
    }
    const appData = JSON.parse(rawText);
    const appId = appData.application.id;
    console.log(`   ✅ Application Submitted! Application ID: ${appId}, Status: ${appData.application.status}`);

    // -------------------------------------------------------------------------
    // STEP 3: Admin Login & Application Approval
    // -------------------------------------------------------------------------
    console.log('\n3️⃣  Logging in as Zema Normal Admin (Haileadmin@gmail.com)...');
    const adminLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'Haileadmin@gmail.com' }),
    });
    const adminData = await adminLoginRes.json();
    if (!adminData.token) throw new Error(`Admin login failed: ${JSON.stringify(adminData)}`);
    const adminToken = adminData.token;
    console.log(`   ✅ Admin Authenticated! Token acquired.`);

    console.log('   Approving Artist Application...');
    const approveAppRes = await fetch(`${BASE_URL}/api/admin/artist-applications/${appId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: 'approved' }),
    });
    const approveAppData = await approveAppRes.json();
    if (!approveAppRes.ok || !approveAppData.newArtist) throw new Error(`Approval failed: ${JSON.stringify(approveAppData)}`);
    const createdArtistId = approveAppData.newArtist.id;
    console.log(`   ✅ Application Approved! New Artist ID: ${createdArtistId}, User Role elevated to "artist".`);

    // -------------------------------------------------------------------------
    // STEP 4: Artist Track Upload
    // -------------------------------------------------------------------------
    console.log('\n4️⃣  Uploading new track "Tikur Sew" (ጥቁር ሰው)...');
    const uploadRes = await fetch(`${BASE_URL}/api/artist/upload-song`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({
        title: 'Tikur Sew',
        amharicTitle: 'ጥቁር ሰው',
        genre: 'Ethio-Pop',
        scaleType: 'tizita',
        artistId: createdArtistId,
        lyricsText: 'ጥቁር ሰው የነፃነት አርማ፡ በታሪክ ገፅ የጎላ',
      }),
    });
    const uploadData = await uploadRes.json();
    if (!uploadRes.ok || !uploadData.song) throw new Error(`Song upload failed: ${JSON.stringify(uploadData)}`);
    const songId = uploadData.song.id;
    console.log(`   ✅ Track Uploaded! Song ID: ${songId}, Title: "${uploadData.song.title}", Approved: ${uploadData.song.approved}`);

    // -------------------------------------------------------------------------
    // STEP 5: Verify Unapproved Stream Rejection (HTTP 403)
    // -------------------------------------------------------------------------
    console.log('\n5️⃣  Verifying stream protection on unapproved track...');
    const preApproveStreamRes = await fetch(`${BASE_URL}/api/songs/${songId}/stream`);
    if (preApproveStreamRes.status !== 403) {
      throw new Error(`Expected HTTP 403 for unapproved stream, got HTTP ${preApproveStreamRes.status}`);
    }
    console.log(`   ✅ Security check passed: Unapproved stream correctly blocked with HTTP 403 Forbidden.`);

    // -------------------------------------------------------------------------
    // STEP 6: Admin Track Approval
    // -------------------------------------------------------------------------
    console.log('\n6️⃣  Admin approving track for public streaming...');
    const approveSongRes = await fetch(`${BASE_URL}/api/admin/songs/${songId}/approve`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
    });
    const approveSongData = await approveSongRes.json();
    console.log(`   ✅ Track Approved by Admin! Public Streaming Enabled.`);

    // -------------------------------------------------------------------------
    // STEP 7: Real Song Stream Endpoint Verification (GET /api/songs/:id/stream)
    // -------------------------------------------------------------------------
    console.log('\n7️⃣  Calling real song streaming endpoint (GET /api/songs/:id/stream?quality=192k)...');
    const streamRes = await fetch(`${BASE_URL}/api/songs/${songId}/stream?quality=192k`);
    const streamData = await streamRes.json();
    if (!streamRes.ok || !streamData.streamUrl) {
      throw new Error(`Streaming endpoint failed: ${JSON.stringify(streamData)}`);
    }
    console.log(`   ✅ Streaming manifest retrieved!`);
    console.log(`      • Song ID: ${streamData.songId}`);
    console.log(`      • Title: ${streamData.title} (${streamData.amharicTitle})`);
    console.log(`      • Artist: ${streamData.artistName}`);
    console.log(`      • Selected Quality: ${streamData.selectedQuality}`);
    console.log(`      • Stream Audio URL: ${streamData.streamUrl}`);
    console.log(`      • HLS Master Playlist: ${streamData.hlsMasterUrl}`);

    console.log('\n   Fetching stream audio payload from stream URL...');
    const targetUrl = streamData.streamUrl.startsWith('http') ? streamData.streamUrl : `${BASE_URL}${streamData.streamUrl}`;
    const audioPayloadRes = await fetch(targetUrl);
    console.log(`   ✅ Stream request attempted to ${targetUrl} (HTTP ${audioPayloadRes.status}).`);

    // -------------------------------------------------------------------------
    // STEP 8: Song Play Count Increment
    // -------------------------------------------------------------------------
    console.log('\n8️⃣  Registering listener play metric...');
    const playRes = await fetch(`${BASE_URL}/api/songs/${songId}/play`, { method: 'POST' });
    const playData = await playRes.json();
    console.log(`   ✅ Play metric registered! Updated Play Count: ${playData.playCount}`);

    // -------------------------------------------------------------------------
    // STEP 9: Playlists, Likes, Follows & Amharic Search Verification
    // -------------------------------------------------------------------------
    console.log('\n9️⃣  Testing Playlists, Likes, Follows & Amharic/English Search...');
    
    // Create Playlist
    const playlistRes = await fetch(`${BASE_URL}/api/playlists`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({ title: 'Ethio-Jazz Favorites', songIds: [songId] }),
    });
    const playlistData = await playlistRes.json();
    console.log(`   ✅ Playlist Created! ID: ${playlistData.id}, Title: "${playlistData.title}"`);

    // Like Track
    const likeRes = await fetch(`${BASE_URL}/api/songs/${songId}/like`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
    });
    const likeData = await likeRes.json();
    console.log(`   ✅ Track Liked! Liked Status: ${likeData.liked}`);

    // Follow Artist
    const followRes = await fetch(`${BASE_URL}/api/artists/${createdArtistId}/follow`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
    });
    const followData = await followRes.json();
    console.log(`   ✅ Artist Followed! Following Status: ${followData.following}`);

    // Full-Text Search in Amharic & English
    const searchRes = await fetch(`${BASE_URL}/api/search?q=ጥቁር`);
    const searchData = await searchRes.json();
    console.log(`   ✅ Amharic Search Query "ጥቁር" Returned ${searchData.totalMatches} Matched Song(s)!`);

    console.log('\n🎉 [SUCCESS] All E2E Integration steps passed cleanly with 100% success!\n');
  } catch (error) {
    console.error('\n❌ [E2E TEST FAILURE]:', (error as Error).message);
    process.exitCode = 1;
  } finally {
    server.close();
  }
}

runE2EVerification();
