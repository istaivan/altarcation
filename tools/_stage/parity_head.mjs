// parity.mjs: every compiled polyitch module against its JS twin, at scale, headless (node).
//   node tools/parity.mjs        -> PARITY OK / PARITY FAIL <module> <first difference>
// The page runs a smaller copy of the same gates at boot (live/src/polyglot.js); this one runs 100x more.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const tw = await import(pathToFileURL(path.join(root, 'live/src/twins.js')).href);
const load = async (p) => (await WebAssembly.instantiate(fs.readFileSync(path.join(root, 'live/polyitch', p)), { env: {} })).instance.exports;
const fails = [];
const ok = (name, n) => console.log(`  ok   ${name.padEnd(12)} ${n} checks`);

// C kernel
{
  const ex = await load('pkg-clang/altar_kernel.wasm');
  const cells = new Uint8Array(ex.memory.buffer, ex.ak_cells(), tw.GRID_MAX * tw.GRID_MAX);
  const k = tw.makeKernel(), rng = tw.makeRng(1);
  let n = 0;
  for (let world = 0; world < 20; world++) {
    const W = 20 + rng.int(100), H = 20 + rng.int(100), dens = 0.05 + rng.float() * 0.4;
    ex.ak_set_size(W, H); k.setSize(W, H);
    for (let i = 0; i < cells.length; i++) { const v = rng.float() < dens ? 1 : 0; cells[i] = v; k.cells[i] = v; }
    for (let i = 0; i < 15000; i++, n++) {
      const x = rng.float() * W, y = rng.float() * H, a = rng.float() * 6.283185307179586, dx = Math.cos(a), dy = Math.sin(a);
      const r1 = ex.ak_ray(x, y, dx, dy, 60), r2 = k.ray(x, y, dx, dy, 60);
      if (r1 !== r2 || ex.ak_last_cell() !== k.lastCell()) { fails.push(`c_kernel ray ${x},${y},${a}: ${r1} vs ${r2}`); break; }
      ex.ak_move(x, y, dx * 0.3, dy * 0.3, 0.3);
      const o = new Float64Array(ex.memory.buffer, ex.ak_out(), 2), m = k.move(x, y, dx * 0.3, dy * 0.3, 0.3);
      if (o[0] !== m[0] || o[1] !== m[1]) { fails.push(`c_kernel move ${x},${y}`); break; }
      const b = 1 + rng.int(200), ar = rng.int(99), d = rng.float() * 40, kd = rng.int(2);
      if (ex.ak_damage(b, ar, d, kd) !== k.damage(b, ar, d, kd)) { fails.push(`c_kernel damage ${b},${ar},${d},${kd}`); break; }
    }
  }
  ok('c_kernel', n * 3);
}
// Zig seed stream
{
  const ex = await load('pkg-zig/seed.wasm');
  let n = 0;
  for (const seed of [0, 1, 404, 0xdeadbeef, 0xffffffff, 123456789]) {
    ex.seed_set(seed); const r = tw.makeRng(seed);
    for (let i = 0; i < 50000; i++, n++) if ((ex.seed_next() >>> 0) !== r.next()) { fails.push(`zig_seed seed ${seed} at ${i}`); break; }
  }
  ok('zig_seed', n);
}
// WAT lyre
{
  const ex = await load('pkg-wat/lyre.wasm');
  const rng = tw.makeRng(9);
  let n = 0;
  for (const len of [64, 128, 200]) {
    ex.lyre_init(len); const u = new Float32Array(ex.memory.buffer, ex.lyre_u(), len); const t = tw.makeLyre(len);
    for (let s = 0; s < 6000; s++) {
      if (s % 70 === 0) { const i = 2 + rng.int(len - 4), a = (rng.float() - 0.5) * 24, w = 1 + rng.float() * 8; ex.lyre_pluck(i, a, w); t.pluck(i, a, w); }
      ex.lyre_step(0.25, 0.9965); t.step(0.25, 0.9965);
      for (let k = 0; k < len; k++, n++) if (u[k] !== t.u[k]) { fails.push(`wat_lyre len ${len} step ${s} k ${k}: ${u[k]} vs ${t.u[k]}`); s = 1e9; break; }
    }
  }
  ok('wat_lyre', n);
}
