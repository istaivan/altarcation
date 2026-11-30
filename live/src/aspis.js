// aspis.js (v1.50): THE SHIELD OF ACHILLES, the 3D map. Douglas: "some cool representation in addition to the minimap
// ... that is 3D to handle the heights and belows, sort of a premium minimap display unlock like the Aleph in riders of
// the nine planes is, but translated INTO this game's aesthetic and plot". Hephaestus made it in his house on Olympus
// (Iliad 18.369-617): the earth, the sea and the sky, cities and fields, and the great river Okeanos round its rim
// (18.607). The Oikoumene has that same shape, so the shield shows this world: a bronze relief of every cell, the heights
// of Olympus raised, the depths of Hades sunk, the waters in enamel, and on it the hoplite, the deeds still owed, the
// ways between places. It lies by Hephaestus' anvil at the summit; M then turns tablet -> shield -> off.
// A second small scene, drawn into an inset of the main view (main.js); nothing on it is a word.
import * as THREE from 'three';
import { CELL } from './world.js';
window.akMark && window.akMark('aspis.js');

export const ASPIS_STEP = 3, ASPIS_RISE = 5;   // one relief vertex per 3 cells; heights shown 2.5 times their size
// where the shield hangs on the glass (CSS pixels, top-left origin): low on the right, over the status bar, clear of the
// crosshair (it first hung top centre and covered the aim). hud.js draws its frame there; main.js renders into the square.
export function aspisRect(W, Hh, barH) { const by = Hh - barH, r = Math.round(Math.max(60, Math.min(W * 0.125, by * 0.24))); return { cx: W - r - 18, cy: by - r - 14, r }; }
// the relief height of a cell, in metres: walls stand a little proud, the chasm is shown shallow (it would swallow the view)
export function reliefH(kind, water, h) {
  if (kind === 1 || kind === 3 || kind === 6) return 2.5;
  if (water === 4) return -12;
  if (water === 5 || water === 3) return -2;
  return Math.max(-30, Math.min(70, h)) * ASPIS_RISE * 0.5;   // the summit stands 160 over the rings, the deep hall 60 under
}
// bronze by height: dark at the bottom of Hades, gold at the summit; waters in enamel
export function reliefRGB(kind, water, h) {
  if (kind === 1 || kind === 3 || kind === 6) return [0.32, 0.22, 0.12];
  if (water === 1) return [0.55, 0.12, 0.08];
  if (water === 2) return [0.18, 0.36, 0.62];
  if (water === 3 || water === 5) return [0.16, 0.42, 0.55];
  if (water === 4) return [0.04, 0.04, 0.05];
  if (water === 6) return [0.18, 0.08, 0.22];
  const k = Math.max(0, Math.min(1, (h + 26) / 92));
  return [0.42 + 0.5 * k, 0.28 + 0.48 * k, 0.12 + 0.3 * k];
}
// where each realm's deed is done (the shield and the round gossip both point at the ones still owed)
export function deedSpots(world) {
  const F = world.furniture || {}, out = [], ents = world.entities || [];
  const th = ents.find((e) => e.type === 'captive' && e.id === 'theseus'); if (th) out.push({ id: 'hades', x: th.x, y: th.y });
  const ca = ents.find((e) => e.type === 'cairn'); if (ca) out.push({ id: 'anabasis', x: ca.x, y: ca.y });
  if (F.summit) out.push({ id: 'olympus', x: (F.summit.x0 + F.summit.x1 + 1) / 2, y: (F.summit.y0 + F.summit.y1 + 1) / 2 });
  if (F.race) out.push({ id: 'agon', x: F.race.start.x, y: F.race.start.y });
  return out;
}
export function selfCheck() {
  const f = [];
  if (!(reliefH(0, 0, 64) > reliefH(0, 0, 0) && reliefH(0, 0, -24) < reliefH(0, 0, 0))) f.push('aspis: the summit must stand above the rings and Hades below');
  if (reliefH(0, 4, -40) !== -12 || reliefH(1, 0, 0) !== 2.5) f.push('aspis: chasm and wall relief');
  if (reliefRGB(0, 5, 0)[2] < reliefRGB(0, 0, 0)[2]) f.push('aspis: Okeanos is enamel blue');
  return f;
}

export function makeAspis(world, deedSpots) {
  const N = world.N, S = ASPIS_STEP, G = Math.floor((N - 1) / S) + 1;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 10, 6000);
  const pos = new Float32Array(G * G * 3), col = new Float32Array(G * G * 3), half = (N * CELL) / 2;
  for (let gy = 0; gy < G; gy++) for (let gx = 0; gx < G; gx++) {
    // the cell the vertex shows: a floor in its block if there is one (thin walls would otherwise hide the rooms)
    let bx = Math.min(N - 1, gx * S), by = Math.min(N - 1, gy * S), found = false;
    for (let dy = 0; dy < S && !found; dy++) for (let dx = 0; dx < S && !found; dx++) {
      const x = Math.min(N - 1, gx * S + dx), y = Math.min(N - 1, gy * S + dy), i = y * N + x;
      if (world.kind[i] === 0) { bx = x; by = y; found = true; }
    }
    const i = by * N + bx, k = world.kind[i], w = world.water ? world.water[i] : 0, h = world.floorH[i];
    const v = (gy * G + gx) * 3;
    pos[v] = gx * S * CELL - half; pos[v + 1] = reliefH(k, w, h); pos[v + 2] = gy * S * CELL - half;
    const c = reliefRGB(k, w, h); col[v] = c[0]; col[v + 1] = c[1]; col[v + 2] = c[2];
  }
  const idx = [];
  for (let gy = 0; gy < G - 1; gy++) for (let gx = 0; gx < G - 1; gx++) { const a = gy * G + gx, b = a + 1, c = a + G, d = c + 1; idx.push(a, c, b, b, c, d); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const relief = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.3, roughness: 0.5 }));
  scene.add(relief);
  // the shield itself: a round bronze bed under the world, and the rim
  const R = half * 1.5;
  const bed = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 1.02, 20, 72), new THREE.MeshStandardMaterial({ color: 0x9a7038, metalness: 0.35, roughness: 0.45, emissive: 0x2a1a08, emissiveIntensity: 0.6 }));
  bed.position.y = -24; scene.add(bed);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 14, 10, 96), new THREE.MeshStandardMaterial({ color: 0xe0b850, metalness: 0.45, roughness: 0.3, emissive: 0x4a3410, emissiveIntensity: 0.6 }));
  rim.rotation.x = Math.PI / 2; rim.position.y = -12; scene.add(rim);
  const ocean = new THREE.Mesh(new THREE.RingGeometry(half * 1.43, R * 0.985, 96), new THREE.MeshStandardMaterial({ color: 0x3a86aa, metalness: 0.15, roughness: 0.3, emissive: 0x0c2a3a, emissiveIntensity: 0.8, side: THREE.DoubleSide }));
  ocean.rotation.x = -Math.PI / 2; ocean.position.y = -13.5; scene.add(ocean);
  const field = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshBasicMaterial({ color: 0x120c07, depthTest: false, depthWrite: false }));
  field.position.z = -100; field.scale.setScalar(100 * Math.tan((camera.fov / 2) * Math.PI / 180)); field.renderOrder = -1;
  camera.add(field); scene.add(camera);
  scene.add(new THREE.HemisphereLight(0xfff4dc, 0x6a5030, 1.6));
  const sun = new THREE.DirectionalLight(0xfff0d0, 2.2); sun.position.set(-600, 900, -300); scene.add(sun);
  // markers: the hoplite (a gold cone along the heading), the deeds still owed (pulsing gold), the ways (blue rings)
  const toW = (x, y, lift = 0) => { const ix = Math.max(0, Math.min(N - 1, Math.floor(x))), iy = Math.max(0, Math.min(N - 1, Math.floor(y))), i = iy * N + ix; return new THREE.Vector3(x * CELL - half, reliefH(world.kind[i], world.water ? world.water[i] : 0, world.floorH[i]) + lift, y * CELL - half); };
  const me = new THREE.Mesh(new THREE.ConeGeometry(30, 84, 10), new THREE.MeshBasicMaterial({ color: 0xffe08a }));
  me.rotation.order = 'YXZ'; scene.add(me);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(46, 6, 6, 24), new THREE.MeshBasicMaterial({ color: 0xffffff })); halo.rotation.x = Math.PI / 2; scene.add(halo);
  // the plumb line: from the bronze bed up (or down) to where the hoplite stands, so a height reads at a glance
  const plumb = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, 1, 6), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.7 })); scene.add(plumb);
  const deeds = (deedSpots || []).map((d) => { const m = new THREE.Mesh(new THREE.SphereGeometry(26, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffd76a })); m.position.copy(toW(d.x, d.y, 40)); scene.add(m); return { ...d, m }; });
  const ways = [];
  const way = (x, y, color) => { const m = new THREE.Mesh(new THREE.TorusGeometry(20, 5, 6, 18), new THREE.MeshBasicMaterial({ color })); m.rotation.x = Math.PI / 2; m.position.copy(toW(x, y, 14)); scene.add(m); ways.push(m); };
  for (const g of Object.values(world.gates || {})) way(g[0], g[1], 0x9fd8ff);
  for (const e of world.entities || []) if (e.type === 'herm') way(e.x, e.y, 0x9fd8ff);
  for (const g of (world.furniture && world.furniture.dreamGates) || []) way(g.x, g.y, g.kind === 'ivory' ? 0xf4efe2 : 0xd89a4a);
  const A = {
    // a frame: the hoplite at (x, y) facing a, the deeds done (a Set of realm ids), at time t
    render(renderer, px, py, pa, done, t, rect) {
      const p = toW(px, py, 60);
      me.position.copy(p); me.rotation.set(Math.PI / 2, Math.PI / 2 - pa, 0, 'YXZ');
      halo.position.set(p.x, p.y - 34, p.z);
      const ground = p.y - 60, bedTop = -14; plumb.position.set(p.x, (ground + bedTop) / 2, p.z); plumb.scale.y = Math.max(1, Math.abs(ground - bedTop)); halo.scale.setScalar(1 + 0.25 * Math.sin(t * 5));
      for (const d of deeds) { d.m.visible = !done.has(d.id); const s = 1 + 0.45 * Math.sin(t * 4 + d.x); d.m.scale.setScalar(s); }
      for (const m of ways) { m.rotation.z = t * 1.5; m.material.color.setHSL(0.55 + 0.12 * Math.sin(t * 2 + m.position.x), 0.8, 0.72); }
      // the eye stands behind the hoplite's heading, high over the rim, and looks across the whole shield
      // (55 degrees above the bed, far enough that the whole round of Okeanos is in the eye at 30 degrees)
      const back = pa + Math.PI, D = half * 4.5, lx = p.x * 0.2, lz = p.z * 0.2;
      camera.position.set(lx + Math.cos(back) * D * 0.57, D * 0.82, lz + Math.sin(back) * D * 0.57);
      camera.lookAt(lx, -20, lz);
      camera.aspect = rect.w / rect.h; camera.updateProjectionMatrix();
      const auto = renderer.autoClear;
      renderer.autoClear = false;
      renderer.setScissorTest(true);
      renderer.setScissor(rect.x, rect.y, rect.w, rect.h); renderer.setViewport(rect.x, rect.y, rect.w, rect.h);
      renderer.clearDepth();   // (a clear honours the scissor: only the square forgets the main view's depth)
      renderer.render(scene, camera);
      renderer.setScissorTest(false);
      renderer.autoClear = auto;
    },
    dispose() { scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); },
  };
  return A;
}
