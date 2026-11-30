// traps3d.js: v2.00 8x 3D Passive & Hostile Trap Engine (32 distinct mechanical 3D trap archetypes).
//   - 16 Hostile Active 3D Traps (4 original + 12 new articulated 3D mechanisms — Wile E. Coyote style, hurt foes too!)
//   - 16 Passive / Tactical 3D Contraptions (1 original oil + 15 new interactive 3D devices!)
// Uses C++ WASM physics (impl.pendulumAngle, impl.sawSweep, impl.springLaunch, impl.beamSweep), C Kernel proximity
// (kernel.trapZone), and load-bearing polyasset STL meshes (stl3d.js).
import * as THREE from 'three';
import { CELL, WORKS, K, N } from './world.js';
import { impl, makeRng } from './twins.js';
import { getStlGeometry } from './stl3d.js';
globalThis.akMark && globalThis.akMark('traps3d.js');

export const TRAP3D_CATALOG = [
  // ── 16 Hostile Active 3D Traps (first 4 legacy in game.js, 12 new articulated 3D traps here) ──
  { id: 'capital', kind: 'hostile', legacy: true, dmg: 35, radius: 0.7, works: ['olympia', 'parthenon', 'bassae', 'mausoleum', 'pergamon'] },
  { id: 'drum', kind: 'hostile', legacy: true, dmg: 35, radius: 0.95, works: ['gobekli', 'jericho', 'cashtal'] },
  { id: 'bricks', kind: 'hostile', legacy: true, dmg: 30, radius: 0.85, works: ['babylon', 'persepolis', 'khorsabad'] },
  { id: 'pit', kind: 'hostile', legacy: true, dmg: 25, radius: 0.65, works: ['knossos'] },
  { id: 'pendulum_censer', kind: 'hostile', dmg: 18, radius: 0.85, stl: 'pendulum_censer', works: ['pergamon', 'parthenon', 'olympia', 'hades', 'gutthiuda'] },
  { id: 'spike_grate', kind: 'hostile', dmg: 16, radius: 0.72, works: ['nineveh', 'khorsabad', 'babylon', 'numantia', 'hades'] },
  { id: 'dart_obelisk', kind: 'hostile', dmg: 14, radius: 0.95, works: ['persepolis', 'babylon', 'ur', 'anabasis', 'cerveteri'] },
  { id: 'prism_beam', kind: 'hostile', dmg: 15, radius: 1.15, stl: 'prism_mirror', works: ['olympus', 'olympia', 'parthenon', 'bassae', 'mausoleum'] },
  { id: 'swinging_bell', kind: 'hostile', dmg: 20, radius: 0.9, works: ['kizil', 'gutthiuda', 'pergamon', 'chysauster'] },
  { id: 'crusher_lintel', kind: 'hostile', dmg: 24, radius: 0.78, works: ['gobekli', 'cashtal', 'knossos', 'jericho', 'ur'] },
  { id: 'whirling_scythe', kind: 'hostile', dmg: 17, radius: 0.92, works: ['anabasis', 'persepolis', 'agon', 'numantia'] },
  { id: 'flame_brazier_jet', kind: 'hostile', dmg: 15, radius: 0.88, works: ['babylon', 'hades', 'olympus', 'anabasis', 'nineveh'] },
  { id: 'quake_slab', kind: 'hostile', dmg: 14, radius: 0.72, works: ['knossos', 'cerveteri', 'jericho', 'chysauster'] },
  { id: 'frost_wind_vent', kind: 'hostile', dmg: 8, radius: 1.1, works: ['olympus', 'gutthiuda', 'cashtal', 'kizil'] },
  { id: 'medusa_totem', kind: 'hostile', dmg: 12, radius: 1.05, works: ['olympus', 'hades', 'cerveteri', 'pergamon'] },
  { id: 'cinder_catapult', kind: 'hostile', dmg: 16, radius: 0.95, works: ['numantia', 'anabasis', 'khorsabad', 'nineveh'] },

  // ── 16 Passive / Environmental / Tactical 3D Contraptions ──
  { id: 'oil', kind: 'passive', legacy: true, dmg: 0, radius: 1.7, works: ['olympia', 'nineveh', 'pergamon'] },
  { id: 'echo_bell_stand', kind: 'passive', dmg: 0, radius: 1.35, works: ['olympia', 'gobekli', 'knossos', 'parthenon', 'hades', 'olympus', 'anabasis', 'gutthiuda', 'agon'] },
  { id: 'spring_catapult_pad', kind: 'passive', dmg: 0, radius: 0.82, works: ['agon', 'olympus', 'knossos', 'pergamon', 'anabasis'] },
  { id: 'mirror_reflector', kind: 'passive', dmg: 0, radius: 0.9, stl: 'prism_mirror', works: ['parthenon', 'bassae', 'olympia', 'olympus'] },
  { id: 'tripwire_bell', kind: 'passive', dmg: 0, radius: 0.78, works: ['nineveh', 'numantia', 'anabasis', 'gutthiuda'] },
  { id: 'tar_vat', kind: 'passive', dmg: 0, radius: 1.15, works: ['babylon', 'ur', 'khorsabad', 'hades'] },
  { id: 'counterweight_lift', kind: 'passive', dmg: 0, radius: 0.85, works: ['mausoleum', 'persepolis', 'jericho', 'kizil'] },
  { id: 'sand_hourglass_gate', kind: 'passive', dmg: 0, radius: 0.9, works: ['agon', 'babylon', 'persepolis', 'olympia'] },
  { id: 'sanctuary_ward_ring', kind: 'passive', dmg: 0, radius: 1.65, works: ['gobekli', 'cashtal', 'chysauster', 'cerveteri', 'kizil', 'olympia', 'hades', 'gutthiuda'] },
  { id: 'acoustics_horn', kind: 'passive', dmg: 0, radius: 1.25, works: ['pergamon', 'parthenon', 'bassae', 'agon', 'olympia'] },
  { id: 'chariot_caltrops', kind: 'passive', dmg: 6, radius: 0.85, works: ['anabasis', 'numantia', 'agon', 'nineveh'] },
  { id: 'steam_fissure', kind: 'passive', dmg: 0, radius: 0.95, works: ['hades', 'knossos', 'olympus', 'cerveteri'] },
  { id: 'loose_keystone', kind: 'passive', dmg: 22, radius: 0.85, works: ['jericho', 'gobekli', 'cashtal', 'chysauster'] },
  { id: 'rolling_amphora_rack', kind: 'passive', dmg: 14, radius: 0.9, works: ['cerveteri', 'knossos', 'mausoleum', 'olympia'] },
  { id: 'sundial_switch', kind: 'passive', dmg: 0, radius: 1.1, works: ['olympia', 'parthenon', 'persepolis', 'babylon', 'ur', 'pergamon'] },
  { id: 'resonance_pillar', kind: 'passive', dmg: 0, radius: 1.2, works: ['bassae', 'parthenon', 'knossos', 'ur', 'kizil', 'gutthiuda'] },
];

export const NEW_TRAP_SPECS = TRAP3D_CATALOG.filter((t) => !t.legacy);

function makeTrapMatBag() {
  return {
    bronze: new THREE.MeshStandardMaterial({ color: 0xb88b42, metalness: 0.78, roughness: 0.34 }),
    iron: new THREE.MeshStandardMaterial({ color: 0x4a4d54, metalness: 0.82, roughness: 0.42 }),
    stone: new THREE.MeshStandardMaterial({ color: 0xcabca0, roughness: 0.88 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xebc65a, metalness: 0.85, roughness: 0.28, emissive: 0x4a3408, emissiveIntensity: 0.25 }),
    hazard: new THREE.MeshStandardMaterial({ color: 0xd9542c, emissive: 0xff5a1f, emissiveIntensity: 0.55, roughness: 0.4 }),
    ward: new THREE.MeshBasicMaterial({ color: 0x56d89e, transparent: true, opacity: 0.52, side: THREE.DoubleSide }),
    beam: new THREE.MeshBasicMaterial({ color: 0xffe478, transparent: true, opacity: 0.7, side: THREE.DoubleSide }),
    frost: new THREE.MeshBasicMaterial({ color: 0x9fe0ff, transparent: true, opacity: 0.45 }),
    steam: new THREE.MeshBasicMaterial({ color: 0xdde8f2, transparent: true, opacity: 0.45 }),
    timber: new THREE.MeshStandardMaterial({ color: 0x6a492a, roughness: 0.9 }),
    tar: new THREE.MeshStandardMaterial({ color: 0x1b1614, roughness: 0.2, metalness: 0.3 }),
  };
}

function makeTrapMesh(spec, M) {
  const g = new THREE.Group();
  const { bronze, iron, stone, gold, hazard, ward, beam } = M;
  let mover = null;

  if (spec.id === 'pendulum_censer') {
    const pivot = new THREE.Group(); pivot.position.y = 3.2;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.35, 6), iron);
    rod.position.y = -1.18; pivot.add(rod);
    const stl = getStlGeometry('pendulum_censer');
    const head = stl ? new THREE.Mesh(stl, bronze) : new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.22, 0.65, 10), bronze);
    head.position.y = -2.35; pivot.add(head);
    g.add(pivot); mover = pivot;
  } else if (spec.id === 'spike_grate') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 1.5), iron); base.position.y = 0.03; g.add(base);
    const spikes = new THREE.Group();
    for (let ix = -1; ix <= 1; ix++) for (let iz = -1; iz <= 1; iz++) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.72, 5), bronze);
      sp.position.set(ix * 0.42, 0.36, iz * 0.42); spikes.add(sp);
    }
    g.add(spikes); mover = spikes;
  } else if (spec.id === 'dart_obelisk') {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.9, 0.55), stone); col.position.y = 0.95; g.add(col);
    const dart = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.55, 6), hazard);
    dart.rotation.z = -Math.PI / 2; dart.position.set(0.35, 1.25, 0); g.add(dart); mover = dart;
  } else if (spec.id === 'prism_beam' || spec.id === 'mirror_reflector') {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.1, 10), stone); ped.position.y = 0.55; g.add(ped);
    const head = new THREE.Group(); head.position.y = 1.25;
    const stl = getStlGeometry('prism_mirror');
    const mir = stl ? new THREE.Mesh(stl, gold) : new THREE.Mesh(new THREE.OctahedronGeometry(0.32), gold);
    head.add(mir);
    if (spec.id === 'prism_beam') {
      const ray = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.2, 6), beam);
      ray.rotation.z = Math.PI / 2; ray.position.x = 1.65; head.add(ray);
    }
    g.add(head); mover = head;
  } else if (spec.id === 'swinging_bell') {
    const pivot = new THREE.Group(); pivot.position.y = 3.1;
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.0, 6), iron); chain.position.y = -1.0; pivot.add(chain);
    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.78, 12), bronze); bell.position.y = -2.1; pivot.add(bell);
    g.add(pivot); mover = pivot;
  } else if (spec.id === 'crusher_lintel') {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.55, 1.35), stone); slab.position.y = 2.6; g.add(slab); mover = slab;
  } else if (spec.id === 'whirling_scythe') {
    const hub = new THREE.Group(); hub.position.y = 0.35;
    hub.add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.5, 10), iron));
    for (let k = 0; k < 3; k++) {
      const a = k * 2.094;
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 0.14), bronze);
      b.position.set(Math.cos(a) * 0.58, 0.1, Math.sin(a) * 0.58); b.rotation.y = -a; hub.add(b);
    }
    g.add(hub); mover = hub;
  } else if (spec.id === 'flame_brazier_jet') {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.55, 10), bronze); pot.position.y = 0.28; g.add(pot);
    const jet = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.55, 8), hazard); jet.position.y = 1.25; g.add(jet); mover = jet;
  } else if (spec.id === 'quake_slab') {
    const tile = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.09, 1.85), stone); tile.position.y = 0.045; g.add(tile); mover = tile;
  } else if (spec.id === 'frost_wind_vent' || spec.id === 'steam_fissure') {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.08, 6, 14), stone); rim.rotation.x = Math.PI / 2; rim.position.y = 0.08; g.add(rim);
    const puff = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.6, 8), spec.id === 'frost_wind_vent' ? M.frost : M.steam);
    puff.position.y = 0.85; g.add(puff); mover = puff;
  } else if (spec.id === 'medusa_totem') {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.45, 8), stone); post.position.y = 0.725; g.add(post);
    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.34), bronze); head.position.y = 1.62; g.add(head); mover = head;
  } else if (spec.id === 'cinder_catapult') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.36, 0.8), M.timber); frame.position.y = 0.18; g.add(frame);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.1, 0.12), bronze); arm.position.y = 0.72; g.add(arm); mover = arm;
  } else if (spec.id === 'echo_bell_stand') {
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 6, 16, Math.PI), bronze); frame.position.y = 1.3; g.add(frame);
    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.42, 10), gold); bell.position.y = 1.48; g.add(bell); mover = bell;
  } else if (spec.id === 'spring_catapult_pad') {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.65, 0.12, 14), gold); pad.position.y = 0.06; g.add(pad);
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.05, 6, 16), bronze); coil.rotation.x = Math.PI / 2; coil.position.y = 0.16; g.add(coil); mover = pad;
  } else if (spec.id === 'sanctuary_ward_ring') {
    const disc = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.45, 24), ward); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.04; g.add(disc); mover = disc;
  } else if (spec.id === 'tar_vat') {
    const vat = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.52, 0.35, 14), M.tar); vat.position.y = 0.175; g.add(vat); mover = vat;
  } else if (spec.id === 'sundial_switch') {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 0.9, 12), stone); ped.position.y = 0.45; g.add(ped);
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.06, 16), gold); dial.position.y = 0.94; g.add(dial); mover = dial;
  } else if (spec.id === 'resonance_pillar') {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 2.0, 12), gold); col.position.y = 1.0; g.add(col); mover = col;
  } else if (spec.id === 'acoustics_horn') {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, 1.0, 8), bronze); stand.position.y = 0.5; g.add(stand);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.95, 12, 1, true), gold); cone.rotation.z = -Math.PI / 2; cone.position.set(0.2, 1.18, 0); g.add(cone); mover = cone;
  } else if (spec.id === 'chariot_caltrops') {
    for (let k = 0; k < 5; k++) {
      const sp = new THREE.Mesh(new THREE.TetrahedronGeometry(0.18), iron);
      sp.position.set((k - 2) * 0.28, 0.12, ((k * 7) % 3 - 1) * 0.28); g.add(sp);
    }
  } else if (spec.id === 'counterweight_lift' || spec.id === 'sand_hourglass_gate') {
    const plat = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.22, 1.4), spec.id === 'sand_hourglass_gate' ? gold : stone); plat.position.y = 0.2; g.add(plat); mover = plat;
  } else {
    // tripwire_bell, loose_keystone, rolling_amphora_rack
    const rack = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 0.55), bronze); rack.position.y = 0.275; g.add(rack); mover = rack;
  }

  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { grp: g, mover };
}

/**
 * Instantiate the 27 new 3D trap types across the Oikoumene on a dedicated deterministic sub-stream
 * (preserving world.js's lock/entity stream untouched!).
 */
export function buildTraps3D(world, scene) {
  const rng = makeRng(((world.seed || 404) ^ 0x7A493D) >>> 0);
  const M = makeTrapMatBag();
  const traps = [];
  const { kind, floorH, reach, at, zones } = world;
  const ok = (x, y) => x >= 2 && y >= 2 && x < N - 2 && y < N - 2 && kind[at(x, y)] === K.FLOOR && reach[at(x, y)];
  const used = new Set();
  for (const e of world.entities || []) {
    const cx = Math.floor(e.x), cy = Math.floor(e.y);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) used.add((cx + dx) + ',' + (cy + dy));
  }
  if (world.start) {
    const sx = Math.floor(world.start.x), sy = Math.floor(world.start.y);
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) used.add((sx + dx) + ',' + (sy + dy));
  }

  // Place 8-12 articulated 3D traps per work (~220+ new 3D traps + 46 legacy = ~266+ total traps across all 32 types!)
  for (const [wi, w] of WORKS.entries()) {
    const pool = NEW_TRAP_SPECS.filter((t) => t.works.includes(w.id));
    if (!pool.length) continue;
    const zList = (zones || []).filter((z) => z.wi === wi);
    const want = Math.min(12, Math.max(6, pool.length * 2));
    let placed = 0;
    for (let attempt = 0; attempt < want * 20 && placed < want; attempt++) {
      if (!zList.length) break;
      const z = zList[rng.int(zList.length)];
      const [[x0, y0], [x1, y1]] = z.cells;
      const x = Math.min(x0, x1) + rng.int(Math.abs(x1 - x0) + 1);
      const y = Math.min(y0, y1) + rng.int(Math.abs(y1 - y0) + 1);
      const key = x + ',' + y;
      if (!ok(x, y) || used.has(key)) continue;
      // Avoid 1-cell narrow doorways
      const openN = [ok(x + 1, y), ok(x - 1, y), ok(x, y + 1), ok(x, y - 1)].filter(Boolean).length;
      if (openN < 3) continue;
      used.add(key);
      const spec = pool[placed % pool.length];
      const { grp, mover } = makeTrapMesh(spec, M);
      grp.position.set((x + 0.5) * CELL, floorH[at(x, y)], (y + 0.5) * CELL);
      scene.add(grp);
      traps.push({
        id: spec.id,
        kind: spec.kind,
        work: w.id,
        x: x + 0.5,
        y: y + 0.5,
        radius: spec.radius,
        dmg: spec.dmg,
        phase: rng.float() * 6.283,
        cool: 0,
        disarmedUntil: 0,
        grp,
        mover,
      });
      placed++;
    }
  }

  return {
    traps,
    catalogCount: TRAP3D_CATALOG.length,
    hostileCount: TRAP3D_CATALOG.filter((t) => t.kind === 'hostile').length,
    passiveCount: TRAP3D_CATALOG.filter((t) => t.kind === 'passive').length,
    /**
     * Step all 3D traps near the player (distance culled for smooth 60fps).
     * Drives C++ WASM physics + Wile E. Coyote player/foe interaction + passive contraptions.
     */
    update(G, dt, callbacks) {
      const P = G.player, t = G.t, kernel = callbacks.kernel;
      let disarmedGlobal = (G.trapsDisarmedUntil || 0) > t;
      for (let i = 0; i < traps.length; i++) {
        const tr = traps[i];
        const manhattan = Math.abs(tr.x - P.x) + Math.abs(tr.y - P.y);
        tr.grp.visible = manhattan < 72;
        if (manhattan > 48) continue;
        if (tr.cool > 0) tr.cool -= dt;
        const off = disarmedGlobal || tr.disarmedUntil > t;

        // Articulated 3D motion powered by C++ WASM impl.*
        let activeStrike = false;
        if (tr.mover && !off) {
          if (tr.id === 'pendulum_censer' || tr.id === 'swinging_bell') {
            const ang = impl.pendulumAngle(t, tr.id === 'pendulum_censer' ? 1.9 : 1.35, 0.85, tr.phase);
            tr.mover.rotation.z = ang;
            activeStrike = Math.abs(ang) < 0.25;
          } else if (tr.id === 'spike_grate') {
            const sw = impl.sawSweep(t + tr.phase, 3.2, 1.0);
            const up = sw > 0.25 ? (sw - 0.25) / 0.75 : 0;
            tr.mover.position.y = -0.34 + up * 0.38;
            activeStrike = up > 0.55;
          } else if (tr.id === 'crusher_lintel') {
            const sw = impl.sawSweep(t + tr.phase, 3.6, 1.0);
            const drop = sw > 0.4 ? (sw - 0.4) / 0.6 : 0;
            tr.mover.position.y = 2.6 - drop * 2.15;
            activeStrike = drop > 0.75;
          } else if (tr.id === 'whirling_scythe') {
            tr.mover.rotation.y = impl.beamSweep(t, 3.4, tr.phase);
            activeStrike = true;
          } else if (tr.id === 'prism_beam') {
            tr.mover.rotation.y = impl.beamSweep(t, 0.85, tr.phase);
            activeStrike = Math.sin(t * 2.2 + tr.phase) > 0.35;
          } else if (tr.id === 'flame_brazier_jet') {
            const on = Math.sin(t * 2.4 + tr.phase) > 0.3;
            tr.mover.visible = on;
            if (on) tr.mover.scale.y = 0.85 + 0.3 * Math.sin(t * 14);
            activeStrike = on;
          } else if (tr.id === 'dart_obelisk') {
            const sw = impl.sawSweep(t + tr.phase, 2.2, 1.0);
            tr.mover.position.x = 0.35 + (sw + 1) * 0.9;
            activeStrike = sw > 0.55;
          } else if (tr.id === 'medusa_totem' || tr.id === 'sundial_switch' || tr.id === 'acoustics_horn') {
            tr.mover.rotation.y = impl.beamSweep(t, 0.9, tr.phase);
            activeStrike = tr.id === 'medusa_totem';
          } else if (tr.id === 'sanctuary_ward_ring') {
            tr.mover.rotation.z += dt * 0.8;
          } else if (tr.id === 'counterweight_lift') {
            tr.mover.position.y = 0.25 + (impl.sawSweep(t + tr.phase, 4.0, 0.5) + 0.5) * 1.1;
          } else if (tr.id === 'frost_wind_vent' || tr.id === 'steam_fissure') {
            tr.mover.scale.y = 0.7 + 0.4 * Math.sin(t * 4.5 + tr.phase);
            activeStrike = tr.id === 'frost_wind_vent';
          } else {
            activeStrike = tr.kind === 'hostile';
          }
        }

        // Proximity checks via C kernel ak_trap_zone!
        const inZone = kernel.trapZone ? kernel.trapZone(P.x, P.y, tr.x, tr.y, tr.radius) : (Math.hypot(P.x - tr.x, P.y - tr.y) <= tr.radius ? 1 : 0);
        if (inZone && tr.cool <= 0 && !off) {
          if (tr.kind === 'hostile' && activeStrike && !G.reel) {
            tr.cool = 1.6;
            if (tr.id === 'frost_wind_vent') {
              P.hx = (P.hx || 0) - Math.cos(P.a) * 4.5;
              P.hy = (P.hy || 0) - Math.sin(P.a) * 4.5;
              callbacks.sfx.play('wing_flap');
            } else {
              callbacks.hurtPlayer(tr.dmg, tr);
              callbacks.sfx.play(tr.id === 'flame_brazier_jet' ? 'fire_whoosh' : 'clang');
            }
          } else if (tr.kind === 'passive') {
            if (tr.id === 'spring_catapult_pad') {
              const v = impl.springLaunch(1.2, 82, 0.55);
              P.hx = Math.cos(P.a) * v * 0.7;
              P.hy = Math.sin(P.a) * v * 0.7;
              tr.cool = 1.4;
              callbacks.sfx.play('wing_flap');
            } else if (tr.id === 'tar_vat') {
              P.drag = 0.55;
            } else if (tr.id === 'sanctuary_ward_ring') {
              // Calm listening sanctuary: nearby foes hesitate outside the ward!
              for (const a of G.actors) {
                if (!a.dead && !a.friendly && Math.hypot(a.x - tr.x, a.y - tr.y) < tr.radius + 1.2) {
                  a.fearT = Math.max(a.fearT || 0, 1.2);
                }
              }
            } else if (tr.id === 'sundial_switch') {
              tr.cool = 12.0;
              G.trapsDisarmedUntil = t + 12.0;
              callbacks.sfx.play('chime');
              callbacks.onPassive && callbacks.onPassive('sundial', tr);
            } else if (tr.id === 'resonance_pillar') {
              tr.cool = 4.0;
              callbacks.sfx.play('lyre_pluck', { gain: 0.45 });
              callbacks.onPassive && callbacks.onPassive('resonance', tr);
            } else if (tr.id === 'echo_bell_stand') {
              tr.cool = 6.0;
              callbacks.sfx.play('chime');
              callbacks.onPassive && callbacks.onPassive('echo_bell', tr);
            } else if (tr.id === 'chariot_caltrops' && !G.reel) {
              tr.cool = 1.8;
              callbacks.hurtPlayer(tr.dmg, tr);
            }
          }
        }

        // Wile E. Coyote rule: hostile 3D traps also punish monsters lured into them!
        if (tr.kind === 'hostile' && activeStrike && !off && tr.cool <= 0.5) {
          for (const a of G.actors) {
            if (a.dead || a.friendly) continue;
            if (Math.hypot(a.x - tr.x, a.y - tr.y) < tr.radius + 0.25) {
              callbacks.hitActor(a, tr.dmg * 2, 1);
              tr.cool = 1.2;
              break;
            }
          }
        }
      }
    },
  };
}

export function traps3dSelfCheck() {
  const f = [];
  if (TRAP3D_CATALOG.length !== 32) f.push('traps3d: expected 32 trap types, got ' + TRAP3D_CATALOG.length);
  const h = TRAP3D_CATALOG.filter((t) => t.kind === 'hostile').length;
  const p = TRAP3D_CATALOG.filter((t) => t.kind === 'passive').length;
  if (h !== 16 || p !== 16) f.push(`traps3d: expected 16 hostile / 16 passive, got ${h}/${p}`);
  if (new Set(TRAP3D_CATALOG.map((t) => t.id)).size !== 32) f.push('traps3d: duplicate trap id');
  return f;
}
