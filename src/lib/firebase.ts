import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  addDoc,
  deleteDoc,
  onSnapshot,
  orderBy,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const db = getFirestore(
  app,
  firebaseConfig.firestoreDatabaseId || '(default)'
);

/** Turns Firebase's error codes into messages people can act on. */
function googleErrorMessage(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google sign-in was cancelled.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in window. Allow pop-ups for this site and try again.';
    case 'auth/unauthorized-domain':
      return `Google sign-in isn't enabled for ${window.location.hostname} yet. (Admin: add it in Firebase → Authentication → Settings → Authorized domains.)`;
    case 'auth/operation-not-allowed':
      return "Google sign-in isn't switched on yet. (Admin: enable Google in Firebase → Authentication → Sign-in method.)";
    case 'auth/network-request-failed':
      return 'Network problem — check your connection and try again.';
    default:
      return 'Google sign-in failed. Please try again or use email.';
  }
}

/** Google sign-in only; the Zema server creates or finds the account from the verified ID token. */
export const signInWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    console.error('Error signing in with Google:', error);
    throw new Error(googleErrorMessage(error));
  }
};

export const logoutFirebase = async () => {
  await signOut(auth);
};

export {
  doc,
  setDoc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  addDoc,
  deleteDoc,
  onSnapshot,
  orderBy,
  onAuthStateChanged,
  type FirebaseUser,
};
