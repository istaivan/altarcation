// arcade.js (v0.95): THE ARCADE LAYER. Douglas asked for the coin-op games of the 1980s (and their sequels) to live
// inside ALTARCATION, transformed and not copied: every feature is re-told through an ancient story or a great work,
// none of the games' names, characters, pictures, sounds or levels is used, and nothing is written on the glass.
// The table of what came from where, and which public-domain passage carries it, is docs/INSPIRATIONS.md.
//   the dungeon crawl  ->  heroes, hunger, sown dragon's teeth, Thanatos, the Gorgon's head, amulets, thieves, herms
//   the commando march ->  Xenophon's Ten Thousand: scythed chariots to drive, fire-pots, the Delium fire-tube
//   the six-piece gun  ->  the Cyclopes' thunderbolt in six bronze pieces, found in strongboxes opened by bronze keys
//   the tank           ->  the chariot: the horses tire (water them), the archer aims where the horses do not go
//   the era-hopper     ->  comrades held captive in the realms, freed to fight beside you
//   the angel's climb  ->  owl coins at the stalls, Circe's swine and Hermes' moly, Daedalus' wings, Medusa
// No text: every state is a picture on the status bar, a sound or a voice (tools/gen_voice.py, spoilers.txt).
import * as THREE from 'three';
import { N, CELL, K, WORKS, BESTIARY, ALLIES, PICKUPS, REALMS, CHASM_H } from './world.js';
import { spriteFor } from './art.js';
import { makeVerticals, selfCheck as vertCheck } from './verticals.js';
import { apply as gothApply, BEATS, DONE as GOTH_DONE, markFor, REALM as GOTH_REALM, COUSINS } from './gothic.js';
import { ST, impl, GRID_MAX } from './twins.js';
window.akMark && window.akMark('arcade.js');

export function heavyBlow(dmg) { return dmg * 2.4; }
export const ORBIT_LIFE = 2.8, ORBIT_R = 2.4;
export function selfCheck() {
  const f = [];
  if (Math.abs(heavyBlow(22) - 52.8) > 1e-6) f.push('heavy blow');
  if (!(ORBIT_LIFE > 2 && ORBIT_R > 2)) f.push('orbit');
  f.push(...vertCheck());
  return f;
}

// the four heroes (the dungeon crawl's four classes): each is a figure of a great work
export const HEROES = [
  { id: 'heracles', art: 'hero_heracles', speed: 0.92, armor: 0.25, melee: 2.0, shot: 1.0, magic: 1.0, hunger: 1.6 },   // Olympia's metopes
  { id: 'penthesilea', art: 'hero_penthesilea', female: true, speed: 1.0, armor: 0.42, melee: 1.5, shot: 1.0, magic: 1.1, hunger: 1.0 }, // the Amazon frieze
  { id: 'medea', art: 'hero_medea', female: true, speed: 1.0, armor: 0.1, melee: 0.8, shot: 1.1, magic: 1.9, hunger: 1.0 },              // the Cleveland krater
  { id: 'atalanta', art: 'hero_atalanta', female: true, speed: 1.25, armor: 0.12, melee: 1.0, shot: 1.45, magic: 1.2, hunger: 1.0 },     // the Douris lekythos
];
// what the stalls sell, for owl coins (the angel's shop; Gauntlet IV's stat shop as the last four)
export const GOODS = [
  { id: 'maza', price: 1 }, { id: 'fire_pots', price: 3 }, { id: 'gorgoneion', price: 5 }, { id: 'moly', price: 2 }, { id: 'pitch', price: 2 },
  { id: 'wings', price: 10 }, { id: 'amulet', price: 6 }, { id: 'up_armor', price: 8 }, { id: 'up_speed', price: 8 }, { id: 'up_strength', price: 8 }, { id: 'up_magic', price: 8 }, { id: 'talaria', price: 4 },
];
const AMULETS = ['gyges', 'lion', 'mirror', 'aegis'];
const AMULET_S = 22;

export function makeArcade(G, X) {
  const { P, kernel, sfx, voice, scene, hAt, dist, rng, world } = X;
  const A = { jars: [], lairs: [], chariots: [], troughs: [], stalls: [], boxes: [], captives: [], herms: [], cairns: [], fires: [], flying: [], allies: [], clocks: [], nets: [], chains: [], walls: [], springs: [], wagers: [], pegasi: [], idols: [], beads: [], orbit: [] };
  const t = () => G.t;
  const near = (o, r) => dist(o, P) < r;
  const mat = (color, em = 0.1, metal = 0.1) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: metal, emissive: color, emissiveIntensity: em });
  const place = (obj, x, y, lift = 0) => { obj.position.set(x * CELL, hAt(x, y) + lift, y * CELL); scene.add(obj); return obj; };
  const card = (artId, wi, h) => {   // a figure of the works as a crossed pair of cards (visible from every side)
    const sp = spriteFor(artId, wi), w = h * (sp.w / sp.h), g = new THREE.Group();
    const m = new THREE.MeshStandardMaterial({ map: sp.tex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8 });
    for (const r of [0, Math.PI / 2]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), m); q.rotation.y = r; q.castShadow = true; g.add(q); }
    return g;
  };
  const wiOf = (x, y) => world.work[Math.floor(y) * N + Math.floor(x)];
  const waterAt = (x, y) => (world.water ? world.water[Math.floor(y) * N + Math.floor(x)] : 0);

  // ── the player's new state ──
  Object.assign(P, { hero: HEROES[0], coins: 0, gorgon: 1, pots: 0, bkeys: 0, pieces: [], cyclT: 0, amulet: null, wings: false, wax: 0,
    flying: false, alt: 0, chariot: null, pig: 0, moly: 0, hungerT: 0, up: { armor: 0, speed: 0, strength: 0, magic: 0 }, stoneT: 0, frozen: 0, kickCool: 0,
    talaria: 0, onCloud: null, onStone: null, launch: null, ride: null, draftT: 0, ixT: 0, jab: 0,
    appleUntil: 0, appleOn: false, thread: false, bless: 'straight', pegasus: null, wagerTier: 0, wagerUntil: 0, gallery: new Set() });
  // a heroine's own cries come in a woman's voice (the ledger's @f lines; audio.js V.event prefers them)
  G.setHero = (i) => { P.hero = HEROES[i] || HEROES[0]; voice.heroine = !!P.hero.female; voice.event('hero_' + P.hero.id, 3); };
  const H = () => P.hero;
  A.speedMult = () => H().speed * (1 + 0.1 * P.up.speed) * (P.pig > t() ? 1.35 : 1);
  A.shotMult = () => H().shot;
  A.meleeMult = () => H().melee * (1 + 0.15 * P.up.strength);
  A.magicMult = () => H().magic * (1 + 0.15 * P.up.magic);
  A.amulet = (id) => P.amulet && P.amulet.id === id && P.amulet.until > t();
  A.scoreMult = () => (P.appleUntil > t() ? 2 : 1) * (P.wagerUntil > t() ? 1 + 0.5 * (P.wagerTier || 1) : 1);
  A.airborne = () => (P.flying || P.pegasus) && P.alt - hAt(P.x, P.y) > 2.2;
  A.clockFrac = () => {
    const r = A.vert && A.vert.clockFrac(); if (r !== null && r !== undefined) return r;
    const c = A.clocks.find((q) => q.running && !q.spent);
    if (!c) return null;
    return impl.klepsydraLeft(t() - c.t0, c.dur);
  };

  // ── entities the world places ──
  // each one keeps the name the world gave it (game.js stamps e.key), so a kept journey can say which
  // strongbox was opened and which cairn was seen
  const PLACED = ['jars', 'lairs', 'chariots', 'troughs', 'stalls', 'boxes', 'captives', 'herms', 'cairns', 'clocks', 'nets', 'chains', 'walls', 'springs', 'wagers', 'pegasi', 'idols'];
  A.onEntity = (e) => {
    const before = PLACED.map((k) => A[k].length);
    const ok = placeEntity(e);
    PLACED.forEach((k, i) => { for (let j = before[i]; j < A[k].length; j++) A[k][j].key = e.key; });
    return ok;
  };
  function placeEntity(e) {
    const wi = WORKS.findIndex((w) => w.id === e.work);
    if (e.type === 'lair') {   // Cadmus sowed the dragon's teeth and armed men sprang up (Ovid, Met. 3.101-130)
      const g = new THREE.Group(), mound = new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 8, 0, 6.283, 0, 1.4), mat(0x5b4a36, 0.05));
      mound.scale.y = 0.45; g.add(mound);
      for (let i = 0; i < 9; i++) { const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.45, 5), mat(0xeee6d2, 0.2)); const a = i / 9 * 6.283; tooth.position.set(Math.cos(a) * 0.55, 0.35, Math.sin(a) * 0.55); g.add(tooth); }
      A.lairs.push({ x: e.x, y: e.y, wi, work: e.work, hp: 120, stage: 3, mesh: place(g, e.x, e.y), next: t() + 4 + rng.float() * 4, kids: [] });
    } else if (e.type === 'chariot') {   // a war chariot to drive (Cunaxa's scythed chariots, Anabasis 1.8.10)
      const g = new THREE.Group(), car = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.7, 1.0), mat(0x8a5a2e)); car.position.y = 0.75; g.add(car);
      for (const s of [-0.62, 0.62]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.06, 6, 16), mat(0x5a3a1e)); w.position.set(0, 0.55, s); g.add(w); }
      for (const s of [-0.5, 0.5]) { const blade = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.08), mat(0xc0c4c8, 0.2, 0.8)); blade.position.set(-0.1, 0.55, s * 2.4); g.add(blade); }
      const horses = card(e.work === 'ur' ? 'ur_onager' : 'cerveteri_sea_horse', wi, 1.6); horses.position.set(1.9, 0, 0); g.add(horses);
      A.chariots.push({ x: e.x, y: e.y, h: rng.float() * 6.283, v: 0, stam: 1, hp: 160, mesh: place(g, e.x, e.y), hitT: new Map(), wreck: false });
    } else if (e.type === 'trough') {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 0.6), mat(0x77736a, 0.05)); const w = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.05, 0.45), mat(0x3a6c90, 0.3, 0.3)); w.position.y = 0.22; m.add(w);
      A.troughs.push({ x: e.x, y: e.y, mesh: place(m, e.x, e.y, 0.23) });
    } else if (e.type === 'stall') {
      const k = A.stalls.length, good = GOODS[(k * 3 + wi) % GOODS.length];
      const g = new THREE.Group(), table = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.8), mat(0x7a5a3a, 0.05)); table.position.y = 0.4; g.add(table);
      const ware = itemShape(good.id); ware.position.y = 1.1; g.add(ware);
      for (let i = 0; i < good.price; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 12), mat(0xd9b44a, 0.3, 0.9)); c.position.set(0.42, 0.82 + (i % 6) * 0.035, -0.25 + Math.floor(i / 6) * 0.22); g.add(c); }
      A.stalls.push({ x: e.x, y: e.y, good, ware, mesh: place(g, e.x, e.y), restock: 0 });
    } else if (e.type === 'strongbox') {   // Heavy Barrel's crates: bronze-bound chests, a bronze key each
      const g = new THREE.Group(), box = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 0.6), mat(0x6b4a26, 0.05)); box.position.y = 0.28; g.add(box);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.62), mat(0xb08a3a, 0.2, 0.7)); lid.position.y = 0.6; g.add(lid);
      A.boxes.push({ x: e.x, y: e.y, piece: e.piece || 0, lid, mesh: place(g, e.x, e.y), open: false });
    } else if (e.type === 'captive') {   // a comrade bound to a stake
      const g = new THREE.Group(), stake = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.2, 6), mat(0x5a3a1e)); stake.position.y = 1.1; g.add(stake);
      const def = ALLIES[e.id], fig = card(def.art, wi, 1.8); fig.position.z = 0.15; g.add(fig);
      const rope = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 5, 12), mat(0x9c7a46)); rope.rotation.x = Math.PI / 2; rope.position.y = 1.0; g.add(rope);
      A.captives.push({ x: e.x, y: e.y, def, mesh: place(g, e.x, e.y), freed: false });
    } else if (e.type === 'herm') {   // a herm of Hermes, the god of ways: step to it and you are at its twin
      const g = new THREE.Group(), pillar = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.4, 0.4), mat(0xd8d0bc, 0.08)); pillar.position.y = 0.7; g.add(pillar);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), mat(0xd8d0bc, 0.08)); head.position.y = 1.6; g.add(head);
      const glow = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.04, 6, 24), mat(0x9fd8ff, 0.9)); glow.rotation.x = Math.PI / 2; glow.position.y = 0.05; g.add(glow);
      A.herms.push({ x: e.x, y: e.y, mesh: place(g, e.x, e.y), glow, work: e.work, pair: e.pair || null });
    } else if (e.type === 'cairn') {   // the cairn on Mount Theches, where the Ten Thousand first saw the sea
      const m = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.6, 7), mat(0x8b8577, 0.05)); A.cairns.push({ x: e.x, y: e.y, mesh: place(m, e.x, e.y, 0.8), seen: false });
    } else if (e.type === 'klepsydra') {
      const g = new THREE.Group();
      const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 1.15, 12), mat(0x8a4a28, 0.05));
      jar.position.y = 0.58; g.add(jar);
      const water = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.08, 12), mat(0x3a78a8, 0.45, 0.2));
      water.position.y = 0.85; g.add(water);
      A.clocks.push({ x: e.x, y: e.y, work: e.work, r: 3.2, mesh: place(g, e.x, e.y), water, running: false, t0: 0, dur: 14, spent: false, coins: [] });
    } else if (e.type === 'net') {
      const g = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.035, 6, 20), mat(0xc8b48a, 0.15));
      ring.rotation.x = Math.PI / 2; g.add(ring);
      for (let i = 0; i < 6; i++) {
        const cord = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.02, 0.02), mat(0xc8b48a, 0.1));
        cord.rotation.y = i / 6 * Math.PI; cord.rotation.x = Math.PI / 2; g.add(cord);
      }
      A.nets.push({ x: e.x, y: e.y, mesh: place(g, e.x, e.y, 0.06), spent: false });
    } else if (e.type === 'chains') {
      const g = new THREE.Group();
      for (const s of [-0.7, 0.7]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.3, 6), mat(0xb08a3a, 0.25, 0.7));
        post.position.set(0, 0.65, s); g.add(post);
      }
      const link = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.045, 6, 16), mat(0xd8b45a, 0.4, 0.85));
      link.position.y = 0.85; g.add(link);
      const mesh = place(g, e.x, e.y);
      mesh.visible = false;
      A.chains.push({ x: e.x, y: e.y, mesh, hp: 3, said: false });
    } else if (e.type === 'fallwall') {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(CELL * 0.92, 3.1, 0.28), mat(0xc8c0ae, 0.05));
      const mesh = place(slab, e.x, e.y, 4.6);
      A.walls.push({ x: e.x, y: e.y, mesh, armed: true, t0: 0, h: 3.2 });
    } else if (e.type === 'spring') {
      const g = new THREE.Group();
      const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.28, 16), mat(0xd8d0bc, 0.08));
      basin.position.y = 0.14; g.add(basin);
      const pool = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.06, 16), mat(0x4aa888, 0.45, 0.15));
      pool.position.y = 0.26; g.add(pool);
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.3, 6), mat(0x6a5030, 0.05));
      staff.position.y = 0.9; g.add(staff);
      const snake = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.035, 6, 14), mat(0x3a6a32, 0.2));
      snake.position.y = 1.15; g.add(snake);
      A.springs.push({ x: e.x, y: e.y, mesh: place(g, e.x, e.y), said: 0 });
    } else if (e.type === 'wager') {
      const g = new THREE.Group();
      for (let i = 0; i < 3; i++) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.9, 6), mat(0xb08a3a, 0.3, 0.8));
        const a = i / 3 * 6.283; leg.position.set(Math.cos(a) * 0.28, 0.45, Math.sin(a) * 0.28); g.add(leg);
      }
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8, 0, 6.283, 0, 1.6), mat(0xd8b45a, 0.35, 0.8));
      bowl.position.y = 0.95; g.add(bowl);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.38, 7), mat(0xff8a2a, 0.9));
      flame.position.y = 1.25; flame.visible = false; g.add(flame);
      A.wagers.push({ x: e.x, y: e.y, mesh: place(g, e.x, e.y), flame });
    } else if (e.type === 'pegasus') {
      const g = new THREE.Group();
      const horse = card('cerveteri_sea_horse', wi, 1.7);
      g.add(horse);
      for (const s of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.1, 3), mat(0xf4efe2, 0.25));
        wing.rotation.z = s * 1.15; wing.position.set(0, 1.15, s * 0.25); g.add(wing);
      }
      A.pegasi.push({ x: e.x, y: e.y, mesh: place(g, e.x, e.y), stam: 1, ridden: false });
    } else if (e.type === 'jar') {   // the jars at Zeus' door (Iliad 24.527): gifts, and one of ills (Hesiod, Works and Days 90-105)
      const pith = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.32, 0.05], [0.5, 0.45], [0.46, 0.95], [0.26, 1.25], [0.3, 1.38]].map((p) => new THREE.Vector2(p[0], p[1])), 14), mat(0xa66a3a, 0.08));
      pith.castShadow = true;
      A.jars.push({ x: e.x, y: e.y, n: e.n | 0, opened: false, mesh: place(pith, e.x, e.y) });
    } else if (e.type === 'idol') {
      const g = new THREE.Group();
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.35, 0.55), mat(0xd8d0bc, 0.08));
      plinth.position.y = 0.18; g.add(plinth);
      const fig = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.45, 6), mat(0xe6c56a, 0.35, 0.6));
      fig.position.y = 0.55; g.add(fig);
      A.idols.push({ x: e.x, y: e.y, work: e.work, mesh: place(g, e.x, e.y), got: false, fig });
    } else return false;
    return true;
  }
  // pair the herms of each realm in order
  // v1.50 herms answer by name (the stadium's and the Altis tunnel's are far apart in the list); unnamed ones in order
  A.pairHerms = () => {
    const named = new Map();
    for (const h of A.herms) if (h.pair) { if (!named.has(h.pair)) named.set(h.pair, []); named.get(h.pair).push(h); }
    for (const list of named.values()) for (let i = 0; i + 1 < list.length; i += 2) { list[i].to = list[i + 1]; list[i + 1].to = list[i]; }
    const rest = A.herms.filter((h) => !h.pair);
    for (let i = 0; i + 1 < rest.length; i += 2) { rest[i].to = rest[i + 1]; rest[i + 1].to = rest[i]; }
  };

  // a picture-free shape for each new kind of pickup (the item meshes of game.js cover the old ones)
  function itemShape(id) {
    const g = new THREE.Group(), m = (geo, c, em = 0.15, metal = 0.1) => { const q = new THREE.Mesh(geo, mat(c, em, metal)); q.castShadow = true; g.add(q); return q; };
    if (id === 'maza') m(new THREE.CylinderGeometry(0.22, 0.25, 0.12, 14), 0xc99a52);
    else if (id === 'figs') for (let i = 0; i < 3; i++) m(new THREE.SphereGeometry(0.1, 8, 6), 0x5a2a4a).position.x = (i - 1) * 0.18;
    else if (id === 'cheese') m(new THREE.CylinderGeometry(0.2, 0.2, 0.18, 6), 0xefe2b0);
    else if (id === 'sour_wine') m(new THREE.CylinderGeometry(0.1, 0.16, 0.42, 10), 0x5c2a2e);
    else if (id === 'gorgoneion') { m(new THREE.CircleGeometry(0.28, 20), 0xd2b45a, 0.4, 0.8); m(new THREE.TorusGeometry(0.28, 0.04, 6, 20), 0x3c6a2e, 0.3); }
    else if (id === 'gyges_ring') m(new THREE.TorusGeometry(0.16, 0.05, 8, 20), 0xffd75a, 0.6, 0.9);
    else if (id === 'lion_skin') m(new THREE.BoxGeometry(0.6, 0.06, 0.45), 0xc69a4a, 0.2);
    else if (id === 'mirror_shield') m(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 24), 0xe8eef2, 0.5, 1.0).rotation.x = Math.PI / 2;
    else if (id === 'aegis') m(new THREE.ConeGeometry(0.32, 0.18, 12), 0x8fb04a, 0.3, 0.5);
    else if (id === 'fire_pots') for (let i = 0; i < 3; i++) m(new THREE.SphereGeometry(0.11, 8, 6), 0xa4552a).position.x = (i - 1) * 0.24;
    else if (id === 'pitch') m(new THREE.CylinderGeometry(0.14, 0.14, 0.3, 10), 0x1b1410);
    else if (id === 'delium_tube') m(new THREE.CylinderGeometry(0.06, 0.09, 1.1, 8), 0x6a6f72, 0.1, 0.8).rotation.z = Math.PI / 2;
    else if (id === 'bronze_key') m(new THREE.TorusGeometry(0.12, 0.035, 6, 14), 0xb5803a, 0.5, 0.9);
    else if (id === 'wings') { for (const s of [-1, 1]) { const w = m(new THREE.ConeGeometry(0.18, 0.8, 3), 0xf0ead8, 0.3); w.rotation.z = s * 1.2; w.position.x = s * 0.3; } }
    else if (id === 'moly') { m(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 5), 0x3a6a2a); m(new THREE.SphereGeometry(0.1, 8, 6), 0xf4f0e4, 0.5).position.y = 0.28; }
    else if (id === 'apple') m(new THREE.SphereGeometry(0.18, 10, 8), 0xe6b423, 0.45, 0.6);
    else if (id === 'thread') { m(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 12), 0x8a5a32); m(new THREE.TorusGeometry(0.16, 0.02, 6, 16), 0xf2e27a, 0.4).rotation.x = Math.PI / 2; }
    else if (id === 'apollo_bow') { const bow = m(new THREE.TorusGeometry(0.28, 0.025, 6, 16, Math.PI), 0xd8b45a, 0.4, 0.5); bow.rotation.z = -Math.PI / 2; m(new THREE.CylinderGeometry(0.015, 0.015, 0.7, 5), 0xfff2c4, 0.6).rotation.z = Math.PI / 2; }
    else if (id === 'bless_spread' || id === 'bless_homing' || id === 'bless_heavy' || id === 'bless_orbit') m(new THREE.OctahedronGeometry(0.2), id === 'bless_homing' ? 0x9fd8ff : id === 'bless_orbit' ? 0xfff2c4 : 0xffe08a, 0.7, 0.5);
    else if (id === 'amulet') m(new THREE.TorusGeometry(0.2, 0.05, 8, 20), 0x9fd8ff, 0.6, 0.6);
    // v1.50 the four new weapons, the javelins, the talaria
    else if (id === 'club') { const c = m(new THREE.CylinderGeometry(0.06, 0.13, 0.95, 7), 0x6a4a2a, 0.08); c.rotation.z = 1.2; for (let i = 0; i < 4; i++) m(new THREE.SphereGeometry(0.05, 5, 4), 0x5a3a1e, 0.05).position.set(-0.25 + i * 0.16, 0.08 + i * 0.05, 0.08); }
    else if (id === 'himantes') for (const s of [-1, 1]) { const f = m(new THREE.SphereGeometry(0.13, 8, 6), 0xb07a48, 0.1); f.scale.set(1, 0.8, 1.2); f.position.x = s * 0.18; m(new THREE.TorusGeometry(0.14, 0.025, 5, 12), 0x7a4a24, 0.05).position.x = s * 0.18; }
    else if (id === 'kerykeion') { m(new THREE.CylinderGeometry(0.025, 0.03, 1.0, 6), 0xd8b45a, 0.4, 0.8); for (const s of [-1, 1]) { const w = m(new THREE.TorusGeometry(0.08, 0.02, 5, 10), 0x7a9a5a, 0.3); w.position.set(s * 0.04, 0.25, 0); } m(new THREE.ConeGeometry(0.1, 0.12, 3), 0xf0ead8, 0.4).position.y = 0.52; }
    else if (id === 'akon' || id === 'javelins') for (let i = 0; i < (id === 'akon' ? 1 : 3); i++) { const j = m(new THREE.CylinderGeometry(0.018, 0.018, 1.3, 5), 0x8a6a42, 0.06); j.rotation.z = Math.PI / 2 - 0.15; j.position.y = i * 0.07; m(new THREE.ConeGeometry(0.03, 0.12, 5), 0xc0c4c8, 0.2, 0.8).position.set(0.68, i * 0.07 + 0.1, 0); }
    else if (id === 'aspis') { const s = m(new THREE.CylinderGeometry(0.45, 0.45, 0.06, 28), 0xc6a15a, 0.35, 0.9); s.rotation.x = Math.PI / 2; m(new THREE.TorusGeometry(0.45, 0.04, 6, 28), 0x3a78a8, 0.4, 0.5); }
    else if (id === 'talaria') for (const s of [-1, 1]) { const w = m(new THREE.ConeGeometry(0.1, 0.42, 3), 0xf4efe2, 0.4); w.rotation.z = s * 1.1; w.position.x = s * 0.16; m(new THREE.BoxGeometry(0.16, 0.06, 0.32), 0xb08a3a, 0.2, 0.6).position.x = s * 0.16; }
    else if (id.startsWith('up_')) m(new THREE.OctahedronGeometry(0.22), { up_armor: 0x9aa4ae, up_speed: 0x7fd0ff, up_strength: 0xd8604a, up_magic: 0xb07fe0 }[id], 0.6, 0.6);
    else m(new THREE.ConeGeometry(0.25, 0.6, 3), 0xb58b3a, 0.3, 0.9);
    return g;
  }
  A.itemShape = itemShape;
  // restyle the world's arcade pickups with their own shapes
  const ARCADE_ITEM = (it) => it.P.food || it.P.magic || it.P.amulet || it.P.pots || it.P.bkey || it.P.wings || it.P.moly || it.P.apple || it.P.thread || it.id === 'pitch' || it.id === 'delium_tube' || it.id === 'apollo_bow' || it.id === 'bless_spread' || it.id === 'bless_homing' || it.id === 'bless_heavy' || it.id === 'bless_orbit' || ['club', 'himantes', 'kerykeion', 'akon', 'javelins', 'talaria', 'aspis'].includes(it.id);
  A.restyle = () => { for (const it of G.items) if (ARCADE_ITEM(it)) {
    const s = itemShape(it.id); s.position.copy(it.mesh.position); scene.remove(it.mesh); scene.add(s); it.mesh = s; } };

  // ── pickups ──
  function give(id) {   // also what a stall sells
    const p = PICKUPS[id] || {};
    if (p.food) { if (p.spoiled) { X.hurtPlayer(10); sfx.play('spit'); voice.event('sour_wine', 1); } else { P.hp = Math.min(150, P.hp + p.heal); sfx.play('eat'); voice.event('eat', 0); } return; }
    if (p.magic) { P.gorgon = Math.min(9, P.gorgon + 1); sfx.play('treasure'); voice.event('gorgon_get', 1); return; }
    if (p.amulet || id === 'amulet') { const a = p.amulet || AMULETS[rng.int(4)]; P.amulet = { id: a, until: t() + AMULET_S }; sfx.play('amulet_on'); voice.event('amulet_' + a, 2); return; }
    if (p.pots) { P.pots += p.pots; sfx.play('ammo'); return; }
    if (id === 'pitch') { P.ammo.pitch = (P.ammo.pitch || 0) + 40; sfx.play('ammo'); return; }
    if (id === 'delium_tube') { P.owned[4] = true; P.weapon = 4; P.ammo.pitch = (P.ammo.pitch || 0) + 40; sfx.play('weapon_up'); voice.event('weapon_delium', 2); return; }
    if (p.bkey) { P.bkeys++; sfx.play('key'); return; }
    if (p.wings) { P.wings = true; P.wax = 100; sfx.play('weapon_up'); voice.event('wings_get', 2); return; }
    if (p.moly) { P.moly++; sfx.play('treasure'); voice.event('moly', 1); return; }
    if (p.apple) { P.appleUntil = t() + 22; P.appleOn = true; sfx.play('chime'); voice.event('eris', 2); return; }
    if (p.thread) { P.thread = true; sfx.play('chime'); voice.event('thread', 2); return; }
    if (id === 'apollo_bow') { P.owned[6] = true; P.weapon = 6; P.ammo.light = (P.ammo.light || 0) + 16; sfx.play('weapon_up'); voice.event('weapon_apollo', 2); return; }
    if (id === 'bless_spread' || id === 'bless_homing' || id === 'bless_heavy' || id === 'bless_orbit') { P.bless = id.slice(6); sfx.play('chime'); voice.event('bless_' + P.bless, 2); return; }
    if (id.startsWith('up_')) { const k = id.slice(3); P.up[k] = Math.min(3, P.up[k] + 1); sfx.play('weapon_up'); voice.event('upgrade', 1); return; }
    // v1.50: the four new weapons (8 club, 9 himantes, 10 kerykeion, 11 akon), javelins, the talaria
    const NEWW = { club: 8, himantes: 9, kerykeion: 10, akon: 11 };
    if (NEWW[id] != null) { P.owned[NEWW[id]] = true; P.weapon = NEWW[id]; if (id === 'akon') P.ammo.javelin = (P.ammo.javelin || 0) + 4; sfx.play('weapon_up'); voice.event('weapon_' + id, 2); return; }
    if (id === 'javelins') { P.ammo.javelin = (P.ammo.javelin || 0) + 4; sfx.play('ammo'); return; }
    if (id === 'talaria') { P.talaria = Math.min(3, (P.talaria || 0) + 1); sfx.play('chime'); voice.event('talaria', 2); return; }
    if (id === 'aspis') { P.aspis = true; P.view3d = true; P.map = false; sfx.play('fanfare'); voice.event('aspis', 3); return; }
  }
  A.onPickup = (it) => {
    if (it.P.coin) P.coins += it.P.coin;
    if (!ARCADE_ITEM(it)) return false;
    it.taken = true; it.mesh.visible = false; give(it.id); return true;
  };
  A.drop = (id, x, y) => { const it = X.makeItem({ id, x, y }); const s = itemShape(id); s.position.copy(it.mesh.position); scene.remove(it.mesh); scene.add(s); it.mesh = s; G.items.push(it); };

  // ── the Copper Complaint (v1.10): Ea-nasir of Ur and Nanni, c. 1750 BCE, replayed by you as the one
  // messenger who finally does it properly. The entire letter is docs/EA_NASIR.md; on the glass it is voice
  // (copper_*), oxhide pictograms and pointing arms - never a written word. HUGE POINTS, by Douglas's order:
  // 10,800 for the delivery (10 per mina of the 18 talents), ≈15,200 for the whole errand.
  A.copper = { stage: 0, good: 0, carrying: null, ready: false, ingots: [], spin: null, target: null, ea: null, na: null };
  const CU = A.copper;
  A.gothic = { stage: 0, ready: false, posts: [], heard: {} };
  A.joke = { rus: false, elv: false };
  const GCOL = { scout: 0xc8d0d8, tether: 0x8a5a32, gold: 0xd8b04a, herder: 0x6a8a4a, priest: 0xe8e0d0, guard: 0x4a4a52, king: 0x2a2428, gate: 0x9fd8ff, visigoth: 0x8a3030, vandal: 0x3a5a78 };
  function gothicInit() {
    const F = world.furniture && world.furniture.gothic;
    if (!F || A.gothic.ready) return;
    A.gothic.ready = true;
    A.gothic.posts = F.marks.map((m) => ({ ...m, mesh: place(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 1.15, 8), mat(GCOL[m.id] || 0xaaaaaa, 0.25, 0.35)), m.x, m.y, 0.58) }));
    const banner = (file, w, h) => {
      const tex = new THREE.TextureLoader().load(new URL('../assets/tex/cousins/' + file, import.meta.url).href);
      tex.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, side: THREE.DoubleSide });
      const g = new THREE.Group();
      for (const r of [0, Math.PI / 2]) {
        const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), m);
        q.rotation.y = r; q.castShadow = true; g.add(q);
      }
      return g;
    };
    A.gothic.cousins = COUSINS.map((c) => ({ ...c, mesh: place(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 1.25, 8), mat(GCOL[c.id], 0.3, 0.4)), c.x, c.y, 0.64) }));
    place(banner('eagle.jpg', 1.55, 1.28), 35.1, 64.5, 0.15);
    place(banner('boat.jpg', 0.92, 1.48), 49.9, 64.5, 0.15);
  }
  function cousinUse() {
    gothicInit();
    if (!A.gothic.ready) return false;
    for (const c of A.gothic.cousins || []) {
      if (A.gothic.heard[c.id] || !near(c, 1.7)) continue;
      A.gothic.heard[c.id] = true;
      if (c.id === 'visigoth') { voice.event('goth_visi', 3); voice.event('goth_visi_nar', 2); sfx.play('fibula'); }
      else if (c.id === 'vandal') { voice.event('goth_vand', 3); voice.event('goth_vand_nar', 2); sfx.play('oar'); }
      return true;
    }
    return false;
  }
  function gothicAdvance(action) {
    const st = A.gothic.stage | 0, n = gothApply(st, action);
    if (n === st) return false;
    A.gothic.stage = n;
    const b = BEATS[st];
    if (b) { voice.event(b.voice, 3); voice.event(b.nar, 2); }
    sfx.play('chime');
    if (n >= GOTH_DONE && G.deed) G.deed('gutthiuda');
    if (G.keep) G.keep('gothic');
    return true;
  }
  function gothicUpdate() {
    gothicInit();
    if (!A.gothic.ready || A.gothic.stage > 0) return;
    const R = GOTH_REALM;
    if (P.x >= R.x0 && P.x <= R.x1 && P.y >= R.y0 && P.y <= R.y1) gothicAdvance('stand');
  }
  function jokeUpdate() {
    const J = world.furniture && world.furniture.joke;
    if (!J) return;
    const cx = Math.floor(P.x), cy = Math.floor(P.y);
    const inside = (r) => r && cx >= r.x0 && cx <= r.x1 && cy >= r.y0 && cy <= r.y1;
    if (!A.joke.rus && inside(J.rus)) { A.joke.rus = true; voice.event('joke_rus_in', 3); }
    if (!A.joke.elv && inside(J.elv)) { A.joke.elv = true; voice.event('joke_elv_in', 3); }
  }
  function gothicUse() {
    if (cousinUse()) return true;
    gothicInit();
    if (!A.gothic.ready || A.gothic.stage >= GOTH_DONE) return false;
    const b = BEATS[A.gothic.stage], m = markFor(A.gothic.stage);
    if (!b || !m || !near(m, 1.7)) return false;
    if (b.need === 'light' && (P.coins | 0) < 1) { sfx.play('buzz'); voice.event('goth_n03', 2); return true; }
    if (b.need === 'light') P.coins -= 1;
    return gothicAdvance(b.need) || true;
  }
  const cuFree = (x, y) => {
    for (let r = 0; r < 8; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const cx = Math.round(x + dx), cy = Math.round(y + dy);
      if (cx > 1 && cy > 1 && cx < N - 1 && cy < N - 1 && world.kind[cy * N + cx] === 0 && !(world.water && world.water[cy * N + cx])) return [cx + 0.5, cy + 0.5];
    }
    return [x, y];
  };
  const cuScore = (n, x, y) => { P.score += n * A.scoreMult(); X.chips(x * CELL, hAt(x, y) + 1.4, y * CELL, 14, 1); };
  function copperInit() {
    const ea = G.actors.find((a) => a.def.copper && a.def.id === 'ea_nasir'), na = G.actors.find((a) => a.def.copper && a.def.id === 'nanni');
    if (!ea || !na) return;
    CU.ready = true; CU.ea = ea; CU.na = na; CU.target = ea;
    // the pedestal: stone shaft, and on it the spinning GIF Cortex minted from Ur's own figure (spin-gif)
    const [px, py] = cuFree(ea.x + 2, ea.y + 1);
    const ped = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.47, 1.15, 8), mat(0xb0a48c, 0.04, 0)); shaft.position.y = 0.57; shaft.castShadow = true; ped.add(shaft);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 0.95), mat(0x8a7c64, 0.04, 0)); cap.position.y = 1.2; ped.add(cap);
    place(ped, px, py);
    const cnv = document.createElement('canvas'); cnv.width = cnv.height = 256;
    const tex = new THREE.CanvasTexture(cnv); tex.colorSpace = THREE.SRGBColorSpace;
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    spr.scale.set(1.5, 1.5, 1); spr.position.set(px * CELL, hAt(px, py) + 2.1, py * CELL); scene.add(spr);
    const img = new Image(); img.src = 'assets/spin/ea_nasir_spin.gif';
    const poster = new Image(); poster.src = 'assets/spin/ea_nasir_spin.poster.png';
    CU.spin = { cnv, tex, img, poster, spr, ped, x: px, y: py, gold: false };
    // the sealed tablet in the temple of Shamash: by the start of the world, in Ur
    const [tx, ty] = cuFree(G.world.start.x + 3, G.world.start.y - 2);
    CU.tablet = { x: tx, y: ty, taken: false, mesh: place(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.36, 0.1), mat(0xc9a06a, 0.3, 0)), tx, ty, 0.7) };
    CU.tablet.mesh.rotation.z = 0.4; CU.tablet.mesh.visible = false;
    // the money-bag, withheld in enemy territory: by a lair, between the two merchants
    const lair = A.lairs[Math.floor(A.lairs.length / 2)];
    const bp = lair ? cuFree(lair.x + 2, lair.y) : cuFree((ea.x + na.x) / 2, (ea.y + na.y) / 2);
    CU.bag = { x: bp[0], y: bp[1], taken: false, mesh: place(new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), mat(0xd8b04a, 0.4, 0.7)), bp[0], bp[1], 0.45) };
    CU.bag.mesh.visible = false;
    // the forecourt ingots: eight oxhides, five fine (bright) and three not (dull) - choose one by one
    CU.ingots = [];
    for (let i = 0; i < 8; i++) {
      const [ix, iy] = cuFree(ea.x - 2 + (i % 4), ea.y + 2.4 + Math.floor(i / 4) * 1.2);
      const good = i % 3 !== 2;
      const m = place(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.15, 0.4), mat(good ? 0xd98a4a : 0x6e4a2a, good ? 0.4 : 0.06, 0.8)), ix, iy, 0.35);
      m.rotation.y = i * 0.7; m.visible = false;
      CU.ingots.push({ x: ix, y: iy, mesh: m, good, done: false });
    }
  }
  function copperUpdate(dt) {
    if (!CU.ready) { copperInit(); if (!CU.ready) return; }
    const S = CU.spin;
    if (S) {
      const im = S.img.complete && S.img.naturalWidth ? S.img : (S.poster.complete && S.poster.naturalWidth ? S.poster : null);
      if (im) { const g2 = S.cnv.getContext('2d'); g2.clearRect(0, 0, 256, 256); g2.drawImage(im, 0, 0, 256, 256); S.tex.needsUpdate = true; }
      S.ped.rotation.y += dt * (S.gold ? 0.9 : 0.15);
      if (S.spr) S.spr.position.y = hAt(S.x, S.y) + 2.1 + Math.sin(t() * 1.3) * 0.05;
    }
    if (CU.stage === 2 && CU.tablet && !CU.tablet.taken && near(CU.tablet, 0.9)) {
      CU.tablet.taken = true; CU.tablet.mesh.visible = false; CU.carrying = 'tablet'; CU.stage = 3; CU.target = CU.na;
      cuScore(500, P.x, P.y); sfx.play('coin_buy'); voice.event('copper_tablet', 3);
    }
    if (CU.stage === 4 && CU.bag && !CU.bag.taken && near(CU.bag, 0.9)) {
      CU.bag.taken = true; CU.bag.mesh.visible = false; CU.carrying = 'bag'; CU.stage = 5; CU.target = CU.na;
      cuScore(1000, P.x, P.y); sfx.play('coin_buy'); voice.event('copper_bag', 3);
    }
  }
  function copperUse() {
    if (!CU.ready) return false;
    const ea = CU.ea, na = CU.na;
    if (CU.stage === 6) {
      const ig = CU.ingots.filter((q) => !q.done).sort((p, q) => dist(p, P) - dist(q, P))[0];
      if (ig && near(ig, 1.7)) {
        ig.done = true; ig.mesh.visible = false;
        if (ig.good) { CU.good++; cuScore(180, ig.x, ig.y); sfx.play('coin_buy'); voice.event('copper_good', 1); }
        else voice.event('copper_reject', 1);
        if (CU.good >= 5) { CU.stage = 7; CU.carrying = 'ingots'; CU.target = na; for (const q of CU.ingots) q.mesh.visible = false; voice.event('copper_carry', 3); }
        return true;
      }
    }
    if (near(ea, 2.1)) {
      ea.talkT = 3.2;
      if (CU.stage === 6) { voice.event('copper_choose', 2); return true; }
      if (CU.stage === 0) { CU.stage = 1; cuScore(250, ea.x, ea.y); voice.event('copper_pitch', 3); return true; }
      if (CU.stage === 1) { CU.stage = 2; CU.tablet.mesh.visible = true; CU.target = CU.tablet; cuScore(250, ea.x, ea.y); voice.event('copper_bad', 3); return true; }
      if (CU.stage < 8) { voice.event('copper_pitch', 1); return true; }
      return false;
    }
    if (near(na, 2.1)) {
      na.talkT = 3.2;
      if (CU.stage === 3 && CU.carrying === 'tablet') { CU.carrying = null; CU.stage = 4; CU.bag.mesh.visible = true; CU.target = CU.bag; cuScore(500, na.x, na.y); voice.event('copper_nanni1', 3); return true; }
      if (CU.stage === 5 && CU.carrying === 'bag') { CU.carrying = null; CU.stage = 6; CU.target = ea; for (const q of CU.ingots) q.mesh.visible = true; cuScore(1000, na.x, na.y); voice.event('copper_nanni3', 3); return true; }
      if (CU.stage === 7 && CU.carrying === 'ingots') {
        CU.carrying = null; CU.stage = 8; CU.target = null;
        P.score += 10800 * A.scoreMult(); P.coins += 18; P.gorgon = Math.min(9, (P.gorgon || 0) + 1);
        if (CU.spin) { CU.spin.gold = true; CU.spin.spr.material.color.set(0xffd76a); }
        X.chips(na.x * CELL, hAt(na.x, na.y) + 1.6, na.y * CELL, 40, 1); sfx.play('fanfare'); voice.event('copper_done', 3); return true;
      }
      if (CU.stage < 8) { voice.event('copper_nanni1', 1); return true; }
      return false;
    }
    return false;
  }

  // ── the kept journey (journey.js): the one-shot things, by the names the world gave them. A journey taken
  // up again must not pay the cairn, a strongbox or a klepsydra a second time. ──
  const named = (list, test) => list.filter((q) => q.key && test(q)).map((q) => q.key);
  A.snap = () => ({
    jars: named(A.jars, (j) => j.opened), lairs: named(A.lairs, (l) => l.hp <= 0), boxes: named(A.boxes, (b) => b.open), captives: named(A.captives, (c) => c.freed),
    cairns: named(A.cairns, (c) => c.seen), clocks: named(A.clocks, (c) => c.spent), walls: named(A.walls, (w) => !w.armed),
    chains: named(A.chains, (c) => c.hp <= 0), nets: named(A.nets, (n) => n.spent),
    allies: A.allies.filter((a) => !a.dead).map((a) => a.def.id),
  });
  A.restore = (s = {}, cu = {}) => {
    const was = (name) => new Set(s[name] || []);
    let k = was('lairs'); for (const l of A.lairs) if (k.has(l.key)) { l.hp = 0; l.stage = 0; scene.remove(l.mesh); }
    k = was('boxes'); for (const b of A.boxes) if (k.has(b.key)) { b.open = true; b.lid.rotation.x = -1.2; b.lid.position.z = -0.25; }
    k = was('captives'); for (const c of A.captives) if (k.has(c.key)) { c.freed = true; scene.remove(c.mesh); }
    k = was('cairns'); for (const c of A.cairns) if (k.has(c.key)) c.seen = true;
    k = was('clocks'); for (const c of A.clocks) if (k.has(c.key)) { c.spent = true; c.running = false; c.water.position.y = 0.25; c.water.scale.setScalar(0.15); }
    k = was('walls'); for (const w of A.walls) if (k.has(w.key)) {
      w.armed = false; w.down = true; w.mesh.position.y = hAt(w.x, w.y) + 1.4;
      const ix = Math.floor(w.x), iy = Math.floor(w.y);
      if (ix > 0 && iy > 0 && ix < N && iy < N) { world.kind[iy * N + ix] = K.WALL; kernel.cells[iy * GRID_MAX + ix] = 1; }
    }
    k = was('chains'); for (const c of A.chains) if (k.has(c.key)) { c.hp = 0; scene.remove(c.mesh); }
    k = was('nets'); for (const n of A.nets) if (k.has(n.key)) { n.spent = true; n.mesh.visible = false; }
    k = was('jars'); for (const j of A.jars) if (k.has(j.key)) { j.opened = true; j.mesh.rotation.z = 0.5; }
    for (const id of A.idols) if (P.gallery.has(id.work)) { id.got = true; id.fig.material.emissiveIntensity = 0.9; }
    // the comrades who were still alive walk in beside you
    (s.allies || []).forEach((id, i) => {
      const def = ALLIES[id];
      if (!def) return;
      const [nx, ny] = kernel.move(P.x, P.y, -Math.cos(P.a) * 0.9 + (i - 1) * 0.5, -Math.sin(P.a) * 0.9, 0.3);
      const a = X.spawnActor(def, nx, ny); a.ally = true; a.fold = 63; A.allies.push(a);
    });
    // the Copper Complaint, at the stage the letter had reached (what is carried follows from the stage)
    if (!CU.ready) copperInit();
    if (CU.ready) {
      const st = Math.max(0, Math.min(8, cu.stage | 0)), done = new Set(cu.ingots || []);
      CU.stage = st; CU.kept = st; CU.good = cu.good | 0;
      CU.carrying = st === 3 ? 'tablet' : st === 5 ? 'bag' : st === 7 ? 'ingots' : null;
      CU.tablet.taken = st >= 3; CU.tablet.mesh.visible = st === 2;
      CU.bag.taken = st >= 5; CU.bag.mesh.visible = st === 4;
      CU.ingots.forEach((q, i) => { q.done = st > 6 || done.has(i); q.mesh.visible = st === 6 && !q.done; });
      CU.target = st <= 1 ? CU.ea : st === 2 ? CU.tablet : st === 3 ? CU.na : st === 4 ? CU.bag : st === 5 ? CU.na : st === 6 ? CU.ea : st === 7 ? CU.na : null;
      if (st >= 8 && CU.spin) { CU.spin.gold = true; CU.spin.spr.material.color.set(0xffd76a); }
    }
  };

  // the jars at Zeus' door (Iliad 24.527-533): three hold gifts; the fourth is Pandora's: the evils fly out, and Hope
  // stays inside under the lid (Hesiod, Works and Days 90-105)
  function openJar(j) {
    j.opened = true; j.mesh.rotation.z = 0.5; sfx.play('chest_open');
    const kind = j.n % 4;
    if (kind === 0) { P.hp = Math.max(P.hp, 150); sfx.play('drink'); voice.event('jar_good', 2); }
    else if (kind === 1) { P.coins += 6; sfx.play('treasure'); voice.event('jar_good', 2); }
    else if (kind === 2) { P.up.strength = Math.min(3, P.up.strength + 1); sfx.play('weapon_up'); voice.event('jar_good', 2); }
    else {
      const harpy = BESTIARY.find((b) => b.id === 'harpy');
      if (harpy) for (let i = 0; i < 3; i++) { const a = X.spawnActor(harpy, j.x + Math.cos(i * 2.1) * 1.4, j.y + Math.sin(i * 2.1) * 1.4); a.st = ST.HUNTING; a.fold = 63; }
      P.hp = Math.min(150, P.hp + 25); sfx.play('thunder'); voice.event('jar_pandora', 3);
    }
  }

  // ── use (E) ──
  A.use = () => {
    if (gothicUse()) return true;
    if (copperUse()) return true;
    if (A.vert && A.vert.use()) return true;
    for (const j of A.jars) if (!j.opened && near(j, 1.6)) { openJar(j); return true; }
    if (P.pig > t()) { sfx.play('oink'); return true; }
    if (P.chariot) { leaveChariot(false); return true; }
    if (P.pegasus) { leavePegasus(false); return true; }
    for (const g of A.pegasi) if (!g.ridden && near(g, 1.8)) {
      g.ridden = true; P.pegasus = g; P.alt = hAt(P.x, P.y) + 1.2; P.flying = false;
      sfx.play('wing_flap'); voice.event('pegasus', 2); return true;
    }
    for (const w of A.wagers) if (near(w, 1.6)) {
      if (P.coins < 3) { sfx.play('buzz'); voice.event('no_coin', 1); return true; }
      P.coins -= 3;
      P.wagerTier = Math.min(3, (P.wagerTier || 0) + 1);
      P.wagerUntil = t() + 40;
      w.flame.visible = true;
      for (const a of G.actors) if (!a.friendly && !a.dead && (a.staked || 0) < P.wagerTier) { a.hp = Math.ceil(a.hp * 1.35); a.staked = P.wagerTier; }
      sfx.play('thunder'); voice.event('wager', 2); return true;
    }
    for (const s of A.stalls) if (near(s, 1.5) && s.ware.visible) {
      if (P.coins < s.good.price) { sfx.play('buzz'); voice.event('no_coin', 1); return true; }
      P.coins -= s.good.price; give(s.good.id); s.ware.visible = false; s.restock = t() + 30; sfx.play('coin_buy'); voice.event('sold', 1); return true;
    }
    for (const c of A.chariots) if (!c.wreck && near(c, 1.8)) { P.chariot = c; c.v = 0; P.x = c.x; P.y = c.y; sfx.play('chariot_mount'); voice.event('chariot', 2); return true; }
    for (const b of A.boxes) if (!b.open && near(b, 1.4)) {
      if (P.bkeys <= 0) { sfx.play('locked'); voice.event('need_key', 1); return true; }
      P.bkeys--; b.open = true; b.lid.rotation.x = -1.2; b.lid.position.z = -0.25; sfx.play('chest_open');
      if (b.piece) {
        P.pieces.push(b.piece); sfx.play('piece_get'); voice.event('piece', 2);
        if (new Set(P.pieces).size >= 6) { P.owned[5] = true; P.weapon = 5; P.cyclT = t() + 25; sfx.play('thunder'); voice.event('cyclopes', 3); }
      } else give(['fire_pots', 'gorgoneion', 'maza', 'pitch', 'amulet', 'moly'][rng.int(6)]);
      return true;
    }
    for (const c of A.captives) if (!c.freed && near(c, 1.6)) {
      c.freed = true; scene.remove(c.mesh); sfx.play('rope_snap'); voice.event(c.def.id === 'theseus' ? 'theseus_freed' : 'captive_freed', 2);
      // Theseus out of the chair is Hades' deed (journey.js)
      if (c.def.id === 'theseus' && G.deed) G.deed('hades');
      const a = X.spawnActor(c.def, c.x, c.y); a.ally = true; A.allies.push(a); P.score += 500; return true;
    }
    return false;
  };

  // ── keys: Q the Gorgon's head, F a fire-pot, C a pankration kick, X Daedalus' wings ──
  A.key = (code) => {
    if (P.hp <= 0) return false;
    const cursed = P.pig > t();
    if (code === 'KeyQ') { if (cursed || P.gorgon <= 0) { sfx.play('empty'); return true; } gorgon(); return true; }
    if (code === 'KeyF') { if (cursed || P.pots <= 0) { sfx.play('empty'); return true; } throwPot(); return true; }
    if (code === 'KeyC') { if (cursed || P.kickCool > t()) return true; kick(); return true; }
    // X: the wings (a pig cannot fly)
    if (code === 'KeyX') { if (cursed || !P.wings || P.wax <= 0 || P.chariot) { sfx.play('empty'); return true; } P.flying = !P.flying; if (P.flying) { P.alt = hAt(P.x, P.y); sfx.play('wing_flap'); voice.event('fly', 2); } return true; }
    return false;
  };
  // the Gorgon's head (Perseus): everything that sees it, and that you can see, turns to stone
  function gorgon() {
    P.gorgon--; G.flash = 0.9; G.gorgonT = t() + 0.7; sfx.play('gorgon'); voice.event('gorgon', 3);
    const R = 14 * A.magicMult();
    A.petrifying = true;
    for (const a of G.actors) {
      if (a.dead || a.friendly || dist(a, P) > R) continue;
      if (dist(a, P) > 3 && !X.losTo(a)) continue;
      if (a.def.boss) X.hitActor(a, a.def.hp * 0.35 * A.magicMult(), 2); else { a.hp = 1; X.hitActor(a, 9999, 2); }
    }
    A.petrifying = false;
    for (const l of A.lairs) if (l.hp > 0 && dist(l, P) < R) hurtLair(l, 40);
  }
  // a fire-pot of pitch and sulphur (Thucydides 2.77: the Peloponnesians at Plataea)
  function throwPot() {
    P.pots--; sfx.play('sling');
    const range = Math.min(9, kernel.ray(P.x, P.y, Math.cos(P.a), Math.sin(P.a), 9) - 0.4);
    const x1 = P.x + Math.cos(P.a) * range, y1 = P.y + Math.sin(P.a) * range;
    const pot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), mat(0xa4552a));
    scene.add(pot);
    A.flying.push({ mesh: pot, x0: P.x, y0: P.y, h0: hAt(P.x, P.y) + 1.4, x1, y1, t0: t(), T: 0.75, arc: 2.5, land: () => fire(x1, y1, 1.7, 6, true) });
  }
  function fire(x, y, r, secs, mine) {
    const disc = new THREE.Mesh(new THREE.CircleGeometry(r * CELL / 2, 20), new THREE.MeshStandardMaterial({ color: 0xff7a22, emissive: 0xff5a10, emissiveIntensity: 1.2, transparent: true, opacity: 0.75 }));
    disc.rotation.x = -Math.PI / 2; disc.position.set(x * CELL, hAt(x, y) + 0.06, y * CELL); scene.add(disc);
    A.fires.push({ x, y, r, until: t() + secs, mesh: disc, mine }); sfx.play('fire_whoosh');
  }
  A.fire = fire;
  // the pankration kick (an Olympic event since 648 BCE): it hurts, it knocks back, it stuns
  function kick() {
    P.kickCool = t() + 0.6; sfx.play('kick');
    for (const a of G.actors) {
      if (a.dead || a.friendly || dist(a, P) > 1.7) continue;
      const ad = Math.atan2(a.y - P.y, a.x - P.x) - P.a;
      if (Math.abs(Math.atan2(Math.sin(ad), Math.cos(ad))) > 0.7) continue;
      X.hitActor(a, 12 * A.meleeMult(), 1);
      [a.x, a.y] = kernel.move(a.x, a.y, Math.cos(P.a) * 1.4, Math.sin(P.a) * 1.4, 0.32); a.painT = 0.6;
      voice.event('kick', 0); return;
    }
    for (const l of A.lairs) if (l.hp > 0 && dist(l, P) < 1.8) { hurtLair(l, 15 * A.meleeMult()); return; }
    for (const c of A.chains) if (c.hp > 0 && dist(c, P) < 1.7) {
      c.hp -= 1; sfx.play('clang'); c.mesh.visible = true;
      if (c.hp <= 0) { scene.remove(c.mesh); voice.event('chains_break', 1); }
      return;
    }
  }

  // ── damage filters (called by game.js) ──
  A.hurtFilter = (n) => {
    if (A.amulet('lion')) { sfx.play('clang'); return 0; }   // the Nemean lion's skin: no weapon pierced it
    if (P.chariot) { P.chariot.hp -= n * 0.6; if (P.chariot.hp <= 0) leaveChariot(true); n *= 0.4; }
    return n * (1 - Math.min(0.75, H().armor + 0.06 * P.up.armor));
  };
  A.hidden = (a) => A.amulet('gyges') && dist(a, P) > 1.3;   // the ring of Gyges (Plato, Republic 2.359d)
  A.flyingAbove = () => A.airborne();
  // which hits a creature takes: Thanatos only from the Gorgon or from Heracles' own arms (Euripides, Alcestis)
  A.allowHit = (a, dmg, kindId) => {
    if (!a.def.immune) return true;
    if (A.petrifying) return true;
    if (kindId === 1 && H().id === 'heracles') { a.wrestled = (a.wrestled || 0) + 1; voice.event('wrestle', 2); if (a.wrestled >= 4) { a.hp = 1; return true; } return false; }
    sfx.play('clang'); return false;
  };
  A.reflects = () => A.amulet('mirror');   // Perseus' shield: arrows and gazes go back where they came from
  A.onKill = (a) => {
    if (a.loot) A.drop(a.loot, a.x, a.y);
    if (!a.ally && (a.def.boss || rng.float() < 0.08)) A.drop('bronze_key', a.x + 0.3, a.y);
    if (a.def.id === 'thanatos') { voice.event('thanatos_down', 3); P.score += 2000; }
    if (a.kid) a.kid.kids = a.kid.kids.filter((q) => q !== a);
    const jw = a.def && a.def.work;
    if ((jw === 'joke_rus' || jw === 'joke_elv') && !G.actors.some((q) => !q.dead && !q.friendly && q.def.work === jw)) {
      voice.event(a.def.work === 'joke_rus' ? 'joke_rus_clear' : 'joke_elv_clear', 3);
    }
  };
  A.rayHitsLair = (ox, oy, ang, wallD, firstHit, dmg) => {
    for (const l of A.lairs) {
      if (l.hp <= 0) continue;
      const rx = l.x - ox, ry = l.y - oy, along = rx * Math.cos(ang) + ry * Math.sin(ang), perp = Math.abs(rx * Math.sin(ang) - ry * Math.cos(ang));
      if (along > 0 && along < wallD && perp < 0.7 && (firstHit === null || along < firstHit)) { hurtLair(l, dmg); return true; }
    }
    return false;
  };
  function hurtLair(l, dmg) {
    l.hp -= dmg; X.chips(l.x * CELL, hAt(l.x, l.y) + 0.4, l.y * CELL, 10, 2); sfx.play('hit_stone');
    const st = Math.max(0, Math.ceil(l.hp / 40));
    if (st < l.stage) { l.stage = st; l.mesh.scale.setScalar(0.4 + 0.2 * st); }
    if (l.hp <= 0) { scene.remove(l.mesh); P.score += 300; sfx.play('lair_crumble'); voice.event('lair_down', 1); }
  }

  // ── the special weapons (game.js asks first) ──
  A.fireSpecial = (w) => {
    if (w.id === 'delium') {   // the Boeotian fire-tube at Delium, 424 BCE (Thucydides 4.100): a cone of flame
      for (const a of G.actors) {
        if (a.dead || a.friendly) continue;
        const d = dist(a, P); if (d > w.range) continue;
        const ad = Math.atan2(a.y - P.y, a.x - P.x) - P.a;
        if (Math.abs(Math.atan2(Math.sin(ad), Math.cos(ad))) < 0.35 && X.losTo(a)) X.hitActor(a, w.dmg, 0);
      }
      const r = Math.min(w.range, kernel.ray(P.x, P.y, Math.cos(P.a), Math.sin(P.a), w.range));
      for (let k = 1; k <= 3; k++) X.chips((P.x + Math.cos(P.a) * r * k / 3) * CELL, hAt(P.x, P.y) + 1.2, (P.y + Math.sin(P.a) * r * k / 3) * CELL, 3, 1.2);
      A.rayHitsLair(P.x, P.y, P.a, r, null, w.dmg);
      return true;
    }
    if (w.id === 'apollo') {
      let angs = [P.a];
      if (P.bless === 'spread') angs = [P.a - 0.2, P.a, P.a + 0.2];
      else if (P.bless === 'homing') {
        let best = null, bd = w.range;
        for (const a of G.actors) {
          if (a.dead || a.friendly) continue;
          const d = dist(a, P); if (d > bd) continue;
          const ad = Math.atan2(a.y - P.y, a.x - P.x) - P.a;
          if (Math.abs(Math.atan2(Math.sin(ad), Math.cos(ad))) > 0.7) continue;
          best = a; bd = d;
        }
        if (best) angs = [Math.atan2(best.y - P.y, best.x - P.x)];
      } else if (P.bless === 'heavy') {
        const ang = P.a, dmg = heavyBlow(w.dmg);
        const r = X.fireRay(P.x, P.y, ang, w.range, 1);
        for (const a of r.hits) {
          X.hitActor(a, dmg, 0);
          if (!a.dead && !a.friendly && !(a.def && a.def.boss)) {
            const [nx, ny] = kernel.move(a.x, a.y, Math.cos(ang) * 1.2, Math.sin(ang) * 1.2, 0.3);
            a.x = nx; a.y = ny;
          }
        }
        A.rayHitsLair(P.x, P.y, ang, r.wallD, r.hits[0] ? dist(r.hits[0], P) : null, dmg);
        const reach = Math.min(r.wallD, r.hits[0] ? dist(r.hits[0], P) : r.wallD);
        G.shots.push({ bolt: true, light: true, x0: P.x, y0: P.y, x1: P.x + Math.cos(ang) * reach, y1: P.y + Math.sin(ang) * reach, t: 0.16 });
        return true;
      } else if (P.bless === 'orbit') {
        for (let i = 0; i < 2; i++) {
          const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), mat(0xffe08a, 0.9, 0.4));
          scene.add(mesh);
          A.orbit.push({ ang: P.a + i * Math.PI, life: ORBIT_LIFE, hit: new Set(), mesh, r: ORBIT_R });
        }
        return true;
      }
      for (const ang of angs) {
        const r = X.fireRay(P.x, P.y, ang, w.range, w.pierce || 4);
        for (const a of r.hits) X.hitActor(a, w.dmg, 0);
        A.rayHitsLair(P.x, P.y, ang, r.wallD, r.hits[0] ? dist(r.hits[0], P) : null, w.dmg);
        const reach = Math.min(r.wallD, r.hits[0] ? dist(r.hits[0], P) : r.wallD);
        G.shots.push({ bolt: true, light: true, x0: P.x, y0: P.y, x1: P.x + Math.cos(ang) * reach, y1: P.y + Math.sin(ang) * reach, t: 0.12 });
      }
      return true;
    }
    return false;
  };

  // ── the chariot ──
  function leaveChariot(wrecked) {
    const c = P.chariot; if (!c) return;
    P.chariot = null;
    if (wrecked) { c.wreck = true; c.mesh.rotation.z = 0.6; X.chips(c.x * CELL, hAt(c.x, c.y) + 1, c.y * CELL, 60, 4); sfx.play('crash'); X.hurtPlayer(25); voice.event('chariot_wreck', 2); }
    else sfx.play('chariot_mount');
    const [nx, ny] = kernel.move(c.x, c.y, Math.cos(c.h + 1.57) * 1.2, Math.sin(c.h + 1.57) * 1.2, 0.3); P.x = nx; P.y = ny;
  }
  function driveChariot(dt, input) {
    const c = P.chariot;
    const top = 9 * (0.3 + 0.7 * c.stam);
    c.v += (input.fwd > 0 ? 6 : input.fwd < 0 ? -9 : -2.5) * dt; c.v = Math.max(-2, Math.min(top, c.v));
    if (Math.abs(c.v) < 0.05 && !input.fwd) c.v = 0;
    c.h += (input.strafe || 0) * dt * (1.4 + 0.1 * Math.abs(c.v)) * Math.sign(c.v || 1);
    const [nx, ny] = kernel.move(c.x, c.y, Math.cos(c.h) * c.v * dt, Math.sin(c.h) * c.v * dt, 0.6);
    if (Math.hypot(nx - c.x, ny - c.y) < Math.abs(c.v) * dt * 0.3 && Math.abs(c.v) > 1) { c.v *= -0.3; sfx.play('hit_stone'); }
    c.x = nx; c.y = ny; P.x = nx; P.y = ny;
    c.stam = Math.max(0, c.stam - Math.abs(c.v) * dt * 0.006);
    if (c.stam < 0.2 && !c.tired) { c.tired = true; voice.event('horses_tired', 1); }
    for (const tr of A.troughs) if (dist(tr, c) < 2) { if (c.stam < 0.95) sfx.play('drink'); c.stam = 1; c.tired = false; }
    // the scythes: whatever the chariot runs down at speed
    if (Math.abs(c.v) > 3) for (const a of G.actors) {
      if (a.dead || a.friendly || dist(a, c) > 1.2) continue;
      if ((c.hitT.get(a) || 0) > t()) continue;
      c.hitT.set(a, t() + 0.6); X.hitActor(a, 8 * Math.abs(c.v), 1); sfx.play('hit_flesh');
    }
    if (Math.abs(c.v) > 0.5 && rng.float() < dt * 2.2) sfx.play('chariot_wheels', { gain: 0.4 });
    P.bob += Math.abs(c.v) * dt * 2;
  }

  function leavePegasus(wrecked) {
    const g = P.pegasus; if (!g) return;
    P.pegasus = null; g.ridden = false;
    if (wrecked) { g.stam = 0; X.hurtPlayer(10); }
    const ground = hAt(P.x, P.y);
    P.alt = ground;
    g.mesh.position.set(P.x * CELL, ground, P.y * CELL);
    const [nx, ny] = kernel.move(P.x, P.y, Math.cos(P.a + 1.57) * 1.1, Math.sin(P.a + 1.57) * 1.1, 0.3);
    P.x = nx; P.y = ny;
    sfx.play('land');
  }
  function drivePegasus(dt, input) {
    const g = P.pegasus;
    const sp = 7 * dt * (0.35 + 0.65 * g.stam);
    const mx = (Math.cos(P.a) * input.fwd - Math.sin(P.a) * input.strafe) * sp;
    const my = (Math.sin(P.a) * input.fwd + Math.cos(P.a) * input.strafe) * sp;
    P.x = Math.max(2, Math.min(N - 3, P.x + mx));
    P.y = Math.max(2, Math.min(N - 3, P.y + my));
    const ground = hAt(P.x, P.y);
    const want = ground + (P.pitch > 0.2 ? 14 : P.pitch < -0.15 ? 2.2 : 8);
    P.alt += (want - P.alt) * Math.min(1, dt * 1.4);
    g.stam = Math.max(0, g.stam - dt * (0.018 + Math.abs(input.fwd) * 0.028));
    g.mesh.position.set(P.x * CELL, P.alt, P.y * CELL);
    g.mesh.rotation.y = -P.a;
    if (g.stam < 0.2 && !g.tired) { g.tired = true; voice.event('pegasus_tired', 1); }
    if (g.stam <= 0 && P.alt - ground < 0.6) leavePegasus(false);
    if (rng.float() < dt * 1.3) sfx.play('wing_flap', { gain: 0.28 });
    P.bob += sp * 2;
  }
  // ── movement hook: the chariot, Pegasus and the wings replace walking ──
  A.move = (dt, input) => {
    if (P.frozen > t()) return true;
    if (A.vert && A.vert.move(dt)) return true;
    if (P.chariot) { driveChariot(dt, input); return true; }
    if (P.pegasus) { drivePegasus(dt, input); return true; }
    if (P.flying) {   // Daedalus' wings (Ovid, Met. 8.183-235): fly between the sea and the sun; too high and the wax melts
      const sp = 6 * dt, mx = (Math.cos(P.a) * input.fwd - Math.sin(P.a) * input.strafe) * sp, my = (Math.sin(P.a) * input.fwd + Math.cos(P.a) * input.strafe) * sp;
      P.x = Math.max(2, Math.min(N - 3, P.x + mx)); P.y = Math.max(2, Math.min(N - 3, P.y + my));
      const ground = hAt(P.x, P.y), cruise = Math.max(ground, 0) + 13, sun = P.pitch > 0.35;
      P.alt += ((P.wax > 0 ? (sun ? cruise + 10 : cruise) : ground) - P.alt) * Math.min(1, dt * (P.wax > 0 ? 1.2 : 0.8));
      P.wax = Math.max(0, P.wax - dt * (sun ? 6 : 1.2));
      if (sun && !P.sunWarned) { P.sunWarned = true; voice.event('too_high', 2); }
      if (!sun) P.sunWarned = false;
      if (P.wax <= 0 && !P.melting) { P.melting = true; voice.event('wax_melts', 3); sfx.play('wax'); }
      if (P.wax <= 0 && P.alt - ground < 0.4) land();
      if (rng.float() < dt * 1.5) sfx.play('wing_flap', { gain: 0.35 });
      P.bob += sp * 2;
      return true;
    }
    return false;
  };
  function land() {
    P.flying = false; P.melting = false;
    const k = world.kind[Math.floor(P.y) * N + Math.floor(P.x)];
    if (k !== K.FLOOR) {   // came down on a wall or a column: the nearest floor
      for (let r = 1; r < 10; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const x = Math.floor(P.x) + dx, y = Math.floor(P.y) + dy; if (x > 0 && y > 0 && x < N && y < N && world.kind[y * N + x] === K.FLOOR) { P.x = x + 0.5; P.y = y + 0.5; r = 99; dy = 99; break; } }
    }
    sfx.play('land');
  }
  A.camHeight = (base) => {
    const sh = A.vert ? A.vert.standH() : null;
    if (sh !== null) return sh + 1.65;
    return P.flying || P.pegasus ? P.alt + 1.4 : P.pig > t() ? base - 0.95 : P.chariot ? base + 0.7 : base;
  };

  function layThread() {
    const ring = world.ring[Math.floor(P.y) * N + Math.floor(P.x)];
    const goal = (ring === 6 && world.gates && world.gates.hades) || (ring === 7 && world.gates && world.gates.anabasis) || (ring === 8 && world.gates && world.gates.olympus) || (ring === 9 && world.gates && world.gates.agon) || [world.start.x, world.start.y];
    const tx = Math.floor(goal[0]), ty = Math.floor(goal[1]);
    const sx = Math.floor(P.x), sy = Math.floor(P.y);
    const pass = (x, y) => x > 0 && y > 0 && x < N - 1 && y < N - 1 && (world.kind[y * N + x] === K.FLOOR || world.kind[y * N + x] === K.DOOR || world.kind[y * N + x] === K.LOCK);
    if (!pass(sx, sy)) return;
    const prev = new Int32Array(N * N);
    prev.fill(-1);
    const q = [sy * N + sx];
    prev[q[0]] = q[0];
    let found = -1, qi = 0, guard = 0;
    while (qi < q.length && guard++ < 9000) {
      const i = q[qi++];
      const x = i % N, y = (i / N) | 0;
      if (x === tx && y === ty) { found = i; break; }
      for (const j of [i + 1, i - 1, i + N, i - N]) {
        if (j < 0 || j >= N * N || prev[j] !== -1) continue;
        const X = j % N, Y = (j / N) | 0;
        if (Math.abs(X - x) + Math.abs(Y - y) !== 1 || !pass(X, Y)) continue;
        prev[j] = i; q.push(j);
      }
    }
    const path = [];
    if (found >= 0) {
      let i = found, steps = 0;
      while (i !== sy * N + sx && steps++ < 500) { path.push(i); i = prev[i]; }
      path.reverse();
    }
    const show = path.slice(0, 36);
    while (A.beads.length < show.length) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), mat(0xf2e27a, 0.75, 0.45));
      scene.add(b); A.beads.push(b);
    }
    A.beads.forEach((b, i) => {
      if (i >= show.length) { b.visible = false; return; }
      const x = show[i] % N, y = (show[i] / N) | 0;
      b.visible = true;
      b.position.set((x + 0.5) * CELL, hAt(x + 0.5, y + 0.5) + 0.08, (y + 0.5) * CELL);
    });
  }
  // ── the per-frame rules ──
  A.update = (dt, input) => {
    if (A.orbit.length) {
      const keep = [];
      for (const o of A.orbit) {
        o.life -= dt; o.ang += dt * 3.4;
        if (o.life <= 0) { scene.remove(o.mesh); continue; }
        const x = P.x + Math.cos(o.ang) * o.r, y = P.y + Math.sin(o.ang) * o.r;
        o.mesh.position.set(x * CELL, hAt(x, y) + 1.1, y * CELL);
        for (const a of G.actors) {
          if (!a || a.dead || a.friendly || o.hit.has(a)) continue;
          if (Math.hypot(a.x - x, a.y - y) < 0.7) { o.hit.add(a); X.hitActor(a, 14, 0); }
        }
        for (const l of A.lairs) {
          if (l.hp <= 0 || o.hit.has(l)) continue;
          if (Math.hypot(l.x - x, l.y - y) < 0.9) { o.hit.add(l); hurtLair(l, 14); }
        }
        keep.push(o);
      }
      A.orbit = keep;
    }
    copperUpdate(dt);
    gothicUpdate();
    jokeUpdate();
    if (A.vert) A.vert.update(dt);
    // a new stage of the complaint is kept (silently) when the run has a tablet
    if (CU.stage !== (CU.kept | 0)) { CU.kept = CU.stage; if (G.keep) G.keep('copper'); }
    if (P.hp > 0) {
      // hunger: the hero's strength drains as the game goes (Heracles, the glutton of the comedies, faster)
      P.hungerT += dt * H().hunger;
      if (P.hungerT > 6) { P.hungerT = 0; P.hp -= 1; if (P.hp <= 0) X.die(); }
      if (P.hp < 30 && (P.hungryT || 0) < t()) { P.hungryT = t() + 45; voice.event('hungry_' + H().id, 2); }
      // the Styx burns; the Kentrites drags; the chasm under Olympus throws you back up the climb
      const wtr = waterAt(P.x, P.y);
      if (!P.flying && !P.chariot && !(P.pegasus && A.airborne()) && !(A.vert && A.vert.holds())) {
        if (wtr === 1 && !A.amulet('lion')) { P.hp -= 8 * dt; if (P.hp <= 0) X.die(); if ((P.styxT || 0) < t()) { P.styxT = t() + 4; sfx.play('hurt'); } }
        // v1.50: the chasm, Okeanos (the world's edge) and the dark of Hades are all falls; the talaria catch one
        if ((wtr === 4 && hAt(P.x, P.y) <= CHASM_H + 1) || wtr === 5 || wtr === 6) {
          if (P.talaria > 0) { P.talaria--; sfx.play('wing_flap'); voice.event('talaria_saves', 2); }
          else { X.hurtPlayer(wtr === 5 ? 10 : wtr === 6 ? 12 : 15); sfx.play('fall'); voice.event(wtr === 5 ? 'okeanos' : 'fall', 2); }
          const s = P.safeHigh || [P.checkpoint.x, P.checkpoint.y]; P.x = s[0]; P.y = s[1];
        }
        else if (wtr !== 4 && wtr !== 5 && wtr !== 6) P.safeHigh = [P.x, P.y];
      }
      // the amulets run out
      if (P.amulet && P.amulet.until <= t()) { P.amulet = null; sfx.play('amulet_off'); }
      if (A.amulet('aegis')) for (const a of G.actors) if (!a.friendly && !a.dead && dist(a, P) < 12) a.fearT = Math.max(a.fearT || 0, 0.5);
      // the Cyclopes' thunderbolt lasts its while, then the pieces scatter again (the six-piece gun)
      if (P.cyclT && P.cyclT < t()) { P.cyclT = 0; P.owned[5] = false; P.pieces = []; if (P.weapon === 5) P.weapon = 1; voice.event('cyclopes_gone', 1); }
      // herms
      for (const h of A.herms) if (h.to && near(h, 0.7) && (P.hermT || 0) < t()) { const fx = P.x, fy = P.y; P.hermT = t() + 2; P.x = h.to.x + 1; P.y = h.to.y; if (G.warp) G.warp(fx, fy, P.x, P.y, 'herm'); voice.event('herm', 0); break; }
      // the sea: Thalatta! (Anabasis 4.7.24)
      // the cairn above the sea is also the march's deed (journey.js)
      for (const c of A.cairns) if (!c.seen && near(c, 6)) { c.seen = true; P.score += 5000; sfx.play('fanfare'); voice.event('thalatta', 3); if (G.deed) G.deed('anabasis'); }
      if (P.pig && P.pig < t()) { P.pig = 0; voice.event('pig_gone', 1); }
      const apple = P.appleUntil > t();
      if (!apple && P.appleOn) { P.appleOn = false; voice.event('eris_gone', 1); }
      if (P.wagerUntil && P.wagerUntil < t() && P.wagerTier) { P.wagerTier = 0; voice.event('wager_done', 1); for (const w of A.wagers) w.flame.visible = false; }
      const high = A.airborne();
      if (!high && !P.chariot) {
        for (const n of A.nets) if (!n.spent && dist(n, P) < 0.6) { n.spent = true; n.mesh.visible = false; P.frozen = t() + 1.25; sfx.play('net'); voice.event('net', 1); }
        for (const c of A.chains) if (c.hp > 0 && dist(c, P) < 0.55) {
          const ang = Math.atan2(P.y - c.y, P.x - c.x) || 0.3;
          P.x += Math.cos(ang) * 0.85; P.y += Math.sin(ang) * 0.85;
          P.frozen = Math.max(P.frozen, t() + 0.35);
          c.mesh.visible = true; sfx.play('clang');
          if (!c.said) { c.said = true; voice.event('chains', 1); }
        }
      }
      for (const s of A.springs) if (dist(s, P) < 1.25 && !P.flying && !P.pegasus) {
        if (P.hp < 150) P.hp = Math.min(150, P.hp + 16 * dt);
        P.oil = Math.min(100, (P.oil || 0) + 40 * dt);
        if (s.said < t()) { s.said = t() + 8; sfx.play('drink'); voice.event('spring', 1); }
      }
      for (const id of A.idols) if (!id.got && dist(id, P) < 1.05) {
        id.got = true; id.fig.material.emissiveIntensity = 0.9; P.gallery.add(id.work); P.score += 150;
        sfx.play('chime'); voice.event('idol', 1);
        if (P.gallery.size >= WORKS.length) { P.score += 4000; sfx.play('fanfare'); voice.event('gallery', 3); }
      }
      for (const c of A.clocks) {
        if (c.spent) continue;
        if (!c.running && dist(c, P) < c.r) {
          c.running = true; c.t0 = t(); sfx.play('water_clock'); voice.event('klepsydra', 2);
          for (let i = 0; i < 8; i++) A.drop('owl_coin', c.x + Math.cos(i) * (0.7 + (i % 3) * 0.35), c.y + Math.sin(i * 1.3) * (0.7 + (i % 2) * 0.4));
          c.coins = G.items.slice(-8);
        }
        if (!c.running) continue;
        const left = impl.klepsydraLeft(t() - c.t0, c.dur);
        c.water.position.y = 0.25 + left * 0.7;
        c.water.scale.setScalar(Math.max(0.15, left));
        if (left <= 0) {
          c.spent = true;
          for (const it of c.coins) if (it && !it.taken) { it.taken = true; it.mesh.visible = false; }
          sfx.play('crash'); voice.event('klepsydra_out', 2);
          if (dist(c, P) < c.r) X.hurtPlayer(12);
          if (G.contest) G.over = true;
        }
      }
      for (const w of A.walls) if (w.armed && dist(w, P) < 2.4 && dist(w, P) > 0.7) { w.armed = false; w.t0 = t(); sfx.play('rope_snap'); voice.event('wall_fall', 1); }
      if (P.thread && (P.pathT || 0) < t()) { P.pathT = t() + 0.45; layThread(); }
      if (P.pig > t() && rng.float() < dt * 0.7) sfx.play('oink');
    }
    // stalls restock
    for (const s of A.stalls) if (!s.ware.visible && s.restock < t()) s.ware.visible = true;
    // fires burn what stands in them
    for (const f of A.fires) {
      if (f.until < t()) { if (f.mesh.parent) scene.remove(f.mesh); continue; }
      f.mesh.material.opacity = 0.55 + 0.25 * Math.sin(t() * 23 + f.x);
      for (const a of G.actors) if (!a.dead && !a.friendly && dist(a, f) < f.r) X.hitActor(a, 18 * dt * (f.mine ? 1 : 0.7), 0);
      if (dist(f, P) < f.r && !P.flying && !(P.pegasus && A.airborne())) { P.hp -= 8 * dt * (A.amulet('lion') ? 0 : 1); if (P.hp <= 0) X.die(); }
      for (const l of A.lairs) if (l.hp > 0 && dist(l, f) < f.r) hurtLair(l, 10 * dt);
    }
    A.fires = A.fires.filter((f) => f.until >= t());
    for (const w of A.walls) {
      if (w.armed || w.down) continue;
      const drop = impl.wallDrop(t() - w.t0, w.h, 9.81);
      w.mesh.position.y = hAt(w.x, w.y) + (w.h + 1.4) - drop;
      if (drop >= w.h - 0.02) {
        w.down = true;
        const ix = Math.floor(w.x), iy = Math.floor(w.y);
        if (ix > 0 && iy > 0 && ix < N && iy < N) { world.kind[iy * N + ix] = K.WALL; kernel.cells[iy * GRID_MAX + ix] = 1; }
        sfx.play('crash');
        if (Math.hypot(P.x - w.x, P.y - w.y) < 0.7 && !A.airborne()) X.hurtPlayer(18);
      }
    }
    // things in the air: pots, boulders
    for (const o of A.flying) {
      const k = Math.min(1, (t() - o.t0) / o.T), x = o.x0 + (o.x1 - o.x0) * k, y = o.y0 + (o.y1 - o.y0) * k;
      o.mesh.position.set(x * CELL, o.h0 + (hAt(o.x1, o.y1) - o.h0) * k + o.arc * 4 * k * (1 - k), y * CELL);
      if (k >= 1 && !o.done) { o.done = true; scene.remove(o.mesh); o.land(); }
    }
    A.flying = A.flying.filter((o) => !o.done);
    // the sown fields keep sowing (the dungeon crawl's generators), while you are near
    for (const l of A.lairs) {
      if (l.hp <= 0 || l.next > t()) continue;
      l.next = t() + 5 + rng.float() * 4;
      if (dist(l, P) > 16 || l.kids.length >= 5) continue;
      const pool = BESTIARY.filter((b) => b.work === l.work && !b.boss && !b.special);
      if (!pool.length) continue;
      const def = pool[rng.int(pool.length)];
      const a = X.spawnActor(def, l.x + (rng.float() - 0.5), l.y + (rng.float() - 0.5));
      a.st = ST.HUNTING; a.fold = 63; a.kid = l; l.kids.push(a); sfx.play('popup');
      if (P.wagerUntil > t()) a.hp = Math.ceil(a.hp * (1 + 0.35 * P.wagerTier));
    }
    for (const h of A.herms) h.glow.rotation.z += dt * 2;
  };

  // ── the creatures' new ways (game.js asks before its own AI; true = handled) ──
  A.think = (a, dt) => {
    const d = dist(a, P), D = a.def;
    const drawn = (P.appleUntil > t() || CU.carrying) && !a.friendly;   // Eris' apple, or silver on the road: carrying for Nanni smells just as sweet
    if (drawn) {
      a.fearT = 0;
      if (a.st === ST.DORMANT || a.st === ST.WAKING) { a.st = ST.HUNTING; a.fold = 63; }
      if (d > 1.6 && a.st !== ST.PETRIFIED && a.st !== ST.PAINED) {
        const ang = Math.atan2(P.y - a.y, P.x - a.x), sp = D.speed * 1.15 * dt;
        [a.x, a.y] = kernel.move(a.x, a.y, Math.cos(ang) * sp, Math.sin(ang) * sp, 0.32);
        return true;
      }
    }
    if (a.ally) {   // a freed comrade: keep close, strike what threatens you
      let foe = null, fd = 7;
      for (const q of G.actors) if (!q.dead && !q.friendly && dist(q, a) < fd && !q.def.immune) { fd = dist(q, a); foe = q; }
      const target = foe || (d > 2.5 ? P : null);
      if (d > 26) { a.x = P.x - Math.cos(P.a) * 1.5; a.y = P.y - Math.sin(P.a) * 1.5; }
      if (target) { const ang = Math.atan2(target.y - a.y, target.x - a.x), sp = D.speed * dt; if (dist(a, target) > 1.1) [a.x, a.y] = kernel.move(a.x, a.y, Math.cos(ang) * sp, Math.sin(ang) * sp, 0.32); }
      if (foe && fd < 1.4 && (a.cool || 0) <= 0) {
        a.cool = 0.8; a.atkT = 0; X.hitActor(foe, D.bite * 1.5, 1);
        if (!a.barked && (a.def.id === 'comrade' || a.def.id === 'theseus')) { a.barked = true; voice.cry('aad_grc_coming', a.x, a.y, P); }
      }
      return true;
    }
    if (D.patrol) {   // the Ker walks its ledge back and forth; if its look falls on you it shrieks and the small Keres swoop
      if (!a.home) { a.home = [a.x, a.y]; a.pdir = 1; a.st = ST.HUNTING; a.fold = 63; }
      const sp = D.speed * dt * 0.7, ny = a.y + a.pdir * sp;
      if (Math.abs(ny - a.home[1]) > 4) a.pdir = -a.pdir; else [a.x, a.y] = kernel.move(a.x, a.y, 0, a.pdir * sp, 0.32);
      const look = Math.atan2(P.y - a.y, P.x - a.x), facing = Math.abs(Math.atan2(Math.sin(look - (a.pdir > 0 ? Math.PI / 2 : -Math.PI / 2)), Math.cos(look - (a.pdir > 0 ? Math.PI / 2 : -Math.PI / 2)))) < 0.8;
      if (d < 10 && facing && (a.alarmT || 0) < t() && X.losTo(a) && P.hp > 0) {
        a.alarmT = t() + 10; voice.cry(D.cry, a.x, a.y, P); voice.event('ker_alarm', 2);
        const shade = BESTIARY.find((b) => b.work === 'hades' && b.id === 'shade');
        if (shade) for (let i = 0; i < 3; i++) { const s = X.spawnActor(shade, a.x + Math.cos(i * 2.1) * 1.2, a.y + Math.sin(i * 2.1) * 1.2); s.st = ST.HUNTING; s.fold = 63; }
      }
      a.cool = Math.max(0, (a.cool || 0) - dt);
      if (d < 1.2 && a.cool <= 0 && !A.flyingAbove()) { a.cool = 1.2; a.atkT = 0; X.hurtPlayer(D.bite, a); }
      return true;
    }
    if (a.st !== ST.HUNTING && a.st !== ST.STRIKING) return false;
    if (D.drain) {   // Thanatos: he comes slowly and takes life by touch, up to a measure, then goes
      const ang = Math.atan2(P.y - a.y, P.x - a.x); [a.x, a.y] = kernel.move(a.x, a.y, Math.cos(ang) * D.speed * dt, Math.sin(ang) * D.speed * dt, 0.32);
      if (d < 1.0 && !A.flyingAbove()) { const n = 6 * dt * (A.amulet('lion') ? 0 : 1); P.hp -= n; a.taken = (a.taken || 0) + n; if (P.hp <= 0) X.die(); if ((a.cryT || 0) < t()) { a.cryT = t() + 3; sfx.play('thanatos'); } }
      if ((a.taken || 0) > 150) { a.taken = 0; a.x = REALMS.hades.x0 + 10 + rng.int(40); a.y = REALMS.hades.y0 + 10 + rng.int(70); voice.event('thanatos_leaves', 2); }
      return true;
    }
    if (D.kamikaze && d < 0.85 && !A.flyingAbove()) { X.hurtPlayer(D.bite); a.dead = true; a.deadT = 0.7; a.hp = 0; sfx.play('shade'); return true; }   // a shade strikes once and is gone
    if (D.thief) {
      if (a.loot) {   // run off with it; far enough and it is gone for good
        const ang = Math.atan2(a.y - P.y, a.x - P.x); [a.x, a.y] = kernel.move(a.x, a.y, Math.cos(ang) * D.speed * dt, Math.sin(ang) * D.speed * dt, 0.32);
        if (d > 30) { a.dead = true; a.deadT = 1; a.hp = 0; } return true;
      }
      if (d < 0.9) {
        const what = P.gorgon > 0 ? 'gorgoneion' : P.bkeys > 0 ? 'bronze_key' : P.pots > 0 ? 'fire_pots' : P.coins >= 3 ? 'owl_coin' : null;
        if (what) { if (what === 'gorgoneion') P.gorgon--; else if (what === 'bronze_key') P.bkeys--; else if (what === 'fire_pots') P.pots = Math.max(0, P.pots - 3); else P.coins -= 3; a.loot = what; sfx.play('thief'); voice.event('thief', 2); }
        return true;
      }
      return false;
    }
    if (D.charge) {   // the scythed chariot charges in straight lines and turns at the walls
      if (!a.dash || a.dash.until < t()) a.dash = { ang: Math.atan2(P.y - a.y, P.x - a.x), until: t() + 2.4 };
      const sp = D.speed * dt, [nx, ny] = kernel.move(a.x, a.y, Math.cos(a.dash.ang) * sp, Math.sin(a.dash.ang) * sp, 0.5);
      if (Math.hypot(nx - a.x, ny - a.y) < sp * 0.4) a.dash.until = t() + 0.6; a.x = nx; a.y = ny;
      if (d < 1.2 && (a.cool || 0) <= 0 && !A.flyingAbove()) { a.cool = 1.0; X.hurtPlayer(D.bite); }
      return true;
    }
    if (D.gaze) {   // Medusa: look at her face and you stiffen to stone, unless Perseus' shield turns the gaze back
      const facing = Math.abs(Math.atan2(Math.sin(Math.atan2(a.y - P.y, a.x - P.x) - P.a), Math.cos(Math.atan2(a.y - P.y, a.x - P.x) - P.a))) < 0.45;
      if (d < 12 && facing && X.losTo(a)) {
        if (A.reflects()) { X.hitActor(a, 40 * dt, 2); if ((a.cryT || 0) < t()) { a.cryT = t() + 2; voice.event('medusa_reflect', 2); } }
        else { P.stoneT += dt; if (P.stoneT > 1.2) { P.stoneT = 0; X.hurtPlayer(20); P.frozen = t() + 1; sfx.play('petrify'); voice.event('stone_gaze', 2); } }
      } else P.stoneT = Math.max(0, P.stoneT - dt);
      return false;
    }
    if (D.teleport && (a.tpT || 0) < t() && d < 14) {   // Circe vanishes and is elsewhere
      a.tpT = t() + 6 + rng.float() * 3;
      const ang = rng.float() * 6.283, [nx, ny] = kernel.move(a.x, a.y, Math.cos(ang) * 7, Math.sin(ang) * 7, 0.32);
      X.chips(a.x * CELL, hAt(a.x, a.y) + 1, a.y * CELL, 20, 2); a.x = nx; a.y = ny; sfx.play('shimmer');
    }
    if (D.fire && d < 4 && (a.fireT || 0) < t()) { a.fireT = t() + 3; fire(P.x, P.y, 1.6, 3, false); voice.event('chimera_fire', 1); }
    return false;
  };
  // a ranged attack the arcade owns: Circe's cup, a lobbed boulder; the mirror shield returns arrows
  A.ranged = (a) => {
    const D = a.def;
    if (A.reflects() && !D.lob) { X.hitActor(a, D.bite * 2, 0); sfx.play('clang'); return true; }
    if (D.curse === 'pig') {
      if (P.moly > 0) { P.moly--; voice.event('moly_saves', 2); sfx.play('chime'); }
      else { P.pig = t() + 10; P.flying = false; if (P.chariot) leaveChariot(false); voice.event('pig', 3); sfx.play('oink'); }
      return true;
    }
    if (D.lob) {   // a boulder (the Cyclops, Odyssey 9.481) or a sling-stone from the heights: it lands where you WERE
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(D.id === 'cyclops' ? 0.45 : 0.12), mat(0x7a756a, 0.05));
      scene.add(rock); const tx = P.x, ty = P.y;
      A.flying.push({ mesh: rock, x0: a.x, y0: a.y, h0: hAt(a.x, a.y) + 2.2, x1: tx, y1: ty, t0: t(), T: 0.9, arc: 3, land: () => { X.chips(tx * CELL, hAt(tx, ty) + 0.3, ty * CELL, 14, 3); sfx.play('hit_stone'); if (Math.hypot(P.x - tx, P.y - ty) < 1.3 && !A.flyingAbove()) X.hurtPlayer(D.bite); } });
      return true;
    }
    return false;
  };
  // v1.50 the verticals: clouds, crumbling stones, winds, the ferry, Sisyphus, Tantalus, Ixion, the races (verticals.js)
  A.vert = makeVerticals(G, X, A);
  return A;
}
