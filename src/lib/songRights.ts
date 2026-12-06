// Release and rights details an artist gives with a song: release date, label, ISRC, UPC/EAN, copyright,
// explicit and credits. Shared by the upload form (to warn early) and the server (which decides).

export const CREDIT_ROLES = [
  'Songwriter',
  'Lyricist',
  'Composer',
  'Producer',
  'Arranger',
  'Featured artist',
  'Vocals',
  'Musician',
  'Mixer',
  'Mastering Engineer',
] as const;

export interface Credit {
  name: string;
  role: string;
}

export interface SongRights {
  releaseDate: string; // YYYY-MM-DD
  recordLabel: string | null;
  isrc: string | null;
  upc: string | null;
  copyrightOwner: string | null;
  copyrightYear: number | null;
  explicit: boolean;
  credits: Credit[];
}

/** "et-abc-26-00001" → "ETABC2600001". Returns null if it isn't a valid ISRC (2 letters, 3 letters/digits, 7 digits). */
export function normalizeIsrc(raw: string): string | null {
  const v = raw.replace(/[\s-]/g, '').toUpperCase();
  return /^[A-Z]{2}[A-Z0-9]{3}\d{7}$/.test(v) ? v : null;
}

/** Shown as CC-XXX-YY-NNNNN, the way ISRCs are usually written. */
export function formatIsrc(isrc: string): string {
  return `${isrc.slice(0, 2)}-${isrc.slice(2, 5)}-${isrc.slice(5, 7)}-${isrc.slice(7)}`;
}

/** UPC (12 digits) or EAN (13 digits) with a correct check digit. Returns the digits, or null. */
export function normalizeUpc(raw: string): string | null {
  const v = raw.replace(/[\s-]/g, '');
  if (!/^(\d{12}|\d{13})$/.test(v)) return null;
  const digits = v.split('').map(Number);
  const check = digits.pop()!;
  // From the right, weights alternate 3, 1, 3, …
  const sum = digits.reverse().reduce((acc, d, i) => acc + d * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check ? v : null;
}

const todayIso = () => new Date().toISOString().slice(0, 10);

/**
 * Checks and cleans what the form sent. Text fields may be missing; nothing is made up.
 * Returns the clean values, or the first problem in words an artist understands.
 */
export function parseSongRights(input: {
  releaseDate?: unknown;
  recordLabel?: unknown;
  isrc?: unknown;
  upc?: unknown;
  copyrightOwner?: unknown;
  copyrightYear?: unknown;
  explicit?: unknown;
  credits?: unknown;
}): { value: SongRights; error?: undefined } | { value?: undefined; error: string } {
  const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

  const releaseDate = text(input.releaseDate, 10) || todayIso();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(releaseDate) || Number.isNaN(Date.parse(releaseDate))) {
    return { error: 'The release date is not a real date.' };
  }
  if (releaseDate < '1900-01-01') return { error: 'The release date is too far in the past.' };
  if (releaseDate > todayIso()) {
    return { error: "The release date can't be in the future. Zema can't schedule releases yet: upload the song on release day." };
  }

  const isrcRaw = text(input.isrc, 30);
  const isrc = isrcRaw ? normalizeIsrc(isrcRaw) : null;
  if (isrcRaw && !isrc) return { error: 'The ISRC should look like ET-ABC-26-00001 (12 letters and numbers). Leave it empty if you don’t have one.' };

  const upcRaw = text(input.upc, 30);
  const upc = upcRaw ? normalizeUpc(upcRaw) : null;
  if (upcRaw && !upc) return { error: 'The UPC/EAN should be 12 or 13 digits from your distributor. Check it, or leave it empty.' };

  let copyrightYear: number | null = null;
  const yearRaw = input.copyrightYear;
  if (yearRaw !== undefined && yearRaw !== null && String(yearRaw).trim() !== '') {
    const y = Number(yearRaw);
    const max = new Date().getFullYear() + 1;
    if (!Number.isInteger(y) || y < 1900 || y > max) return { error: `The copyright year should be between 1900 and ${max}.` };
    copyrightYear = y;
  }

  let credits: Credit[] = [];
  let list = input.credits;
  if (typeof list === 'string') {
    try {
      list = JSON.parse(list);
    } catch {
      list = [];
    }
  }
  if (Array.isArray(list)) {
    credits = list
      .filter((c): c is { name: unknown; role: unknown } => Boolean(c) && typeof c === 'object')
      .map((c) => ({ name: text(c.name, 100), role: (CREDIT_ROLES as readonly string[]).includes(c.role as string) ? (c.role as string) : 'Musician' }))
      .filter((c) => c.name.length > 0)
      .slice(0, 30);
  }

  return {
    value: {
      releaseDate,
      recordLabel: text(input.recordLabel, 120) || null,
      isrc,
      upc,
      copyrightOwner: text(input.copyrightOwner, 120) || null,
      copyrightYear,
      explicit: input.explicit === true || input.explicit === 'true' || input.explicit === '1',
      credits,
    },
  };
}
