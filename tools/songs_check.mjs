// songs_check.mjs: the cue table, then the stones and the stele on the real world (seeds 404 / 1 / 777).
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const songs = await import(pathToFileURL(path.join(root, 'live/src/songs.js')).href);
const world = await import(pathToFileURL(path.join(root, 'live/src/world.js')).href);
const fail = songs.selfCheck();
for (const seed of [404, 1, 777]) {
  const w = world.makeWorld(seed);
  const marks = (w.furniture && w.furniture.songs) || [];
  const stones = w.entities.filter((e) => e.id === 'hymn_stone');
  const base = w.entities.filter((e) => e.id === 'stele_base');
  const lim = w.entities.filter((e) => e.id === 'limenios_slip');
  const sun = w.entities.filter((e) => e.id === 'sun_slip');
  const nik = w.entities.filter((e) => e.id === 'nikkal_slip');
  if (!marks.some((m) => m.id === 'stele')) fail.push('songs: seed ' + seed + ' has no stele');
  if (!marks.some((m) => m.id === 'choir')) fail.push('songs: seed ' + seed + ' has no choir');
  if (!marks.some((m) => m.id === 'limenios')) fail.push('songs: seed ' + seed + ' has no Limenios mark');
  if (!marks.some((m) => m.id === 'sun')) fail.push('songs: seed ' + seed + ' has no Sun mark');
  if (!marks.some((m) => m.id === 'nikkal')) fail.push('songs: seed ' + seed + ' has no Nikkal mark');
  if (stones.length !== 4) fail.push('songs: seed ' + seed + ' has ' + stones.length + ' stones');
  if (base.length !== 1) fail.push('songs: seed ' + seed + ' has ' + base.length + ' bases');
  if (lim.length !== 4) fail.push('songs: seed ' + seed + ' has ' + lim.length + ' Limenios slips');
  if (sun.length !== 4) fail.push('songs: seed ' + seed + ' has ' + sun.length + ' Sun slips');
  if (nik.length !== 4) fail.push('songs: seed ' + seed + ' has ' + nik.length + ' Nikkal slips');
  const reach = (e) => w.reach[Math.floor(e.y) * world.N + Math.floor(e.x)];
  for (const e of stones.concat(base, lim, sun, nik)) if (!reach(e)) fail.push('songs: seed ' + seed + ' ' + e.id + ' is off the floor');
  for (const m of marks) if (!reach(m)) fail.push('songs: seed ' + seed + ' ' + m.id + ' is off the floor');
}
console.log(fail.length ? 'SONGS FAIL\n  ' + fail.join('\n  ') : 'SONGS OK');
process.exit(fail.length ? 1 : 0);
