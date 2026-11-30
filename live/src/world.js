// world.js (v0.80): eighteen great works as one Wolfenstein-genre grid. The premise is unchanged: concentric
// rings with the Temple of Zeus at Olympia at the centre, 404 BCE (the 94th Olympiad) as "now". The rings are
// STRATA: each ring outward lies farther in time from 404 BCE, so the journey runs from Göbekli Tepe (c. 9500
// BCE) inward to Olympia. Each work stamps its measured architectural plan onto one side of its ring; a ring
// road joins the sides; a rebus-and-key lock leads to the next ring in. Deterministic from a seed.
import { makeRng, validRow, DORIC } from './twins.js';
import { REALM as GOTHIC_REALM, MARKS as GOTHIC_MARKS, COURT as GOTHIC_COURT } from './gothic.js';
globalThis.akMark && globalThis.akMark('world.js');   // globalThis: node (tools/gen_cad.py) imports this file too

// v0.95: the grid grew from 180 to 256 cells and the three REALMS filled the new ground east and south.
// v1.50 THE OIKOUMENE (Douglas, 2026-11-05: "we still want that grander vision for the total layout of the entire 3D
// space"): 352 cells, the rings of time at the CENTRE of the world (C = 176), and the realms in the Greek cosmos's own
// quarters: Olympus NORTH and rising into the sky, Hades WEST and sinking under the earth, the March EAST toward Persia,
// the games ground SOUTH (Olympia's own stadium, hippodrome and palaestra); the river Okeanos rings the whole world.
export const N = 352, C = 176, CELL = 2.5, WALL_H = 3.6;
export const K = { FLOOR: 0, WALL: 1, DOOR: 2, PUSH: 3, COLUMN: 4, LOCK: 5, VOID: 6 };
export const RINGS = [{ d0: 0, d1: 22 }, { d0: 23, d1: 36 }, { d0: 37, d1: 50 }, { d0: 51, d1: 64 }, { d0: 65, d1: 76 }, { d0: 77, d1: 88 }];
export const ringOf = (x, y) => { const d = Math.max(Math.abs(x - C), Math.abs(y - C)); for (let r = 0; r < RINGS.length; r++) if (d <= RINGS[r].d1) return r; return 5; };
export const TEMPLE = { length: 64.12, width: 27.68, cols: [6, 13], spacing: 5.22, colH: DORIC.height, steps: 3, stepH: 0.5 };

// The eighteen works. side: 0 N, 1 E, 2 S, 3 W (ring 0 is the whole core). sigil = the people's picture.
export const WORKS = [
  { id: 'olympia', ring: 0, side: -1, date: '470-456 BCE', people: 'Elean & Attic Greeks', sigil: 'eagle', voice: 'grc' },
  { id: 'bassae', ring: 1, side: 1, date: 'c. 420 BCE', people: 'Arcadians', sigil: 'centaur', voice: 'grc' },
  { id: 'parthenon', ring: 1, side: 0, date: '447-432 BCE', people: 'Athenians', sigil: 'owl', voice: 'grc' },
  { id: 'mausoleum', ring: 1, side: 3, date: 'c. 350 BCE', people: 'Carians', sigil: 'amazon', voice: 'grc' },
  { id: 'persepolis', ring: 2, side: 3, date: 'c. 515 BCE', people: 'Persians & Elamites', sigil: 'lionbull', voice: 'elx' },
  { id: 'cerveteri', ring: 2, side: 2, date: '7th-3rd c. BCE', people: 'Etruscans', sigil: 'spouses', voice: 'ett' },
  { id: 'babylon', ring: 2, side: 0, date: '575 BCE', people: 'Babylonians', sigil: 'sirrush', voice: 'akk' },
  { id: 'pergamon', ring: 3, side: 1, date: 'c. 180-160 BCE', people: 'Pergamenes', sigil: 'snake', voice: 'grc' },
  { id: 'nineveh', ring: 3, side: 3, date: 'c. 645 BCE', people: 'Assyrians', sigil: 'lion', voice: 'akk' },
  { id: 'numantia', ring: 3, side: 0, date: '2nd c. BCE', people: 'Celtiberians, Iberians, Vascons', sigil: 'horseman', voice: 'xce' },
  { id: 'khorsabad', ring: 3, side: 2, date: 'c. 710 BCE', people: 'Assyrians of Sargon', sigil: 'lamassu', voice: 'akk' },
  { id: 'chysauster', ring: 4, side: 1, date: 'c. 100 BCE-300 CE', people: 'Cornish (Dumnonii)', sigil: 'cup', voice: 'kw' },
  { id: 'kizil', ring: 4, side: 2, date: 'c. 500-700 CE', people: 'Tocharians', sigil: 'knight', voice: 'txb' },
  { id: 'knossos', ring: 4, side: 0, date: 'c. 1700-1400 BCE', people: 'Minoans', sigil: 'bull_leap', voice: 'omn' },
  { id: 'ur', ring: 5, side: 3, date: 'c. 2600-2100 BCE', people: 'Sumerians', sigil: 'lyre', voice: 'sux' },
  { id: 'cashtal', ring: 5, side: 2, date: 'c. 3000 BCE', people: 'Manx islanders', sigil: 'cairn', voice: 'gv' },
  { id: 'jericho', ring: 5, side: 1, date: 'c. 8000 BCE', people: 'the first townsfolk (no language survives)', sigil: 'tower', voice: null },
  { id: 'gobekli', ring: 5, side: 0, date: 'c. 9500 BCE', people: 'the hunters of the hills (no language survives)', sigil: 'fox', voice: null },
  // v0.95 THE REALMS (ring 6 Hades, 7 the march, 8 Olympus): behind time gates in the outer ring's wall. Their walls are
  // great works of their own subject: the Munich Underworld krater and the Tomb of Orcus; the Nereid Monument's battle
  // friezes (Xanthos, c. 390 BCE: Greek hoplites in Persian lands, a decade after the march); the Siphnian Treasury's gods.
  { id: 'hades', ring: 6, side: -1, date: 'myth (Underworld krater c. 330 BCE; Tomb of Orcus, 4th c. BCE)', people: 'the shades', sigil: 'cerberus', voice: 'grc' },
  { id: 'anabasis', ring: 7, side: -1, date: '401-399 BCE (Nereid Monument c. 390 BCE)', people: 'the Ten Thousand', sigil: 'hoplite', voice: 'grc' },
  { id: 'olympus', ring: 8, side: -1, date: 'myth (Siphnian Treasury c. 525 BCE; Corfu Gorgon c. 580 BCE)', people: 'the gods', sigil: 'pegasus', voice: 'grc' },
  // v1.50 the fourth quarter: the games ground of Olympia, outside the Altis (Curtius & Adler, Olympia II: the stadium,
  // the palaestra; Pausanias 6.20.10-19 for the lost hippodrome, its starting gate and its horse-frightener)
  { id: 'agon', ring: 9, side: -1, date: '5th-3rd c. BCE (the stadium of c. 350 BCE; Pausanias for the hippodrome)', people: 'the athletes and their herald', sigil: 'kotinos', voice: 'grc' },
  // the Gutthiuda: a later people, through a storm. Northwest, the same rank as the other quarters.
  { id: 'gutthiuda', ring: 10, side: -1, date: '4th c. CE, entered by a gate (Wulfila; the Heruli 267, Alaric 395-397)', people: 'the Goths', sigil: 'gutans', voice: 'got' },
];
// v1.50 the quarters. Every rectangle is the realm's own ground; its gate is a door in the outer ring's wall facing it.
export const REALMS = {
  hades: { x0: 8, y0: 70, x1: C - 94, y1: 282 },                  // WEST, under the earth: 8..82
  anabasis: { x0: C + 94, y0: C - 75, x1: C + 162, y1: C + 75 },  // EAST, toward Persia: 270..338 x 101..251
  olympus: { x0: C - 86, y0: 8, x1: C + 86, y1: C - 94 },          // NORTH, into the sky: 90..262 x 8..82
  agon: { x0: C - 86, y0: C + 94, x1: C + 86, y1: C + 164 },       // SOUTH, the games ground: 90..262 x 270..340
  gutthiuda: GOTHIC_REALM,                                         // NORTHWEST, outside the rings
};
export const STYX_H = -1.2, CHASM_H = -40, SEA_H = -2.5;
// how deep Hades goes, and how high Olympus climbs (metres); the river Okeanos is the world's edge (water 5)
export const HADES_FLOORS = { cave: 0, shore: -8, meadow: -10, house: -16, deep: -24 }, SUMMIT_H = 64, OKEANOS_W = 6;
export const WORK_INDEX = Object.fromEntries(WORKS.map((w, i) => [w.id, i]));
// the lock out of each ring (inward), on this side; the start is ring 5, north (Göbekli Tepe)
export const LOCK_SIDE = { 5: 3, 4: 2, 3: 1, 2: 2, 1: 1 };
export const RING_KEYS = { 5: 'tower', 4: 'bull_leap', 3: 'horseman', 2: 'lionbull', 1: 'owl' };

// BESTIARY: every creature is cut from (or collaged out of) its own work. art = '<work>_<name>'.
const B = (id, work, hp, speed, bite, armor, reach, extra = {}) => ({ id, work, ring: WORKS[WORK_INDEX[work]].ring, hp, speed, bite, armor, reach, art: work + '_' + id, cry: extra.cry || 'cry_' + id, ...extra });
export const BESTIARY = [
  // ring 0 Olympia: the metopes and the west pediment
  B('centaur', 'olympia', 48, 3.2, 10, 15, 1.2, { cry: 'cry_horse', art: 'oly_centaur' }), B('cretan_bull', 'olympia', 70, 2.9, 13, 20, 1.3, { cry: 'cry_bull_grc', art: 'oly_bull' }),
  B('stymphalian', 'olympia', 14, 4.6, 4, 30, 1.0, { cry: 'cry_birds', art: 'oly_bird' }), B('boar', 'olympia', 44, 3.1, 9, 10, 1.0, { cry: 'cry_pig', art: 'oly_boar' }),
  B('hind', 'olympia', 20, 4.4, 4, 0, 1.0, { cry: 'cry_dog_grc', art: 'oly_hind' }), B('mare', 'olympia', 38, 3.6, 9, 5, 1.1, { cry: 'cry_horse', art: 'oly_mare' }),
  B('geryon', 'olympia', 420, 1.2, 22, 40, 2.0, { boss: true, cry: 'grc_giant_roar', art: 'oly_geryon' }),
  // ring 1
  B('amazon', 'bassae', 30, 2.6, 7, 10, 7, { ranged: true, human: true, cry: 'cry_amazon' }), B('centaur', 'bassae', 46, 3.2, 10, 15, 1.2, { cry: 'cry_horse' }),
  B('lapith_horse', 'bassae', 30, 3.6, 7, 5, 1.1, { cry: 'cry_horse', boss: false }), B('apollo_wolf', 'bassae', 300, 1.6, 18, 35, 1.6, { boss: true, cry: 'cry_dog_grc' }),
  B('centaur', 'parthenon', 50, 3.2, 10, 15, 1.2, { cry: 'cry_horse' }), B('frieze_horse', 'parthenon', 32, 3.8, 7, 5, 1.1, { cry: 'cry_horse' }),
  B('owl', 'parthenon', 12, 4.8, 3, 0, 1.0, { cry: 'cry_birds' }), B('giant', 'parthenon', 320, 1.5, 19, 40, 1.7, { boss: true, cry: 'grc_giant_roar' }),
  B('amazon', 'mausoleum', 30, 2.6, 7, 10, 7, { ranged: true, human: true, cry: 'cry_amazon' }), B('lion', 'mausoleum', 42, 2.7, 9, 30, 1.1, { cry: 'cry_lion' }),
  B('quadriga_horse', 'mausoleum', 34, 3.8, 8, 10, 1.1, { cry: 'cry_horse' }), B('marble_lion', 'mausoleum', 330, 1.4, 20, 55, 1.6, { boss: true, cry: 'cry_lion' }),
  // ring 2
  B('lion', 'persepolis', 42, 2.8, 9, 20, 1.1, { cry: 'cry_lion' }), B('bull', 'persepolis', 60, 2.6, 11, 20, 1.2, { cry: 'cry_bull_akk' }),
  B('immortal', 'persepolis', 26, 1.9, 6, 20, 9, { ranged: true, human: true, cry: 'opr_halt' }), B('homa_griffin', 'persepolis', 340, 1.5, 20, 45, 1.7, { boss: true, cry: 'cry_eagle' }),
  B('cerberus', 'cerveteri', 50, 3.2, 11, 20, 1.2, { cry: 'cry_dog_grc' }), B('panther', 'cerveteri', 36, 3.9, 8, 5, 1.1, { cry: 'cry_lion' }),
  B('sea_horse', 'cerveteri', 28, 3.0, 6, 10, 1.0, { cry: 'cry_horse' }), B('charun', 'cerveteri', 320, 1.4, 21, 40, 1.6, { boss: true, human: true, cry: 'ett_charun' }),
  B('lion', 'babylon', 44, 2.8, 9, 25, 1.1, { cry: 'cry_lion' }), B('aurochs', 'babylon', 64, 2.6, 12, 25, 1.2, { cry: 'cry_bull_akk' }),
  B('sirrush', 'babylon', 380, 1.6, 22, 45, 1.7, { boss: true, cry: 'cry_snake' }),
  // ring 3
  B('giant', 'pergamon', 60, 2.0, 11, 25, 1.3, { cry: 'cry_snake', art: 'per_giant' }), B('griffin', 'pergamon', 36, 3.4, 8, 10, 1.1, { cry: 'cry_eagle', art: 'per_griffin' }),
  B('hound', 'pergamon', 20, 3.8, 5, 0, 1.0, { cry: 'cry_dog_grc', art: 'per_hound' }), B('eagle', 'pergamon', 16, 4.2, 4, 0, 1.0, { cry: 'cry_eagle', art: 'per_eagle' }),
  B('porphyrion', 'pergamon', 340, 1.6, 20, 50, 1.7, { boss: true, cry: 'grc_giant_roar', art: 'per_porphyrion' }),
  B('lion', 'nineveh', 40, 2.6, 9, 10, 1.1, { cry: 'cry_lion', art: 'nin_lion' }), B('lioness', 'nineveh', 32, 3.0, 7, 5, 1.1, { cry: 'cry_lion', art: 'nin_lioness' }),
  B('mastiff', 'nineveh', 18, 3.6, 5, 0, 1.0, { cry: 'cry_dog_akk', art: 'nin_mastiff' }), B('onager', 'nineveh', 26, 3.3, 6, 0, 1.0, { cry: 'cry_onager', art: 'nin_onager' }),
  B('archer', 'nineveh', 22, 1.8, 6, 15, 9, { ranged: true, human: true, cry: 'akk_halt', art: 'nin_archer' }),
  B('great_lion', 'nineveh', 260, 1.5, 18, 45, 1.6, { boss: true, cry: 'cry_lion', art: 'nin_lamassu' }),
  B('verraco_boar', 'numantia', 46, 3.0, 9, 40, 1.0, { cry: 'cry_pig' }), B('verraco_bull', 'numantia', 62, 2.6, 12, 40, 1.2, { cry: 'cry_bull_grc' }),
  B('legionary', 'numantia', 28, 1.9, 7, 30, 8, { ranged: true, human: true, cry: 'lat_halt' }), B('numantine_wolf', 'numantia', 300, 1.6, 18, 35, 1.6, { boss: true, cry: 'cry_dog_grc' }),
  B('lamassu', 'khorsabad', 70, 1.8, 13, 50, 1.4, { cry: 'cry_bull_akk' }), B('apkallu', 'khorsabad', 34, 2.4, 8, 20, 6, { ranged: true, cry: 'cry_eagle' }),
  B('horse', 'khorsabad', 30, 3.6, 7, 5, 1.1, { cry: 'cry_horse' }), B('great_lamassu', 'khorsabad', 400, 1.3, 22, 55, 1.8, { boss: true, cry: 'cry_bull_akk' }),
  // ring 4
  B('boar', 'chysauster', 40, 3.0, 9, 10, 1.0, { cry: 'cry_pig' }), B('chough', 'chysauster', 12, 4.8, 3, 0, 1.0, { cry: 'cry_birds' }),
  B('wolf', 'chysauster', 26, 3.8, 6, 5, 1.0, { cry: 'cry_dog_grc' }), B('giant_of_carn', 'chysauster', 300, 1.5, 18, 40, 1.6, { boss: true, cry: 'grc_giant_roar' }),
  B('elephant', 'kizil', 80, 2.2, 14, 30, 1.4, { cry: 'cry_bull_grc' }), B('monkey', 'kizil', 14, 4.4, 4, 0, 1.0, { cry: 'cry_birds' }),
  B('deer', 'kizil', 20, 4.4, 4, 0, 1.0, { cry: 'cry_horse' }), B('naga', 'kizil', 320, 1.5, 19, 40, 1.6, { boss: true, cry: 'cry_snake' }),
  B('bull', 'knossos', 64, 2.9, 12, 15, 1.2, { cry: 'cry_bull_grc' }), B('griffin', 'knossos', 38, 3.4, 8, 10, 1.1, { cry: 'cry_eagle' }),
  B('dolphin', 'knossos', 18, 4.0, 5, 0, 1.0, { cry: 'cry_birds' }), B('minotaur', 'knossos', 380, 1.6, 22, 45, 1.6, { boss: true, cry: 'cry_bull_grc' }),
  // ring 5
  B('ram', 'ur', 34, 3.0, 8, 10, 1.1, { cry: 'cry_bull_grc' }), B('onager', 'ur', 26, 3.3, 6, 0, 1.0, { cry: 'cry_onager' }),
  B('anzu', 'ur', 360, 1.6, 20, 45, 1.7, { boss: true, cry: 'cry_eagle' }),
  B('irish_elk', 'cashtal', 60, 3.0, 11, 10, 1.3, { cry: 'cry_horse' }), B('seal', 'cashtal', 24, 2.4, 5, 0, 1.0, { cry: 'cry_dog_grc' }),
  B('cairn_wight', 'cashtal', 300, 1.4, 18, 50, 1.5, { boss: true, cry: 'grc_giant_roar' }),
  B('gazelle', 'jericho', 16, 4.6, 3, 0, 1.0, { cry: 'cry_horse' }), B('fox', 'jericho', 16, 4.2, 4, 0, 1.0, { cry: 'cry_dog_grc' }),
  B('tower_guardian', 'jericho', 280, 1.4, 17, 50, 1.5, { boss: true, cry: 'grc_giant_roar' }),
  B('fox', 'gobekli', 16, 4.2, 4, 0, 1.0, { cry: 'cry_dog_grc' }), B('boar', 'gobekli', 40, 3.0, 9, 10, 1.0, { cry: 'cry_pig' }),
  B('vulture', 'gobekli', 18, 4.4, 5, 0, 1.0, { cry: 'cry_eagle' }), B('scorpion', 'gobekli', 20, 3.2, 6, 30, 1.0, { cry: 'cry_snake' }),
  B('snake', 'gobekli', 14, 3.6, 5, 10, 1.0, { cry: 'cry_snake' }), B('aurochs', 'gobekli', 330, 1.6, 20, 40, 1.7, { boss: true, cry: 'cry_bull_akk' }),
  // v0.95 THE REALMS (docs/INSPIRATIONS.md: each is an arcade role re-told by an ancient source)
  // Hades: the shades gibber like bats (Odyssey 24.5-9) and strike once and are gone; Thanatos takes life and no weapon
  // harms him (only the Gorgon's head, or Heracles' arms, as in Euripides' Alcestis); Tuchulcha of the Tomb of Orcus
  B('shade', 'hades', 12, 3.4, 9, 0, 0.9, { cry: 'cry_shade', kamikaze: true }), B('tuchulcha', 'hades', 60, 2.6, 12, 20, 1.2, { cry: 'cry_snake', art: 'hades_tuchulcha' }),
  B('thanatos', 'hades', 999, 2.2, 0, 99, 1.0, { immune: true, drain: true, special: true, cry: 'cry_thanatos', art: 'hades_thanatos' }),
  B('cerberus', 'hades', 520, 1.6, 20, 40, 2.0, { boss: true, cry: 'cry_dog_grc', art: 'cerveteri_cerberus' }),
  // v1.50 the Ker (death-spirit; Iliad 18.535, Hesiod's Shield 248-257) walks the ledges of the climb out of Hades, back
  // and forth; if its look falls on you it shrieks and the small Keres swoop (the sentinel who calls the swarm)
  B('ker', 'hades', 70, 1.8, 8, 20, 1.1, { special: true, patrol: true, cry: 'cry_ker', art: 'hades_thanatos' }),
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
  B('medusa', 'olympus', 500, 1.2, 15, 40, 1.6, { boss: true, gaze: true, special: true, cry: 'cry_snake', art: 'olympus_medusa' }),
];
// The people: friendly, they speak a hint in their own tongue, and wear their people's sigil (no names on the glass).
const P = (id, work, voice, art) => ({ id, work, ring: WORKS[WORK_INDEX[work]].ring, friendly: true, art: art || work + '_' + id, sigil: WORKS[WORK_INDEX[work]].sigil, voice });
// v0.90: a creature with no clean picture in its own work's sources borrows a cut-out from a SIBLING work of the same
// culture and age (Classical Greek here: the Bassae and Parthenon friezes share their centaurs, horses and giants). The
// rest stay relief chips of their own walls until their pictures are fetched (ROADMAP SOON k2).
const ART_SHARED = { bassae_centaur: 'parthenon_centaur', bassae_lapith_horse: 'parthenon_frieze_horse', parthenon_giant: 'per_giant', bassae_apollo_wolf: 'per_hound' };
for (const r of BESTIARY) if (ART_SHARED[r.work + '_' + r.id]) r.art = ART_SHARED[r.work + '_' + r.id];

export const PEOPLE = [
  P('phidias', 'olympia', 'grc', 'oly_phidias'), P('hellanodikes', 'olympia', 'grc', 'oly_judge'),
  P('arcadian', 'bassae', 'grc'), P('athenian', 'parthenon', 'grc'), P('carian', 'mausoleum', 'grc'),
  P('persian', 'persepolis', 'peo'), P('elamite_scribe', 'persepolis', 'elx'), P('etruscan', 'cerveteri', 'ett'), P('chaldean', 'babylon', 'akk'),
  P('priest', 'pergamon', 'grc', 'per_priest'), P('scribe', 'nineveh', 'akk', 'nin_scribe'), P('celtiberian', 'numantia', 'xce'), P('iberian', 'numantia', 'xib'),
  P('vascon', 'numantia', 'xaq'), P('assyrian_scribe', 'khorsabad', 'akk'), P('cornish_farmer', 'chysauster', 'kw'), P('tocharian_knight', 'kizil', 'txb'),
  P('tocharian_monk', 'kizil', 'xto'), P('priestess', 'knossos', 'omn'), P('sumerian_musician', 'ur', 'sux'), P('manx_fisher', 'cashtal', 'gv'),
  P('townsman', 'jericho', null), P('hunter', 'gobekli', null), P('hunter_child', 'gobekli', null),
  // the realms' friends: Charon keeps the Styx crossing and takes fares (the Frogs: two obols), Xenophon leads the march,
  // Hermes guards the climb to Olympus and hands out moly (Odyssey 10.302-306)
  P('charon', 'hades', 'grc', 'hades_charon'), P('xenophon', 'anabasis', 'grc', 'anabasis_xenophon'), P('hermes', 'olympus', 'grc', 'olympus_hermes'),
  // v1.25: one more friend on the march, and the same face again inside the veiled course. Both wear green.
  P('guide', 'anabasis', 'grc', 'per_priest'),
  // v1.50: the herald of the games (the keryx, who cried the victor's name and city), at the stadium's start line
  P('keryx', 'agon', 'grc', 'oly_judge'),
  // the Copper Complaint (v1.10): Ur, c. 1750 BCE - thirteen centuries before the era, so both are shades who
  // have not stopped trading. Their sigil is an oxhide ingot, not their people's picture. docs/EA_NASIR.md.
  { ...P('ea_nasir', 'ur', 'akk', 'ur_sumerian_musician'), sigil: 'copper', copper: true },
  { ...P('nanni', 'babylon', 'akk', 'nin_scribe'), sigil: 'copper', copper: true },
];
// joke pockets: not works, so no B() / P() (those look the work up in WORKS)
BESTIARY.push(
  { id: 'rus_boar', work: 'joke_rus', ring: 8, hp: 22, speed: 2.6, bite: 7, armor: 5, reach: 1, cry: 'cry_pig', art: 'oly_boar', human: false },
  { id: 'rus_wolf', work: 'joke_rus', ring: 8, hp: 16, speed: 3.4, bite: 6, armor: 0, reach: 1, cry: 'cry_dog_grc', art: 'oly_hind', human: false },
  { id: 'elv_hind', work: 'joke_elv', ring: 8, hp: 14, speed: 3.8, bite: 4, armor: 0, reach: 1, cry: 'cry_dog_grc', art: 'oly_hind', human: false },
  { id: 'elv_bird', work: 'joke_elv', ring: 8, hp: 12, speed: 4.2, bite: 4, armor: 0, reach: 1, cry: 'cry_birds', art: 'oly_bird', human: false },
);
PEOPLE.push(
  { id: 'rus_host', work: 'joke_rus', ring: 8, friendly: true, human: true, art: 'oly_phidias', sigil: 'knight', voice: 'ru', hp: 999, speed: 0.6, bite: 0, armor: 0, reach: 0 },
  { id: 'elv_host', work: 'joke_elv', ring: 8, friendly: true, human: true, art: 'oly_phidias', sigil: 'fox', voice: 'fi', hp: 999, speed: 0.6, bite: 0, armor: 0, reach: 0 },
);
// comrades freed from captivity fight beside you (Time Soldiers' rescued soldiers; Kid Icarus' centurions at the end):
// hoplites of the Ten Thousand, and Theseus, whom Heracles freed from the chair in Hades (Apollodorus 2.5.12)
export const ALLIES = {
  comrade: { id: 'comrade', work: 'anabasis', hp: 140, speed: 3.4, bite: 9, armor: 30, reach: 1.3, friendly: true, ally: true, human: true, art: 'anabasis_hoplite', cry: 'cry_hoplite' },
  theseus: { id: 'theseus', work: 'hades', hp: 220, speed: 3.6, bite: 14, armor: 35, reach: 1.3, friendly: true, ally: true, human: true, art: 'hades_theseus', cry: 'cry_hoplite' },
};
for (const r of BESTIARY) if (!validRow(r)) throw new Error('bestiary row fails the register schema: ' + r.id + '@' + r.work);

export const PICKUPS = {
  ambrosia: { heal: 25 }, nectar: { heal: 10 }, glandes: { ammo: 'sling', n: 12 }, bolts: { ammo: 'bow', n: 6 },
  keraunos: { ammo: 'bolt', n: 3 }, owl_coin: { score: 100 }, wreath: { score: 500 }, tripod: { score: 1000 },
  gastraphetes: { weapon: 2 }, thunderbolt: { weapon: 3 },
  // v0.95 the arcade layer: food (health drains as you go, so you eat), the Gorgon's head (clears what you can see),
  // four amulets, fire-pots and pitch, the Delium fire-tube, bronze keys for strongboxes, Daedalus' wings, moly
  maza: { heal: 20, food: 1 }, figs: { heal: 12, food: 1 }, cheese: { heal: 15, food: 1 }, sour_wine: { heal: -10, food: 1, spoiled: 1 },
  gorgoneion: { magic: 1 }, gyges_ring: { amulet: 'gyges' }, lion_skin: { amulet: 'lion' }, mirror_shield: { amulet: 'mirror' }, aegis: { amulet: 'aegis' },
  fire_pots: { pots: 3 }, pitch: { ammo: 'pitch', n: 40 }, delium_tube: { weapon: 4 }, bronze_key: { bkey: 1 }, wings: { wings: 1 }, moly: { moly: 1 },
  // v1.00 the deferred cues: Eris' apple, Ariadne's thread, Apollo's bow and its two blessings
  apple: { apple: 1 }, thread: { thread: 1 }, apollo_bow: { weapon: 6 }, bless_spread: { bless: 'spread' }, bless_homing: { bless: 'homing' },
  bless_heavy: { bless: 'heavy' }, bless_orbit: { bless: 'orbit' },
  // v1.25: the marble for a plaster crack, the scry, the plan, and the boat-hook. The glass is a person's gift.
  diskos_stones: { diskos: 4 }, scry: { sight: 'scry' }, plan_eye: { sight: 'plan' }, hook: { hook: 1 },
  // v1.50 four more weapons (Douglas: "more than two"): Heracles' club, the boxer's himantes, Hermes' herald's staff,
  // the pentathlon javelin; javelins to throw; the talaria (Hermes' winged sandals) that catch one fall
  club: { weapon: 8 }, himantes: { weapon: 9 }, kerykeion: { weapon: 10 }, akon: { weapon: 11 }, javelins: { ammo: 'javelin', n: 4 },
  talaria: { talaria: 1 },
  // v1.50 the shield of Achilles, made by Hephaestus in his house on Olympus (Iliad 18.369-617): the world in relief
  aspis: { aspis: 1 },
  // the ancient pieces' errands: the base of Seikilos' stele, and a stone of the Delphic hymn
  stele_base: { song: 'base' }, hymn_stone: { song: 'stone' },
  // ask 60: four pieces restore a stretch. A found piece is a taken thing, so a rise keeps it.
  limenios_slip: { song: 'limenios' }, sun_slip: { song: 'sun' }, nikkal_slip: { song: 'nikkal' },
};
PICKUPS.owl_coin.coin = 1; PICKUPS.wreath.coin = 2; PICKUPS.tripod.coin = 3;
for (const [r, k] of Object.entries(RING_KEYS)) PICKUPS['key_' + r] = { key: k };

export function makeWorld(seed = 404) {
  const rng = makeRng(seed);
  let olympusExtra = 0, skyIslands = [];
  const kind = new Uint8Array(N * N).fill(K.WALL);
  const ring = new Uint8Array(N * N), work = new Uint8Array(N * N), floorH = new Float32Array(N * N);
  const tex = new Uint8Array(N * N), sky = new Uint8Array(N * N);
  const at = (x, y) => y * N + x;
  const inb = (x, y) => x >= 1 && y >= 1 && x < N - 1 && y < N - 1;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { ring[at(x, y)] = ringOf(x, y); tex[at(x, y)] = rng.int(64); }
  const columns = [], peristyles = [], props = [], zones = [], spots = [];
  const sideWork = {};
  for (const [i, w] of WORKS.entries()) if (w.side >= 0) sideWork[w.ring + ':' + w.side] = i;
  // default work per cell: its ring side (corners go to the nearer side)
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const r = ring[at(x, y)];
    if (r === 0) { work[at(x, y)] = 0; continue; }
    const dx = x - C, dy = y - C;
    const side = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
    const wi = sideWork[r + ':' + side];
    work[at(x, y)] = wi !== undefined ? wi : (sideWork[r + ':' + ((side + 1) % 4)] ?? sideWork[r + ':' + ((side + 3) % 4)] ?? 0);
  }
  const setFloor = (x, y, h = 0, open = 0) => { if (!inb(x, y)) return; kind[at(x, y)] = K.FLOOR; floorH[at(x, y)] = h; sky[at(x, y)] = open; };
  const carve = (x0, y0, x1, y1, h = 0, open = 0) => { for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) setFloor(x, y, h, open); };
  // ── ring roads: a two-cell loop near each ring's outer wall (open sky) ──
  for (let r = 1; r < RINGS.length; r++) {
    const d1 = RINGS[r].d1;
    for (const d of [d1 - 2, d1 - 1]) {
      carve(C - d, C - d, C + d, C - d, 0, 1); carve(C - d, C + d, C + d, C + d, 0, 1);
      carve(C - d, C - d, C - d, C + d, 0, 1); carve(C + d, C - d, C + d, C + d, 0, 1);
    }
  }
  // ── a side's local frame: u along the side (0..L-1), v from the inner edge outward (0..T-1); front = v T-1 ──
  function frame(r, side) {
    const { d0, d1 } = RINGS[r];
    const L = 2 * d0 + 1, T = (d1 - 3) - (d0 + 1) + 1;
    const toCell = (u, v) => side === 0 ? [C - d0 + u, C - (d0 + 1) - v] : side === 2 ? [C + d0 - u, C + (d0 + 1) + v]
      : side === 1 ? [C + (d0 + 1) + v, C - d0 + u] : [C - (d0 + 1) - v, C + d0 - u];
    const toWorld = (fu, fv) => {   // continuous (cells), for columns and props
      const [x0, y0] = toCell(0, 0);
      return side === 0 ? [x0 + fu, y0 + 1 - fv] : side === 2 ? [x0 + 1 - fu, y0 + fv] : side === 1 ? [x0 + fv, y0 + fu] : [x0 + 1 - fv, y0 + 1 - fu];
    };
    return { r, side, L, T, toCell, toWorld };
  }
  // stamping API used by every work's template
  function stamper(f, wi) {
    const S = {
      f, wi, L: f.L, T: f.T,
      open(u0, v0, u1, v1, h = 0, sk = 1) { for (let v = Math.min(v0, v1); v <= Math.max(v0, v1); v++) for (let u = Math.min(u0, u1); u <= Math.max(u0, u1); u++) { if (u < 0 || v < 0 || u >= f.L || v >= f.T) continue; const [x, y] = f.toCell(u, v); setFloor(x, y, h, sk); work[at(x, y)] = wi; } },
      wall(u0, v0, u1, v1) { for (let v = Math.min(v0, v1); v <= Math.max(v0, v1); v++) for (let u = Math.min(u0, u1); u <= Math.max(u0, u1); u++) { if (u < 0 || v < 0 || u >= f.L || v >= f.T) continue; const [x, y] = f.toCell(u, v); if (inb(x, y)) { kind[at(x, y)] = K.WALL; work[at(x, y)] = wi; } } },
      roof(u0, v0, u1, v1) { for (let v = Math.min(v0, v1); v <= Math.max(v0, v1); v++) for (let u = Math.min(u0, u1); u <= Math.max(u0, u1); u++) { if (u < 0 || v < 0 || u >= f.L || v >= f.T) continue; const [x, y] = f.toCell(u, v); sky[at(x, y)] = 0; } },
      door(u, v) { const [x, y] = f.toCell(u, v); if (inb(x, y)) { kind[at(x, y)] = K.DOOR; work[at(x, y)] = wi; } },
      col(fu, fv, h, style, rad = 0.45, base = 0) {
        const [wx, wy] = f.toWorld(fu, fv);
        columns.push({ x: wx * CELL, z: wy * CELL, y: base, h, r: rad, style, work: wi });
        const gx = Math.floor(wx), gy = Math.floor(wy);
        if (inb(gx, gy) && kind[at(gx, gy)] === K.FLOOR) kind[at(gx, gy)] = K.COLUMN;
      },
      // a rectangle of columns on its perimeter (a peristyle): nu along u, nv along v
      peristyle(u0, v0, u1, v1, nu, nv, h, style, rad, base, opts = {}) {
        for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
          if (i !== 0 && i !== nu - 1 && j !== 0 && j !== nv - 1) continue;
          S.col(u0 + (u1 - u0) * (nu === 1 ? 0.5 : i / (nu - 1)), v0 + (v1 - v0) * (nv === 1 ? 0.5 : j / (nv - 1)), h, style, rad, base);
        }
        const a = f.toWorld(u0, v0), b = f.toWorld(u1, v1);
        peristyles.push({ minx: Math.min(a[0], b[0]) * CELL - rad * CELL, maxx: Math.max(a[0], b[0]) * CELL + rad * CELL, minz: Math.min(a[1], b[1]) * CELL - rad * CELL,
          maxz: Math.max(a[1], b[1]) * CELL + rad * CELL, top: base + h, work: wi, along: (f.side === 0 || f.side === 2) ? 'x' : 'z', ...opts });
      },
      grid(u0, v0, u1, v1, nu, nv, h, style, rad, base) { for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) S.col(u0 + (u1 - u0) * (nu === 1 ? 0.5 : i / (nu - 1)), v0 + (v1 - v0) * (nv === 1 ? 0.5 : j / (nv - 1)), h, style, rad, base); },
      ring(cu, cv, rad, n, h, style, crad, base = 0) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; S.col(cu + Math.cos(a) * rad, cv + Math.sin(a) * rad, h, style, crad, base); } },
      disc(cu, cv, rad, h = 0, sk = 1) { for (let v = Math.floor(cv - rad); v <= Math.ceil(cv + rad); v++) for (let u = Math.floor(cu - rad); u <= Math.ceil(cu + rad); u++) if ((u + 0.5 - cu) ** 2 + (v + 0.5 - cv) ** 2 <= rad * rad) S.open(u, v, u, v, h, sk); },
      circleWall(cu, cv, rad) { for (let v = Math.floor(cv - rad - 1); v <= Math.ceil(cv + rad + 1); v++) for (let u = Math.floor(cu - rad - 1); u <= Math.ceil(cu + rad + 1); u++) { const d = Math.hypot(u + 0.5 - cu, v + 0.5 - cv); if (d > rad && d <= rad + 1) S.wall(u, v, u, v); } },
      prop(fu, fv, id, size = 3, base = 0) { const [wx, wy] = f.toWorld(fu, fv); props.push({ x: wx * CELL, z: wy * CELL, y: base, id, size, work: wi, face: f.side }); },
      zone(u0, v0, u1, v1) { zones.push({ wi, cells: [[u0, v0], [u1, v1]].map(([u, v]) => f.toCell(Math.max(0, Math.min(f.L - 1, u)), Math.max(0, Math.min(f.T - 1, v)))) }); },
      spot(fu, fv, what) { const [wx, wy] = f.toWorld(fu, fv); spots.push({ x: wx, y: wy, what, wi }); },
      front() { const m = f.L >> 1; S.open(m - 1, f.T - 3, m + 1, f.T - 1, 0, 1); },   // every work opens onto its ring road
    };
    return S;
  }
  // ── the core: the Altis, the Temple of Zeus, and its neighbours ──
  carve(C - RINGS[0].d1 + 1, C - RINGS[0].d1 + 1, C + RINGS[0].d1 - 1, C + RINGS[0].d1 - 1, 0, 1);
  const tl = Math.round(TEMPLE.length / CELL), tw = Math.round(TEMPLE.width / CELL);
  const tx0 = C - (tl >> 1), ty0 = C - (tw >> 1), tH = TEMPLE.steps * TEMPLE.stepH;
  carve(tx0, ty0, tx0 + tl - 1, ty0 + tw - 1, tH, 1);
  const cx0 = tx0 + 4, cx1 = tx0 + tl - 5, cy0 = ty0 + 2, cy1 = ty0 + tw - 3;
  for (let x = cx0; x <= cx1; x++) { kind[at(x, cy0)] = K.WALL; kind[at(x, cy1)] = K.WALL; }
  for (let y = cy0; y <= cy1; y++) { kind[at(cx0, y)] = K.WALL; kind[at(cx1, y)] = K.WALL; }
  for (let x = cx0 + 1; x < cx1; x++) for (let y = cy0 + 1; y < cy1; y++) sky[at(x, y)] = 0;
  kind[at(cx1, C)] = K.DOOR; kind[at(cx1 - 6, C)] = K.LOCK;
  for (let y = cy0 + 1; y < cy1; y++) if (y !== C) kind[at(cx1 - 6, y)] = K.WALL;
  {
    const [nShort, nLong] = TEMPLE.cols;
    const ox = -((nLong - 1) * TEMPLE.spacing) / 2, oy = -((nShort - 1) * TEMPLE.spacing) / 2;
    const xs = [], zs = [];
    for (let i = 0; i < nLong; i++) for (let j = 0; j < nShort; j++) {
      if (i !== 0 && i !== nLong - 1 && j !== 0 && j !== nShort - 1) continue;
      const wx = C * CELL + CELL / 2 + ox + i * TEMPLE.spacing, wz = C * CELL + CELL / 2 + oy + j * TEMPLE.spacing;
      columns.push({ x: wx, z: wz, y: tH, h: TEMPLE.colH, r: 1.105, style: 'doric', work: 0 }); xs.push(wx); zs.push(wz);
      const gx = Math.floor(wx / CELL), gz = Math.floor(wz / CELL);
      if (kind[at(gx, gz)] === K.FLOOR) kind[at(gx, gz)] = K.COLUMN;
    }
    peristyles.push({ minx: Math.min(...xs) - 1.4, maxx: Math.max(...xs) + 1.4, minz: Math.min(...zs) - 1.4, maxz: Math.max(...zs) + 1.4, top: tH + TEMPLE.colH, work: 0, along: 'x', metopes: 'metopes', pediments: ['east_pediment', 'west_pediment'] });
  }
  // the Altis (sources: Curtius & Adler, Olympia I-II): Heraion NW, Philippeion W, treasury terrace N, stadium
  // tunnel NE, Pelopion SW, the ash altar, the Zanes along the way to the stadium, Nike of Paionios SE of the temple
  const cw = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) kind[at(x, y)] = K.WALL; };
  // Heraion: 6 x 16 Doric (50.0 x 18.8 m) -> a small peristyle with a walled cella
  const hx0 = C - 19, hy0 = C - 19;
  carve(hx0, hy0, hx0 + 19, hy0 + 6, 0.6, 1);
  cw(hx0 + 3, hy0 + 2, hx0 + 16, hy0 + 2); cw(hx0 + 3, hy0 + 4, hx0 + 16, hy0 + 4); cw(hx0 + 3, hy0 + 2, hx0 + 3, hy0 + 4); kind[at(hx0 + 16, hy0 + 3)] = K.WALL;
  for (let x = hx0 + 4; x <= hx0 + 15; x++) sky[at(x, hy0 + 3)] = 0;
  { const xs = [], zs = [];
    for (let i = 0; i < 16; i++) for (let j = 0; j < 6; j++) { if (i && i !== 15 && j && j !== 5) continue; const wx = (hx0 + 0.6 + i * 18.8 / 15) * CELL, wz = (hy0 + 0.5 + j * 6 / 5) * CELL; columns.push({ x: wx, z: wz, y: 0.6, h: 5.2, r: 0.64, style: 'doric', work: 0 }); xs.push(wx); zs.push(wz); }
    peristyles.push({ minx: Math.min(...xs) - 0.9, maxx: Math.max(...xs) + 0.9, minz: Math.min(...zs) - 0.9, maxz: Math.max(...zs) + 0.9, top: 5.8, work: 0, along: 'x' }); }
  // Philippeion: a tholos of 18 Ionic columns, 15.25 m across
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; columns.push({ x: (C - 17.5 + Math.cos(a) * 2.9) * CELL, z: (C + 6.5 + Math.sin(a) * 2.9) * CELL, y: 0.4, h: 5.5, r: 0.36, style: 'ionic', work: 0 }); }
  // treasury terrace: a row of small houses, north edge
  for (let i = 0; i < 6; i++) { const x0 = C - 4 + i * 4; cw(x0, C - 21, x0 + 2, C - 21); cw(x0, C - 21, x0, C - 19); cw(x0 + 2, C - 21, x0 + 2, C - 19); for (let x = x0 + 1; x <= x0 + 1; x++) for (let y = C - 20; y <= C - 19; y++) sky[at(x, y)] = 0; }
  // the stadium tunnel (krypte): a vaulted corridor, roofed, into the NE corner
  for (let x = C + 12; x <= C + 20; x++) { kind[at(x, C - 17)] = K.WALL; kind[at(x, C - 15)] = K.WALL; sky[at(x, C - 16)] = 0; }
  const altisHerm = { x: C + 19.5, y: C - 15.5 };   // v1.50: the tunnel's herm (rspot is defined later, so it is placed below)
  // the Zanes: bronze Zeuses paid for by cheats' fines, on bases along the way to the tunnel
  for (let i = 0; i < 8; i++) props.push({ x: (C + 4.5 + i * 1.6) * CELL, z: (C - 13.2) * CELL, y: 0, id: 'zan', size: 2.2, work: 0, face: 2 });
  // Pelopion (SW): a walled enclosure; the ash altar of Zeus: a mound
  cw(C - 9, C + 13, C - 4, C + 13); cw(C - 9, C + 13, C - 9, C + 17); cw(C - 4, C + 13, C - 4, C + 17); kind[at(C - 6, C + 13)] = K.DOOR;
  carve(C - 2, C + 11, C + 1, C + 13, 0.9, 1);
  props.push({ x: (C + 14.5) * CELL, z: (C + 8.5) * CELL, y: 0, id: 'nike_pillar', size: 9, work: 0, face: 3 });
  zones.push({ wi: 0, cells: [[C - 20, C - 20], [C + 20, C + 20]] });

  // ── the seventeen works on their sides ──
  const TPL = templates();
  for (const [wi, w] of WORKS.entries()) {
    if (w.side < 0) continue;
    const f = frame(w.ring, w.side);
    const S = stamper(f, wi);
    (TPL[w.id] || TPL.generic)(S, rng);
    S.front();
    S.zone(1, 1, f.L - 2, f.T - 2);
  }
  // ── locks: each ring's lock opens inward near the END of its LOCK_SIDE (the monuments stand mid-side, and a
  //    processional cut through a temple's cella looked wrong) ──
  const locks = [];
  for (const [rs, side] of Object.entries(LOCK_SIDE)) {
    const r = Number(rs), inner = RINGS[r - 1], outer = RINGS[r], o = outer.d0 - 3;
    for (let d = outer.d1 - 1; d >= inner.d1 - 1; d--) {
      const [x, y] = side === 0 ? [C + o, C - d] : side === 2 ? [C - o, C + d] : side === 1 ? [C + d, C + o] : [C - d, C - o];
      setFloor(x, y, 0, 1);
      if (d === outer.d0) { kind[at(x, y)] = K.LOCK; locks.push({ ring: r, x, y }); }
    }
  }
  // secrets: push-walls into small niches, one per ring
  const secrets = [];
  for (let r = 1; r < RINGS.length; r++) {
    const d = RINGS[r].d1;
    const [x, y] = [C + 6 + r, C + d];
    if (inb(x, y + 1) && kind[at(x, y)] === K.WALL) { kind[at(x, y)] = K.PUSH; carve(x, y + 1, x, y + 1, 0, 0); secrets.push({ x, y }); }
  }
  const start = { x: C + 0.5, y: C - RINGS[5].d1 + 1.5, angle: 0 };   // Göbekli Tepe, on the ring road, facing east
  // ── v0.95 THE REALMS. Each lies behind a TIME GATE (a door in the outer ring's wall: Time Soldiers' gates between
  //    eras). Hades is a maze of chambers (the dungeon crawl), the march an open country ending at the sea, Olympus a
  //    climb and then islands in the sky over a chasm (fall and you are hauled back; Daedalus' wings cross it). ──
  const water = new Uint8Array(N * N);   // 1 the Styx, 2 a river, 3 the sea, 4 the chasm under Olympus, 5 Okeanos, 6 the dark
  const realmSpots = [];
  const R = (id) => WORKS.findIndex((w) => w.id === id);
  const claim = (id, rr) => { const { x0, y0, x1, y1 } = REALMS[id], wi = R(id); for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) if (inb(x, y)) { work[at(x, y)] = wi; ring[at(x, y)] = rr; } return wi; };
  const cell = (x, y, wi, h = 0, open = 1) => { if (!inb(x, y)) return; setFloor(x, y, h, open); work[at(x, y)] = wi; };
  const gates = {};
  const gateTo = (wi, rr, x0, y0, x1, y1) => {   // a straight corridor through the outer wall, its middle cell a door
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= n; i++) {
      const x = x0 + Math.sign(x1 - x0) * i, y = y0 + Math.sign(y1 - y0) * i;
      cell(x, y, wi, 0, 1); ring[at(x, y)] = rr;
      if (i === (n >> 1)) {
        kind[at(x, y)] = K.DOOR;
        const name = rr === 6 ? 'hades' : rr === 7 ? 'anabasis' : rr === 8 ? 'olympus' : rr === 9 ? 'agon' : '';
        if (name) gates[name] = [x + 0.5, y + 0.5];
      }
    }
  };
  const rspot = (x, y, what, id, extra) => realmSpots.push({ x: x + 0.5, y: y + 0.5, what, wi: R(id), ...(extra || {}) });
  const rzone = (id, x0, y0, x1, y1) => zones.push({ wi: R(id), cells: [[x0, y0], [x1, y1]] });
  // ── v1.50 THE QUARTERS (the Oikoumene). Every realm lies behind a TIME GATE: a door in the outer ring's wall on the
  //    side that faces it. Douglas, 2026-11-05: "get its levels into the verticals too: up into the sky, down into
  //    Hades (Charon etc)", "inspired by Kid Icarus to a great degree". Kid Icarus climbs UP out of its underworld,
  //    and UP through its sky world to the palace; here Hades is a descent you must climb back out of, and Olympus a
  //    climb to the summit. No jump exists in this game, so the verticals are chasms crossed by moving clouds,
  //    crumbling stones, updrafts, the hook and the wings (docs/INSPIRATIONS.md, the Kid Icarus table). ──
  const furniture = { clouds: [], crumbles: [], drafts: [], thrones: [], ladders: [], dreamGates: [], elysiumGate: null, ferry: null, sisyphus: null, tantalus: null, ixion: null,
    race: null, hippo: null, taraxippos: null, bridge: null, summit: null, okeanos: OKEANOS_W };
  // HADES (WEST, sinking). Down from the cave at Tainaron (Pausanias 3.25.5) by a stair, to the shore where Charon
  // keeps his boat (Aristophanes, Frogs 180-270); across the burning river by boat for an obol, or wading; the asphodel
  // meadows of the shades (Odyssey 24.13); down into the house of Hades, its chambers, Cerberus at the inner door
  // (Theogony 769-774); down once more to the deepest hall: Hades and Persephone enthroned (the Locri pinakes, c. 460
  // BCE), Theseus stuck to his chair, Sisyphus, Tantalus, Ixion (Odyssey 11.576-600). The way out is UP: a long
  // climb of ledges over the dark, on stones that crumble, past a Ker that walks the ledges. Roofed throughout.
  {
    const H = REALMS.hades, wi = claim('hades', 6), F = HADES_FLOORS;
    const room = (x0, y0, x1, y1, h) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) cell(x, y, wi, h, 0); };
    const slope = (x0, y0, x1, y1, h0, h1, axis) => {   // a roofed stair; h runs h0 -> h1 from (x0, y0) along the axis
      const n = axis === 'x' ? Math.abs(x1 - x0) : Math.abs(y1 - y0);
      for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) {
        const k = axis === 'x' ? Math.abs(x - x0) : Math.abs(y - y0);
        cell(x, y, wi, h0 + (h1 - h0) * (n ? k / n : 0), 0);
      }
    };
    const dark = (x, y, h) => { cell(x, y, wi, h - 4, 0); water[at(x, y)] = 6; };   // a drop into the dark (it hurts; you are hauled back)
    // the cave at Tainaron, behind the west gate (h 0)
    const gy = C - 44;
    room(H.x1 - 10, gy - 5, H.x1, gy + 5, F.cave);
    gateTo(wi, 6, C - RINGS[5].d1 + 1, gy, H.x1 + 1, gy);
    rspot(H.x1 - 2, gy - 3, 'klepsydra', 'hades'); rspot(H.x1 - 4, gy + 4, 'thread', 'hades'); rspot(H.x1 - 8, gy - 4, 'herm', 'hades');
    // the stair down, westward (0 -> -8)
    slope(H.x1 - 11, gy - 1, H.x1 - 34, gy + 1, F.cave, F.shore, 'x');
    // the shore: Charon's landing and his three stalls (the black market of the dead)
    const sx0 = 40, sx1 = H.x1 - 35;
    room(sx0, gy - 20, sx1, gy + 26, F.shore);
    for (let k = 0; k < 3; k++) rspot(sx1 - 1, gy - 7 + k * 3, 'stall', 'hades');
    rspot(sx0 + 1, gy - 1, 'npc_charon', 'hades');
    // the river: the Styx and the Acheron (it burns to wade), north to south across the underworld
    const rx0 = 35, rx1 = 39;
    for (let y = H.y0 + 24; y <= H.y0 + 112; y++) for (let x = rx0; x <= rx1; x++) { cell(x, y, wi, F.shore - 1.2, 0); water[at(x, y)] = 1; }
    furniture.ferry = { a: { x: sx0 + 0.5, y: gy + 0.5 }, b: { x: rx0 - 1 + 0.5, y: gy + 0.5 }, h: F.shore, fare: 1 };
    // the asphodel meadows (-10): shades, Death walking, the fields of teeth
    room(12, H.y0 + 22, rx0 - 1, H.y0 + 114, F.meadow);
    rspot(22, H.y0 + 44, 'thanatos', 'hades'); rspot(14, H.y0 + 26, 'herm', 'hades');
    for (const [x, y] of [[18, H.y0 + 32], [28, H.y0 + 72], [16, H.y0 + 104]]) rspot(x, y, 'lair', 'hades');
    rspot(30, H.y0 + 90, 'net', 'hades');
    rzone('hades', 13, H.y0 + 23, rx0 - 2, H.y0 + 113);
    // down again, south: the stair into the house of Hades (-10 -> -16)
    slope(16, H.y0 + 115, 19, H.y0 + 124, F.meadow, F.house, 'y');
    // the house of Hades: chambers five by five (the old underworld's fortress), Cerberus at its inner door
    const RS = 6, mx0 = 10, my0 = H.y0 + 125, nc = 11, nr = 8;
    const mroom = (i, j) => [mx0 + i * RS, my0 + j * RS];
    for (let j = 0; j < nr; j++) for (let i = 0; i < nc; i++) { const [x, y] = mroom(i, j); room(x, y, x + 4, y + 4, F.house); }
    const seen = new Uint8Array(nc * nr);
    const open = (i, j, di, dj, door) => {
      const [x, y] = mroom(i, j);
      for (let k = 1; k <= 3; k++) {
        const cx = di ? x + (di > 0 ? 5 : -1) : x + k, cy = dj ? y + (dj > 0 ? 5 : -1) : y + k;
        if (door && k !== 2) continue;
        cell(cx, cy, wi, F.house, 0); if (door) kind[at(cx, cy)] = K.DOOR;
      }
    };
    const stack = [[1, 0]]; seen[1] = 1;
    while (stack.length) {
      const [i, j] = stack[stack.length - 1];
      const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([di, dj]) => i + di >= 0 && j + dj >= 0 && i + di < nc && j + dj < nr && !seen[(j + dj) * nc + i + di]);
      if (!nb.length) { stack.pop(); continue; }
      const [di, dj] = nb[rng.int(nb.length)];
      open(i, j, di, dj, rng.float() < 0.18); seen[(j + dj) * nc + i + di] = 1; stack.push([i + di, j + dj]);
    }
    for (let t = 0; t < nc * nr * 0.14; t++) { const i = rng.int(nc - 1), j = rng.int(nr - 1); if (rng.float() < 0.5) open(i, j, 1, 0, false); else open(i, j, 0, 1, false); }
    { const [x, y] = mroom(nc - 2, nr - 2); room(x, y, x + 10, y + 10, F.house); rspot(x + 5, y + 5, 'boss', 'hades'); }
    for (const [i, j] of [[3, 2], [7, 5]]) { const [x, y] = mroom(i, j); rspot(x + 2, y + 2, 'lair', 'hades'); }
    for (const [i, j] of [[5, 0], [1, nr - 1]]) { const [x, y] = mroom(i, j); rspot(x + 2, y + 2, 'strongbox_piece', 'hades'); }
    { const [x, y] = mroom(2, 1); rspot(x + 2, y + 1, 'net', 'hades'); }
    { const [x, y] = mroom(4, 3); rspot(x + 2, y + 2, 'chains', 'hades'); }
    for (let j = 0; j < nr; j++) for (let i = 0; i < nc; i++) { const [x, y] = mroom(i, j); rzone('hades', x, y, x + 4, y + 4); }
    // down once more, from the hound's hall: the deepest hall (-16 -> -24)
    const [hx] = mroom(nc - 2, nr - 2), hallY1 = my0 + nr * RS - 2;
    slope(hx + 2, hallY1 + 1, hx + 5, hallY1 + 8, F.house, F.deep, 'y');
    const dx0 = 20, dx1 = 74, dy0 = hallY1 + 9, dy1 = dy0 + 24;
    room(dx0, dy0, dx1, dy1, F.deep);
    // two rows of Ionic columns: the palace of the lord of the dead (the Underworld kraters show it so)
    for (let k = 0; k < 6; k++) for (const yy of [dy0 + 6, dy1 - 6]) {
      const x = dx0 + 12 + k * 8; kind[at(x, yy)] = K.COLUMN;
      columns.push({ x: (x + 0.5) * CELL, z: (yy + 0.5) * CELL, y: F.deep, h: 6.5, r: 0.42, style: 'ionic', work: wi });
    }
    furniture.thrones = [{ x: dx0 + 31.5, y: dy0 + 12.5, h: F.deep, who: 'hades' }, { x: dx0 + 34.5, y: dy0 + 12.5, h: F.deep, who: 'persephone' }];
    rspot(dx0 + 3, dy0 + 2, 'captive_theseus', 'hades');
    rzone('hades', dx0 + 6, dy0 + 2, dx1 - 6, dy1 - 2);
    // Sisyphus' hill: a slope up out of the hall's west end; his stone rolls back down it, again and again
    slope(dx0 - 1, dy0 + 10, dx0 - 10, dy0 + 14, F.deep, F.deep + 7, 'x');
    furniture.sisyphus = { x0: dx0 - 9.5, x1: dx0 + 14.5, y: dy0 + 12.5, h0: F.deep + 7, h1: F.deep, period: 7 };
    furniture.tantalus = { x: dx0 + 44.5, y: dy1 - 3.5, h: F.deep };
    furniture.ixion = { x: dx0 + 20.5, y: dy1 - 4.5, h: F.deep, r: 2.4 };
    // the climb out (UP: Kid Icarus's underworld is climbed), north along the east edge back to the cave: ledges that
    // rise two metres each, and between some of them the dark, crossed on stones that crumble under you
    const cx0 = H.x1 - 5, cx1 = H.x1 - 1, cy0 = gy + 6, cy1 = dy1;
    for (let y = dy0 + 10; y <= dy0 + 13; y++) for (let x = dx1 + 1; x < cx0; x++) cell(x, y, wi, F.deep, 0);   // the hall's way out, east
    const steps = 12, len = Math.floor((cy1 - cy0 + 1) / steps);
    for (let s = 0; s < steps; s++) {
      const yb = cy1 - s * len, ya = Math.max(cy0, yb - len + 1), h = F.deep + (s + 1) * (F.cave - F.deep) / steps;
      for (let y = ya; y <= yb; y++) for (let x = cx0; x <= cx1; x++) cell(x, y, wi, Math.min(F.cave, h), 0);
      if (s % 3 === 1) {   // a gap into the dark, two cells deep, with three stones across it
        for (let y = ya + 3; y <= ya + 4; y++) for (let x = cx0; x <= cx1; x++) dark(x, y, h);
        for (const x of [cx0 + 0.5, cx0 + 2.5, cx0 + 4.5]) for (const y of [ya + 3.5, ya + 4.5]) furniture.crumbles.push({ x, y, h, realm: 'hades' });
      }
      if (s === 4 || s === 9) rspot(cx0 + 2, ya + 6, 'ker', 'hades');
      // a ladder up each riser (Douglas: 'we're not forbidding ramps or ladders'); the eye climbs it (game.js G.camera)
      if (s < steps - 1) furniture.ladders.push({ x: (cx0 + cx1 + 1) / 2, y: ya, h0: Math.min(F.cave, h), h1: Math.min(F.cave, F.deep + (s + 2) * (F.cave - F.deep) / steps), w: cx1 - cx0 + 1, axis: 'y' });
    }
    // the gates of horn and ivory, in the deepest hall (Odyssey 19.562-567; Aeneid 6.893-898)
    furniture.dreamGates = [
      { kind: 'ivory', x: dx0 + 44.5, y: dy0 + 2.5, tx: H.x1 - 5 + 0.5, ty: gy + 0.5 },
      { kind: 'horn', x: dx0 + 50.5, y: dy0 + 2.5, tx: 46.5, ty: 316.5 },
    ];
    // ELYSIUM, the Isles of the Blessed, at the world's edge by Okeanos (Odyssey 4.563-568; Works and Days 170-173): an
    // island in a ring of Okeanos in the south-west, quiet, a spring, ambrosia; its gate leads home to the west road
    // (carved after the reachability flood, in the course's section: only the gate of horn reaches it)
    furniture.elysiumGate = { kind: 'elysium', x: 46.5, y: 304.5, tx: C - RINGS[5].d1 + 1.5, ty: gy + 0.5 };
  }
  // THE MARCH (Xenophon's Anabasis): the Persian camp, the plain, the Kentrites, the Kardouchian mountains, the sea
  {
    const A = REALMS.anabasis, wi = claim('anabasis', 7);
    for (let y = A.y0 + 1; y < A.y1; y++) for (let x = A.x0 + 1; x < A.x1; x++) cell(x, y, wi, 0.35 * Math.sin(x * 0.21) * Math.sin(y * 0.17), 1);
    for (let t = 0; t < 140; t++) { const x = A.x0 + 3 + rng.int(A.x1 - A.x0 - 6), y = A.y0 + 30 + rng.int(A.y1 - A.y0 - 50); if (rng.float() < 0.7) kind[at(x, y)] = K.WALL; }   // boulders
    for (let k = 0; k < 6; k++) {
      const tx = A.x0 + 6 + (k % 3) * 20, ty = A.y0 + 6 + Math.floor(k / 3) * 10;
      for (let y = ty; y <= ty + 4; y++) for (let x = tx; x <= tx + 6; x++) if (y === ty || y === ty + 4 || x === tx || x === tx + 6) kind[at(x, y)] = K.WALL; else sky[at(x, y)] = 0;
      kind[at(tx + 3, ty + 4)] = K.DOOR; rzone('anabasis', tx + 1, ty + 1, tx + 5, ty + 3);
    }
    { const px = A.x0 + 50, py = A.y0 + 22;
      for (let y = py; y <= py + 5; y++) for (let x = px; x <= px + 8; x++) if (y === py || y === py + 5 || x === px || x === px + 8) kind[at(x, y)] = K.WALL;
      kind[at(px + 4, py)] = K.DOOR; for (let k = 0; k < 3; k++) rspot(px + 2 + k * 2, py + 3, 'captive', 'anabasis'); }
    for (let k = 0; k < 3; k++) { rspot(A.x0 + 12 + k * 18, A.y0 + 28, 'chariot', 'anabasis'); rspot(A.x0 + 14 + k * 18, A.y0 + 31, 'trough', 'anabasis'); }
    const ry = A.y0 + 48;
    for (let y = ry; y <= ry + 2; y++) for (let x = A.x0 + 1; x < A.x1; x++) { cell(x, y, wi, -1.2, 1); water[at(x, y)] = 2; }
    for (const fx of [A.x0 + 10, A.x0 + 34, A.x0 + 58]) for (let y = ry; y <= ry + 2; y++) for (let x = fx; x <= fx + 2; x++) { cell(x, y, wi, -0.3, 1); water[at(x, y)] = 0; }
    const my0 = A.y0 + 70, my1 = A.y0 + 96;
    for (let y = my0; y <= my1; y++) for (let x = A.x0 + 1; x < A.x1; x++) kind[at(x, y)] = K.WALL;
    for (const p0 of [A.x0 + 8, A.x0 + 33, A.x0 + 58]) {
      let x = p0;
      for (let y = my0; y <= my1; y++) { x = Math.max(A.x0 + 3, Math.min(A.x1 - 5, x + (rng.int(3) - 1))); const h = 3.2 * Math.sin(Math.PI * (y - my0) / (my1 - my0)); for (let u = 0; u < 3; u++) cell(x + u, y, wi, h, 1); }
    }
    for (let y = A.y1 - 12; y < A.y1; y++) for (let x = A.x0 + 1; x < A.x1; x++) { cell(x, y, wi, SEA_H, 1); water[at(x, y)] = 3; if (y > A.y1 - 9) kind[at(x, y)] = K.WALL; }
    rspot(A.x0 + 34, A.y1 - 16, 'cairn', 'anabasis');
    gateTo(wi, 7, C + RINGS[5].d1 - 1, A.y0 + 4, A.x0 + 1, A.y0 + 4);
    rspot(A.x0 + 3, A.y0 + 2, 'npc_xenophon', 'anabasis');
    for (const [x, y] of [[A.x0 + 20, A.y0 + 40], [A.x0 + 56, A.y0 + 104], [A.x0 + 30, A.y0 + 120]]) rspot(x, y, 'strongbox_piece', 'anabasis');
    for (let k = 0; k < 3; k++) rspot(A.x0 + 6 + k * 3, A.y0 + 40, 'stall', 'anabasis');
    rspot(A.x0 + 34, A.y0 + 125, 'boss', 'anabasis'); rspot(A.x0 + 60, A.y0 + 36, 'lair', 'anabasis'); rspot(A.x0 + 12, A.y0 + 110, 'lair', 'anabasis');
    rspot(A.x0 + 40, A.y0 + 42, 'delium_tube', 'anabasis');
    rspot(A.x0 + 10, A.y0 + 68, 'fallwall', 'anabasis');
    rzone('anabasis', A.x0 + 3, A.y0 + 30, A.x1 - 3, A.y0 + 46); rzone('anabasis', A.x0 + 3, A.y0 + 52, A.x1 - 3, A.y0 + 68); rzone('anabasis', A.x0 + 3, A.y0 + 98, A.x1 - 3, A.y1 - 16);
  }
  // OLYMPUS (NORTH, rising). The climb leaves the north gate going UP; the gods' plateau (Hermes, the stalls); then
  // islands over the chasm, each farther one HIGHER, to the summit: the hall of the gods (the Siphnian frieze's
  // assembly), where the two jars stand at Zeus' door (Iliad 24.527). Kid Icarus's sky world: clouds that ferry you,
  // stones that crumble, winds that throw you up (Aeolus' bag, Odyssey 10.19-27). Fall and you are hauled back down.
  {
    const O = REALMS.olympus, wi = claim('olympus', 8);
    for (let y = O.y0; y <= O.y1; y++) for (let x = O.x0; x <= O.x1; x++) { cell(x, y, wi, CHASM_H, 1); water[at(x, y)] = 4; }
    gateTo(wi, 8, C, C - RINGS[5].d1 + 1, C, O.y1 + 1);
    // the gate's first cell is the north road, and the journey starts there. That cell stays Göbekli.
    { const road = at(C, C - RINGS[5].d1 + 1); work[road] = R('gobekli'); ring[road] = 5; }
    for (let y = O.y1; y >= O.y1 - 15; y--) for (let x = C - 3; x <= C + 3; x++) { cell(x, y, wi, (O.y1 - y + 1) * 1.0, 1); water[at(x, y)] = 0; }   // the climb
    const PH = 16, py1 = O.y1 - 16, py0 = py1 - 8;
    for (let y = py0; y <= py1; y++) for (let x = C - 20; x <= C + 20; x++) { cell(x, y, wi, PH, 1); water[at(x, y)] = 0; }
    for (let i = 0; i < 9; i++) for (const yy of [py0, py1]) columns.push({ x: (C - 19 + i * 4.75) * CELL, z: (yy + 0.5) * CELL, y: PH, h: 6, r: 0.4, style: 'ionic', work: wi });
    rspot(C - 2, py1 - 4, 'npc_hermes', 'olympus'); for (let k = 0; k < 3; k++) rspot(C + 6 + k * 3, py1 - 4, 'stall', 'olympus');
    rspot(C + 10, py1 - 6, 'wager', 'olympus');
    rspot(C - 8, py1 - 6, 'spring', 'olympus');
    rspot(C + 2, py1 - 6, 'apple', 'olympus');
    rspot(C - 14, py1 - 4, 'apollo_bow', 'olympus');
    rspot(C - 17, py1 - 2, 'talaria', 'olympus');
    rzone('olympus', C - 18, py0 + 1, C + 18, py1 - 1);
    // the summit: the hall of the gods, highest of all
    const sm = { x0: C - 12, y0: O.y0 + 1, x1: C + 12, y1: O.y0 + 10, h: SUMMIT_H };
    for (let y = sm.y0; y <= sm.y1; y++) for (let x = sm.x0; x <= sm.x1; x++) { cell(x, y, wi, SUMMIT_H, 1); water[at(x, y)] = 0; }
    { const xs = [], zs = [];
      for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) { if (i && i !== 11 && j && j !== 3) continue; const wx = (sm.x0 + 1 + i * 2.05) * CELL, wz = (sm.y0 + 1 + j * 2.6) * CELL; columns.push({ x: wx, z: wz, y: SUMMIT_H, h: 7, r: 0.45, style: 'ionic', work: wi }); xs.push(wx); zs.push(wz); }
      peristyles.push({ minx: Math.min(...xs) - 1, maxx: Math.max(...xs) + 1, minz: Math.min(...zs) - 1, maxz: Math.max(...zs) + 1, top: SUMMIT_H + 7, work: wi, along: 'x' }); }
    for (let k = 0; k < 4; k++) rspot(C - 5 + k * 3, sm.y0 + 5, 'jar', 'olympus');
    rspot(C + 8, sm.y0 + 3, 'aspis', 'olympus');   // Hephaestus' house is on Olympus: the shield lies by his anvil
    furniture.summit = sm;
    // islands: discs over the chasm, rising the farther north they lie (the summit is kept clear of them)
    const isl = [], hOf = (cy) => PH + 3 + (py0 - cy) * 1.0;
    for (let t = 0; t < 300 && isl.length < 16; t++) {
      const cx = O.x0 + 8 + rng.int(O.x1 - O.x0 - 16), cy = O.y0 + 6 + rng.int(py0 - 14 - (O.y0 + 6)), r = 3 + rng.int(4);
      if (isl.some((q) => Math.hypot(q.cx - cx, q.cy - cy) < q.r + r + 5)) continue;
      if (Math.abs(cx - C) < 12 + r + 4 && cy < sm.y1 + r + 4) continue;
      isl.push({ cx, cy, r, h: Math.round(hOf(cy) + rng.int(5)) });
    }
    isl.sort((a, b) => Math.abs(a.cx - C) - Math.abs(b.cx - C));
    for (const q of isl) for (let y = q.cy - q.r; y <= q.cy + q.r; y++) for (let x = q.cx - q.r; x <= q.cx + q.r; x++) if ((x - q.cx) ** 2 + (y - q.cy) ** 2 <= q.r * q.r) { cell(x, y, wi, q.h, 1); water[at(x, y)] = 0; }
    const ramp = (ax, ay, ah, bx, by, bh) => {
      const n = Math.max(1, Math.abs(bx - ax), Math.abs(by - ay));
      for (let i = 0; i <= n; i++) { const x = Math.round(ax + (bx - ax) * i / n), y = Math.round(ay + (by - ay) * i / n), h = ah + (bh - ah) * i / n; for (const [dx, dy] of [[0, 0], [1, 0], [0, 1]]) if (inb(x + dx, y + dy) && water[at(x + dx, y + dy)] === 4) { cell(x + dx, y + dy, wi, h, 1); water[at(x + dx, y + dy)] = 0; } }
    };
    let prev = { cx: C, cy: py0, h: PH };
    isl.forEach((q, k) => { if (k % 5 === 4) return; ramp(prev.cx, prev.cy, prev.h, q.cx, q.cy, q.h); if (k % 2 === 0) prev = q; q.walk = true; });
    // a walk to the summit: from the highest island that has a ramp, a long ramp up to the hall's steps
    { const top = isl.filter((q) => q.walk).sort((a, b) => b.h - a.h)[0] || { cx: C, cy: py0, h: PH };
      ramp(top.cx, top.cy, top.h, Math.max(sm.x0, Math.min(sm.x1, top.cx)), sm.y1, SUMMIT_H); }
    const far = isl.slice().sort((a, b) => a.cx - b.cx);
    rspot(far[0].cx, far[0].cy, 'boss_medusa', 'olympus'); rspot(far[far.length - 1].cx, far[far.length - 1].cy, 'boss', 'olympus');
    const fly = isl.filter((q) => !q.walk);
    for (const [k, what] of ['mirror_shield', 'strongbox_piece', 'gorgoneion', 'wreath'].entries()) { const q = fly[k % Math.max(1, fly.length)] || isl[k]; rspot(q.cx + (k > 1 ? 1 : 0), q.cy, what, 'olympus'); }
    if (isl.length > 1) rspot(isl[1].cx, isl[1].cy, 'herm', 'olympus');
    if (isl.length > 2) rspot(isl[isl.length - 2].cx, isl[isl.length - 2].cy, 'herm', 'olympus');
    if (isl.length > 2) rspot(isl[2].cx + 1, isl[2].cy, 'lair', 'olympus');
    if (isl.length > 5) rspot(isl[5].cx + 1, isl[5].cy, 'lair', 'olympus');
    if (isl.length) { const peg = isl[Math.min(3, isl.length - 1)]; rspot(peg.cx, peg.cy + 1, 'pegasus', 'olympus'); }
    if (isl.length > 4) rspot(isl[4].cx - 1, isl[4].cy, 'talaria', 'olympus');
    for (const q of isl) rzone('olympus', q.cx - q.r + 1, q.cy - q.r + 1, q.cx + q.r - 1, q.cy + q.r - 1);
    // Six further discs blended into whatever chasm the pack left (v1.38, Grok): their own stream, the pack untouched
    const held = isl.slice(), extra = [];
    const skyRng = makeRng((seed + 0x51A7) >>> 0);
    const crowded = (cx, cy, r) => held.concat(extra).some((q) => Math.hypot(q.cx - cx, q.cy - cy) < q.r + r + 5) || (Math.abs(cx - C) < 12 + r + 4 && cy < sm.y1 + r + 4);
    const openDisc = (cx, cy, r) => {
      for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 > r * r) continue;
        if (x < O.x0 || x > O.x1 || y < O.y0 || y > O.y1) return false;
        if (water[at(x, y)] !== 4) return false;
      }
      return true;
    };
    const offer = (cx, cy, r) => {
      if (extra.length >= 6 || crowded(cx, cy, r) || !openDisc(cx, cy, r)) return false;
      extra.push({ cx, cy, r, h: Math.round(hOf(cy) + skyRng.int(5)) });
      return true;
    };
    for (let t = 0; t < 300 && extra.length < 6; t++) offer(O.x0 + 8 + skyRng.int(O.x1 - O.x0 - 16), O.y0 + 6 + skyRng.int(py0 - 14 - (O.y0 + 6)), 3 + skyRng.int(4));
    for (let r = 4; r >= 2 && extra.length < 6; r--) {
      const step = r === 2 ? 2 : 3;
      for (let cy = O.y0 + 6; cy <= py0 - 8 && extra.length < 6; cy += step) for (let cx = O.x0 + 8; cx <= O.x1 - 8 && extra.length < 6; cx += step) offer(cx, cy, r);
    }
    for (const q of extra) {
      for (let y = q.cy - q.r; y <= q.cy + q.r; y++) for (let x = q.cx - q.r; x <= q.cx + q.r; x++) if ((x - q.cx) ** 2 + (y - q.cy) ** 2 <= q.r * q.r) { cell(x, y, wi, q.h, 1); water[at(x, y)] = 0; }
      const px = Math.max(C - 20, Math.min(C + 20, q.cx));
      let best = { cx: px, cy: py0, h: PH, r: 0 }, bestD = Math.hypot(px - q.cx, py0 - q.cy);
      for (const p of held.concat(extra)) { if (p === q) continue; const d = Math.hypot(p.cx - q.cx, p.cy - q.cy); if (d < bestD) { bestD = d; best = p; } }
      if (bestD < best.r + q.r + 10) { ramp(best.cx, best.cy, best.h, q.cx, q.cy, q.h); q.walk = true; }
      rzone('olympus', q.cx - q.r + 1, q.cy - q.r + 1, q.cx + q.r - 1, q.cy + q.r - 1);
    }
    olympusExtra = extra.length;
    const all = held.concat(extra);
    skyIslands = all.map((q) => ({ cx: q.cx, cy: q.cy, r: q.r, h: q.h }));
    // the sky's furniture, read off the islands that exist. Clouds ferry between islands no ramp joins (each to its
    // nearest walked neighbour); a line of stones that crumble bridges one short gap; two winds throw you upward.
    const edge = (p, q) => { const d = Math.hypot(q.cx - p.cx, q.cy - p.cy) || 1, ux = (q.cx - p.cx) / d, uy = (q.cy - p.cy) / d; return [{ x: p.cx + 0.5 + ux * (p.r + 0.6), y: p.cy + 0.5 + uy * (p.r + 0.6) }, { x: q.cx + 0.5 - ux * (q.r + 0.6), y: q.cy + 0.5 - uy * (q.r + 0.6) }, d - p.r - q.r]; };
    const walkers = all.filter((q) => q.walk);
    for (const q of all.filter((q) => !q.walk).slice(0, 4)) {
      const p = walkers.slice().sort((a, b) => Math.hypot(a.cx - q.cx, a.cy - q.cy) - Math.hypot(b.cx - q.cx, b.cy - q.cy))[0];
      if (!p) continue;
      const [a, b] = edge(p, q);
      furniture.clouds.push({ ax: a.x, ay: a.y, ah: p.h, bx: b.x, by: b.y, bh: q.h, period: 7 + furniture.clouds.length * 1.5 });
    }
    { let pair = null, bestGap = 99;
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const g = edge(all[i], all[j])[2]; if (g >= 2.5 && g <= 7 && g < bestGap) { bestGap = g; pair = [all[i], all[j]]; } }
      if (pair) { const [a, b, g] = edge(pair[0], pair[1]); const n = Math.max(2, Math.round(g)); for (let k = 0; k <= n; k++) furniture.crumbles.push({ x: a.x + (b.x - a.x) * k / n, y: a.y + (b.y - a.y) * k / n, h: pair[0].h + (pair[1].h - pair[0].h) * k / n, realm: 'olympus' }); } }
    { const hi = all.slice().sort((a, b) => b.h - a.h);
      const midIsl = all.filter((q) => q.h < PH + 18).sort((a, b) => b.h - a.h)[0];
      if (midIsl) furniture.drafts.push({ x: C + 15.5, y: py0 + 2.5, h: PH, tx: midIsl.cx + 0.5, ty: midIsl.cy + 0.5, th: midIsl.h });
      if (hi[0]) furniture.drafts.push({ x: hi[0].cx + 0.5, y: hi[0].cy + 0.5 + Math.min(1, hi[0].r - 1), h: hi[0].h, tx: C + 0.5, ty: sm.y1 - 1.5, th: SUMMIT_H }); }
  }
  // THE GAMES GROUND (SOUTH): Olympia outside the Altis, at the level of the rings. The stadium of c. 350 BCE (a stade of
  // 192.27 m between its stone start lines, banks for the crowd), the palaestra (66 m square, its court ringed with
  // columns), and the hippodrome the Alpheios washed away, re-told from Pausanias 6.20.10-19: a starting gate shaped
  // like a ship's prow, a low spine down the middle, a turning post at each end, and at the far turn the
  // Taraxippos, the altar where horses panic for no reason anyone can see. The sacred truce holds here: no beasts.
  {
    const G2 = REALMS.agon, wi = claim('agon', 9);
    for (let y = G2.y0; y <= G2.y1; y++) for (let x = G2.x0; x <= G2.x1; x++) cell(x, y, wi, 0, 1);
    gateTo(wi, 9, C, C + RINGS[5].d1 - 1, C, G2.y0 - 1);
    // the stadium: track 77 cells, 11 wide; banks rise on the long sides and at the east end
    const tx0 = C - 38, tx1 = C + 38, ty0 = G2.y0 + 10, ty1 = G2.y0 + 20;
    for (let k = 1; k <= 4; k++) {
      for (let x = tx0 - 2; x <= tx1 + 4; x++) { cell(x, ty0 - k, wi, k * 0.8, 1); cell(x, ty1 + k, wi, k * 0.8, 1); }
      for (let y = ty0 - k; y <= ty1 + k; y++) cell(tx1 + k, y, wi, k * 0.8, 1);
    }
    furniture.race = { x0: tx0 + 1.5, x1: tx1 - 0.5, y0: ty0, y1: ty1 + 1, secs: 34, start: { x: tx0 + 1.5, y: (ty0 + ty1 + 1) / 2 } };
    rspot(tx0 + 2, ty0 - 3, 'npc_keryx', 'agon');
    rspot(tx0 - 1, (ty0 + ty1) >> 1, 'herm', 'agon');
    rzone('agon', tx0, ty0 - 4, tx1, ty0 - 2);
    // the palaestra: a court with a colonnade, rooms round it, one door
    const p0x = G2.x0 + 4, p0y = G2.y0 + 2, ps = 26;
    for (let y = p0y; y < p0y + ps; y++) for (let x = p0x; x < p0x + ps; x++) if (y === p0y || y === p0y + ps - 1 || x === p0x || x === p0x + ps - 1) kind[at(x, y)] = K.WALL;
    for (let y = p0y + 1; y < p0y + 5; y++) for (let x = p0x + 1; x < p0x + ps - 1; x++) sky[at(x, y)] = 0;   // the north rooms, roofed
    for (let x = p0x + 4; x < p0x + ps - 4; x += 4) kind[at(x, p0y + 5)] = K.WALL;
    kind[at(p0x + (ps >> 1), p0y + ps - 1)] = K.DOOR;
    { const xs = [], zs = []; for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) { if (i && i !== 7 && j && j !== 5) continue; const wx = (p0x + 4.5 + i * 2.4) * CELL, wz = (p0y + 8 + j * 2.6) * CELL; columns.push({ x: wx, z: wz, y: 0, h: 5.4, r: 0.38, style: 'doric', work: wi }); xs.push(wx); zs.push(wz); }
      peristyles.push({ minx: Math.min(...xs) - 0.8, maxx: Math.max(...xs) + 0.8, minz: Math.min(...zs) - 0.8, maxz: Math.max(...zs) + 0.8, top: 5.9, work: wi, along: 'x' }); }
    rspot(p0x + 13, p0y + 15, 'himantes', 'agon'); rspot(p0x + 6, p0y + 20, 'javelins', 'agon'); rspot(p0x + 20, p0y + 20, 'spring', 'agon');
    rzone('agon', p0x + 2, p0y + 7, p0x + ps - 3, p0y + ps - 3);
    // the hippodrome: an oval course round a low spine, the starting gate at the west, the Taraxippos at the east turn
    const hy0 = G2.y0 + 30, hy1 = G2.y1 - 4, hx0 = G2.x0 + 8, hx1 = G2.x1 - 8, hm = (hy0 + hy1) >> 1;
    for (let x = hx0 + 22; x <= hx1 - 22; x++) kind[at(x, hm)] = K.WALL;
    for (let y = hy0; y <= hy1; y++) { kind[at(hx0 - 1, y)] = K.WALL; kind[at(hx1 + 1, y)] = K.WALL; }
    for (let x = hx0 - 1; x <= hx1 + 1; x++) { kind[at(x, hy0 - 1)] = K.WALL; kind[at(x, hy1 + 1)] = K.WALL; }
    kind[at((hx0 + hx1) >> 1, hy0 - 1)] = K.DOOR;
    for (const x of [hx0 + 20, hx1 - 20]) columns.push({ x: (x + 0.5) * CELL, z: (hm + 0.5) * CELL, y: 0, h: 4.2, r: 0.5, style: 'doric', work: wi });
    rspot(hx0 + 4, hm - 6, 'chariot', 'agon'); rspot(hx0 + 4, hm + 6, 'trough', 'agon');
    furniture.hippo = { x0: hx0 + 20, x1: hx1 - 20, y: hm, ymin: hy0, ymax: hy1, startX: hx0 + 10, laps: 2, secs: 80 };
    furniture.taraxippos = { x: hx1 - 18.5, y: hm - 5.5, r: 4.5 };
    rzone('agon', G2.x0 + 34, G2.y0 + 1, tx0 - 4, G2.y0 + 8);
    // the Alpheios along the south edge (it took the hippodrome), and its bank down to Okeanos
    for (let y = G2.y1 + 1; y <= G2.y1 + 4; y++) for (let x = G2.x0 - 10; x <= G2.x1 + 10; x++) { cell(x, y, wi, -1.2, 1); water[at(x, y)] = 2; ring[at(x, y)] = 9; }
    for (let y = G2.y1 + 5; y < N - OKEANOS_W; y++) for (let x = G2.x0 - 10; x <= G2.x1 + 10; x++) { cell(x, y, wi, -0.6, 1); ring[at(x, y)] = 9; }
  }
  // ── one walk: every floor pocket a template sealed (a tumulus, a round house, the tower) is breached outward,
  //    toward its ring road, until the whole world is reachable from the start (doors and locks count as open) ──
  const passable = (k) => k === K.FLOOR || k === K.DOOR || k === K.LOCK;
  for (let pass = 0; pass < 8; pass++) {
    const seen = new Uint8Array(N * N), q = [at(Math.floor(start.x), Math.floor(start.y))];
    seen[q[0]] = 1;
    while (q.length) { const i = q.pop(), x = i % N, y = (i / N) | 0; for (const j of [i + 1, i - 1, i + N, i - N]) { const X = j % N, Y = (j / N) | 0; if (Math.abs(X - x) + Math.abs(Y - y) !== 1 || seen[j] || !passable(kind[j])) continue; seen[j] = 1; q.push(j); } }
    const done = new Uint8Array(N * N);
    let breached = 0;
    for (let i = 0; i < N * N; i++) {
      if (kind[i] !== K.FLOOR || seen[i] || done[i]) continue;
      const reg = [i]; done[i] = 1;
      for (let k = 0; k < reg.length; k++) { const c = reg[k]; for (const j of [c + 1, c - 1, c + N, c - N]) if (j >= 0 && j < N * N && !done[j] && passable(kind[j]) && !seen[j]) { done[j] = 1; reg.push(j); } }
      let x = i % N, y = (i / N) | 0, h = floorH[i];
      const dx = x - C, dy = y - C, sx = Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : 0, sy = sx ? 0 : Math.sign(dy) || 1;
      for (let step = 0; step < 40; step++) {
        x += sx; y += sy;
        if (!inb(x, y)) break;
        const j = at(x, y);
        if (seen[j]) break;
        if (!passable(kind[j])) { kind[j] = K.FLOOR; floorH[j] = h; sky[j] = 1; } else h = floorH[j];
      }
      breached++;
    }
    if (!breached) break;
  }
  const reach = new Uint8Array(N * N);
  { const q = [at(Math.floor(start.x), Math.floor(start.y))]; reach[q[0]] = 1;
    while (q.length) { const i = q.pop(); for (const j of [i + 1, i - 1, i + N, i - N]) { if (j < 0 || j >= N * N || reach[j] || !passable(kind[j])) continue; reach[j] = 1; q.push(j); } } }
  // v1.25: the veiled course, carved AFTER the breach so the flood cannot tunnel into it. v1.50: it moved with the
  // centre (ox = C - 90); it still sits in the east wall, between the east ring road and the march.
  const ox = C - 90;
  const veilWi = WORKS.findIndex((w) => w.id === 'anabasis');
  const veil = { seams: [], rings: [], mouths: [], pits: [], braziers: [], bridges: [], entities: [], ox };
  const vset = (x, y, k, h = 0) => {
    if (kind[at(x, y)] !== K.WALL) throw new Error('veil cell was not wall: ' + x + ',' + y);
    if (k === K.DOOR) { kind[at(x, y)] = K.DOOR; floorH[at(x, y)] = h; sky[at(x, y)] = 1; }
    else setFloor(x, y, h, 1);
    work[at(x, y)] = veilWi; ring[at(x, y)] = 7;
  };
  const vhall = (y0, y1) => { for (let y = y0; y <= y1; y++) for (let x = ox + 179; x <= ox + 182; x++) vset(x, y, K.FLOOR); };
  const vseam = (x, y, tool, period) => { vset(x, y, K.DOOR); veil.seams.push({ x, y, tool, period }); };
  vset(ox + 178, ox + 116, K.DOOR); veil.seams.push({ x: ox + 178, y: ox + 116, tool: 'hand' });
  vhall(ox + 116, ox + 121);
  vseam(ox + 180, ox + 122, 'pitch');
  vhall(ox + 123, ox + 127);
  vseam(ox + 181, ox + 128, 'diskos');
  vhall(ox + 129, ox + 132);
  for (const [x, y] of [[180, 133], [181, 133], [180, 134], [181, 134]]) { vset(ox + x, ox + y, K.FLOOR, -1.6); veil.pits.push({ x: ox + x, y: ox + y }); }
  vhall(ox + 135, ox + 138);
  veil.rings.push({ x: ox + 180, y: ox + 135 });
  vseam(ox + 180, ox + 139, 'bolt');
  vhall(ox + 140, ox + 143);
  veil.braziers.push({ x: ox + 181, y: ox + 141, opens: { x: ox + 180, y: ox + 144 } });
  vseam(ox + 180, ox + 144, 'shot');
  vhall(ox + 145, ox + 145);
  vseam(ox + 180, ox + 146, 'slab', 2.6); vseam(ox + 181, ox + 146, 'slab', 2.6);
  vhall(ox + 147, ox + 148);
  vseam(ox + 180, ox + 149, 'sprint');
  vhall(ox + 150, ox + 153);
  for (let y = ox + 200; y <= ox + 203; y++) for (let x = ox + 179; x <= ox + 181; x++) vset(x, y, K.FLOOR);
  veil.mouths.push({ ax: ox + 181, ay: ox + 118, bx: ox + 180, by: ox + 201, bvx: 0, bvy: 1, avx: 0, avy: -1 });
  const vent = (id, x, y) => veil.entities.push({ type: 'item', id, x: x + 0.5, y: y + 0.5 });
  veil.entities.push({ type: 'npc', id: 'guide', work: 'anabasis', x: ox + 180.5, y: ox + 117.5, a: Math.PI });
  vent('hook', ox + 181, ox + 119); vent('pitch', ox + 179, ox + 119); vent('delium_tube', ox + 182, ox + 120);
  vent('scry', ox + 181, ox + 125); vent('diskos_stones', ox + 179, ox + 126);
  vent('thunderbolt', ox + 181, ox + 136);
  vent('wreath', ox + 181, ox + 151); vent('plan_eye', ox + 181, ox + 202);
  // v1.50 THE SECOND WING (the north-west corner, Douglas's map): a third pair of twin mouths from the shaft's last hall.
  // The club in the first hall breaks a cracked block; the javelin in the second, thrown at a bronze shield beyond a
  // drop into the dark, lowers a bridge; then a fortress of chambers (Kid Icarus's fortresses), and at its heart,
  // Hermes' herald's staff. No beasts (the course has none). Roofless but the fortress.
  {
    const wset = (x, y, h = 0) => vset(x, y, K.FLOOR, h);
    const wroom = (x0, y0, x1, y1, h = 0) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) wset(x, y, h); };
    wroom(72, 52, 80, 60);
    veil.mouths.push({ ax: ox + 179, ay: ox + 153, bx: 76, by: 58, bvx: 0, bvy: -1, avx: 0, avy: -1 });
    vent('club', 78, 54);
    vseam(76, 51, 'club');
    wroom(66, 38, 82, 50);
    vent('akon', 74, 44); vent('javelins', 70, 44);
    const bridge = { tx: 73.5, ty: 24.5, cells: [], down: false };
    for (let y = 33; y <= 37; y++) for (let x = 62; x <= 84; x++) { wset(x, y, -4); water[at(x, y)] = 6; if (x >= 72 && x <= 75) bridge.cells.push([x, y]); }
    veil.bridges.push(bridge);
    wroom(62, 22, 84, 32);
    vset(61, 24, K.DOOR);
    for (let x = 57; x <= 60; x++) wset(x, 24);
    const wrng = makeRng((seed + 0x3E71) >>> 0), RS = 6, nc = 8, nr = 8, mx0 = 10, my0 = 10;
    const mroom = (i, j) => [mx0 + i * RS, my0 + j * RS];
    for (let j = 0; j < nr; j++) for (let i = 0; i < nc; i++) { const [x, y] = mroom(i, j); wroom(x, y, x + 4, y + 4); }
    const seenW = new Uint8Array(nc * nr), stackW = [[7, 2]]; seenW[2 * nc + 7] = 1;
    const wopen = (i, j, di, dj) => { const [x, y] = mroom(i, j); for (let k = 1; k <= 3; k++) { const cx = di ? x + (di > 0 ? 5 : -1) : x + k, cy = dj ? y + (dj > 0 ? 5 : -1) : y + k; if (kind[at(cx, cy)] === K.WALL) wset(cx, cy); } };
    while (stackW.length) {
      const [i, j] = stackW[stackW.length - 1];
      const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([di, dj]) => i + di >= 0 && j + dj >= 0 && i + di < nc && j + dj < nr && !seenW[(j + dj) * nc + i + di]);
      if (!nb.length) { stackW.pop(); continue; }
      const [di, dj] = nb[wrng.int(nb.length)];
      wopen(i, j, di, dj); seenW[(j + dj) * nc + i + di] = 1; stackW.push([i + di, j + dj]);
    }
    for (let y = my0; y < my0 + nr * RS; y++) for (let x = mx0; x < mx0 + nc * RS; x++) if (kind[at(x, y)] === K.FLOOR) sky[at(x, y)] = 0;
    vent('kerykeion', 12, 54);
  }
  // ELYSIUM, carved here (after the flood, like the course): an island in a ring of Okeanos, reached only through the gate
  // of horn in the deepest hall of Hades; quiet, a spring, ambrosia; its own gate leads home to the west road
  { const wiH = WORKS.findIndex((w) => w.id === 'hades');
    for (let y = 292; y <= 340; y++) for (let x = 14; x <= 78; x++) {
      const isle = x >= 24 && x <= 68 && y >= 300 && y <= 332;
      setFloor(x, y, isle ? 0.4 : SEA_H, 1); work[at(x, y)] = wiH; water[at(x, y)] = isle ? 0 : 5; ring[at(x, y)] = 6;
    }
    veil.entities.push({ type: 'spring', id: 'spring', work: 'hades', x: 40.5, y: 312.5, a: 0 });
    vent('ambrosia', 52, 320); vent('ambrosia', 34, 324); vent('wreath', 58, 308);
  }
  // OKEANOS: the river that rings the world (Iliad 18.607, the rim of Achilles' shield). It is the world's edge: step
  // into it and you are thrown back. Seen from the games ground's bank and from the heights of Olympus.
  const agonWi = WORKS.findIndex((w) => w.id === 'agon');
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
    if (Math.min(x, y, N - 1 - x, N - 1 - y) >= OKEANOS_W || kind[at(x, y)] !== K.WALL) continue;
    kind[at(x, y)] = K.FLOOR; floorH[at(x, y)] = SEA_H; sky[at(x, y)] = 1; water[at(x, y)] = 5; work[at(x, y)] = agonWi; ring[at(x, y)] = 9;
  }
  // THE GUTTHIUDA, last, and only into wall: a camp northwest of the rings, and a corridor east to the west road.
  {
    const R = REALMS.gutthiuda, wi = WORKS.findIndex((w) => w.id === 'gutthiuda');
    const paint = (x, y) => {
      if (!inb(x, y) || kind[at(x, y)] !== K.WALL) return;
      setFloor(x, y, 0, 1); work[at(x, y)] = wi; ring[at(x, y)] = 10; water[at(x, y)] = 0;
    };
    for (let y = R.y0; y <= R.y1; y++) for (let x = R.x0; x <= R.x1; x++) paint(x, y);
    for (let x = R.x1; x <= 92; x++) for (let y = 39; y <= 41; y++) paint(x, y);
    const q = [];
    const seed = at(90, 40);
    if (reach[seed]) q.push(seed);
    while (q.length) {
      const i = q.pop();
      for (const j of [i + 1, i - 1, i + N, i - N]) {
        if (j < 0 || j >= N * N || reach[j] || !passable(kind[j])) continue;
        reach[j] = 1; q.push(j);
      }
    }
    // the cousins' court, south of the camp: a short hall and one room, still only where the ground was wall
    const Crt = GOTHIC_COURT;
    for (let y = Crt.hy0; y <= Crt.y1; y++) for (let x = Crt.x0; x <= Crt.x1; x++) {
      const hall = x >= Crt.hx0 && x <= Crt.hx1 && y <= Crt.y0;
      const room = x >= Crt.x0 && x <= Crt.x1 && y >= Crt.y0 && y <= Crt.y1;
      if (hall || room) paint(x, y);
    }
    furniture.gothic = { marks: GOTHIC_MARKS };
  }
  // Joke pockets. Paint only into wall (never floor, water, or the Gothic camp). The suggested Olympus lip
  // (y 43..44 at x 262) is the chasm, so the Russian road meets the climb's solid floor instead. The Elvish
  // road runs south on x 308..309, then west under the veiled course, into the games ground. The flood stays
  // on cells just painted: the cousins' court is still unreached until its own open, after the draw.
  {
    const painted = [];
    const paint = (x, y, wi, rr) => {
      if (!inb(x, y) || kind[at(x, y)] !== K.WALL) return;
      if (Math.min(x, y, N - 1 - x, N - 1 - y) < OKEANOS_W) return;
      setFloor(x, y, 0, 1); work[at(x, y)] = wi; ring[at(x, y)] = rr; water[at(x, y)] = 0;
      painted.push(at(x, y));
    };
    const rus = { x0: 286, y0: 36, x1: 304, y1: 52 };
    const elv = { x0: 300, y0: 254, x1: 318, y1: 266 };
    const wiO = WORK_INDEX.olympus, wiA = WORK_INDEX.agon;
    for (let y = rus.y0; y <= rus.y1; y++) for (let x = rus.x0; x <= rus.x1; x++) paint(x, y, wiO, 8);
    for (let y = 83; y <= 84; y++) for (let x = 177; x <= 285; x++) paint(x, y, wiO, 8);
    for (let x = 284; x <= 285; x++) for (let y = 43; y <= 82; y++) paint(x, y, wiO, 8);
    for (let y = elv.y0; y <= elv.y1; y++) for (let x = elv.x0; x <= elv.x1; x++) paint(x, y, wiA, 9);
    for (let x = 308; x <= 309; x++) for (let y = 267; y <= 301; y++) paint(x, y, wiA, 9);
    for (let y = 300; y <= 301; y++) for (let x = 263; x <= 307; x++) paint(x, y, wiA, 9);
    // Drawn, not plated: the DXF self-check counts every entry of `columns`. These eight are the joke.
    const cols = [
      { x: 290 * CELL, z: 38 * CELL, y: 0.35, h: 3.4, r: 0.42, style: 'onion', work: wiO },
      { x: 300 * CELL, z: 38 * CELL, y: 0.35, h: 3.4, r: 0.42, style: 'onion', work: wiO },
      { x: 290 * CELL, z: 50 * CELL, y: 0.35, h: 3.4, r: 0.42, style: 'onion', work: wiO },
      { x: 300 * CELL, z: 50 * CELL, y: 0.35, h: 3.4, r: 0.42, style: 'onion', work: wiO },
      { x: 303 * CELL, z: 257 * CELL, y: 0, h: 5.2, r: 0.18, style: 'birch', work: wiA },
      { x: 315 * CELL, z: 257 * CELL, y: 0, h: 5.2, r: 0.18, style: 'birch', work: wiA },
      { x: 303 * CELL, z: 263 * CELL, y: 0, h: 5.2, r: 0.18, style: 'birch', work: wiA },
      { x: 315 * CELL, z: 263 * CELL, y: 0, h: 5.2, r: 0.18, style: 'birch', work: wiA },
    ];
    furniture.joke = { rus, elv, cols };
    const allow = new Set(painted);
    const flood = (sx, sy) => {
      const seed = at(sx, sy);
      if (!reach[seed]) return;
      const q = [seed];
      while (q.length) {
        const i = q.pop();
        for (const j of [i + 1, i - 1, i + N, i - N]) {
          if (j < 0 || j >= N * N || reach[j] || !allow.has(j) || !passable(kind[j])) continue;
          reach[j] = 1; q.push(j);
        }
      }
    };
    flood(178, 82);
    flood(262, 300);
  }
  const s = { N, C, CELL, kind, ring, work, floorH, tex, sky, at, columns, peristyles, props, zones, spots, secrets, locks, start, reach, water, realmSpots, gates, veil, olympusExtra, skyIslands, furniture, summit: furniture.summit, altisHerm,
    temple: { tx0, ty0, tl, tw, cx0, cx1, cy0, cy1 } };
  s.seed = seed;
  s.entities = populate(s, rng);
  for (const e of veil.entities) s.entities.push(e);
  placeSongs(s);
  // The cousins' court was painted before the draw and left unreached, so the draw did not move.
  // Open it now, and only across the quarter's own floor.
  {
    const Crt = GOTHIC_COURT, wi = WORKS.findIndex((w) => w.id === 'gutthiuda');
    const q2 = [];
    const mark = (i) => {
      if (i < 0 || i >= N * N || s.reach[i] || !passable(s.kind[i]) || s.work[i] !== wi) return;
      s.reach[i] = 1; q2.push(i);
    };
    for (let y = Crt.hy0; y <= Crt.y0; y++) for (let x = Crt.hx0; x <= Crt.hx1; x++) {
      const i = s.at(x, y);
      if (s.reach[i] || s.work[i] !== wi || !passable(s.kind[i])) continue;
      for (const j of [i + 1, i - 1, i + N, i - N]) {
        if (j >= 0 && j < N * N && s.reach[j] && passable(s.kind[j])) { mark(i); break; }
      }
    }
    while (q2.length) { const i = q2.pop(); mark(i + 1); mark(i - 1); mark(i + N); mark(i - N); }
  }
  {
    const put = (type, id, work, x, y) => {
      const ix = Math.floor(x), iy = Math.floor(y), i = s.at(ix, iy);
      if (s.kind[i] !== K.FLOOR || !s.reach[i]) return;
      s.entities.push({ type, id, work, x, y, a: 0 });
    };
    put('npc', 'rus_host', 'joke_rus', 302.5, 44.5);
    put('foe', 'rus_boar', 'joke_rus', 288.5, 46.5);
    put('foe', 'rus_wolf', 'joke_rus', 288.5, 41.5);
    put('npc', 'elv_host', 'joke_elv', 309.5, 256.5);
    put('foe', 'elv_hind', 'joke_elv', 306.5, 264.5);
    put('foe', 'elv_bird', 'joke_elv', 311.5, 264.5);
  }
  return s;
}

// The sung pieces, on their own stream at the end of the draw (the locks do not move). Seikilos' stele stands
// in Olympia, for Euterpe. Its base is at the Mausoleum (Tralles is in that country). The Athenians rehearse
// the Pythaïs paean in the Parthenon; four stones of the hymn are scattered, and each one restores a stretch.
function placeSongs(s) {
  const lr = makeRng(((s.seed || 404) + 0x50F6) >>> 0);
  const ok = (x, y) => x >= 1 && y >= 1 && x < s.N - 1 && y < s.N - 1 && s.kind[s.at(x, y)] === K.FLOOR && s.reach[s.at(x, y)];
  const taken = new Set();
  const spot = (wid) => {
    const z = (s.zones || []).filter((q) => q.wi === WORK_INDEX[wid]);
    for (let t = 0; t < 400 && z.length; t++) {
      const q = z[lr.int(z.length)], [[x0, y0], [x1, y1]] = q.cells;
      const x = Math.min(x0, x1) + lr.int(Math.abs(x1 - x0) + 1), y = Math.min(y0, y1) + lr.int(Math.abs(y1 - y0) + 1);
      const tag = x + ',' + y;
      if (ok(x, y) && !taken.has(tag)) { taken.add(tag); return [x + 0.5, y + 0.5]; }
    }
    return null;
  };
  const marks = [];
  const stele = spot('olympia');
  if (stele) marks.push({ id: 'stele', x: stele[0], y: stele[1] });
  const choir = spot('parthenon');
  if (choir) marks.push({ id: 'choir', x: choir[0], y: choir[1] });
  const base = spot('mausoleum');
  if (base) s.entities.push({ type: 'item', id: 'stele_base', work: 'mausoleum', x: base[0], y: base[1] });
  for (const wid of ['parthenon', 'bassae', 'pergamon', 'olympia']) {
    const p = spot(wid);
    if (p) s.entities.push({ type: 'item', id: 'hymn_stone', work: wid, x: p[0], y: p[1] });
  }
  // ask 60, after the draws above so those cells do not move. Four pieces to a hymn.
  const lim = spot('bassae');
  if (lim) marks.push({ id: 'limenios', x: lim[0], y: lim[1] });
  const nik = spot('knossos');
  if (nik) marks.push({ id: 'nikkal', x: nik[0], y: nik[1] });
  const sm = s.summit;
  if (sm) marks.push({ id: 'sun', x: (sm.x0 + sm.x1) / 2, y: sm.y0 + 2.5 });
  for (const wid of ['parthenon', 'olympia', 'pergamon', 'mausoleum']) {
    const p = spot(wid);
    if (p) s.entities.push({ type: 'item', id: 'limenios_slip', work: wid, x: p[0], y: p[1] });
  }
  for (const wid of ['olympus', 'parthenon', 'olympia', 'knossos']) {
    const p = spot(wid);
    if (p) s.entities.push({ type: 'item', id: 'sun_slip', work: wid, x: p[0], y: p[1] });
  }
  for (const wid of ['knossos', 'knossos', 'nineveh', 'babylon']) {
    const p = spot(wid);
    if (p) s.entities.push({ type: 'item', id: 'nikkal_slip', work: wid, x: p[0], y: p[1] });
  }
  s.furniture.songs = marks;
}

// ── every work's measured plan, in its side frame (u along, v outward). Dimensions in the comments are the
//    excavated ones (docs/papers); one cell = 2.5 m. Every template leaves its front (v = T-1) for S.front(). ──
function templates() {
  const mid = (S) => S.L >> 1;
  const temple = (S, len, wid, nl, nw, colH, style, rad, opts = {}) => {   // a peristyle temple on a crepidoma
    const m = mid(S), u0 = m - (len >> 1), u1 = u0 + len - 1, v0 = 2, v1 = v0 + wid - 1;
    S.open(u0 - 1, v0 - 1, u1 + 1, v1 + 1, 0, 1); S.open(u0, v0, u1, v1, 1.2, 1);
    S.wall(u0 + 3, v0 + 2, u1 - 3, v0 + 2); S.wall(u0 + 3, v1 - 2, u1 - 3, v1 - 2); S.wall(u0 + 3, v0 + 2, u0 + 3, v1 - 2); S.wall(u1 - 3, v0 + 2, u1 - 3, v1 - 2);
    S.roof(u0 + 4, v0 + 3, u1 - 4, v1 - 3); S.door(u1 - 3, (v0 + v1) >> 1);
    S.peristyle(u0 + 0.5, v0 + 0.5, u1 + 0.5, v1 + 0.5, nl, nw, colH, style, rad, 1.2, opts);
    S.open(u1 + 2, ((v0 + v1) >> 1) - 1, u1 + 2, S.T - 1, 0, 1);
    return { u0, u1, v0, v1 };
  };
  return {
    generic(S) { S.open(2, 1, S.L - 3, S.T - 2, 0, 1); },
    // Bassae: 6 x 15 Doric, 38.3 x 14.5 m; the frieze ran INSIDE the cella (centaurs and Amazons)
    bassae(S) { const t = temple(S, 15, 6, 15, 6, 6.0, 'doric', 0.42); S.prop((t.u0 + t.u1) / 2, (t.v0 + t.v1) / 2 + 0.5, 'apollo', 3, 1.2); S.spot(t.u0 + 5, t.v0 + 3, 'medallion'); },
    // Parthenon: 8 x 17 Doric, 69.5 x 30.9 m; Athena Parthenos in the cella
    parthenon(S) { const t = temple(S, 28, 12, 17, 8, 10.4, 'doric', 0.78, { metopes: 'parthenon_metopes', pediments: ['parthenon_east', 'parthenon_west'] }); S.prop(t.u0 + 7, (t.v0 + t.v1) / 2 + 0.5, 'athena_parthenos', 11, 1.2); S.spot(t.u1 - 6, t.v0 + 4, 'key'); S.spot(t.u0 + 10, t.v1 - 4, 'medallion'); },
    // Mausoleum: podium 38 x 32 m, 36 Ionic columns, a stepped pyramid and quadriga on top
    mausoleum(S) {
      const m = mid(S), u0 = m - 7, u1 = m + 7, v0 = 2, v1 = 9;
      S.open(u0 - 2, v0 - 1, u1 + 2, v1 + 1, 0, 1); S.wall(u0, v0, u1, v1);
      S.peristyle(u0 + 1, v0 + 0.5, u1, v1 + 0.5, 11, 9, 6.5, 'ionic', 0.4, 4.0);
      S.prop(m + 0.5, v1 + 1.6, 'mausoleum_lion', 2.2); S.prop(m - 3.5, v1 + 1.6, 'mausoleum_lion', 2.2); S.prop(m + 0.5, (v0 + v1) / 2, 'quadriga', 6, 13);
      S.spot(u0 - 1, v1 + 1, 'medallion');
    },
    // Persepolis, Apadana: 60 x 60 m hall of 6 x 6 columns (19 m tall), porticoes of 2 x 6, the relief stair
    persepolis(S) {
      const m = mid(S), u0 = m - 12, u1 = m + 11, v0 = 1, v1 = Math.min(S.T - 3, 9);
      S.open(u0 - 2, v0, u1 + 2, v1 + 1, 2.0, 1); S.grid(u0 + 2, v0 + 1, u1 - 1, v1 - 1, 6, 4, 18.5, 'persian', 0.38, 2.0);
      S.open(u0 - 2, v1 + 1, u1 + 2, v1 + 1, 1.0, 1); S.wall(u0 - 3, v0, u0 - 3, v1); S.wall(u1 + 3, v0, u1 + 3, v1);
      S.prop(m - 6, v1 + 1.2, 'apadana_relief', 3.5); S.prop(m + 6, v1 + 1.2, 'apadana_relief', 3.5); S.spot(m, v0 + 2, 'key'); S.spot(u0, v1, 'medallion');
    },
    // Cerveteri, Banditaccia: round tumuli on the Via degli Inferi, each with a dromos into chamber tombs
    cerveteri(S, rng) {
      S.open(0, S.T - 4, S.L - 1, S.T - 3, 0, 1);
      for (let i = 0; i < 4; i++) {
        const cu = 10 + i * ((S.L - 20) / 3), cv = (S.T - 5) / 2, rad = 3.6 + (i % 2);
        S.disc(cu, cv, rad + 1, 0, 1); S.circleWall(cu, cv, rad + 0.2); S.open(Math.round(cu) - 2, Math.round(cv) - 1, Math.round(cu) + 2, Math.round(cv) + 1, -0.6, 0);
        S.open(Math.round(cu), Math.round(cv) + 2, Math.round(cu), S.T - 4, -0.3, 0);
        if (i === 1) { S.prop(cu, cv, 'tomb_reliefs', 2.4, -0.6); S.spot(cu - 1, cv, 'medallion'); }
        if (i === 2) S.prop(cu, cv, 'sarcophagus_spouses', 2.2, -0.6);
      }
    },
    // Babylon: the Ishtar Gate (two towers, a deep passage) and the Processional Way, walled in lion bricks
    babylon(S) {
      const m = mid(S);
      S.open(4, 4, S.L - 5, 6, 0, 1); S.wall(4, 3, S.L - 5, 3); S.wall(4, 7, S.L - 5, 7);
      S.open(m - 1, 1, m + 1, S.T - 1, 0, 0); S.wall(m - 4, 1, m - 2, S.T - 2); S.wall(m + 2, 1, m + 4, S.T - 2);
      S.open(m - 1, 4, m + 1, 6, 0, 1); S.prop(m - 6, 5, 'ishtar_lion', 2, 0); S.prop(m + 6, 5, 'ishtar_lion', 2, 0); S.prop(m, 1.5, 'sirrush_bricks', 3, 0);
      S.spot(10, 5, 'medallion');
    },
    // Pergamon: the podium wrapped in the Gigantomachy, the great west stair, the Telephos court on top
    pergamon(S) {
      const m = mid(S), u0 = m - 7, u1 = m + 7, v0 = 1, v1 = 8;
      S.open(u0 - 3, v0, u1 + 3, S.T - 1, 0, 1); S.wall(u0, v0, u1, v1);
      for (let i = 0; i < 5; i++) S.open(m - 2, v1 + 1 + i, m + 2, v1 + 1 + i, 2.4 - i * 0.5, 1);
      S.open(u0 + 2, v0 + 1, u1 - 2, v1 - 1, 2.6, 1); S.wall(u0 + 3, v0 + 2, u1 - 3, v0 + 2);
      S.peristyle(u0 + 1.5, v0 + 1.5, u1 - 0.5, v1 - 0.5, 10, 5, 3.9, 'ionic', 0.25, 2.6);
      S.spot(u0 - 2, v1, 'medallion');
    },
    // Nineveh: two relief galleries (Room C) and rooms off them; the lion garden court
    nineveh(S, rng) {
      S.open(2, 2, S.L - 3, 3, 0, 0); S.open(2, 6, S.L - 3, 7, 0, 0);
      for (let u = 6; u < S.L - 6; u += 9) { S.open(u, 4, u, 5, 0, 0); S.door(u, 4); const w = 2 + rng.int(3); S.open(u + 2, 0, u + 2 + w, 1, 0, 0); }
      S.open((S.L >> 1) - 5, 8, (S.L >> 1) + 5, S.T - 2, 0, 1); S.prop(S.L >> 1, 9, 'lion_garden', 3);
      S.spot((S.L >> 1) + 3, 9.5, 'medallion');
    },
    // Numantia: a hill town of narrow parallel streets and small houses, a double wall, one gate
    numantia(S, rng) {
      S.open(1, 1, S.L - 2, S.T - 2, 0.5, 1);
      for (let v = 2; v < S.T - 3; v += 3) for (let u = 3; u < S.L - 3; u += 4) { S.wall(u, v, u + 2, v); S.wall(u, v + 1, u, v + 1); S.roof(u + 1, v + 1, u + 2, v + 1); if (rng.float() < 0.5) S.prop(u + 1.5, v + 1.5, 'celtiberian_pot', 0.8); }
      S.wall(0, 0, S.L - 1, 0); S.spot(S.L - 8, 2, 'key'); S.spot(8, S.T - 4, 'medallion');
    },
    // Khorsabad: a lamassu gateway into a court, the throne room beyond, relief corridors
    khorsabad(S) {
      const m = mid(S);
      S.open(m - 9, 1, m + 9, 3, 0, 0); S.open(m - 6, 4, m + 6, 7, 0, 1); S.open(m - 1, 8, m + 1, S.T - 1, 0, 0);
      S.prop(m - 2.2, 8.5, 'lamassu_gate', 4.2); S.prop(m + 3.2, 8.5, 'lamassu_gate', 4.2); S.prop(m, 1.5, 'sargon_throne', 3);
      S.spot(m + 4, 5, 'medallion');
    },
    // Chysauster: oval courtyard houses on a street (stone walls, rooms round an open court)
    chysauster(S) {
      S.open(0, S.T - 4, S.L - 1, S.T - 3, 0, 1);
      for (let i = 0; i < 5; i++) { const cu = 7 + i * ((S.L - 14) / 4), cv = (S.T - 5) / 2; S.disc(cu, cv, 3.2, 0, 1); S.circleWall(cu, cv, 3.2); S.open(Math.round(cu), Math.round(cv) + 3, Math.round(cu), S.T - 4, 0, 1);
        S.wall(Math.round(cu) - 3, Math.round(cv) - 1, Math.round(cu) - 2, Math.round(cv) - 1); S.roof(Math.round(cu) - 3, Math.round(cv) - 3, Math.round(cu) - 1, Math.round(cv) - 2); }
      S.prop(S.L / 2, 2, 'rillaton_cup', 1); S.spot(S.L / 2 + 6, 2, 'medallion');
    },
    // Kizil: a cliff of rock-cut central-pillar caves (vestibule, ambulatory round a solid pillar, painted)
    kizil(S) {
      S.wall(0, 0, S.L - 1, S.T - 4); S.open(0, S.T - 4, S.L - 1, S.T - 3, 0, 1);
      for (let u = 4; u < S.L - 8; u += 10) { S.open(u + 1, S.T - 6, u + 3, S.T - 5, 0, 0); S.open(u, 1, u + 4, S.T - 7, 0, 0); S.wall(u + 1, 3, u + 3, S.T - 9); S.prop(u + 2, S.T - 6, 'tocharian_donors', 2.4); }
      S.spot(6, S.T - 6, 'medallion');
    },
    // Knossos: the central court (c. 50 x 25 m), west magazines, the throne room, a labyrinth of rooms
    knossos(S, rng) {
      const m = mid(S);
      S.open(m - 10, 2, m + 10, 7, 0, 1);
      for (let u = 2; u < m - 11; u += 2) S.open(u, 1, u, S.T - 3, 0, 0);
      S.open(2, S.T - 3, m - 11, S.T - 3, 0, 0);
      for (let i = 0; i < 40; i++) { const u = m + 11 + rng.int(Math.max(1, S.L - m - 13)), v = 1 + rng.int(S.T - 3); S.open(u, v, u + rng.int(3), v, 0, 0); S.open(u, v, u, v + rng.int(3), 0, 0); }
      S.open(m + 11, 4, S.L - 3, 4, 0, 0); S.open(m - 3, 0, m - 1, 1, 0.3, 0); S.prop(m - 2, 0.6, 'griffin_throne', 2.4, 0.3);
      S.prop(m, 4.5, 'bull_leaping', 3); S.spot(S.L - 6, 4, 'key'); S.spot(m - 8, 3, 'medallion');
    },
    // Ur: the ziggurat of Ur-Nammu (base 62.5 x 43 m, three stages), its triple stair; the royal tombs
    ur(S) {
      const m = mid(S), u0 = m - 12, u1 = m + 12, v0 = 1, v1 = 9;
      S.open(u0 - 2, v0, u1 + 2, S.T - 1, 0, 1); S.open(u0, v0, u1, v1, 3.0, 1); S.open(u0 + 4, v0 + 2, u1 - 4, v1 - 2, 6.0, 1); S.open(m - 3, v0 + 3, m + 3, v1 - 3, 9.0, 1);
      for (let i = 0; i < 4; i++) S.open(m - 1, v1 + 1 + i, m + 1, v1 + 1 + i, 2.4 - i * 0.6, 1);
      S.prop(m, v0 + 4, 'ur_shrine', 3, 9.0); S.prop(u0 - 1, S.T - 3, 'standard_of_ur', 2); S.spot(u1 + 1, S.T - 3, 'medallion');
    },
    // Cashtal yn Ard: a forecourt of standing stones, then five chambers in a line under the cairn
    cashtal(S) {
      const m = mid(S);
      S.wall(m - 12, 1, m + 12, S.T - 6); S.open(m - 1, 2, m + 1, S.T - 6, 0, 0);
      for (let i = 0; i < 5; i++) { S.open(m - 2, 2 + i * 1.6 | 0, m + 2, (2 + i * 1.6 | 0), 0, 0); }
      S.open(m - 8, S.T - 5, m + 8, S.T - 3, 0, 1); S.ring(m + 0.5, S.T - 5, 7, 9, 2.6, 'standing_stone', 0.35);
      S.prop(m, 1.6, 'manx_cross', 2.4); S.spot(m + 6, S.T - 3, 'medallion');
    },
    // Jericho: the tower (8.5 m high, 9 m across) with its inner stair, the town wall, round houses
    jericho(S) {
      const m = mid(S);
      S.open(2, 1, S.L - 3, S.T - 2, 0, 1); S.wall(2, 1, S.L - 3, 1);
      S.circleWall(m + 0.5, 5.5, 1.9); S.open(m, 7, m, 8, 0, 1);
      for (let i = 0; i < 5; i++) S.prop(8 + i * ((S.L - 16) / 4), 7, 'round_house', 2.2);
      S.prop(m + 0.5, 5.5, 'jericho_tower', 8.5); S.spot(m + 4, 5, 'key'); S.spot(10, 4, 'medallion');
    },
    // Göbekli Tepe: four enclosures (A-D), circles of T-pillars with two great pillars in each centre
    gobekli(S) {
      S.open(1, 1, S.L - 2, S.T - 2, 0.4, 1);
      for (let i = 0; i < 4; i++) {
        const cu = 9 + i * ((S.L - 18) / 3), cv = (S.T - 3) / 2, rad = 3.4 + (i % 2) * 0.8;
        S.disc(cu, cv, rad + 0.5, -0.4, 1); S.ring(cu, cv, rad, 10 + 2 * (i % 2), 3.2, 'tpillar', 0.3, -0.4);
        S.col(cu - 0.7, cv, 5.5, 'tpillar', 0.35, -0.4); S.col(cu + 0.7, cv, 5.5, 'tpillar', 0.35, -0.4);
      }
      S.spot(6, 2, 'medallion');
    },
  };
}

function populate(s, rng) {
  const { kind, work, at, zones, reach } = s;
  const ents = [];
  const ok = (x, y) => x >= 0 && y >= 0 && x < N && y < N && kind[at(x, y)] === K.FLOOR && reach[at(x, y)];
  // nearest reachable floor to a template's spot (a spot can land on a column or a wall it drew)
  const snap = (fx, fy) => { const x0 = Math.floor(fx), y0 = Math.floor(fy); for (let r = 0; r < 12; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; if (ok(x0 + dx, y0 + dy)) return [x0 + dx + 0.5, y0 + dy + 0.5]; } return null; };
  const spots = s.spots.map((q) => { const p = snap(q.x, q.y); return p ? { ...q, x: p[0], y: p[1] } : null; }).filter(Boolean);
  const freeIn = (wi, tries = 300) => {
    const z = zones.filter((q) => q.wi === wi);
    for (let t = 0; t < tries && z.length; t++) {
      const q = z[rng.int(z.length)], [[x0, y0], [x1, y1]] = q.cells;
      const x = Math.min(x0, x1) + rng.int(Math.abs(x1 - x0) + 1), y = Math.min(y0, y1) + rng.int(Math.abs(y1 - y0) + 1);
      if (ok(x, y)) return [x + 0.5, y + 0.5];
    }
    return null;
  };
  const startX = C + 0.5, startY = C - RINGS[5].d1 + 1.5;
  // the realms' spots, snapped to reachable floor like the works' own; the six thunderbolt pieces are numbered in order
  const rs = (s.realmSpots || []).map((q) => { const p = snap(q.x, q.y); return p ? { ...q, x: p[0], y: p[1] } : null; }).filter(Boolean);
  let pieces = 0, jars = 0;
  for (const [wi, w] of WORKS.entries()) {
    const pool = BESTIARY.filter((b) => b.work === w.id && !b.boss && !b.special), boss = BESTIARY.find((b) => b.work === w.id && b.boss && !b.special);
    const nFoes = w.id === 'olympia' ? 18 : w.ring >= 6 ? 28 : 13;
    const at_ = (what) => rs.find((q) => q.what === what && q.wi === wi && !q.used);
    const use = (q) => { q.used = true; return [q.x, q.y]; };
    for (let i = 0; i < nFoes && pool.length; i++) { const p = freeIn(wi); if (p && Math.hypot(p[0] - startX, p[1] - startY) > 8) ents.push({ type: 'foe', id: pool[rng.int(pool.length)].id, work: w.id, x: p[0], y: p[1], a: rng.float() * 6.283 }); }
    if (boss) { const sp = at_('boss'), p = sp ? use(sp) : freeIn(wi); if (p) ents.push({ type: 'foe', id: boss.id, work: w.id, x: p[0], y: p[1], a: 0 }); }
    for (const pp of PEOPLE.filter((q) => q.work === w.id)) { const sp = at_('npc_' + pp.id), p = sp ? use(sp) : freeIn(wi); if (p) ents.push({ type: 'npc', id: pp.id, work: w.id, x: p[0], y: p[1], a: 0 }); }
    // ── the arcade layer in every work (docs/INSPIRATIONS.md) ──
    const add = (type, id, n, extra = {}) => { for (let i = 0; i < n; i++) { const p = freeIn(wi); if (p) ents.push({ type, id, work: w.id, x: p[0], y: p[1], a: 0, ...extra }); } };
    add('idol', 'idol', 1);
    if (w.id === 'olympia') { add('spring', 'spring', 1); add('item', 'apple', 1); }
    if (w.id === 'parthenon') { add('klepsydra', 'klepsydra', 1); add('item', 'bless_spread', 1); }
    if (w.id === 'bassae') { add('item', 'apollo_bow', 1); add('item', 'bless_homing', 1); }
    if (w.id === 'mausoleum') add('item', 'bless_heavy', 1);
    if (w.id === 'pergamon') add('item', 'bless_orbit', 1);
    if (w.id === 'knossos') add('item', 'thread', 1);
    if (w.id === 'knossos' || w.id === 'hades') add('net', 'net', 2);
    if (w.id === 'babylon' || w.id === 'khorsabad') { add('chains', 'chains', 1); add('fallwall', 'fallwall', 1); }
    if (w.id === 'anabasis') add('fallwall', 'fallwall', 1);
    if (w.id === 'olympus') add('pegasus', 'pegasus', 1);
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
      // herms answer by name (v1.50): the two of Hades, the two of Olympus, and the stadium's with the Altis tunnel's
      if (what === 'herm') ents.push({ type: 'herm', id: 'herm', work: w.id, x, y, a: 0, pair: { agon: 'stadium' }[w.id] || w.id });
      else if (what === 'stall' || what === 'chariot' || what === 'trough' || what === 'lair' || what === 'cairn' || what === 'klepsydra' || what === 'net' || what === 'chains' || what === 'fallwall' || what === 'spring' || what === 'wager' || what === 'pegasus' || what === 'idol') ents.push({ type: what, id: what, work: w.id, x, y, a: 0 });
      else if (what === 'jar') ents.push({ type: 'jar', id: 'jar', work: w.id, x, y, a: 0, n: jars++ });   // the jars at Zeus' door (Iliad 24.527)
      else if (what === 'ker') ents.push({ type: 'foe', id: 'ker', work: w.id, x, y, a: 0 });
      else if (what === 'captive' || what === 'captive_theseus') ents.push({ type: 'captive', id: what === 'captive' ? 'comrade' : 'theseus', work: w.id, x, y, a: 0 });
      else if (what === 'strongbox_piece') ents.push({ type: 'strongbox', id: 'strongbox', work: w.id, x, y, a: 0, piece: ++pieces });
      else if (what === 'thanatos') ents.push({ type: 'foe', id: 'thanatos', work: w.id, x, y, a: 0 });
      else if (what === 'boss_medusa') ents.push({ type: 'foe', id: 'medusa', work: w.id, x, y, a: 0 });
      else if (PICKUPS[what]) ents.push({ type: 'item', id: what, x, y });
    }
    for (const [item, n] of [['ambrosia', 1], ['nectar', 2], ['glandes', 3], ['bolts', 1], ['owl_coin', 3], ['wreath', 1], ['tripod', 1]]) for (let i = 0; i < n; i++) { const p = freeIn(wi); if (p) ents.push({ type: 'item', id: item, x: p[0], y: p[1] }); }
    // each work's own Wile E. trap first (Göbekli's rolling drum, Babylon's brick avalanche, Knossos' pits)
    const own = { gobekli: 'drum', jericho: 'drum', cashtal: 'drum', babylon: 'bricks', persepolis: 'bricks', khorsabad: 'bricks', knossos: 'pit' }[w.id] || 'capital';
    const kinds = w.id === 'knossos' ? ['pit', 'pit', 'pit', 'oil'] : [own, 'oil'];
    for (const id of kinds) { const p = freeIn(wi); if (p) ents.push({ type: 'trap', id, x: p[0], y: p[1] }); }
  }
  const put = (type, id, x, y, extra = {}) => ents.push({ type, id, x, y, a: 0, ...extra });
  put('item', 'gastraphetes', startX + 6, startY);
  // v1.50: the Altis' tunnel herm (it answers the stadium's); Zeus' bolts to refill the thunderbolt (none existed: the
  // wiring audit found it), javelins where javelins were thrown
  if (s.altisHerm) put('herm', 'herm', s.altisHerm.x, s.altisHerm.y, { work: 'olympia', pair: 'stadium' });
  { const lr = makeRng(((s.seed || 404) + 0x4B52) >>> 0), zoneIn = (wi) => { const z = zones.filter((q) => q.wi === wi); for (let t = 0; t < 300 && z.length; t++) { const q = z[lr.int(z.length)], [[x0, y0], [x1, y1]] = q.cells; const x = Math.min(x0, x1) + lr.int(Math.abs(x1 - x0) + 1), y = Math.min(y0, y1) + lr.int(Math.abs(y1 - y0) + 1); if (ok(x, y)) return [x + 0.5, y + 0.5]; } return null; };
    for (const [wid, id, n] of [['olympia', 'keraunos', 2], ['parthenon', 'keraunos', 1], ['olympus', 'keraunos', 2], ['hades', 'keraunos', 1], ['numantia', 'javelins', 2], ['olympia', 'javelins', 1]]) for (let i = 0; i < n; i++) { const p = zoneIn(WORK_INDEX[wid]); if (p) put('item', id, p[0], p[1]); } }
  put('item', 'thunderbolt', s.temple.cx1 - 2.5, C + 0.5);   // between the cella door and the last lock
  // ring keys at their work's 'key' spot; rebus medallions at each work's 'medallion' spot
  for (const [rs, glyph] of Object.entries(RING_KEYS)) {
    const r = Number(rs), sp = spots.find((q) => q.what === 'key' && WORKS[q.wi].ring === r);
    const p = sp ? [sp.x, sp.y] : freeIn(WORKS.findIndex((w) => w.ring === r));
    if (p) put('item', 'key_' + r, p[0], p[1]);
  }
  s.rebus = [];
  for (const lk of s.locks) {
    const ringWorks = WORKS.map((w, i) => [w, i]).filter(([w]) => w.ring === lk.ring);
    const glyphs = ringWorks.map(([w]) => w.sigil);
    const r = { lock: [lk.x, lk.y], key: RING_KEYS[lk.ring], glyphs, ring: lk.ring };
    s.rebus.push(r);
    for (const [w, wi] of ringWorks) {
      const sp = spots.find((q) => q.what === 'medallion' && q.wi === wi);
      const p = sp ? [sp.x, sp.y] : freeIn(wi);
      if (p) ents.push({ type: 'medallion', id: w.sigil, x: p[0], y: p[1], lock: r });
    }
  }
  // the cella lock: the four metopes, no key
  const fin = { lock: [s.temple.cx1 - 6, C], key: null, glyphs: ['bull', 'boar', 'bird', 'lion'], ring: 0 };
  s.rebus.push(fin);
  for (const g of fin.glyphs) { const p = freeIn(0); if (p) ents.push({ type: 'medallion', id: g, x: p[0], y: p[1], lock: fin }); }
  put('throne', 'zeus', s.temple.cx0 + 2.5, C + 0.5);
  return ents;
}
