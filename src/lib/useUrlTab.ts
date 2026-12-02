// Keeps the app's current screen in the URL (/home, /library, /admin …) using the History API,
// so refresh, the back/forward buttons and shared links work. The server serves index.html for
// every non-API path, so deep links load directly.
import { useCallback, useEffect, useState } from 'react';

const TAB_TO_PATH: Record<string, string> = {
  landing: '/',
  home: '/home',
  search: '/search',
  library: '/library',
  playlists: '/playlists',
  offline: '/offline',
  settings: '/settings',
  support: '/support',
  'artist-studio': '/studio',
  'artist-onboarding': '/become-an-artist',
  'admin-panel': '/admin',
  'verify-email': '/verify-email',
  'forgot-password': '/forgot-password',
  'reset-password': '/reset-password',
  terms: '/terms',
  privacy: '/privacy',
  copyright: '/copyright',
};
const PATH_TO_TAB: Record<string, string> = Object.fromEntries(Object.entries(TAB_TO_PATH).map(([t, p]) => [p, t]));

// Pages with an id in the path: /song/<id>, /artist/<id>, /album/<song id>, /playlist/<id>, /collection/<slug>.
const DYNAMIC = /^\/(song|artist|album|playlist|collection)\/([A-Za-z0-9_-]{1,64})$/;

function tabFromLocation(): string {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const dyn = DYNAMIC.exec(path);
  if (dyn) return dyn[1]; // 'song' | 'artist'; the id is read with routeParam()
  return PATH_TO_TAB[path] ?? 'landing';
}

/** The id in /song/<id> or /artist/<id>, if the current page is one of those. */
export function routeParam(): string | null {
  return DYNAMIC.exec(window.location.pathname.replace(/\/+$/, ''))?.[2] ?? null;
}

/** Path for a song or artist page — what people share. */
export const songPath = (id: string) => `/song/${encodeURIComponent(id)}`;
export const artistPath = (id: string) => `/artist/${encodeURIComponent(id)}`;
/** An album is identified by any of its songs. */
export const albumPath = (songId: string) => `/album/${encodeURIComponent(songId)}`;
export const playlistPath = (id: string) => `/playlist/${encodeURIComponent(id)}`;
export const collectionPath = (slug: string) => `/collection/${encodeURIComponent(slug)}`;
export const isAlbum = (title?: string) => Boolean(title?.trim()) && !/^singles?$/i.test(title!.trim());
/** Go to a path from anywhere (the app listens for popstate). */
export const goTo = (path: string) => {
  window.history.pushState(null, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo(0, 0);
};

export function useUrlTab(): [string, (tab: string) => void] {
  const [tab, setTab] = useState<string>(tabFromLocation);
  const [, setPath] = useState(window.location.pathname);

  useEffect(() => {
    // The path too: going from one album to another keeps the same tab name but must re-render.
    const onPop = () => {
      setTab(tabFromLocation());
      setPath(window.location.pathname);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Accepts a tab name ('home', 'library', …) or a path ('/song/abc').
  const navigate = useCallback((next: string) => {
    const path = next.startsWith('/') ? next : TAB_TO_PATH[next] ?? '/';
    if (window.location.pathname !== path) window.history.pushState(null, '', path);
    setTab(next.startsWith('/') ? tabFromLocation() : next);
    setPath(path);
    window.scrollTo(0, 0);
  }, []);

  return [tab, navigate];
}
