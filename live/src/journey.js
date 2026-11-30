// journey.js: the kept journey. What counts toward the god's gate, what a wax tablet holds, and the shelf
// of three. Pure: no Three.js, no DOM, no storage of its own. The shelf is handed a key-value store, so
// node can run every line of this file (selfCheck is the gate; main.js runSelfCheck calls it).
//
// The contract is docs/JOURNEY_SCHEME.md. Where this file goes past it, the reason was measured:
//   - an entity key of type:id@x,y is NOT unique (three to six pairs share a cell on seeds 404 / 1 / 777),
//     so a repeat carries #2, #3;
//   - a tablet that is only ever written while the run is alive and unfinished could never show its laurel,
//     so the win writes too (the player is alive at the throne: it is still a living snapshot);
//   - one-shot prizes (the cairn's 5000, a rite, a strongbox, a klepsydra) are kept, or taking up a journey
//     would pay them again.

// v1.50 SCHEMA 2: the Oikoumene moved every cell (the rings to the centre of a 352 grid), so a schema-1 tablet names
// places that are no longer there. It is refused (the voice says the tablet will not open); it is not repaired.
export const SCHEMA = 2;
export const MAX_JOURNEYS = 3;
export const KEY_INDEX = 'ak.journeys', KEY_INDEX_BAK = 'ak.journeys.bak';
export const keyOf = (id) => 'ak.journey.' + id, bakOf = (id) => 'ak.journey.bak.' + id;
// the nine pictures a name is made of (the hi-score entry's own; hud.js draws them, main.js picks them)
export const SIGILS = ['lion', 'eagle', 'bull', 'boar', 'bird', 'snake', 'thunderbolt', 'chariot', 'arrow'];
export const COPPER_DONE = 8;

// three sigils -> a file-safe id. Order matters: lion.eagle.bull is not eagle.lion.bull.
export function slotId(sigil) {
  if (!Array.isArray(sigil) || sigil.length !== 3) return null;
  if (!sigil.every((s) => SIGILS.includes(s))) return null;
  return sigil.join('.').toLowerCase().replace(/[^a-z0-9._-]/g, '_');
}

// A stable name for each thing makeWorld placed, in the order it placed them. The world is a pure
// function of its seed, so the same seed gives the same names in a later sitting.
export function entityKeys(entities) {
  const seen = new Map();
  return (entities || []).map((e) => {
    const base = e.type + ':' + e.id + '@' + Number(e.x).toFixed(2) + ',' + Number(e.y).toFixed(2);
    const n = (seen.get(base) || 0) + 1;
    seen.set(base, n);
    return n === 1 ? base : base + '#' + n;
  });
}

// ── the god's gate ──
// state: { rebus: [{ progress, n, ring }], workIds: [...], visited: iterable of work ids,
//          deedIds: the works that ask a deed (the three realms), deeds: iterable of those done,
//          gallery: iterable of work ids, copper: stage number, plan: bool }
// Every lock read true, and every work stood in. A realm asks more than a footstep (Douglas, 2026-11-05):
// its DEED. Hades: free Theseus, or stand in the hound's hall. The march: the cairn above the sea. Olympus:
// an island past the plateau. The gallery, the copper errand and the plan are counted and drawn, and they
// do not hold the gate (Douglas, the same day: none required; all three done is the crown).
export function progress(state) {
  const st = state || {};
  const rebus = Array.isArray(st.rebus) ? st.rebus : [], ids = Array.isArray(st.workIds) ? st.workIds : [];
  const visited = new Set(st.visited || []), gal = new Set(st.gallery || []), asks = new Set(st.deedIds || []), deeds = new Set(st.deeds || []);
  const locks = rebus.map((r) => (r.n | 0) > 0 && (r.progress | 0) >= (r.n | 0));
  // entered: feet in it. works: done (for a realm, entered and its deed done)
  const entered = ids.map((id) => visited.has(id));
  const works = ids.map((id) => visited.has(id) && (!asks.has(id) || deeds.has(id)));
  const done = locks.filter(Boolean).length + works.filter(Boolean).length, total = locks.length + works.length;
  const met = total > 0 && done === total;
  const errands = { gallery: ids.filter((id) => gal.has(id)).length, galleryOf: ids.length, copper: (st.copper | 0) >= COPPER_DONE, plan: !!st.plan };
  const crown = met && errands.galleryOf > 0 && errands.gallery >= errands.galleryOf && errands.copper && errands.plan;
  return { done, total, met, locks, lockRings: rebus.map((r) => r.ring | 0), works, entered, workIds: ids.slice(), errands, crown };
}
// HOW FAR A RUN GOT, for the hi-score list and the shelf (the "8-3" of a 1986 score table, as pictures):
// the deepest of the six strata it stood in, and the work it was standing in when it ended.
// works: [{ id, ring }]. A realm (ring above 5) is a side road: it does not deepen the stratum.
export function farthest(works, visited, here) {
  const seen = new Set(visited || []);
  let ring = 5;
  for (const w of works || []) if (seen.has(w.id) && w.ring <= 5) ring = Math.min(ring, w.ring);
  return { ring, work: here || null };
}
export function goalMet(state) { return progress(state).met; }

// ── the walked ground (the wax tablet's memory): 65,536 flags as run lengths, zeros first ──
export function seenPack(u8) {
  const out = [];
  if (!u8 || !u8.length) return out;
  let cur = 0, run = 0;
  for (let i = 0; i < u8.length; i++) {
    const b = u8[i] ? 1 : 0;
    if (b === cur) run++; else { out.push(run); cur = b; run = 1; }
  }
  out.push(run);
  return out;
}
export function seenUnpack(runs, n) {
  const u8 = new Uint8Array(n);
  if (!Array.isArray(runs)) return u8;
  let i = 0, cur = 0;
  for (const r of runs) {
    const len = Math.max(0, r | 0);
    if (cur) u8.fill(1, i, Math.min(n, i + len));
    i += len; cur ^= 1;
    if (i >= n) break;
  }
  return u8;
}

// ── WHAT A JOURNEY KEEPS OF THE PLAYER (roadmap item t): one declared list. pack() writes it, game.js applySnap()
// reads it back, and playerFieldsCheck() fails when the player gains a field this file names neither kept nor
// transient, so a new carried thing cannot be lost on a rise without someone deciding it. ──
export const PLAYER_KEPT = {
  x: 'num', y: 'num', a: 'num', pitch: 'num', hp: 'int', lives: 'int', score: 'int', weapon: 'int', owned: 'bools', ammo: 'counts',
  keys: 'strs', oil: 'int', lamp: 'lamp', map: 'bool', glass: 'bool', scry: 'bool', plan: 'bool', hook: 'bool', knownRings: 'ringset',
  checkpoint: 'pos', kills: 'int', secrets: 'int', coins: 'int', bless: 'str', wings: 'bool', wax: 'int', moly: 'int', thread: 'bool',
  pieces: 'ints', up: 'counts', gorgon: 'int', pots: 'int', bkeys: 'int', gallery: 'strs', talaria: 'int', aspis: 'bool', view3d: 'bool',
  // derived: game.js writes these from P.hero, P.cyclT and P.amulet
  hero: 'str', cyclLeft: 'num', amulet: 'strOrNull', amuletLeft: 'num',
};
// which player fields the derived entries stand for
export const PLAYER_DERIVED = { hero: 'hero', cyclLeft: 'cyclT', amulet: 'amulet', amuletLeft: 'amulet' };
// kept, but beside the player: the walked ground
export const PLAYER_ELSEWHERE = ['seen'];
// carried for a moment and NOT kept on purpose: a rise starts them fresh (timers, momentum, rides, the air)
export const PLAYER_TRANSIENT = ['alt', 'appleOn', 'appleUntil', 'bob', 'breath', 'burstT', 'charge', 'chariot', 'cool', 'draftT', 'drag', 'flashT',
  'flying', 'frozen', 'guard', 'hermT', 'hungerT', 'hungryT', 'hurtT', 'hx', 'hy', 'ixT', 'jab', 'kickCool', 'launch', 'melting', 'mouthT',
  'onCloud', 'onStone', 'pathT', 'pegasus', 'pig', 'pitT', 'ride', 'safe', 'safeHigh', 'slide', 'slingPower', 'stoneT', 'styxT', 'sunWarned',
  'vx', 'vy', 'wagerTier', 'wagerUntil', 'gateT', 'p2'];
export function playerFieldsCheck(names) {
  const known = new Set([...Object.keys(PLAYER_KEPT), ...Object.values(PLAYER_DERIVED), ...PLAYER_ELSEWHERE, ...PLAYER_TRANSIENT]);
  return [...names].filter((k) => !known.has(k));
}

// ── a snapshot ──
const num = (v, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const r2 = (v, d = 0) => Math.round(num(v, d) * 100) / 100;
const strs = (v) => [...(v || [])].filter((s) => typeof s === 'string').sort();
const ints = (v) => [...(v || [])].map((n) => n | 0);
const flag = (v) => !!v;
const KIND = {
  num: (v) => r2(v), int: (v) => Math.round(num(v)), bool: flag, lamp: (v) => v !== false, strs, ints: (v) => ints(v),
  ringset: (v) => (v ? ints(v).sort((a, b) => a - b) : null), bools: (v) => (v || []).map(flag),
  counts: (v) => Object.fromEntries(Object.entries(v || {}).map(([k, x]) => [k, Math.max(0, num(x) | 0)])),
  pos: (v) => ({ x: r2(v && v.x), y: r2(v && v.y), a: r2(v && v.a) }), str: (v) => String(v == null ? '' : v), strOrNull: (v) => (v ? String(v) : null),
};
export function packPlayer(P) { return Object.fromEntries(Object.entries(PLAYER_KEPT).map(([k, kind]) => [k, KIND[kind](P[k])])); }

// raw is what game.js campaignSnap() hands over: plain fields, Sets still Sets. meta names the tablet.
export function pack(raw, meta = {}) {
  const P = raw.player || {}, pr = progress(raw.goal);
  return {
    schema: SCHEMA, version: String(meta.version || ''), seed: num(meta.seed, 404) | 0,
    sigil: (meta.sigil || []).slice(0, 3), savedAt: String(meta.savedAt || ''),
    goal: { done: pr.done, total: pr.total, met: pr.met, crown: pr.crown },
    won: flag(raw.won), far: { ring: num(raw.far && raw.far.ring, 5) | 0, work: (raw.far && raw.far.work) || null },
    player: packPlayer(P),
    medals: strs(raw.medals),
    rebus: (raw.goal && raw.goal.rebus || []).map((r) => r.progress | 0),
    locks: (raw.goal && raw.goal.rebus || []).map((r) => [r.ring | 0, r.n | 0]),
    doorsOpen: strs(raw.doorsOpen), pushed: strs(raw.pushed), taken: strs(raw.taken), dead: strs(raw.dead),
    copper: { stage: num(raw.copper && raw.copper.stage) | 0, good: num(raw.copper && raw.copper.good) | 0, carrying: (raw.copper && raw.copper.carrying) || null, ingots: ints(raw.copper && raw.copper.ingots) },
    gothic: num(raw.gothic) | 0,
    veilOpen: strs(raw.veilOpen), visited: strs(raw.visited), deeds: strs(raw.deeds), bridges: ints(raw.bridges),
    arcade: Object.fromEntries(Object.entries(raw.arcade || {}).map(([k, v]) => [k, strs(v)])),
    rites: raw.rites || {}, traps: strs(raw.traps), contest: flag(raw.contest),
    seen: seenPack(raw.seen),
  };
}
// one top-level key per line: small enough for a shared origin, plain enough to diff
export function encode(snap) {
  return '{\n' + Object.keys(snap).map((k) => JSON.stringify(k) + ': ' + JSON.stringify(snap[k])).join(',\n') + '\n}\n';
}
// A file that is cut short, or is not ours, or holds a dead player, is null. It never throws.
export function unpack(text) {
  let s;
  try { s = JSON.parse(text); } catch (e) { return null; }
  if (!s || typeof s !== 'object' || Array.isArray(s)) return null;
  if (s.schema !== SCHEMA) return null;   // v1.50: no migration from schema 1 (the world moved under it)
  if (!Number.isFinite(s.seed) || !slotId(s.sigil)) return null;
  const P = s.player;
  if (!P || typeof P !== 'object' || !Number.isFinite(P.x) || !Number.isFinite(P.y)) return null;
  if (!(P.hp > 0) || !(P.lives > 0)) return null;   // the file is the last LIVING snapshot
  if (!Array.isArray(s.rebus) || !Array.isArray(s.visited)) return null;
  const arr = (v) => (Array.isArray(v) ? v : []);
  return {
    ...s,
    goal: { done: num(s.goal && s.goal.done) | 0, total: num(s.goal && s.goal.total) | 0, met: flag(s.goal && s.goal.met), crown: flag(s.goal && s.goal.crown) },
    won: flag(s.won), far: { ring: num(s.far && s.far.ring, 5) | 0, work: (s.far && s.far.work) || null }, deeds: arr(s.deeds),
    medals: arr(s.medals), locks: arr(s.locks), doorsOpen: arr(s.doorsOpen), pushed: arr(s.pushed), taken: arr(s.taken),
    dead: arr(s.dead), veilOpen: arr(s.veilOpen), traps: arr(s.traps), seen: arr(s.seen), bridges: arr(s.bridges).map((n) => n | 0),
    copper: { stage: num(s.copper && s.copper.stage) | 0, good: num(s.copper && s.copper.good) | 0, carrying: (s.copper && s.copper.carrying) || null, ingots: arr(s.copper && s.copper.ingots) },
    gothic: num(s.gothic) | 0,
    arcade: s.arcade && typeof s.arcade === 'object' ? s.arcade : {}, rites: s.rites && typeof s.rites === 'object' ? s.rites : {},
    player: { ...P, owned: arr(P.owned), keys: arr(P.keys), pieces: arr(P.pieces), gallery: arr(P.gallery), ammo: P.ammo && typeof P.ammo === 'object' ? P.ammo : {}, up: P.up && typeof P.up === 'object' ? P.up : {} },
  };
}
// does this tablet belong to the world that was just raised? (same locks, in the same order)
export function fitsWorld(snap, rebus) {
  if (!snap || !Array.isArray(rebus) || snap.rebus.length !== rebus.length) return false;
  if (!snap.locks.length) return true;
  return rebus.every((r, i) => snap.locks[i] && snap.locks[i][0] === (r.ring | 0) && snap.locks[i][1] === r.glyphs.length);
}

// what the shelf draws for a tablet without opening its file
export function rowOf(snap) {
  const p = snap.player || {};
  return {
    id: slotId(snap.sigil), sigil: snap.sigil.slice(), savedAt: snap.savedAt, goal: snap.goal, won: !!snap.won,
    hero: p.hero || null, far: snap.far || null, deeds: (snap.deeds || []).slice(),
    visited: snap.visited.slice(), locks: snap.rebus.map((v, i) => !!(snap.locks[i] && v >= snap.locks[i][1] && snap.locks[i][1] > 0)),
    lockRings: snap.locks.map((l) => l[0]),
    errands: { gallery: (p.gallery || []).length, copper: (snap.copper.stage | 0) >= COPPER_DONE, plan: !!p.plan },
  };
}
const validRow = (r) => !!(r && typeof r === 'object' && slotId(r.sigil) && r.id === slotId(r.sigil));

// ── the shelf: three tablets. kv = { get(k) -> string|null, set(k, text) -> stored?, del(k) } ──
// A write puts the previous good file in .bak first, then the new one, so a crash between the two
// leaves the last good journey. A read that cannot open the file opens its .bak.
export function makeShelf(kv, max = MAX_JOURNEYS) {
  const index = () => {
    for (const k of [KEY_INDEX, KEY_INDEX_BAK]) {
      try { const a = JSON.parse(kv.get(k) || 'null'); if (Array.isArray(a)) return a.filter(validRow).slice(0, max); } catch (e) { /* try the .bak */ }
    }
    return [];
  };
  const putIndex = (rows) => {
    const prev = kv.get(KEY_INDEX);
    if (prev) kv.set(KEY_INDEX_BAK, prev);
    return kv.set(KEY_INDEX, JSON.stringify(rows.slice(0, max)));
  };
  const S = {
    rows: () => index(),
    list: () => { const r = index(); while (r.length < max) r.push(null); return r; },
    has: (id) => index().some((r) => r.id === id),
    full: () => index().length >= max,
    read(id) {
      for (const k of [keyOf(id), bakOf(id)]) { const s = unpack(kv.get(k)); if (s && slotId(s.sigil) === id) return s; }
      return null;
    },
    // create: a first keep. An id already on the shelf is 'taken'; a fourth journey is 'full'.
    write(snap, create = false) {
      const id = slotId(snap && snap.sigil);
      if (!id || !unpack(encode(snap))) return 'bad';
      const rows = index(), at = rows.findIndex((r) => r.id === id);
      if (create && at >= 0) return 'taken';
      if (at < 0 && rows.length >= max) return 'full';
      const text = encode(snap), prev = kv.get(keyOf(id));
      kv.set(bakOf(id), prev && unpack(prev) ? prev : text);
      const stored = kv.set(keyOf(id), text);
      if (!unpack(kv.get(keyOf(id)))) return 'failed';
      const row = rowOf(snap);
      if (at >= 0) rows[at] = row; else rows.push(row);
      putIndex(rows);
      return stored === false ? 'volatile' : 'ok';
    },
    erase(id) {
      kv.del(keyOf(id)); kv.del(bakOf(id));
      putIndex(index().filter((r) => r.id !== id));
      return !S.has(id);
    },
  };
  return S;
}
// a Map behind the same three verbs: the self-check's store, and the session copy when storage is blocked
export function memoryKV() {
  const m = new Map();
  return { get: (k) => (m.has(k) ? m.get(k) : null), set: (k, v) => { m.set(k, String(v)); return true; }, del: (k) => { m.delete(k); return true; }, map: m };
}

export function selfCheck() {
  const f = [];
  const ids = ['olympia', 'bassae', 'hades'];
  const rebus = [{ progress: 3, n: 3, ring: 1 }, { progress: 4, n: 4, ring: 0 }];
  const whole = { rebus, workIds: ids, visited: ids, gallery: [], copper: 0, plan: false };
  if (slotId(['lion', 'eagle', 'bull']) !== 'lion.eagle.bull' || slotId(['lion', 'eagle', 'bull']) !== slotId(['lion', 'eagle', 'bull'])) f.push('journey: three sigils should make one stable id');
  if (slotId(['lion', 'eagle']) || slotId(['lion', 'eagle', 'zebra']) || slotId('lion')) f.push('journey: a name is exactly three of the nine pictures');
  if (!goalMet(whole)) f.push('journey: every lock and every work should open the gate');
  if (goalMet({ ...whole, visited: ['olympia', 'bassae'] })) f.push('journey: one work missing should hold the gate');
  if (goalMet({ ...whole, rebus: [{ progress: 2, n: 3, ring: 1 }, rebus[1]] })) f.push('journey: one lock unread should hold the gate');
  if (goalMet({ rebus: [], workIds: [], visited: [] })) f.push('journey: an empty world is not a whole journey');
  const errands = progress({ ...whole, visited: ['olympia'], gallery: ids, copper: 8, plan: true });
  if (errands.met || errands.crown) f.push('journey: gallery, copper and plan must not open the gate');
  const crowned = progress({ ...whole, gallery: ids, copper: 8, plan: true });
  if (!crowned.met || !crowned.crown || progress(whole).crown) f.push('journey: the crown is the gate and all three errands');
  if (progress(whole).done !== 5 || progress(whole).total !== 5) f.push('journey: the count is locks plus works');
  const realm = { ...whole, deedIds: ['hades'] };
  if (goalMet(realm) || !progress(realm).entered[2] || progress(realm).works[2]) f.push('journey: a footstep in a realm is not its deed');
  if (!goalMet({ ...realm, deeds: ['hades'] }) || goalMet({ ...realm, deeds: ['hades'], visited: ['olympia', 'bassae'] })) f.push('journey: a realm counts when it is stood in and its deed is done');
  const far = farthest([{ id: 'olympia', ring: 0 }, { id: 'bassae', ring: 1 }, { id: 'hades', ring: 6 }], ['bassae', 'hades'], 'hades');
  if (far.ring !== 1 || far.work !== 'hades' || farthest([], [], null).ring !== 5) f.push('journey: how far a run got is its deepest stratum and where it stood');
  const dup = entityKeys([{ type: 'item', id: 'figs', x: 4.5, y: 9.5 }, { type: 'item', id: 'figs', x: 4.5, y: 9.5 }, { type: 'foe', id: 'lion', x: 4.5, y: 9.5 }]);
  if (new Set(dup).size !== 3 || dup[1] !== dup[0] + '#2') f.push('journey: two things in one cell need two names');
  const seen = new Uint8Array(4096); seen.fill(1, 70, 90); seen[4095] = 1;
  const back = seenUnpack(seenPack(seen), 4096);
  if (back.some((v, i) => v !== seen[i]) || seenUnpack(seenPack(new Uint8Array(64)), 64).some(Boolean)) f.push('journey: the walked ground should survive the tablet');
  const raw = {
    player: { x: 12.5, y: 40.25, a: 1.5, hp: 77, lives: 2, score: 1234, weapon: 2, owned: [true, true, true], ammo: { sling: 9 }, keys: new Set(['tower']), talaria: 2, hero: 'medea', bless: 'straight',
      knownRings: new Set([5]), checkpoint: { x: 10.5, y: 40.5, a: 0 }, hero: 'medea', gallery: new Set(['bassae']), pieces: [1, 4], up: { armor: 1 } },
    medals: new Set(['bassae']), goal: { ...whole, visited: new Set(['olympia', 'bassae']) }, visited: new Set(['olympia', 'bassae']),
    doorsOpen: ['5,6'], taken: ['item:figs@4.50,9.50#2'], dead: ['foe:lion@4.50,9.50'], copper: { stage: 3, good: 0, carrying: 'tablet' }, seen,
    arcade: { cairns: ['cairn:cairn@9.50,9.50'] }, rites: { solved: [1], sunStep: 2 },
  };
  const meta = { version: '0.00', seed: 404, sigil: ['lion', 'eagle', 'bull'], savedAt: '2026-11-05T00:00:00Z' };
  const snap = pack(raw, meta), text = encode(snap), again = unpack(text);
  if (!again || encode(again) !== text) f.push('journey: a snapshot packed and unpacked should match');
  if (again && (again.goal.met || again.goal.done !== 4 || again.player.keys[0] !== 'tower' || again.visited.length !== 2)) f.push('journey: the snapshot lost a field');
  if (unpack(text.slice(0, text.length >> 1)) !== null || unpack('') !== null || unpack('[]') !== null || unpack('{"schema":99}') !== null) f.push('journey: a cut-short file is null, not a throw');
  if (unpack(text.replace('"schema": 2', '"schema": 1')) !== null) f.push('journey: a v1.38 tablet (schema 1) names cells that moved; it must be refused');
  if (!again || again.player.talaria !== 2) f.push('journey: a declared kept field (talaria) did not survive');
  if (playerFieldsCheck(['x', 'hp', 'seen', 'cyclT', 'onCloud']).length || playerFieldsCheck(['newThing'])[0] !== 'newThing') f.push('journey: the kept-field list must name every player field');
  if (unpack(encode(pack({ ...raw, player: { ...raw.player, hp: 0 } }, meta))) !== null) f.push('journey: a dead player is not a living snapshot');
  if (!fitsWorld(again, [{ ring: 1, glyphs: [1, 2, 3] }, { ring: 0, glyphs: [1, 2, 3, 4] }]) || fitsWorld(again, [{ ring: 1, glyphs: [1, 2, 3] }])) f.push('journey: a tablet must fit the world that was raised');
  const kv = memoryKV(), shelf = makeShelf(kv);
  if (shelf.write(snap, true) !== 'ok' || !shelf.has('lion.eagle.bull')) f.push('journey: the first keep should land on the shelf');
  if (shelf.write(snap, true) !== 'taken') f.push('journey: the same three sigils must be refused');
  if (shelf.write({ ...snap, player: { ...snap.player, score: 5000 } }) !== 'ok' || shelf.read('lion.eagle.bull').player.score !== 5000) f.push('journey: a bound slot writes again');
  if (unpack(kv.get(bakOf('lion.eagle.bull'))).player.score !== 1234) f.push('journey: the previous good file should stay as .bak');
  kv.set(keyOf('lion.eagle.bull'), text.slice(0, 40));
  const rescued = shelf.read('lion.eagle.bull');
  if (!rescued || rescued.player.score !== 1234) f.push('journey: a broken file should open its .bak');
  for (const s of [['eagle', 'eagle', 'eagle'], ['bull', 'bull', 'bull']]) shelf.write({ ...snap, sigil: s }, true);
  if (shelf.write({ ...snap, sigil: ['boar', 'boar', 'boar'] }, true) !== 'full' || shelf.list().length !== MAX_JOURNEYS || shelf.rows().length !== 3) f.push('journey: the shelf holds three');
  if (!shelf.erase('eagle.eagle.eagle') || shelf.read('eagle.eagle.eagle') || shelf.rows().length !== 2 || shelf.list()[2] !== null) f.push('journey: a broken tablet leaves a blank');
  const row = shelf.rows()[0];
  if (!row || row.locks.length !== 2 || !row.locks[0] || row.visited.length !== 2 || row.won) f.push('journey: the shelf row should carry what the tablet draws');
  return f;
}
