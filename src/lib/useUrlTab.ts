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

function tabFromLocation(): string {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  return PATH_TO_TAB[path] ?? 'landing';
}

export function useUrlTab(): [string, (tab: string) => void] {
  const [tab, setTab] = useState<string>(tabFromLocation);

  useEffect(() => {
    const onPop = () => setTab(tabFromLocation());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((next: string) => {
    setTab(next);
    const path = TAB_TO_PATH[next] ?? '/';
    if (window.location.pathname !== path) window.history.pushState(null, '', path);
  }, []);

  return [tab, navigate];
}
