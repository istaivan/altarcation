// rites.js — four picture-rites. Each has an easy form and a hard form.
// Same materials, same shapes. The easy one teaches the picture. The hard one
// uses that picture with a tighter rule. No words on either.
import * as THREE from 'three';
import { N, C, CELL, WORK_INDEX } from './world.js';
import { gazeHits, heliosHit, tileStep, tileSolved } from './fps_feel.js';

const mat = (color, metal = 0.4, rough = 0.45) => new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: rough });

function nudge(world, x, y) {
  for (let r = 0; r < 10; r++) {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const ix = x + dx, iy = y + dy;
      if (ix < 2 || iy < 2 || ix >= N - 2 || iy >= N - 2) continue;
      if (world.kind[iy * N + ix] !== 0) continue;
      if (world.water && world.water[iy * N + ix]) continue;
      return { x: ix + 0.5, y: iy + 0.5 };
    }
  }
  return null;
}

function floors(world, wi) {
  const out = [];
  for (let y = 2; y < N - 2; y++) for (let x = 2; x < N - 2; x++) {
    const i = y * N + x;
    if (world.work[i] !== wi || world.kind[i] !== 0) continue;
    if (world.water && world.water[i]) continue;
    out.push({ x: x + 0.5, y: y + 0.5 });
  }
  return out;
}

function rowOf(cells, n, gap) {
  const byY = new Map();
  for (const c of cells) {
    const k = Math.round(c.y);
    if (!byY.has(k)) byY.set(k, []);
    byY.get(k).push(c);
  }
  const rows = [...byY.values()].sort((a, b) => b.length - a.length);
  for (const row of rows) {
    row.sort((a, b) => a.x - b.x);
    const pick = [];
    for (const c of row) {
      if (!pick.length || c.x - pick[pick.length - 1].x >= gap) pick.push(c);
      if (pick.length === n) return pick;
    }
  }
  return null;
}

function sandal(scene, x, y, h, pips) {
  const g = new THREE.Group();
  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 1.15), mat(0x8a5a28, 0.65, 0.35));
  sole.rotation.x = 0;
  g.add(sole);
  for (let i = 0; i < pips; i++) {
    const pip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), mat(0xf2d48a, 0.8, 0.25));
    pip.position.set(-0.14 + i * 0.14, 0.06, 0.15);
    g.add(pip);
  }
  g.rotation.y = Math.PI / 2;   // the long axis lies east, the way the rite asks you to face
  g.position.set(x * CELL, h + 0.04, y * CELL);
  scene.add(g);
  return g;
}

function head(scene, x, y, h) {
  const g = new THREE.Group();
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.15, 10), mat(0xe4d8c4, 0.05, 0.8));
  col.position.y = 0.58;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), mat(0xf0e6d4, 0.08, 0.55));
  skull.position.y = 1.35;
  skull.scale.z = 0.85;
  g.add(col, skull);
  g.position.set(x * CELL, h, y * CELL);
  scene.add(g);
  const wedge = new THREE.Mesh(
    new THREE.CircleGeometry(4.2, 20, -0.35, 0.7),
    new THREE.MeshBasicMaterial({ color: 0xc44838, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }),
  );
  wedge.rotation.x = -Math.PI / 2;
  wedge.position.y = 0.06;
  g.add(wedge);
  return { g, wedge };
}

function diamondTex(state) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 128, 128);
  g.fillStyle = state === 0 ? '#6a5a48' : state === 1 ? '#e6c56a' : '#8a3030';
  g.beginPath(); g.moveTo(64, 16); g.lineTo(112, 64); g.lineTo(64, 112); g.lineTo(16, 64); g.closePath(); g.fill();
  if (state === 1) { g.strokeStyle = '#fff6d8'; g.lineWidth = 4; g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function tileMesh(scene, x, y, h) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 1.3), new THREE.MeshStandardMaterial({ map: diamondTex(0), roughness: 0.7 }));
  mesh.position.set(x * CELL, h + 0.04, y * CELL);
  scene.add(mesh);
  return mesh;
}

function fresco(scene, cells, goal, hAt) {
  const last = cells[cells.length - 1];
  const c = document.createElement('canvas'); c.width = 64 * goal.length; c.height = 80;
  const g = c.getContext('2d');
  g.fillStyle = '#cbb892'; g.fillRect(0, 0, c.width, c.height);
  goal.forEach((st, i) => {
    g.save(); g.translate(32 + i * 64, 40); g.fillStyle = st === 1 ? '#e6c56a' : st === 2 ? '#8a3030' : '#6a5a48';
    g.beginPath(); g.moveTo(0, -22); g.lineTo(18, 0); g.lineTo(0, 22); g.lineTo(-18, 0); g.closePath(); g.fill(); g.restore();
  });
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(0.7 * goal.length, 0.9), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, side: THREE.DoubleSide }));
  const h = hAt(last.x, last.y);
  plane.position.set((last.x + 0.2) * CELL, h + 1.3, (last.y - 1.2) * CELL);
  scene.add(plane);
  return plane;
}

function discMesh(scene, x, y, h) {
  const g = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 20), mat(0xc4a15a, 0.85, 0.28));
  const tick = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.16), mat(0xf6e7a8, 0.9, 0.2));
  tick.position.set(0, 0.08, 0.42);
  const notch = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.1), mat(0xf4f0e6, 0.1, 0.6));
  notch.position.set(0, 0.1, 0.72);
  g.add(plate, tick, notch);
  g.position.set(x * CELL, h + 0.05, y * CELL);
  scene.add(g);
  return g;
}

export function makeRites(ctx) {
  const { world, scene, hAt, P, voice, sfx, G } = ctx;
  const R = { list: [] };
  const sayOnce = (key, ev) => { if (R[key]) return; R[key] = true; voice.event(ev, 2); };

  // ── sun sandals: one easy (wide), three hard (pips, in order, look up) ──
  const easySun = nudge(world, C + 16, C - 16);
  if (easySun) {
    const mesh = sandal(scene, easySun.x, easySun.y, hAt(easySun.x, easySun.y), 0);
    R.list.push({ kind: 'sun', easy: true, ...easySun, yaw: 0, mesh, solved: false, pips: 0 });
  }
  [[C - 14, C + 8, 1], [C + 14, C + 8, 2], [C, C - 16, 3]].forEach(([x, y, pips]) => {
    const p = nudge(world, x, y);
    if (!p) return;
    const mesh = sandal(scene, p.x, p.y, hAt(p.x, p.y), pips);
    R.list.push({ kind: 'sun', easy: false, ...p, yaw: 0, mesh, solved: false, pips, order: pips });
  });
  R.sunStep = 1;

  // ── turning heads: slow narrow (easy drag), quick (hard freeze unless shield) ──
  const perg = floors(world, WORK_INDEX.pergamon ?? 2);
  const masks = [];
  if (perg.length > 12) masks.push({ ...perg[8], easy: true });
  if (perg.length > 40) masks.push({ ...perg[Math.min(perg.length - 5, 48)], easy: false });
  for (const m of masks) {
    const h = head(scene, m.x, m.y, hAt(m.x, m.y));
    const mark = nudge(world, Math.floor(m.x) + 3, Math.floor(m.y));
    let foot = null;
    if (mark) {
      foot = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 6, 14), mat(0xb8863a, 0.7, 0.35));
      foot.rotation.x = Math.PI / 2;
      foot.position.set(mark.x * CELL, hAt(mark.x, mark.y) + 0.05, mark.y * CELL);
      scene.add(foot);
    }
    R.list.push({ kind: 'mask', easy: m.easy, x: m.x, y: m.y, face: 0, spin: m.easy ? 0.35 : 1.15, half: m.easy ? 0.32 : 0.48, reach: 5.2, mesh: h.g, wedge: h.wedge, mark, foot, solved: false });
  }

  // ── knossos diamonds: easy pair (one tile), hard row (this tile and the next) ──
  const kn = floors(world, WORK_INDEX.knossos ?? 4);
  const easyRow = rowOf(kn.slice(0, Math.max(0, kn.length >> 1)), 2, 1.4);
  const hardRow = rowOf(kn.slice(Math.max(0, kn.length >> 1)), 3, 1.4);
  function addTiles(cells, easy, goal, start) {
    if (!cells) return;
    const tiles = cells.map((c, i) => ({ ...c, mesh: tileMesh(scene, c.x, c.y, hAt(c.x, c.y)), stood: false }));
    fresco(scene, cells, goal, hAt);
    R.list.push({ kind: 'tiles', easy, tiles, state: start.slice(), goal, hard: !easy, solved: false });
  }
  addTiles(easyRow, true, [1, 1], [0, 0]);
  addTiles(hardRow, false, [1, 1, 1], [0, 0, 0]);

  // ── bronze discs: easy one already true (stand in the pool); hard two (turn to the tick) ──
  const oly = floors(world, 0);
  const easyDisc = oly.find((c) => Math.hypot(c.x - (C + 6), c.y - (C + 10)) < 8) || oly[10];
  if (easyDisc) {
    const g = discMesh(scene, easyDisc.x, easyDisc.y, hAt(easyDisc.x, easyDisc.y));
    const pool = new THREE.Mesh(new THREE.CircleGeometry(0.7, 16), new THREE.MeshBasicMaterial({ color: 0xf6e7a8, transparent: true, opacity: 0.35, depthWrite: false }));
    pool.rotation.x = -Math.PI / 2; pool.position.set(easyDisc.x * CELL, hAt(easyDisc.x, easyDisc.y) + 0.03, (easyDisc.y + 1.1) * CELL); scene.add(pool);
    R.list.push({ kind: 'disc', easy: true, x: easyDisc.x, y: easyDisc.y, ang: 0, goal: 0, mesh: g, pool, solved: false });
  }
  const bass = floors(world, WORK_INDEX.bassae ?? 1);
  const pair = rowOf(bass, 2, 2.2);
  if (pair) {
    pair.forEach((c, i) => {
      const g = discMesh(scene, c.x, c.y, hAt(c.x, c.y));
      R.list.push({ kind: 'disc', easy: false, pair: true, which: i, x: c.x, y: c.y, ang: 3, goal: i === 0 ? 0 : 2, mesh: g, solved: false });
    });
  }

  function paintTile(tile, state) {
    const tex = diamondTex(state);
    tile.mesh.material.map = tex;
    tile.mesh.material.needsUpdate = true;
  }

  function solve(r, prize) {
    if (r.solved) return;
    r.solved = true;
    sfx.play('solved');
    P.score += r.easy ? 400 : 1200;
    if (prize === 'diskos') {
      P.owned[7] = true; P.weapon = 7; P.ammo.diskos = (P.ammo.diskos || 0) + 6;
      voice.event('weapon_diskos', 3);
    } else if (prize === 'oil') P.oil = 100;
    else if (prize === 'sling') P.ammo.sling += 8;
    else if (prize === 'light') P.ammo.light = (P.ammo.light || 0) + 6;
    voice.event(r.easy ? 'rite_easy' : 'rite_hard', 2);
  }

  R.update = (dt) => {
    P.drag = 1;
    for (const r of R.list) {
      if (r.kind === 'sun') {
        if (Math.hypot(P.x - r.x, P.y - r.y) < 6) sayOnce('sunSaid', 'helios_near');
        if (r.solved) continue;
        if (Math.hypot(P.x - r.x, P.y - r.y) > 0.55) continue;
        if (!heliosHit(P.a, P.pitch, r.yaw, r.easy)) continue;
        if (!r.easy && r.order !== R.sunStep) { if ((R.sunBuzz || 0) < G.t) { R.sunBuzz = G.t + 2; sfx.play('buzz'); } continue; }
        if (!r.easy) R.sunStep++;
        solve(r, r.easy ? 'sling' : (r.order === 3 ? 'diskos' : null));
      } else if (r.kind === 'mask') {
        if (Math.hypot(P.x - r.x, P.y - r.y) < 8) sayOnce('maskSaid', 'mask_near');
        if (!r.solved) r.face += dt * r.spin;
        r.mesh.rotation.y = -r.face;
        const half = r.easy ? 0.32 : 0.48;
        if (r.wedge) r.wedge.scale.set(1, 1, 1);
        if (r.solved) continue;
        const inGaze = gazeHits(P.x, P.y, r.x, r.y, r.face, r.reach, half);
        if (inGaze && r.easy) P.drag = 0.5;
        if (inGaze && !r.easy && !P.guard) P.frozen = Math.max(P.frozen || 0, G.t + 0.45);
        if (r.mark && Math.hypot(P.x - r.mark.x, P.y - r.mark.y) < 0.6) solve(r, r.easy ? 'oil' : 'light');
      } else if (r.kind === 'tiles') {
        if (r.tiles.some((t) => Math.hypot(P.x - t.x, P.y - t.y) < 5)) sayOnce('tileSaid', 'tile_near');
        if (r.solved) continue;
        r.tiles.forEach((t, i) => {
          const on = Math.hypot(P.x - t.x, P.y - t.y) < 0.45;
          if (on && !t.stood) {
            t.stood = true;
            r.state = tileStep(r.state, i, r.hard);
            r.tiles.forEach((q, k) => paintTile(q, r.state[k]));
            sfx.play('switch');
            if (tileSolved(r.state, r.goal)) solve(r, r.easy ? 'sling' : 'light');
          } else if (!on) t.stood = false;
        });
      } else if (r.kind === 'disc') {
        if (Math.hypot(P.x - r.x, P.y - r.y) < 6) sayOnce('discSaid', 'disc_near');
        r.mesh.rotation.y = r.ang * Math.PI / 4;
        if (r.solved) continue;
        if (r.easy) {
          if (r.ang === r.goal && Math.hypot(P.x - r.x, P.y - (r.y + 1.1)) < 0.7) solve(r, 'oil');
        }
      }
    }
    const hardDiscs = R.list.filter((r) => r.kind === 'disc' && !r.easy);
    if (hardDiscs.length && hardDiscs.every((r) => r.ang === r.goal) && hardDiscs.some((r) => !r.solved)) {
      hardDiscs.forEach((r) => solve(r, 'light'));
    }
  };

  R.turnDisc = () => {
    let best = null, bd = 1.3;
    for (const r of R.list) {
      if (r.kind !== 'disc' || r.solved && r.easy) continue;
      const d = Math.hypot(P.x - r.x, P.y - r.y);
      const ad = Math.abs(Math.atan2(Math.sin(Math.atan2(r.y - P.y, r.x - P.x) - P.a), Math.cos(Math.atan2(r.y - P.y, r.x - P.x) - P.a)));
      if (d < bd && ad < 0.7) { best = r; bd = d; }
    }
    if (!best) return false;
    best.ang = (best.ang + 1) % 8;
    best.solved = false;
    sfx.play('switch');
    return true;
  };

  // The kept journey (journey.js). The rites are raised in the same order from the same world, so a rite
  // is its place in the list. A rite that has yielded stays yielded: it does not pay twice.
  const SAID = ['sunSaid', 'maskSaid', 'tileSaid', 'discSaid'];
  R.snap = () => ({
    solved: R.list.map((r, i) => (r.solved ? i : -1)).filter((i) => i >= 0), sunStep: R.sunStep,
    tiles: Object.fromEntries(R.list.map((r, i) => [i, r]).filter(([, r]) => r.kind === 'tiles').map(([i, r]) => [i, r.state.slice()])),
    discs: Object.fromEntries(R.list.map((r, i) => [i, r]).filter(([, r]) => r.kind === 'disc').map(([i, r]) => [i, r.ang])),
    said: SAID.filter((k) => R[k]),
  });
  R.restore = (s) => {
    if (!s || typeof s !== 'object') return;
    const solved = new Set(Array.isArray(s.solved) ? s.solved : []);
    R.list.forEach((r, i) => {
      r.solved = solved.has(i);
      const st = s.tiles && s.tiles[i];
      if (r.kind === 'tiles' && Array.isArray(st) && st.length === r.state.length) { r.state = st.map((v) => ((v | 0) % 3 + 3) % 3); r.tiles.forEach((q, k) => paintTile(q, r.state[k])); }
      if (r.kind === 'disc' && s.discs && Number.isFinite(s.discs[i])) r.ang = ((s.discs[i] | 0) % 8 + 8) % 8;
    });
    R.sunStep = Math.max(1, Math.min(4, s.sunStep | 0 || 1));
    for (const k of SAID) R[k] = Array.isArray(s.said) && s.said.includes(k);
  };

  return R;
}
