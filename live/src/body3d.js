// body3d.js: THE 3D VISUAL CORTEX BODY (DPS Cortex 2.00, tools/cortex_rig3d.py -> assets/tex/rig3d.json).
// A hierarchical voxel figure built on the MEASURED joint graph of the work's own cut-out: pelvis -> spine ->
// withers/chest -> neck -> head, hips -> knees -> feet at the body's four corners, wings in their shoulder
// sockets. circa-2010 FPS inter-relations at Wolfenstein voxel grade: boxes parented joint to joint, coloured
// by sampling the cut-out itself (torso bands, head end, leg band), far side darkened like the paper rig.
// The spine governs everything: game.js yaws this body along its heading (never a billboard with a constant
// extra turn), and rig_pose's gait swings the legs about the side axis through the hips.
// Honesty gates, from the Cortex pass (docs/contact/rig3d.jpg, LOOKED at):
//   - 'silhouette'/'relief_chip' with plausible legs in the picture: the measured graph below, as-is.
//   - 'dig_photo'/'oval_chip': the raster is not the animal. The entry carries a DISCLOSED reconstruction
//     (one Cortex primitive composited whole, signed check + Witmer inference levels); spoilers.txt names
//     every one. The joint graph is the plan's generic graph; colours still come from the work's picture.
//   - the joints were generated with Cortex's facing vote; where the looked-at manifest face overrode that
//     vote (pack.face !== pack.spine.face: nin_lion, babylon_sirrush, ur_ram) 'along' is mirrored here, so
//     the head the player sees is the head the relief carves.
//   - known false silhouettes from the montage (per_giant is a multi-figure relief, oly_bull a reclining
//     man): no plausible legs in the picture, so they fall back to the old voxel slab in game.js.
import * as THREE from 'three';
window.akMark && window.akMark('body3d.js');

const PLANS = new Set(['quad', 'biped', 'robed', 'bird']);
const sampleCache = new Map();

// average opaque colour of a region of the cut-out (u right, v DOWN, image space); fallback warm stone
function sampler(img) {
  if (!img || !img.width) return () => new THREE.Color(0.62, 0.55, 0.42);
  if (sampleCache.has(img)) return sampleCache.get(img);
  const N = 64, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, N, N);
  const d = g.getImageData(0, 0, N, N).data;
  const f = (u0, v0, u1, v1) => {
    let r = 0, gg = 0, b = 0, n = 0;
    const x0 = Math.max(0, (u0 * N) | 0), x1 = Math.min(N - 1, Math.ceil(u1 * N)), y0 = Math.max(0, (v0 * N) | 0), y1 = Math.min(N - 1, Math.ceil(v1 * N));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = (y * N + x) * 4; if (d[i + 3] < 110) continue; r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; }
    if (!n) return new THREE.Color(0.62, 0.55, 0.42);
    return new THREE.Color(r / n / 255, gg / n / 255, b / n / 255).convertSRGBToLinear();
  };
  sampleCache.set(img, f);
  return f;
}

// opts: { sp (sprite: tex,w,h), r3 (rig3d.json entry), height (game metres) }
// returns a rig-shaped object (root, legs, arms, wings, head, mats, face, legLenM, setDetail, dispose) or null.
export function buildBody3D(o) {
  const r3 = o.r3;
  if (!r3 || !PLANS.has(r3.plan) || !r3.joints || !r3.joints.length || !r3.fit) return null;
  const isBiped = r3.plan === 'biped' || r3.plan === 'robed';
  const legsMeasured = (r3.legs_in_picture || []).some((l) => l.plausible);
  if ((r3.class === 'silhouette' || r3.class === 'relief_chip') && !isBiped && r3.plan === 'quad' && !legsMeasured) return null; // false silhouette: slab
  const fit = r3.fit, Hf = fit.height_m || 1.7, L = fit.length_m || 1.7, k = o.height / Hf;
  const flip = r3.spine && r3.face !== r3.spine.face ? -1 : 1;   // looked-at face outranks the Cortex vote
  const face = r3.face || 1;                                     // picture space: +1 head at image right
  const J = {};
  for (const j of r3.joints) {
    const [along, up, side] = j.at;
    J[j.name] = new THREE.Vector3(
      (isBiped ? along * Hf : flip * along * L) * k,
      up * Hf * k,
      (isBiped ? side * Hf : side * L) * k);
  }
  if (!J.pelvis) return null;
  const props = r3.proportions || {};
  const torsoD = (fit.depth_m || 0.4) * k * (isBiped ? 0.72 : 1);
  // Torso thickness (vertical) comes from the JOINTS, not proportions.torso_h (that is the hip LINE's height
  // in the picture, 0.706 for the lion: using it built a 1.2 m slab). Spine centre minus hip height, padded
  // a little (composite P4: never shrink-wrap), clamped to half the body height.
  const chestJoint = J.withers || J.chest || J.spine_mid;
  const spineY = (J.pelvis.y + (J.spine_mid ? J.spine_mid.y : J.pelvis.y) + (chestJoint ? chestJoint.y : J.pelvis.y)) / (J.spine_mid ? 3 : 2);
  const hipJoint = J.hip_hind_n || J.hip_fore_n || J.hip_n;
  const hipY = hipJoint ? hipJoint.y : spineY * 0.45;
  const torsoH = isBiped
    ? (props.torso_h || 0.34) * Hf * k * 0.62
    : Math.min(0.5 * o.height, Math.max(0.14 * o.height, (spineY - hipY) * 1.05));
  const legThick = Math.max(0.055, torsoD * 0.26) * (isBiped ? 1.45 : 1);   // human limbs read thin at voxel grade
  const sample = sampler(o.sp.tex && o.sp.tex.image);
  const hipV = r3.hip_v != null ? r3.hip_v : 0.68;              // image v where legs begin (colour bands)
  const uOf = (along) => face > 0 ? along + 0.5 : 0.5 - along;  // spine-frame along -> picture u
  const mats = [];
  const mat = (col, dark) => { const m = new THREE.MeshLambertMaterial({ color: dark ? col.clone().multiplyScalar(0.72) : col }); mats.push(m); return m; };
  const B = { root: new THREE.Group(), spine: new THREE.Group(), legs: [], arms: [], wings: [], head: null,
    mats, plan: r3.plan, face, legLenM: (fit.leg_len_m || o.height * 0.32) * k, body3: true, cls: r3.class };
  B.root.add(B.spine);
  B.spine.position.copy(J.pelvis);
  const rel = (v) => v.clone().sub(J.pelvis);
  const UP = new THREE.Vector3(0, 1, 0);
  // a box spanning joint a -> joint b, cross-section h (up) x d (side), centred on the span
  function span(a, b, h, d, m, parent) {
    const va = rel(a), vb = rel(b), dir = vb.clone().sub(va), len = Math.max(0.01, dir.length());
    const geo = new THREE.BoxGeometry(len, h, d);
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.copy(va.clone().add(vb).multiplyScalar(0.5));
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir.normalize());
    mesh.castShadow = true;
    (parent || B.spine).add(mesh);
    return mesh;
  }
  // a limb: top group at the hip/shoulder, knee group, two boxes hanging joint to joint
  function limb(hip, knee, foot, thick, mNear, mFar, near, key) {
    if (!hip || !foot) return null;
    const top = new THREE.Group(); top.position.copy(rel(hip)); B.spine.add(top);
    const m = near ? mNear : mFar;
    const seg = (a, b, t, parent, origin) => {
      const dir = b.clone().sub(a), len = Math.max(0.01, dir.length());
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(t, len, t), m);
      mesh.position.copy(a.clone().sub(origin).add(b.clone().sub(origin)).multiplyScalar(0.5));
      mesh.quaternion.setFromUnitVectors(UP, dir.normalize().negate());
      mesh.castShadow = true; parent.add(mesh); return mesh;
    };
    let kneeG = null;
    if (knee) {
      const aTop = rel(hip), bKnee = rel(knee);
      aTop.add(aTop.clone().sub(bKnee).multiplyScalar(0.35));   // the thigh runs up INTO the torso, as thighs do
      seg(aTop, bKnee, thick, top, rel(hip));
      kneeG = new THREE.Group(); kneeG.position.copy(rel(knee).sub(rel(hip))); top.add(kneeG);
      seg(rel(knee), rel(foot), thick * 0.78, kneeG, rel(knee));
    } else seg(rel(hip), rel(foot), thick, top, rel(hip));
    return { top, knee: kneeG || new THREE.Group(), key };
  }
  // 'along' here is GEOMETRY along (head at +0.5 after any face flip); uOf maps it into picture space
  const torsoCol = (along) => sample(Math.max(0, uOf(along) - 0.09), 0.12, Math.min(1, uOf(along) + 0.09), Math.max(0.2, hipV - 0.04));
  const chest = J.withers || J.chest || J.spine_mid;
  if (!chest) return null;
  // torso: two spans so the belly can taper; biped torso is one upright box pelvis->chest
  if (isBiped) {
    const m = mat(sample(0.3, 0.18, 0.7, 0.55));
    const hgt = Math.abs(rel(chest).y) + torsoH * 0.4;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(torsoD * 0.55, hgt, torsoD * 1.55), m);
    mesh.position.set(0, rel(chest).y / 2 + torsoH * 0.1, 0); mesh.castShadow = true; B.spine.add(mesh);
    if (r3.plan === 'robed') {  // the robe: a wider skirt to the ground hides the legs, as the carvings do
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(torsoD * 0.62, J.pelvis.y, torsoD * 1.8), mat(sample(0.3, 0.5, 0.7, 0.95)));
      skirt.position.y = rel(new THREE.Vector3(0, 0, 0)).y / 2; skirt.castShadow = true; B.spine.add(skirt);
    }
  } else {
    const midV = J.spine_mid || J.pelvis.clone().add(chest).multiplyScalar(0.5);
    // the torso in six short spans, each coloured from its own band of the picture (voxel grade, not one slab)
    const chain = [J.pelvis, midV, chest];
    for (let s = 0; s < chain.length - 1; s++) for (let i = 0; i < 3; i++) {
      const a = chain[s].clone().lerp(chain[s + 1], i / 3), b = chain[s].clone().lerp(chain[s + 1], (i + 1) / 3);
      const gAlong = (a.x + b.x) / 2 / Math.max(0.01, L * k);
      const taper = 0.9 + 0.1 * Math.sin(Math.PI * ((s * 3 + i + 0.5) / 6));
      span(a, b, torsoH * taper, torsoD * taper, mat(torsoCol(Math.max(-0.45, Math.min(0.45, gAlong)))));
    }
    if (J.tail) span(J.pelvis, J.tail, legThick * 0.7, legThick * 0.7, mat(torsoCol(-0.45), true));
  }
  // neck + head (head on its own group at the neck joint: pose.head turns it)
  if (J.neck && J.head) {
    const headAlong = (props.head_frac || 0.2) * (isBiped ? Hf : L) * k;
    if (!isBiped && J.withers) span(chest, J.neck, torsoH * 0.55, torsoD * 0.6, mat(torsoCol(0.32)));
    const hg = new THREE.Group(); hg.position.copy(rel(J.neck)); B.spine.add(hg); B.head = hg;
    const hm = mat(face > 0 ? sample(0.8, 0.04, 0.99, 0.4) : sample(0.01, 0.04, 0.2, 0.4));
    const hb = new THREE.Mesh(new THREE.BoxGeometry(isBiped ? headAlong * 0.8 : headAlong, headAlong * 0.66, headAlong * 0.6), hm);
    hb.position.copy(rel(J.head).sub(rel(J.neck))); hb.castShadow = true; hg.add(hb);
    if (!isBiped) {   // a muzzle: smaller, lower, forward - the head reads in silhouette (R8)
      const mz = new THREE.Mesh(new THREE.BoxGeometry(headAlong * 0.5, headAlong * 0.4, headAlong * 0.42), hm);
      mz.position.copy(hb.position).add(new THREE.Vector3(headAlong * 0.68, -headAlong * 0.14, 0));
      mz.castShadow = true; hg.add(mz);
    }
  }
  const legColNear = mat(sample(0.1, hipV, 0.9, 0.99)), legColFar = mat(sample(0.1, hipV, 0.9, 0.99), true);
  const limbNames = isBiped
    ? [['l', J.hip_n, J.knee_n, J.foot_n, 1], ['r', J.hip_f, J.knee_f, J.foot_f, 0]]
    : r3.plan === 'bird'
      ? [['l', J.hip_n, null, J.foot_n, 1], ['r', J.hip_f, null, J.foot_f, 0]]
      : [['hind_n', J.hip_hind_n, J.knee_hind_n, J.foot_hind_n, 1], ['hind_f', J.hip_hind_f, J.knee_hind_f, J.foot_hind_f, 0],
      ['fore_n', J.hip_fore_n, J.knee_fore_n, J.foot_fore_n, 1], ['fore_f', J.hip_fore_f, J.knee_fore_f, J.foot_fore_f, 0]];
  for (const [key, hip, knee, foot, near] of limbNames) {
    const l = hip && foot ? limb(hip, knee, foot, legThick, legColNear, legColFar, !!near, key) : null;
    if (l) B.legs.push(l);
  }
  if (isBiped) {
    const armNear = mat(sample(0.62, 0.25, 0.85, 0.6)), armFar = mat(sample(0.15, 0.25, 0.38, 0.6), true);
    const an = J.shoulder_n ? limb(J.shoulder_n, J.elbow_n, J.hand_n, legThick * 0.8, armNear, armFar, true, 'n') : null;
    const af = J.shoulder_f ? limb(J.shoulder_f, J.elbow_f, J.hand_f, legThick * 0.8, armNear, armFar, false, 'f') : null;
    B.arms = [af, an];
  }
  if (r3.plan === 'bird') for (const s of ['n', 'f']) {
    const root = J['wing_root_' + s], tip = J['wing_tip_' + s];
    if (!root || !tip) continue;
    const g = new THREE.Group(); g.position.copy(rel(root)); B.spine.add(g);
    const dir = rel(tip).sub(rel(root)), len = Math.max(0.05, dir.length());
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.34 * L * k, 0.035 * Hf * k, len), mat(sample(0.2, 0.1, 0.8, 0.45), s === 'f'));
    mesh.position.copy(dir.multiplyScalar(0.5)); mesh.castShadow = true; g.add(mesh);
    B.wings.push({ top: g, side: s === 'n' ? 1 : -1 });
  }
  B.setDetail = (on) => {
    if (B.detail === on) return; B.detail = on;
    for (const f of [...B.legs, ...B.arms.filter(Boolean), ...B.wings]) if (f && f.top) f.top.visible = on;
  };
  B.dispose = () => {
    B.root.traverse((m) => { if (m.geometry) m.geometry.dispose(); });
    for (const m of mats) m.dispose();
  };
  return B;
}

// pose is rig_pose.step's plain-numbers pose, computed with face = 1 (this body's head is +x by construction).
export function applyBody3DPose(B, P, h) {
  const T = P.torso, baseY = B.spine.userData.y0 ?? (B.spine.userData.y0 = B.spine.position.y);
  B.spine.position.y = baseY + T.y * h;
  B.spine.rotation.z = T.rot;                       // gallop pitch about the pelvis, along the measured spine
  B.spine.scale.set(T.sx, T.sy, 1);                 // gallop stretch runs ALONG the spine (x), never across it
  for (const l of B.legs) { const q = P.legs[l.key] || { a: 0, k: 0 }; l.top.rotation.z = q.a; if (l.knee) l.knee.rotation.z = q.k; }
  if (B.arms[1]) { B.arms[1].top.rotation.z = P.arms.n; B.arms[1].knee.rotation.z = P.arms.ne; }
  if (B.arms[0]) { B.arms[0].top.rotation.z = P.arms.f; B.arms[0].knee.rotation.z = P.arms.fe; }
  for (const w of B.wings) w.top.rotation.x = w.side * ((P.wings || 0) + Math.PI / 2) * 0.9;   // card flap angle -> flap about the spine
  if (B.head) B.head.rotation.z = P.head;
}
