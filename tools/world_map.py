#!/usr/bin/env python3
"""The whole world as one picture, to LOOK at the layout (v1.50, the Oikoumene).

  python tools/world_map.py [seed] [out.png]      -> docs/cad/oikoumene.png (one pixel block per cell)

Walls are dark; floors are coloured by height (deep blue far below, green at the rings' level, white in the sky);
water by kind (the Styx red, rivers blue, the sea and Okeanos teal, the chasm black, the dark violet); doors gold,
columns grey; every placed thing a dot (red beasts, green people, yellow pickups, white the rest).
"""
import json
import os
import subprocess
import sys

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
seed = int(sys.argv[1]) if len(sys.argv) > 1 else 404
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, "docs", "cad", "oikoumene.png")
js = ("import('" + "file:///" + ROOT.replace("\\", "/") + "/live/src/world.js').then(m => { const w = m.makeWorld(%d); "
      "process.stdout.write(JSON.stringify({ N: m.N, kind: [...w.kind], h: [...w.floorH].map(v => Math.round(v * 10) / 10), "
      "water: [...w.water], ents: w.entities.map(e => [e.type, e.x, e.y]), start: w.start })); })" % seed)
raw = subprocess.run(["node", "--input-type=module", "-e", js], capture_output=True, text=True, check=True).stdout
w = json.loads(raw)
N, S = w["N"], 4
img = Image.new("RGB", (N * S, N * S), (0, 0, 0))
d = ImageDraw.Draw(img)
WATER = {1: (190, 40, 30), 2: (60, 110, 190), 3: (40, 150, 160), 4: (5, 5, 8), 5: (30, 120, 140), 6: (70, 30, 90)}


def floor_rgb(h):
    if h < 0:
        k = max(0.0, 1 + h / 26)
        return (int(40 * k), int(60 + 90 * k), int(120 + 60 * k))
    k = min(1.0, h / 64)
    return (int(110 + 145 * k), int(150 + 105 * k), int(90 + 165 * k))


for y in range(N):
    for x in range(N):
        i = y * N + x
        k, h, wt = w["kind"][i], w["h"][i], w["water"][i]
        if k in (1, 3, 6):
            c = (28, 24, 20)
        elif k in (2, 5):
            c = (230, 190, 70)
        elif k == 4:
            c = (150, 150, 150)
        elif wt:
            c = WATER.get(wt, (255, 0, 255))
        else:
            c = floor_rgb(h)
        d.rectangle([x * S, y * S, x * S + S - 1, y * S + S - 1], fill=c)
DOT = {"foe": (220, 40, 40), "npc": (60, 220, 90), "item": (250, 220, 60)}
for t, x, y in w["ents"]:
    c = DOT.get(t, (255, 255, 255))
    d.ellipse([x * S - 2, y * S - 2, x * S + 2, y * S + 2], fill=c)
sx, sy = w["start"]["x"], w["start"]["y"]
d.ellipse([sx * S - 5, sy * S - 5, sx * S + 5, sy * S + 5], outline=(255, 255, 255), width=2)
os.makedirs(os.path.dirname(out), exist_ok=True)
img.save(out)
print("map", out, img.size)
