import { PLACES, TONGUES, tongueIndex, placesOf, countRows, rowKey, nameTongue, NAME_EN, NAME_SAME } from '../live/src/linecount_say.js';
import { readFileSync } from 'node:fs';
import { LINECOUNT } from '../live/linecount.js';

const rows = countRows(LINECOUNT);
const grand = rows[rows.length - 1];
const g = placesOf(19032);
const million = placesOf(1000000);
const hundredk = placesOf(100000);
const fail = [];
if (PLACES !== 7) fail.push('places');
if (TONGUES.length < 8) fail.push('tongues');
if (g.length !== 7 || g[0].place !== 0 || g[6].place !== 6) fail.push('span');
if (g[0].digit !== 2 || g[2].digit !== 0 || g[4].digit !== 1 || g[5].digit !== 0 || g[6].digit !== 0) fail.push('19032');
if (hundredk[5].digit !== 1 || hundredk[4].digit !== 0) fail.push('hundred-thousands');
if (million[6].digit !== 1 || million[0].digit !== 0) fail.push('million');
if (tongueIndex(0, -1, TONGUES.length) !== TONGUES.length - 1) fail.push('wrap-left');
if (tongueIndex(TONGUES.length - 1, 1, TONGUES.length) !== 0) fail.push('wrap-right');
if (!rows.length || !grand) fail.push('rows');
// every row is NAMED before its digits, in every tongue (the strip's cues.json names table)
if (rowKey('C++ (emcc)') === rowKey('C++') || rowKey('C#') !== 'csharp') fail.push('row keys');
if (nameTongue(NAME_EN, 'grc') !== 'en' || nameTongue(NAME_SAME, 'grc') !== 'grc') fail.push('name switch');
const keys = rows.map((r) => r.key);
if (new Set(keys).size !== keys.length || keys.some((k) => !k)) fail.push('row keys unique');
const cues = JSON.parse(readFileSync(new URL('../live/assets/audio/voice/lc/cues.json', import.meta.url), 'utf8'));
for (const t of TONGUES) {
  const names = cues.names && cues.names[t.id];
  const missing = keys.filter((k) => !(names && names[k] && names[k].d > 0.1));
  if (missing.length) fail.push(`${t.id} unnamed: ${missing.join(',')}`);
}
if (fail.length) { console.error(fail.join(' ')); process.exit(1); }
console.log('LINECOUNT SAY OK', rows.length, 'rows', TONGUES.length, 'tongues', 'grand', grand.n, 'every row named in every tongue');
