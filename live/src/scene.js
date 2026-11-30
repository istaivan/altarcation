// scene.js (v0.80): raise the eighteen works. Walls, floors, risers and ceilings are merged per material (Flight of
// the Flightless "hardcore optimization": a handful of draw calls for a 180 x 180 world). Every column order the works
// use is one InstancedMesh (Doric from the Rust-profile twin, Ionic, Persian, Göbekli T-pillars, standing stones);
// every peristyle gets its entablature, metope band and pediments; props are the works' own figures as cards.
import * as THREE from 'three';
import { N, CELL, K, WORKS } from './world.js';
import { art, LOOK } from './art.js';
import { impl, DORIC } from './twins.js';
window.akMark && window.akMark('scene.js');

// wall height per work (m): the cella of Zeus and the Parthenon are tall; Chysauster's house walls are knee-to-head
export const WORK_WALL_H = { olympia: 11, bassae: 7, parthenon: 12, mausoleum: 7, persepolis: 7, cerveteri: 3.2, babylon: 10,
  pergamon: 4.6, nineveh: 4.2, numantia: 3.2, khorsabad: 7.5, chysauster: 2.4, kizil: 7, knossos: 4.2, ur: 4, cashtal: 3.2, jericho: 4.2, gobekli: 2.8,
  hades: 5.5, anabasis: 3.2, olympus: 6, agon: 3.6 };   // v0.95 the realms; v1.50 the games ground (the stadium's embankments)
export const wallH = (wi) => WORK_WALL_H[WORKS[wi]?.id] || 5;

export async function buildScene(world, renderer, onRow) {
  const scene = new THREE.Scene();
  const { kind, floorH, tex, sky, at, work } = world;
  const solid = (x, y) => x < 0 || y < 0 || x >= N || y >= N || kind[at(x, y)] === K.WALL || kind[at(x, y)] === K.PUSH || kind[at(x, y)] === K.VOID;
  const buckets = new Map();
  const bucket = (key, makeMat) => { if (!buckets.has(key)) buckets.set(key, { pos: [], nor: [], uv: [], makeMat }); return buckets.get(key); };
  const quad = (b, p0, p1, p2, p3, n, u0, u1, v0, v1) => {
    for (const [p, uv] of [[p0, [u0, v0]], [p1, [u1, v0]], [p2, [u1, v1]], [p0, [u0, v0]], [p2, [u1, v1]], [p3, [u0, v1]]]) {
      b.pos.push(p[0], p[1], p[2]); b.nor.push(n[0], n[1], n[2]); b.uv.push(uv[0], uv[1]);
    }
  };
  // at most VARIANTS slabs per work on the walls (each variant is one draw call; v0.80 Olympia alone has 62)
  const VARIANTS = 8, nv = (wi) => Math.max(1, Math.min(VARIANTS, art.wallsFor(wi).length));
  const wallMat = (wi, v) => () => { const W = art.wallsFor(wi), Nn = art.normalsFor(wi), i = Math.floor((v % nv(wi)) * W.length / nv(wi)); return { map: W[i], normalMap: Nn[i] }; };   // spread over ALL slabs
  // v0.85 atlases: every slab of a work is used; one draw call per ATLAS (8 slabs). A face maps into its cell; a tall
  // wall stacks cells (an atlas cannot repeat inside one cell).
  const G = 8 / 1024;
  const atlasMat = (wi, a) => () => { const A = art.atlasesFor(wi)[a]; return { map: A.tex, normalMap: A.normal }; };
  const cellOf = (wi, v) => { const A = art.atlasesFor(wi); let total = 0; for (const x of A) total += x.cells; let c = v % Math.max(1, total); for (let a = 0; a < A.length; a++) { if (c < A[a].cells) return [a, c]; c -= A[a].cells; } return [0, 0]; };
  const cellUV = (c) => { const u0 = (c % 4) * 0.25 + G, v1 = 1 - (c >> 2) * 0.5 - G; return [u0, u0 + 0.25 - 2 * G, v1 - 0.5 + 2 * G, v1]; };
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let y = 0; y < N; y++) {
  for (let x = 0; x < N; x++) {
    const k = kind[at(x, y)];
    if (k === K.WALL || k === K.PUSH || k === K.VOID) continue;
    const h = floorH[at(x, y)], wi = work[at(x, y)];
    const x0 = x * CELL, z0 = y * CELL, x1 = x0 + CELL, z1 = z0 + CELL;
    const fb = bucket('floor' + wi, () => ({ map: art.floorsFor(wi)[0] }));
    quad(fb, [x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0], [0, 1, 0], x0 / 4, x1 / 4, z1 / 4, z0 / 4);
    const wh = wallH(wi);
    if (!sky[at(x, y)]) {
      const cb = bucket('ceil' + wi, () => ({ map: art.floorsFor(wi)[0], color: 0x8a7a66 }));
      quad(cb, [x0, h + wh, z0], [x1, h + wh, z0], [x1, h + wh, z1], [x0, h + wh, z1], [0, -1, 0], x0 / 4, x1 / 4, z0 / 4, z1 / 4);
    }
    for (const [dx, dy] of dirs) {
      const nx = x + dx, ny = y + dy;
      const fx = dx > 0 ? x1 : dx < 0 ? x0 : null, fz = dy > 0 ? z1 : dy < 0 ? z0 : null;
      const a = dx !== 0 ? [fx, z0] : [x0, fz], bb = dx !== 0 ? [fx, z1] : [x1, fz];
      const nrm = [-dx, 0, -dy];
      const facing = (p, q) => (dx > 0 || dy < 0) ? [p, q] : [q, p];
      if (solid(nx, ny)) {
        const inside = nx >= 0 && ny >= 0 && nx < N && ny < N;
        const ww = inside ? work[at(nx, ny)] : wi;               // a wall shows the art of the work it belongs to
        const hh = Math.max(wh, wallH(ww));
        const v = inside ? tex[at(nx, ny)] : 0;
        const [p, q] = facing(a, bb);
        const rep = WORKS[ww]?.id === 'olympia' ? hh / 5 : Math.max(1, Math.round(hh / 5));
        if (art.atlasesFor(ww).length) {
          const [ai, ci] = cellOf(ww, v), [u0, u1, v0, v1] = cellUV(ci), b = bucket(`wall${ww}:a${ai}`, atlasMat(ww, ai));
          const n = Math.max(1, Math.round(rep)), seg = hh / n;
          for (let k = 0; k < n; k++) quad(b, [p[0], h + k * seg, p[1]], [q[0], h + k * seg, q[1]], [q[0], h + (k + 1) * seg, q[1]], [p[0], h + (k + 1) * seg, p[1]], nrm, u0, u1, v0, v1);
        } else {
          const b = bucket(`wall${ww}:${v % nv(ww)}`, wallMat(ww, v));
          quad(b, [p[0], h, p[1]], [q[0], h, q[1]], [q[0], h + hh, q[1]], [p[0], h + hh, p[1]], nrm, 0, 1, 0, rep);
        }
      } else {
        const nh = floorH[at(nx, ny)];
        if (nh < h - 0.01) {
          const b = bucket('floor' + wi, null);
          const [p, q] = facing(bb, a);
          quad(b, [p[0], nh, p[1]], [q[0], nh, q[1]], [q[0], h, q[1]], [p[0], h, p[1]], [dx, 0, dy], 0, 1, 0, (h - nh) / 2.5);
        }
      }
    }
  }
    if (onRow && (y & 31) === 31) { onRow((y + 1) / N); await new Promise((r) => setTimeout(r, 0)); }
  }
  const meshes = [];
  for (const [key, b] of buckets) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ roughness: 0.86 }));
    m.userData.makeMat = b.makeMat || buckets.get(key.replace(/:.*/, ''))?.makeMat || (() => ({}));
    m.receiveShadow = true; m.castShadow = key.startsWith('wall');
    scene.add(m); meshes.push(m);
  }
  // doors and locks: stone slabs that slide sideways into the wall
  const doors = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = kind[at(x, y)];
    if (k !== K.DOOR && k !== K.LOCK) continue;
    const ew = solid(x, y - 1) && solid(x, y + 1);
    const wi = work[at(x, y)], h = floorH[at(x, y)], dh = Math.min(6, wallH(wi)) * 0.92;
    const W = art.wallsFor(wi);
    const m = new THREE.Mesh(new THREE.BoxGeometry(ew ? 0.35 : CELL, dh, ew ? CELL : 0.35),
      new THREE.MeshStandardMaterial({ map: W[(tex[at(x, y)] + 1) % W.length], color: k === K.LOCK ? 0xd9c38c : 0xcfc4ae, roughness: 0.7, metalness: k === K.LOCK ? 0.25 : 0 }));
    m.position.set(x * CELL + CELL / 2, h + dh / 2, y * CELL + CELL / 2);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
    doors.push({ x, y, ew, mesh: m, open: 0, want: 0, lock: k === K.LOCK, home: m.position.clone() });
  }
  scene.add(buildColumns(world.columns));
  if (world.furniture && world.furniture.joke && world.furniture.joke.cols) scene.add(buildColumns(world.furniture.joke.cols));
  for (const p of world.peristyles) scene.add(buildEntablature(p));
  const props = buildProps(world.props);
  scene.add(props);
  // sky, sun (its shadow box follows the player: the world is 450 m across), fill, the player's lamp
  scene.background = new THREE.Color(0x9fbfd8);
  scene.fog = new THREE.Fog(0xcfd6d8, 40, 230);
  const hemi = new THREE.HemisphereLight(0xdfeeff, 0x6b5a44, 0.95);
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.4);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = sc.bottom = -60; sc.right = sc.top = 60; sc.near = 10; sc.far = 260; sun.shadow.bias = -0.0006;
  scene.add(hemi, sun, sun.target);
  const lamp = new THREE.PointLight(0xffb070, 0, 18, 1.6);
  scene.add(lamp);
  return { scene, meshes, doors, sun, hemi, lamp, props };
}

export function followSun(view, x, z) {
  view.sun.position.set(x - 60, 90, z - 40); view.sun.target.position.set(x, 0, z); view.sun.target.updateMatrixWorld();
}

// ── columns: one InstancedMesh per order; each instance scaled to its own height and radius ──
function doricGeometry() {
  const rings = 20, seg = 40, pos = [], idx = [], uv = [];
  for (let i = 0; i <= rings; i++) {
    const hy = (i / rings) * DORIC.height;
    for (let j = 0; j <= seg; j++) { const a = (j / seg) * Math.PI * 2, r = impl.columnRadius(hy, a); pos.push(Math.cos(a) * r / DORIC.rBottom, hy / DORIC.height, Math.sin(a) * r / DORIC.rBottom); uv.push(j / seg * 3, i / rings * 4); }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const merge = (parts) => {   // tiny merge of non-indexed copies (no BufferGeometryUtils needed)
  const pos = [], nor = [], uv = [];
  for (const g0 of parts) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...(g.attributes.uv ? g.attributes.uv.array : new Float32Array(g.attributes.position.count * 2))); }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return out;
};
const unit = {
  // unit geometries: radius 1 at the foot, height 1 (scaled per instance); capitals are part of the shape
  doric: () => merge([doricGeometry(), new THREE.CylinderGeometry(1.3, 0.86, 0.07, 28).translate(0, 1.035, 0), new THREE.BoxGeometry(2.5, 0.045, 2.5).translate(0, 1.09, 0)]),
  ionic: () => merge([new THREE.CylinderGeometry(0.86, 1, 1, 24).translate(0, 0.5, 0), new THREE.BoxGeometry(2.6, 0.06, 1.3).translate(0, 1.03, 0), new THREE.CylinderGeometry(0.35, 0.35, 1.4, 12).rotateX(Math.PI / 2).translate(1.1, 1.02, 0), new THREE.CylinderGeometry(0.35, 0.35, 1.4, 12).rotateX(Math.PI / 2).translate(-1.1, 1.02, 0)]),
  persian: () => merge([new THREE.CylinderGeometry(0.9, 1, 0.86, 20).translate(0, 0.43, 0), new THREE.BoxGeometry(4.2, 0.07, 1.2).translate(0, 0.9, 0), new THREE.BoxGeometry(1.4, 0.08, 1.4).translate(1.4, 0.98, 0), new THREE.BoxGeometry(1.4, 0.08, 1.4).translate(-1.4, 0.98, 0)]),
  tpillar: () => merge([new THREE.BoxGeometry(1, 0.8, 2.6).translate(0, 0.4, 0), new THREE.BoxGeometry(1.2, 0.22, 4.4).translate(0, 0.89, 0.6)]),
  standing_stone: () => merge([new THREE.CylinderGeometry(0.55, 1, 1, 6).translate(0, 0.5, 0)]),
  onion: () => merge([new THREE.CylinderGeometry(0.7, 1, 0.64, 16).translate(0, 0.32, 0), new THREE.SphereGeometry(0.36, 14, 10).translate(0, 0.64, 0)]),
  birch: () => merge([new THREE.CylinderGeometry(0.62, 1, 1, 8).translate(0, 0.5, 0)]),
};
function buildColumns(cols) {
  const grp = new THREE.Group();
  const by = {};
  for (const c of cols) (by[c.style] = by[c.style] || []).push(c);
  for (const [style, list] of Object.entries(by)) {
    const geo = (unit[style] || unit.doric)();
    const wi = list[0].work;
    const color = style === 'onion' ? 0xc45a3a : style === 'birch' ? 0xe7efe4 : (style === 'tpillar' || style === 'standing_stone') ? 0xc8bba4 : 0xe8dcc4;
    const mat = new THREE.MeshStandardMaterial({ map: art.floorsFor(wi)[0], color, roughness: 0.8 });
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    list.forEach((c, i) => {
      e.set(0, style === 'tpillar' ? Math.atan2(c.x - (N * CELL) / 2, c.z - (N * CELL) / 2) : 0, 0);
      m4.compose(new THREE.Vector3(c.x, c.y, c.z), q.setFromEuler(e), new THREE.Vector3(c.r, c.h, c.r));
      im.setMatrixAt(i, m4);
    });
    im.castShadow = im.receiveShadow = true;
    grp.add(im);
  }
  return grp;
}
function buildEntablature(p) {
  const grp = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ map: art.wallsFor(p.work)[0], color: 0xe8dcc4, roughness: 0.8 });
  const L = p.maxx - p.minx, W = p.maxz - p.minz, cx = (p.minx + p.maxx) / 2, cz = (p.minz + p.maxz) / 2, top = p.top;
  const box = (w, h, d, x, y, z, mat) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; grp.add(b); };
  const s = Math.max(0.5, Math.min(1, (top - 3) / 10));   // smaller buildings, slimmer beams
  box(L, 1.6 * s, W, cx, top + 0.8 * s, cz, stone);
  const metope = p.metopes && art.special && art.special[p.metopes];
  const band = new THREE.MeshStandardMaterial({ map: metope || art.wallsFor(p.work)[1 % art.wallsFor(p.work).length], roughness: 0.8 });
  if (metope) { metope.wrapS = THREE.RepeatWrapping; metope.repeat.set(6, 1); }
  box(L + 0.1, 1.7 * s, W + 0.1, cx, top + 2.45 * s, cz, band);
  box(L + 1.2 * s, 0.6 * s, W + 1.2 * s, cx, top + 3.6 * s, cz, stone);
  const alongX = L >= W, span = alongX ? W : L, pedH = span * 0.17, ends = alongX ? [p.maxx + 0.6, p.minx - 0.6] : [p.maxz + 0.6, p.minz - 0.6];
  ends.forEach((end, i) => {
    const shape = new THREE.Shape(); shape.moveTo(-span / 2 - 0.6, 0); shape.lineTo(span / 2 + 0.6, 0); shape.lineTo(0, pedH); shape.closePath();
    const g = new THREE.ShapeGeometry(shape), pa = g.attributes.position.array, uv = [];
    for (let k = 0; k < pa.length; k += 3) uv.push((pa[k] + span / 2 + 0.6) / (span + 1.2), pa[k + 1] / pedH);
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const t = p.pediments && art.special && art.special[p.pediments[i]];
    const ped = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t || art.wallsFor(p.work)[0], color: t ? 0xffffff : 0xd8cbb0, roughness: 0.8, side: THREE.DoubleSide }));
    if (alongX) { ped.position.set(end, top + 3.9 * s, cz); ped.rotation.y = i === 0 ? Math.PI / 2 : -Math.PI / 2; } else { ped.position.set(cx, top + 3.9 * s, end); ped.rotation.y = i === 0 ? 0 : Math.PI; }
    grp.add(ped);
  });
  const roof = new THREE.MeshStandardMaterial({ color: 0xb98a62, roughness: 0.9 });
  for (const sd of [-1, 1]) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(alongX ? L + 1.4 : span / 2 / Math.cos(0.33) + 0.6, 0.35, alongX ? span / 2 / Math.cos(0.33) + 0.6 : W + 1.4), roof);
    if (alongX) { r.position.set(cx, top + 3.9 * s + pedH / 2, cz + sd * W / 4); r.rotation.x = sd * 0.33; } else { r.position.set(cx + sd * L / 4, top + 3.9 * s + pedH / 2, cz); r.rotation.z = -sd * 0.33; }
    r.castShadow = true; grp.add(r);
  }
  return grp;
}

// ── props: the works' own figures as standing cards, and a few built shapes (the tower, round houses, pillars) ──
function card(tex, h, aspect) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(h * aspect, h).translate(0, h / 2, 0), new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.8 }));
  m.castShadow = true;
  return m;
}
function buildProps(list) {
  const grp = new THREE.Group();
  const stone = (wi) => new THREE.MeshStandardMaterial({ map: art.wallsFor(wi)[0], color: 0xd8ccb6, roughness: 0.85 });
  for (const p of list) {
    const g = new THREE.Group(); g.position.set(p.x, p.y, p.z);
    g.rotation.y = [Math.PI, -Math.PI / 2, 0, Math.PI / 2][p.face] || 0;
    const sp = art.special && art.special[p.id];
    if (p.id === 'jericho_tower') { const t = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.6, p.size, 32), stone(p.work)); t.position.y = p.size / 2; t.castShadow = t.receiveShadow = true; g.add(t); }
    else if (p.id === 'round_house') { const w = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.3, 1.8, 20), stone(p.work)); w.position.y = 0.9; const r = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.6, 20), new THREE.MeshStandardMaterial({ color: 0x8c7a52, roughness: 1 })); r.position.y = 2.6; g.add(w, r); w.castShadow = r.castShadow = true; }
    else if (p.id === 'nike_pillar') { const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, p.size, 3), stone(p.work)); pl.position.y = p.size / 2; g.add(pl); const nike = art.special && art.special.nike; if (nike) { const c = card(nike, 3.2, nike.userData.aspect || 0.6); c.position.y = p.size; g.add(c); } }
    else if (p.id === 'zan') { const base = new THREE.Mesh(new THREE.BoxGeometry(1, 0.9, 1), stone(p.work)); base.position.y = 0.45; g.add(base); const z = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 1.4, 8), new THREE.MeshStandardMaterial({ color: 0x7a5a2a, metalness: 0.8, roughness: 0.35 })); z.position.y = 1.6; g.add(z); }
    else if (sp) g.add(card(sp, p.size, sp.userData.aspect || 1));
    else {   // a relief chip from the work's own walls, standing like a stele
      const W = art.wallsFor(p.work);
      const st = new THREE.Mesh(new THREE.BoxGeometry(p.size * 0.6, p.size, 0.3), new THREE.MeshStandardMaterial({ map: W[(p.id.length) % W.length], roughness: 0.8 }));
      st.position.y = p.size / 2; st.castShadow = true; g.add(st);
    }
    grp.add(g);
  }
  return grp;
}

// Apply the look ladder to the merged meshes: pop-up (flat, papery), voxel (chunky nearest sampling), relief.
export function applyLook(view, look) {
  for (const m of view.meshes) {
    const spec = m.userData.makeMat ? m.userData.makeMat() : {};
    const old = m.material;
    let mat;
    if (look === LOOK.POPUP) mat = new THREE.MeshLambertMaterial({ map: spec.map, color: spec.color || 0xffffff });
    else if (look === LOOK.VOXEL) mat = new THREE.MeshLambertMaterial({ map: spec.map ? pixelated(spec.map) : null, color: spec.color || 0xffffff });
    else mat = new THREE.MeshStandardMaterial({ map: spec.map, normalMap: spec.normalMap || null, color: spec.color || 0xffffff, roughness: 0.82 });
    m.material = mat;
    if (old && old.dispose) old.dispose();
  }
}
const _pix = new Map();
function pixelated(t) {
  if (_pix.has(t.uuid)) return _pix.get(t.uuid);
  const p = t.clone(); p.magFilter = THREE.NearestFilter; p.minFilter = THREE.NearestMipmapNearestFilter;
  const img = t.image;
  if (img && img.width) { const s = img.width >= 1024 ? 192 : 48; const c = document.createElement('canvas'); c.width = s; c.height = s; c.getContext('2d').drawImage(img, 0, 0, s, s); p.image = c; }
  p.needsUpdate = true;
  _pix.set(t.uuid, p);
  return p;
}
