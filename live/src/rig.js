// rig.js: THE PAPER-DOLL RIG (DPS generic, play half; the build half is tools/rig_cutouts.py). Crude limb
// articulation for 2D cut-outs and cards standing in a 3D scene: a creature WALKS, TROTS, GALLOPS, FLAPS or SLITHERS
// instead of gliding, its torso breathes, bobs, rocks, shifts its weight, flinches and lunges, and friendly people
// beckon, talk with their hands, nod, and POINT the way. Two halves, so it travels between DPS games:
//   step(state, plan, input, dt) -> pose      pure numbers (no three.js): a Phaser game drives Containers with it;
//   buildRig(opts) / applyPose(rig, pose)     the three.js assembly: groups pivoting at hips, knees, shoulders, neck.
// Limbs come from the picture when tools/rig_cutouts.py found PLAUSIBLE legs in its alpha (rig.legs); otherwise the
// card keeps its picture whole and is hung on hinged paper limbs cut from its own texture, the way a split-pin paper
// doll is made (rig.card, chips and cameos). Best guess, never learned; LOOK at docs/contact/rigs.jpg.
import * as THREE from 'three';
import { LAYOUT } from './rig_pose.js';
export { PLAN_OF, planFor, step, GAITS, LAYOUT } from './rig_pose.js';
window.akMark && window.akMark('rig.js');

// ---------------------------------------------------------------- three.js half
const geoCache = new Map(), alphaCache = new Map(), eraseCache = new Map();

// the card's lowest opaque edge, column by column (paper limbs are pinned just inside it)
function footline(img) {
  if (!img || !img.width) return () => 0.9;
  if (alphaCache.has(img)) return alphaCache.get(img);
  const N = 48, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, N, N);
  const d = g.getImageData(0, 0, N, N).data, bottom = [];
  for (let x = 0; x < N; x++) { let y = N - 1; while (y > 0 && d[(y * N + x) * 4 + 3] < 120) y--; bottom.push(y / N); }
  const f = (u) => { const i = Math.max(0, Math.min(N - 1, Math.round(u * (N - 1)))); return bottom[i] > 0.05 ? bottom[i] : 0.9; };
  alphaCache.set(img, f);
  return f;
}
// a texture with the moving parts cut out of the torso (the tab overlap stays on both, like a paper doll)
function erased(map, rects, pad) {
  const key = map.uuid + JSON.stringify(rects);
  if (eraseCache.has(key)) return eraseCache.get(key);
  const img = map.image, c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const iw = img.width - pad * 2, ih = img.height - pad * 2;
  for (const [u0, v0, u1, v1] of rects) g.clearRect(pad + u0 * iw, pad + v0 * ih, (u1 - u0) * iw, (v1 - v0) * ih);
  const t = new THREE.CanvasTexture(c); t.colorSpace = map.colorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  eraseCache.set(key, t);
  return t;
}
// a part cut from the picture: rect [u0,v0,u1,v1] (image space), pivot [pu,pv]; geometry origin = the pivot
function partGeo(r, p, w, h, uvf, key) {
  if (geoCache.has(key)) return geoCache.get(key);
  const g = new THREE.PlaneGeometry((r[2] - r[0]) * w, (r[3] - r[1]) * h);
  g.translate(((r[0] + r[2]) / 2 - p[0]) * w, (p[1] - (r[1] + r[3]) / 2) * h, 0);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) { const [a, b] = uvf(r[0] + uv.getX(i) * (r[2] - r[0]), r[3] - uv.getY(i) * (r[3] - r[1])); uv.setXY(i, a, b); }
  geoCache.set(key, g);
  return g;
}
// a paper flap: unit length hanging DOWN from its pin, tapered, textured from a strip of the card's own middle
function flapGeo(uvf, key, taper = 0.62) {
  if (geoCache.has(key)) return geoCache.get(key);
  const g = new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) < -0.5) pos.setX(i, pos.getX(i) * taper);
    const [a, b] = uvf(0.45 + uv.getX(i) * 0.1, 0.35 + (1 - uv.getY(i)) * 0.45); uv.setXY(i, a, b);
  }
  geoCache.set(key, g);
  return g;
}

// opts: { card (the body mesh or voxel figure), sp, w, h, plan, uvf, pad, voxel, rig (manifest), key }
export function buildRig(o) {
  const R = { root: new THREE.Group(), inner: new THREE.Group(), torso: new THREE.Group(), legs: [], arms: [], head: null, hem: null, wings: [], strips: null, mats: [], plan: o.plan };
  const rig = o.rig && !o.voxel ? o.rig : null, face = rig ? rig.face || 1 : 1;
  R.face = face;
  R.root.add(R.inner); R.inner.add(R.torso);
  const L = LAYOUT[o.plan] || LAYOUT.quad;
  const own = rig && !rig.card && rig.legs && rig.legs.length;
  const lift = own ? 0 : L.lift;
  const k = 1 / (1 + lift);                    // the whole doll keeps the creature's height
  R.inner.scale.setScalar(k);
  const pivotY = o.h * 0.45;                   // the torso turns about its middle
  R.torso.position.y = lift * o.h + pivotY;
  o.card.position.y = -pivotY; R.torso.add(o.card);
  // a voxel figure's material is shared by every clone of it: it is never tinted; its paper limbs get their own
  const vox = o.voxel ? new THREE.MeshLambertMaterial({ color: o.avg || 0x9a8a70 }) : null;
  const cardMat = o.voxel ? null : o.card.material;
  const partMat = o.voxel ? vox : rig && rig.erase && rig.erase.length ? cardMat.clone() : cardMat;
  if (cardMat) R.mats.push(cardMat);
  if (vox) R.mats.push(vox);
  if (partMat && cardMat && partMat !== cardMat) { cardMat.map = erased(cardMat.map, rig.erase, o.pad || 0); cardMat.needsUpdate = true; R.mats.push(partMat); }
  const farMat = o.voxel ? vox : partMat.clone();
  if (farMat && !o.voxel) { farMat.color = (farMat.color || new THREE.Color(1, 1, 1)).clone().multiplyScalar(0.72); R.mats.push(farMat); }
  const at = (u, v) => new THREE.Vector3((u - 0.5) * o.w, (1 - v) * o.h - pivotY, 0);
  const mk = (geo, mat, z) => { const m = new THREE.Mesh(geo, mat); m.position.z = z; m.castShadow = true; return m; };
  const flap = (len, wid, near, key) => {     // two-segment paper limb: thigh pinned at the top, shank at the knee
    const geo = o.voxel ? new THREE.BoxGeometry(1, 1, 0.5).translate(0, -0.5, 0) : flapGeo(o.uvf, o.key + ':flap');
    const top = new THREE.Group(), knee = new THREE.Group();
    const a = mk(geo, near ? partMat || vox : farMat, near ? 0.006 : -0.006); a.scale.set(wid, len * 0.52, o.voxel ? wid : 1);
    const b = mk(geo, near ? partMat || vox : farMat, near ? 0.007 : -0.007); b.scale.set(wid * 0.8, len * 0.52, o.voxel ? wid : 1);
    knee.position.y = -len * 0.5; knee.add(b); top.add(a, knee);
    return { top, knee, key };
  };
  if (own) {   // legs from the picture itself
    for (const [i, l] of rig.legs.entries()) {
      const key = (l.role === 'fore' || l.role === 'hind') ? `${l.role}_${l.near ? 'n' : 'f'}` : (l.role || 'l');
      const thighR = [l.r[0], l.r[1], l.r[2], l.knee + 0.02], shankR = [l.r[0], l.knee - 0.02, l.r[2], l.r[3]];
      const top = new THREE.Group(), knee = new THREE.Group();
      top.position.copy(at(l.p[0], l.p[1]));
      const mat = l.near ? partMat : farMat;
      top.add(mk(partGeo(thighR, l.p, o.w, o.h, o.uvf, `${o.key}:leg${i}a`), mat, l.near ? 0.004 : -0.004));
      knee.position.set(0, (l.p[1] - l.knee) * o.h, 0);
      knee.add(mk(partGeo(shankR, [l.p[0], l.knee], o.w, o.h, o.uvf, `${o.key}:leg${i}b`), mat, l.near ? 0.005 : -0.005));
      top.add(knee); R.torso.add(top); R.legs.push({ top, knee, key });
    }
  } else if (L.legs.length) {   // paper limbs pinned inside the card's lowest edge, reaching the ground
    const foot = footline(o.sp.tex && o.sp.tex.image);
    for (const [key, u0, near] of L.legs) {
      const u = face > 0 ? u0 : 1 - u0, v = Math.max(0.5, foot(u) - 0.05);
      const len = (1 - v) * o.h + lift * o.h;
      const f = flap(len, Math.max(L.legW * o.w, 0.05 * o.h), !!near, key);
      f.top.position.copy(at(u, v)); R.torso.add(f.top); R.legs.push(f);
    }
  }
  if (L.arms && (o.plan === 'biped' ? !own && !(rig && rig.card) : true)) {   // arms: paper, pinned at the shoulders (gestures live here)
    for (const near of [0, 1]) {
      const u = 0.5 + (near ? 0.18 : -0.12) * face, len = o.h * 0.36;
      const f = flap(len, Math.max(0.07 * o.w, 0.045 * o.h), !!near, near ? 'n' : 'f');
      f.top.position.copy(at(u, L.arms)); R.torso.add(f.top); R.arms[near] = f;
    }
  }
  if (L.wings) for (const near of [0, 1]) {   // a wing reads only if it is big: most of a body length
    const f = flap(o.w * 0.85, o.h * 0.34, !!near, 'w'); f.top.position.copy(at(0.5 - 0.06 * face, L.wings)); R.torso.add(f.top); R.wings.push(f);
  }
  if (rig && !o.voxel && rig.head && !rig.card) {
    const g = new THREE.Group(); g.position.copy(at(rig.head.p[0], rig.head.p[1]));
    g.add(mk(partGeo(rig.head.r, rig.head.p, o.w, o.h, o.uvf, o.key + ':head'), partMat, 0.003)); R.torso.add(g); R.head = g;
  }
  if (rig && !o.voxel && rig.hem) {
    const g = new THREE.Group(); g.position.copy(at(rig.hem.p[0], rig.hem.p[1]));
    g.add(mk(partGeo(rig.hem.r, rig.hem.p, o.w, o.h, o.uvf, o.key + ':hem'), partMat, 0.002)); R.torso.add(g); R.hem = g;
  }
  if (L.strips && !o.voxel && cardMat) {   // a serpent or a swimmer: the card itself cut into strips that ride a wave
    o.card.visible = false; R.strips = [];
    for (let s = 0; s < L.strips; s++) {
      const r = [s / L.strips, 0, (s + 1) / L.strips + 0.004, 1];
      const m = mk(partGeo(r, [(r[0] + r[2]) / 2, 1], o.w, o.h, o.uvf, `${o.key}:strip${s}`), cardMat, 0);
      m.position.copy(at((r[0] + r[2]) / 2, 1)); R.torso.add(m); R.strips.push(m);
    }
  }
  // far away the doll is just its card: the paper limbs fold away (a head or hem cut from the picture stays)
  R.setDetail = (on) => { if (R.detail === on) return; R.detail = on; for (const f of [...R.legs, ...R.arms.filter(Boolean), ...R.wings]) f.top.visible = on; };
  R.dispose = () => { for (const m of R.mats) if (m !== cardMat) m.dispose && m.dispose(); };
  return R;
}

export function applyPose(R, P, h, mirror) {
  R.inner.scale.x = Math.abs(R.inner.scale.x) * (mirror < 0 ? -1 : 1);
  const T = P.torso, base = R.torso.userData.y0 ?? (R.torso.userData.y0 = R.torso.position.y);
  R.torso.position.set(T.x * h, base + T.y * h, 0);
  R.torso.rotation.z = T.rot; R.torso.scale.set(T.sx, T.sy, 1);
  for (const l of R.legs) { const q = P.legs[l.key] || P.legs[Object.keys(P.legs)[0]] || { a: 0, k: 0 }; l.top.rotation.z = q.a; l.knee.rotation.z = q.k; }
  if (R.arms[1]) { R.arms[1].top.rotation.z = P.arms.n; R.arms[1].knee.rotation.z = P.arms.ne; }
  if (R.arms[0]) { R.arms[0].top.rotation.z = P.arms.f; R.arms[0].knee.rotation.z = P.arms.fe; }
  for (const w of R.wings) w.top.rotation.z = P.wings || -Math.PI / 2 * R.face;
  if (R.head) R.head.rotation.z = P.head;
  if (R.hem) R.hem.rotation.z = P.hem;
  if (R.strips && P.strips) R.strips.forEach((m, i) => { m.position.y = (m.userData.y0 ?? (m.userData.y0 = m.position.y)) + P.strips[i % P.strips.length] * h; });
}
