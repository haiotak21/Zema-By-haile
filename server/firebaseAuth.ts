// Verifies Firebase ID tokens (from Google sign-in on the client) on the server.
// verifyIdToken only needs the project ID — no service-account key is required.
import { initializeApp, getApps, type App } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import firebaseConfig from '../firebase-applet-config.json';

let adminApp: App | null = null;

function getAdminApp(): App {
  if (adminApp) return adminApp;
  const projectId = process.env.FIREBASE_PROJECT_ID || firebaseConfig.projectId;
  adminApp = getApps()[0] || initializeApp({ projectId });
  return adminApp;
}

/** Returns the decoded token, or null if it is invalid, expired, or for another project. */
export async function verifyFirebaseIdToken(idToken: string): Promise<DecodedIdToken | null> {
  if (!idToken || typeof idToken !== 'string') return null;
  try {
    return await getAuth(getAdminApp()).verifyIdToken(idToken);
  } catch (err) {
    console.warn('⚠️ [AUTH]: Firebase ID token rejected:', (err as Error).message);
    return null;
  }
}
