// reel.js: the title, after the outer road. Pure.
// One opening lap of the outer corridor stays first (main.js still drives that lap).
// Then either a purposeful walk — face a goal, shoot only what is already ahead, no
// weaving — or a glide down a different long hall. A hall's path includes its corner,
// and follow() starts the turn before the post. A fall cuts to a different place.

export function steer(px, py, pa, gx, gy, foeAhead) {
  let da = Math.atan2(gy - py, gx - px) - pa;
  da = Math.atan2(Math.sin(da), Math.cos(da));
  const turn = Math.max(-1, Math.min(1, da * 2.4));
  const fwd = Math.abs(da) < 1.15 ? 1 : 0.2;
  return { turn, fwd, strafe: 0, fire: !!(foeAhead && Math.abs(da) < 0.45) };
}

// places: [{ id, x, y, gx, gy }]. salt changes which one, never the one just shown.
export function pick(places, last, salt) {
  if (!places || !places.length) return null;
  const n = places.length;
  let i = Math.abs(salt | 0) % n;
  if (n > 1 && places[i].id === last) i = (i + 1 + (Math.abs(salt | 0) % (n - 1))) % n;
  return places[i];
}

export function placesFrom(world) {
  const N = world.N, C = world.C, out = [], seen = new Set();
  const aim = { hades: [-1, 0.2], anabasis: [1, 0], olympus: [0, -1], agon: [1, 0], gutthiuda: [1, 0.15] };
  for (let y = 2; y < N - 2; y += 4) for (let x = 2; x < N - 2; x += 4) {
    const i = y * N + x;
    if (world.kind[i] !== 0 || !world.reach[i]) continue;
    if (world.water && world.water[i]) continue;
    const wi = world.work[i];
    const id = (world.works && world.works[wi] && world.works[wi].id) || String(wi);
    if (seen.has(id)) continue;
    seen.add(id);
    const dir = aim[id];
    let gx, gy;
    if (dir) { gx = x + 0.5 + dir[0] * 16; gy = y + 0.5 + dir[1] * 16; }
    else {
      const dx = C - x, dy = C - y, len = Math.hypot(dx, dy) || 1;
      gx = x + 0.5 + dx / len * 16; gy = y + 0.5 + dy / len * 16;
    }
    out.push({ id, x: x + 0.5, y: y + 0.5, gx, gy });
  }
  return out;
}

// A glide along a polyline. Position eases between posts. Heading starts turning
// before the post, so the end of a corridor is a smooth corner, not a snap or a reverse.
export function follow(pts, t) {
  const n = pts.length - 1;
  if (n < 1) return null;
  const u = Math.max(0, Math.min(n - 1e-4, t));
  const i = Math.floor(u), f = u - i;
  const e = f * f * (3 - 2 * f);
  const a = pts[i], b = pts[i + 1];
  const x = a[0] + (b[0] - a[0]) * e, y = a[1] + (b[1] - a[1]) * e;
  const h0 = Math.atan2(b[1] - a[1], b[0] - a[0]);
  let h = h0;
  const segLen = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const remain = (1 - f) * segLen;
  if (remain < 4 && i + 2 < pts.length) {
    const c = pts[i + 2];
    const h1 = Math.atan2(c[1] - b[1], c[0] - b[0]);
    const dh = Math.atan2(Math.sin(h1 - h0), Math.cos(h1 - h0));
    const k = 1 - remain / 4, s = k * k * (3 - 2 * k);
    h = h0 + dh * s;
  }
  return { x, y, a: h };
}

// Long halls that are not the opening outer road. Each one is a glide that, at its
// end, turns onto a joining hall when there is one, or eases around and back.
export function corridorsFrom(world, outerD) {
  const N = world.N, C = world.C, MIN = 36;
  const at = (x, y) => y * N + x;
  const open = (x, y) => {
    if (x < 2 || y < 2 || x >= N - 2 || y >= N - 2) return false;
    const i = at(x, y);
    if (world.kind[i] !== 0 || !world.reach[i]) return false;
    if (world.water && (world.water[i] === 4 || world.water[i] === 5)) return false;
    return true;
  };
  const onOuter = (x, y) => outerD > 0 && Math.abs(Math.max(Math.abs(x - C), Math.abs(y - C)) - outerD) < 2.2;
  const horiz = [], vert = [];
  for (let y = 2; y < N - 2; y++) {
    let x0 = -1;
    for (let x = 2; x <= N - 1; x++) {
      const ok = x < N - 2 && open(x, y);
      if (ok && x0 < 0) x0 = x;
      if (!ok && x0 >= 0) { if (x - x0 >= MIN) horiz.push({ horiz: true, x0, x1: x - 1, y }); x0 = -1; }
    }
  }
  for (let x = 2; x < N - 2; x++) {
    let y0 = -1;
    for (let y = 2; y <= N - 1; y++) {
      const ok = y < N - 2 && open(x, y);
      if (ok && y0 < 0) y0 = y;
      if (!ok && y0 >= 0) { if (y - y0 >= MIN) vert.push({ horiz: false, y0, y1: y - 1, x }); y0 = -1; }
    }
  }
  const outerish = (r) => {
    let n = 0, o = 0;
    if (r.horiz) for (let x = r.x0; x <= r.x1; x += 4) { n++; if (onOuter(x, r.y)) o++; }
    else for (let y = r.y0; y <= r.y1; y += 4) { n++; if (onOuter(r.x, y)) o++; }
    return n > 0 && o > n * 0.55;
  };
  const collapse = (runs, horizontal) => {
    const dead = new Set(), kept = [];
    const spanOf = (r) => horizontal ? r.x1 - r.x0 : r.y1 - r.y0;
    const a0 = (r) => horizontal ? r.x0 : r.y0, a1 = (r) => horizontal ? r.x1 : r.y1;
    const across = (r) => horizontal ? r.y : r.x;
    for (let i = 0; i < runs.length; i++) {
      if (dead.has(i)) continue;
      let best = runs[i], lo = across(best), hi = across(best);
      for (let j = i + 1; j < runs.length; j++) {
        if (dead.has(j)) continue;
        const b = runs[j];
        const p = across(b);
        const near = p >= lo - 12 && p <= hi + 12;
        const overlap = Math.min(a1(best), a1(b)) - Math.max(a0(best), a0(b));
        const shorter = Math.min(spanOf(best), spanOf(b));
        if (near && overlap > shorter * 0.6) {
          dead.add(j);
          if (p < lo) lo = p;
          if (p > hi) hi = p;
          if (spanOf(b) > spanOf(best)) best = b;
        }
      }
      kept.push(best);
    }
    return kept;
  };
  const H = collapse(horiz.filter((r) => !outerish(r)), true), V = collapse(vert.filter((r) => !outerish(r)), false);
  const key = (r) => (r.horiz ? 'h' + r.y + ':' + r.x0 : 'v' + r.x + ':' + r.y0);
  const used = new Set();
  const span = (r) => r.horiz ? r.x1 - r.x0 : r.y1 - r.y0;
  const out = [];
  const seeds = [...H, ...V].sort((a, b) => span(b) - span(a));
  for (const seed of seeds) {
    if (used.has(key(seed))) continue;
    const path = [];
    let run = seed, from = null;
    for (let leg = 0; leg < 4 && run; leg++) {
      used.add(key(run));
      let start, end;
      if (run.horiz) {
        const a = [run.x0 + 0.5, run.y + 0.5], b = [run.x1 + 0.5, run.y + 0.5];
        const right = !from || Math.hypot(b[0] - from[0], b[1] - from[1]) >= Math.hypot(a[0] - from[0], a[1] - from[1]);
        start = right ? a : b; end = right ? b : a;
      } else {
        const a = [run.x + 0.5, run.y0 + 0.5], b = [run.x + 0.5, run.y1 + 0.5];
        const down = !from || Math.hypot(b[0] - from[0], b[1] - from[1]) >= Math.hypot(a[0] - from[0], a[1] - from[1]);
        start = down ? a : b; end = down ? b : a;
      }
      if (!path.length) path.push(start);
      path.push(end);
      from = end;
      if (run.horiz) run = V.find((v) => !used.has(key(v)) && Math.abs(v.x + 0.5 - end[0]) < 4 && end[1] >= v.y0 - 1 && end[1] <= v.y1 + 1);
      else run = H.find((h) => !used.has(key(h)) && Math.abs(h.y + 0.5 - end[1]) < 4 && end[0] >= h.x0 - 1 && end[0] <= h.x1 + 1);
    }
    if (path.length < 3) {
      const a0 = path[0], b0 = path[path.length - 1];
      const dx = b0[0] - a0[0], dy = b0[1] - a0[1], len = Math.hypot(dx, dy) || 1;
      const fx = dx / len, fy = dy / len;
      const floorOpen = (p) => open(Math.floor(p[0]), Math.floor(p[1]));
      let bulge = null;
      for (const sign of [1, -1]) {
        const sx = -fy * sign * 2.2, sy = fx * sign * 2.2;
        const side = [b0[0] + fx * 2 + sx, b0[1] + fy * 2 + sy];
        const back = [b0[0] - fx * 5 + sx, b0[1] - fy * 5 + sy];
        const home = [a0[0] + sx, a0[1] + sy];
        if (floorOpen(side) && floorOpen(back) && floorOpen(home)) { bulge = [side, back, home]; break; }
      }
      if (!bulge) bulge = [[b0[0] + fx * 0.8, b0[1] + fy * 0.8], [b0[0] - fx * 2, b0[1] - fy * 2], [a0[0], a0[1]]];
      path.push(...bulge);
    }
    out.push({ id: 'hall-' + Math.round(path[0][0]) + '-' + Math.round(path[0][1]), kind: 'corridor', path });
    if (out.length >= 12) break;
  }
  const furn = world.furniture || {};
  if (furn.race) {
    const r = furn.race, yN = r.y0 + 1.2, yS = r.y1 - 1.2, mid = (yN + yS) / 2;
    out.unshift({ id: 'stadium', kind: 'corridor', path: [[r.x0, yN], [r.x1 - 3, yN], [r.x1, mid], [r.x1 - 3, yS], [r.x0, yS], [r.x0, yN]] });
  }
  if (furn.hippo) {
    const h = furn.hippo, cx = (h.x0 + h.x1) / 2, cy = (h.ymin + h.ymax) / 2, rx = (h.x1 - h.x0) * 0.32, ry = (h.ymax - h.ymin) * 0.38;
    const path = [];
    for (let k = 0; k <= 20; k++) { const a = k / 20 * Math.PI * 2; path.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
    out.unshift({ id: 'hippodrome', kind: 'corridor', path });
  }
  return out;
}

export function selfCheck() {
  const f = [];
  const s = steer(0, 0, 0, 10, 0, false);
  if (s.fwd < 0.9 || s.strafe !== 0 || Math.abs(s.turn) > 0.2) f.push('reel: a clear goal is walked, not weaved');
  const back = steer(0, 0, Math.PI, 10, 0, true);
  if (back.fwd > 0.5 || back.fire) f.push('reel: a goal behind is a turn, not a shot');
  const ahead = steer(0, 0, 0, 10, 0, true);
  if (!ahead.fire) f.push('reel: what is already ahead may be shot');
  const places = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  const again = pick(places, 'a', 0);
  if (!again || again.id === 'a') f.push('reel: the next place is a different one');
  if (pick([{ id: 'only' }], 'only', 3).id !== 'only') f.push('reel: a single place still plays');
  const corner = follow([[0, 0], [10, 0], [10, 10]], 0.92);
  if (!corner || corner.a < 0.25) f.push('reel: the end of a corridor starts the turn before the post');
  const early = follow([[0, 0], [10, 0], [10, 10]], 0.2);
  if (!early || Math.abs(early.a) > 0.05) f.push('reel: the middle of a corridor stays straight');
  const N = 80, C = 40, kind = new Uint8Array(N * N).fill(1), reach = new Uint8Array(N * N);
  const put = (x, y) => { const i = y * N + x; kind[i] = 0; reach[i] = 1; };
  for (let x = 10; x <= 70; x++) { put(x, 10); put(x, 70); }
  for (let y = 10; y <= 70; y++) { put(10, y); put(70, y); }
  for (let x = 8; x <= 60; x++) put(x, 24);
  for (let y = 24; y <= 60; y++) put(60, y);
  const halls = corridorsFrom({ N, C, kind, reach, water: null, furniture: {} }, 30);
  const kept = halls.find((h) => h.path.some((p) => Math.abs(p[1] - 24.5) < 1));
  if (!kept || kept.path.length < 3) f.push('reel: a different hall is kept, and it goes around its end');
  if (halls.some((h) => Math.abs(h.path[0][1] - 10.5) < 1 && Math.abs(h.path[1][1] - 10.5) < 1)) f.push('reel: the opening road is not a later variation');
  return f;
}
