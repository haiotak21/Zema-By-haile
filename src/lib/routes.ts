// The app's addresses. Shared by the browser (useUrlTab) and the server (404 for unknown paths).

export const TAB_TO_PATH: Record<string, string> = {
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
  signin: '/signin',
  signup: '/signup',
  podcasts: '/podcasts',
  liked: '/liked',
  news: '/news',
};
export const PATH_TO_TAB: Record<string, string> = {
  ...Object.fromEntries(Object.entries(TAB_TO_PATH).map(([t, p]) => [p, t])),
  // Tabs of the public front page, so Back and shared links work.
  '/trending': 'landing',
  '/premium': 'landing',
};

// Pages with an id in the path: /song/<id>, /artist/<id>, /album/<song id>, /playlist/<id>, /collection/<slug>,
// /podcast/<id>, /news/<id> (the news list and one post are both the 'news' page).
export const DYNAMIC = /^\/(song|artist|album|playlist|collection|podcast|news)\/([A-Za-z0-9_-]{1,64})$/;

/** Whether a path is a real page of the app (the server answers 404 for the others). */
export function isKnownPath(pathname: string): boolean {
  const path = pathname.replace(/\/+$/, '') || '/';
  return path in PATH_TO_TAB || DYNAMIC.test(path);
}

/** Which tab of the public front page a path shows. */
export function landingTabFor(pathname: string): 'discover' | 'trending' | 'library' | 'premium' | 'help' {
  const path = pathname.replace(/\/+$/, '');
  if (path === '/trending') return 'trending';
  if (path === '/premium') return 'premium';
  if (path === '/library') return 'library';
  if (path === '/support') return 'help';
  return 'discover';
}

