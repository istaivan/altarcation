// verticals.js (v1.50): what moves you UP into the sky and DOWN into Hades, and back. Douglas, 2026-11-05: "get its
// levels into the verticals too: up into the sky, down into Hades (Charon etc)", "inspired by Kid Icarus to a great
// degree". Each Kid Icarus mechanic is re-told by an ancient source (docs/INSPIRATIONS.md); nothing of those games is
// used. This game has no jump: height never stops a foot, only walls and the chasm do, so every vertical here is a
// gap crossed by something: a cloud, a stone that crumbles, a wind, a boat.
//   Olympus: clouds that ferry you between islands; stones that crumble under you; Aeolus' winds that throw you up;
//            the talaria that catch one fall; the two jars at Zeus' door (Iliad 24.527), one of them Pandora's.
//   Hades:   Charon's boat for an obol; the Ker who walks the ledges of the climb out (arcade.js think); Sisyphus'
//            stone; Tantalus' fruit; Ixion's wheel; the thrones of Hades and Persephone.
//   The games ground: the race in armour (the hoplitodromos: the games ground's deed), the chariot race and the
//            Taraxippos, the horse-frightener at the far turn (Pausanias 6.20.15-19).
//   Okeanos and the dark are falls like the chasm: hauled back, hurt.
// The rules are pure numbers below (selfCheck); the meshes are plain three.js shapes, no picture borrowed.
import * as THREE from 'three';
import { CELL, N, REALMS } from './world.js';
window.akMark && window.akMark('verticals.js');

// a cloud's place on its run: a smooth there-and-back, k in 0..1
export function cloudPhase(t, period) { const u = ((t % period) + period) % period / period; return (1 - Math.cos(u * Math.PI * 2)) / 2; }
// a wind's throw: a straight line on the ground, an arc in the air (peak 6 m over the straight line)
export function launchAt(k, h0, h1) { const q = Math.max(0, Math.min(1, k)); return h0 + (h1 - h0) * q + 24 * q * (1 - q); }
// a crumbling stone: whole until stood on, cracking for a second, gone for five, then whole again
export const CRACK_S = 1.0, GONE_S = 5.0;
export function stoneState(stoodAt, now) {
  if (stoodAt == null) return 'whole';
  const d = now - stoodAt;
  return d < CRACK_S ? 'cracking' : d < CRACK_S + GONE_S ? 'gone' : 'whole';
}
// the race in armour: a diaulos (to the far post and back) against the water
export function raceStep(r, x, now) {
  if (!r.running) return r;
  if (now - r.t0 > r.secs) return { ...r, running: false, result: 'lost' };
  if (!r.turned && x >= r.x1) return { ...r, turned: true, result: 'turned' };
  if (r.turned && x <= r.x0 + 0.5) return { ...r, running: false, result: 'won' };
  return { ...r, result: null };
}
export function selfCheck() {
  const f = [];
  if (Math.abs(cloudPhase(0, 8)) > 1e-9 || Math.abs(cloudPhase(4, 8) - 1) > 1e-9 || Math.abs(cloudPhase(8, 8)) > 1e-9) f.push('cloud phase');
  if (Math.abs(launchAt(0, 10, 20) - 10) > 1e-9 || Math.abs(launchAt(1, 10, 20) - 20) > 1e-9 || !(launchAt(0.5, 10, 20) > 20)) f.push('wind arc');
  if (stoneState(null, 5) !== 'whole' || stoneState(0, 0.5) !== 'cracking' || stoneState(0, 2) !== 'gone' || stoneState(0, 7) !== 'whole') f.push('stone');
  const r0 = { running: true, t0: 0, secs: 30, x0: 10, x1: 80, turned: false };
  const a = raceStep(r0, 80, 5), b = raceStep(a, 10, 9), c = raceStep(r0, 40, 31), d = raceStep(r0, 10, 3);
  if (!a.turned || b.result !== 'won' || c.result !== 'lost' || d.result === 'won') f.push('race');
  return f;
}

export function makeVerticals(G, X, A) {
  const { P, sfx, voice, scene, hAt, dist, world, kernel } = X;
  const F = world.furniture || {};
  const t = () => G.t;
  const V = { clouds: [], stones: [], drafts: [], race: null, hippo: null, said: new Set() };
  const mat = (color, em = 0.15, metal = 0.1, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: metal, emissive: color, emissiveIntensity: em, ...extra });
  const once = (ev, p = 2) => { if (V.said.has(ev)) return; V.said.add(ev); voice.event(ev, p); };
  const at = (x, y, h, obj) => { obj.position.set(x * CELL, h, y * CELL); scene.add(obj); return obj; };

  // ── the sky's furniture ──
  for (const c of F.clouds || []) {
    const g = new THREE.Group(), m = mat(0xf7f5ee, 0.35, 0, { transparent: true, opacity: 0.94 });
    for (const [dx, dz, r] of [[0, 0, 1.0], [0.8, 0.3, 0.75], [-0.8, -0.2, 0.7], [0.2, -0.8, 0.6], [-0.3, 0.8, 0.65]]) { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 7), m); s.scale.y = 0.38; s.position.set(dx, -0.1, dz); g.add(s); }
    V.clouds.push({ ...c, mesh: at(c.ax, c.ay, c.ah, g), x: c.ax, y: c.ay, h: c.ah });
  }
  for (const s of F.crumbles || []) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(CELL * 0.62, 0.3, CELL * 0.62), mat(0xd8d0bc, 0.06));
    m.castShadow = true;
    V.stones.push({ ...s, mesh: at(s.x, s.y, s.h - 0.15, m), stood: null });
  }
  for (const d of F.drafts || []) {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.55 + i * 0.22, 0.035, 6, 20), mat(0xcfe6f5, 0.6, 0, { transparent: true, opacity: 0.7 })); r.rotation.x = Math.PI / 2; r.position.y = 0.1 + i * 0.5; g.add(r); }
    V.drafts.push({ ...d, mesh: at(d.x, d.y, d.h, g) });
  }
  // ladders up the risers of the climb out of Hades (Douglas: "we're not forbidding ramps or ladders"); the eye
  // eases up them (game.js G.camera). Rails and rungs of all of them are two instanced meshes.
  if ((F.ladders || []).length) {
    const wood = mat(0x7a5a36, 0.06), parts = [];
    for (const l of F.ladders) {
      const tall = Math.max(0.5, l.h1 - l.h0), z = l.y + 0.06;
      for (const s of [-0.38, 0.38]) parts.push({ rail: true, x: l.x * CELL + s, y: l.h0 + tall / 2, z: z * CELL, sy: tall });
      for (let k = 0.3; k < tall; k += 0.42) parts.push({ rail: false, x: l.x * CELL, y: l.h0 + k, z: z * CELL, sy: 1 });
    }
    const rails = parts.filter((p) => p.rail), rungs = parts.filter((p) => !p.rail);
    const mk = (list, geo) => { const im = new THREE.InstancedMesh(geo, wood, list.length), o = new THREE.Object3D(); list.forEach((p, i) => { o.position.set(p.x, p.y, p.z); o.scale.set(1, p.sy, 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); scene.add(im); return im; };
    V.ladders = [mk(rails, new THREE.BoxGeometry(0.09, 1, 0.09)), mk(rungs, new THREE.BoxGeometry(0.76, 0.05, 0.07))];
  }
  // ── the underworld's ──
  if (F.ferry) {
    const g = new THREE.Group(), hull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.5, 1.1), mat(0x2a1e14, 0.04));
    hull.position.y = 0.2; g.add(hull);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.2, 5), mat(0x5a4632, 0.05)); pole.position.set(-0.9, 1.4, 0.3); pole.rotation.z = 0.35; g.add(pole);
    V.boat = at(F.ferry.a.x - 1.2, F.ferry.a.y, F.ferry.h - 1.1, g);
  }
  for (const th of F.thrones || []) {
    const g = new THREE.Group(), gold = mat(th.who === 'hades' ? 0x3a3330 : 0x8a6a3a, 0.2, 0.7);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 1.3), gold); seat.position.y = 0.45; g.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.6, 0.25), gold); back.position.set(0, 1.6, -0.55); g.add(back);
    at(th.x, th.y, th.h, g);
  }
  if (F.sisyphus) {
    const s = F.sisyphus, m = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0, 1), mat(0x8a8276, 0.05));
    m.castShadow = true;
    V.sisyphus = { ...s, mesh: at(s.x0, s.y, s.h0 + 1, m), hit: new Set(), cycle: -1 };
  }
  if (F.tantalus) {
    const s = F.tantalus, g = new THREE.Group();
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.6, 5), mat(0x4a3a24, 0.05)); branch.rotation.z = Math.PI / 2; branch.position.y = 2.2; g.add(branch);
    for (let i = 0; i < 4; i++) { const fig = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), mat(0x5a2a4a, 0.3)); fig.position.set(-0.5 + i * 0.33, 2.0, 0); g.add(fig); }
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1.4, 16), mat(0x3a6a8a, 0.4, 0.2, { transparent: true, opacity: 0.7 })); pool.rotation.x = -Math.PI / 2; pool.position.y = 0.05;
    at(s.x, s.y, s.h, pool);
    V.tantalus = { x: s.x, y: s.y, h: s.h, x0: s.x, y0: s.y, mesh: at(s.x, s.y, s.h, g), pool };
  }
  if (F.ixion) {
    const s = F.ixion, g = new THREE.Group(), fire = mat(0xff7a22, 1.0, 0);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(s.r * CELL * 0.5, 0.12, 6, 28), fire); g.add(rim);
    for (let i = 0; i < 4; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(s.r * CELL, 0.12, 0.12), fire); sp.rotation.z = i * Math.PI / 4; g.add(sp); }
    g.position.y = s.r * CELL * 0.5 + 0.3;
    const holder = new THREE.Group(); holder.add(g);
    V.ixion = { ...s, wheel: g, mesh: at(s.x, s.y, s.h, holder), ang: 0 };
  }
  // ── the games ground's ──
  if (F.race) {
    const r = F.race;
    for (const x of [r.x0, r.x1]) { const sill = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, (r.y1 - r.y0) * CELL), mat(0xf2ede0, 0.12)); at(x, (r.y0 + r.y1) / 2, 0.04, sill); }
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 2.4, 10), mat(0xe8e0cc, 0.1)); at(r.x1 + 0.4, (r.y0 + r.y1) / 2, 1.2, post);
    V.race = { running: false, x0: r.x0, x1: r.x1, y0: r.y0, y1: r.y1, secs: r.secs, turned: false, t0: 0, won: false };
  }
  if (F.hippo) V.hippo = { ...F.hippo, running: false, laps: 0, east: false, t0: 0, shied: false };
  if (F.taraxippos) { const s = F.taraxippos, m = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.95, 1.0, 12), mat(0x6a5a48, 0.08)); at(s.x, s.y, 0.5, m); }

  // ── per frame ──
  const onFoot = () => !P.flying && !P.pegasus && !P.chariot && !P.launch && !P.ride && P.hp > 0;
  V.update = (dt) => {
    const now = t();
    V.updateGates();
    // clouds: move, and carry whoever stands on one
    let carried = null;
    for (const c of V.clouds) {
      const k = cloudPhase(now, c.period), nx = c.ax + (c.bx - c.ax) * k, ny = c.ay + (c.by - c.ay) * k, nh = c.ah + (c.bh - c.ah) * k;
      const dx = nx - c.x, dy = ny - c.y;
      c.x = nx; c.y = ny; c.h = nh; c.mesh.position.set(nx * CELL, nh - 0.15, ny * CELL);
      if (onFoot() && Math.hypot(P.x - nx, P.y - ny) < 1.35 && (!carried || Math.hypot(P.x - nx, P.y - ny) < Math.hypot(P.x - carried.x, P.y - carried.y))) { carried = c; c.dx = dx; c.dy = dy; }
    }
    if (carried) { if (P.onCloud !== carried) once('cloud', 2); P.x += carried.dx; P.y += carried.dy; }
    P.onCloud = carried;
    // stones that crumble: a foot on one cracks it; a second later it is gone; five later it is back
    let held = null;
    for (const s of V.stones) {
      const st = stoneState(s.stood, now);
      if (st === 'whole' && s.stood != null) s.stood = null;
      s.mesh.visible = st !== 'gone';
      s.mesh.position.y = s.h - 0.15 - (st === 'cracking' ? (now - s.stood) * 0.25 : 0);
      s.mesh.rotation.z = st === 'cracking' ? Math.sin(now * 40) * 0.05 : 0;
      if (st !== 'gone' && onFoot() && Math.hypot(P.x - s.x, P.y - s.y) < 0.62) {
        held = s;
        if (s.stood == null) { s.stood = now; sfx.play('hit_stone', { gain: 0.5 }); once('crumble', 2); }
      }
    }
    P.onStone = held;
    // Aeolus' winds: step into the whirl and you are thrown up and over
    for (const d of V.drafts) {
      d.mesh.rotation.y += dt * 3;
      if (onFoot() && Math.hypot(P.x - d.x, P.y - d.y) < 0.85 && (P.draftT || 0) < now) {
        P.draftT = now + 2.5;
        P.launch = { x0: P.x, y0: P.y, h0: d.h, x1: d.tx, y1: d.ty, h1: d.th, t0: now, T: 1.8 };
        sfx.play('wing_flap'); once('aeolus', 2);
      }
    }
    // Sisyphus: the stone goes up (unseen), then down the hill, again and again; it crushes what it meets
    if (V.sisyphus) {
      const s = V.sisyphus, u = (now % s.period) / s.period, cyc = Math.floor(now / s.period);
      if (cyc !== s.cycle) { s.cycle = cyc; s.hit.clear(); }
      const roll = u < 0.55 ? 0 : (u - 0.55) / 0.45;
      const x = s.x0 + (s.x1 - s.x0) * roll, h = s.h0 + (s.h1 - s.h0) * Math.min(1, roll * 1.6);
      s.mesh.position.set(x * CELL, h + 1.0, s.y * CELL); s.mesh.rotation.z -= dt * (roll > 0 ? 4 : 0.3);
      if (roll > 0 && roll < 1) {
        if (!s.hit.has(P) && Math.hypot(P.x - x, P.y - s.y) < 1.2 && onFoot()) { s.hit.add(P); X.hurtPlayer(20); sfx.play('crash'); once('sisyphus', 2); }
        for (const a of G.actors) if (!a.dead && !s.hit.has(a) && Math.hypot(a.x - x, a.y - s.y) < 1.2) { s.hit.add(a); X.hitActor(a, 60, 1); }
      }
      if (Math.hypot(P.x - s.x1, P.y - s.y) < 7) once('sisyphus_near', 1);
    }
    // Tantalus: the fruit draws back from the hand that reaches for it (Odyssey 11.582-592)
    if (V.tantalus) {
      const s = V.tantalus, d = Math.hypot(P.x - s.x, P.y - s.y);
      if (d < 1.3) {
        const ang = Math.atan2(s.y - P.y, s.x - P.x);
        const nx = Math.max(s.x0 - 3, Math.min(s.x0 + 3, s.x + Math.cos(ang) * 1.4)), ny = Math.max(s.y0 - 2, Math.min(s.y0 + 2, s.y + Math.sin(ang) * 1.4));
        if (nx === s.x && ny === s.y) { s.x = s.x0; s.y = s.y0; } else { s.x = nx; s.y = ny; }
        sfx.play('switch', { gain: 0.4 }); once('tantalus', 2);
      }
      s.mesh.position.set(s.x * CELL, s.h, s.y * CELL);
    }
    // Ixion's wheel turns and burns
    if (V.ixion) {
      const s = V.ixion; s.wheel.rotation.z += dt * 2.2;
      const d = Math.hypot(P.x - s.x, P.y - s.y);
      if (onFoot() && d < s.r * 0.75 + 0.5) { P.hp -= 9 * dt; if ((P.ixT || 0) < now) { P.ixT = now + 1.5; sfx.play('fire_whoosh', { gain: 0.6 }); once('ixion', 2); } if (P.hp <= 0) X.die(); }
    }
    // the race in armour: stand at the near line, the water runs; touch the far post and come back
    if (V.race && !G.versus) {
      const r = V.race, inLane = P.y >= r.y0 && P.y <= r.y1;
      if (!r.running && inLane && Math.abs(P.x - r.x0) < 0.8 && onFoot() && (r.cool || 0) < now) {
        r.running = true; r.t0 = now; r.turned = false; sfx.play('water_clock'); voice.event('race_go', 3);
      } else if (r.running) {
        const nr = raceStep(r, P.x, now);
        Object.assign(r, nr);
        if (nr.result === 'turned') sfx.play('chime');
        if (nr.result === 'lost') { r.cool = now + 3; sfx.play('buzz'); voice.event('race_lost', 2); }
        if (nr.result === 'won') {
          r.cool = now + 3; sfx.play('fanfare'); voice.event('race_won', 3);
          if (!r.won) { r.won = true; P.score += 3000 * A.scoreMult(); }
          if (G.deed) G.deed('agon');
        }
      }
    }
    // the chariot race: from the starting gate, round the far post and back past the near one, twice, before the water
    if (V.hippo && P.chariot) {
      const h = V.hippo, c = P.chariot, inside = c.y >= h.ymin && c.y <= h.ymax && c.x >= h.x0 - 25 && c.x <= h.x1 + 25;
      if (!h.running && inside && c.x <= h.startX + 1 && Math.abs(c.v) > 1) { h.running = true; h.laps = 0; h.east = false; h.t0 = now; h.shied = false; sfx.play('water_clock'); voice.event('hippo_go', 3); }
      if (h.running) {
        if (now - h.t0 > h.secs || !inside) { h.running = false; sfx.play('buzz'); voice.event('race_lost', 2); }
        else {
          if (!h.east && c.x >= h.x1 + 2) { h.east = true; sfx.play('chime'); }
          if (h.east && c.x <= h.x0 - 2) { h.east = false; h.laps++; h.shied = false; sfx.play('chime'); if (h.laps >= h.laps0()) { h.running = false; sfx.play('fanfare'); voice.event('hippo_won', 3); P.score += 3000 * A.scoreMult(); } }
          // the Taraxippos: at the far turn the horses take fright at nothing anyone can see
          const tx = F.taraxippos;
          if (tx && !h.shied && Math.hypot(c.x - tx.x, c.y - tx.y) < tx.r) { h.shied = true; c.v *= 0.35; c.h += (Math.random() < 0.5 ? -1 : 1) * 0.6; voice.cry('cry_horse', c.x, c.y, P); voice.event('taraxippos', 2); }
        }
      }
    }
  };
  if (V.hippo) V.hippo.laps0 = () => F.hippo.laps;

  // the water left in a race (the jar on the status bar), or null
  V.clockFrac = () => {
    if (V.race && V.race.running) return Math.max(0, 1 - (t() - V.race.t0) / V.race.secs);
    if (V.hippo && V.hippo.running) return Math.max(0, 1 - (t() - V.hippo.t0) / V.hippo.secs);
    return null;
  };
  // the gates of horn and ivory (Odyssey 19.562-567): through the ivory one Aeneas left the dead (Aeneid 6.893-898),
  // so it opens on the cave at Tainaron; through the horn go the true shades, to the Isles of the Blessed at the edge of
  // the world by Okeanos (Hesiod, Works and Days 170-173). Elysium's own way home opens on the west road.
  V.gates = (F.dreamGates || []).concat(F.elysiumGate ? [F.elysiumGate] : []);
  V.updateGates = () => {
    for (const g of V.gates) if (onFoot() && Math.hypot(P.x - g.x, P.y - g.y) < 0.8 && (P.gateT || 0) < t()) {
      P.gateT = t() + 2.5; const fx = P.x, fy = P.y; P.x = g.tx; P.y = g.ty;
      if (G.warp) G.warp(fx, fy, P.x, P.y, g.kind);
      voice.event('gate_' + g.kind, 2);
    }
  };
  // a floor under the feet that is not the cell's own: a cloud, a stone, the boat, the wind's arc
  V.standH = () => (P.launch ? P.alt : P.onCloud ? P.onCloud.h : P.onStone ? P.onStone.h : P.ride ? P.ride.h + 0.3 : null);
  V.holds = () => !!(P.onCloud || P.onStone || P.launch || P.ride);
  // movement that replaces walking: the wind's throw, the boat's crossing
  V.move = (dt) => {
    if (P.launch) {
      const L = P.launch, k = Math.min(1, (t() - L.t0) / L.T);
      P.x = L.x0 + (L.x1 - L.x0) * k; P.y = L.y0 + (L.y1 - L.y0) * k; P.alt = launchAt(k, L.h0, L.h1);
      P.bob += dt * 2;
      if (k >= 1) { P.launch = null; P.safeHigh = [P.x, P.y]; sfx.play('land'); }
      return true;
    }
    if (P.ride) {
      const R = P.ride, k = Math.min(1, (t() - R.t0) / R.T), x = R.ax + (R.bx - R.ax) * k, y = R.ay + (R.by - R.ay) * k;
      P.x = x; P.y = y;
      if (V.boat) V.boat.position.set(x * CELL, R.h - 1.1, y * CELL);
      if (R.charon) { R.charon.x = x - 0.6; R.charon.y = y; }
      P.bob += dt * 0.6;
      if (k >= 1) {
        P.ride = null; P.safeHigh = [P.x, P.y];
        if (R.charon) { R.charon.x = R.home[0]; R.charon.y = R.home[1]; }
        if (V.boat) V.boat.position.set((F.ferry.a.x - 1.2) * CELL, F.ferry.h - 1.1, F.ferry.a.y * CELL);
        sfx.play('land'); voice.event('ferry_over', 1);
      }
      return true;
    }
    return false;
  };
  // E beside Charon: the crossing, for an obol
  V.use = () => {
    if (!F.ferry || P.ride) return false;
    const ch = G.actors.find((a) => a.def && a.def.id === 'charon' && !a.dead);
    if (!ch || dist(ch, P) > 2.2 || Math.hypot(P.x - F.ferry.a.x, P.y - F.ferry.a.y) > 4) return false;
    if ((P.coins || 0) < F.ferry.fare) { sfx.play('buzz'); voice.event('ferry_fare', 2); return true; }
    P.coins -= F.ferry.fare; sfx.play('coin_buy');
    P.ride = { ax: F.ferry.a.x, ay: F.ferry.a.y, bx: F.ferry.b.x, by: F.ferry.b.y, h: F.ferry.h, t0: t(), T: 5, charon: ch, home: [ch.x, ch.y] };
    voice.event('ferry', 3);
    return true;
  };
  return V;
}
