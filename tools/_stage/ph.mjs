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
// ── v0.85: the seven that drive the game through impl (same checks as the boot gates, at scale) ──
const has = (p) => fs.existsSync(path.join(root, 'live/polyitch', p));
const near = (a, b, t) => Math.abs(a - b) <= t;
const host = { env: { emscripten_notify_memory_growth: () => {} }, wasi_snapshot_preview1: { fd_write: () => 0, proc_exit: () => 0, fd_close: () => 0, fd_seek: () => 0 } };
const load2 = async (p) => (await WebAssembly.instantiate(fs.readFileSync(path.join(root, 'live/polyitch', p)), host)).instance.exports;
if (has('pkg-rust/columns.wasm')) { const ex = await load2('pkg-rust/columns.wasm'); let n = 0; for (let i = 0; i < 100000; i++, n++) { const h = (i % 1000) * 0.0105, a = i * 0.0137; if (!near(ex.column_radius(h, a), tw.columnRadius(h, a), 1e-9)) { fails.push(`rust_columns ${h},${a}`); break; } } ok('rust_columns', n); }
if (has('pkg-as/abacus.wasm')) { const ex = await load2('pkg-as/abacus.wasm'); const r = tw.makeRng(3); let n = 0; for (let i = 0; i < 20000; i++) { const s = r.int(2000000000), t = tw.abacusRods(s, 7); for (let k = 0; k < 7; k++, n++) if (ex.abacus_rod(s, k) !== t[k]) { fails.push(`as_abacus ${s} rod ${k}`); i = 1e9; break; } } ok('as_abacus', n); }
if (has('pkg-go/planner.wasm')) { const ex = await load2('pkg-go/planner.wasm'); const r = tw.makeRng(13); let n = 0;
  for (let i = 0; i < 50000; i++, n++) { const m = 1 + r.int(8), cands = Array.from({ length: m }, (_, k) => 'l' + k), cool = {}; for (const c of cands) if (r.float() < 0.5) cool[c] = r.float() * 20;
    const now = r.float() * 20, busy = r.float() * 20, prio = r.int(4), last = r.float() < 0.5 ? cands[r.int(m)] : null, rr = r.next();
    const buf = new Float64Array(ex.memory.buffer, ex.plan_buf(), 256); cands.forEach((c, k) => { buf[k] = cool[c] || 0; });
    if (ex.plan_line(now, busy, prio, m, cands.indexOf(last), rr) !== tw.planLine(now, busy, prio, last, cands, cool, (q) => rr % q)) { fails.push('go_planner case ' + i); break; } } ok('go_planner', n); }
if (has('pkg-d/popup.wasm')) { const ex = await load2('pkg-d/popup.wasm'); let worst = 0; for (let i = 0; i < 64; i++) worst = Math.max(worst, Math.abs(ex.popup_angle(i) - tw.POPUP_TABLE[i])); if (worst > 1e-6) fails.push('d_popup worst ' + worst); ok('d_popup', 64); console.log(`       d_popup worst |CTFE - twin| = ${worst.toExponential(2)}`); }
if (has('pkg-odin/chips.wasm')) { const ex = await load2('pkg-odin/chips.wasm'); const NP = 600, r = tw.makeRng(17); const A = Array.from({ length: 7 }, () => new Float32Array(NP)), Bq = Array.from({ length: 7 }, () => new Float32Array(NP));
  for (let i = 0; i < NP; i++) for (let f = 0; f < 7; f++) { const v = f === 6 ? r.float() * 3 - 0.3 : (r.float() - 0.5) * 6; A[f][i] = v; Bq[f][i] = v; }
  let worst = 0; for (let s = 0; s < 120; s++) { const m = new Float32Array(ex.memory.buffer, ex.chips_base(), NP * 7); A.forEach((F, f) => m.set(F, f * NP)); const a1 = ex.chips_step(NP, 1 / 60); const m2 = new Float32Array(ex.memory.buffer, ex.chips_base(), NP * 7); A.forEach((F, f) => F.set(m2.subarray(f * NP, f * NP + NP))); const a2 = tw.stepChips(...Bq, NP, 1 / 60); if (a1 !== a2) { fails.push('odin_chips alive count'); break; } }
  for (let f = 0; f < 7; f++) for (let i = 0; i < NP; i++) worst = Math.max(worst, Math.abs(A[f][i] - Bq[f][i])); if (worst > 1e-3) fails.push('odin_chips worst ' + worst); ok('odin_chips', 120 * NP * 7); console.log(`       odin_chips worst drift over 2 s = ${worst.toExponential(2)}`); }
if (has('pkg-cpp/traps.wasm')) { const ex = await load2('pkg-cpp/traps.wasm'); let n = 0; for (let i = 1; i < 20000; i++, n++) { if (!near(ex.fall_time(i * 0.001, 9.81), tw.fallTime(i * 0.001), 1e-12)) { fails.push('cpp fall ' + i); break; } ex.drum_roll(i * 0.01, (i % 13) - 6, (i % 17) * 0.03, 0.08, 1 / 60); const o = new Float64Array(ex.memory.buffer, ex.drum_out(), 2), b = tw.drumRoll(i * 0.01, (i % 13) - 6, (i % 17) * 0.03, 0.08, 1 / 60); if (!near(o[0], b[0], 1e-9) || !near(o[1], b[1], 1e-9)) { fails.push('cpp drum ' + i); break; } } ok('cpp_traps', n * 2); }
if (has('pkg-grain/behave.wasm')) { let ex = null; const fd_write = (fd, iovs, k, nw) => { const v = new DataView(ex.memory.buffer); let t = 0; for (let i = 0; i < k; i++) t += v.getUint32(iovs + i * 8 + 4, true); v.setUint32(nw, t, true); return 0; };
  ex = (await WebAssembly.instantiate(fs.readFileSync(path.join(root, 'live/polyitch/pkg-grain/behave.wasm')), { wasi_snapshot_preview1: { fd_write } })).instance.exports; ex._start();
  const T = (q) => (q << 1) | 1; let n = 0; for (let st = 0; st < 6; st++) for (let m = 0; m < 32; m++, n++) { const f = [m & 1, m & 2, m & 4, m & 8, m & 16].map(Boolean); if ((ex.behave(T(st), ...f.map((b) => T(+b))) >> 1) !== tw.behave(st, ...f)) { fails.push(`grain_behave st ${st} m ${m}`); } } ok('grain_behave', n); }
