"""One-off (sitting 5): write the three realms into live/src/world.js. Kept for the record."""
import os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
p = os.path.join(ROOT, "live", "src", "world.js")
s = open(p, encoding="utf-8").read()
rep = [
 ("export const N = 180, C = 90, CELL = 2.5, WALL_H = 3.6;",
  "// v0.95: the grid grew from 180 to 256 cells (the C kernel's limit); the rings keep their place round C = 90 and the\n// three REALMS fill the new ground east and south (docs/INSPIRATIONS.md)\nexport const N = 256, C = 90, CELL = 2.5, WALL_H = 3.6;"),
 ("""  { id: 'gobekli', ring: 5, side: 0, date: 'c. 9500 BCE', people: 'the hunters of the hills (no language survives)', sigil: 'fox', voice: null },
];""",
  """  { id: 'gobekli', ring: 5, side: 0, date: 'c. 9500 BCE', people: 'the hunters of the hills (no language survives)', sigil: 'fox', voice: null },
  // v0.95 THE REALMS (ring 6 Hades, 7 the march, 8 Olympus): behind time gates in the outer ring's wall. Their walls are
  // great works of their own subject: the Munich Underworld krater and the Tomb of Orcus; the Nereid Monument's battle
  // friezes (Xanthos, c. 390 BCE: Greek hoplites in Persian lands, a decade after the march); the Siphnian Treasury's gods.
  { id: 'hades', ring: 6, side: -1, date: 'myth (Underworld krater c. 330 BCE; Tomb of Orcus, 4th c. BCE)', people: 'the shades', sigil: 'cerberus', voice: 'grc' },
  { id: 'anabasis', ring: 7, side: -1, date: '401-399 BCE (Nereid Monument c. 390 BCE)', people: 'the Ten Thousand', sigil: 'hoplite', voice: 'grc' },
  { id: 'olympus', ring: 8, side: -1, date: 'myth (Siphnian Treasury c. 525 BCE; Corfu Gorgon c. 580 BCE)', people: 'the gods', sigil: 'pegasus', voice: 'grc' },
];
export const REALMS = { hades: { x0: 184, y0: 4, x1: 252, y1: 98 }, anabasis: { x0: 184, y0: 102, x1: 252, y1: 252 }, olympus: { x0: 4, y0: 184, x1: 176, y1: 252 } };
export const STYX_H = -1.2, CHASM_H = -40, SEA_H = -2.5;"""),
 ("""  const s = { N, C, CELL, kind, ring, work, floorH, tex, sky, at, columns, peristyles, props, zones, spots, secrets, locks, start, reach,""",
  """  const s = { N, C, CELL, kind, ring, work, floorH, tex, sky, at, columns, peristyles, props, zones, spots, secrets, locks, start, reach, water, realmSpots,"""),
]
for a, b in rep:
    assert s.count(a) == 1, a[:50]
    s = s.replace(a, b)
anchor = "  const start = { x: C + 0.5, y: C - RINGS[5].d1 + 1.5, angle: 0 };   // Göbekli Tepe, on the ring road, facing east\n"
realms = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "realms.js.txt"), encoding="utf-8").read()
assert s.count(anchor) == 1
s = s.replace(anchor, anchor + realms)
open(p, "w", encoding="utf-8").write(s)
print("realms written")
