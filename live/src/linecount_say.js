// The line-count page speaks the roadmap table by reusable atoms:
// digit 0-9, place 0-6 (ones, tens, hundreds, thousands, ten-thousands,
// hundred-thousands, millions), one tongue at a time.
// tools/linecount.py asks tools/gen_linecount_voice.py to keep those atoms
// current whenever it rewrites the table. A new total needs no new sentence.
export const PLACES = 7;

// English, then every ancient tongue the ledger can put a voice on.
// One Greek mouth: eSpeak has a single Ancient Greek voice, so Attic, Elean
// and Koine share it. Neo-Babylonian shares the Akkadian atoms. Napatan has
// no published words. A people with no surviving language is not a stop.
// glyph is a picture already drawn elsewhere. Nothing here is written on the glass.
export const TONGUES = [
  { id: 'en', glyph: 'lyre' },
  { id: 'grc', glyph: 'owl' },
  { id: 'lat', glyph: 'hoplite' },
  { id: 'got', glyph: 'eagle' },
  { id: 'akk', glyph: 'lion' },
  { id: 'arc', glyph: 'cup' },
  { id: 'peo', glyph: 'bull' },
  { id: 'elx', glyph: 'fox' },
  { id: 'ett', glyph: 'spouses' },
  { id: 'xce', glyph: 'boar' },
  { id: 'xib', glyph: 'arrow' },
  { id: 'xaq', glyph: 'bird' },
  { id: 'kw', glyph: 'cairn' },
  { id: 'gv', glyph: 'tower' },
  { id: 'txb', glyph: 'horseman' },
  { id: 'xto', glyph: 'centaur' },
  { id: 'sux', glyph: 'lamassu' },
  { id: 'omn', glyph: 'bull_leap' },
];

export function tongueIndex(start, delta, n) {
  const m = n || TONGUES.length || 1;
  return (((start | 0) + (delta | 0)) % m + m) % m;
}

// Every rod, ones through millions, including a zero in a higher place.
// The millions rod is the leftmost. It lights even when the bead is empty.
export function placesOf(n) {
  let s = Math.max(0, n | 0);
  const out = [];
  for (let place = 0; place < PLACES; place++) {
    out.push({ place, digit: s % 10 });
    s = Math.floor(s / 10);
  }
  return out;
}

// A row's name is spoken before its digits (Douglas, 2026-11-06), never drawn.
// The key is the row's label folded to [a-z0-9]: "C++ (emcc)" -> cppemcc, "C#" -> csharp,
// so the two C++ rows stay apart. tools/gen_linecount_voice.py folds the same way
// and refuses a row that has no name in every tongue.
export function rowKey(label) {
  return String(label || '').toLowerCase().replace(/\+/g, 'p').replace(/#/g, 'sharp').replace(/[^a-z0-9]/g, '');
}

// Which tongue says a row's name: the same tongue as the count, or English.
// The switch on the page flips it (N, or a click). Kept per viewer only.
export const NAME_SAME = 'same', NAME_EN = 'en';
export function nameTongue(mode, countTongueId) {
  return mode === NAME_EN ? 'en' : (countTongueId || 'en');
}

export function countRows(text) {
  const rows = [];
  for (const line of String(text || '').split('\n')) {
    const m = line.match(/^\| (.+?) \| \**(\d+)\** \|/);
    if (!m) continue;
    const name = m[1].replace(/\*/g, '').trim();
    if (!name || name === 'Language' || name.startsWith('-')) continue;
    rows.push({ n: Number(m[2]), key: rowKey(name) });
  }
  return rows;
}
