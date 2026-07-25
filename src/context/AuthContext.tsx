import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole, Language } from '../types';
import {
  auth,
  signInWithGoogle,
  logoutFirebase,
  onAuthStateChanged,
  db,
  doc,
  getDoc,
  setDoc,
} from '../lib/firebase';

interface AuthContextType {
  user: User | null;
  role: UserRole;
  setRole: (role: UserRole) => void;
  login: (emailOrPhone: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  register: (name: string, email: string, phone: string, role?: UserRole) => Promise<void>;
  registerArtist: (artistData: {
    fullName: string;
    stageName: string;
    email: string;
    avatarUrl?: string;
    bio?: string;
    genres?: string[];
    socials?: { instagram?: string; tiktok?: string; facebook?: string };
    portfolioLink?: string;
  }) => Promise<void>;
  logout: () => void;
  completeOnboarding: (language: Language, genres: string[], artists: string[]) => Promise<void>;
  updateSettings: (settings: Partial<User['settings']>) => void;
  isFirebaseConnected: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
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

  const [isFirebaseConnected, setIsFirebaseConnected] = useState<boolean>(false);

  const role: UserRole = user ? user.role : 'guest';

  useEffect(() => {
    // Listen to Firebase Auth state
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        setIsFirebaseConnected(true);
        try {
          const userDocRef = doc(db, 'users', fbUser.uid);
          const userSnap = await getDoc(userDocRef);
          
          let savedGenres = ['Ethio-Pop', 'Ethio-Jazz'];
          let savedArtists: string[] = [];
          
          if (userSnap.exists()) {
            const data = userSnap.data();
            savedGenres = data.savedGenres || savedGenres;
            savedArtists = data.savedArtists || savedArtists;
          } else {
            await setDoc(userDocRef, {
              uid: fbUser.uid,
              displayName: fbUser.displayName || 'Zema Listener',
              email: fbUser.email || '',
              photoURL: fbUser.photoURL || '',
              savedGenres,
              savedArtists,
              createdAt: new Date().toISOString(),
            });
          }

          const appUser: User = {
            id: fbUser.uid,
            name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Zema User',
            email: fbUser.email || '',
            role: 'listener',
            avatarUrl: fbUser.photoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
            settings: user?.settings || {
              dataSaver: true,
              preferredQuality: '64k',
              language: 'am',
              autoPlayNext: true,
            },
            onboardingCompleted: true,
            savedGenres,
            savedArtists,
            createdAt: new Date().toISOString(),
          };

          setUser(appUser);
        } catch (err) {
          console.error('Error fetching user profile from Firestore:', err);
        }
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (user) {
      localStorage.setItem('zema_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('zema_user');
    }
  }, [user]);

  const setRole = (newRole: UserRole) => {
    if (!user) {
      setUser({
        id: `guest-${Date.now()}`,
        name: newRole === 'artist' ? 'Teddy Afro (Test)' : newRole === 'admin' ? 'System Admin' : 'Guest Listener',
        email: 'test@zema.et',
        role: newRole,
        settings: { dataSaver: true, preferredQuality: '64k', language: 'am', autoPlayNext: true },
        onboardingCompleted: true,
        savedGenres: [],
        savedArtists: [],
        createdAt: new Date().toISOString(),
      });
    } else {
      setUser({ ...user, role: newRole });
    }
  };

  const loginWithGoogle = async () => {
    try {
      await signInWithGoogle();
    } catch (err) {
      console.error('Google login failed:', err);
      throw err;
    }
  };

  const login = async (emailOrPhone: string) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emailOrPhone }),
      });
      const data = await res.json();
      if (data.user) setUser(data.user);
    } catch {
      setUser({
        id: 'user-demo',
        name: 'Abebe Bikila',
        email: emailOrPhone,
        role: 'listener',
        settings: { dataSaver: true, preferredQuality: '64k', language: 'am', autoPlayNext: true },
        onboardingCompleted: true,
        savedGenres: ['Ethio-Pop'],
        savedArtists: ['artist-1'],
        createdAt: new Date().toISOString(),
      });
    }
  };

  const register = async (name: string, email: string, phone: string, newRole: UserRole = 'listener') => {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, role: newRole }),
      });
      const data = await res.json();
      if (data.user) setUser(data.user);
    } catch {
      setUser({
        id: `user-${Date.now()}`,
        name,
        email,
        phone,
        role: newRole,
        settings: { dataSaver: true, preferredQuality: '64k', language: 'am', autoPlayNext: true },
        onboardingCompleted: false,
        savedGenres: [],
        savedArtists: [],
        createdAt: new Date().toISOString(),
      });
    }
  };

  const registerArtist = async (artistData: {
    fullName: string;
    stageName: string;
    email: string;
    avatarUrl?: string;
    bio?: string;
    genres?: string[];
    socials?: { instagram?: string; tiktok?: string; facebook?: string };
    portfolioLink?: string;
  }) => {
    const artistUser: User = {
      id: `artist-${Date.now()}`,
      name: artistData.stageName || artistData.fullName,
      email: artistData.email,
      role: 'artist',
      avatarUrl: artistData.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      settings: { dataSaver: true, preferredQuality: '64k', language: 'am', autoPlayNext: true },
      onboardingCompleted: true,
      savedGenres: artistData.genres || ['Ethio-Jazz', 'Tizita'],
      savedArtists: [],
      createdAt: new Date().toISOString(),
    };
    setUser(artistUser);
    localStorage.setItem('zema_user', JSON.stringify(artistUser));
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

    if (auth.currentUser) {
      try {
        const userRef = doc(db, 'users', auth.currentUser.uid);
        await setDoc(
          userRef,
          {
            savedGenres: genres,
            savedArtists: artists,
            language,
          },
          { merge: true }
        );
      } catch (e) {
        console.error('Firestore onboarding update error:', e);
      }
    }

    try {
      await fetch('/api/onboarding/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, language, genres, artists }),
      });
    } catch {
      // ignore
    }
  };

  const updateSettings = (newSettings: Partial<User['settings']>) => {
    if (!user) return;
    setUser({
      ...user,
      settings: { ...user.settings, ...newSettings },
    });
  };

  const logout = async () => {
    try {
      await logoutFirebase();
    } catch {
      // fallback
    }
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        setRole,
        login,
        loginWithGoogle,
        register,
        registerArtist,
        logout,
        completeOnboarding,
        updateSettings,
        isFirebaseConnected,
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
