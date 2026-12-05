// Zema serves its own small icon font: only the Material Symbols icons the code uses (about 25 KB
// instead of 1 MB from Google). This script finds those icon names in src/ and rebuilds the font.
//
//   node scripts/icon-font.mjs          rebuild public/fonts/material-symbols-subset.woff2
//   node scripts/icon-font.mjs --check  fail if the code uses an icon the font doesn't have (runs with npm test)
import fs from 'node:fs';
import path from 'node:path';

const LIST = 'public/fonts/material-symbols-subset.txt';
const FONT = 'public/fonts/material-symbols-subset.woff2';

function sourceFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? sourceFiles(p) : /\.tsx?$/.test(e.name) ? [p] : [];
  });
}

/** Icon names in the code: text of material-symbols spans, icon="…" props and icon: '…' fields. */
export function usedIcons() {
  const names = new Set();
  for (const f of sourceFiles('src')) {
    const s = fs.readFileSync(f, 'utf8');
    for (const m of s.matchAll(/material-symbols-outlined[^>]*>\s*([^<]+?)\s*</g)) {
      const t = m[1];
      if (/^[a-z0-9_]+$/.test(t)) names.add(t);
      for (const w of t.matchAll(/'([a-z][a-z0-9_]+)'/g)) names.add(w[1]);
    }
    for (const m of s.matchAll(/\bicon(?:Name)?=["']([a-z][a-z0-9_]+)["']/g)) names.add(m[1]);
    for (const m of s.matchAll(/\bicon(?:Name)?=\{[^}]*\}/g)) for (const w of m[0].matchAll(/'([a-z][a-z0-9_]+)'/g)) names.add(w[1]);
    if (s.includes('material-symbols')) for (const m of s.matchAll(/\bicon\s*:\s*'([a-z][a-z0-9_]+)'/g)) names.add(m[1]);
  }
  return names;
}

const have = new Set(fs.readFileSync(LIST, 'utf8').trim().split(','));
const used = usedIcons();
const missing = [...used].filter((n) => !have.has(n));

if (process.argv.includes('--check')) {
  if (missing.length) {
    console.error(`❌ Icons used in the code but missing from the icon font: ${missing.join(', ')}\n   Run: node scripts/icon-font.mjs`);
    process.exit(1);
  }
  console.log(`✅ Icon font has all ${used.size} icons the code uses.`);
} else {
  const names = [...new Set([...have, ...used])].sort();
  const ua = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
  const css = await fetch(
    `https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&icon_names=${names.join(',')}&display=block`,
    { headers: { 'User-Agent': ua } }
  ).then((r) => r.text());
  const url = /url\((https:\/\/fonts\.gstatic[^)]+)\)/.exec(css)?.[1];
  if (!url) throw new Error('Google Fonts did not return a font file');
  fs.writeFileSync(FONT, Buffer.from(await (await fetch(url)).arrayBuffer()));
  fs.writeFileSync(LIST, names.join(',') + '\n');
  console.log(`✅ Icon font rebuilt with ${names.length} icons (${Math.round(fs.statSync(FONT).size / 1024)} KB).`);
}
