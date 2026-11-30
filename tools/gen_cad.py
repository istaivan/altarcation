#!/usr/bin/env python3
"""The CAD plate: the Temple of Zeus at Olympia (measured plan) and the whole three-ring world grid, as AutoCAD
R12 DXF (polyasset: "the drawing is the structure"), plus a PNG twin to look at.

  python tools/gen_cad.py   -> assets_src/cad/altarcation_plan.dxf, live/assets/cad/altarcation_plan.dxf, docs/cad/plan.png

Numbers: Curtius & Adler, Olympia II, Die Baudenkmaeler (Taf. VIII-XV, Heidelberg IIIF scans in docs/papers) and
Dinsmoor, The Architecture of Ancient Greece: stylobate 64.12 x 27.68 m; 6 x 13 Doric columns at 5.22 m axial
spacing; lower diameter 2.21 m; column height 10.43 m. The game's world.js uses the same numbers (TEMPLE).
Layers: STYLOBATE, PERISTYLE (circles = columns at measured centres), CELLA, WALLS_OLYMPIA, WALLS_PERGAMON,
WALLS_NINEVEH, DOORS, LOCKS, STAIR. Units: metres. One cell = 2.5 m.
NEXT (roadmap): live/src/dxf3d.js raises the temple FROM this plate at boot (load-bearing, Castle of Fortune v0.88).
"""
import json
import os
import subprocess
import sys

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CELL = 2.5
N, C = 352, 176   # v1.50: the Oikoumene (352, the rings in the middle, a realm on each quarter, Okeanos round it)
TEMPLE = {"length": 64.12, "width": 27.68, "cols": (6, 13), "spacing": 5.22, "diam": 2.21}


def world_grid():
    """Ask the game itself for its grid (node + world.js), so the plate is the world, not a copy of it."""
    js = ("import('./live/src/world.js').then(m => { const w = m.makeWorld(404); "
          "console.log(JSON.stringify({kind: Array.from(w.kind), ring: Array.from(w.ring), cols: w.columns})); });")
    out = subprocess.run(["node", "--input-type=module", "-e", js.replace("./live", "file:///" + ROOT.replace("\\", "/") + "/live")],
                         capture_output=True, text=True, cwd=ROOT)
    return json.loads(out.stdout.strip().splitlines()[-1])


class DXF:
    def __init__(self):
        self.ents = []
        self.layers = {}

    def layer(self, name, color):
        self.layers[name] = color

    def line(self, layer, x0, y0, x1, y1):
        self.ents += ["0", "LINE", "8", layer, "10", f"{x0:.3f}", "20", f"{y0:.3f}", "11", f"{x1:.3f}", "21", f"{y1:.3f}"]

    def circle(self, layer, x, y, r):
        # 0.1 mm: a .xxx5 centre (quarter cells) written at 1 mm rounds half-to-even here and half-up in dxf3d.js (2026-11-04)
        self.ents += ["0", "CIRCLE", "8", layer, "10", f"{x:.4f}", "20", f"{y:.4f}", "40", f"{r:.4f}"]

    def poly(self, layer, pts, closed=True):
        self.ents += ["0", "POLYLINE", "8", layer, "66", "1", "70", "1" if closed else "0"]
        for x, y in pts:
            self.ents += ["0", "VERTEX", "8", layer, "10", f"{x:.3f}", "20", f"{y:.3f}"]
        self.ents += ["0", "SEQEND", "8", layer]

    def write(self, path):
        out = ["0", "SECTION", "2", "HEADER", "9", "$ACADVER", "1", "AC1009", "9", "$INSUNITS", "70", "6", "0", "ENDSEC",
               "0", "SECTION", "2", "TABLES", "0", "TABLE", "2", "LAYER", "70", str(len(self.layers))]
        for name, col in self.layers.items():
            out += ["0", "LAYER", "2", name, "70", "0", "62", str(col), "6", "CONTINUOUS"]
        out += ["0", "ENDTAB", "0", "ENDSEC", "0", "SECTION", "2", "ENTITIES"] + self.ents + ["0", "ENDSEC", "0", "EOF"]
        with open(path, "w", encoding="ascii", newline="\r\n") as f:
            f.write("\n".join(out) + "\n")


def main():
    g = world_grid()
    kind, ring = g["kind"], g["ring"]
    d = DXF()
    for name, col in [("STYLOBATE", 2), ("PERISTYLE", 1), ("CELLA", 3)] + [(f"WALLS_RING{r}", c) for r, c in enumerate((7, 5, 30, 140, 90, 200, 1, 3, 5, 2))] + [("DOORS", 4), ("LOCKS", 6), ("STAIR", 8)]:
        d.layer(name, col)
    cx, cy = C * CELL + CELL / 2, C * CELL + CELL / 2
    L, W = TEMPLE["length"], TEMPLE["width"]
    d.poly("STYLOBATE", [(cx - L / 2, cy - W / 2), (cx + L / 2, cy - W / 2), (cx + L / 2, cy + W / 2), (cx - L / 2, cy + W / 2)])
    for c in g["cols"]:
        d.circle("PERISTYLE", c["x"], c["z"], TEMPLE["diam"] / 2)
    names = {r: f"WALLS_RING{r}" for r in range(10)}   # 6 Hades, 7 the march, 8 Olympus, 9 the games ground
    WALL, DOOR, PUSH, LOCK = 1, 2, 3, 5
    solid = lambda x, y: x < 0 or y < 0 or x >= N or y >= N or kind[y * N + x] in (WALL, PUSH, 6)
    for y in range(N):
        for x in range(N):
            k = kind[y * N + x]
            if solid(x, y):
                continue
            x0, y0 = x * CELL, y * CELL
            for dx, dy, seg in [(1, 0, (x0 + CELL, y0, x0 + CELL, y0 + CELL)), (-1, 0, (x0, y0, x0, y0 + CELL)), (0, 1, (x0, y0 + CELL, x0 + CELL, y0 + CELL)), (0, -1, (x0, y0, x0 + CELL, y0))]:
                if solid(x + dx, y + dy):
                    nx, ny = min(N - 1, max(0, x + dx)), min(N - 1, max(0, y + dy))
                    d.line(names[ring[ny * N + nx]], *seg)
            if k in (DOOR, LOCK):
                d.poly("DOORS" if k == DOOR else "LOCKS", [(x0 + 0.4, y0 + 0.4), (x0 + CELL - 0.4, y0 + 0.4), (x0 + CELL - 0.4, y0 + CELL - 0.4), (x0 + 0.4, y0 + CELL - 0.4)])
    for i in range(6):
        x0 = (C - 19 + i) * CELL
        d.line("STAIR", x0, (C - 3) * CELL, x0, (C + 4) * CELL)
    for p in (os.path.join(ROOT, "assets_src", "cad"), os.path.join(ROOT, "live", "assets", "cad")):
        os.makedirs(p, exist_ok=True)
        d.write(os.path.join(p, "altarcation_plan.dxf"))
    # PNG twin
    S = 2.4
    im = Image.new("RGB", (int(N * CELL * S), int(N * CELL * S)), (240, 232, 214))
    dr = ImageDraw.Draw(im)
    cols = {"WALLS_RING0": (120, 100, 70), "WALLS_RING1": (60, 80, 140), "WALLS_RING2": (150, 70, 40), "WALLS_RING3": (40, 120, 110), "WALLS_RING4": (130, 60, 140), "WALLS_RING5": (90, 90, 40), "WALLS_RING6": (110, 30, 30), "WALLS_RING7": (150, 110, 40), "WALLS_RING8": (60, 110, 170), "WALLS_RING9": (60, 140, 50), "DOORS": (40, 130, 60), "LOCKS": (170, 40, 150), "STAIR": (90, 90, 90), "PERISTYLE": (200, 30, 30), "STYLOBATE": (200, 150, 30), "CELLA": (60, 60, 60)}
    e = d.ents
    i = 0
    poly, layer = [], None
    while i < len(e):
        if e[i] == "0":
            t = e[i + 1]
            kv = {}
            j = i + 2
            while j < len(e) and e[j] != "0":
                kv[e[j]] = e[j + 1]; j += 2
            if t == "LINE":
                dr.line([float(kv["10"]) * S, float(kv["20"]) * S, float(kv["11"]) * S, float(kv["21"]) * S], fill=cols.get(kv["8"], (0, 0, 0)), width=2)
            elif t == "CIRCLE":
                r = float(kv["40"]) * S; x, y = float(kv["10"]) * S, float(kv["20"]) * S
                dr.ellipse([x - r, y - r, x + r, y + r], outline=cols["PERISTYLE"], width=2)
            elif t == "POLYLINE":
                poly, layer = [], kv["8"]
            elif t == "VERTEX":
                poly.append((float(kv["10"]) * S, float(kv["20"]) * S))
            elif t == "SEQEND" and poly:
                dr.polygon(poly, outline=cols.get(layer, (0, 0, 0)))
            i = j
        else:
            i += 1
    os.makedirs(os.path.join(ROOT, "docs", "cad"), exist_ok=True)
    im.save(os.path.join(ROOT, "docs", "cad", "plan.png"))
    print("dxf entities", d.ents.count("0") - 0, "columns", len(g["cols"]))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    main()
