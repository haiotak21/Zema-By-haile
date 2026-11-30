// Verifies Firebase ID tokens (from Google sign-in on the client) on the server, following Firebase's
// documented rules: RS256 signature by Google's securetoken keys, aud = project id,
// iss = https://securetoken.google.com/<project id>, non-empty sub, issued and auth_time in the past.
// Uses `jose` instead of firebase-admin (which pulled in Firestore/Storage SDKs we don't need).
import { createRemoteJWKSet, jwtVerify, type JWTPayload } from 'jose';
import firebaseConfig from '../firebase-applet-config.json';

const JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'),
  { cacheMaxAge: 6 * 3600_000, cooldownDuration: 30_000, timeoutDuration: 5_000 }
);

export interface FirebaseIdToken extends JWTPayload {
  sub: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
  auth_time?: number;
}

const projectId = () => process.env.FIREBASE_PROJECT_ID || firebaseConfig.projectId;

/** Returns the decoded token, or null if it is invalid, expired, or for another project. */
export async function verifyFirebaseIdToken(idToken: string): Promise<FirebaseIdToken | null> {
  if (!idToken || typeof idToken !== 'string' || idToken.length > 4096) return null;
  try {
    const pid = projectId();
    const { payload } = await jwtVerify(idToken, JWKS, {
      algorithms: ['RS256'],
      audience: pid,
      issuer: `https://securetoken.google.com/${pid}`,
      clockTolerance: 60,
    });
    const now = Math.floor(Date.now() / 1000);
    if (typeof payload.sub !== 'string' || !payload.sub || payload.sub.length > 128) return null;
    if (typeof payload.auth_time === 'number' && payload.auth_time > now + 60) return null;
    return payload as FirebaseIdToken;
  } catch (err) {
    console.warn('⚠️ [AUTH]: Firebase ID token rejected:', (err as Error).message);
    return null;
  }
}
