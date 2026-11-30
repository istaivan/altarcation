// models3d.js: v2.00 8x Environmental 3D Architecture & Monument Suite (32 authentic cultural 3D models).
// Replaces flat placeholder boxes with rich articulated Three.js geometry + Rust WASM arch profiles
// (impl.archProfile) + load-bearing polyasset ASCII STL hero meshes (stl3d.js).
// Every model is strictly matched to its work's historical culture (POLYASSET Reality Check).
import * as THREE from 'three';
import { CELL, WORKS, WORK_INDEX, K, N } from './world.js';
import { art } from './art.js';
import { impl, makeRng } from './twins.js';
import { getStlGeometry } from './stl3d.js';
globalThis.akMark && globalThis.akMark('models3d.js');

export const ENV_MODEL_CATALOG = [
  { id: 'altar_fire_brazier', works: ['olympia', 'parthenon', 'bassae', 'pergamon', 'olympus'], stl: 'temple_altar_brazier', animated: 'flame', scale: 1.0, role: 'sacred_brazier' },
  { id: 'obelisk_stele', works: ['olympia', 'babylon', 'nineveh', 'persepolis', 'khorsabad'], stl: null, animated: null, scale: 1.0, role: 'monument' },
  { id: 'ziggurat_shrine', works: ['ur', 'babylon'], stl: null, animated: 'glow', scale: 1.0, role: 'sanctuary' },
  { id: 'lamassu_plinth', works: ['khorsabad', 'nineveh'], stl: 'lamassu_plinth', animated: null, scale: 1.15, role: 'gateway_plinth' },
  { id: 'pergamon_frieze_arch', works: ['pergamon', 'mausoleum'], stl: null, animated: null, scale: 1.0, role: 'triumphal_arch' },
  { id: 'doric_tholos', works: ['olympia', 'bassae', 'parthenon'], stl: null, animated: null, scale: 1.0, role: 'rotunda' },
  { id: 'ionic_propylon', works: ['mausoleum', 'pergamon'], stl: null, animated: null, scale: 1.0, role: 'colonnade_gate' },
  { id: 'minoan_horns', works: ['knossos'], stl: 'minoan_horns', animated: null, scale: 1.1, role: 'sanctuary_crown' },
  { id: 'minoan_lustral_basin', works: ['knossos'], stl: null, animated: 'shimmer', scale: 1.0, role: 'purification_basin' },
  { id: 'gobekli_totem_pole', works: ['gobekli', 'jericho'], stl: null, animated: null, scale: 1.0, role: 'neolithic_monolith' },
  { id: 'dolmen_trilithon', works: ['cashtal'], stl: null, animated: null, scale: 1.0, role: 'megalith_arch' },
  { id: 'cornish_fogou_arch', works: ['chysauster'], stl: null, animated: null, scale: 1.0, role: 'corbelled_arch' },
  { id: 'kizil_stupa_reliquary', works: ['kizil'], stl: 'kizil_stupa', animated: null, scale: 1.1, role: 'buddhist_stupa' },
  { id: 'etruscan_sarcophagus', works: ['cerveteri'], stl: null, animated: null, scale: 1.0, role: 'chamber_tomb' },
  { id: 'persian_fire_altar', works: ['persepolis', 'anabasis'], stl: 'temple_altar_brazier', animated: 'flame', scale: 1.15, role: 'atashdan' },
  { id: 'ishtar_crenellation', works: ['babylon'], stl: null, animated: null, scale: 1.0, role: 'glazed_battlement' },
  { id: 'olympia_ash_altar', works: ['olympia'], stl: null, animated: 'flame', scale: 1.0, role: 'sacrificial_mound' },
  { id: 'olympia_trophy_stand', works: ['olympia', 'agon', 'anabasis'], stl: null, animated: null, scale: 1.0, role: 'hoplite_panoply' },
  { id: 'stadium_balbis', works: ['agon'], stl: null, animated: null, scale: 1.0, role: 'starting_sill' },
  { id: 'hippodrome_meta', works: ['agon'], stl: null, animated: null, scale: 1.0, role: 'turning_posts' },
  { id: 'hades_styx_dock', works: ['hades'], stl: null, animated: 'lantern', scale: 1.0, role: 'ferry_pier' },
  { id: 'hades_asphodel_urn', works: ['hades', 'cerveteri'], stl: null, animated: null, scale: 1.0, role: 'funerary_urn' },
  { id: 'hades_judge_dais', works: ['hades'], stl: null, animated: 'glow', scale: 1.0, role: 'tribunal_dais' },
  { id: 'olympus_cloud_gazebo', works: ['olympus'], stl: null, animated: 'float', scale: 1.0, role: 'celestial_pavilion' },
  { id: 'olympus_sun_orrery', works: ['olympus', 'parthenon'], stl: null, animated: 'spin', scale: 1.0, role: 'armillary_sphere' },
  { id: 'anabasis_signal_pyre', works: ['anabasis'], stl: null, animated: 'flame', scale: 1.0, role: 'watch_beacon' },
  { id: 'anabasis_supply_wain', works: ['anabasis', 'numantia'], stl: null, animated: null, scale: 1.0, role: 'baggage_wagon' },
  { id: 'gothic_runestone', works: ['gutthiuda'], stl: 'gothic_runestone', animated: null, scale: 1.15, role: 'wulfila_marker' },
  { id: 'gothic_mead_hearth', works: ['gutthiuda'], stl: null, animated: 'flame', scale: 1.0, role: 'camp_cauldron' },
  { id: 'numantia_watch_cairn', works: ['numantia', 'cashtal'], stl: null, animated: null, scale: 1.0, role: 'hillfort_bastion' },
  { id: 'mausoleum_pyramid_cap', works: ['mausoleum', 'bassae'], stl: null, animated: null, scale: 1.0, role: 'stepped_finial' },
  { id: 'oracle_tripod_cauldron', works: ['olympia', 'parthenon', 'pergamon', 'knossos', 'babylon', 'ur', 'hades', 'olympus', 'gutthiuda', 'agon'], stl: 'oracle_tripod', animated: 'oracle', scale: 1.05, role: 'choros_oracle_anchor' },
];

const MAT_PALETTE = {
  marble: () => new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.72, metalness: 0.05 }),
  limestone: () => new THREE.MeshStandardMaterial({ color: 0xcab998, roughness: 0.86, metalness: 0.02 }),
  bronze: () => new THREE.MeshStandardMaterial({ color: 0xb68a42, roughness: 0.36, metalness: 0.78 }),
  gold: () => new THREE.MeshStandardMaterial({ color: 0xe5be52, roughness: 0.28, metalness: 0.88, emissive: 0x3a2806, emissiveIntensity: 0.25 }),
  lapis: () => new THREE.MeshStandardMaterial({ color: 0x244c98, roughness: 0.32, metalness: 0.14 }),
  terracotta: () => new THREE.MeshStandardMaterial({ color: 0xb05832, roughness: 0.78, metalness: 0.04 }),
  obsidian: () => new THREE.MeshStandardMaterial({ color: 0x26222c, roughness: 0.35, metalness: 0.42 }),
  timber: () => new THREE.MeshStandardMaterial({ color: 0x6a492a, roughness: 0.9, metalness: 0.02 }),
  granite: () => new THREE.MeshStandardMaterial({ color: 0x868076, roughness: 0.92, metalness: 0.04 }),
  flame: () => new THREE.MeshBasicMaterial({ color: 0xff9830, transparent: true, opacity: 0.88 }),
  vapor: () => new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.45, side: THREE.DoubleSide }),
};

function makeMatBag() {
  const bag = {};
  for (const [k, fn] of Object.entries(MAT_PALETTE)) bag[k] = fn();
  return bag;
}

/** Build an arch lintel using Rust WASM impl.archProfile(u, span, rise). */
function buildArchRibbon(span, rise, depth, mat) {
  const segs = 12;
  const grp = new THREE.Group();
  for (let i = 0; i < segs; i++) {
    const u0 = -span * 0.5 + (i / segs) * span;
    const u1 = -span * 0.5 + ((i + 1) / segs) * span;
    const um = (u0 + u1) * 0.5;
    const y0 = impl.archProfile(u0, span, rise);
    const y1 = impl.archProfile(u1, span, rise);
    const len = Math.hypot(u1 - u0, y1 - y0) + 0.08;
    const block = new THREE.Mesh(new THREE.BoxGeometry(len, 0.28, depth), mat);
    block.position.set(um, (y0 + y1) * 0.5, 0);
    block.rotation.z = Math.atan2(y1 - y0, u1 - u0);
    block.castShadow = true;
    grp.add(block);
  }
  return grp;
}

function buildSingleEnvModel(id, M, wi) {
  const g = new THREE.Group();
  const entry = ENV_MODEL_CATALOG.find((e) => e.id === id);
  const anims = [];

  // Load-bearing polyasset STL hero geometry if present!
  if (entry && entry.stl) {
    const stlGeo = getStlGeometry(entry.stl);
    if (stlGeo) {
      const mat = id.includes('brazier') || id.includes('tripod') || id.includes('fire') ? M.bronze
        : id.includes('stupa') ? M.terracotta
        : id.includes('runestone') ? M.granite : M.marble;
      const mesh = new THREE.Mesh(stlGeo, mat);
      mesh.scale.setScalar(entry.scale || 1.0);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      g.add(mesh);
      if (entry.animated === 'flame') {
        const fl = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.58, 7), M.flame);
        fl.position.y = 1.48 * (entry.scale || 1);
        g.add(fl); anims.push({ kind: 'flame', mesh: fl });
      } else if (entry.animated === 'oracle') {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 6, 20), M.vapor);
        ring.rotation.x = Math.PI / 2; ring.position.y = 1.55;
        g.add(ring); anims.push({ kind: 'oracle', mesh: ring });
      }
      g.userData.stl = entry.stl;
      return { grp: g, anims };
    }
  }

  // Articulated procedural 3D architectural builders for all 32 distinct models
  const add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
    m.castShadow = true; m.receiveShadow = true;
    g.add(m);
    return m;
  };

  switch (id) {
    case 'altar_fire_brazier':
    case 'persian_fire_altar': {
      add(new THREE.CylinderGeometry(0.52, 0.62, 0.25, 8), M.limestone, 0, 0.125, 0);
      for (let k = 0; k < 3; k++) {
        const a = k * 2.094;
        add(new THREE.CylinderGeometry(0.04, 0.05, 1.15, 6), M.bronze, Math.cos(a) * 0.34, 0.7, Math.sin(a) * 0.34, Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12);
      }
      add(new THREE.CylinderGeometry(0.46, 0.22, 0.3, 12), M.bronze, 0, 1.25, 0);
      const fl = add(new THREE.ConeGeometry(0.24, 0.55, 7), M.flame, 0, 1.62, 0);
      anims.push({ kind: 'flame', mesh: fl });
      break;
    }
    case 'obelisk_stele':
      add(new THREE.BoxGeometry(0.9, 0.35, 0.9), M.limestone, 0, 0.175, 0);
      add(new THREE.CylinderGeometry(0.24, 0.38, 2.8, 4), M.marble, 0, 1.75, 0, 0, Math.PI / 4, 0);
      add(new THREE.ConeGeometry(0.24, 0.45, 4), M.gold, 0, 3.37, 0, 0, Math.PI / 4, 0);
      break;
    case 'ziggurat_shrine':
      add(new THREE.BoxGeometry(1.8, 0.45, 1.8), M.terracotta, 0, 0.225, 0);
      add(new THREE.BoxGeometry(1.3, 0.45, 1.3), M.terracotta, 0, 0.675, 0);
      add(new THREE.BoxGeometry(0.82, 0.55, 0.82), M.lapis, 0, 1.175, 0);
      add(new THREE.BoxGeometry(0.42, 0.12, 0.42), M.gold, 0, 1.5, 0);
      break;
    case 'lamassu_plinth':
      add(new THREE.BoxGeometry(1.5, 0.42, 0.95), M.limestone, 0, 0.21, 0);
      add(new THREE.BoxGeometry(1.22, 1.15, 0.72), M.marble, 0, 0.98, 0);
      add(new THREE.CylinderGeometry(0.24, 0.28, 0.45, 10), M.gold, 0.45, 1.72, 0);
      add(new THREE.BoxGeometry(0.85, 0.62, 0.14), M.bronze, -0.1, 1.28, 0.38, 0, 0, 0.25);
      add(new THREE.BoxGeometry(0.85, 0.62, 0.14), M.bronze, -0.1, 1.28, -0.38, 0, 0, 0.25);
      break;
    case 'pergamon_frieze_arch': {
      add(new THREE.BoxGeometry(0.42, 2.4, 0.52), M.marble, -1.0, 1.2, 0);
      add(new THREE.BoxGeometry(0.42, 2.4, 0.52), M.marble, 1.0, 1.2, 0);
      const arch = buildArchRibbon(2.0, 0.95, 0.54, M.marble);
      arch.position.y = 2.15; g.add(arch);
      add(new THREE.BoxGeometry(2.6, 0.26, 0.62), M.gold, 0, 3.25, 0);
      break;
    }
    case 'doric_tholos':
      add(new THREE.CylinderGeometry(1.15, 1.25, 0.28, 16), M.marble, 0, 0.14, 0);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        add(new THREE.CylinderGeometry(0.09, 0.11, 2.1, 10), M.marble, Math.cos(a) * 0.92, 1.32, Math.sin(a) * 0.92);
      }
      add(new THREE.ConeGeometry(1.22, 0.78, 16), M.terracotta, 0, 2.75, 0);
      break;
    case 'ionic_propylon':
      for (const sx of [-0.95, 0.95]) {
        add(new THREE.CylinderGeometry(0.14, 0.16, 2.5, 12), M.marble, sx, 1.25, 0);
        add(new THREE.CylinderGeometry(0.11, 0.11, 0.34, 8), M.gold, sx - 0.16, 2.52, 0, Math.PI / 2, 0, 0);
        add(new THREE.CylinderGeometry(0.11, 0.11, 0.34, 8), M.gold, sx + 0.16, 2.52, 0, Math.PI / 2, 0, 0);
      }
      add(new THREE.BoxGeometry(2.55, 0.32, 0.52), M.marble, 0, 2.72, 0);
      break;
    case 'minoan_horns':
      add(new THREE.BoxGeometry(1.5, 0.32, 0.52), M.limestone, 0, 0.16, 0);
      add(new THREE.ConeGeometry(0.24, 1.25, 6), M.marble, -0.52, 0.9, 0, 0, 0, 0.22);
      add(new THREE.ConeGeometry(0.24, 1.25, 6), M.marble, 0.52, 0.9, 0, 0, 0, -0.22);
      break;
    case 'minoan_lustral_basin':
      add(new THREE.BoxGeometry(1.8, 0.32, 1.8), M.terracotta, 0, 0.16, 0);
      add(new THREE.BoxGeometry(1.36, 0.14, 1.36), M.lapis, 0, 0.3, 0);
      for (const [sx, sz] of [[-0.78, -0.78], [0.78, -0.78], [-0.78, 0.78], [0.78, 0.78]]) {
        add(new THREE.CylinderGeometry(0.09, 0.07, 1.35, 10), M.terracotta, sx, 0.95, sz);
      }
      break;
    case 'gobekli_totem_pole':
      add(new THREE.CylinderGeometry(0.26, 0.34, 2.6, 8), M.limestone, 0, 1.3, 0);
      for (let k = 0; k < 3; k++) add(new THREE.BoxGeometry(0.68 - k * 0.1, 0.24, 0.44), M.granite, 0, 0.65 + k * 0.78, 0);
      break;
    case 'dolmen_trilithon':
      add(new THREE.BoxGeometry(0.45, 2.0, 0.55), M.granite, -0.78, 1.0, 0, 0, 0, -0.05);
      add(new THREE.BoxGeometry(0.45, 2.0, 0.55), M.granite, 0.78, 1.0, 0, 0, 0, 0.05);
      add(new THREE.BoxGeometry(2.35, 0.48, 0.85), M.granite, 0, 2.22, 0);
      break;
    case 'cornish_fogou_arch': {
      add(new THREE.BoxGeometry(0.45, 1.6, 0.7), M.granite, -0.82, 0.8, 0);
      add(new THREE.BoxGeometry(0.45, 1.6, 0.7), M.granite, 0.82, 0.8, 0);
      const arch = buildArchRibbon(1.65, 0.82, 0.72, M.granite);
      arch.position.y = 1.45; g.add(arch);
      break;
    }
    case 'kizil_stupa_reliquary':
      add(new THREE.BoxGeometry(1.5, 0.45, 1.5), M.terracotta, 0, 0.225, 0);
      add(new THREE.SphereGeometry(0.68, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), M.limestone, 0, 0.45, 0);
      add(new THREE.CylinderGeometry(0.05, 0.08, 0.9, 8), M.gold, 0, 1.42, 0);
      for (let k = 0; k < 3; k++) add(new THREE.TorusGeometry(0.24 - k * 0.05, 0.03, 6, 14), M.gold, 0, 1.25 + k * 0.22, 0, Math.PI / 2, 0, 0);
      break;
    case 'etruscan_sarcophagus':
      add(new THREE.BoxGeometry(1.75, 0.75, 0.86), M.terracotta, 0, 0.375, 0);
      add(new THREE.BoxGeometry(1.88, 0.16, 0.94), M.limestone, 0, 0.82, 0);
      add(new THREE.SphereGeometry(0.18, 10, 8), M.terracotta, -0.32, 1.05, 0);
      add(new THREE.SphereGeometry(0.17, 10, 8), M.terracotta, 0.22, 1.04, 0);
      break;
    case 'ishtar_crenellation':
      add(new THREE.BoxGeometry(1.9, 1.25, 0.45), M.lapis, 0, 0.625, 0);
      for (let k = -1; k <= 1; k++) {
        add(new THREE.BoxGeometry(0.45, 0.36, 0.48), M.lapis, k * 0.62, 1.43, 0);
        add(new THREE.BoxGeometry(0.24, 0.24, 0.5), M.gold, k * 0.62, 1.72, 0);
      }
      break;
    case 'olympia_ash_altar': {
      add(new THREE.ConeGeometry(1.18, 0.88, 14), M.granite, 0, 0.44, 0);
      add(new THREE.TorusGeometry(0.75, 0.05, 6, 18), M.bronze, 0, 0.48, 0, Math.PI / 2, 0, 0);
      const fl = add(new THREE.ConeGeometry(0.22, 0.52, 7), M.flame, 0, 1.05, 0);
      anims.push({ kind: 'flame', mesh: fl });
      break;
    }
    case 'olympia_trophy_stand':
      add(new THREE.CylinderGeometry(0.06, 0.08, 2.0, 8), M.timber, 0, 1.0, 0);
      add(new THREE.BoxGeometry(1.1, 0.08, 0.08), M.timber, 0, 1.55, 0);
      add(new THREE.CylinderGeometry(0.26, 0.22, 0.55, 10), M.bronze, 0, 1.42, 0);
      add(new THREE.SphereGeometry(0.2, 10, 8), M.gold, 0, 1.98, 0);
      add(new THREE.CylinderGeometry(0.38, 0.38, 0.06, 16), M.bronze, 0.45, 1.38, 0.08, Math.PI / 2, 0, 0);
      break;
    case 'stadium_balbis':
      add(new THREE.BoxGeometry(2.2, 0.16, 0.62), M.marble, 0, 0.08, 0);
      add(new THREE.BoxGeometry(2.15, 0.04, 0.06), M.obsidian, 0, 0.17, -0.14);
      add(new THREE.BoxGeometry(2.15, 0.04, 0.06), M.obsidian, 0, 0.17, 0.14);
      break;
    case 'hippodrome_meta':
      add(new THREE.CylinderGeometry(0.78, 0.86, 0.34, 14), M.marble, 0, 0.17, 0);
      for (let k = 0; k < 3; k++) {
        const a = k * 2.094;
        add(new THREE.ConeGeometry(0.16, 1.95, 10), M.bronze, Math.cos(a) * 0.36, 1.3, Math.sin(a) * 0.36);
        add(new THREE.SphereGeometry(0.09, 8, 6), M.gold, Math.cos(a) * 0.36, 2.32, Math.sin(a) * 0.36);
      }
      break;
    case 'hades_styx_dock': {
      add(new THREE.BoxGeometry(1.9, 0.14, 1.15), M.timber, 0, 0.25, 0);
      add(new THREE.CylinderGeometry(0.08, 0.09, 2.0, 8), M.obsidian, -0.78, 1.0, -0.4);
      const fl = add(new THREE.OctahedronGeometry(0.18), M.vapor, -0.78, 2.08, -0.4);
      anims.push({ kind: 'oracle', mesh: fl });
      break;
    }
    case 'hades_asphodel_urn':
      add(new THREE.CylinderGeometry(0.42, 0.48, 0.24, 12), M.obsidian, 0, 0.12, 0);
      add(new THREE.LatheGeometry([[0, 0], [0.22, 0.05], [0.42, 0.45], [0.34, 0.95], [0.16, 1.25], [0.24, 1.48]].map((p) => new THREE.Vector2(p[0], p[1])), 14), M.obsidian, 0, 0.24, 0);
      add(new THREE.TorusGeometry(0.38, 0.03, 6, 16), M.gold, 0, 0.85, 0, Math.PI / 2, 0, 0);
      break;
    case 'hades_judge_dais':
      add(new THREE.BoxGeometry(2.1, 0.36, 1.1), M.obsidian, 0, 0.18, 0);
      for (const sx of [-0.66, 0, 0.66]) add(new THREE.BoxGeometry(0.46, 1.25, 0.48), M.obsidian, sx, 0.98, -0.2);
      add(new THREE.BoxGeometry(2.0, 0.08, 0.08), M.gold, 0, 0.38, 0.5);
      break;
    case 'olympus_cloud_gazebo': {
      add(new THREE.CylinderGeometry(1.1, 1.18, 0.22, 16), M.marble, 0, 0.11, 0);
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + 0.78;
        add(new THREE.CylinderGeometry(0.08, 0.09, 2.2, 8), M.gold, Math.cos(a) * 0.85, 1.28, Math.sin(a) * 0.85);
      }
      add(new THREE.SphereGeometry(1.05, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), M.gold, 0, 2.35, 0);
      break;
    }
    case 'olympus_sun_orrery': {
      add(new THREE.CylinderGeometry(0.32, 0.45, 0.95, 12), M.marble, 0, 0.475, 0);
      const orb = new THREE.Group(); orb.position.y = 1.65;
      orb.add(new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), M.gold));
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.035, 6, 22), M.bronze);
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.03, 6, 22), M.gold); r2.rotation.x = Math.PI / 3;
      orb.add(r1, r2); g.add(orb);
      anims.push({ kind: 'spin', mesh: orb });
      break;
    }
    case 'anabasis_signal_pyre': {
      for (const [sx, sz] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) add(new THREE.CylinderGeometry(0.06, 0.07, 1.9, 6), M.timber, sx, 0.95, sz);
      add(new THREE.BoxGeometry(1.15, 0.22, 1.15), M.timber, 0, 1.85, 0);
      const fl = add(new THREE.ConeGeometry(0.36, 0.8, 7), M.flame, 0, 2.3, 0);
      anims.push({ kind: 'flame', mesh: fl });
      break;
    }
    case 'anabasis_supply_wain':
      add(new THREE.BoxGeometry(1.75, 0.65, 1.05), M.timber, 0, 0.85, 0);
      for (const [sx, sz] of [[-0.6, -0.58], [0.6, -0.58], [-0.6, 0.58], [0.6, 0.58]]) add(new THREE.TorusGeometry(0.34, 0.06, 6, 14), M.timber, sx, 0.38, sz);
      break;
    case 'gothic_runestone':
      add(new THREE.BoxGeometry(0.85, 2.25, 0.28), M.granite, 0, 1.125, 0);
      add(new THREE.BoxGeometry(0.55, 1.5, 0.31), M.bronze, 0, 1.18, 0);
      break;
    case 'gothic_mead_hearth': {
      add(new THREE.TorusGeometry(0.68, 0.14, 6, 12), M.granite, 0, 0.14, 0, Math.PI / 2, 0, 0);
      add(new THREE.SphereGeometry(0.4, 12, 10, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.65), M.obsidian, 0, 0.72, 0);
      const fl = add(new THREE.ConeGeometry(0.28, 0.4, 7), M.flame, 0, 0.3, 0);
      anims.push({ kind: 'flame', mesh: fl });
      break;
    }
    case 'numantia_watch_cairn':
      add(new THREE.CylinderGeometry(0.75, 0.98, 1.5, 10), M.granite, 0, 0.75, 0);
      add(new THREE.CylinderGeometry(0.84, 0.76, 0.35, 10), M.limestone, 0, 1.65, 0);
      break;
    case 'mausoleum_pyramid_cap':
      for (let k = 0; k < 4; k++) add(new THREE.BoxGeometry(1.7 - k * 0.36, 0.28, 1.7 - k * 0.36), M.marble, 0, 0.14 + k * 0.28, 0);
      add(new THREE.OctahedronGeometry(0.24), M.gold, 0, 1.42, 0);
      break;
    case 'oracle_tripod_cauldron':
    default: {
      for (let k = 0; k < 3; k++) {
        const a = k * 2.094;
        add(new THREE.CylinderGeometry(0.045, 0.055, 1.25, 6), M.bronze, Math.cos(a) * 0.36, 0.62, Math.sin(a) * 0.36);
      }
      add(new THREE.SphereGeometry(0.38, 12, 10, 0, Math.PI * 2, Math.PI * 0.38, Math.PI * 0.62), M.gold, 0, 1.12, 0);
      const ring = add(new THREE.TorusGeometry(0.44, 0.045, 6, 20), M.vapor, 0, 1.52, 0, Math.PI / 2, 0, 0);
      anims.push({ kind: 'oracle', mesh: ring });
      break;
    }
  }
  return { grp: g, anims };
}

/**
 * Deterministically scatter culturally matched 3D architectural models across all 23 works on its own
 * expandRng stream (never touches world.js's primary RNG stream!).
 */
export function buildEnvModels3D(world, scene) {
  const M = makeMatBag();
  const rng = makeRng(((world.seed || 404) ^ 0x8F01D) >>> 0);
  const root = new THREE.Group();
  const anims = [];
  const placed = [];
  const { kind, floorH, work, reach, at, zones } = world;
  const ok = (x, y) => x >= 2 && y >= 2 && x < N - 2 && y < N - 2 && kind[at(x, y)] === K.FLOOR && reach[at(x, y)];
  const used = new Set();

  // Keep entity cells clear so models never block doors, medallions, NPCs, or player spawn
  for (const e of world.entities || []) {
    const cx = Math.floor(e.x), cy = Math.floor(e.y);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) used.add((cx + dx) + ',' + (cy + dy));
  }
  if (world.start) {
    const sx = Math.floor(world.start.x), sy = Math.floor(world.start.y);
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) used.add((sx + dx) + ',' + (sy + dy));
  }

  // Ensure every single one of the 32 catalog models is placed across its authentic cultural works (~12-16 per work = ~300+ models!)
  for (const [wi, w] of WORKS.entries()) {
    const matching = ENV_MODEL_CATALOG.filter((e) => e.works.includes(w.id));
    if (!matching.length) continue;
    const zList = (zones || []).filter((z) => z.wi === wi);
    const targetCount = Math.min(16, Math.max(8, matching.length * 3));
    let count = 0;
    for (let attempt = 0; attempt < targetCount * 18 && count < targetCount; attempt++) {
      let x = 0, y = 0;
      if (zList.length) {
        const z = zList[rng.int(zList.length)];
        const [[x0, y0], [x1, y1]] = z.cells;
        x = Math.min(x0, x1) + rng.int(Math.abs(x1 - x0) + 1);
        y = Math.min(y0, y1) + rng.int(Math.abs(y1 - y0) + 1);
      } else break;
      const key = x + ',' + y;
      if (!ok(x, y) || used.has(key)) continue;
      // Place models near a wall or open floor margin (never blocking 1-cell choke doorways)
      const openNeighbors = [ok(x + 1, y), ok(x - 1, y), ok(x, y + 1), ok(x, y - 1)].filter(Boolean).length;
      if (openNeighbors < 3) continue;
      used.add(key);
      const spec = matching[count % matching.length];
      const built = buildSingleEnvModel(spec.id, M, wi);
      built.grp.position.set((x + 0.5) * CELL, floorH[at(x, y)], (y + 0.5) * CELL);
      built.grp.rotation.y = (rng.int(4)) * (Math.PI / 2);
      root.add(built.grp);
      for (const a of built.anims) anims.push(a);
      placed.push({ id: spec.id, work: w.id, x: x + 0.5, y: y + 0.5, stl: built.grp.userData.stl || null });
      count++;
    }
  }
  scene.add(root);

  return {
    root,
    placed,
    catalogCount: ENV_MODEL_CATALOG.length,
    update(t, dt) {
      for (let i = 0; i < anims.length; i++) {
        const a = anims[i];
        if (a.kind === 'flame') {
          const s = 0.88 + 0.22 * Math.sin(t * 9.5 + i * 1.7);
          a.mesh.scale.set(1, s, 1);
        } else if (a.kind === 'spin') {
          a.mesh.rotation.y += dt * 0.7;
          a.mesh.rotation.z = Math.sin(t * 0.6 + i) * 0.2;
        } else if (a.kind === 'oracle') {
          a.mesh.rotation.z += dt * 1.4;
          const s = 0.92 + 0.14 * Math.sin(t * 3.2 + i);
          a.mesh.scale.setScalar(s);
        }
      }
    },
  };
}
