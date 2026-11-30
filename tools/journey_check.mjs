// journey_check.mjs: the journey's pure half, run headless. No browser, no storage.
//   node tools/journey_check.mjs        -> JOURNEY OK / JOURNEY FAIL
// It runs live/src/journey.js selfCheck(), then asks the real world (seeds 404 / 1 / 777) the two
// questions the gate depends on: are the entity names unique, and can every work be stood in on foot.
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const load = (rel) => import(pathToFileURL(path.join(root, rel)).href);
const J = await load('live/src/journey.js');
const W = await load('live/src/world.js');
const fail = [...J.selfCheck()];
const report = {};
for (const seed of [404, 1, 777]) {
  const w = W.makeWorld(seed), keys = J.entityKeys(w.entities);
  if (new Set(keys).size !== keys.length) fail.push('seed ' + seed + ': entity names are not unique');
  const shared = keys.filter((k) => k.includes('#')).length;
  // a work can be stood in when it has reachable floor inside its own ground (a realm: inside its rectangle)
  const standable = W.WORKS.map(() => 0);
  for (let y = 0; y < W.N; y++) for (let x = 0; x < W.N; x++) {
    const i = y * W.N + x;
    if (w.kind[i] !== W.K.FLOOR || !w.reach[i]) continue;
    const id = W.WORKS[w.work[i]].id, R = W.REALMS[id];
    if (R && (x < R.x0 || x > R.x1 || y < R.y0 || y > R.y1)) continue;
    standable[w.work[i]]++;
  }
  W.WORKS.forEach((wk, i) => { if (!standable[i]) fail.push('seed ' + seed + ': nobody can stand in ' + wk.id); });
  const st = { rebus: w.rebus.map((r) => ({ progress: 0, n: r.glyphs.length, ring: r.ring })), workIds: W.WORKS.map((q) => q.id), visited: [] };
  const empty = J.progress(st), full = J.progress({ ...st, rebus: st.rebus.map((r) => ({ ...r, progress: r.n })), visited: st.workIds });
  if (empty.met || empty.done !== 0 || !full.met || full.total !== w.rebus.length + W.WORKS.length) fail.push('seed ' + seed + ': the gate does not count this world');
  report[seed] = { entities: keys.length, sharedCells: shared, locks: w.rebus.length, works: W.WORKS.length, total: full.total };
}
console.log(JSON.stringify(report));
if (fail.length) { console.log('JOURNEY FAIL'); for (const m of fail) console.log('  ' + m); process.exit(1); }
console.log('JOURNEY OK');
