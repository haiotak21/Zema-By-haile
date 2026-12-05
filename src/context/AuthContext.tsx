import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { User, UserRole, Language } from '../types';
// Google sign-in (Firebase) is about 100 KB: it loads when a sign-in form opens, not with every page.
let firebaseModule: Promise<typeof import('../lib/firebase')> | null = null;
export const preloadGoogleSignIn = () => (firebaseModule ??= import('../lib/firebase'));

// Session model: the server sets HttpOnly cookies (zema_token 15m, zema_refresh_token 7d).
// The browser never sees or stores tokens; `fetch` sends the cookies automatically (same origin).
// The cached `zema_user` in localStorage is only for instant UI on reload and offline mode —
// it grants nothing, because every protected request is checked on the server.

interface AuthContextType {
  user: User | null;
  role: UserRole;
  setRole: (role: UserRole) => void;
  /** Whether the signed-in account may switch to this view (server role rank). */
  canPreviewRole: (role: UserRole) => boolean;
  /** `code` = second step for staff who turned on two-step login (error code TWO_STEP_REQUIRED). */
  login: (emailOrPhone: string, password: string, code?: string) => Promise<User>;
  loginWithGoogle: (code?: string) => Promise<User>;
  register: (name: string, email: string, phone: string, password: string) => Promise<User>;
  registerArtist: (artistData: {
    fullName: string;
    stageName: string;
    email: string;
    password: string;
    avatarUrl?: string;
    bio?: string;
    genres?: string[];
    socials?: { instagram?: string; tiktok?: string; facebook?: string };
    portfolioLink?: string;
    /** Passport, ID card or official artist document (PDF/JPG/PNG/WebP, max 8 MB). Required. */
    idDocument: File;
  }) => Promise<void>;
  continueAsGuest: () => void;
  /** Replace the signed-in user with a fresh copy from the server (e.g. after a payment). */
  setSessionUser: (user: User) => void;
  logout: () => void;
  completeOnboarding: (language: Language, genres: string[], artists: string[]) => Promise<void>;
  updateSettings: (settings: Partial<User['settings']>) => void;
  isFirebaseConnected: boolean;
  sessionExpiredNotice: string | null;
  handleSessionExpired: () => void;
  clearSessionExpiredNotice: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Higher rank can preview the UI of lower ranks (e.g. an admin viewing the listener app).
const ROLE_RANK: Record<UserRole, number> = { guest: 0, listener: 1, pro: 1, artist: 2, admin: 3, superadmin: 4 };

async function postJson(url: string, body?: unknown): Promise<any> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let data: any = {};
  try {
    data = await res.json();
  } catch {
    // non-JSON response
  }
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`) as Error & { status?: number; code?: string };
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

const makeGuestUser = (): User => ({
  id: `guest-${Date.now()}`,
  name: 'Guest Listener',
  email: '',
  role: 'guest',
  settings: { dataSaver: true, preferredQuality: '64k', language: 'en', autoPlayNext: true },
  onboardingCompleted: true,
  savedGenres: [],
  savedArtists: [],
  createdAt: new Date().toISOString(),
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    // Tokens used to be kept in localStorage; remove any left over from older versions.
    localStorage.removeItem('zema_token');
    localStorage.removeItem('zema_refresh_token');
    const cached = localStorage.getItem('zema_user');
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch {
        // fallback
      }
    }
    return null;
  });

  // The role the server granted. `user.role` may be lower while previewing another view.
  const serverRoleRef = useRef<UserRole>(user?.role ?? 'guest');

  const [isFirebaseConnected, setIsFirebaseConnected] = useState<boolean>(false);
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState<string | null>(null);

  // Bumped whenever a fresh user arrives from a specific action (login, email confirmation, payment…).
  // A background refresh that started earlier must not overwrite that newer data.
  const userEpochRef = useRef(0);

  const applyServerUser = useCallback((serverUser: User) => {
    userEpochRef.current += 1;
    serverRoleRef.current = serverUser.role;
    setUser(serverUser);
    localStorage.setItem('zema_user', JSON.stringify(serverUser));
  }, []);

  const handleSessionExpired = useCallback(() => {
    serverRoleRef.current = 'guest';
    setUser(null);
    localStorage.removeItem('zema_user');
    setSessionExpiredNotice('Your session has expired. Please sign in to continue.');
  }, []);

  const clearSessionExpiredNotice = () => {
    setSessionExpiredNotice(null);
  };

  const role: UserRole = user ? user.role : 'guest';
  const hasServerSession = Boolean(user && user.role !== 'guest');

  // Refresh the session now (on load, so a reload after 15+ minutes works and the role is synced
  // with the server) and then every 14 minutes, before the 15-minute access cookie expires.
  useEffect(() => {
    if (!hasServerSession) return;

    let cancelled = false;
    const refresh = async () => {
      const epoch = userEpochRef.current;
      try {
        const data = await postJson('/api/auth/refresh');
        if (!cancelled && data.user && epoch === userEpochRef.current) {
          // Keep a lower "preview" role if the user picked one and is still allowed it.
          setUser((prev) => {
            const keepPreview =
              prev && ROLE_RANK[prev.role] < ROLE_RANK[data.user.role as UserRole] ? prev.role : data.user.role;
            const next = { ...data.user, role: keepPreview };
            localStorage.setItem('zema_user', JSON.stringify(next));
            return next;
          });
          serverRoleRef.current = data.user.role;
        }
      } catch (err: any) {
        // 401 = session really ended. Anything else (offline, server restarting) keeps the cached
        // user so offline listening keeps working; the next refresh will try again.
        if (!cancelled && err?.status === 401) handleSessionExpired();
      }
    };

    refresh();
    const interval = setInterval(refresh, 14 * 60 * 1000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [hasServerSession, handleSessionExpired]);

  useEffect(() => {
    if (user) {
      localStorage.setItem('zema_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('zema_user');
    }
  }, [user]);

  const canPreviewRole = (r: UserRole) => Boolean(user) && ROLE_RANK[r] <= ROLE_RANK[serverRoleRef.current];

  /** Switch the UI view. You can only preview roles at or below what the server granted you. */
  const setRole = (newRole: UserRole) => {
    if (!user) return;
    if (!canPreviewRole(newRole)) {
      console.warn(`Cannot switch to "${newRole}" view: your account role is "${serverRoleRef.current}".`);
      return;
    }
    setUser({ ...user, role: newRole });
  };

  // Kept between "choose your Google account" and "enter the code", so the Google window doesn't open twice.
  const googleTokenRef = useRef<string | null>(null);
  const loginWithGoogle = async (code?: string): Promise<User> => {
    const idToken = (code && googleTokenRef.current) || (await (await (await preloadGoogleSignIn()).signInWithGoogle()).getIdToken());
    googleTokenRef.current = idToken;
    const data = await postJson('/api/auth/google', { idToken, code });
    googleTokenRef.current = null;
    setIsFirebaseConnected(true);
    setSessionExpiredNotice(null);
    applyServerUser(data.user);
    return data.user;
  };

  const login = async (emailOrPhone: string, password: string, code?: string): Promise<User> => {
    const data = await postJson('/api/auth/login', { emailOrPhone: emailOrPhone.trim(), password, code });
    setSessionExpiredNotice(null);
    applyServerUser(data.user);
    return data.user;
  };

  const register = async (name: string, email: string, phone: string, password: string): Promise<User> => {
    const data = await postJson('/api/auth/register', { name, email, phone, password });
    setSessionExpiredNotice(null);
    applyServerUser(data.user);
    return data.user;
  };

  /**
   * Artist sign-up = a normal listener account + an artist application.
   * The account becomes an artist only after an admin approves the application.
   */
  const registerArtist: AuthContextType['registerArtist'] = async (artistData) => {
    if (!hasServerSession) {
      await register(artistData.fullName, artistData.email, '', artistData.password);
    }
    // Multipart, because the application carries the ID document.
    const form = new FormData();
    form.append('stageName', artistData.stageName);
    form.append('bio', artistData.bio || '');
    form.append('genres', JSON.stringify(artistData.genres || []));
    form.append('socials', JSON.stringify(artistData.socials || {}));
    form.append('portfolioLink', artistData.portfolioLink || '');
    form.append('idDocument', artistData.idDocument, artistData.idDocument.name);
    const res = await fetch('/api/artist/apply', { method: 'POST', body: form });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || `Could not submit your application (${res.status})`);
    }
  };

  const continueAsGuest = () => {
    serverRoleRef.current = 'guest';
    setUser(makeGuestUser());
  };

  const completeOnboarding = async (language: Language, genres: string[], artists: string[]) => {
    if (!user) return;
    const updated = {
      ...user,
      settings: { ...user.settings, language },
      savedGenres: genres,
      savedArtists: artists,
      onboardingCompleted: true,
    };
    setUser(updated);

    if (user.role === 'guest') return; // guests have no server account
    try {
      await postJson('/api/onboarding/save', { language, genres, artists });
    } catch (e) {
      console.warn('Could not save onboarding preferences to the server:', e);
    }
  };

  const updateSettings = (newSettings: Partial<User['settings']>) => {
    if (!user) return;
    // Functional update: two settings changed in a row must both be kept.
    setUser((prev) => (prev ? { ...prev, settings: { ...prev.settings, ...newSettings } } : prev));
    // Persist for signed-in users so settings follow them to other devices.
    if (user.role !== 'guest') {
      fetch('/api/user/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSettings),
      }).catch(() => {
        // offline: kept locally
      });
    }
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // offline — cookies expire on their own
    }
    try {
      if (firebaseModule) await (await firebaseModule).logoutFirebase();
    } catch {
      // not signed in with Google
    }
    serverRoleRef.current = 'guest';
    localStorage.removeItem('zema_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        setRole,
        canPreviewRole,
        login,
        loginWithGoogle,
        register,
        registerArtist,
        continueAsGuest,
        setSessionUser: applyServerUser,
        logout,
        completeOnboarding,
        updateSettings,
        isFirebaseConnected,
        sessionExpiredNotice,
        handleSessionExpired,
        clearSessionExpiredNotice,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
