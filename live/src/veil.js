// veil.js: what the tablet and the round map may show, and which stone yields to which tool.
// Pure numbers. No Three.js. The course itself is carved in world.js. selfCheck() is the gate.
// A person lends the glass. The scry is found. The plan is found. Nothing here is a word on the glass.

export const DOT = {
  friend: '#3d9a4a',
  foe: '#c4382a',
  door: 'rgba(239,227,198,0.85)',
  key: '#ffd76a',
  seam: '#c47a45',
  ring: '#d5e6f2',
  mouth: '#e6c56a',
  cache: '#f7f1e4',
};

export function senseRadius(p) {
  if (!p) return 0;
  if (p.plan) return 14;
  if (p.scry) return 9;
  if (p.glass) return 5;
  return 0;
}

export function radarReach(p) {
  if (!p) return 18;
  if (p.plan) return 40;
  if (p.scry) return 28;
  return 18;
}

// Walked cells stay. A larger radius is remembered by the caller. A solved ring, or a plan of a
// work already entered, draws even where the feet have not been.
export function cellShown(seen, n, x, y, px, py, work, ring, p) {
  if (x < 0 || y < 0 || x >= n || y >= n) return false;
  if (seen && seen[y * n + x]) return true;
  const dx = x + 0.5 - px, dy = y + 0.5 - py, r = senseRadius(p);
  if (r > 0 && dx * dx + dy * dy <= r * r) return true;
  if (p && p.plan && p.metWork && p.metWork.has(work)) return true;
  if (p && p.knownRings && p.knownRings.has(ring)) return true;
  return false;
}

export function showFriendDot(p, onTablet) {
  if (!onTablet) return true;
  return !!(p && (p.glass || p.scry || p.plan));
}

export function seamVisible(tool, p) {
  if (!p) return false;
  if (p.plan) return true;
  if (tool === 'hand') return !!p.glass;
  return !!p.scry;
}

export function seamOpens(tool, have) {
  if (!have) return false;
  if (tool === 'hand') return !!have.glass;
  if (tool === 'pitch') return !!have.pitch;
  if (tool === 'diskos') return !!have.diskos;
  if (tool === 'bolt') return !!have.bolt;
  if (tool === 'sprint') return !!have.run;
  if (tool === 'club') return !!have.club;
  if (tool === 'shot') return !!have.shot;
  return false;
}

// The boat-hook takes a ring you are looking at, across a gap, within eight cells.
export function hookPull(px, py, pa, ring, haveHook, maxDist = 8) {
  if (!haveHook || !ring) return null;
  const dx = ring.x + 0.5 - px, dy = ring.y + 0.5 - py;
  const dist = Math.hypot(dx, dy);
  if (dist < 1.2 || dist > maxDist) return null;
  const ang = Math.atan2(dy, dx);
  const diff = Math.atan2(Math.sin(ang - pa), Math.cos(ang - pa));
  if (Math.abs(diff) > 0.5) return null;
  return { x: ring.x + 0.5, y: ring.y + 0.5 };
}

// Twin mouths. Asleep until the scry. Stepping out keeps a shove along the far heading.
export function mouthHop(mouths, x, y, awake) {
  if (!awake || !mouths) return null;
  const ix = Math.floor(x), iy = Math.floor(y);
  for (const m of mouths) {
    if (m.ax === ix && m.ay === iy) return { x: m.bx + 0.5, y: m.by + 0.5, vx: m.bvx || 0, vy: m.bvy || 1 };
    if (m.bx === ix && m.by === iy) return { x: m.ax + 0.5, y: m.ay + 0.5, vx: m.avx || 0, vy: m.avy || -1 };
  }
  return null;
}

// A slab that stands, then lifts. Shut for the first part of the beat, open for the rest.
export function slabOpen(t, period = 2.6) {
  const u = ((t % period) + period) % period / period;
  return u > 0.38;
}

// The carved course, checked against the world makeWorld already returned. No second grid.
export function worldCheck(world, K, people) {
  const f = [];
  if (!world || !world.veil || !K) { f.push('no veil'); return f; }
  const { veil, kind, reach, at, entities } = world;
  const o = veil.ox || 0;   // v1.50: the course moved with the centre (world.js ox = C - 90)
  if (veil.seams.length < 8) f.push('veil seams');
  if (kind[at(o + 178, o + 116)] !== K.DOOR) f.push('gate');
  const gate = veil.seams.find((s) => s.x === o + 178 && s.y === o + 116);
  if (!gate || gate.tool !== 'hand') f.push('gate tool');
  for (let y = o + 200; y <= o + 203; y++) for (let x = o + 179; x <= o + 181; x++) {
    if (kind[at(x, y)] !== K.FLOOR) f.push('mouth floor ' + x + ',' + y);
    if (reach[at(x, y)]) f.push('mouth reached on foot ' + x + ',' + y);
  }
  for (let y = o + 116; y <= o + 153; y++) {
    if (y !== o + 116 && kind[at(o + 178, y)] !== K.WALL) f.push('west leak ' + y);
    if (kind[at(o + 183, y)] !== K.WALL) f.push('east leak ' + y);
  }
  if (kind[at(o + 179, o + 146)] !== K.WALL || kind[at(o + 182, o + 146)] !== K.WALL) f.push('slab bypass');
  const works = new Set((people || []).map((p) => p.work));
  for (const id of works) {
    if (!entities.some((e) => e.type === 'npc' && e.work === id)) f.push('no person in ' + id);
  }
  if (!entities.some((e) => e.type === 'npc' && e.id === 'guide' && e.x > o + 179 && e.x < o + 183 && e.y > o + 116 && e.y < o + 122)) f.push('course guide');
  // v1.50 the second wing: its mouth from the shaft's last hall, a club seam, a bridge over the dark
  if (!veil.mouths.some((m) => m.ax === o + 179 && m.ay === o + 153)) f.push('second wing mouth');
  if (!veil.seams.some((s) => s.tool === 'club')) f.push('second wing club seam');
  if (!veil.bridges || !veil.bridges.length || !veil.bridges[0].cells.length) f.push('second wing bridge');
  return f;
}

export function selfCheck() {
  const f = [];
  if (senseRadius({}) !== 0 || senseRadius({ glass: true }) !== 5 || senseRadius({ scry: true }) !== 9 || senseRadius({ plan: true }) !== 14) f.push('sense radius');
  if (radarReach({ scry: true }) !== 28 || radarReach({ plan: true }) !== 40) f.push('radar reach');
  const seen = new Uint8Array(64 * 64);
  seen[1 * 64 + 1] = 1;
  if (!cellShown(seen, 64, 1, 1, 40, 40, 0, 0, {})) f.push('walked cell stays');
  if (cellShown(seen, 64, 4, 4, 40, 40, 0, 0, {})) f.push('fog hides an unwalked cell');
  if (!cellShown(seen, 64, 40, 40, 40, 40, 3, 1, { glass: true })) f.push('glass should show the cell underfoot');
  const met = new Set([3]);
  if (!cellShown(seen, 64, 2, 2, 40, 40, 3, 1, { plan: true, metWork: met })) f.push('plan should show a visited work');
  if (cellShown(seen, 64, 2, 2, 40, 40, 4, 1, { plan: true, metWork: met })) f.push('plan should not show a work never entered');
  const rings = new Set([2]);
  if (!cellShown(seen, 64, 2, 2, 40, 40, 9, 2, { knownRings: rings })) f.push('a solved ring should remember itself');
  if (!showFriendDot({}, false) || showFriendDot({}, true) || !showFriendDot({ glass: true }, true)) f.push('green dots');
  if (!seamVisible('hand', { glass: true }) || seamVisible('pitch', { glass: true }) || !seamVisible('pitch', { scry: true })) f.push('seam visibility');
  if (seamOpens('hand', {}) || !seamOpens('hand', { glass: true }) || seamOpens('pitch', { glass: true }) || !seamOpens('pitch', { pitch: true })) f.push('seam tool');
  if (!seamOpens('diskos', { diskos: true }) || !seamOpens('bolt', { bolt: true }) || !seamOpens('sprint', { run: true }) || !seamOpens('shot', { shot: true }) || !seamOpens('club', { club: true }) || seamOpens('club', { run: true })) f.push('seam tools');
  const land = hookPull(0.5, 0.5, Math.PI / 2, { x: 0, y: 4 }, true);
  if (!land || land.y < 4) f.push('hook should take a ring to the south');
  if (hookPull(0.5, 0.5, 0, { x: 0, y: 4 }, true)) f.push('hook should refuse a ring you are not facing');
  if (hookPull(0.5, 0.5, Math.PI / 2, { x: 0, y: 4 }, false)) f.push('hook without the tool');
  const hop = mouthHop([{ ax: 1, ay: 1, bx: 8, by: 8, bvx: 0, bvy: 1 }], 1.2, 1.2, true);
  if (!hop || hop.x < 8 || hop.vy !== 1) f.push('mouth');
  if (mouthHop([{ ax: 1, ay: 1, bx: 8, by: 8 }], 1.2, 1.2, false)) f.push('mouth should sleep until the scry');
  if (slabOpen(0, 2.6) || !slabOpen(2, 2.6)) f.push('slab beat');
  return f;
}
