// world_check.mjs: the world is ONE WALK (every entity reachable from the start; doors and locks open), and the
// x6 counts hold. node tools/world_check.mjs  ->  WORLD OK / WORLD FAIL
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const m = await import(pathToFileURL(path.join(root, 'live/src/world.js')).href);
const fails = [];
for (const seed of [404, 1, 777]) {
  const w = m.makeWorld(seed), N = m.N;
  const c = {}; for (const e of w.entities) c[e.type] = (c[e.type] || 0) + 1;
  const seen = new Uint8Array(N * N), q = [Math.floor(w.start.y) * N + Math.floor(w.start.x)]; seen[q[0]] = 1;
  const mouths = w.veil?.mouths || [];
  // v1.50 the gates of horn and ivory, and Elysium's gate home, carry you like the mouths (one way each)
  const links = [...(w.furniture?.dreamGates || []), ...(w.furniture?.elysiumGate ? [w.furniture.elysiumGate] : [])].map((g) => [Math.floor(g.x) + Math.floor(g.y) * N, Math.floor(g.tx) + Math.floor(g.ty) * N]);
  const pass = (j) => j >= 0 && j < N * N && !seen[j] && (w.kind[j] === 0 || w.kind[j] === 2 || w.kind[j] === 5);
  while (q.length) {
    const i = q.pop();
    for (const j of [i + 1, i - 1, i + N, i - N]) if (pass(j)) { seen[j] = 1; q.push(j); }
    const x = i % N, y = (i / N) | 0;
    for (const mouth of mouths) {
      const hit = (x === mouth.ax && y === mouth.ay) ? mouth.bx + mouth.by * N : (x === mouth.bx && y === mouth.by) ? mouth.ax + mouth.ay * N : -1;
      if (hit >= 0 && pass(hit)) { seen[hit] = 1; q.push(hit); }
    }
    for (const [from, to] of links) if (i === from && pass(to)) { seen[to] = 1; q.push(to); }
  }
  const un = w.entities.filter((e) => e.type !== 'trap' && !seen[Math.floor(e.y) * N + Math.floor(e.x)]);
  if (un.length) fails.push(`seed ${seed}: ${un.length} unreachable (${[...new Set(un.map((e) => e.work || e.type))].join(',')})`);
  if ((c.foe || 0) < 220) fails.push(`seed ${seed}: only ${c.foe} creatures (x6 wants ~240)`);
  if ((c.npc || 0) < 22) fails.push(`seed ${seed}: only ${c.npc} people (x6 wants 24)`);
  if (w.locks.length !== 5) fails.push(`seed ${seed}: ${w.locks.length} ring locks`);
  if (w.olympusExtra !== 6) fails.push(`seed ${seed}: blended ${w.olympusExtra} sky discs (wants 6, the packed islands stay)`);
  if (seed === 404) console.log(JSON.stringify({ ents: c, columns: w.columns.length, peristyles: w.peristyles.length, props: w.props.length }));
}
console.log(fails.length ? 'WORLD FAIL\n  ' + fails.join('\n  ') : 'WORLD OK');
process.exit(fails.length ? 1 : 0);
