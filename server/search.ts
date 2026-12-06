// Search that understands Ethiopian names however they're typed: Ge'ez script or Latin letters
// (ጥላሁን ≈ "tilahun"), common spelling variants (Teddy/Tedy, q/k, ts/s, sh/s, ph/f), and small typos.
//
// How: every text is turned into a phonetic "key" (Ge'ez → Latin, spelling variants unified) and a
// consonant "skeleton" (key without vowels). A query matches if its key or skeleton appears in a field's,
// or if its words are within a small edit distance of a field's words.
import { prisma } from './db';

// Ethiopic syllables are laid out in rows of 8 (U+1200…): the row gives the consonant and the
// position gives the vowel. Row → consonant (Latin), using common Ethiopian Latin spelling.
const ROWS: Record<number, string> = {
  0x1200: 'h', 0x1208: 'l', 0x1210: 'h', 0x1218: 'm', 0x1220: 's', 0x1228: 'r', 0x1230: 's', 0x1238: 'sh',
  0x1240: 'k', 0x1248: 'kw', 0x1250: 'k', 0x1260: 'b', 0x1268: 'v', 0x1270: 't', 0x1278: 'ch', 0x1280: 'h',
  0x1288: 'hw', 0x1290: 'n', 0x1298: 'ny', 0x12a0: '', 0x12a8: 'k', 0x12b0: 'kw', 0x12b8: 'h', 0x12c8: 'w',
  0x12d0: '', 0x12d8: 'z', 0x12e0: 'zh', 0x12e8: 'y', 0x12f0: 'd', 0x12f8: 'd', 0x1300: 'j', 0x1308: 'g',
  0x1310: 'gw', 0x1318: 'g', 0x1320: 't', 0x1328: 'ch', 0x1330: 'p', 0x1338: 'ts', 0x1340: 'ts', 0x1348: 'f',
  0x1350: 'p',
};
// Vowel by position in the row: ä/e, u, i, a, e, (none), o, (wa).
const VOWELS = ['e', 'u', 'i', 'a', 'e', '', 'o', 'wa'];

/** Ge'ez script → Latin letters (approximate, consistent). Other characters pass through. */
export function transliterate(input: string): string {
  let out = '';
  for (const ch of input) {
    const cp = ch.codePointAt(0)!;
    if (cp >= 0x1200 && cp <= 0x135a) {
      const row = cp - ((cp - 0x1200) % 8);
      const consonant = ROWS[row];
      if (consonant !== undefined) {
        out += consonant + VOWELS[(cp - 0x1200) % 8];
        continue;
      }
    }
    if (cp >= 0x1361 && cp <= 0x1368) {
      out += ' '; // Ethiopic punctuation (፡ ። ፣ …)
      continue;
    }
    out += ch;
  }
  return out;
}

/** Phonetic key: Latin letters only, spelling variants unified, doubled letters collapsed. */
export function phoneticKey(input: string): string {
  return transliterate(input)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '') // accents
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/ph/g, 'f')
    .replace(/t[sz]/g, 's')
    .replace(/sh/g, 's')
    .replace(/ch/g, 'c')
    .replace(/zh/g, 'z')
    .replace(/kh/g, 'h')
    .replace(/q/g, 'k')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/([a-z])\1+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Consonant skeleton: the key without vowels (Ge'ez and Latin spellings disagree most on vowels). */
export const skeleton = (key: string) => key.replace(/[aeiou]/g, '').replace(/([a-z])\1+/g, '$1');

function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, cur[j]);
    }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

interface Indexed {
  id: string;
  popularity: number;
  /** Each searchable field: [key, skeleton without spaces, words, weight] */
  fields: { key: string; skel: string; words: string[]; weight: number }[];
}

const indexField = (text: string | null | undefined, weight: number) => {
  const key = phoneticKey(text || '');
  return { key, skel: skeleton(key).replace(/\s/g, ''), words: key.split(' ').filter(Boolean), weight };
};

/** Score of an item for the query (0 = no match). */
function score(item: Indexed, qKey: string, qSkel: string, qWords: string[]): number {
  let best = 0;
  for (const f of item.fields) {
    if (!f.key) continue;
    let s = 0;
    if (f.key === qKey) s = 100;
    else if (f.key.startsWith(qKey) || f.words.some((w) => w.startsWith(qKey))) s = 80;
    else if (f.key.includes(qKey)) s = 60;
    else if (qSkel.length >= 3 && f.skel.includes(qSkel)) s = 50;
    else if (qWords.length) {
      // Every query word must be close to some field word (allowing small typos).
      const close = qWords.every((qw) =>
        f.words.some((fw) => {
          if (fw.startsWith(qw) && qw.length >= 3) return true;
          const allowed = qw.length >= 8 ? 2 : qw.length >= 4 ? 1 : 0;
          return allowed > 0 && editDistance(qw, fw, allowed) <= allowed;
        })
      );
      if (close) s = 35;
    }
    best = Math.max(best, s * f.weight);
  }
  return best;
}

// Small in-memory index of public songs/artists, rebuilt at most once a minute.
const TTL_MS = 60_000;
let cache: { at: number; songs: Indexed[]; artists: Indexed[] } | null = null;
let building: Promise<NonNullable<typeof cache>> | null = null;

async function getIndex() {
  if (cache && Date.now() - cache.at < TTL_MS) return cache;
  if (!building) {
    building = (async () => {
      const [songs, artists] = await Promise.all([
        prisma.song.findMany({
          where: { approved: true },
          select: { id: true, title: true, amharicTitle: true, artistName: true, albumTitle: true, genre: true, playCount: true },
        }),
        prisma.artist.findMany({ where: { removedAt: null }, select: { id: true, stageName: true, name: true, genre: true, totalPlays: true } }),
      ]);
      cache = {
        at: Date.now(),
        songs: songs.map((s) => ({
          id: s.id,
          popularity: s.playCount,
          fields: [indexField(s.title, 1), indexField(s.amharicTitle, 1), indexField(s.artistName, 0.9), indexField(s.albumTitle, 0.6), indexField(s.genre, 0.5)],
        })),
        artists: artists.map((a) => ({
          id: a.id,
          popularity: a.totalPlays,
          fields: [indexField(a.stageName, 1), indexField(a.name, 0.9), indexField(a.genre, 0.4)],
        })),
      };
      return cache;
    })().finally(() => {
      building = null;
    });
  }
  return building;
}

/** Forget the index (e.g. after approving a song) so the next search sees the change immediately. */
export function invalidateSearchIndex() {
  cache = null;
}

/** Ranked ids of matching songs and artists. */
export async function searchCatalog(query: string, limits = { songs: 20, artists: 10 }) {
  const qKey = phoneticKey(query);
  if (!qKey) return { songIds: [] as string[], artistIds: [] as string[] };
  const qSkel = skeleton(qKey).replace(/\s/g, '');
  const qWords = qKey.split(' ').filter(Boolean);
  const idx = await getIndex();
  const rank = (items: Indexed[], n: number) =>
    items
      .map((it) => ({ it, s: score(it, qKey, qSkel, qWords) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s || b.it.popularity - a.it.popularity)
      .slice(0, n)
      .map((x) => x.it.id);
  return { songIds: rank(idx.songs, limits.songs), artistIds: rank(idx.artists, limits.artists) };
}
