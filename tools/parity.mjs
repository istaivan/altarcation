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
if (has('pkg-cpp/traps.wasm')) { const ex = await load2('pkg-cpp/traps.wasm'); let n = 0; for (let i = 1; i < 20000; i++, n++) { if (!near(ex.fall_time(i * 0.001, 9.81), tw.fallTime(i * 0.001), 1e-12)) { fails.push('cpp fall ' + i); break; } ex.drum_roll(i * 0.01, (i % 13) - 6, (i % 17) * 0.03, 0.08, 1 / 60); const o = new Float64Array(ex.memory.buffer, ex.drum_out(), 2), b = tw.drumRoll(i * 0.01, (i % 13) - 6, (i % 17) * 0.03, 0.08, 1 / 60); if (!near(o[0], b[0], 1e-9) || !near(o[1], b[1], 1e-9)) { fails.push('cpp drum ' + i); break; } } ok('cpp_traps', n * 2); if (typeof ex.klepsydra_left !== 'function') fails.push('cpp klepsydra export missing'); else { let k = 0; for (let i = 0; i < 4000; i++, k++) { const e = i * 0.013, d = 2 + (i % 9), h = 1.5 + (i % 6) * 0.4; if (!near(ex.klepsydra_left(e, d), tw.klepsydraLeft(e, d), 1e-12)) { fails.push('cpp klepsydra ' + i); break; } if (!near(ex.wall_drop(e, h, 9.81), tw.wallDrop(e, h), 1e-9)) { fails.push('cpp wall ' + i); break; } } ok('cpp_klepsydra', k * 2); } }
if (has('pkg-grain/behave.wasm')) { let ex = null; const fd_write = (fd, iovs, k, nw) => { const v = new DataView(ex.memory.buffer); let t = 0; for (let i = 0; i < k; i++) t += v.getUint32(iovs + i * 8 + 4, true); v.setUint32(nw, t, true); return 0; };
  ex = (await WebAssembly.instantiate(fs.readFileSync(path.join(root, 'live/polyitch/pkg-grain/behave.wasm')), { wasi_snapshot_preview1: { fd_write } })).instance.exports; ex._start();
  const T = (q) => (q << 1) | 1; let n = 0; for (let st = 0; st < 6; st++) for (let m = 0; m < 32; m++, n++) { const f = [m & 1, m & 2, m & 4, m & 8, m & 16].map(Boolean); if ((ex.behave(T(st), ...f.map((b) => T(+b))) >> 1) !== tw.behave(st, ...f)) { fails.push(`grain_behave st ${st} m ${m}`); } } ok('grain_behave', n); }
if (has('pkg-malbolge/vm.wasm')) { const ex = await load2('pkg-malbolge/vm.wasm'); const src = fs.readFileSync(path.join(root, 'live/polyitch/pkg-malbolge/oracle.mb'));
  new Uint8Array(ex.memory.buffer, ex.mb_src_ptr(), src.length).set(src); const st = ex.mb_load(src.length); ex.mb_run(100000);
  const out = String.fromCharCode(...new Uint8Array(ex.memory.buffer, ex.mb_out_ptr(), ex.mb_out_len()));
  if (st !== 0 || out !== tw.ORACLE) fails.push(`malbolge_oracle load ${st} printed ${JSON.stringify(out)}`); ok('malbolge', ex.mb_steps()); console.log(`       malbolge oracle printed ${JSON.stringify(out)} in ${ex.mb_steps()} steps (halted ${ex.mb_halted()})`); }
// C# (.NET browser-wasm runs under Node too): the register rule, a million random rows, C# == twin
if (has('pkg-csharp/dotnet.js')) {
  try {
    const { pathToFileURL } = await import('node:url');
    const { dotnet } = await import(pathToFileURL(path.join(root, 'live/polyitch/pkg-csharp/dotnet.js')).href);
    const rt = await dotnet.withConfig({ globalizationMode: 'invariant' }).create();
    const B = (await rt.getAssemblyExports(rt.getConfig().mainAssemblyName)).Altarcation.Bestiary;
    const r = tw.makeRng(90); let n = 0;
    for (; n < 1000000; n++) {
      const row = { id: 'x', ring: Math.floor(r.float() * 8) - 1, hp: Math.floor(r.float() * 80) - 3, speed: (r.float() - 0.1) * 5, bite: Math.floor(r.float() * 14) - 2, armor: Math.floor(r.float() * 106) - 3 };
      if (B.ValidRowJs(row.ring, row.hp, row.speed, row.bite, row.armor) !== tw.validRow(row)) { fails.push('csharp_register ' + JSON.stringify(row)); break; }
    }
    ok('csharp', n);
  } catch (e) { fails.push('csharp_register did not load under node: ' + (e.message || e)); }
}
// peristaltic sweep: the new exports on the modules that already had a job
if (has('pkg-rust/columns.wasm')) {
  const ex = await load2('pkg-rust/columns.wasm'); let n = 0;
  if (typeof ex.helios_hit !== 'function') fails.push('rust helios export missing');
  else for (let i = 0; i < 4000; i++, n++) {
    const yaw = (i % 80) * 0.04 - 1.2, pitch = (i % 17) * 0.05 - 0.3, target = (i % 11) * 0.15, easy = i & 1;
    if (ex.helios_hit(yaw, pitch, target, easy) !== (tw.heliosHit(yaw, pitch, target, !!easy) ? 1 : 0)) { fails.push('rust helios ' + i); break; }
    const px = (i % 13) - 3, py = (i % 9) - 2, face = i * 0.07;
    if (ex.gaze_hit(px, py, 0, 0, face, 6, 0.45) !== (tw.gazeHits(px, py, 0, 0, face, 6, 0.45) ? 1 : 0)) { fails.push('rust gaze ' + i); break; }
  }
  ok('rust_aim', n * 2);
}
if (has('pkg-as/abacus.wasm')) {
  const ex = await load2('pkg-as/abacus.wasm'); let n = 0;
  if (typeof ex.charge_scale !== 'function') fails.push('as charge export missing');
  else for (let i = 0; i <= 200; i++, n++) { const p = i / 200; if (Math.abs(ex.charge_scale(p) - tw.chargeScale(p)) > 1e-9) { fails.push('as charge ' + p); break; } }
  if (typeof ex.cycle_index !== 'function') fails.push('as cycle export missing');
  else for (let i = 0; i < 3000; i++, n++) { const t = i * 0.013, period = 0.4 + (i % 7) * 0.3, nn = 1 + (i % 8); if (ex.cycle_index(t, period, nn) !== tw.cycleIndex(t, period, nn)) { fails.push('as cycle ' + i); break; } }
  ok('as_feel', n);
}
if (has('pkg-go/planner.wasm')) {
  const ex = await load2('pkg-go/planner.wasm'); let n = 0;
  if (typeof ex.mouth_admit !== 'function') fails.push('go mouth export missing');
  else for (let kind = 0; kind < 3; kind++) for (let bits = 0; bits < 128; bits++, n++) {
    const heard = bits & 1, explaining = (bits >> 1) & 1, queued = (bits >> 2) & 1, same = (bits >> 3) & 1, other = (bits >> 4) & 1, wait = (bits >> 5) % 6, prio = (bits >> 3) % 6;
    if (ex.mouth_admit(kind, heard, explaining, queued, same, other, wait, prio) !== tw.mouthAdmit(kind, heard, explaining, queued, same, other, wait, prio)) { fails.push('go mouth ' + kind + ' ' + bits); break; }
  }
  ok('go_mouth', n);
}
if (has('pkg-cpp/traps.wasm')) {
  const ex = await load2('pkg-cpp/traps.wasm'); let n = 0;
  if (typeof ex.diskos_bounce !== 'function') fails.push('cpp diskos export missing');
  else for (let i = 0; i < 4000; i++, n++) {
    const vx = (i % 21) - 10, vy = (i % 13) - 6, nx = (i % 5) - 2, ny = (i % 7) - 3;
    ex.diskos_bounce(vx, vy, nx, ny);
    const o = new Float64Array(ex.memory.buffer, ex.motion_out(), 2), b = tw.diskosBounce(vx, vy, nx, ny);
    if (!near(o[0], b.vx, 1e-9) || !near(o[1], b.vy, 1e-9)) { fails.push('cpp diskos ' + i); break; }
    ex.hoplite_slide(vx * 0.2, vy * 0.2, nx, ny, 0.016 + (i % 5) * 0.01, i & 1);
    const o2 = new Float64Array(ex.memory.buffer, ex.motion_out(), 2), h = tw.hopliteSlide(vx * 0.2, vy * 0.2, nx, ny, 0.016 + (i % 5) * 0.01, !!(i & 1));
    if (!near(o2[0], h.vx, 1e-9) || !near(o2[1], h.vy, 1e-9)) { fails.push('cpp slide ' + i); break; }
  }
  ok('cpp_motion', n * 2);
}
if (has('pkg-grain/behave.wasm')) {
  let ex = null; const fd_write = (fd, iovs, k, nw) => { const v = new DataView(ex.memory.buffer); let t = 0; for (let i = 0; i < k; i++) t += v.getUint32(iovs + i * 8 + 4, true); v.setUint32(nw, t, true); return 0; };
  ex = (await WebAssembly.instantiate(fs.readFileSync(path.join(root, 'live/polyitch/pkg-grain/behave.wasm')), { wasi_snapshot_preview1: { fd_write } })).instance.exports; ex._start();
  const T = (q) => (q << 1) | 1; let n = 0;
  if (typeof ex.tile_step !== 'function') fails.push('grain tile export missing');
  else for (let nn = 1; nn <= 4; nn++) for (let i = 0; i <= nn; i++) for (let hard = 0; hard < 2; hard++) for (let v = 0; v < 27; v++, n++) {
    const t = [v % 3, ((v / 3) | 0) % 3, ((v / 9) | 0) % 3, 0];
    const got = ex.tile_step(T(t[0]), T(t[1]), T(t[2]), T(t[3]), T(nn), T(i), T(hard)) >> 1;
    if (got !== tw.tilePack(tw.tileRow(t[0], t[1], t[2], t[3], nn, i, hard))) { fails.push('grain tile ' + nn + ' ' + i); break; }
  }
  ok('grain_tiles', n);
}
// v2.00 CHOROS vocal arbiter + C acoustic occlusion + C++ 32-trap physics + Rust arch profile
if (has('pkg-clang/altar_kernel.wasm')) {
  const ex = await load('pkg-clang/altar_kernel.wasm');
  const cells = new Uint8Array(ex.memory.buffer, ex.ak_cells(), tw.GRID_MAX * tw.GRID_MAX);
  const k = tw.makeKernel(), rng = tw.makeRng(200);
  ex.ak_set_size(64, 64); k.setSize(64, 64);
  for (let i = 0; i < cells.length; i++) { const v = rng.float() < 0.25 ? 1 : 0; cells[i] = v; k.cells[i] = v; }
  let n = 0;
  for (let i = 0; i < 8000; i++, n++) {
    const x0 = rng.float() * 64, y0 = rng.float() * 64, x1 = rng.float() * 64, y1 = rng.float() * 64;
    if (ex.ak_los_occlusion(x0, y0, x1, y1) !== k.losOcclusion(x0, y0, x1, y1)) { fails.push('c_occ ' + i); break; }
    if (ex.ak_trap_zone(x0, y0, x1, y1, 4.5) !== k.trapZone(x0, y0, x1, y1, 4.5)) { fails.push('c_trap ' + i); break; }
  }
  ok('c_v200_occ', n * 2);
}
if (has('pkg-go/planner.wasm')) {
  const ex = await load2('pkg-go/planner.wasm'); let n = 0;
  if (typeof ex.choros_arbitrate !== 'function') fails.push('go choros_arbitrate missing');
  else for (let t = 1; t <= 6; t++) for (let ct = 0; ct <= 6; ct++) for (let m = 0; m < 32; m++, n++) {
    const act = m & 1, exp = (m >> 1) & 1, dup = (m >> 2) & 1, co = (m >> 3) & 1, stale = (m >> 4) & 1;
    const qd = (t + ct + m) % 5, age = stale ? 12000 : 400, ttl = 5000;
    if (ex.choros_arbitrate(t, ct, act, exp, qd, age, ttl, dup, co) !== tw.chorosArbitrate(t, ct, act, exp, qd, age, ttl, dup, co)) { fails.push(`go choros ${t} ${ct} ${m}`); break; }
  }
  ok('go_choros', n);
}
if (has('pkg-cpp/traps.wasm')) {
  const ex = await load2('pkg-cpp/traps.wasm'); let n = 0;
  if (typeof ex.pendulum_angle !== 'function') fails.push('cpp pendulum_angle missing');
  else for (let i = 0; i < 4000; i++, n++) {
    const t = i * 0.037;
    if (!near(ex.pendulum_angle(t, 1.8, 0.85, 0.3), tw.pendulumAngle(t, 1.8, 0.85, 0.3), 1e-9)) { fails.push('cpp pend ' + i); break; }
    if (!near(ex.saw_sweep(t, 2.5, 1.9), tw.sawSweep(t, 2.5, 1.9), 1e-9)) { fails.push('cpp saw ' + i); break; }
    if (!near(ex.spring_launch(1.1 + (i % 5) * 0.2, 60 + i % 40, 0.4), tw.springLaunch(1.1 + (i % 5) * 0.2, 60 + i % 40, 0.4), 1e-9)) { fails.push('cpp spring ' + i); break; }
    if (!near(ex.beam_sweep(t, 0.7, 0.25), tw.beamSweep(t, 0.7, 0.25), 1e-9)) { fails.push('cpp beam ' + i); break; }
  }
  ok('cpp_v200', n * 4);
}
if (has('pkg-rust/columns.wasm')) {
  const ex = await load2('pkg-rust/columns.wasm'); let n = 0;
  if (typeof ex.arch_profile !== 'function') fails.push('rust arch_profile missing');
  else for (let i = -2000; i <= 2000; i++, n++) {
    const u = i * 0.002;
    if (!near(ex.arch_profile(u, 4.0, 2.6), tw.archProfile(u, 4.0, 2.6), 1e-9)) { fails.push('rust arch ' + i); break; }
  }
  ok('rust_arch', n);
}
if (fails.length) { console.log('PARITY FAIL', fails[0]); process.exit(1); }
console.log('PARITY OK');
