import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
const m = await import(pathToFileURL(path.join(root, 'live/src/world.js')).href);
const { validRow } = await import(pathToFileURL(path.join(root, 'live/src/twins.js')).href);
const fail = [];
const w = m.makeWorld(404);
const J = w.furniture && w.furniture.joke;
if (!J || !J.rus || !J.elv) fail.push('furniture.joke.rus and .elv missing');
const at = (x, y) => y * m.N + x;
const cellsOk = (r, name) => {
  if (!r) return;
  for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) {
    const i = at(x, y);
    if (w.kind[i] !== m.K.FLOOR || !w.reach[i]) fail.push(name + ' not floor+reach ' + x + ',' + y);
  }
};
cellsOk(J && J.rus, 'rus');
cellsOk(J && J.elv, 'elv');
const inside = (e, r) => r && e.x >= r.x0 && e.x < r.x1 + 1 && e.y >= r.y0 && e.y < r.y1 + 1;
const placed = (type, id, work, r) => {
  const e = w.entities.find((q) => q.type === type && q.id === id && q.work === work);
  if (!e) { fail.push('missing ' + type + ' ' + id); return; }
  const i = at(Math.floor(e.x), Math.floor(e.y));
  if (!inside(e, r) || w.kind[i] !== m.K.FLOOR || !w.reach[i]) fail.push(id + ' not on reached floor inside the room');
};
if (J) {
  placed('npc', 'rus_host', 'joke_rus', J.rus);
  placed('foe', 'rus_boar', 'joke_rus', J.rus);
  placed('foe', 'rus_wolf', 'joke_rus', J.rus);
  placed('npc', 'elv_host', 'joke_elv', J.elv);
  placed('foe', 'elv_hind', 'joke_elv', J.elv);
  placed('foe', 'elv_bird', 'joke_elv', J.elv);
}
const ids = m.WORKS.map((q) => q.id);
if (m.WORKS.length !== 23 || !ids.includes('gutthiuda') || ids.includes('joke_rus') || ids.includes('joke_elv')) fail.push('WORKS changed: ' + ids.join(','));
const keys = Object.keys(m.REALMS);
const want = ['hades', 'anabasis', 'olympus', 'agon', 'gutthiuda'];
if (keys.length !== want.length || want.some((k) => !keys.includes(k))) fail.push('REALMS keys ' + keys.join(','));
for (const id of ['rus_boar', 'rus_wolf', 'elv_hind', 'elv_bird']) {
  const row = m.BESTIARY.find((b) => b.id === id);
  if (!row || !validRow(row)) fail.push('validRow ' + id);
}
if (fail.length) {
  console.log('JOKE-FAIL');
  for (const f of fail) console.log('  ' + f);
  process.exit(1);
}
console.log('JOKE-OK ' + JSON.stringify(J));
