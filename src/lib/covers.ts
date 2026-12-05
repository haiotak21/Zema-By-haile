export const DEFAULT_COVER = 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80';

/** Older default photo (a stock picture of a stranger). Treated as "no photo". */
const OLD_STOCK_AVATAR = 'photo-1534528741775-53994a69daeb';
const AVATAR_COLOURS = ['#0e7490', '#7c3aed', '#b45309', '#be123c', '#15803d', '#1d4ed8', '#a21caf', '#0f766e'];

/** A plain picture with the person's first letter: used instead of a stock photo of someone else. */
export function initialsAvatar(name: string): string {
  const letter = [...(name || '?').trim()][0]?.toUpperCase() || '?';
  let hash = 0;
  for (const ch of name || '') hash = (hash * 31 + ch.codePointAt(0)!) >>> 0;
  const bg = AVATAR_COLOURS[hash % AVATAR_COLOURS.length];
  const esc = letter.replace(/[&<>"']/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${bg}"/><text x="50" y="50" dy=".35em" text-anchor="middle" font-family="Inter,Noto Sans Ethiopic,sans-serif" font-size="46" font-weight="700" fill="#fff">${esc}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/** The person's own photo, or their initial. Never the old stock photo. */
export function avatarFor(imageUrl: string | null | undefined, name: string): string {
  return imageUrl && !imageUrl.includes(OLD_STOCK_AVATAR) ? imageUrl : initialsAvatar(name);
}
