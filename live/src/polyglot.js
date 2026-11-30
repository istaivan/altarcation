// polyglot.js: fail-soft loader for the polyitch modules. A module goes LIVE only after a boot-time parity gate
// against its JS twin (twins.js); then it is installed into twins.impl, which every consumer calls (v0.85: the
// grafts DRIVE the game: Rust lathes the columns, AssemblyScript counts the abacus, Go picks the narrator's line,
// D's compile-time table folds the pop-ups, Grain decides what a creature does, Odin moves the marble chips, C++
// times the falling capitals). Any failure (absent file, compile error, a differing value) leaves the twin in charge
// and says so in the trace. Nothing here can stop the game from booting. Only modules listed in modules.json are
// ever requested (no 404s).
import { makeKernel, makeRng, makeLyre, GRID_MAX, abacusRods, chargeScale, cycleIndex, columnRadius, heliosHit, gazeHits, archProfile, POPUP_TABLE, behave, tileRow, tilePack, planLine, mouthAdmit, chorosArbitrate, stepChips, fallTime, drumRoll, klepsydraLeft, wallDrop, diskosBounce, hopliteSlide, pendulumAngle, sawSweep, springLaunch, beamSweep, impl, validRow } from './twins.js';
import { BESTIARY } from './world.js';
window.akMark && window.akMark('polyglot.js');

export const pg = { live: {}, loaded: {}, ready: false };
const url = (p) => new URL('../polyitch/' + p, import.meta.url);
let built = null;

async function bytesOf(path) {
  if (built === null) { try { const r = await fetch(url('modules.json')); built = r.ok ? await r.json() : []; } catch (e) { built = []; } }
  if (!built.includes(path)) throw new Error('not built');
  const r = await fetch(url(path));
  if (!r.ok) throw new Error('missing ' + path);
  return r.arrayBuffer();
}
async function inst(path) {
  const { instance } = await WebAssembly.instantiate(await bytesOf(path), { env: { emscripten_notify_memory_growth: () => {} }, wasi_snapshot_preview1: { fd_write: () => 0, proc_exit: () => 0, fd_close: () => 0, fd_seek: () => 0 } });
  return instance.exports;
}
// Grain's host (polyitch grain.rs, solved for Rider 2.17): fd_write MUST report the bytes it wrote, and _start runs
// once before any export is touched; numbers cross tagged ((n << 1) | 1).
async function instGrain(path) {
  let ex = null;
  const fd_write = (fd, iovs, n, nwritten) => {
    const v = new DataView(ex.memory.buffer); let total = 0;
    for (let i = 0; i < n; i++) total += v.getUint32(iovs + i * 8 + 4, true);
    v.setUint32(nwritten, total, true); return 0;
  };
  const { instance } = await WebAssembly.instantiate(await bytesOf(path), { wasi_snapshot_preview1: { fd_write } });
  ex = instance.exports; ex._start();
  return ex;
}
async function attempt(name, path, gate, loader = inst) {
  try {
    const ex = await loader(path);
    const api = gate(ex);
    if (!api) throw new Error('parity gate failed');
    pg.live[name] = true; pg.loaded[name] = 'live';
    window.akMark && window.akMark(`polyglot ${name}: LIVE (${path})`);
    return api;
  } catch (e) {
    pg.live[name] = false; pg.loaded[name] = e.message === 'not built' ? 'not built (twin)' : String(e.message || e);
    window.akMark && window.akMark(`polyglot ${name}: twin (${pg.loaded[name]})`);
    return null;
  }
}

// C: the grid kernel (the same c/altar_kernel.c UBT compiles into the UE5 module)
function kernelGate(ex) {
  const mem = () => ex.memory.buffer;
  const cells = new Uint8Array(mem(), ex.ak_cells(), GRID_MAX * GRID_MAX);
  const out = () => new Float64Array(mem(), ex.ak_out(), 2);
  const api = {
    cells, setSize: (w, h) => ex.ak_set_size(w, h), lastCell: () => ex.ak_last_cell(),
    ray: (x, y, dx, dy, m) => ex.ak_ray(x, y, dx, dy, m),
    move: (x, y, dx, dy, r) => { ex.ak_move(x, y, dx, dy, r); const o = out(); return [o[0], o[1]]; },
    damage: (b, a, d, k) => ex.ak_damage(b, a, d, k),
    losOcclusion: (x0, y0, x1, y1) => ex.ak_los_occlusion(x0, y0, x1, y1),
    trapZone: (px, py, tx, ty, r) => ex.ak_trap_zone(px, py, tx, ty, r),
  };
  if (typeof ex.ak_los_occlusion !== 'function' || typeof ex.ak_trap_zone !== 'function') return null;
  const tw = makeKernel(), rng = makeRng(7);
  api.setSize(40, 40); tw.setSize(40, 40);
  for (let i = 0; i < GRID_MAX * GRID_MAX; i++) { const v = rng.float() < 0.22 ? 1 : 0; cells[i] = v; tw.cells[i] = v; }
  for (let i = 0; i < 3000; i++) {
    const x = 1 + rng.float() * 38, y = 1 + rng.float() * 38, a = rng.float() * 6.283;
    if (api.ray(x, y, Math.cos(a), Math.sin(a), 30) !== tw.ray(x, y, Math.cos(a), Math.sin(a), 30)) return null;
    const m1 = api.move(x, y, Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.3), m2 = tw.move(x, y, Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.3);
    if (m1[0] !== m2[0] || m1[1] !== m2[1]) return null;
    if (i < 400) {
      const x2 = 1 + rng.float() * 38, y2 = 1 + rng.float() * 38;
      if (api.losOcclusion(x, y, x2, y2) !== tw.losOcclusion(x, y, x2, y2)) return null;
      if (api.trapZone(x, y, x2, y2, 3.5) !== tw.trapZone(x, y, x2, y2, 3.5)) return null;
    }
  }
  for (let i = 0; i < 500; i++) { const b = 1 + rng.int(90), a = rng.int(99), d = rng.float() * 30, k = rng.int(2); if (api.damage(b, a, d, k) !== tw.damage(b, a, d, k)) return null; }
  cells.fill(0);
  return api;
}
function rngGate(ex) {
  ex.seed_set(404); const tw = makeRng(404);
  for (let i = 0; i < 2000; i++) if ((ex.seed_next() >>> 0) !== tw.next()) return null;
  return (seed) => { ex.seed_set(seed >>> 0); return { next: () => ex.seed_next() >>> 0, float() { return this.next() / 4294967296; }, int(n) { return this.next() % n; }, pick(a) { return a[this.next() % a.length]; } }; };
}
function lyreGate(ex) {
  const n = 128;
  const make = () => { ex.lyre_init(n); const u = new Float32Array(ex.memory.buffer, ex.lyre_u(), n); return { n, u, pluck: (i, a, w) => ex.lyre_pluck(i, a, w), step: (c2, d) => ex.lyre_step(c2, d) }; };
  const a = make(), b = makeLyre(n);
  for (let s = 0; s < 400; s++) { if (s % 90 === 0) { a.pluck(10 + s % 100, 6, 4); b.pluck(10 + s % 100, 6, 4); } a.step(0.25, 0.9965); b.step(0.25, 0.9965); }
  for (let i = 0; i < n; i++) if (a.u[i] !== b.u[i]) return null;
  return make;
}
// ── the seven that drive the game through impl ──
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const GATES = {
  rust_columns: ['pkg-rust/columns.wasm', (ex) => {
    for (let i = 0; i < 400; i++) { const h = i * 0.03, a = i * 0.29; if (!near(ex.column_radius(h, a), columnRadius(h, a), 1e-9)) return null; }
    if (typeof ex.helios_hit !== 'function' || typeof ex.gaze_hit !== 'function') return null;
    for (let i = 0; i < 80; i++) {
      const yaw = (i - 40) * 0.05, pitch = (i % 9) * 0.08 - 0.2, target = (i % 5) * 0.1, easy = i & 1;
      if (ex.helios_hit(yaw, pitch, target, easy) !== (heliosHit(yaw, pitch, target, !!easy) ? 1 : 0)) return null;
      const px = (i % 7) - 1, py = (i % 5) - 1, face = i * 0.2;
      if (ex.gaze_hit(px, py, 0, 0, face, 6, 0.4) !== (gazeHits(px, py, 0, 0, face, 6, 0.4) ? 1 : 0)) return null;
    }
    if (typeof ex.arch_profile === 'function') {
      for (let i = -10; i <= 10; i++) if (!near(ex.arch_profile(i * 0.2, 4.0, 2.5), archProfile(i * 0.2, 4.0, 2.5), 1e-9)) return null;
      impl.archProfile = (u, s, r) => ex.arch_profile(u, s, r);
    }
    impl.columnRadius = (h, a) => ex.column_radius(h, a);
    impl.heliosHit = (yaw, pitch, target, easy) => ex.helios_hit(yaw, pitch, target, easy ? 1 : 0) !== 0;
    impl.gazeHits = (px, py, wx, wy, face, distMax, halfArc) => ex.gaze_hit(px, py, wx, wy, face, distMax, halfArc) !== 0;
    return true;
  }],
  as_abacus: ['pkg-as/abacus.wasm', (ex) => {
    for (const s of [0, 7, 404, 123456, 9999999, 31415, 2000000]) { const t = abacusRods(s, 7); for (let k = 0; k < 7; k++) if (ex.abacus_rod(s, k) !== t[k]) return null; }
    if (typeof ex.charge_scale !== 'function' || typeof ex.cycle_index !== 'function') return null;
    for (let i = 0; i <= 20; i++) { const p = i / 20; if (Math.abs(ex.charge_scale(p) - chargeScale(p)) > 1e-9) return null; }
    for (let i = 0; i < 40; i++) { const t = i * 0.17; if (ex.cycle_index(t, 1.6, 5) !== cycleIndex(t, 1.6, 5)) return null; }
    impl.abacusRods = (score, rods) => { const o = new Uint8Array(rods), s = Math.max(0, Math.min(2147483647, Math.floor(score))); for (let k = 0; k < rods; k++) o[k] = ex.abacus_rod(s, k); return o; };
    impl.chargeScale = (p) => ex.charge_scale(p);
    impl.cycleIndex = (t, period, n) => ex.cycle_index(t, period, n);
    return true;
  }],
  go_planner: ['pkg-go/planner.wasm', (ex) => {
    const call = (now, busy, prio, last, cands, cool, r) => { const buf = new Float64Array(ex.memory.buffer, ex.plan_buf(), 256); const n = Math.min(256, cands.length); for (let i = 0; i < n; i++) buf[i] = cool[cands[i]] || 0; return ex.plan_line(now, busy, prio, n, cands.indexOf(last), r >>> 0); };
    const rng = makeRng(11);
    for (let i = 0; i < 2000; i++) {
      const n = 1 + rng.int(6), cands = Array.from({ length: n }, (_, k) => 'l' + k), cool = {}; for (const c of cands) if (rng.float() < 0.5) cool[c] = rng.float() * 20;
      const now = rng.float() * 20, busy = rng.float() * 20, prio = rng.int(4), last = rng.float() < 0.5 ? cands[rng.int(n)] : null, r = rng.next();
      if (call(now, busy, prio, last, cands, cool, r) !== planLine(now, busy, prio, last, cands, cool, (m) => r % m)) return null;
    }
    if (typeof ex.mouth_admit !== 'function') return null;
    for (let kind = 0; kind < 3; kind++) for (let bits = 0; bits < 64; bits++) {
      const heard = bits & 1, explaining = (bits >> 1) & 1, queued = (bits >> 2) & 1, same = (bits >> 3) & 1, other = (bits >> 4) & 1, wait = (bits >> 5) & 1 ? 4 : 0;
      const prio = bits % 5;
      if (ex.mouth_admit(kind, heard, explaining, queued, same, other, wait, prio) !== mouthAdmit(kind, heard, explaining, queued, same, other, wait, prio)) return null;
    }
    if (typeof ex.choros_arbitrate !== 'function') return null;
    for (let t = 1; t <= 6; t++) for (let ct = 0; ct <= 6; ct++) for (let m = 0; m < 16; m++) {
      const act = m & 1, exp = (m >> 1) & 1, dup = (m >> 2) & 1, co = (m >> 3) & 1;
      const qd = (t + ct) % 4, age = m === 15 ? 9000 : 500, ttl = 5000;
      if (ex.choros_arbitrate(t, ct, act, exp, qd, age, ttl, dup, co) !== chorosArbitrate(t, ct, act, exp, qd, age, ttl, dup, co)) return null;
    }
    impl.planLine = (now, busy, prio, last, cands, cool, rngInt) => call(now, busy, prio, last, cands, cool, rngInt(2147483647));
    impl.mouthAdmit = (kind, heard, explaining, queued, same, other, wait, prio) => ex.mouth_admit(kind | 0, heard | 0, explaining | 0, queued | 0, same | 0, other | 0, wait | 0, prio | 0);
    impl.chorosArbitrate = (t, ct, act, exp, qd, age, ttl, dup, co) => ex.choros_arbitrate(t | 0, ct | 0, act | 0, exp | 0, qd | 0, age | 0, ttl | 0, dup | 0, co | 0);
    return true;
  }],
  d_popup: ['pkg-d/popup.wasm', (ex) => {
    const t = new Float32Array(64);
    for (let i = 0; i < 64; i++) { t[i] = ex.popup_angle(i); if (!near(t[i], POPUP_TABLE[i], 1e-6)) return null; }
    impl.popupTable = t; return true;   // the compiler's table, not the twin's
  }],
  odin_chips: ['pkg-odin/chips.wasm', (ex) => {
    const NP = 600, f32 = () => new Float32Array(ex.memory.buffer, ex.chips_base(), NP * 7);
    const step = (px, py, pz, vx, vy, vz, life, n, dt) => {
      const m = f32(), F = [px, py, pz, vx, vy, vz, life];
      for (let f = 0; f < 7; f++) m.set(F[f].subarray(0, NP), f * NP);
      const alive = ex.chips_step(n, dt), m2 = f32();
      for (let f = 0; f < 7; f++) F[f].set(m2.subarray(f * NP, f * NP + NP));
      return alive;
    };
    const rng = makeRng(5), A = Array.from({ length: 7 }, () => new Float32Array(NP)), B = Array.from({ length: 7 }, () => new Float32Array(NP));
    for (let i = 0; i < NP; i++) for (let f = 0; f < 7; f++) { const v = f === 6 ? rng.float() * 2 - 0.3 : (rng.float() - 0.5) * 4; A[f][i] = v; B[f][i] = v; }
    for (let s = 0; s < 60; s++) { const a1 = step(...A, NP, 1 / 60), a2 = stepChips(...B, NP, 1 / 60); if (a1 !== a2) return null; }
    for (let f = 0; f < 7; f++) for (let i = 0; i < NP; i++) if (!near(A[f][i], B[f][i], 1e-3)) return null;
    impl.stepChips = step; return true;
  }],
  cpp_traps: ['pkg-cpp/traps.wasm', (ex) => {
    for (let i = 1; i < 200; i++) if (!near(ex.fall_time(i * 0.05, 9.81), fallTime(i * 0.05), 1e-12)) return null;
    const roll = (x, v, s, f, dt) => { ex.drum_roll(x, v, s, f, dt); const o = new Float64Array(ex.memory.buffer, ex.drum_out(), 2); return [o[0], o[1]]; };
    for (let i = 0; i < 200; i++) { const a = roll(i * 0.1, i % 7 - 3, (i % 9) * 0.05, 0.08, 1 / 60), b = drumRoll(i * 0.1, i % 7 - 3, (i % 9) * 0.05, 0.08, 1 / 60); if (!near(a[0], b[0], 1e-9) || !near(a[1], b[1], 1e-9)) return null; }
    for (let i = 0; i < 40; i++) {
      const e = i * 0.37, d = 3 + (i % 5), h = 2 + (i % 4);
      if (!near(ex.klepsydra_left(e, d), klepsydraLeft(e, d), 1e-12)) return null;
      if (!near(ex.wall_drop(e, h, 9.81), wallDrop(e, h), 1e-9)) return null;
    }
    if (typeof ex.diskos_bounce !== 'function' || typeof ex.hoplite_slide !== 'function' || typeof ex.motion_out !== 'function') return null;
    for (let i = 0; i < 40; i++) {
      const vx = (i % 9) - 4, vy = (i % 5) - 2, nx = (i % 3) - 1, ny = ((i + 1) % 3) - 1;
      ex.diskos_bounce(vx, vy, nx, ny);
      const o = new Float64Array(ex.memory.buffer, ex.motion_out(), 2), b = diskosBounce(vx, vy, nx, ny);
      if (!near(o[0], b.vx, 1e-9) || !near(o[1], b.vy, 1e-9)) return null;
      ex.hoplite_slide(vx, vy, nx, ny, 0.05, i & 1);
      const o2 = new Float64Array(ex.memory.buffer, ex.motion_out(), 2), h = hopliteSlide(vx, vy, nx, ny, 0.05, !!(i & 1));
      if (!near(o2[0], h.vx, 1e-9) || !near(o2[1], h.vy, 1e-9)) return null;
    }
    if (typeof ex.pendulum_angle === 'function' && typeof ex.saw_sweep === 'function' && typeof ex.spring_launch === 'function' && typeof ex.beam_sweep === 'function') {
      for (let i = 0; i < 40; i++) {
        const t = i * 0.19;
        if (!near(ex.pendulum_angle(t, 1.8, 0.9, 0.4), pendulumAngle(t, 1.8, 0.9, 0.4), 1e-9)) return null;
        if (!near(ex.saw_sweep(t, 2.4, 1.8), sawSweep(t, 2.4, 1.8), 1e-9)) return null;
        if (!near(ex.spring_launch(1.2, 85, 0.3 + i * 0.02), springLaunch(1.2, 85, 0.3 + i * 0.02), 1e-9)) return null;
        if (!near(ex.beam_sweep(t, 0.75, 0.5), beamSweep(t, 0.75, 0.5), 1e-9)) return null;
      }
      impl.pendulumAngle = (t, f, a, p) => ex.pendulum_angle(t, f, a, p);
      impl.sawSweep = (t, p, s) => ex.saw_sweep(t, p, s);
      impl.springLaunch = (m, k, c) => ex.spring_launch(m, k, c);
      impl.beamSweep = (t, s, p) => ex.beam_sweep(t, s, p);
    }
    impl.fallTime = (h, g = 9.81) => ex.fall_time(h, g); impl.drumRoll = roll;
    impl.klepsydraLeft = (e, d) => ex.klepsydra_left(e, d);
    impl.wallDrop = (e, h, g = 9.81) => ex.wall_drop(e, h, g);
    impl.diskosBounce = (vx, vy, nx, ny) => { ex.diskos_bounce(vx, vy, nx, ny); const o = new Float64Array(ex.memory.buffer, ex.motion_out(), 2); return { vx: o[0], vy: o[1] }; };
    impl.hopliteSlide = (vx, vy, wx, wy, dt, sprint) => { ex.hoplite_slide(vx, vy, wx, wy, dt, sprint ? 1 : 0); const o = new Float64Array(ex.memory.buffer, ex.motion_out(), 2); return { vx: o[0], vy: o[1] }; };
    return true;
  }],
};

// C# (.NET browser-wasm, v0.90): the bestiary register. The runtime boots in PARALLEL with everything else and is
// given 8 s; it never holds up the game. Gate: every row of the real register plus 3000 random rows, C# == twin.
// Then C# re-validates the whole register in one call (CountValid) and impl.validRow is C#'s.
async function loadCsharp() {
  if (built === null) { try { const r = await fetch(url('modules.json')); built = r.ok ? await r.json() : []; } catch (e) { built = []; } }
  if (!built.includes('pkg-csharp/dotnet.js')) throw new Error('not built');
  const { dotnet } = await import(url('pkg-csharp/dotnet.js').href);
  const rt = await dotnet.withConfig({ globalizationMode: 'invariant' }).create();
  const ex = await rt.getAssemblyExports(rt.getConfig().mainAssemblyName);
  return ex.Altarcation.Bestiary;
}
function csharpGate(B) {
  const row = (r) => B.ValidRowJs(r.ring, r.hp, r.speed, r.bite, r.armor) === validRow(r);
  for (const r of BESTIARY) if (!row(r)) return null;
  let s = 1234567;
  const rnd = (a, b) => { s = (s * 1103515245 + 12345) % 2147483648; return a + (s % (b - a + 1)); };
  for (let i = 0; i < 3000; i++) if (!row({ id: 'x', ring: rnd(-1, 6), hp: rnd(-2, 60), speed: rnd(-1, 5) * 0.75, bite: rnd(-1, 10), armor: rnd(-1, 101) })) return null;
  const packed = BESTIARY.flatMap((r) => [r.ring, r.hp, r.speed, r.bite, r.armor]);
  pg.registerValid = B.CountValid(packed) + ' / ' + BESTIARY.length;
  if (B.CountValid(packed) !== BESTIARY.filter(validRow).length) return null;
  impl.validRow = (r) => !!(r && r.id) && B.ValidRowJs(r.ring, r.hp, r.speed, r.bite, r.armor);
  return true;
}

export async function loadPolyglot(onProgress) {
  let n = 0;
  const step = () => { n++; if (onProgress) onProgress(Math.min(1, n / 12)); };
  const csharp = Promise.race([attempt('csharp_register', 'pkg-csharp/dotnet.js', csharpGate, loadCsharp),
    new Promise((res) => setTimeout(() => res(null), 8000))]).then((v) => { step(); return v; });
  const kernel = await attempt('c_kernel', 'pkg-clang/altar_kernel.wasm', kernelGate); step();
  const rng = await attempt('zig_seed', 'pkg-zig/seed.wasm', rngGate); step();
  const lyre = await attempt('wat_lyre', 'pkg-wat/lyre.wasm', lyreGate); step();
  for (const [name, [path, gate]] of Object.entries(GATES)) { await attempt(name, path, gate); step(); }
  // Grain: every state x every combination of the five senses, exact
  await attempt('grain_behave', 'pkg-grain/behave.wasm', (ex) => {
    const T = (n) => (n << 1) | 1, call = (st, a, b, c, d, e) => ex.behave(T(st), T(+a), T(+b), T(+c), T(+d), T(+e)) >> 1;
    for (let st = 0; st < 6; st++) for (let m = 0; m < 32; m++) { const f = [m & 1, m & 2, m & 4, m & 8, m & 16].map(Boolean); if (call(st, ...f) !== behave(st, ...f)) return null; }
    if (typeof ex.tile_step !== 'function') return null;
    const row = (t0, t1, t2, t3, n, i, hard) => ex.tile_step(T(t0), T(t1), T(t2), T(t3), T(n), T(i), T(hard)) >> 1;
    for (let n = 1; n <= 4; n++) for (let i = 0; i <= n; i++) for (let hard = 0; hard < 2; hard++) for (let v = 0; v < 27; v++) {
      const t = [v % 3, ((v / 3) | 0) % 3, ((v / 9) | 0) % 3, 0];
      if (row(t[0], t[1], t[2], t[3], n, i, hard) !== tilePack(tileRow(t[0], t[1], t[2], t[3], n, i, hard))) return null;
    }
    impl.behave = call;
    impl.tileRow = (t0, t1, t2, t3, n, i, hard) => { const p = row(t0, t1, t2, t3, n, i, hard); return [p & 3, (p >> 2) & 3, (p >> 4) & 3, (p >> 6) & 3]; };
    return true;
  }, instGrain); step();
  // Malbolge: the oracle at the ash altar. The VM runs oracle.mb; its whole output must be the twin's ORACLE ("404").
  let oracleSrc = null;
  try { const r = await fetch(url('pkg-malbolge/oracle.mb')); if (r.ok) oracleSrc = new Uint8Array(await r.arrayBuffer()); } catch (e) { /* twin */ }
  await attempt('malbolge_oracle', 'pkg-malbolge/vm.wasm', (ex) => {
    if (!oracleSrc) return null;
    new Uint8Array(ex.memory.buffer, ex.mb_src_ptr(), oracleSrc.length).set(oracleSrc);
    if (ex.mb_load(oracleSrc.length) !== 0) return null;
    ex.mb_run(100000);
    const out = String.fromCharCode(...new Uint8Array(ex.memory.buffer, ex.mb_out_ptr(), ex.mb_out_len()));
    if (out !== impl.oracle) return null;
    impl.oracle = out; pg.oracleSteps = ex.mb_steps(); return true;
  }); step();
  if (await csharp === null && !pg.loaded.csharp_register) pg.loaded.csharp_register = 'twin (the .NET runtime took over 8 s)';
  if (onProgress) onProgress(1);
  pg.ready = true;
  return { kernel: kernel || makeKernel(), rngFactory: rng || makeRng, lyreFactory: lyre || (() => Object.assign(makeLyre(128), { n: 128 })) };
}
