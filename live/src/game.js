// game.js: the Wolfenstein-genre loop over the three works. Positions are in CELLS (x east, y south);
// the scene is in metres (cell * CELL). Every collision and ray goes through the kernel (C via Wasm when
// live, twins.makeKernel otherwise). No text: everything the player must know is a picture, a sound or a voice.
import * as THREE from 'three';
import { N, C, CELL, K, BESTIARY, PEOPLE, PICKUPS, WORKS, WORK_INDEX, REALMS, CHASM_H } from './world.js';
import { wallH } from './scene.js';
import { art, LOOK, spriteFor, popupTexture, voxelFigure, drawGlyph } from './art.js';
import { ST, impl, makeRng, GRID_MAX } from './twins.js';
import { planFor, step as rigStep, buildRig, applyPose } from './rig.js';
import { buildBody3D, applyBody3DPose } from './body3d.js';
import { makeArcade, HEROES } from './arcade.js';
import { makeRites } from './rites.js';
import { progress as journeyProgress, entityKeys, fitsWorld, seenUnpack, farthest, PLAYER_KEPT } from './journey.js';
import { hopliteSlide, chargeScale, shearRoll, lampSight, cycleIndex, WATER_PAL, diskosBounce } from './fps_feel.js';
import { senseRadius, seamOpens, hookPull, mouthHop, slabOpen } from './veil.js';
import { beside, quarry, mayTake, duelOn, rayHits, scoreHit } from './coop.js';
import { cueOf } from './songs.js';
import { deedSpots } from './aspis.js';
import { buildEnvModels3D } from './models3d.js';
import { buildTraps3D } from './traps3d.js';
import { evaluateChronicle } from './chronicle.js';
window.akMark && window.akMark('game.js');

export const WEAPONS = [
  { id: 'xiphos', dmg: 16, rate: 0.42, range: 1.5, melee: true, ammo: null, sfx: 'swing' },
  { id: 'sling', dmg: 11, rate: 0.5, range: 30, ammo: 'sling', sfx: 'sling' },
  { id: 'gastraphetes', dmg: 34, rate: 1.1, range: 40, ammo: 'bow', pierce: 2, sfx: 'bow' },
  { id: 'keraunos', dmg: 46, rate: 0.85, range: 36, ammo: 'bolt', chain: 2, sfx: 'thunder' },
  // v0.95 (arcade.js): the Delium fire-tube (Thucydides 4.100) and the Cyclopes' thunderbolt, whole for a while
  { id: 'delium', dmg: 7, rate: 0.09, range: 5, ammo: 'pitch', sfx: 'fire_whoosh' },
  { id: 'cyclopes', dmg: 40, rate: 0.16, range: 40, ammo: null, chain: 3, sfx: 'thunder' },
  // v1.00: Apollo's arrows (Bassae, and the plateau of Olympus). Pierce, or spread, or bend, by the blessing carried.
  { id: 'apollo', dmg: 22, rate: 0.32, range: 28, ammo: 'light', pierce: 4, sfx: 'bow' },
  // v1.15: the diskos of the pentathlon. It travels, and it glances once off marble.
  { id: 'diskos', dmg: 28, rate: 0.7, range: 26, ammo: 'diskos', sfx: 'sling' },
  // v1.50 four more (Douglas: "more than two"; Uprising's weapon classes, re-told): Heracles' club (slow; it throws
  // beasts back and breaks a cracked block), the boxer's himantes (quick blows; every third stuns), Hermes' herald's
  // staff (its bolt grows stronger the farther it flies), the pentathlon javelin (thrown; it flies until it strikes)
  { id: 'club', dmg: 40, rate: 0.95, range: 1.8, melee: true, knock: 1.6, ammo: null, sfx: 'swing' },
  { id: 'himantes', dmg: 9, rate: 0.2, range: 1.4, melee: true, ammo: null, sfx: 'kick' },
  { id: 'kerykeion', dmg: 6, rate: 1.0, range: 40, ammo: null, staff: true, sfx: 'shimmer' },
  { id: 'akon', dmg: 34, rate: 0.9, range: 30, ammo: 'javelin', thrown: true, sfx: 'sling' },
];
// v0.80: creatures are keyed by WORK and id: a lion at Persepolis is not the Nineveh lion (its own art, its own numbers)
const DEF = Object.fromEntries([...BESTIARY, ...PEOPLE.map((p) => ({ ...p, hp: 999, speed: 0.6, bite: 0, armor: 0, reach: 0 }))].map((d) => [d.work + ':' + d.id, d]));

export function makeGame(ctx) {
  const { world, view, kernel, sfx, voice, camera } = ctx;
  const { kind, floorH, ring, at, work } = world;
  const rng = makeRng(world.seed || 404);
  const G = {
    world, t: 0, look: art.look, actors: [], items: [], traps: [], medallions: [], shots: [], slicks: [], events: [],
    player: { x: world.start.x, y: world.start.y, a: world.start.angle, pitch: 0, hp: 100, lives: 3, score: 0, weapon: 1,
      owned: [true, true, false, false, false, false, false, false, false, false, false, false], ammo: { sling: 24, bow: 0, bolt: 0, pitch: 0, light: 0, diskos: 0, javelin: 0 }, keys: new Set(), cool: 0, hurtT: 0, flashT: 0, bob: 0, vx: 0, vy: 0, slide: 0, checkpoint: null, kills: 0, secrets: 0,
      oil: 100, lamp: true, map: false, view3d: false, charge: 0, breath: 1, burstT: 0, hx: 0, hy: 0, guard: false, drag: 1,
      glass: false, scry: false, plan: false, hook: false, knownRings: null, mouthT: 0 },
    over: false, won: false, feed: [], medals: new Set(), omen: null, nextOmen: 75, flash: 0,
    // the journey (journey.js): the works stood in, the keeper main.js hangs here, and the stamp the glass shows
    visited: new Set(), deeds: new Set(), keep: null, stampT: 0, stampId: null, wholeSaid: false, wonOnce: false,
    // v2.00 CHOROS vocal flow + 8x 3D models/traps + Eightfold Chronicle runtime state (kept off P to preserve PLAYER_KEPT!)
    voiceRef: voice, trapsSprung: 0, passiveTriggered: 0, jokesHeard: 0, trapsDisarmedUntil: 0, tutFlags: {},
  };
  if (voice && voice.setKernel) voice.setKernel(kernel);
  G.player.checkpoint = { x: world.start.x, y: world.start.y, a: world.start.angle };

  // ── kernel grid: 1 = blocks bodies and rays ──
  const syncCell = (x, y) => {
    const k = kind[at(x, y)];
    let s = k === K.WALL || k === K.PUSH || k === K.COLUMN || k === K.VOID ? 1 : 0;
    if (k === K.DOOR || k === K.LOCK) { const d = view.doors.find((q) => q.x === x && q.y === y); s = d && d.open > 0.85 ? 0 : 1; }
    kernel.cells[y * GRID_MAX + x] = s;
  };
  kernel.setSize(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) syncCell(x, y);
  const veil = world.veil || { seams: [], rings: [], mouths: [], pits: [], braziers: [] };
  const VEIL_TINT = { hand: 0x6a3a22, pitch: 0x24160e, diskos: 0xd9d0c0, bolt: 0xc4a45a, sprint: 0x8a7355, shot: 0x5a3418, slab: 0x3e3e3e };
  for (const s of veil.seams) {
    const d = view.doors.find((q) => q.x === s.x && q.y === s.y);
    if (!d) continue;
    d.veilTool = s.tool; d.period = s.period || 2.6; d.lock = true; d.closeAt = 1e9;
    if (d.mesh.material && d.mesh.material.color) d.mesh.material.color.setHex(VEIL_TINT[s.tool] || 0x6a3a22);
  }
  function openVeil(x, y, tool) {
    const d = view.doors.find((q) => q.x === x && q.y === y && q.veilTool === tool);
    if (!d || d.want > 0) return false;
    const have = {
      glass: P.glass, pitch: tool === 'pitch', diskos: tool === 'diskos', bolt: tool === 'bolt', club: tool === 'club',
      run: tool === 'sprint', shot: tool === 'shot',
    };
    if (!seamOpens(tool, have)) return false;
    d.want = 1; sfx.play(tool === 'pitch' ? 'fire_whoosh' : 'pushwall');
    voice.event(tool === 'hand' ? 'glass' : 'secret', 1);
    P.secrets++; P.score += 150;
    return true;
  }
  const hAt = (x, y) => { const ix = Math.floor(x), iy = Math.floor(y); return ix >= 0 && iy >= 0 && ix < N && iy < N ? floorH[at(ix, iy)] : 0; };
  G.floorAt = hAt;

  // ── actors: creatures lie flat in the book until they see you, then fold up ──
  const scene = view.scene;
  for (const r of veil.rings) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.05, 8, 18), new THREE.MeshStandardMaterial({ color: 0xd5e6f2, metalness: 0.7, roughness: 0.25 }));
    m.position.set((r.x + 0.5) * CELL, hAt(r.x, r.y) + 1.35, (r.y + 0.5) * CELL);
    scene.add(m);
  }
  for (const mth of veil.mouths) {
    for (const [x, y, col] of [[mth.ax, mth.ay, 0xf2e27a], [mth.bx, mth.by, 0xf7f1e4]]) {
      const m = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 8, 20), new THREE.MeshStandardMaterial({ color: col, metalness: 0.55, roughness: 0.3 }));
      m.rotation.x = -Math.PI / 2;
      m.position.set((x + 0.5) * CELL, hAt(x, y) + 0.06, (y + 0.5) * CELL);
      scene.add(m);
    }
  }
  for (const b of veil.braziers) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.7, 8), new THREE.MeshStandardMaterial({ color: 0xe07030, emissive: 0xff6a20, emissiveIntensity: 0.6 }));
    m.position.set((b.x + 0.5) * CELL, hAt(b.x, b.y) + 0.4, (b.y + 0.5) * CELL);
    scene.add(m); b.mesh = m;
  }
  const cardGeo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  function makeBody(def, wi) {
    const sp = spriteFor(def.art, wi);
    const h = def.boss ? 3.6 : def.human ? 1.9 : (def.id === 'stymphalian' || def.id === 'eagle') ? 1.0 : 1.7;
    const w = h * (sp.w / sp.h);
    const grp = new THREE.Group();
    const hinge = new THREE.Group();
    grp.add(hinge);
    let seed = 0; for (const ch of def.id + def.work) seed = (seed * 31 + ch.charCodeAt(0)) % 1000;
    const body = { grp, hinge, sp, w, h, card: null, vox: null, rig: null, body3: null, rig3d: sp.rig3d || null, plan: (sp.rig && sp.rig.plan) || planFor(def), st: {}, seed: seed / 159 };   // the picture's own plan wins (a kylix 'sea-horse' is a land horse)
    dressBody(body, G.look);
    if (def.friendly && def.sigil) {
      const c = document.createElement('canvas'); c.width = c.height = 128; drawGlyph(c.getContext('2d'), def.sigil, 64, 64, 120);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const disc = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false })); disc.scale.set(0.7, 0.7, 1); disc.position.y = h + 0.6; grp.add(disc);
    }
    scene.add(grp);
    return body;
  }
  function dressBody(b, look) {
    if (b.rig) { b.hinge.remove(b.rig.root); b.rig.dispose(); b.rig = null; }
    if (b.body3) { b.hinge.remove(b.body3.root); b.body3.dispose(); b.body3 = null; }
    if (b.card) { b.card.material.dispose(); b.card = null; }
    b.vox = null;
    if (look === LOOK.VOXEL) {
      // the Cortex 2.00 body: boxes parented joint to joint on the measured graph (body3d.js). A sprite with
      // no entry, or a false silhouette, keeps the extruded slab and its paper limbs.
      b.body3 = b.rig3d ? buildBody3D({ sp: b.sp, r3: b.rig3d, height: b.h }) : null;
      if (b.body3) { b.hinge.add(b.body3.root); return; }
      b.vox = voxelFigure(b.sp, b.h); rigBody(b, look); return;
    }
    const mat = look === LOOK.POPUP
      ? new THREE.MeshLambertMaterial({ map: popupTexture(b.sp), transparent: true, alphaTest: 0.35, side: THREE.DoubleSide })
      : new THREE.MeshStandardMaterial({ map: b.sp.tex, normalMap: b.sp.normal || null, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.75 });
    b.card = new THREE.Mesh(cardGeo, mat);
    b.card.scale.set(look === LOOK.POPUP ? b.w * 1.08 : b.w, look === LOOK.POPUP ? b.h * 1.08 : b.h, 1);
    b.card.castShadow = true;
    rigBody(b, look);
  }
  // the paper-doll rig (rig.js): the card becomes the torso; legs, arms, wings or strips are hinged on
  function rigBody(b, look) {
    const card = b.card || b.vox, img = b.sp.tex.image;
    const pad = look === LOOK.POPUP && b.sp.popup && b.sp.popup !== b.sp.tex ? 10 : 0;
    const W = (img && img.width) || 1, H = (img && img.height) || 1;
    const uvf = pad ? (u, v) => [(pad + u * W) / (W + 2 * pad), 1 - (pad + v * H) / (H + 2 * pad)] : (u, v) => [u, 1 - v];
    b.rig = buildRig({ card, sp: b.sp, w: look === LOOK.POPUP ? b.w * 1.08 : b.w, h: look === LOOK.POPUP ? b.h * 1.08 : b.h, plan: b.plan, uvf, pad,
      voxel: look === LOOK.VOXEL, rig: b.sp.rig || (b.rig3d ? { face: b.rig3d.face || 1 } : null), key: `${b.sp.tex.uuid}:${look}:${b.w.toFixed(2)}:${b.h.toFixed(2)}:${b.plan}` });   // no paper rig: borrow the Cortex facing
    b.hinge.add(b.rig.root);
  }
  // where a friendly person points: the next medallion of their ring's lock, or the lock itself once it reads true
  function pointTarget(a) {
    if (a.def.copper && A && A.copper && A.copper.target && A.copper.target !== a) return A.copper.target;   // the merchants point along the complaint's errand
    const w = WORKS.find((q) => q.id === a.def.work), ring = w ? w.ring : -1;
    const m = G.medallions.find((q) => q.lock && q.lock.ring === ring && q.lock.progress < q.lock.glyphs.length && q.id === q.lock.glyphs[q.lock.progress]);
    if (m) return m;
    const r = world.rebus.find((q) => q.ring === ring);
    return r ? { x: r.lock[0] + 0.5, y: r.lock[1] + 0.5 } : null;
  }
  const pending = [];
  let A = null;   // arcade.js (made below, once every helper exists)
  // every placed thing gets the name a kept journey knows it by (journey.js entityKeys: two things can share a cell)
  entityKeys(world.entities).forEach((k, i) => { world.entities[i].key = k; });
  for (const e of world.entities) {
    if (e.type === 'foe' || e.type === 'npc') {
      const def = DEF[e.work + ':' + e.id];
      const r = WORK_INDEX[e.work];
      G.actors.push({ def, x: e.x, y: e.y, a: e.a, hp: def.hp, st: e.type === 'npc' ? ST.HUNTING : ST.DORMANT, fold: e.type === 'npc' ? 63 : 0,
        cool: 0, painT: 0, dead: false, deadT: 0, friendly: !!def.friendly, body: makeBody(def, r), seen: false, slip: 0, said: 0, key: e.key });
    } else if (e.type === 'item') G.items.push(makeItem(e));
    else if (e.type === 'trap') { const t = makeTrap(e); t.key = e.key; G.traps.push(t); }
    else if (e.type === 'medallion') G.medallions.push(makeMedallion(e));
    else if (e.type === 'throne') G.throne = makeThrone(e);
    else pending.push(e);
  }
  for (const m of (world.furniture && world.furniture.songs) || []) {
    const tall = m.id === 'stele';
    const mesh = m.id === 'stele' ? prop(0xe7dcc4, new THREE.BoxGeometry(0.55, 1.35, 0.18))
      : m.id === 'sun' ? prop(0xe2b15a, new THREE.SphereGeometry(0.28, 14, 10), 0.45)
      : m.id === 'nikkal' ? prop(0xc4b49a, new THREE.CylinderGeometry(0.22, 0.26, 0.12, 12), 0.15)
      : m.id === 'limenios' ? prop(0xefe6d2, new THREE.BoxGeometry(0.7, 0.08, 0.28))
      : prop(0xc4a574, new THREE.BoxGeometry(0.7, 0.08, 0.28));
    mesh.position.set(m.x * CELL, hAt(m.x, m.y) + (tall ? 0.7 : 0.45), m.y * CELL);
    scene.add(mesh);
  }
  const carried = (id) => G.items.filter((it) => it.id === id && it.taken).length;
  function songNow() {
    if (G.reel || P.hp <= 0) return null;
    return cueOf(world.furniture && world.furniture.songs, P.x, P.y, carried('hymn_stone'), G.items.some((it) => it.id === 'stele_base' && it.taken), carried('limenios_slip'), carried('sun_slip'), carried('nikkal_slip'));
  }
  function saySong(id) {
    if (!id || G.songSaid === id) return;
    G.songSaid = id;
    if (id === 'song_seikilos') voice.event('song_seikilos', 2);
    else if (id === 'song_seikilos_last') voice.event('song_seikilos_last', 2);
    else if (id === 'song_pythais_wait') voice.event('song_pythais_wait', 2);
    else if (id === 'song_pythais') voice.event('song_pythais', 2);
    else if (id === 'song_gutthiuda') { sfx.play('barditus'); voice.event('song_gutthiuda', 3); voice.event('song_gutthiuda_chant', 2); }
    else if (id === 'song_limenios_wait') voice.event('song_limenios_wait', 2);
    else if (id === 'song_limenios') voice.event('song_limenios', 2);
    else if (id === 'song_limenios_full') voice.event('song_limenios_full', 2);
    else if (id === 'song_sun_wait') voice.event('song_sun_wait', 2);
    else if (id === 'song_sun') voice.event('song_sun', 2);
    else if (id === 'song_sun_full') voice.event('song_sun_full', 2);
    else if (id === 'song_nikkal_wait') voice.event('song_nikkal_wait', 2);
    else if (id === 'song_nikkal') voice.event('song_nikkal', 2);
    else if (id === 'song_nikkal_full') voice.event('song_nikkal_full', 2);
  }
  G.musicCue = () => {
    const c = songNow();
    if (!c) { G.songSaid = null; return null; }
    if (!c.slot) saySong(c.voice);
    return c.slot || null;
  };
  G.musicSpan = () => { const c = songNow(); return c && c.span ? c.span : 1; };
  G.cueStarted = (slot) => { const c = songNow(); if (c && c.slot === slot) saySong(c.voice); };
  // the hound of Hades and his post in the middle of his hall: standing in that hall is Hades' deed (journey.js)
  G.hound = G.actors.find((a) => a.def.id === 'cerberus' && a.def.work === 'hades') || null;
  G.houndPost = G.hound ? { x: G.hound.x, y: G.hound.y } : null;
  // lock faces show their rebus: the pictures in order, lighting as they are matched
  for (const r of world.rebus) {
    r.progress = 0;
    const d = view.doors.find((q) => q.x === r.lock[0] && q.y === r.lock[1]);
    if (!d) continue;
    r.door = d;
    r.canvas = document.createElement('canvas'); r.canvas.width = 512; r.canvas.height = 512;
    r.tex = new THREE.CanvasTexture(r.canvas); r.tex.colorSpace = THREE.SRGBColorSpace;
    paintLock(r);
    d.mesh.material = [d.mesh.material, d.mesh.material, d.mesh.material, d.mesh.material, d.mesh.material, d.mesh.material].map((m, i) => (i === 0 || i === 1 || i === 4 || i === 5) ? new THREE.MeshStandardMaterial({ map: r.tex, roughness: 0.6, metalness: 0.2 }) : m);
  }
  function paintLock(r) {
    const g = r.canvas.getContext('2d');
    g.fillStyle = '#c9b383'; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = '#5a4424'; g.lineWidth = 14; g.strokeRect(10, 10, 492, 492);
    const n = r.glyphs.length, s = Math.min(150, 440 / n);
    r.glyphs.forEach((id, i) => {
      const x = 256 + (i - (n - 1) / 2) * (s + 10), y = 210;
      drawGlyph(g, id, x, y, s);
      if (i < r.progress) { g.fillStyle = 'rgba(255,215,90,0.45)'; g.beginPath(); g.arc(x, y, s * 0.52, 0, 6.283); g.fill(); }
    });
    // the key it also wants, as a picture under the sequence
    if (r.key) { g.globalAlpha = G.player.keys.has(r.key) ? 1 : 0.35; drawGlyph(g, r.key, 256, 400, 110); g.globalAlpha = 1; }
    if (r.tex) r.tex.needsUpdate = true;
  }

  function prop(color, geo, metal = 0.1) { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: metal, emissive: color, emissiveIntensity: 0.12 })); m.castShadow = true; return m; }
  function makeItem(e) {
    const P = PICKUPS[e.id];
    let mesh;
    if (P.heal) mesh = prop(e.id === 'ambrosia' ? 0xe0b24a : 0xb5652e, new THREE.LatheGeometry([[0, 0], [0.12, 0.02], [0.2, 0.18], [0.16, 0.4], [0.07, 0.48], [0.08, 0.6]].map((p) => new THREE.Vector2(p[0], p[1])), 18));
    else if (P.ammo === 'sling') mesh = prop(0x8d8f93, new THREE.SphereGeometry(0.12, 10, 8), 0.6);
    else if (P.ammo === 'bow') mesh = prop(0x7a5530, new THREE.CylinderGeometry(0.03, 0.03, 0.8, 6));
    else if (P.ammo === 'bolt' || P.weapon === 3) mesh = prop(0xffd75a, new THREE.OctahedronGeometry(0.22), 0.8);
    else if (P.weapon === 2) mesh = prop(0x9a6b3c, new THREE.BoxGeometry(0.9, 0.12, 0.2));
    else if (P.key) mesh = prop(P.key === 'lion' ? 0xd9a441 : 0xf2e27a, new THREE.TorusGeometry(0.2, 0.06, 8, 20), 0.9);
    else if (e.id === 'owl') mesh = prop(0xd9b44a, new THREE.CylinderGeometry(0.15, 0.15, 0.03, 20), 0.9);
    else if (e.id === 'wreath') mesh = prop(0xc8b04a, new THREE.TorusGeometry(0.22, 0.045, 8, 24), 0.9);
    else if (e.id === 'hook') mesh = prop(0xd5e6f2, new THREE.TorusGeometry(0.16, 0.035, 6, 14), 0.8);
    else if (e.id === 'scry') mesh = prop(0xe6c56a, new THREE.CircleGeometry(0.22, 16), 0.7);
    else if (e.id === 'plan_eye') mesh = prop(0xf7f1e4, new THREE.OctahedronGeometry(0.16), 0.5);
    else if (e.id === 'diskos_stones') mesh = prop(0xd8c48a, new THREE.CylinderGeometry(0.2, 0.2, 0.05, 12), 0.7);
    else if (e.id === 'hymn_stone') mesh = prop(0xd9d3c5, new THREE.BoxGeometry(0.42, 0.08, 0.28));
    else if (e.id === 'stele_base') mesh = prop(0xb7a48a, new THREE.BoxGeometry(0.5, 0.22, 0.36));
    else if (e.id === 'limenios_slip') mesh = prop(0xefe6d2, new THREE.BoxGeometry(0.36, 0.06, 0.22));
    else if (e.id === 'sun_slip') mesh = prop(0xe2b15a, new THREE.SphereGeometry(0.14, 12, 8), 0.5);
    else if (e.id === 'nikkal_slip') mesh = prop(0xc4b49a, new THREE.CylinderGeometry(0.12, 0.14, 0.06, 10), 0.2);
    else mesh = prop(0xb58b3a, new THREE.ConeGeometry(0.25, 0.6, 3), 0.9);
    mesh.position.set(e.x * CELL, hAt(e.x, e.y) + 0.5, e.y * CELL);
    scene.add(mesh);
    return { id: e.id, x: e.x, y: e.y, mesh, P, taken: false, key: e.key };
  }
  // a Doric capital hanging on a rope over a pressure stone (step on it, or shoot the rope)
  function makeTrap(e) {
    const h = hAt(e.x, e.y), r = ring[at(Math.floor(e.x), Math.floor(e.y))];
    const grp = new THREE.Group(); grp.position.set(e.x * CELL, h, e.y * CELL); scene.add(grp);
    const t = { id: e.id, x: e.x, y: e.y, grp, armed: true, fallT: -1, h0: Math.min(wallH(work[at(Math.floor(e.x), Math.floor(e.y))]) - 0.6, 4.2) };
    if (e.id === 'capital') {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 1.1), new THREE.MeshStandardMaterial({ color: 0xbdb19a, roughness: 0.9 }));
      plate.position.y = 0.025; plate.receiveShadow = true; grp.add(plate);
      const cap = new THREE.Group();
      const ech = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.42, 0.34, 20), new THREE.MeshStandardMaterial({ color: 0xe6dcc6, roughness: 0.8 }));
      const ab = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.2, 1.2), ech.material); ab.position.y = 0.27;
      cap.add(ech, ab); cap.position.y = t.h0; cap.traverse((m) => { m.castShadow = true; }); grp.add(cap);
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 3, 4), new THREE.MeshStandardMaterial({ color: 0x6a5232 }));
      rope.position.y = t.h0 + 1.8; grp.add(rope);
      const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.7, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0 }));
      shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.06; grp.add(shadow);
      Object.assign(t, { cap, rope, shadow });
    } else if (e.id === 'drum') {
      // Göbekli Tepe / Jericho / Cashtal: a column drum on a pressure stone, waiting to roll down the longest free run
      let dir = [1, 0], run = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const d = kernel.ray(e.x, e.y, dx, dy, 30); if (d > run) { run = d; dir = [dx, dy]; } }
      const plate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 1.1), new THREE.MeshStandardMaterial({ color: 0xbdb19a, roughness: 0.9 }));
      plate.position.y = 0.025; grp.add(plate);
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 1.5, 24), new THREE.MeshStandardMaterial({ map: art.floorsFor(work[at(Math.floor(e.x), Math.floor(e.y))])[0], color: 0xd8ccb2, roughness: 0.85 }));
      if (dir[0]) drum.rotation.x = Math.PI / 2; else drum.rotation.z = Math.PI / 2;
      drum.position.y = 0.85; drum.castShadow = true; grp.add(drum);
      Object.assign(t, { drum, dir, run, pos: 0, v: 0.6, rolling: false, hitSet: new Set() });
    } else if (e.id === 'bricks') {
      // Babylon / Persepolis: a stack of glazed bricks over the way (the Ishtar Gate's own blue, yellow-edged)
      const stack = new THREE.Group(), blue = new THREE.MeshStandardMaterial({ color: 0x2f5aa8, roughness: 0.35, metalness: 0.1 }), gold = new THREE.MeshStandardMaterial({ color: 0xd8b04a, roughness: 0.4 });
      for (let k = 0; k < 12; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.26, 0.28), k % 4 === 0 ? gold : blue); b.position.set((k % 3 - 1) * 0.6, t.h0 + Math.floor(k / 3) * 0.28, ((k * 7) % 3 - 1) * 0.3); b.castShadow = true; stack.add(b); }
      grp.add(stack);
      const plate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 1.1), new THREE.MeshStandardMaterial({ color: 0xbdb19a, roughness: 0.9 })); plate.position.y = 0.025; grp.add(plate);
      Object.assign(t, { stack, bricks: stack.children.map((m) => ({ m, y0: m.position.y })) });
    } else if (e.id === 'pit') {
      // Knossos: a reed mat over a hole in the labyrinth floor: a paler square is the ONLY cue (spoilers.txt)
      const mat = new THREE.Mesh(new THREE.BoxGeometry(CELL * 0.95, 0.04, CELL * 0.95), new THREE.MeshStandardMaterial({ color: 0xc9b57e, roughness: 1 }));
      mat.position.y = 0.03; grp.add(mat);
      const hole = new THREE.Mesh(new THREE.PlaneGeometry(CELL * 0.95, CELL * 0.95), new THREE.MeshBasicMaterial({ color: 0x050403 }));
      hole.rotation.x = -Math.PI / 2; hole.position.y = 0.02; hole.visible = false; grp.add(hole);
      Object.assign(t, { mat, hole, open: false, cx: Math.floor(e.x), cy: Math.floor(e.y) });
    } else {
      const amph = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.18, 0.05], [0.32, 0.4], [0.24, 0.8], [0.1, 0.95], [0.12, 1.1]].map((p) => new THREE.Vector2(p[0], p[1])), 16),
        new THREE.MeshStandardMaterial({ color: 0xa4552a, roughness: 0.6 }));
      amph.castShadow = true; grp.add(amph);
      Object.assign(t, { amph });
    }
    return t;
  }
  function makeMedallion(e) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    drawGlyph(c.getContext('2d'), e.id, 128, 128, 240);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const grp = new THREE.Group(); grp.position.set(e.x * CELL, hAt(e.x, e.y), e.y * CELL);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 1.1, 16), new THREE.MeshStandardMaterial({ color: 0xd8ccb2, roughness: 0.8 }));
    ped.position.y = 0.55; ped.castShadow = true;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.42, 32), new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.3 }));
    disc.position.y = 1.55;
    grp.add(ped, disc); scene.add(grp);
    return { id: e.id, x: e.x, y: e.y, grp, disc, lock: e.lock };
  }
  function makeThrone(e) {
    const grp = new THREE.Group(); grp.position.set(e.x * CELL, hAt(e.x, e.y), e.y * CELL); scene.add(grp);
    const zeus = art.special && art.special.zeus;
    if (zeus) {
      const h = 9.5, w = h * (zeus.userData.aspect || 0.7);
      const card = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), new THREE.MeshStandardMaterial({ map: zeus, transparent: true, alphaTest: 0.2, side: THREE.DoubleSide }));
      card.rotation.y = Math.PI / 2; grp.add(card);
    } else {
      const gold = new THREE.MeshStandardMaterial({ color: 0xd8b04a, metalness: 0.85, roughness: 0.3 });
      const seat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3, 3.2), gold); seat.position.y = 1.5; grp.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6.5, 3.2), gold); back.position.set(-1.1, 3.6, 0); grp.add(back);
    }
    const stool = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 2.0), new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.7, roughness: 0.35 }));
    stool.position.set(2.2, 0.25, 0); grp.add(stool);
    return { x: e.x, y: e.y, grp };
  }

  // ── particles (Odin #soa twin): marble chips ──
  const NP = 600, px = new Float32Array(NP), py = new Float32Array(NP), pz = new Float32Array(NP), vx = new Float32Array(NP), vy = new Float32Array(NP), vz = new Float32Array(NP), life = new Float32Array(NP);
  const pgeo = new THREE.BufferGeometry(); pgeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NP * 3), 3));
  const points = new THREE.Points(pgeo, new THREE.PointsMaterial({ color: 0xf2ead8, size: 0.09 }));
  points.frustumCulled = false; scene.add(points);
  let pnext = 0;
  function chips(wx, wy, wz, n, spread = 3) {
    for (let i = 0; i < n; i++) {
      const k = pnext = (pnext + 1) % NP;
      px[k] = wx; py[k] = wy; pz[k] = wz; vx[k] = (rng.float() - 0.5) * spread; vy[k] = rng.float() * spread; vz[k] = (rng.float() - 0.5) * spread; life[k] = 0.8 + rng.float();
    }
  }

  // ── helpers ──
  const P = G.player;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const quarryOf = (a) => quarry(a.x, a.y, P, G.p2);
  const sees = (a) => {
    const T = quarryOf(a);
    const d = dist(a, T); if (d > 16) return false;
    if (A && A.hidden(a)) return false;
    const dx = (T.x - a.x) / d, dy = (T.y - a.y) / d;
    return kernel.ray(a.x, a.y, dx, dy, d) >= d - 0.05;
  };
  function hurtQuarry(T, n, from) {
    if (!T || T === P) { hurtPlayer(n, from); return; }
    if (T.hp <= 0) return;
    T.hp -= n; T.hurtT = 0.4; sfx.play('hurt');
    if (T.hp <= 0) { T.hp = 0; T.downT = 0; sfx.play('death'); }
  }
  function ensureP2() {
    if (G.p2 || P.hp <= 0) return;
    const b = beside(P.x, P.y, P.a);
    const mesh = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.45, 8), new THREE.MeshStandardMaterial({ color: 0xc4b08a, roughness: 0.72 }));
    body.position.y = 0.85; mesh.add(body);
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshStandardMaterial({ color: 0xb8a070, metalness: 0.45, roughness: 0.4 }));
    helm.position.y = 1.7; mesh.add(helm);
    scene.add(mesh);
    G.p2 = { x: b.x, y: b.y, a: b.a, hp: 100, ammo: 24, cool: 0, hurtT: 0, downT: 0, mesh };
    voice.event('p2_join', 2);
  }
  function p2Fire() {
    const q = G.p2;
    if (!q || q.hp <= 0 || q.cool > 0) return;
    if (q.ammo <= 0) { sfx.play('empty'); return; }
    q.ammo -= 1; q.cool = 0.5; sfx.play('sling');
    const ray = fireRay(q.x, q.y, q.a, 30);
    for (const a of ray.hits) hitActor(a, 11, 0);
    if (G.versus) markDuel('b', q, q.a, ray.wallD);
  }
  function stepP2(dt, pad) {
    const q = G.p2;
    if (!q) return;
    if (q.hp <= 0) {
      q.downT += dt;
      if (q.mesh) q.mesh.visible = false;
      if (q.downT > 2.2) {
        const b = beside(P.x, P.y, P.a);
        q.x = b.x; q.y = b.y; q.a = b.a; q.hp = 60; q.downT = 0; q.ammo = Math.max(q.ammo, 8);
      }
      return;
    }
    q.a += (pad.turn || 0) * dt * 2.2;
    const wish = 3.4 * dt;
    const mx = (Math.cos(q.a) * (pad.fwd || 0) - Math.sin(q.a) * (pad.strafe || 0)) * wish;
    const my = (Math.sin(q.a) * (pad.fwd || 0) + Math.cos(q.a) * (pad.strafe || 0)) * wish;
    let [nx, ny] = kernel.move(q.x, q.y, mx, my, 0.28);
    const wi = world.water && world.water[Math.floor(ny) * N + Math.floor(nx)];
    if (wi === 5 || wi === 6) { nx = q.x; ny = q.y; }
    q.x = nx; q.y = ny;
    q.cool = Math.max(0, q.cool - dt);
    if (pad.fire) p2Fire();
    for (const it of G.items) {
      if (it.taken || Math.hypot(it.x - q.x, it.y - q.y) > 0.7) continue;
      const take = mayTake(it.P);
      if (take === 'eat' && q.hp < 100) { it.taken = true; it.mesh.visible = false; q.hp = Math.min(100, q.hp + it.P.heal); sfx.play('drink'); }
      else if (take === 'ammo') { it.taken = true; it.mesh.visible = false; q.ammo += it.P.n; sfx.play('ammo'); }
    }
    if (q.mesh) {
      q.mesh.visible = true;
      q.mesh.position.set(q.x * CELL, hAt(q.x, q.y), q.y * CELL);
      q.mesh.rotation.y = -q.a;
    }
  }
  G.duel = { a: 0, b: 0, over: null };
  function refreshDuel() {
    const lane = world.furniture && world.furniture.race;
    const on = duelOn(P, G.p2, lane);
    if (on && !G.versus) { G.duel = { a: 0, b: 0, over: null }; voice.event('duel_go', 2); }
    if (!on) G.duel = { a: 0, b: 0, over: null };
    G.versus = on;
  }
  function markDuel(who, from, ang, wallD) {
    const to = who === 'a' ? G.p2 : P;
    if (!G.versus || !to || G.duel.over) return;
    if (!rayHits(from.x, from.y, ang, wallD, to.x, to.y)) return;
    G.duel = scoreHit(G.duel, who);
    sfx.play('hit_flesh'); to.hurtT = 0.3;
    if (G.duel.over) { sfx.play('fanfare'); P.score += 800; voice.event(G.duel.over === 'a' ? 'duel_a' : 'duel_b', 3); }
    else voice.event('duel_hit', 1);
  }
  function hurtPlayer(n, from) {
    if (G.over || P.hp <= 0) return;
    if (A) { n = A.hurtFilter(n, from); if (n <= 0) return; }
    if (P.guard && from && from.x != null) {
      const ad = Math.atan2(from.y - P.y, from.x - P.x) - P.a;
      if (Math.abs(Math.atan2(Math.sin(ad), Math.cos(ad))) < 1.05) { n = Math.max(1, Math.round(n * 0.35)); sfx.play('clang'); }
    }
    P.hp -= n; P.hurtT = 0.4;
    sfx.play('hurt');
    if (P.hp <= 25 && P.hp + n > 25) voice.event('low_health', 2);
    if (P.hp <= 0) die();
  }
  function die() {
    if (G.reel) { P.hp = 0; G.reelCut = true; sfx.play('death'); return; }
    P.hp = 0; P.lives--; sfx.play('death'); voice.event('player_dies', 3);
    G.events.push({ t: G.t + 2.2, fn: () => {
      if (P.lives <= 0) { G.over = true; return; }
      Object.assign(P, { hp: 100, x: P.checkpoint.x, y: P.checkpoint.y, a: P.checkpoint.a, hurtT: 0 });
      P.ammo.sling = Math.max(P.ammo.sling, 12);
    } });
  }
  function hitActor(a, dmg, kindId) {
    if (a.dead) return;
    if (a.friendly) { if (!a.ally || kindId !== 9) voice.event('friendly_fire', 2); return; }
    if (A && !A.allowHit(a, dmg, kindId)) return;
    const d = kernel.damage(dmg, a.def.armor, dist(a, P), kindId);
    a.hp -= d; a.painT = 0.25;
    if (a.st === ST.DORMANT) { a.st = ST.WAKING; }
    chips(a.x * CELL, hAt(a.x, a.y) + a.body.h * 0.6, a.y * CELL, 6, 2);
    if (a.hp <= 0) {
      a.dead = true; a.deadT = 0; a.st = ST.PETRIFIED;
      const mult = A && A.scoreMult ? A.scoreMult() : 1;
      P.score += Math.round((a.def.boss ? 5000 : 100 + a.def.hp * 2) * mult); P.kills++;
      sfx.play('petrify'); voice.cry(a.def.cry, a.x, a.y, P);
      chips(a.x * CELL, hAt(a.x, a.y) + a.body.h * 0.5, a.y * CELL, a.def.boss ? 80 : 26, 4);
      if (a.def.boss) voice.event('boss_down', 3);
      if (A) A.onKill(a);
      G.feed.push({ img: a.body.sp.tex.image, t: G.t }); if (G.feed.length > 5) G.feed.shift();
      if (!G.medals.has(a.def.work) && !G.actors.some((q) => !q.dead && !q.friendly && q.def.work === a.def.work)) {
        G.medals.add(a.def.work); P.score += 2000; sfx.play('fanfare'); voice.event('medal', 2);
      }
    } else sfx.play('hit_' + (a.def.human ? 'flesh' : 'stone'));
  }
  // the ray every ranged weapon fires: walls through the kernel, bodies by projection
  function fireRay(ox, oy, ang, range, pierce = 1) {
    const dx = Math.cos(ang), dy = Math.sin(ang);
    const wallD = kernel.ray(ox, oy, dx, dy, range);
    const hits = [];
    for (const a of G.actors) {
      if (a.dead) continue;
      const rx = a.x - ox, ry = a.y - oy, along = rx * dx + ry * dy;
      if (along <= 0 || along > wallD) continue;
      const perp = Math.abs(rx * dy - ry * dx);
      if (perp < (a.def.boss ? 0.8 : 0.42)) hits.push([along, a]);
    }
    hits.sort((p, q) => p[0] - q[0]);
    return { wallD, hits: hits.slice(0, pierce).map((h) => h[1]), cell: kernel.lastCell() };
  }
  // v1.50 the javelin: it flies straight and fast, pierces two bodies, sticks in a wall. A javelin that strikes the
  // bronze shield beyond the dark lowers the second wing's bridge.
  G.javs = [];
  function launchJavelin() {
    const mesh = new THREE.Group(), shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.5, 5), new THREE.MeshStandardMaterial({ color: 0x8a6a42, roughness: 0.7 }));
    shaft.rotation.z = Math.PI / 2; mesh.add(shaft);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 5), new THREE.MeshStandardMaterial({ color: 0xc0c4c8, metalness: 0.8, roughness: 0.3 })); tip.rotation.z = -Math.PI / 2; tip.position.x = 0.8; mesh.add(tip);
    mesh.rotation.y = -P.a; scene.add(mesh);
    G.javs.push({ x: P.x, y: P.y, dx: Math.cos(P.a), dy: Math.sin(P.a), h: hAt(P.x, P.y) + 1.35, life: 2.4, mesh, hit: new Set(), stuck: false });
  }
  function lowerBridge(b) {
    if (b.down) return;
    b.down = true;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const [x, y] of b.cells) { world.water[at(x, y)] = 0; floorH[at(x, y)] = 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const plank = new THREE.Mesh(new THREE.BoxGeometry((x1 - x0 + 1) * CELL, 0.12, (y1 - y0 + 1) * CELL), new THREE.MeshStandardMaterial({ color: 0x7a5a36, roughness: 0.85 }));
    plank.position.set((x0 + x1 + 1) / 2 * CELL, 0.06, (y0 + y1 + 1) / 2 * CELL); plank.receiveShadow = true; scene.add(plank);
    sfx.play('pushwall'); voice.event('bridge', 2);
  }
  G.lowerBridge = lowerBridge;
  for (const b of veil.bridges || []) {   // the bronze shield on its post: the javelin's target
    const g = new THREE.Group(), post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.6, 6), new THREE.MeshStandardMaterial({ color: 0x6a4a2a }));
    post.position.y = 0.8; g.add(post);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 20), new THREE.MeshStandardMaterial({ color: 0xc6a15a, metalness: 0.8, roughness: 0.3, emissive: 0x5a4010, emissiveIntensity: 0.3 }));
    disc.rotation.x = Math.PI / 2; disc.position.y = 1.7; g.add(disc);
    g.position.set(b.tx * CELL, hAt(b.tx, b.ty), b.ty * CELL); scene.add(g);
  }
  G.discs = [];
  function launchDiskos() {
    const sp = 13;
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 12), new THREE.MeshStandardMaterial({ color: 0xd8c48a, metalness: 0.7, roughness: 0.3 }));
    mesh.rotation.x = Math.PI / 2;
    scene.add(mesh);
    G.discs.push({ x: P.x, y: P.y, vx: Math.cos(P.a) * sp, vy: Math.sin(P.a) * sp, bounces: 1, life: 1.7, mesh, hit: new Set() });
  }
  G.fire = function () {
    if (P.cool > 0 || P.hp <= 0 || G.over) return;
    if (A && P.pig > G.t) { if (Math.random() < 0.2) sfx.play('oink'); return; }   // Circe's swine have no hands
    const w = WEAPONS[P.weapon];
    if (w.ammo && P.ammo[w.ammo] <= 0) { sfx.play('empty'); P.weapon = 0; return; }
    if (w.ammo) P.ammo[w.ammo]--;
    P.cool = w.rate / (A ? A.shotMult() : 1); P.flashT = 0.12;
    let dmg = w.dmg * (w.id === 'sling' ? chargeScale(P.slingPower || 0) : 1);
    P.slingPower = 0;
    if (w.id === 'diskos') { launchDiskos(); return; }
    if (w.thrown) { launchJavelin(); sfx.play(w.sfx); return; }
    if (w.id !== 'delium' || (G.fireSfxT || 0) < G.t) { sfx.play(w.sfx); G.fireSfxT = G.t + 0.3; }
    if (w.melee) {
      // the club breaks a cracked block (the second wing's seam)
      if (w.id === 'club') { const [fx, fy] = G.facingCell(); if (openVeil(fx, fy, 'club')) { chips((fx + 0.5) * CELL, hAt(fx, fy) + 1.2, (fy + 0.5) * CELL, 30, 3); return; } }
      for (const a of G.actors) if (!a.dead && dist(a, P) < w.range && Math.abs(angleDiff(Math.atan2(a.y - P.y, a.x - P.x), P.a)) < 0.6) {
        hitActor(a, dmg * (A ? A.meleeMult() : 1), 1);
        if (w.knock && !a.dead && !a.friendly && !(a.def && a.def.boss)) { const ang = Math.atan2(a.y - P.y, a.x - P.x); [a.x, a.y] = kernel.move(a.x, a.y, Math.cos(ang) * w.knock, Math.sin(ang) * w.knock, 0.32); a.painT = 0.5; }
        if (w.id === 'himantes') { P.jab = (P.jab || 0) + 1; if (P.jab % 3 === 0 && !a.dead) { a.slip = 1.0; a.painT = 0.6; } }
        return;
      }
      if (A) A.rayHitsLair(P.x, P.y, P.a, w.range, null, w.dmg);
      return;
    }
    if (A && A.fireSpecial(w)) return;
    if (w.staff) {   // the herald's staff: weak near, strong far (Uprising's staves, told as Hermes' reach)
      const r = fireRay(P.x, P.y, P.a, w.range, 1), reach = r.hits[0] ? dist(r.hits[0], P) : r.wallD, dmgS = Math.min(48, w.dmg + 2.4 * reach);
      if (r.hits[0]) hitActor(r.hits[0], dmgS, 0);
      if (A) A.rayHitsLair(P.x, P.y, P.a, r.wallD, r.hits[0] ? reach : null, dmgS);
      G.shots.push({ bolt: true, staff: true, x0: P.x, y0: P.y, x1: P.x + Math.cos(P.a) * reach, y1: P.y + Math.sin(P.a) * reach, t: 0.22 });
      return;
    }
    const r = fireRay(P.x, P.y, P.a, w.range, w.pierce || 1);
    if (w.id === 'sling' && G.versus) markDuel('a', P, P.a, r.wallD);
    for (const a of r.hits) hitActor(a, dmg, 0);
    if (w.chain && r.hits[0]) {
      let from = r.hits[0];
      for (let c = 0; c < w.chain; c++) {
        const next = G.actors.filter((a) => !a.dead && a !== from && dist(a, from) < 5).sort((p, q) => dist(p, from) - dist(q, from))[0];
        if (!next) break;
        hitActor(next, w.dmg * 0.6, 0); G.shots.push({ bolt: true, x0: from.x, y0: from.y, x1: next.x, y1: next.y, t: 0.18 }); from = next;
      }
    }
    if (A) A.rayHitsLair(P.x, P.y, P.a, r.wallD, r.hits[0] ? dist(r.hits[0], P) : null, w.dmg);
    if (r.cell >= 0) {
      const cx = r.cell % GRID_MAX, cy = (r.cell / GRID_MAX) | 0;
      if (w.id === 'delium') openVeil(cx, cy, 'pitch');
      else if (w.id === 'keraunos' || w.id === 'cyclopes') openVeil(cx, cy, 'bolt');
    }
    for (const b of veil.braziers) {
      const rx = b.x + 0.5 - P.x, ry = b.y + 0.5 - P.y;
      const along = rx * Math.cos(P.a) + ry * Math.sin(P.a);
      const perp = Math.abs(rx * Math.sin(P.a) - ry * Math.cos(P.a));
      if (along > 0.15 && along < r.wallD + 0.35 && perp < 0.7) {
        if (openVeil(b.opens.x, b.opens.y, 'shot') && b.mesh && b.mesh.material) b.mesh.material.emissiveIntensity = 1.6;
      }
    }
    // shooting a trap: a capital's rope, or an oil amphora
    for (const t of G.traps) {
      if (!t.armed) continue;
      const rx = t.x - P.x, ry = t.y - P.y, along = rx * Math.cos(P.a) + ry * Math.sin(P.a);
      const perp = Math.abs(rx * Math.sin(P.a) - ry * Math.cos(P.a));
      if (along > 0 && along < r.wallD && perp < 0.35 && (!r.hits[0] || along < dist(r.hits[0], P))) { trigger(t, true); break; }
    }
    if (!r.hits.length) { const ex = P.x + Math.cos(P.a) * r.wallD, ey = P.y + Math.sin(P.a) * r.wallD; chips(ex * CELL, hAt(P.x, P.y) + 1.5, ey * CELL, 4, 1.5); }
    if (w.chain || r.hits.length) G.shots.push({ bolt: !!w.chain, x0: P.x, y0: P.y, x1: P.x + Math.cos(P.a) * Math.min(r.wallD, r.hits[0] ? dist(r.hits[0], P) : 99), y1: P.y + Math.sin(P.a) * Math.min(r.wallD, r.hits[0] ? dist(r.hits[0], P) : 99), t: 0.08 });
  };
  function trigger(t, byPlayer) {
    if (!t.armed) return;
    t.armed = false;
    G.trapsSprung = (G.trapsSprung || 0) + 1;
    if (t.id === 'capital') { t.fallT = 0; sfx.play('rope_snap'); if (byPlayer) voice.event('trap_rigged', 1); }
    else if (t.id === 'drum') { t.rolling = true; sfx.play('pushwall'); voice.event(byPlayer ? 'trap_rigged' : 'drum', 1); }
    else if (t.id === 'bricks') { t.fallT = 0; sfx.play('rope_snap'); if (byPlayer) voice.event('trap_rigged', 1); }
    else if (t.id === 'pit') { t.open = true; t.mat.visible = false; t.hole.visible = true; sfx.play('crash'); voice.event('pit_fall', 1); }
    else {
      t.amph.visible = false; sfx.play('amphora_break'); chips(t.x * CELL, hAt(t.x, t.y) + 0.6, t.y * CELL, 20, 2.5);
      const slick = new THREE.Mesh(new THREE.CircleGeometry(1.7 * CELL / 2, 28), new THREE.MeshStandardMaterial({ color: 0x8a7a22, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.75 }));
      slick.rotation.x = -Math.PI / 2; slick.position.set(t.x * CELL, hAt(t.x, t.y) + 0.03, t.y * CELL); scene.add(slick);
      G.slicks.push({ x: t.x, y: t.y, r: 1.7, until: G.t + 25, mesh: slick });
      P.oil = Math.min(100, (P.oil || 0) + 55);
      if (byPlayer) voice.event('trap_rigged', 1);
    }
  }
  const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  G.facingCell = () => [Math.floor(P.x + Math.cos(P.a) * 1.1), Math.floor(P.y + Math.sin(P.a) * 1.1)];
  const JOKE = new Set(['keryx', 'athenian', 'priest', 'hellanodikes', 'guide', 'carian', 'arcadian']);
  const SCHOLAR = new Set(['phidias', 'chaldean', 'keryx', 'scribe', 'athenian', 'carian', 'xenophon', 'ea_nasir', 'elamite_scribe', 'etruscan', 'priest']);
  G.use = function () {
    if (P.hp <= 0) return;
    if (G.rites && G.rites.turnDisc()) return;
    if (A && A.use()) return;
    const [fx, fy] = G.facingCell();
    const k = kind[at(fx, fy)];
    // medallions: the next picture in a lock's sequence
    for (const m of G.medallions) {
      if (dist(m, P) > 1.4) continue;
      const r = m.lock;
      if (r.progress < r.glyphs.length && r.glyphs[r.progress] === m.id) { r.progress++; sfx.play('chime'); paintLock(r); if (r.progress === r.glyphs.length) { sfx.play('solved'); voice.event('rebus_solved', 2); if (!P.knownRings) P.knownRings = new Set(); P.knownRings.add(r.ring); voice.event('ring_seen', 2); G.stampT = G.t + 4; G.stampId = null; goalChanged(); keep('rebus'); } }
      else { r.progress = 0; sfx.play('buzz'); paintLock(r); voice.event('rebus_wrong', 1); showWant(r); }
      m.disc.rotation.y += Math.PI;
      return;
    }
    // people say their piece, and the first one lends the glass that opens the east door
    for (const a of G.actors) if (a.friendly && !a.dead && dist(a, P) < 1.8) {
      const ang = Math.atan2(a.y - P.y, a.x - P.x) - P.a;
      const meta = { sigil: a.def.sigil || null, pan: Math.sin(ang) * 0.45 };
      voice.event('talk_' + a.def.id, 3, meta); a.talkT = 3.2;
      if (!a.scholar && SCHOLAR.has(a.def.id)) { a.scholar = true; voice.event('scholar_' + a.def.id, 2, meta); }
      // v2.00 CHOROS atomic A->B duet: ancient tongue followed cleanly by English narrator translation after 360ms beat!
      else if (!a.joked && JOKE.has(a.def.id)) {
        a.joked = true; G.jokesHeard = (G.jokesHeard || 0) + 1;
        if (voice.duet) voice.duet('joke_' + a.def.id, 'joke_en_' + a.def.id, meta);
        else { voice.event('joke_' + a.def.id, 2, meta); voice.event('joke_en_' + a.def.id, 2, meta); }
      }
      if (!P.glass) { P.glass = true; voice.event('glass', 2, meta); }
      return;
    }
    for (const ring of veil.rings) {
      const land = hookPull(P.x, P.y, P.a, ring, P.hook);
      if (!land) continue;
      P.x = land.x; P.y = land.y; P.hx = 0; P.hy = 0; sfx.play('wing_flap'); voice.event('hook_go', 1); return;
    }
    // THE GOD'S GATE (docs/JOURNEY_SCHEME.md). The footstool must be in sight: at 3.2 cells it used to answer
    // through the cella's back wall, from the peristyle. Then one win path: the cella door read true, and
    // the journey whole (every lock, every work stood in). Short of that the god says which.
    if (G.throne && dist(G.throne, P) < 3.2 && losTo(G.throne)) {
      const fin = world.rebus[world.rebus.length - 1];
      if (fin.progress < fin.glyphs.length) { sfx.play('buzz'); voice.event('rebus_hint', 2); }
      else if (!G.progress(true).met) { sfx.play('buzz'); voice.event('jny_unready', 2); G.stampT = G.t + 7; G.stampId = null; }
      else { G.won = true; G.wonOnce = true; sfx.play('victory'); voice.event('victory', 3); keep('won'); }
      return;
    }
    if (k === K.DOOR || k === K.LOCK) {
      const d = view.doors.find((q) => q.x === fx && q.y === fy);
      if (!d) return;
      if (d.veilTool) {
        if (d.veilTool === 'slab') { sfx.play('nope'); return; }
        if (d.veilTool === 'hand') { if (!openVeil(fx, fy, 'hand')) { sfx.play('locked'); voice.event('veil_dark', 2); } return; }
        const hint = { pitch: 'veil_pitch', diskos: 'veil_diskos', bolt: 'veil_bolt', sprint: 'veil_sprint', shot: 'veil_shot' }[d.veilTool];
        sfx.play('nope'); if (hint) voice.event(hint, 2); return;
      }
      if (d.lock) {
        const r = world.rebus.find((q) => q.door === d);
        if (r && (r.progress < r.glyphs.length || (r.key && !P.keys.has(r.key)))) { sfx.play('locked'); voice.event('locked', 1); showWant(r); return; }
        if (r) { P.checkpoint = { x: P.x, y: P.y, a: P.a }; keep('door'); }
      }
      d.want = 1; d.closeAt = G.t + 6; sfx.play('door');
    } else if (k === K.PUSH) {
      const dx = Math.sign(Math.round(Math.cos(P.a))), dy = Math.sign(Math.round(Math.sin(P.a)));
      kind[at(fx, fy)] = K.FLOOR; syncCell(fx, fy);
      G.pushes = (G.pushes || []).concat([{ x: fx, y: fy, dx, dy, t: 0 }]);
      P.secrets++; P.score += 250; sfx.play('pushwall'); voice.event('secret', 1);
    } else sfx.play('nope');
  };

  // ── the arcade layer (arcade.js): its helpers, then the entities it owns ──
  const losTo = (a) => { const d = dist(a, P); return d < 0.01 || kernel.ray(P.x, P.y, (a.x - P.x) / d, (a.y - P.y) / d, d) >= d - 0.05; };
  function spawnActor(def, x, y, extra = {}) {
    const a = { def, x, y, a: 0, hp: def.hp, st: def.friendly ? ST.HUNTING : ST.WAKING, fold: def.friendly ? 63 : 0, cool: 0, painT: 0, dead: false, deadT: 0,
      friendly: !!def.friendly, body: makeBody(def, WORK_INDEX[def.work] ?? 0), seen: false, slip: 0, said: 0, ...extra };
    G.actors.push(a); return a;
  }
  A = makeArcade(G, { P, kernel, sfx, voice, scene, hAt, dist, rng, world, chips, hitActor, hurtPlayer, die, makeItem, spawnActor, losTo, fireRay });
  for (const e of pending) A.onEntity(e);
  A.pairHerms(); A.restyle();
  G.arcade = A;
  G.key = (code) => A.key(code);

  // ── the rites, the viewmodel, the two-speed sky, the cycling water ──
  scene.add(camera);
  G.rites = makeRites({ world, scene, hAt, P, voice, sfx, G });
  {
    const g = new THREE.Group();
    camera.add(g);
    const bronze = new THREE.MeshStandardMaterial({ color: 0xc6a15a, metalness: 0.7, roughness: 0.35 });
    const wood = new THREE.MeshStandardMaterial({ color: 0x6e4a2c, roughness: 0.8 });
    const hide = new THREE.MeshStandardMaterial({ color: 0xd8c8a4, roughness: 0.6 });
    const by = {};
    const put = (id, o) => { o.visible = false; g.add(o); by[id] = o; };
    const sling = new THREE.Group();
    const yoke = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.015, 6, 12, Math.PI), wood); yoke.rotation.z = Math.PI;
    const pouch = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), hide); pouch.position.y = -0.16;
    sling.add(yoke, pouch); put('sling', sling);
    const sword = new THREE.Group();
    sword.add(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.55, 0.012), bronze));
    const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.03), wood); hilt.position.y = -0.28; sword.add(hilt);
    put('xiphos', sword);
    const bow = new THREE.Group();
    const limb = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.02, 6, 16, Math.PI), wood); limb.rotation.z = Math.PI / 2;
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.45), wood); stock.position.z = 0.1;
    bow.add(limb, stock); put('gastraphetes', bow);
    put('keraunos', new THREE.Mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshStandardMaterial({ color: 0xf2e7a8, emissive: 0xf2e7a8, emissiveIntensity: 0.4 })));
    put('delium', new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.5, 8), new THREE.MeshStandardMaterial({ color: 0x8a3a1c, roughness: 0.7 })));
    put('cyclopes', new THREE.Mesh(new THREE.OctahedronGeometry(0.2), new THREE.MeshStandardMaterial({ color: 0xffe28a, emissive: 0xffe28a, emissiveIntensity: 0.7 })));
    put('apollo', new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.7), new THREE.MeshStandardMaterial({ color: 0xfff2c4, emissive: 0xffe08a, emissiveIntensity: 0.5 })));
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 16), bronze); disc.rotation.x = Math.PI / 2; put('diskos', disc);
    // v1.50: Heracles' club (olive wood, thickening to the knotted head), the boxers' straps (a wrapped fist), Hermes'
    // staff (two snakes about it, two wings at the head), the javelin with its throwing loop (the ankyle)
    const club = new THREE.Group(), clubShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.03, 0.62, 8), wood);
    club.add(clubShaft); for (const [y, a] of [[0.18, 0], [0.05, 2.1], [0.24, 4.2]]) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), wood); k.position.set(Math.cos(a) * 0.065, y, Math.sin(a) * 0.065); club.add(k); }
    club.rotation.x = -0.3; put('club', club);
    const fist = new THREE.Group(), knuckles = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), hide); knuckles.scale.set(1, 0.8, 1.1); fist.add(knuckles);
    for (let k = 0; k < 4; k++) { const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.01, 4, 14), new THREE.MeshStandardMaterial({ color: 0x5a3a20, roughness: 0.8 })); wrap.position.y = -0.04 - k * 0.04; wrap.rotation.x = Math.PI / 2; fist.add(wrap); }
    put('himantes', fist);
    const staff = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: 0xe0c060, metalness: 0.8, roughness: 0.3, emissive: 0x6a5020, emissiveIntensity: 0.3 });
    staff.add(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.6, 6), gold));
    for (const s of [1, -1]) { const pts = []; for (let k = 0; k <= 24; k++) pts.push(new THREE.Vector3(Math.sin(k * 0.5) * 0.04 * s, -0.25 + k * 0.021, Math.cos(k * 0.5) * 0.04 * s)); staff.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.008, 4), gold)); }
    for (const s of [1, -1]) { const wg = new THREE.Mesh(new THREE.CircleGeometry(0.06, 8, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf2ead2, side: THREE.DoubleSide })); wg.position.set(0.012 * s, 0.27, 0); wg.rotation.set(0, s > 0 ? 0 : Math.PI, 0.2); staff.add(wg); }
    put('kerykeion', staff);
    const jav = new THREE.Group(), javShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.95, 6), wood); javShaft.rotation.x = Math.PI / 2; jav.add(javShaft);
    const javTip = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.1, 6), bronze); javTip.rotation.x = -Math.PI / 2; javTip.position.z = -0.52; jav.add(javTip);
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.005, 4, 10), hide); loop.position.set(0, -0.02, 0.05); jav.add(loop);
    put('akon', jav);
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 16), hide);
    shield.rotation.x = Math.PI / 2; shield.position.set(-0.42, -0.46, -0.15); g.add(shield);
    by.sling.visible = true;
    G.arms = { g, by, shield };
  }
  if (world.water) {
    const pos = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const t = world.water[y * N + x];
      if (t !== 1 && t !== 2 && t !== 3 && t !== 5) continue;
      const h = (world.floorH[y * N + x] || 0) + 0.06, x0 = x * CELL, z0 = y * CELL;
      pos.push(x0, h, z0, x0 + CELL, h, z0, x0 + CELL, h, z0 + CELL, x0, h, z0, x0 + CELL, h, z0 + CELL, x0, h, z0 + CELL);
    }
    if (pos.length) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.computeVertexNormals();
      G.waterMat = new THREE.MeshStandardMaterial({ color: WATER_PAL[0], transparent: true, opacity: 0.72, roughness: 0.2, metalness: 0.25, emissive: WATER_PAL[0], emissiveIntensity: 0.35 });
      scene.add(new THREE.Mesh(geo, G.waterMat));
    }
  }
  {
    const paint = (hills) => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 128;
      const ctx2 = c.getContext('2d');
      const grd = ctx2.createLinearGradient(0, 0, 0, 128);
      grd.addColorStop(0, hills ? '#cbb892' : '#9fbfd8'); grd.addColorStop(1, hills ? '#8a7048' : '#d7c4a4');
      ctx2.fillStyle = grd; ctx2.fillRect(0, 0, 512, 128);
      ctx2.fillStyle = hills ? 'rgba(90,70,40,0.35)' : 'rgba(255,250,240,0.4)';
      for (let i = 0; i < 7; i++) { ctx2.beginPath(); ctx2.ellipse(36 + i * 72, hills ? 90 : 36, hills ? 50 : 36, hills ? 22 : 12, 0, 0, 6.28); ctx2.fill(); }
      const tex = new THREE.CanvasTexture(c); tex.wrapS = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };
    const far = new THREE.Mesh(new THREE.CylinderGeometry(200, 200, 36, 24, 1, true), new THREE.MeshBasicMaterial({ map: paint(false), side: THREE.BackSide, fog: false, depthWrite: false }));
    const near = new THREE.Mesh(new THREE.CylinderGeometry(150, 150, 16, 20, 1, true), new THREE.MeshBasicMaterial({ map: paint(true), side: THREE.BackSide, fog: false, depthWrite: false, transparent: true, opacity: 0.85 }));
    scene.add(far, near); G.sky = { far, near };
  }

  // ── v1.50 SHOT TRACES. Recorded since v0.85 and never drawn (the wiring audit): the thunderbolt's chain, Apollo's
  // arrows of light, the herald's staff, the archers' arrows. Thin bright rods, a jagged chain for the lightning. ──
  const shotPool = [], shotGeo = new THREE.BoxGeometry(1, 1, 1);
  function drawShots() {
    let k = 0;
    for (const s of G.shots) {
      const segs = s.bolt && !s.light && !s.staff ? 4 : 1, col = s.staff ? 0x9fd8ff : s.light ? 0xffe08a : s.bolt ? 0xfff6c8 : 0x5a3a1e;
      const thick = s.bolt ? 0.09 : 0.05, hy = hAt(s.x0, s.y0) + 1.35;
      let px = s.x0, py = s.y0;
      for (let i = 1; i <= segs; i++) {
        const f = i / segs, jit = segs > 1 && i < segs ? 0.5 : 0;
        const qx = s.x0 + (s.x1 - s.x0) * f + (Math.random() - 0.5) * jit, qy = s.y0 + (s.y1 - s.y0) * f + (Math.random() - 0.5) * jit;
        let m = shotPool[k];
        if (!m) { m = new THREE.Mesh(shotGeo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.frustumCulled = false; scene.add(m); shotPool[k] = m; }
        k++;
        const len = Math.hypot(qx - px, qy - py) * CELL;
        m.position.set((px + qx) / 2 * CELL, hy, (py + qy) / 2 * CELL); m.scale.set(len, thick, thick); m.rotation.set(0, -Math.atan2(qy - py, qx - px), 0);
        m.material.color.setHex(col); m.material.opacity = Math.min(1, s.t * 10); m.visible = true;
        px = qx; py = qy;
      }
    }
    for (; k < shotPool.length; k++) shotPool[k].visible = false;
  }
  // ── v1.50 THE WARP: every teleport (a herm, the twin mouths, the gates of horn and ivory, a time gate's crossing)
  // shows the same thing at both ends: a pillar of light that rises and thins, a ring that runs outward; on the glass
  // a vortex, and the eye widens for a moment (hud.js, G.camera). ──
  G.warps = []; G.portals = [];
  const swirlTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g2 = c.getContext('2d'), grd = g2.createRadialGradient(64, 64, 4, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,250,230,1)'); grd.addColorStop(0.45, 'rgba(255,214,120,0.75)'); grd.addColorStop(0.8, 'rgba(120,170,255,0.45)'); grd.addColorStop(1, 'rgba(60,90,200,0)');
    g2.fillStyle = grd; g2.fillRect(0, 0, 128, 128);
    g2.strokeStyle = 'rgba(255,255,255,0.75)'; g2.lineWidth = 3;
    for (let arm = 0; arm < 4; arm++) { g2.beginPath(); for (let k = 0; k < 60; k++) { const a = arm * Math.PI / 2 + k * 0.09, r = 4 + k; const x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r; k ? g2.lineTo(x, y) : g2.moveTo(x, y); } g2.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  G.portalDisc = (x, y, h, r = 0.8, tint = 0xffffff, upright = true) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28), new THREE.MeshBasicMaterial({ map: swirlTex, color: tint, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    if (!upright) m.rotation.x = -Math.PI / 2;
    const holder = new THREE.Group(); holder.add(m); holder.position.set(x * CELL, h, y * CELL);
    if (upright) holder.userData.billboard = true;
    scene.add(holder); G.portals.push(m); return holder;
  };
  G.warp = function (fx, fy, tx, ty, kind) {
    for (const [x, y] of fx === tx && fy === ty ? [[tx, ty]] : [[fx, fy], [tx, ty]]) {
      const h = hAt(x, y);
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 6, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      pillar.position.set(x * CELL, h + 3, y * CELL);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.08, 6, 32), new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
      ring.rotation.x = Math.PI / 2; ring.position.set(x * CELL, h + 0.15, y * CELL);
      scene.add(pillar, ring);
      G.warps.push({ t0: G.t, T: 0.9, pillar, ring, meshes: [pillar, ring] });
      chips(x * CELL, h + 1.2, y * CELL, 18, 2.2);
    }
    G.warpT = G.t + 0.9; G.warpKind = kind;
    P.onCloud = null; P.onStone = null; P.safeHigh = [tx, ty]; P.safe = [tx, ty];
    sfx.play('shimmer');
  };
  // the time gates' cells (a crossing between eras), and a shimmer hung in each gate's doorway
  const gateCells = new Set();
  for (const [name, g] of Object.entries(world.gates || {})) {
    const gx = Math.floor(g[0]), gy = Math.floor(g[1]); gateCells.add(gx + ',' + gy);
    G.portalDisc(gx + 0.5, gy + 0.5, hAt(gx, gy) + 1.6, 1.1, { hades: 0x9a7aff, anabasis: 0xffc070, olympus: 0xcfe6ff, agon: 0xfff0a0 }[name] || 0xffffff, true);
  }
  // Hermes' herms show their way as a swirl beside the pillar; the gates of horn and ivory are portals in arches
  for (const h of A.herms) G.portalDisc(h.x + 0.55, h.y, hAt(h.x, h.y) + 1.0, 0.55, 0x9fd8ff, true);
  for (const dg of (world.furniture && world.furniture.dreamGates) || []) {
    const tint = dg.kind === 'ivory' ? 0xf4efe2 : 0xd89a4a, post = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.4, emissive: tint, emissiveIntensity: 0.15 });
    const arch = new THREE.Group();
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.4, 0.4), post); p.position.set(s * 1.2, 1.7, 0); arch.add(p); }
    const lint = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.4, 0.5), post); lint.position.y = 3.5; arch.add(lint);
    arch.position.set(dg.x * CELL, hAt(dg.x, dg.y), dg.y * CELL); scene.add(arch);
    G.portalDisc(dg.x, dg.y, hAt(dg.x, dg.y) + 1.6, 1.05, tint, true);
  }
  // the twin mouths show a swirl on the floor (they wake with the scry)
  for (const mth of veil.mouths) for (const [x, y] of [[mth.ax, mth.ay], [mth.bx, mth.by]]) { const d = G.portalDisc(x + 0.5, y + 0.5, hAt(x, y) + 0.08, 0.55, 0xffe6a0, false); d.userData.mouth = true; }

  // ── v2.00 8x 3D ENVIRONMENT MODELS (32 cultural types) + 32 3D PASSIVE & HOSTILE TRAPS + WAVE-1 EXPANDED ACTORS ──
  G.models3d = buildEnvModels3D(world, scene);
  G.traps3d = buildTraps3D(world, scene);
  // Dedicated expandRng sub-stream (never touches world.js primary stream): spawns 8 Act Champions + 16 extra cultural sages
  {
    const exRng = makeRng(((world.seed || 404) ^ 0xC4A3910) >>> 0);
    const okF = (x, y) => x >= 2 && y >= 2 && x < N - 2 && y < N - 2 && kind[at(x, y)] === K.FLOOR && world.reach && world.reach[at(x, y)];
    const spotInWork = (wid) => {
      const wi = WORK_INDEX[wid];
      const zs = (world.zones || []).filter((z) => z.wi === wi);
      for (let t = 0; t < 180 && zs.length; t++) {
        const z = zs[exRng.int(zs.length)], [[x0, y0], [x1, y1]] = z.cells;
        const x = Math.min(x0, x1) + exRng.int(Math.abs(x1 - x0) + 1);
        const y = Math.min(y0, y1) + exRng.int(Math.abs(y1 - y0) + 1);
        if (okF(x, y) && Math.hypot(x + 0.5 - world.start.x, y + 0.5 - world.start.y) > 9) return [x + 0.5, y + 0.5];
      }
      return null;
    };
    const champWorks = ['gobekli', 'knossos', 'nineveh', 'babylon', 'parthenon', 'hades', 'anabasis', 'olympus'];
    let champs = 0, sages = 0;
    for (const wid of champWorks) {
      const baseDef = BESTIARY.find((b) => b.work === wid && !b.boss && !b.special) || BESTIARY[0];
      const p = spotInWork(wid);
      if (p && baseDef) {
        const champDef = { ...baseDef, hp: Math.round(baseDef.hp * 2.2), armor: Math.min(75, baseDef.armor + 15), champion: true };
        spawnActor(champDef, p[0], p[1], { st: ST.DORMANT, fold: 0, key: 'v2champ:' + wid });
        champs++;
      }
    }
    const sagePool = PEOPLE.filter((pp) => pp.work && WORK_INDEX[pp.work] != null).slice(0, 16);
    for (const pp of sagePool) {
      const p = spotInWork(pp.work);
      if (p) {
        const sDef = { ...pp, hp: 999, speed: 0.6, bite: 0, armor: 0, reach: 0, friendly: true };
        spawnActor(sDef, p[0], p[1], { st: ST.HUNTING, fold: 63, key: 'v2sage:' + pp.id });
        sages++;
      }
    }
    G.v2Expanded = { champs, sages };
  }

  // v2.00 Just-In-Time Contextual Tutorial Pacer (replaces the 45-second 10-line startup speech wall!)
  // Every tut_* literal stays wired and reachable when the player encounters its mechanic (or presses [H]).
  function stepContextualTuts(input) {
    if (G.reel || P.hp <= 0) return;
    const tf = G.tutFlags;
    if (!tf.move && G.t > 5.5 && !(input.fwd || input.strafe)) { tf.move = true; voice.event('tut_move', 3); }
    else if (!tf.move && (input.fwd || input.strafe)) tf.move = true;
    if (!tf.fire && G.lock) { tf.fire = true; voice.event('tut_fire', 3); }
    if (!tf.people && G.t > 9) {
      for (const a of G.actors) if (a.friendly && !a.dead && dist(a, P) < 5.5) { tf.people = true; voice.event('tut_people', 3); break; }
    }
    if (!tf.use && G.t > 12) {
      const [fx, fy] = G.facingCell();
      const fk = fx >= 0 && fy >= 0 && fx < N && fy < N ? kind[at(fx, fy)] : 0;
      if (fk === K.DOOR || fk === K.LOCK) { tf.use = true; voice.event('tut_use', 3); }
    }
    if (!tf.lock && G.t > 15) {
      for (const m of G.medallions) if (dist(m, P) < 5.5) { tf.lock = true; voice.event('tut_lock', 3); break; }
    }
    if (!tf.weapons && P.owned.filter(Boolean).length >= 3) { tf.weapons = true; voice.event('tut_weapons', 3); }
    if (!tf.look && G.t > 24) { tf.look = true; voice.event('tut_look', 3); }
    if (!tf.map && G.t > 32) { tf.map = true; voice.event('tut_map', 3); }
  }

  // v2.00 [H] Instant Echo / Oracle Hint: replays directive OR immediately pins radar arrow + pictographic objective!
  G.echoHint = () => {
    if (P.hp <= 0 || G.over) return;
    sfx.play('chime');
    const step = G.nextStep();
    if (step) {
      G.nudge = { ...step, until: G.t + 22 };
      G.nudgeIdle = 0;
      sayNudge(step.kind);
    } else if (voice.replayLast) {
      voice.replayLast();
    }
  };

  // v2.00 Eightfold Oikoumene Chronicle evaluator (8 Acts x 8 Milestones = 64 Plot Seals)
  G.chronicle = () => {
    const locksSolved = new Set();
    for (const r of world.rebus || []) if ((r.progress | 0) >= r.glyphs.length) locksSolved.add(r.ring | 0);
    return evaluateChronicle({
      visited: G.visited, deeds: G.deeds, keys: P.keys, locksSolved,
      copperStage: A && A.copper ? A.copper.stage : 0,
      gothicStage: A && A.gothic ? A.gothic.stage : 0,
      kills: P.kills, secrets: P.secrets,
      trapsSprung: G.trapsSprung, passiveTriggered: G.passiveTriggered,
      alliesFreed: A && A.allies ? A.allies.length : 0,
      jokesHeard: G.jokesHeard,
      medalsCount: G.medals ? G.medals.size : 0,
      galleryCount: P.gallery ? P.gallery.size : 0,
      hymnStones: carried('hymn_stone'), limeniosSlips: carried('limenios_slip'),
      sunSlips: carried('sun_slip'), nikkalSlips: carried('nikkal_slip'),
      steleBase: G.items.some((it) => it.id === 'stele_base' && it.taken),
      thread: P.thread, wings: P.wings, glass: P.glass, scry: P.scry, plan: P.plan, hook: P.hook, aspis: P.aspis,
      goalMet: G.progress().met, won: G.won || G.wonOnce,
    });
  };

  // ── per-frame ──
  G.update = function (dt, input) {
    G.t += dt;
    for (const e of G.events.slice()) if (G.t >= e.t) { G.events.splice(G.events.indexOf(e), 1); e.fn(); }
    if (G.over || G.won) return;
    if (!G.reel && G.t > G.nextOmen && P.hp > 0) {
      const kind = ['thunder', 'eclipse', 'truce'][rng.int(3)], len = { thunder: 6, eclipse: 12, truce: 10 }[kind];
      G.omen = { kind, until: G.t + len, t0: G.t }; G.nextOmen = G.t + 80 + rng.float() * 60;
      voice.event('omen_' + kind, 3);
      if (kind === 'thunder') { sfx.play('thunder'); G.flash = 0.7; for (const a of G.actors) if (!a.friendly && Math.hypot(a.x - P.x, a.y - P.y) < 25) a.fearT = 6; }
      if (kind === 'eclipse') for (const a of G.actors) if (!a.friendly && !a.dead && a.st === ST.DORMANT && Math.hypot(a.x - P.x, a.y - P.y) < 20) a.st = ST.WAKING;
    }
    if (G.omen && G.t > G.omen.until) G.omen = null;
    A.update(dt, input);
    nudgeTick(dt);
    stepContextualTuts(input);
    if (G.models3d) G.models3d.update(G.t, dt);
    if (G.traps3d) G.traps3d.update(G, dt, {
      kernel, sfx, hurtPlayer, hitActor,
      onPassive: (kind) => {
        G.passiveTriggered = (G.passiveTriggered || 0) + 1;
        if (kind === 'echo_bell') G.echoHint();
      },
    });
    if (G.rites) G.rites.update(dt);
    G.flash = Math.max(0, (G.flash || 0) - dt);
    P.guard = !!input.guard;
    // player
    if (P.hp > 0) {
      const turn = (input.turn || 0) * dt * 2.4 + (input.mouseDX || 0) * 0.0024;
      P.a += turn; P.pitch = Math.max(-0.6, Math.min(0.6, P.pitch - (input.mouseDY || 0) * 0.0018));
      if (input.burst && (P.breath || 0) > 0.35 && (P.burstT || 0) <= 0) { P.burstT = 1.05; P.breath -= 0.4; sfx.play('wing_flap'); }
      if (P.burstT > 0) P.burstT -= dt; else P.breath = Math.min(1, (P.breath == null ? 1 : P.breath) + dt * 0.12);
      if (!A.move(dt, input)) {
      const wade = world.water && world.water[Math.floor(P.y) * N + Math.floor(P.x)] === 2 ? 0.5 : 1;   // a river drags
      const guard = P.guard ? 0.62 : 1, burst = P.burstT > 0 ? 1.55 : 1;
      const wish = (input.run ? 5.2 : 3.6) * A.speedMult() * wade * guard * burst * (P.drag || 1);
      const wx = (Math.cos(P.a) * input.fwd - Math.sin(P.a) * input.strafe) * wish;
      const wy = (Math.sin(P.a) * input.fwd + Math.cos(P.a) * input.strafe) * wish;
      let mx, my;
      const onOil = G.slicks.some((s) => G.t < s.until && Math.hypot(s.x - P.x, s.y - P.y) < s.r);
      if (onOil) { const sp = wish * dt; const ox = (Math.cos(P.a) * input.fwd - Math.sin(P.a) * input.strafe) * sp, oy = (Math.sin(P.a) * input.fwd + Math.cos(P.a) * input.strafe) * sp; P.vx = P.vx * 0.97 + ox * 0.06; P.vy = P.vy * 0.97 + oy * 0.06; mx = P.vx; my = P.vy; }
      else { const s = hopliteSlide(P.hx || 0, P.hy || 0, wx, wy, dt, !!input.run || P.burstT > 0); P.hx = s.vx; P.hy = s.vy; mx = P.hx * dt; my = P.hy * dt; }
      const [nx, ny] = kernel.move(P.x, P.y, mx, my, 0.3);
      P.bob += Math.hypot(nx - P.x, ny - P.y) * 4; P.x = nx; P.y = ny;
      const pcx = Math.floor(P.x), pcy = Math.floor(P.y);
      const veilPit = veil.pits.some((p) => p.x === pcx && p.y === pcy);
      const trapPit = G.traps.some((t) => t.id === 'pit' && t.open && pcx === t.cx && pcy === t.cy);
      if (!veilPit && !trapPit) P.safe = [P.x, P.y];
      if (veilPit && (P.pitT || 0) <= G.t) {
        hurtPlayer(25);
        if (P.hp > 0 && P.safe) { P.x = P.safe[0]; P.y = P.safe[1]; }
        P.hx = 0; P.hy = 0; P.pitT = G.t + 0.45;
        voice.event('pit_fall', 1);
      }
      if ((input.run || P.burstT > 0) && (Math.hypot(P.hx, P.hy) > 0.8 || input.fwd > 0)) {
        const ang = Math.hypot(P.hx, P.hy) > 0.8 ? Math.atan2(P.hy, P.hx) : P.a;
        openVeil(Math.floor(P.x + Math.cos(ang) * 0.95), Math.floor(P.y + Math.sin(ang) * 0.95), 'sprint');
      }
      }
      if ((P.mouthT || 0) > 0) P.mouthT -= dt;
      else if (P.hp > 0) {
        const hop = mouthHop(veil.mouths, P.x, P.y, !!P.scry);
        if (hop) {
          const fx = P.x, fy = P.y;
          P.x = hop.x; P.y = hop.y;
          G.warp(fx, fy, P.x, P.y, 'mouth');
          P.hx = (hop.vx || 0) * 6; P.hy = (hop.vy || 0) * 6;
          P.mouthT = 0.7;
          sfx.play('wing_flap'); voice.event('mouth', 2);
        }
      }
      P.cool = Math.max(0, P.cool - dt); P.hurtT = Math.max(0, P.hurtT - dt); P.flashT = Math.max(0, P.flashT - dt);
      const slingHeld = input.fire && WEAPONS[P.weapon] && WEAPONS[P.weapon].id === 'sling' && P.cool <= 0;
      if (slingHeld) {
        P.charge = Math.min(1, (P.charge || 0) + dt / 0.7);
        if (P.charge >= 1) { P.slingPower = 1; P.charge = 0; G.fire(); }
      } else {
        if ((P.charge || 0) > 0.05 && WEAPONS[P.weapon] && WEAPONS[P.weapon].id === 'sling') { P.slingPower = P.charge; G.fire(); }
        P.charge = 0;
        if (input.fire) G.fire();
      }
      // the wax tablet: only ground actually walked
      if (!P.seen) P.seen = new Uint8Array(N * N);
      const sx = Math.floor(P.x), sy = Math.floor(P.y);
      const rad = senseRadius(P), reach = Math.max(2, rad);
      for (let oy = -reach; oy <= reach; oy++) for (let ox = -reach; ox <= reach; ox++) {
        const walked = Math.abs(ox) <= 2 && Math.abs(oy) <= 2;
        if (!walked && !(rad > 0 && ox * ox + oy * oy <= rad * rad)) continue;
        const ix = sx + ox, iy = sy + oy;
        if (ix >= 0 && iy >= 0 && ix < N && iy < N) P.seen[iy * N + ix] = 1;
      }
      const indoors = sx >= 0 && sy >= 0 && sx < N && sy < N && !world.sky[sy * N + sx];
      if (P.oil == null) P.oil = 100;
      const sight = lampSight(!!indoors, P.oil, P.lamp !== false);
      if (sight.drain) P.oil = Math.max(0, P.oil - sight.drain * dt);
      G.sight = sight;
      // a loose slab sounds different, once, as you pass it
      for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ix = sx + ox, iy = sy + oy;
        if (ix > 0 && iy > 0 && ix < N && iy < N && kind[at(ix, iy)] === K.PUSH) {
          const tag = ix + ',' + iy;
          if (G.hollow !== tag) { G.hollow = tag; sfx.play('switch'); }
        }
      }
      // pickups
      for (const it of G.items) {
        if (it.taken || G.reel || dist(it, P) > 0.7 || A.flyingAbove()) continue;
        if (A.onPickup(it)) continue;
        const p = it.P;
        if (p.heal && P.hp >= 100) continue;
        it.taken = true; it.mesh.visible = false;
        if (p.heal) { P.hp = Math.min(100, P.hp + p.heal); sfx.play('drink'); voice.event('drink', 0); }
        if (p.ammo) { P.ammo[p.ammo] += p.n; sfx.play('ammo'); }
        if (p.score) { P.score += p.score; sfx.play('treasure'); }
        if (p.key) { P.keys.add(p.key); sfx.play('key'); voice.event('key', 2); for (const r of world.rebus) paintLock(r); }
        if (p.weapon) { P.owned[p.weapon] = true; P.weapon = p.weapon; if (p.weapon === 2) P.ammo.bow += 8; else if (p.weapon === 6) P.ammo.light += 16; else if (p.weapon === 3) P.ammo.bolt += 4; sfx.play('weapon_up'); voice.event('weapon_' + WEAPONS[p.weapon].id, 2); }
        if (p.sight === 'scry') { P.scry = true; sfx.play('chime'); voice.event('scry', 2); }
        if (p.sight === 'plan') { P.plan = true; sfx.play('fanfare'); voice.event('plan', 2); }
        if (p.hook) { P.hook = true; sfx.play('weapon_up'); voice.event('hook_get', 2); }
        if (p.diskos) { P.owned[7] = true; P.ammo.diskos = (P.ammo.diskos || 0) + p.diskos; sfx.play('ammo'); voice.event('weapon_diskos', 2); }
        if (p.song === 'base') { sfx.play('chime'); voice.event('song_seikilos_last', 2); }
        if (p.song === 'stone') { sfx.play('chime'); voice.event('song_stone', 2); }
        if (p.song === 'limenios') { sfx.play('chime'); voice.event('song_limenios_slip', 2); }
        if (p.song === 'sun') { sfx.play('chime'); voice.event('song_sun_slip', 2); }
        if (p.song === 'nikkal') { sfx.play('chime'); voice.event('song_nikkal_slip', 2); }
      }
      if (input.p2On) ensureP2();
      if (G.p2) stepP2(dt, input.p2 || {});
      refreshDuel();
      // ring crossing is a checkpoint
      const r = ring[at(Math.floor(P.x), Math.floor(P.y))];
      if (!G.reel && G.lastRing !== undefined && r !== G.lastRing) { P.checkpoint = { x: P.x, y: P.y, a: P.a }; voice.event('enter_ring_' + r, 2); keep('ring'); }
      G.lastRing = r;
      // entering a work: the narrator says whose it is (the obscure peoples get named by VOICE, never by text)
      const wk = work[at(Math.floor(P.x), Math.floor(P.y))];
      if (wk !== G.lastWork) { G.lastWork = wk; if (!G.metWork) G.metWork = new Set(); if (!G.metWork.has(wk)) { G.metWork.add(wk); voice.event('enter_work_' + WORKS[wk].id, 2); } }
      // STOOD IN: feet on its floor. Flying over is not standing, and a realm counts past its gate (the gate's
      // corridor and the east course carry a realm's work id, and they are not that realm).
      const wid = WORKS[wk].id;
      if (!G.reel && !G.envoyHeard && wid === 'persepolis' && sx >= 0 && sy >= 0 && !world.sky[sy * N + sx]) {
        G.envoyHeard = true; voice.event('aad_npt_lord', 2);
      }
      if (!G.reel && !G.gamesHeard && world.furniture && world.furniture.race) {
        const rc = world.furniture.race;
        if (P.x >= rc.x0 && P.x <= rc.x1 && P.y >= rc.y0 && P.y <= rc.y1) { G.gamesHeard = true; voice.event('aad_grc_yes', 2); }
      }
      if (!G.reel && !G.visited.has(wid) && standsIn(wid, P.x, P.y)) {
        G.visited.add(wid); G.stampT = G.t + 4.5; G.stampId = wid; sfx.play('chime', { gain: 0.5 });
        // a realm asks more than this footstep: the narrator says what, the first time you stand in it
        if (REALMS[wid] && !G.deeds.has(wid)) voice.event('jny_deed_' + wid, 2);
        goalChanged(); keep('visit');
      }
      // THE DEEDS (journey.js). Hades: the hound's hall (eleven cells square round his post), or the hound
      // turned to stone. Olympus: the summit hall. arcade.js reports the cairn above the sea (the march),
      // the race (the games) and the sixteenth beat (the Goths). Theseus freed is Hades again.
      if (!G.reel && !G.deeds.has('hades') && G.hound && (G.hound.dead || (wid === 'hades' && Math.max(Math.abs(P.x - G.houndPost.x), Math.abs(P.y - G.houndPost.y)) <= 5.5 && standsIn('hades', P.x, P.y)))) G.deed('hades');
      // Olympus' deed is the summit: the hall of the gods, highest of all (Kid Icarus's palace in the sky)
      const sm = world.summit;
      if (!G.reel && !G.deeds.has('olympus') && wid === 'olympus' && sm && standsIn('olympus', P.x, P.y) && P.x >= sm.x0 && P.x <= sm.x1 + 1 && P.y >= sm.y0 && P.y <= sm.y1 + 1) G.deed('olympus');
    }
    // doors
    for (const d of view.doors) {
      if (d.veilTool === 'slab') d.want = slabOpen(G.t, d.period || 2.6) ? 1 : 0;
      if (d.want && G.t > (d.closeAt || 0) && !G.actors.some((a) => !a.dead && Math.floor(a.x) === d.x && Math.floor(a.y) === d.y) && !(Math.floor(P.x) === d.x && Math.floor(P.y) === d.y) && !d.lock) { d.want = 0; sfx.play('door'); }
      const before = d.open;
      d.open += Math.sign(d.want - d.open) * Math.min(Math.abs(d.want - d.open), dt * 1.2);
      if (before !== d.open) {
        const off = d.open * CELL * 0.96;
        d.mesh.position.set(d.home.x + (d.ew ? 0 : off), d.home.y, d.home.z + (d.ew ? off : 0));
        syncCell(d.x, d.y);
      }
    }
    // push-walls slide two cells
    for (const p of G.pushes || []) if (p.t < 1) p.t = Math.min(1, p.t + dt * 0.5);
    // actors
    // x6 population: only the neighbourhood thinks; far creatures are hidden (they wake when you come)
    for (const a of G.actors) { const d = Math.abs(a.x - P.x) + Math.abs(a.y - P.y); a.body.grp.visible = d < 90; if (d < 60 || a.dead) updateActor(a, dt); }
    // traps
    for (const t of G.traps) {
      if (t.armed && t.id !== 'oil') {
        if (dist(t, P) < 0.55) trigger(t, false);
        else for (const a of G.actors) if (!a.dead && !a.def.friendly && dist(a, t) < 0.55) { trigger(t, false); break; }
      }
      if (t.id === 'drum' && t.rolling) {   // C++ ballistics (impl.drumRoll): a gentle slope, a little friction
        const [np, nv] = impl.drumRoll(t.pos, t.v, 0.12, 0.03, dt); t.pos = np; t.v = nv;
        const end = Math.max(0, t.run - 0.9);
        if (t.pos >= end) { t.pos = end; t.rolling = false; sfx.play('crash'); chips(t.grp.position.x, hAt(t.x, t.y) + 0.8, t.grp.position.z, 30, 3); }
        const cx = t.x + t.dir[0] * t.pos, cy = t.y + t.dir[1] * t.pos;
        t.grp.position.set(cx * CELL, hAt(cx, cy), cy * CELL); t.drum.rotation.y += t.v * dt * 1.2;
        if (!t.hitSet.has(P) && Math.hypot(P.x - cx, P.y - cy) < 0.95) { t.hitSet.add(P); hurtPlayer(35); }
        for (const a of G.actors) if (!a.dead && !t.hitSet.has(a) && Math.hypot(a.x - cx, a.y - cy) < 1.0) { t.hitSet.add(a); hitActor(a, 85, 1); }
      }
      if (t.id === 'bricks' && t.fallT >= 0 && t.fallT < 5) {
        t.fallT += dt;
        let landed = true;
        for (const b of t.bricks) { b.m.position.y = Math.max(0.13, b.y0 - 4.9 * t.fallT * t.fallT); if (b.m.position.y > 0.13) landed = false; b.m.rotation.z += dt * 2; }
        if (landed) { t.fallT = 9; sfx.play('crash'); chips(t.x * CELL, hAt(t.x, t.y) + 0.3, t.y * CELL, 45, 4);
          if (dist(t, P) < 1.3) hurtPlayer(30);
          for (const a of G.actors) if (!a.dead && dist(a, t) < 1.4) hitActor(a, 70, 1); }
        continue;
      }
      if (t.id === 'pit') {
        const inPit = (q) => Math.floor(q.x) === t.cx && Math.floor(q.y) === t.cy;
        if (t.open) {
          for (const a of G.actors) if (!a.dead && !a.def.friendly && inPit(a)) { a.hp = 1; hitActor(a, 999, 1); }
          if (inPit(P) && P.hp > 0) { hurtPlayer(25); P.x = P.safe ? P.safe[0] : P.x - Math.cos(P.a); P.y = P.safe ? P.safe[1] : P.y - Math.sin(P.a); }
        }
        continue;
      }
      if (t.id === 'capital' && t.fallT >= 0) {
        const T = impl.fallTime(t.h0);
        t.fallT += dt;
        const k = Math.min(1, t.fallT / T);
        t.cap.position.y = t.h0 * (1 - k * k); t.rope.visible = false;
        t.shadow.material.opacity = 0.15 + 0.6 * k;
        if (k >= 1 && t.fallT < T + dt * 1.5) {
          sfx.play('crash'); chips(t.x * CELL, hAt(t.x, t.y) + 0.3, t.y * CELL, 40, 4);
          if (dist(t, P) < 0.95) hurtPlayer(40);
          for (const a of G.actors) if (!a.dead && dist(a, t) < 1.0) hitActor(a, 90, 1);
        }
      }
    }
    for (const s of G.slicks) if (G.t > s.until && s.mesh.visible) s.mesh.visible = false;
    // particles
    const alive = impl.stepChips(px, py, pz, vx, vy, vz, life, NP, dt);
    const arr = pgeo.attributes.position.array;
    for (let i = 0; i < NP; i++) { arr[i * 3] = life[i] > 0 ? px[i] : 0; arr[i * 3 + 1] = life[i] > 0 ? py[i] : -50; arr[i * 3 + 2] = life[i] > 0 ? pz[i] : 0; }
    pgeo.attributes.position.needsUpdate = alive > 0 || G.t % 1 < dt;
    for (const s of G.shots) s.t -= dt;
    G.shots = G.shots.filter((s) => s.t > 0);
    for (const d of G.discs) {
      d.life -= dt;
      const sp = Math.hypot(d.vx, d.vy) || 1, rdx = d.vx / sp, rdy = d.vy / sp, step = Math.min(0.4, sp * dt);
      const wall = kernel.ray(d.x, d.y, rdx, rdy, step + 0.15);
      if (wall < step) {
        if (d.bounces > 0) {
          const cell = kernel.lastCell();
          let nx = 0, ny = 0;
          if (cell >= 0) {
            const cx = cell % GRID_MAX, cy = (cell / GRID_MAX) | 0;
            openVeil(cx, cy, 'diskos');
            if (Math.abs(d.x - (cx + 0.5)) > Math.abs(d.y - (cy + 0.5))) nx = Math.sign(d.x - (cx + 0.5)) || 1;
            else ny = Math.sign(d.y - (cy + 0.5)) || 1;
          } else nx = -Math.sign(rdx) || -1;
          const b = diskosBounce(d.vx, d.vy, nx, ny); d.vx = b.vx; d.vy = b.vy; d.bounces--;
          chips(d.x * CELL, hAt(d.x, d.y) + 1.05, d.y * CELL, 8, 1);
          d.x += d.vx / sp * 0.05; d.y += d.vy / sp * 0.05;
        } else d.life = 0;
      } else { d.x += rdx * step; d.y += rdy * step; }
      for (const b of veil.braziers) {
        if (Math.hypot(b.x + 0.5 - d.x, b.y + 0.5 - d.y) < 0.75 && openVeil(b.opens.x, b.opens.y, 'shot') && b.mesh && b.mesh.material) b.mesh.material.emissiveIntensity = 1.6;
      }
      for (const a of G.actors) if (!a.dead && !d.hit.has(a) && Math.hypot(a.x - d.x, a.y - d.y) < 0.55) { d.hit.add(a); hitActor(a, 28, 0); d.life = 0; }
      d.mesh.position.set(d.x * CELL, hAt(d.x, d.y) + 1.15, d.y * CELL);
      d.mesh.rotation.z += dt * 12;
      if (d.life <= 0) scene.remove(d.mesh);
    }
    G.discs = G.discs.filter((d) => d.life > 0);
    for (const j of G.javs) {
      j.life -= dt;
      if (!j.stuck) {
        const step = 18 * dt, wall = kernel.ray(j.x, j.y, j.dx, j.dy, step + 0.1);
        if (wall < step) { j.x += j.dx * wall * 0.95; j.y += j.dy * wall * 0.95; j.stuck = true; j.life = Math.min(j.life, 3); chips(j.x * CELL, j.h, j.y * CELL, 6, 1); sfx.play('hit_stone', { gain: 0.6 }); }
        else { j.x += j.dx * step; j.y += j.dy * step; }
        for (const a of G.actors) if (!a.dead && !j.hit.has(a) && Math.hypot(a.x - j.x, a.y - j.y) < 0.5) { j.hit.add(a); hitActor(a, 34, 0); if (j.hit.size >= 2 || a.friendly) j.stuck = true; }
        if (A) A.rayHitsLair(j.x - j.dx * step, j.y - j.dy * step, Math.atan2(j.dy, j.dx), step, null, 34);
        for (const b of veil.bridges || []) if (!b.down && Math.hypot(b.tx - j.x, b.ty - j.y) < 0.9) { lowerBridge(b); j.stuck = true; }
      }
      j.mesh.position.set(j.x * CELL, j.h, j.y * CELL);
      if (j.life <= 0) scene.remove(j.mesh);
    }
    G.javs = G.javs.filter((j) => j.life > 0);
    drawShots();
    for (const w of G.warps) {
      const k = (G.t - w.t0) / w.T;
      for (const m of w.meshes) { m.visible = k < 1; m.material.opacity = Math.max(0, 0.85 * (1 - k)); }
      w.pillar.scale.set(1 - k * 0.6, 1 + k * 1.5, 1 - k * 0.6); w.ring.scale.setScalar(1 + k * 3); w.pillar.material.color.setHSL((0.12 + k * 0.45) % 1, 0.9, 0.7);
      if (k >= 1) for (const m of w.meshes) scene.remove(m);
    }
    G.warps = G.warps.filter((w) => G.t - w.t0 < w.T);
    for (const m of G.portals) {
      m.rotation.z += dt * 1.6;
      const hd = m.parent;
      if (hd.userData.billboard) hd.rotation.y = Math.atan2(camera.position.x - hd.position.x, camera.position.z - hd.position.z);
      if (hd.userData.mouth) hd.visible = !!P.scry;
    }
    // a time gate: crossing its door between eras is a warp you can see (no move; the corridor carries you)
    { const gx = Math.floor(P.x), gy = Math.floor(P.y), key = gx + ',' + gy;
      if (gateCells.has(key) && G.lastGateCell !== key) { G.lastGateCell = key; G.warp(P.x, P.y, P.x, P.y, 'gate'); }
      else if (!gateCells.has(key)) G.lastGateCell = null; }
    G.lock = null;
    { let bestD = 1e9;
      for (const a of G.actors) {
        if (a.dead || a.friendly) continue;
        const dd = dist(a, P);
        if (dd > 24 || dd < 0.4) continue;
        const ad = Math.atan2(a.y - P.y, a.x - P.x) - P.a;
        if (Math.abs(Math.atan2(Math.sin(ad), Math.cos(ad))) < 0.11 && dd < bestD) { bestD = dd; G.lock = a; }
      } }
    for (const it of G.items) if (!it.taken) { it.mesh.rotation.y += dt * 1.5; it.mesh.position.y = hAt(it.x, it.y) + 0.5 + Math.sin(G.t * 2 + it.x) * 0.08; }
  };

  function bark0ad(a) {
    if (G.reel || a.barked) return;
    const id = a.def.id;
    if (id === 'legionary') voice.cry('aad_lat_attack', a.x, a.y, P);
    else if (id === 'immortal') voice.cry('aad_peo_attack', a.x, a.y, P);
    else if (id === 'persian_archer') voice.cry('aad_peo_war', a.x, a.y, P);
    else if (id === 'amazon') voice.cry('aad_grc_f_attack', a.x, a.y, P);
    else return;
    a.barked = true;
  }
  function updateActor(a, dt) {
    const b = a.body;
    if (a.dead) {
      a.deadT += dt;
      // petrify: grey out and topple flat, like a page closing
      const k = Math.min(1, a.deadT / 0.7);
      b.hinge.rotation.x = -k * Math.PI / 2 * 0.98;
      b.grp.traverse((m) => { if (m.material && m.material.color && !m.userData.grey) { m.material.color.setRGB(0.62, 0.6, 0.57); m.userData.grey = 1; } });
    } else {
      const Tgt = quarryOf(a);
      const seen = a.friendly ? false : sees(a);
      const near = dist(a, Tgt) < a.def.reach + 0.35;
      const hurt = a.painT > 0;
      a.painT = Math.max(0, a.painT - dt);
      if (!a.friendly) {
        const ns = impl.behave(a.st, seen, near, hurt, false, a.fold >= 63);
        if (ns !== a.st && ns === ST.WAKING) { sfx.play('popup'); voice.cry(a.def.cry, a.x, a.y, P); }
        a.st = ns;
      }
      if (a.puppet) { a.fold = 63; b.hinge.rotation.x = 0; if (!a.puppet[2]) { a.x += a.puppet[0] * dt; a.y += a.puppet[1] * dt; } }   // tools/probe.mjs: walk past the camera, or on the spot ([vx, vy, 1])
      else {
      if (a.st === ST.WAKING || a.friendly) a.fold = Math.min(63, a.fold + dt * 90);
      b.hinge.rotation.x = -(Math.PI / 2 - impl.popupTable[Math.floor(a.fold)]);
      a.cool = Math.max(0, a.cool - dt);
      const onOil = G.slicks.some((s) => G.t < s.until && Math.hypot(s.x - a.x, s.y - a.y) < s.r);
      if (onOil && a.slip <= 0 && !a.friendly) { a.slip = 1.4; hitActor(a, 8, 1); sfx.play('slip'); }
      a.slip = Math.max(0, a.slip - dt);
      a.fearT = Math.max(0, (a.fearT || 0) - dt);
      const truce = G.omen && G.omen.kind === 'truce';
      if (A.think(a, dt)) { /* arcade.js moved it (an ally, Thanatos, a shade, a thief, a chariot) */ }
      else if (a.fearT > 0 && !a.friendly) { const ang = Math.atan2(a.y - Tgt.y, a.x - Tgt.x), sp = a.def.speed * dt; [a.x, a.y] = kernel.move(a.x, a.y, Math.cos(ang) * sp, Math.sin(ang) * sp, 0.32); }
      else if ((a.st === ST.HUNTING || a.st === ST.STRIKING) && !a.friendly && Tgt.hp > 0 && !truce) {
        const d = dist(a, Tgt);
        if (a.def.ranged && seen && d < a.def.reach && a.cool <= 0) {
          a.cool = 1.6; a.atkT = 0; sfx.play('arrow');
          G.shots.push({ x0: a.x, y0: a.y, x1: Tgt.x, y1: Tgt.y, t: 0.12 });
          if (!A.ranged(a) && rng.float() < 0.55) hurtQuarry(Tgt, a.def.bite, a);
          bark0ad(a);
        } else if (a.st === ST.STRIKING && a.cool <= 0) {
          a.cool = 0.9; a.atkT = 0; if (Tgt === P && A.flyingAbove()) { /* the first is in the air */ } else { sfx.play('bite'); hurtQuarry(Tgt, a.def.bite, a); }
          bark0ad(a);
        } else if (!(a.def.ranged && seen && d < a.def.reach * 0.6)) {
          const sp = a.def.speed * dt * (a.slip > 0 ? 0.2 : 1);
          const ang = Math.atan2(Tgt.y - a.y, Tgt.x - a.x) + (a.slip > 0 ? Math.sin(G.t * 20) : 0);
          const [nx, ny] = kernel.move(a.x, a.y, Math.cos(ang) * sp, Math.sin(ang) * sp, 0.32);
          if (nx === a.x && ny === a.y) { const s2 = ang + (rng.float() < 0.5 ? 1.3 : -1.3); [a.x, a.y] = kernel.move(a.x, a.y, Math.cos(s2) * sp, Math.sin(s2) * sp, 0.32); } else { a.x = nx; a.y = ny; }
        }
      }
      }
    }
    if (!a.dead && world.water && world.water[Math.floor(a.y) * N + Math.floor(a.x)] === 4 && hAt(a.x, a.y) < -30) { a.dead = true; a.deadT = 0; a.hp = 0; }
    b.grp.position.set(a.x * CELL, hAt(a.x, a.y), a.y * CELL);
    let th;
    if (b.body3) {
      // a 3D body is not a billboard: its measured spine yaws along its heading (toward the player when still).
      // Local +x is the head end; rotation.y maps +x to (cos, 0, -sin), hence atan2(-dy, dx). No constant turn.
      const vx3 = a.puppet ? a.puppet[0] : (a.x - (a._px ?? a.x)) / Math.max(dt, 1e-4), vy3 = a.puppet ? a.puppet[1] : (a.y - (a._py ?? a.y)) / Math.max(dt, 1e-4);
      const moving3 = Math.hypot(vx3, vy3) > 0.08;
      const face = quarryOf(a);
      const dx3 = moving3 ? vx3 : face.x - a.x, dy3 = moving3 ? vy3 : face.y - a.y;
      const want = Math.atan2(-dy3, dx3);
      const diff = (((want - (a.yaw3 ?? want)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      a.yaw3 = (a.yaw3 ?? want) + Math.max(-7 * dt, Math.min(7 * dt, diff));
      th = a.yaw3; b.grp.rotation.y = th;
    } else {
      // billboard round the vertical axis to face the camera (a cut-out always faces its reader)
      th = Math.atan2(camera.position.x - b.grp.position.x, camera.position.z - b.grp.position.z);
      b.grp.rotation.y = th;
    }
    if (b.rig || b.body3) animateRig(a, b, dt, Math.cos(th), -Math.sin(th));
    const tint = a.painT > 0 && !a.dead;
    for (const m of b.body3 ? b.body3.mats : b.rig ? b.rig.mats : []) if (m.emissive) m.emissive.setRGB(tint ? 0.5 : 0, tint ? 0.1 : 0, tint ? 0.05 : 0);
  }
  // the doll's frame: which way it faces on screen (a lion walking left looks left), its gait, its gestures
  function animateRig(a, b, dt, rx, rz) {
    const R = b.body3 || b.rig, d = dist(a, P);
    R.setDetail(d < 30);
    const vx = a.puppet ? a.puppet[0] : (a.x - (a._px ?? a.x)) / Math.max(dt, 1e-4), vy = a.puppet ? a.puppet[1] : (a.y - (a._py ?? a.y)) / Math.max(dt, 1e-4);
    a._px = a.x; a._py = a.y;
    const spd = a.dead || dt <= 0 ? 0 : Math.min(Math.hypot(vx, vy), a.def.speed * 2.5);
    const along = vx * rx + vy * rz;
    if (spd > 0.05 && Math.abs(along) > 0.3 * spd) a.dir = Math.sign(along);
    const mirror = (a.dir || 1) * R.face;
    a.atkT = (a.atkT ?? 9) + dt;
    a.talkT = Math.max(0, (a.talkT || 0) - dt);
    let gesture = null;
    if (a.friendly && !a.dead) {
      if (a.talkT > 0) gesture = { kind: 'talk' };
      else if (d < 7 && !a.greeted) { gesture = { kind: 'wave' }; a.waveT = (a.waveT || 0) + dt; if (a.waveT > 2.5) a.greeted = true; }
      else if (d < 11) {
        const q = pointTarget(a);
        if (q) { const side = Math.sign((q.x - a.x) * rx + (q.y - a.y) * rz || 1) * Math.sign(mirror); gesture = { kind: 'point', side, rise: Math.min(0.25, 2 / Math.max(2, dist(a, q))) }; }
      }
      if (d > 14) { a.greeted = false; a.waveT = 0; }
    }
    // stride from the Cortex-measured leg where there is one, the old third-of-height guess where there is not;
    // a 3D body's head is +x by construction, so its pose is computed unmirrored and the yaw does the turning.
    const legLenRaw = b.body3 ? b.body3.legLenM : b.rig3d && b.rig3d.fit ? b.rig3d.fit.leg_len_m * (b.h / b.rig3d.fit.height_m) : b.h * 0.32;
    const legLenM = Math.min(b.h * 0.6, Math.max(b.h * 0.18, legLenRaw));   // a relief chip's near-zero measured leg would spin the gait phase
    const pose = rigStep(b.st, b.plan, { speed: spd, speedMax: a.def.speed, legLen: legLenM / CELL, face: b.body3 ? 1 : R.face, size: b.h / 1.7, seed: b.seed,
      pain: a.painT > 0 ? Math.min(1, a.painT / 0.25) : 0, strike: a.atkT < 0.45 ? 1 - a.atkT / 0.45 : 0, ranged: !!a.def.ranged, slip: a.slip > 0 ? 1 : 0, gesture }, a.dead || a.fold < 63 ? 0 : dt);
    if (b.body3) applyBody3DPose(R, pose, b.h); else applyPose(R, pose, b.h, mirror);
  }

  // ── THE JOURNEY (journey.js, docs/JOURNEY_SCHEME.md): the god's gate, and what a wax tablet keeps ──
  function keep(why) { if (G.keep) G.keep(why); }
  // firm floor a body can be put back on: not a door (it may be shut again), not the chasm, not a pit
  function standable(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    if (!(ix >= 1 && iy >= 1 && ix < N - 1 && iy < N - 1)) return false;
    const i = at(ix, iy);
    if (kind[i] !== K.FLOOR) return false;
    if (world.water && world.water[i] === 4 && floorH[i] <= CHASM_H + 1) return false;
    if (world.water && (world.water[i] === 5 || world.water[i] === 6)) return false;   // Okeanos, the dark
    return !veil.pits.some((p) => p.x === ix && p.y === iy);
  }
  function standsIn(wid, x, y) {
    if (A && A.airborne()) return false;
    if (!standable(x, y)) return false;
    const R = REALMS[wid];
    return !R || (x >= R.x0 && x <= R.x1 + 1 && y >= R.y0 && y <= R.y1 + 1);
  }
  G.goalState = () => ({
    rebus: world.rebus.map((r) => ({ progress: r.progress | 0, n: r.glyphs.length, ring: r.ring })), workIds: WORKS.map((w) => w.id),
    visited: G.visited, deedIds: Object.keys(REALMS), deeds: G.deeds, gallery: P.gallery, copper: A ? A.copper.stage : 0, plan: P.plan,
  });
  // a realm's deed is done: stamp it, say so, keep it
  G.deed = (id) => {
    if (G.reel || !REALMS[id] || G.deeds.has(id)) return;
    G.deeds.add(id); G.stampT = G.t + 5; G.stampId = id; sfx.play('solved'); voice.event('jny_deed', 2);
    goalChanged(); keep('deed');
  };
  // how far this run has got: its deepest stratum, and the work it stands in (the hi-score list and the shelf draw it)
  G.far = () => farthest(WORKS, G.visited, WORKS[work[at(Math.floor(P.x), Math.floor(P.y))]].id);
  let goalNow = null, goalAt = -9;
  G.progress = (fresh) => { if (fresh || !goalNow || G.t - goalAt > 0.4) { goalNow = journeyProgress(G.goalState()); goalAt = G.t; } return goalNow; };
  // v1.62 THE NUDGE (clarity; nothing written): three minutes of play with nothing new stamped, and the narrator names
  // the next step of the journey once, while the round map pins a gold arrow to it for twenty seconds. In journey
  // order: the outermost unread lock's coin, then the picture that lock wants next, then a work not yet stood in,
  // then a realm's deed, then the god's footstool. Nothing new is kept: it is all read from what is.
  G.nextStep = () => {
    const pr = G.progress(true);
    if (pr.met) { const th = world.entities.find((e) => e.type === 'throne'); return th ? { kind: 'throne', x: th.x, y: th.y } : null; }
    const open = world.rebus.filter((r) => (r.progress | 0) < r.glyphs.length).sort((a, b) => b.ring - a.ring)[0];
    if (open) {
      if (open.key && !P.keys.has(open.key)) {
        const it = G.items.find((q) => q && !q.taken && q.id === 'key_' + open.ring);
        if (it) return { kind: 'coin', x: it.x, y: it.y };
      }
      const m = G.medallions.find((q) => q.lock === open && q.id === open.glyphs[open.progress | 0]);
      if (m) return { kind: 'rebus', x: m.x, y: m.y };
    }
    for (const w of WORKS.filter((q) => q.ring <= 5 && !G.visited.has(q.id)).sort((a, b) => b.ring - a.ring)) {
      const m = G.medallions.find((q) => q.id === w.sigil && q.lock && q.lock.ring === w.ring);
      if (m) return { kind: 'work', x: m.x, y: m.y };
    }
    const d = deedSpots(world).find((q) => !G.deeds.has(q.id));
    return d ? { kind: 'deed', x: d.x, y: d.y } : null;
  };
  // v1.65 WHAT THE DOOR WANTS (clarity in play, no text): pressing E at a shut ring door, or at a picture out of
  // order, shows that door's pictures in order (read ones gold, the next one pulsing) beside its coin (bright if
  // held, faint if not) for six seconds; the narrator names the missing piece once a minute; the gold arrow points.
  function showWant(r) {
    G.want = { r, until: G.t + 6 };
    const missing = r.key && !P.keys.has(r.key) ? 'coin' : 'rebus';
    const it = missing === 'coin' ? G.items.find((q) => q && !q.taken && q.id === 'key_' + r.ring) : G.medallions.find((q) => q.lock === r && q.id === r.glyphs[r.progress | 0]);
    if (it) G.nudge = { kind: missing, x: it.x, y: it.y, until: G.t + 20 };
    if ((G.wantSaidT || -99) + 60 < G.t) { G.wantSaidT = G.t; sayNudge(missing); }
    G.nudgeIdle = 0;
  }
  G.showWant = showWant;
  function sayNudge(kind) {
    if (kind === 'coin') voice.event('nudge_coin', 2);
    else if (kind === 'rebus') voice.event('nudge_rebus', 2);
    else if (kind === 'work') voice.event('nudge_work', 2);
    else if (kind === 'deed') voice.event('nudge_deed', 2);
    else if (kind === 'throne') voice.event('nudge_throne', 2);
  }
  function nudgeTick(dt) {
    if (G.reel || P.hp <= 0) return;
    const pr = G.progress();
    const mark = pr.done * 100000 + world.rebus.reduce((n, r) => n + (r.progress | 0), 0) * 100 + P.keys.size * 10 + G.deeds.size;
    if (mark !== G.nudgeMark) { G.nudgeMark = mark; G.nudgeIdle = 0; return; }
    G.nudgeIdle = (G.nudgeIdle || 0) + dt;
    if (G.nudgeIdle < (G.nudgeN ? 180 : 150)) return;
    G.nudgeIdle = 0; G.nudgeN = (G.nudgeN || 0) + 1;
    const step = G.nextStep();
    if (!step) return;
    G.nudge = { ...step, until: G.t + 20 };
    sfx.play('chime'); sayNudge(step.kind);
  }
  // the moment the last work is stood in, or the last door reads true: say so once, and show the tablet
  function goalChanged() {
    const pr = G.progress(true);
    if (pr.met && !G.wholeSaid) { G.wholeSaid = true; G.stampT = G.t + 8; G.stampId = null; sfx.play('fanfare'); voice.event('jny_whole', 3); }
  }
  const cellKey = (o) => o.x + ',' + o.y;
  // What the keeper writes. Plain fields, no meshes. null while the hoplite is down: the tablet is the last
  // LIVING snapshot, and a death must not overwrite it.
  G.campaignSnap = function () {
    if (P.hp <= 0 || G.over) return null;
    const firm = !A.airborne() && standable(P.x, P.y);
    const back = P.safeHigh && standable(P.safeHigh[0], P.safeHigh[1]) ? { x: P.safeHigh[0], y: P.safeHigh[1] } : P.checkpoint;
    const here = firm ? P : back;
    const amulet = P.amulet && P.amulet.until > G.t ? P.amulet : null;
    return {
      // every field journey.js PLAYER_KEPT names, read straight off the player; the derived four written here
      player: { ...Object.fromEntries(Object.keys(PLAYER_KEPT).map((k) => [k, P[k]])), x: here.x, y: here.y, pitch: 0, hero: P.hero.id,
        cyclLeft: P.cyclT > G.t ? P.cyclT - G.t : 0, amulet: amulet ? amulet.id : null, amuletLeft: amulet ? amulet.until - G.t : 0 },
      bridges: (veil.bridges || []).map((b, i) => (b.down ? i : -1)).filter((i) => i >= 0),
      goal: G.goalState(), visited: G.visited, deeds: G.deeds, far: G.far(), medals: G.medals, won: G.won || G.wonOnce, contest: !!G.contest, seen: P.seen,
      doorsOpen: view.doors.filter((d) => d.lock && !d.veilTool && d.want > 0).map(cellKey),
      veilOpen: view.doors.filter((d) => d.veilTool && d.veilTool !== 'slab' && d.want > 0).map(cellKey),
      pushed: (G.pushes || []).map((p) => [p.x, p.y, p.dx, p.dy].join(',')),
      taken: G.items.filter((it) => it.taken && it.key).map((it) => it.key),
      dead: G.actors.filter((a) => a.dead && a.key).map((a) => a.key),
      traps: G.traps.filter((t) => !t.armed && t.key).map((t) => t.key),
      copper: { stage: A.copper.stage, good: A.copper.good, carrying: A.copper.carrying, ingots: A.copper.ingots.map((q, i) => (q.done ? i : -1)).filter((i) => i >= 0) },
      gothic: A.gothic ? A.gothic.stage : 0,
      arcade: A.snap(), rites: G.rites ? G.rites.snap() : {},
    };
  };
  // a trap that had already gone off lies where it fell, and does not go off again
  function settleTrap(t) {
    t.armed = false;
    if (t.id === 'capital') { t.fallT = 99; t.cap.position.y = 0; t.rope.visible = false; t.shadow.material.opacity = 0.75; }
    else if (t.id === 'drum') {
      t.rolling = false; t.pos = Math.max(0, t.run - 0.9);
      const cx = t.x + t.dir[0] * t.pos, cy = t.y + t.dir[1] * t.pos;
      t.grp.position.set(cx * CELL, hAt(cx, cy), cy * CELL);
    } else if (t.id === 'bricks') { t.fallT = 9; for (const b of t.bricks) b.m.position.y = 0.13; }
    else if (t.id === 'pit') { t.open = true; t.mat.visible = false; t.hole.visible = true; }
    else if (t.amph) t.amph.visible = false;
  }
  // Lay a kept journey over the world makeWorld(seed) just raised. Called once, on a fresh game. It refuses
  // a tablet whose locks are not this world's locks (journey.js fitsWorld): no fresh world passed off as a load.
  G.applySnap = function (s) {
    if (!s || !fitsWorld(s, world.rebus)) return false;
    const sp = s.player;
    // the simple kept fields, by their declared kind (journey.js PLAYER_KEPT); the rest are set one by one below
    const SPECIAL = new Set(['x', 'y', 'pitch', 'owned', 'ammo', 'up', 'keys', 'knownRings', 'gallery', 'pieces', 'checkpoint', 'weapon', 'hero', 'cyclLeft', 'amulet', 'amuletLeft']);
    for (const [k, kind] of Object.entries(PLAYER_KEPT)) {
      if (SPECIAL.has(k)) continue;
      const v = sp[k];
      P[k] = kind === 'bool' ? !!v : kind === 'lamp' ? v !== false : kind === 'int' ? Math.round(+v || 0) : kind === 'num' ? (+v || 0) : kind === 'str' ? String(v == null ? '' : v) : v;
    }
    if (!P.bless) P.bless = 'straight';
    Object.assign(P, { pitch: 0, vx: 0, vy: 0, hx: 0, hy: 0, slide: 0, cool: 0, hurtT: 0, flying: false, chariot: null, pegasus: null, pig: 0, frozen: 0, charge: 0, launch: null, ride: null, onCloud: null, onStone: null });
    for (let i = 0; i < P.owned.length; i++) P.owned[i] = !!sp.owned[i];
    P.owned[0] = true;
    for (const k of Object.keys(P.ammo)) P.ammo[k] = Math.max(0, sp.ammo[k] | 0);
    for (const i of s.bridges || []) if (veil.bridges && veil.bridges[i]) lowerBridge(veil.bridges[i]);
    for (const k of Object.keys(P.up)) P.up[k] = Math.max(0, Math.min(3, sp.up[k] | 0));
    P.keys = new Set(sp.keys); P.knownRings = sp.knownRings ? new Set(sp.knownRings) : null;
    P.gallery = new Set(sp.gallery); P.pieces = sp.pieces.slice();
    P.hero = HEROES.find((h) => h.id === sp.hero) || P.hero;
    voice.heroine = !!P.hero.female;
    P.amulet = sp.amulet && sp.amuletLeft > 0 ? { id: sp.amulet, until: G.t + sp.amuletLeft } : null;
    P.cyclT = sp.cyclLeft > 0 ? G.t + sp.cyclLeft : 0; P.owned[5] = P.cyclT > 0;
    P.weapon = P.owned[sp.weapon] ? sp.weapon : (P.owned[1] ? 1 : 0);
    const cp = sp.checkpoint || {};
    P.checkpoint = standable(cp.x, cp.y) ? { x: cp.x, y: cp.y, a: cp.a || 0 } : { x: world.start.x, y: world.start.y, a: world.start.angle };
    const pos = standable(sp.x, sp.y) ? sp : P.checkpoint;
    P.x = pos.x; P.y = pos.y; P.safe = [P.x, P.y]; P.safeHigh = [P.x, P.y]; P.alt = hAt(P.x, P.y);
    P.seen = seenUnpack(s.seen, N * N);
    // the doors that were read, the cracks that were opened, the loose slabs that were pushed
    world.rebus.forEach((r, i) => { r.progress = Math.max(0, Math.min(r.glyphs.length, s.rebus[i] | 0)); if (r.canvas) paintLock(r); });
    const doorAt = new Map(view.doors.map((d) => [cellKey(d), d]));
    const stand = (d) => {
      d.want = 1; d.open = 1; d.closeAt = 1e9;
      const off = CELL * 0.96;
      d.mesh.position.set(d.home.x + (d.ew ? 0 : off), d.home.y, d.home.z + (d.ew ? off : 0));
      syncCell(d.x, d.y);
    };
    for (const k of s.doorsOpen) { const d = doorAt.get(k); if (d && d.lock && !d.veilTool) stand(d); }
    for (const k of s.veilOpen) { const d = doorAt.get(k); if (d && d.veilTool && d.veilTool !== 'slab') stand(d); }
    for (const k of s.pushed) {
      const [x, y, dx, dy] = k.split(',').map(Number);
      if (!(x > 0 && y > 0 && x < N && y < N) || kind[at(x, y)] !== K.PUSH) continue;
      kind[at(x, y)] = K.FLOOR; syncCell(x, y);
      G.pushes = (G.pushes || []).concat([{ x, y, dx, dy, t: 1 }]);
    }
    // what was taken stays taken, what was petrified stays stone, what was sprung stays sprung
    const taken = new Set(s.taken), dead = new Set(s.dead), sprung = new Set(s.traps);
    for (const it of G.items) if (it.key && taken.has(it.key)) { it.taken = true; it.mesh.visible = false; }
    for (const a of G.actors) if (a.key && dead.has(a.key)) { a.dead = true; a.hp = 0; a.st = ST.PETRIFIED; a.deadT = 5; a.fold = 63; }
    for (const t of G.traps) if (t.key && sprung.has(t.key)) settleTrap(t);
    G.medals = new Set(s.medals);
    G.visited = new Set(s.visited.filter((id) => WORK_INDEX[id] != null));
    G.deeds = new Set((s.deeds || []).filter((id) => REALMS[id]));
    G.metWork = new Set([...G.visited].map((id) => WORK_INDEX[id]));
    G.lastRing = ring[at(Math.floor(P.x), Math.floor(P.y))];
    G.lastWork = work[at(Math.floor(P.x), Math.floor(P.y))]; G.metWork.add(G.lastWork);
    G.over = false; G.won = false; G.wonOnce = !!s.won; G.contest = !!s.contest;
    A.restore(s.arcade, s.copper);
    if (A.gothic) A.gothic.stage = s.gothic | 0;
    if (G.rites) G.rites.restore(s.rites);
    G.wholeSaid = G.progress(true).met; G.stampT = 0; G.stampId = null;
    return true;
  };

  G.setLook = function (look) {
    G.look = look; art.look = look;
    for (const a of G.actors) dressBody(a.body, look);
  };
  G.camera = function (who) {
    if (who && who !== P) {
      const h = A.camHeight(hAt(who.x, who.y) + 1.55 + (who.hp <= 0 ? -1.1 : 0));
      camera.position.set(who.x * CELL, h, who.y * CELL);
      camera.rotation.set(0, -who.a - Math.PI / 2, 0, 'YXZ');
      if (G.arms) G.arms.g.visible = false;
      if (who.mesh) who.mesh.visible = false;
      return;
    }
    const want = A.camHeight(hAt(P.x, P.y) + 1.65 + Math.sin(P.bob) * 0.05 + (P.hp <= 0 ? -1.2 : 0));
    // v1.50 the eye climbs a ladder or a riser instead of popping up it (and falls faster than it climbs); a jump of
    // more than twelve metres is a teleport or a fall, and is not eased
    const dtc = Math.max(0, Math.min(0.1, G.t - (G.camT ?? G.t))); G.camT = G.t;
    if (G.camY == null || Math.abs(want - G.camY) > 12 || P.flying || P.pegasus || P.launch) G.camY = want;
    else G.camY += (want - G.camY) * Math.min(1, dtc * (want > G.camY ? 6 : 14));
    const h = G.camY;
    camera.position.set(P.x * CELL, h, P.y * CELL);
    // a warp widens the eye for a moment
    const fov = G.warpT > G.t ? 70 + 22 * Math.sin(Math.PI * (1 - (G.warpT - G.t) / 0.9)) : 70;
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.rotation.set(P.pitch, -P.a - Math.PI / 2, shearRoll(P.hurtT, G.t), 'YXZ');
    if (G.arms) {
      const kick = P.cool > 0 ? Math.min(1, P.cool / 0.25) : 0;
      G.arms.g.position.set(0.34 + Math.cos(P.bob * 0.5) * 0.02, -0.32 + Math.sin(P.bob) * 0.035, -0.62 + kick * 0.14);
      const id = (WEAPONS[P.weapon] && WEAPONS[P.weapon].id) || 'sling';
      for (const k of Object.keys(G.arms.by)) G.arms.by[k].visible = k === id;
      G.arms.shield.position.y = P.guard ? 0.05 : -0.46;
      G.arms.shield.position.x = P.guard ? -0.15 : -0.42;
      if (id === 'gastraphetes') G.arms.by.gastraphetes.rotation.x = P.cool > 0 ? -0.85 * Math.min(1, P.cool / 1.1) : 0;
      if (id === 'sling') G.arms.by.sling.rotation.z = -0.4 - (P.charge || 0) * 1.1;
      // the club comes down, the straps jab, the staff sways, the javelin is gone from the hand while it flies
      if (id === 'club') G.arms.by.club.rotation.z = P.cool > 0 ? 1.1 * Math.sin(Math.PI * Math.min(1, P.cool / 0.95)) : 0.2;
      if (id === 'himantes') G.arms.by.himantes.position.z = P.cool > 0 ? -0.22 * Math.sin(Math.PI * Math.min(1, P.cool / 0.2)) : 0;
      if (id === 'kerykeion') G.arms.by.kerykeion.rotation.z = Math.sin(G.t * 1.7) * 0.08;
      if (id === 'akon') G.arms.by.akon.visible = (P.ammo.javelin || 0) > 0 && !(P.cool > 0.45);
      // the shield on the left arm is Achilles' own once it is found: bronze for hide
      if (P.aspis && !G.arms.bronzeShield) { G.arms.bronzeShield = true; G.arms.shield.material = new THREE.MeshStandardMaterial({ color: 0xd8b050, metalness: 0.85, roughness: 0.28, emissive: 0x3a2a10, emissiveIntensity: 0.3 }); }
      G.arms.g.visible = P.hp > 0;
    }
    if (G.p2 && G.p2.mesh) G.p2.mesh.visible = G.p2.hp > 0;
    if (G.sky) {
      const x = P.x * CELL, z = P.y * CELL;
      G.sky.far.position.set(x, 16, z); G.sky.far.rotation.y = -P.a * 0.18;
      G.sky.near.position.set(x, 7, z); G.sky.near.rotation.y = -P.a * 0.45;
    }
    if (G.waterMat) {
      const col = WATER_PAL[cycleIndex(G.t, 1.6, WATER_PAL.length)];
      G.waterMat.color.setHex(col); G.waterMat.emissive.setHex(col);
    }
  };
  return G;
}
