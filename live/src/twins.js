// JS twins: the authority every compiled polyitch module must match, byte for byte, at boot.
// Delete live/polyitch/ entirely and the game plays identically on these. Each twin names its compiled
// sibling and the job that language is best at. docs/POLYGLOT.md is the table.

// ── C (clang -> wasm; the same file UBT compiles into the UE5 module): c/altar_kernel.c ──────────────
// The grid kernel: a DDA ray through the tile grid (hitscan, sight lines), the circle-vs-grid slide that
// moves every body, and the damage arithmetic. The numbers the game is judged on live here only.
export const GRID_MAX = 352;   // v1.50: the Oikoumene is 352 x 352 (256 in v0.95, 180 in v0.80, 128 before)
export function makeKernel() {
  const cells = new Uint8Array(GRID_MAX * GRID_MAX);
  let W = 0, H = 0, lastCell = -1;
  const solid = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 1 : (cells[y * GRID_MAX + x] !== 0 ? 1 : 0);
  return {
    cells,
    setSize(w, h) { W = w; H = h; },
    lastCell() { return lastCell; },
    // distance along the unit direction (dx,dy) from (x,y) to the first solid cell, or maxd
    ray(x, y, dx, dy, maxd) {
      let mx = Math.floor(x), my = Math.floor(y);
      const ddx = dx === 0 ? 1e30 : Math.abs(1 / dx), ddy = dy === 0 ? 1e30 : Math.abs(1 / dy);
      const sx = dx < 0 ? -1 : 1, sy = dy < 0 ? -1 : 1;
      let tx = dx < 0 ? (x - mx) * ddx : (mx + 1 - x) * ddx;
      let ty = dy < 0 ? (y - my) * ddy : (my + 1 - y) * ddy;
      let t = 0;
      lastCell = -1;
      for (let i = 0; i < 512; i++) {
        if (tx < ty) { t = tx; tx += ddx; mx += sx; } else { t = ty; ty += ddy; my += sy; }
        if (t > maxd) return maxd;
        if (solid(mx, my)) { lastCell = (mx >= 0 && my >= 0 && mx < W && my < H) ? my * GRID_MAX + mx : -1; return t; }
      }
      return maxd;
    },
    // slide a circle of radius r from (x,y) by (dx,dy); axis-separated, Wolfenstein style. Returns [x, y].
    move(x, y, dx, dy, r) {
      let nx = x + dx;
      if (solid(Math.floor(nx + (dx > 0 ? r : -r)), Math.floor(y - r * 0.7)) || solid(Math.floor(nx + (dx > 0 ? r : -r)), Math.floor(y + r * 0.7))) nx = x;
      let ny = y + dy;
      if (solid(Math.floor(nx - r * 0.7), Math.floor(ny + (dy > 0 ? r : -r))) || solid(Math.floor(nx + r * 0.7), Math.floor(ny + (dy > 0 ? r : -r)))) ny = y;
      return [nx, ny];
    },
    // integer damage: base scaled by distance falloff and the target's stoniness (armour 0..100)
    damage(base, armor, dist, kind) {
      const fall = kind === 1 ? 1 : Math.max(0.35, 1 - dist / 24);
      const v = Math.floor(base * fall * (100 - armor) / 100 + 0.5);
      return v < 1 ? 1 : v;
    },
    // v2.00 CHOROS acoustic wall-occlusion count along segment (0..8)
    losOcclusion(x0, y0, x1, y1) {
      let walls = 0, lastIdx = -1;
      for (let i = 1; i <= 15; i++) {
        const t = i / 16;
        const cx = Math.floor(x0 + (x1 - x0) * t);
        const cy = Math.floor(y0 + (y1 - y0) * t);
        const idx = cy * GRID_MAX + cx;
        if (idx !== lastIdx) {
          lastIdx = idx;
          if (solid(cx, cy)) {
            walls++;
            if (walls >= 8) return 8;
          }
        }
      }
      return walls;
    },
    // v2.00 3D trap proximity containment
    trapZone(px, py, tx, ty, rad) {
      const dx = px - tx, dy = py - ty;
      return (dx * dx + dy * dy <= rad * rad) ? 1 : 0;
    },
  };
}

// ── Zig: zig/seed.zig ── the seed stream (mulberry32). Every world, puzzle and trap placement draws from it.
export function makeRng(seed) {
  let s = seed >>> 0;
  return {
    next() {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return (t ^ (t >>> 14)) >>> 0;
    },
    float() { return this.next() / 4294967296; },
    int(n) { return this.next() % n; },
    pick(a) { return a[this.next() % a.length]; },
  };
}

// ── WAT (hand-written): kernels/lyre.wat ── the Lyre-String Pluck: a damped 1-D wave equation with fixed
// ends. The copyright line rides it: pulses travel, reflect inverted at the ends, and cross. f32 throughout.
export function makeLyre(n) {
  const u = new Float32Array(n), p = new Float32Array(n), q = new Float32Array(n);
  const f = Math.fround;
  return {
    u,
    pluck(i, amp, width) {
      const A = f(amp), Wd = f(width);   // the WAT takes f32 params: round them the same way
      i |= 0;
      for (let k = 1; k < n - 1; k++) {
        const d = Math.abs(k - i);
        if (d < Wd) u[k] = f(u[k] + f(A * f(1 - f(d / Wd))));
      }
    },
    step(c2, damp) {
      const C2 = f(c2), D = f(damp);   // f32 params in the WAT; 0.9965 as a double is not 0.9965 as an f32
      for (let k = 1; k < n - 1; k++) {
        const lap = f(f(u[k - 1] + u[k + 1]) - f(2 * u[k]));
        q[k] = f(f(f(f(2 * u[k]) - p[k]) + f(C2 * lap)) * D);
      }
      q[0] = 0; q[n - 1] = 0;
      p.set(u); u.set(q);
    },
  };
}

// ── Rust: rust/src/lib.rs ── Doric column geometry from the excavation measurements (Curtius & Adler):
// the shaft's radius at height h with entasis, and the 20 arrises of the flutes. Returns radius in metres.
export const DORIC = { height: 10.43, rBottom: 1.105, rTop: 0.86, entasis: 0.018, flutes: 20 };
export function columnRadius(h, angle) {
  const t = Math.min(1, Math.max(0, h / DORIC.height));
  const straight = DORIC.rBottom + (DORIC.rTop - DORIC.rBottom) * t;
  const swell = DORIC.entasis * Math.sin(Math.PI * Math.min(1, t * 1.15));
  const flute = 1 - 0.035 * Math.pow(Math.abs(Math.cos(angle * DORIC.flutes / 2)), 0.6);
  return (straight + swell) * flute;
}
// Aim. The sun rite and the turning head are angles, the same kind of measure as a column's arris.
export function heliosHit(yaw, pitch, targetYaw, easy) {
  const ad = Math.atan2(Math.sin(yaw - targetYaw), Math.cos(yaw - targetYaw));
  const yawOk = Math.abs(ad) < (easy ? 0.7 : 0.22);
  const pitchOk = easy ? Math.abs(pitch) < 0.5 : (pitch > 0.05 && pitch < 0.4);
  return yawOk && pitchOk;
}
export function gazeHits(px, py, wx, wy, face, distMax, halfArc) {
  const dx = px - wx, dy = py - wy;
  const d = Math.hypot(dx, dy);
  if (d > distMax || d < 0.35) return false;
  const ang = Math.atan2(dy, dx);
  const ad = Math.atan2(Math.sin(ang - face), Math.cos(ang - face));
  return Math.abs(ad) < halfArc;
}
// v2.00 3D architectural arch/stupa dome profile (rust/src/lib.rs arch_profile)
export function archProfile(u, span, rise) {
  if (!(span > 0) || !(rise > 0)) return 0;
  const t = Math.max(-1, Math.min(1, u / (span * 0.5)));
  const r2 = 1 - t * t;
  return r2 <= 0 ? 0 : rise * Math.sqrt(r2);
}

// ── AssemblyScript: assembly/index.ts ── the Salamis abacus: a score as beads on rods (no digits on the
// glass). Rod k counts 10^k; a rod shows up to 4 lower beads and 1 upper bead (5), like the tablet.
export function abacusRods(score, rods) {
  const out = new Uint8Array(rods);
  let s = Math.max(0, Math.floor(score));
  for (let k = 0; k < rods; k++) { out[k] = s % 10; s = Math.floor(s / 10); }
  return out;
}
// The sling's held whirl, and which band of a cycling picture is showing. Small typed math, beside the beads.
export function chargeScale(power) {
  const p = Math.max(0, Math.min(1, power || 0));
  if (p < 0.12) return 1;
  return 1 + p * 0.9;
}
export function cycleIndex(t, period, n) {
  if (period <= 0 || n <= 0) return 0;
  const x = ((t % period) + period) % period;
  return Math.floor(x / period * n) % n;
}

// ── Go (TinyGo): go/main.go ── the narrator's sentence planner (Gauntlet, 1986): which line to say for an
// event, given priority, per-line cooldown and what was said last. Returns the index into candidates or -1.
export function planLine(now, busyUntil, priority, lastSaid, candidates, cooldowns, rngInt) {
  if (now < busyUntil && priority < 2) return -1;
  const fresh = [];
  for (let i = 0; i < candidates.length; i++) if ((cooldowns[candidates[i]] || 0) <= now && candidates[i] !== lastSaid) fresh.push(i);
  if (!fresh.length) return priority >= 2 && candidates.length ? 0 : -1;
  return fresh[rngInt(fresh.length)];
}
// One mouth. kind 0 = a lesson, 1 = a knock, 2 = a hero's name. Flags are 0 or 1.
// The packed word is what the module returns: bit 0 queue, bit 1 lesson, bit 2 cut the hero, priority in the high byte.
export function mouthAdmit(kind, heard, explaining, queued, sameHero, otherHero, lifeWaiting, priority) {
  const pack = (action, explain, cut, prio) => (action ? 1 : 0) | (explain ? 2 : 0) | (cut ? 4 : 0) | ((prio | 0) << 8);
  if (kind === 2) {
    if (otherHero) return pack(1, 1, 1, 5);
    if (sameHero || (heard && (explaining || queued))) return pack(0, 1, 0, 5);
    return pack(1, 1, 0, 5);
  }
  if (kind === 0 && heard && (explaining || queued)) return pack(0, 1, 0, 5);
  if (kind === 0) return pack(1, 1, 0, 5);
  if (lifeWaiting >= 4 && priority < 3) return pack(0, 0, 0, priority | 0);
  return pack(1, 0, 0, priority | 0);
}
export function unpackAdmit(bits) {
  return { action: (bits & 1) ? 'queue' : 'drop', explain: !!(bits & 2), cutHero: !!(bits & 4), priority: bits >> 8 };
}
// v2.00 CHOROS 6-tier vocal flow arbiter (go/main.go choros_arbitrate)
export function chorosArbitrate(tier, curTier, active, explaining, qDepth, ageMs, ttlMs, isDupe, isCoalesce) {
  const verdict = (action, duck, cancel, earcon) => (action & 3) | ((duck & 1) << 2) | ((cancel & 1) << 3) | ((earcon & 3) << 4);
  if (ttlMs > 0 && ageMs > ttlMs) return verdict(0, 0, 0, 0);
  if (isDupe && tier < 6) return verdict(0, 0, 0, 0);
  const duck = tier >= 3 ? 1 : 0;
  const cancel = (tier >= 2 && curTier === 1) ? 1 : 0;
  const earcon = tier === 3 ? 1 : tier === 4 ? 2 : tier === 5 ? 3 : 0;
  if (tier <= 1) return (active || qDepth > 0) ? verdict(0, 0, 0, 0) : verdict(1, 0, 0, 0);
  if (tier >= 6) return verdict(2, 1, cancel, 0);
  if (tier === 5) return (active && curTier <= 2) ? verdict(2, duck, cancel, earcon) : verdict(1, duck, cancel, earcon);
  if (tier === 4 || tier === 3) {
    if (active && curTier === 1) return verdict(2, duck, cancel, earcon);
    if (isCoalesce) return verdict(3, duck, cancel, earcon);
    return verdict(1, duck, cancel, earcon);
  }
  if ((explaining && qDepth >= 2) || qDepth >= 3) return verdict(0, 0, 0, 0);
  if (active && curTier === 1) return verdict(2, 0, cancel, 0);
  return verdict(1, 0, cancel, 0);
}
export function unpackChoros(bits) {
  const acts = ['drop', 'queue', 'preempt', 'replace'];
  return { action: acts[bits & 3], duckRoom: !!((bits >> 2) & 1), cancelRecital: !!((bits >> 3) & 1), earcon: (bits >> 4) & 3 };
}

// ── D (ldc2 -betterC, CTFE): d/popup.d ── the pop-up-book fold curve, baked at COMPILE time into a table:
// a card folds up past vertical, overshoots, and settles (a paper hinge). 64 entries, angle in radians.
export const POPUP_TABLE = (() => {
  const t = new Float32Array(64);
  for (let i = 0; i < 64; i++) {
    const x = i / 63;
    const settle = 1 - Math.exp(-6 * x) * Math.cos(9 * x);
    t[i] = Math.fround((Math.PI / 2) * settle);
  }
  return t;
})();

// ── Grain: grain/behave.gr ── a creature's behaviour as an exhaustive state machine (ADTs, every case
// matched): Dormant -> Waking -> Hunting <-> Striking, Pained, Petrified. Inputs are flags; output a state.
export const ST = { DORMANT: 0, WAKING: 1, HUNTING: 2, STRIKING: 3, PAINED: 4, PETRIFIED: 5 };
export function behave(state, sees, near, hurt, dead, folded) {
  if (dead) return ST.PETRIFIED;
  switch (state) {
    case ST.DORMANT: return sees ? ST.WAKING : ST.DORMANT;
    case ST.WAKING: return folded ? ST.HUNTING : ST.WAKING;
    case ST.HUNTING: return hurt ? ST.PAINED : (near ? ST.STRIKING : ST.HUNTING);
    case ST.STRIKING: return hurt ? ST.PAINED : (near ? ST.STRIKING : ST.HUNTING);
    case ST.PAINED: return hurt ? ST.PAINED : ST.HUNTING;
    case ST.PETRIFIED: return ST.PETRIFIED;
    default: return ST.DORMANT;
  }
}
// Knossos diamonds: four tiles in one word (2 bits each). Hard steps this tile and the next, and does not wrap.
export function tileRow(t0, t1, t2, t3, n, i, hard) {
  const t = [t0 | 0, t1 | 0, t2 | 0, t3 | 0];
  const bump = (v) => (v === 2 ? 0 : (v + 1) % 3);
  if (i < 0 || i >= n) return t;
  const hit = (k) => k === i || (hard && k === i + 1 && i + 1 < n);
  for (let k = 0; k < 4; k++) if (k < n && hit(k)) t[k] = bump(t[k]);
  return t;
}
export function tilePack(t) { return (t[0] | 0) + (t[1] | 0) * 4 + (t[2] | 0) * 16 + (t[3] | 0) * 64; }

// ── Odin (#soa): odin/chips.odin ── marble chips and dust, struct-of-arrays, integrated in one pass.
export function stepChips(px, py, pz, vx, vy, vz, life, n, dt) {
  let alive = 0;
  for (let i = 0; i < n; i++) {
    if (life[i] <= 0) continue;
    vy[i] -= 9.8 * dt;
    px[i] += vx[i] * dt; py[i] += vy[i] * dt; pz[i] += vz[i] * dt;
    if (py[i] < 0.02) { py[i] = 0.02; vy[i] *= -0.3; vx[i] *= 0.6; vz[i] *= 0.6; }
    life[i] -= dt;
    alive++;
  }
  return alive;
}

// ── C++ (emcc): cpp/traps.cpp ── Wile E. Coyote ballistics: a dropped Doric capital or a released column
// drum, integrated with gravity and a bounce; returns the impact time in seconds for a fall height.
export function fallTime(height, g = 9.81) { return Math.sqrt(2 * height / g); }
export function drumRoll(x, v, slope, friction, dt) {
  const a = 9.81 * Math.sin(slope) - friction * Math.sign(v || 1) * 9.81 * Math.cos(slope);
  const nv = Math.max(0, v + a * dt);
  return [x + nv * dt, nv];
}
// The klepsydra: water still in the jar (1 full, 0 empty). The falling trap wall: metres dropped under gravity.
export function klepsydraLeft(elapsed, duration) {
  if (!(duration > 0)) return 0;
  const f = 1 - elapsed / duration;
  return f < 0 ? 0 : f > 1 ? 1 : f;
}
export function wallDrop(elapsed, height, g = 9.81) {
  if (!(height > 0) || !(g > 0) || !(elapsed > 0)) return 0;
  const dist = 0.5 * g * elapsed * elapsed;
  return dist < height ? dist : height;
}
// The diskos off marble, and the hoplite's coast. Same motion module as the drum and the klepsydra.
export function diskosBounce(vx, vy, nx, ny) {
  const m = Math.hypot(nx, ny) || 1;
  nx /= m; ny /= m;
  const dot = vx * nx + vy * ny;
  return { vx: vx - 2 * dot * nx, vy: vy - 2 * dot * ny };
}
export function hopliteSlide(vx, vy, wx, wy, dt, sprint) {
  const accel = sprint ? 8.5 : 15;
  const drag = sprint ? 1.5 : 5.5;
  let nx, ny;
  if (wx === 0 && wy === 0) {
    const d = Math.max(0, 1 - drag * dt);
    nx = vx * d; ny = vy * d;
    if (Math.hypot(nx, ny) < 0.08) { nx = 0; ny = 0; }
  } else {
    const k = Math.min(1, accel * dt);
    nx = vx + (wx - vx) * k;
    ny = vy + (wy - vy) * k;
  }
  return { vx: nx, vy: ny };
}
// v2.00 32-trap 3D mechanical physics (cpp/traps.cpp)
export function pendulumAngle(t, freq, amp, phase) { return amp * Math.sin(t * freq + phase); }
export function sawSweep(t, period, span) {
  if (!(period > 0)) return 0;
  let u = (t % period) / period;
  if (u < 0) u += 1;
  const tri = u < 0.5 ? (u * 4 - 1) : (3 - u * 4);
  return tri * span;
}
export function springLaunch(mass, k, compression) {
  if (!(mass > 0) || !(k > 0) || !(compression > 0)) return 0;
  const v = Math.sqrt(k / mass) * compression;
  return v > 18 ? 18 : v;
}
export function beamSweep(t, speed, phase) {
  const tau = 6.283185307179586;
  let a = (t * speed + phase) % tau;
  if (a < 0) a += tau;
  return a;
}

// ── C# (.NET browser Wasm): csharp/Bestiary.cs ── the register: every creature's numbers in one schema.
// The table itself lives in world.js (BESTIARY); this twin validates a row against the schema.
export function validRow(r) {
  return !!(r && r.id && r.ring >= 0 && r.ring <= 8 && r.hp > 0 && r.speed > 0 && r.bite >= 0 && r.armor >= 0 && r.armor < 100);   // v0.95: rings 6-8 are the realms
}

// ── Malbolge: kernels/oracle.mb ── the oracle at the ash altar of Zeus: an inscrutable program whose output
// is the omen. Its whole output is the year, 404 (BCE), which seeds the attract-mode demo run.
export const ORACLE = '404';

// ── v0.85: the live implementations. Every consumer calls impl.*, never a twin by name; live/src/polyglot.js swaps a
//    compiled module in ONLY after its boot parity gate passes (the visual rule: a graft must be seen to count). ──
export const impl = {
  columnRadius, heliosHit, gazeHits, archProfile, abacusRods, chargeScale, cycleIndex, planLine, mouthAdmit, chorosArbitrate, popupTable: POPUP_TABLE,
  behave, tileRow, stepChips, fallTime, drumRoll, klepsydraLeft, wallDrop, diskosBounce, hopliteSlide, pendulumAngle, sawSweep, springLaunch, beamSweep, oracle: ORACLE, validRow,
};
