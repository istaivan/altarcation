"""One-off (sitting 5): wire live/src/arcade.js into live/src/game.js. Each hook is one small, named insertion."""
import os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
p = os.path.join(ROOT, "live", "src", "game.js")
s = open(p, encoding="utf-8").read()
rep = [
 # imports and weapons
 ("import { planFor, step as rigStep, buildRig, applyPose } from './rig.js';",
  "import { planFor, step as rigStep, buildRig, applyPose } from './rig.js';\nimport { makeArcade } from './arcade.js';"),
 ("""  { id: 'keraunos', dmg: 46, rate: 0.85, range: 36, ammo: 'bolt', chain: 2, sfx: 'thunder' },
];""",
  """  { id: 'keraunos', dmg: 46, rate: 0.85, range: 36, ammo: 'bolt', chain: 2, sfx: 'thunder' },
  // v0.95 (arcade.js): the Delium fire-tube (Thucydides 4.100) and the Cyclopes' thunderbolt, whole for a while
  { id: 'delium', dmg: 7, rate: 0.09, range: 5, ammo: 'pitch', sfx: 'fire_whoosh' },
  { id: 'cyclopes', dmg: 40, rate: 0.16, range: 40, ammo: null, chain: 3, sfx: 'thunder' },
];"""),
 ("owned: [true, true, false, false], ammo: { sling: 24, bow: 0, bolt: 0 },",
  "owned: [true, true, false, false, false, false], ammo: { sling: 24, bow: 0, bolt: 0, pitch: 0 },"),
 # entities the arcade owns wait until it exists
 ("""    else if (e.type === 'throne') G.throne = makeThrone(e);
  }""",
  """    else if (e.type === 'throne') G.throne = makeThrone(e);
    else pending.push(e);
  }"""),
 ("""  for (const e of world.entities) {
    if (e.type === 'foe' || e.type === 'npc') {""",
  """  const pending = [];
  let A = null;   // arcade.js (made below, once every helper exists)
  for (const e of world.entities) {
    if (e.type === 'foe' || e.type === 'npc') {"""),
 # damage, sight
 ("""  function hurtPlayer(n, from) {
    if (G.over || P.hp <= 0) return;""",
  """  function hurtPlayer(n, from) {
    if (G.over || P.hp <= 0) return;
    if (A) { n = A.hurtFilter(n, from); if (n <= 0) return; }"""),
 ("""    const d = dist(a, P); if (d > 16) return false;""",
  """    const d = dist(a, P); if (d > 16) return false;
    if (A && A.hidden(a)) return false;"""),
 ("""    if (a.friendly) { voice.event('friendly_fire', 2); return; }""",
  """    if (a.friendly) { if (!a.ally || kindId !== 9) voice.event('friendly_fire', 2); return; }
    if (A && !A.allowHit(a, dmg, kindId)) return;"""),
 ("""      if (a.def.boss) voice.event('boss_down', 3);""",
  """      if (a.def.boss) voice.event('boss_down', 3);
      if (A) A.onKill(a);"""),
 # firing
 ("""    if (P.cool > 0 || P.hp <= 0 || G.over) return;
    const w = WEAPONS[P.weapon];""",
  """    if (P.cool > 0 || P.hp <= 0 || G.over) return;
    if (A && P.pig > G.t) { if (Math.random() < 0.2) sfx.play('oink'); return; }   // Circe's swine have no hands
    const w = WEAPONS[P.weapon];"""),
 ("""    P.cool = w.rate; P.flashT = 0.12;
    sfx.play(w.sfx);
    if (w.melee) {
      for (const a of G.actors) if (!a.dead && dist(a, P) < w.range && Math.abs(angleDiff(Math.atan2(a.y - P.y, a.x - P.x), P.a)) < 0.6) { hitActor(a, w.dmg, 1); break; }
      return;
    }""",
  """    P.cool = w.rate / (A ? A.shotMult() : 1); P.flashT = 0.12;
    if (w.id !== 'delium' || (G.fireSfxT || 0) < G.t) { sfx.play(w.sfx); G.fireSfxT = G.t + 0.3; }
    if (w.melee) {
      for (const a of G.actors) if (!a.dead && dist(a, P) < w.range && Math.abs(angleDiff(Math.atan2(a.y - P.y, a.x - P.x), P.a)) < 0.6) { hitActor(a, w.dmg * (A ? A.meleeMult() : 1), 1); return; }
      if (A) A.rayHitsLair(P.x, P.y, P.a, w.range, null, w.dmg);
      return;
    }
    if (A && A.fireSpecial(w)) return;"""),
 ("""    // shooting a trap: a capital's rope, or an oil amphora""",
  """    if (A) A.rayHitsLair(P.x, P.y, P.a, r.wallD, r.hits[0] ? dist(r.hits[0], P) : null, w.dmg);
    // shooting a trap: a capital's rope, or an oil amphora"""),
 # use
 ("""  G.use = function () {
    if (P.hp <= 0) return;""",
  """  G.use = function () {
    if (P.hp <= 0) return;
    if (A && A.use()) return;"""),
 # build the arcade once every helper exists
 ("""  // ── per-frame ──
  G.update = function (dt, input) {""",
  """  // ── the arcade layer (arcade.js): its helpers, then the entities it owns ──
  const losTo = (a) => { const d = dist(a, P); return d < 0.01 || kernel.ray(P.x, P.y, (a.x - P.x) / d, (a.y - P.y) / d, d) >= d - 0.05; };
  function spawnActor(def, x, y, extra = {}) {
    const a = { def, x, y, a: 0, hp: def.hp, st: def.friendly ? ST.HUNTING : ST.WAKING, fold: def.friendly ? 63 : 0, cool: 0, painT: 0, dead: false, deadT: 0,
      friendly: !!def.friendly, body: makeBody(def, WORK_INDEX[def.work] ?? 0), seen: false, slip: 0, said: 0, ...extra };
    G.actors.push(a); return a;
  }
  A = makeArcade(G, { P, kernel, sfx, voice, scene, hAt, dist, rng, world, chips, hitActor, hurtPlayer, die, makeItem, spawnActor, losTo });
  for (const e of pending) A.onEntity(e);
  A.pairHerms(); A.restyle();
  G.arcade = A;
  G.key = (code) => A.key(code);

  // ── per-frame ──
  G.update = function (dt, input) {"""),
 ("""    if (G.omen && G.t > G.omen.until) G.omen = null;""",
  """    if (G.omen && G.t > G.omen.until) G.omen = null;
    A.update(dt, input);"""),
 # movement: the chariot and the wings replace walking; heroes walk at their own pace
 ("""      const sp = (input.run ? 5.2 : 3.6) * dt;
      let mx = (Math.cos(P.a) * input.fwd - Math.sin(P.a) * input.strafe) * sp, my = (Math.sin(P.a) * input.fwd + Math.cos(P.a) * input.strafe) * sp;
      const onOil = G.slicks.some((s) => G.t < s.until && Math.hypot(s.x - P.x, s.y - P.y) < s.r);
      if (onOil) { P.vx = P.vx * 0.97 + mx * 0.06; P.vy = P.vy * 0.97 + my * 0.06; mx = P.vx; my = P.vy; } else { P.vx = mx; P.vy = my; }
      const [nx, ny] = kernel.move(P.x, P.y, mx, my, 0.3);
      P.bob += Math.hypot(nx - P.x, ny - P.y) * 4; P.x = nx; P.y = ny;
      if (!G.traps.some((t) => t.id === 'pit' && t.open && Math.floor(P.x) === t.cx && Math.floor(P.y) === t.cy)) P.safe = [P.x, P.y];""",
  """      if (!A.move(dt, input)) {
      const wade = world.water && world.water[Math.floor(P.y) * N + Math.floor(P.x)] === 2 ? 0.5 : 1;   // a river drags
      const sp = (input.run ? 5.2 : 3.6) * dt * A.speedMult() * wade;
      let mx = (Math.cos(P.a) * input.fwd - Math.sin(P.a) * input.strafe) * sp, my = (Math.sin(P.a) * input.fwd + Math.cos(P.a) * input.strafe) * sp;
      const onOil = G.slicks.some((s) => G.t < s.until && Math.hypot(s.x - P.x, s.y - P.y) < s.r);
      if (onOil) { P.vx = P.vx * 0.97 + mx * 0.06; P.vy = P.vy * 0.97 + my * 0.06; mx = P.vx; my = P.vy; } else { P.vx = mx; P.vy = my; }
      const [nx, ny] = kernel.move(P.x, P.y, mx, my, 0.3);
      P.bob += Math.hypot(nx - P.x, ny - P.y) * 4; P.x = nx; P.y = ny;
      if (!G.traps.some((t) => t.id === 'pit' && t.open && Math.floor(P.x) === t.cx && Math.floor(P.y) === t.cy)) P.safe = [P.x, P.y];
      }"""),
 ("""        if (it.taken || dist(it, P) > 0.7) continue;
        const p = it.P;""",
  """        if (it.taken || dist(it, P) > 0.7 || A.flyingAbove()) continue;
        if (A.onPickup(it)) continue;
        const p = it.P;"""),
 # the creatures' new ways
 ("""      if (a.fearT > 0 && !a.friendly) { const ang""",
  """      if (A.think(a, dt)) { /* arcade.js moved it (an ally, Thanatos, a shade, a thief, a chariot) */ }
      else if (a.fearT > 0 && !a.friendly) { const ang"""),
 ("""          G.shots.push({ x0: a.x, y0: a.y, x1: P.x, y1: P.y, t: 0.12 });
          if (rng.float() < 0.55) hurtPlayer(a.def.bite);""",
  """          G.shots.push({ x0: a.x, y0: a.y, x1: P.x, y1: P.y, t: 0.12 });
          if (!A.ranged(a) && rng.float() < 0.55) hurtPlayer(a.def.bite);"""),
 ("""          a.cool = 0.9; a.atkT = 0; sfx.play('bite'); hurtPlayer(a.def.bite);""",
  """          a.cool = 0.9; a.atkT = 0; if (!A.flyingAbove()) { sfx.play('bite'); hurtPlayer(a.def.bite); }"""),
 # a creature that walks off an Olympus island falls
 ("""    b.grp.position.set(a.x * CELL, hAt(a.x, a.y), a.y * CELL);""",
  """    if (!a.dead && world.water && world.water[Math.floor(a.y) * N + Math.floor(a.x)] === 4 && hAt(a.x, a.y) < -30) { a.dead = true; a.deadT = 0; a.hp = 0; }
    b.grp.position.set(a.x * CELL, hAt(a.x, a.y), a.y * CELL);"""),
 # camera
 ("""    const h = hAt(P.x, P.y) + 1.65 + Math.sin(P.bob) * 0.05 + (P.hp <= 0 ? -1.2 : 0);""",
  """    const h = A.camHeight(hAt(P.x, P.y) + 1.65 + Math.sin(P.bob) * 0.05 + (P.hp <= 0 ? -1.2 : 0));"""),
]
for a, b in rep:
    assert s.count(a) == 1, "MISSING: " + a[:80]
    s = s.replace(a, b)
open(p, "w", encoding="utf-8").write(s)
print("game.js wired")
