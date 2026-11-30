"""One-off (sitting 5): the realms' creatures, people, allies, pickups and placement (live/src/world.js)."""
import os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
p = os.path.join(ROOT, "live", "src", "world.js")
s = open(p, encoding="utf-8").read()
rep = [
 ("""  B('snake', 'gobekli', 14, 3.6, 5, 10, 1.0, { cry: 'cry_snake' }), B('aurochs', 'gobekli', 330, 1.6, 20, 40, 1.7, { boss: true, cry: 'cry_bull_akk' }),
];""",
  """  B('snake', 'gobekli', 14, 3.6, 5, 10, 1.0, { cry: 'cry_snake' }), B('aurochs', 'gobekli', 330, 1.6, 20, 40, 1.7, { boss: true, cry: 'cry_bull_akk' }),
  // v0.95 THE REALMS (docs/INSPIRATIONS.md: each is an arcade role re-told by an ancient source)
  // Hades: the shades gibber like bats (Odyssey 24.5-9) and strike once and are gone; Thanatos takes life and no weapon
  // harms him (only the Gorgon's head, or Heracles' arms, as in Euripides' Alcestis); Tuchulcha of the Tomb of Orcus
  B('shade', 'hades', 12, 3.4, 9, 0, 0.9, { cry: 'cry_shade', kamikaze: true }), B('tuchulcha', 'hades', 60, 2.6, 12, 20, 1.2, { cry: 'cry_snake', art: 'hades_tuchulcha' }),
  B('thanatos', 'hades', 999, 2.2, 0, 99, 1.0, { immune: true, drain: true, special: true, cry: 'cry_thanatos', art: 'hades_thanatos' }),
  B('cerberus', 'hades', 520, 1.6, 20, 40, 2.0, { boss: true, cry: 'cry_dog_grc', art: 'cerveteri_cerberus' }),
  // the march: the Great King's archers, Kardouchian slingers who lob from the heights, scythed chariots (Cunaxa)
  B('persian_archer', 'anabasis', 30, 2.6, 7, 10, 8, { ranged: true, human: true, cry: 'opr_halt', art: 'persepolis_immortal' }),
  B('kardouchian', 'anabasis', 26, 3.0, 6, 5, 7, { ranged: true, human: true, lob: true, cry: 'opr_halt', art: 'numantia_celtiberian' }),
  B('scythed_chariot', 'anabasis', 80, 6.0, 25, 30, 1.4, { charge: true, cry: 'cry_horse', art: 'anabasis_scythed_chariot' }),
  B('great_king', 'anabasis', 480, 4.5, 30, 40, 1.8, { boss: true, charge: true, cry: 'opr_halt', art: 'anabasis_scythed_chariot' }),
  // Olympus: harpies snatch (Argonautica 2: Phineus' food), satyrs pilfer, the Cyclops lobs boulders (Odyssey 9),
  // Circe turns men to swine (Odyssey 10), the Chimera breathes fire, Medusa's gaze turns to stone (Perseus' mirror)
  B('harpy', 'olympus', 20, 4.6, 6, 0, 1.0, { cry: 'cry_eagle', thief: true, art: 'olympus_harpy' }), B('satyr', 'olympus', 24, 4.4, 2, 0, 0.9, { cry: 'cry_satyr', thief: true, art: 'olympus_satyr' }),
  B('cyclops', 'olympus', 140, 1.4, 18, 25, 9, { ranged: true, lob: true, cry: 'grc_giant_roar', art: 'olympus_cyclops' }),
  B('circe', 'olympus', 60, 2.0, 0, 10, 8, { ranged: true, human: true, curse: 'pig', teleport: true, cry: 'cry_circe', art: 'olympus_circe' }),
  B('chimera', 'olympus', 600, 2.0, 22, 40, 2.0, { boss: true, fire: true, cry: 'cry_lion', art: 'olympus_chimera' }),
  B('medusa', 'olympus', 500, 1.2, 15, 40, 12, { boss: true, gaze: true, special: true, cry: 'cry_snake', art: 'olympus_medusa' }),
];"""),
 ("""  P('townsman', 'jericho', null), P('hunter', 'gobekli', null), P('hunter_child', 'gobekli', null),
];""",
  """  P('townsman', 'jericho', null), P('hunter', 'gobekli', null), P('hunter_child', 'gobekli', null),
  // the realms' friends: Charon keeps the Styx crossing and takes fares (the Frogs: two obols), Xenophon leads the march,
  // Hermes guards the climb to Olympus and hands out moly (Odyssey 10.302-306)
  P('charon', 'hades', 'grc', 'hades_charon'), P('xenophon', 'anabasis', 'grc', 'anabasis_xenophon'), P('hermes', 'olympus', 'grc', 'olympus_hermes'),
];
// comrades freed from captivity fight beside you (Time Soldiers' rescued soldiers; Kid Icarus' centurions at the end):
// hoplites of the Ten Thousand, and Theseus, whom Heracles freed from the chair in Hades (Apollodorus 2.5.12)
export const ALLIES = {
  comrade: { id: 'comrade', work: 'anabasis', hp: 140, speed: 3.4, bite: 9, armor: 30, reach: 1.3, friendly: true, ally: true, human: true, art: 'anabasis_hoplite', cry: 'cry_hoplite' },
  theseus: { id: 'theseus', work: 'hades', hp: 220, speed: 3.6, bite: 14, armor: 35, reach: 1.3, friendly: true, ally: true, human: true, art: 'hades_theseus', cry: 'cry_hoplite' },
};"""),
 ("""  gastraphetes: { weapon: 2 }, thunderbolt: { weapon: 3 },
};""",
  """  gastraphetes: { weapon: 2 }, thunderbolt: { weapon: 3 },
  // v0.95 the arcade layer: food (health drains as you go, so you eat), the Gorgon's head (clears what you can see),
  // four amulets, fire-pots and pitch, the Delium fire-tube, bronze keys for strongboxes, Daedalus' wings, moly
  maza: { heal: 20, food: 1 }, figs: { heal: 12, food: 1 }, cheese: { heal: 15, food: 1 }, sour_wine: { heal: -10, food: 1, spoiled: 1 },
  gorgoneion: { magic: 1 }, gyges_ring: { amulet: 'gyges' }, lion_skin: { amulet: 'lion' }, mirror_shield: { amulet: 'mirror' }, aegis: { amulet: 'aegis' },
  fire_pots: { pots: 3 }, pitch: { ammo: 'pitch', n: 40 }, delium_tube: { weapon: 4 }, bronze_key: { bkey: 1 }, wings: { wings: 1 }, moly: { moly: 1 },
};
PICKUPS.owl_coin.coin = 1; PICKUPS.wreath.coin = 2; PICKUPS.tripod.coin = 3;"""),
 ("""for (const r of BESTIARY) if (!validRow(r)) throw new Error""", """for (const r of BESTIARY) if (!validRow(r)) throw new Error"""),
]
for a, b in rep:
    assert s.count(a) == 1, a[:60]
    s = s.replace(a, b)

# populate: realm spots, boss/npc at spots, the arcade entities in every work
a = """    const pool = BESTIARY.filter((b) => b.work === w.id && !b.boss), boss = BESTIARY.find((b) => b.work === w.id && b.boss);
    const nFoes = w.id === 'olympia' ? 18 : 13;"""
b = """    const pool = BESTIARY.filter((b) => b.work === w.id && !b.boss && !b.special), boss = BESTIARY.find((b) => b.work === w.id && b.boss && !b.special);
    const nFoes = w.id === 'olympia' ? 18 : w.ring >= 6 ? 28 : 13;
    const at_ = (what) => rs.find((q) => q.what === what && q.wi === wi && !q.used);
    const use = (q) => { q.used = true; return [q.x, q.y]; };"""
assert s.count(a) == 1; s = s.replace(a, b)
a = """    if (boss) { const p = freeIn(wi); if (p) ents.push({ type: 'foe', id: boss.id, work: w.id, x: p[0], y: p[1], a: 0 }); }
    for (const pp of PEOPLE.filter((q) => q.work === w.id)) { const p = freeIn(wi); if (p) ents.push({ type: 'npc', id: pp.id, work: w.id, x: p[0], y: p[1], a: 0 }); }"""
b = """    if (boss) { const sp = at_('boss'), p = sp ? use(sp) : freeIn(wi); if (p) ents.push({ type: 'foe', id: boss.id, work: w.id, x: p[0], y: p[1], a: 0 }); }
    for (const pp of PEOPLE.filter((q) => q.work === w.id)) { const sp = at_('npc_' + pp.id), p = sp ? use(sp) : freeIn(wi); if (p) ents.push({ type: 'npc', id: pp.id, work: w.id, x: p[0], y: p[1], a: 0 }); }
    // ── the arcade layer in every work (docs/INSPIRATIONS.md) ──
    const add = (type, id, n, extra = {}) => { for (let i = 0; i < n; i++) { const p = freeIn(wi); if (p) ents.push({ type, id, work: w.id, x: p[0], y: p[1], a: 0, ...extra }); } };
    if (w.ring <= 5) {
      add('lair', 'lair', 1);                                                       // a field of sown dragon's teeth
      add('item', 'maza', 1); add('item', 'figs', 1); add('item', 'cheese', 1); add('item', 'sour_wine', 1);
      if (wi % 2 === 0) add('item', 'gorgoneion', 1);
      if (w.ring >= 1 && w.ring <= 3) { add('item', 'fire_pots', 1); add('foe', rng.float() < 0.5 ? 'satyr' : 'harpy', 1, { work: 'olympus' }); }
      const amulet = { parthenon: 'aegis', olympia: 'lion_skin', mausoleum: 'gyges_ring' }[w.id]; if (amulet) add('item', amulet, 1);
      if (w.id === 'knossos') { add('item', 'wings', 1); add('item', 'moly', 1); }      // Daedalus built his wings in Crete
      if (w.id === 'cerveteri') add('foe', 'circe', 1, { work: 'olympus' });         // Circe's cape, Monte Circeo, is in Italy
      if (['olympia', 'persepolis', 'ur'].includes(w.id)) { add('chariot', 'chariot', 1); add('trough', 'trough', 1); }
      if (w.id === 'olympia') add('stall', 'stall', 4);                              // the agora at the games
      if (['bassae', 'babylon', 'numantia', 'chysauster', 'jericho', 'cerveteri'].includes(w.id)) add('strongbox', 'strongbox', 1, { piece: 0 });
    } else {
      add('item', 'maza', 2); add('item', 'figs', 2); add('item', 'cheese', 1);
      if (w.id === 'hades') add('item', 'gorgoneion', 3);
      if (w.id === 'anabasis') { add('item', 'fire_pots', 3); add('item', 'pitch', 2); }
      if (w.id === 'olympus') { add('item', 'moly', 2); add('foe', 'circe', 1); }
    }
    for (const q of rs.filter((q) => q.wi === wi && !q.used)) {
      const [x, y] = use(q);
      const what = q.what;
      if (what === 'stall' || what === 'chariot' || what === 'trough' || what === 'lair' || what === 'herm' || what === 'cairn') ents.push({ type: what, id: what, work: w.id, x, y, a: 0 });
      else if (what === 'captive' || what === 'captive_theseus') ents.push({ type: 'captive', id: what === 'captive' ? 'comrade' : 'theseus', work: w.id, x, y, a: 0 });
      else if (what === 'strongbox_piece') ents.push({ type: 'strongbox', id: 'strongbox', work: w.id, x, y, a: 0, piece: ++pieces });
      else if (what === 'thanatos') ents.push({ type: 'foe', id: 'thanatos', work: w.id, x, y, a: 0 });
      else if (what === 'boss_medusa') ents.push({ type: 'foe', id: 'medusa', work: w.id, x, y, a: 0 });
      else if (PICKUPS[what]) ents.push({ type: 'item', id: what, x, y });
    }"""
assert s.count(a) == 1; s = s.replace(a, b)
a = """  const startX = C + 0.5, startY = C - RINGS[5].d1 + 1.5;"""
b = """  const startX = C + 0.5, startY = C - RINGS[5].d1 + 1.5;
  // the realms' spots, snapped to reachable floor like the works' own; the six thunderbolt pieces are numbered in order
  const rs = (s.realmSpots || []).map((q) => { const p = snap(q.x, q.y); return p ? { ...q, x: p[0], y: p[1] } : null; }).filter(Boolean);
  let pieces = 0;"""
assert s.count(a) == 1; s = s.replace(a, b)
open(p, "w", encoding="utf-8").write(s)

# the register's rule now admits the realms (ring 0..8): JS twin and C# together
t = os.path.join(ROOT, "live", "src", "twins.js"); ts = open(t, encoding="utf-8").read()
a = "  return !!(r && r.id && r.ring >= 0 && r.ring <= 5 && r.hp > 0 && r.speed > 0 && r.bite >= 0 && r.armor >= 0 && r.armor < 100);"
b = "  return !!(r && r.id && r.ring >= 0 && r.ring <= 8 && r.hp > 0 && r.speed > 0 && r.bite >= 0 && r.armor >= 0 && r.armor < 100);   // v0.95: rings 6-8 are the realms"
assert ts.count(a) == 1; open(t, "w", encoding="utf-8").write(ts.replace(a, b))
c = os.path.join(ROOT, "csharp", "Bestiary.cs"); cs = open(c, encoding="utf-8").read()
a = "        ring is >= 0 and <= 5 && hp > 0 && speed > 0 && bite >= 0 && armor is >= 0 and < 100;"
b = "        ring is >= 0 and <= 8 && hp > 0 && speed > 0 && bite >= 0 && armor is >= 0 and < 100;   // v0.95: rings 6-8 are the realms"
assert cs.count(a) == 1; open(c, "w", encoding="utf-8").write(cs.replace(a, b))
print("cast written")
