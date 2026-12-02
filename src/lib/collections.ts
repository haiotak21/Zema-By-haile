// Ethiopian collections, shared by the server and the app. `scale` ones use the song's qenet (scaleType);
// `occasion` ones use the occasions the artist chose for the song.
export interface CollectionInfo {
  slug: string;
  kind: 'scale' | 'occasion';
  name: string;
  amharic: string;
}

export const COLLECTIONS: CollectionInfo[] = [
  { slug: 'tizita', kind: 'scale', name: 'Tizita', amharic: 'ትዝታ' },
  { slug: 'bati', kind: 'scale', name: 'Bati', amharic: 'ባቲ' },
  { slug: 'ambassel', kind: 'scale', name: 'Ambassel', amharic: 'አምባሰል' },
  { slug: 'anchihoye', kind: 'scale', name: 'Anchihoye', amharic: 'አንቺሆዬ' },
  { slug: 'wedding', kind: 'occasion', name: 'Wedding', amharic: 'ሰርግ' },
  { slug: 'enkutatash', kind: 'occasion', name: 'New Year (Enkutatash)', amharic: 'እንቁጣጣሽ' },
  { slug: 'meskel', kind: 'occasion', name: 'Meskel', amharic: 'መስቀል' },
  { slug: 'genna', kind: 'occasion', name: 'Christmas (Genna)', amharic: 'ገና' },
  { slug: 'timkat', kind: 'occasion', name: 'Timkat', amharic: 'ጥምቀት' },
  { slug: 'fasika', kind: 'occasion', name: 'Easter (Fasika)', amharic: 'ፋሲካ' },
  { slug: 'eid', kind: 'occasion', name: 'Eid', amharic: 'ዒድ' },
  { slug: 'irreechaa', kind: 'occasion', name: 'Irreechaa', amharic: 'ኢሬቻ' },
];

export const OCCASIONS = COLLECTIONS.filter((c) => c.kind === 'occasion');
export const cleanOccasions = (v: unknown): string[] =>
  Array.isArray(v) ? OCCASIONS.map((o) => o.slug).filter((s) => v.includes(s)) : [];
