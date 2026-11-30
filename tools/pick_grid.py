#!/usr/bin/env python3
"""A crop is chosen by LOOKING: draw source pictures with a labelled 10% grid, so a box can be read off as fractions.

  python tools/pick_grid.py <out.jpg> <folder>/<name-prefix> [<folder>/<name-prefix> ...]

Each picture is drawn up to 720 px wide with grid lines every 10% (labels 0-9 along the top and left edges, the
cell's top-left corner), its sheet number and its file name. Boxes go into tools/build_art.py CUTS as
(x0, y0, x1, y1) fractions of the whole picture. Up to six pictures a sheet (two columns).
"""
import os
import sys

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets_src", "pd")


def resolve(spec):
    folder, prefix = spec.split("/", 1)
    d = os.path.join(SRC, folder)
    names = sorted(f for f in os.listdir(d) if f.endswith(".jpg") and f.startswith(prefix))
    if not names:
        sys.exit(f"nothing matches {spec}")
    return [(folder, n) for n in names[:1]] if prefix.endswith(".jpg") else [(folder, names[0])]


def main():
    out, specs = sys.argv[1], sys.argv[2:]
    items = [x for s in specs for x in resolve(s)]
    tiles = []
    for i, (folder, name) in enumerate(items):
        im = Image.open(os.path.join(SRC, folder, name)).convert("RGB")
        im.thumbnail((720, 560))
        W, H = im.size
        t = Image.new("RGB", (W + 28, H + 44), (18, 18, 18))
        t.paste(im, (24, 22))
        d = ImageDraw.Draw(t)
        for k in range(11):
            x, y = 24 + W * k / 10, 22 + H * k / 10
            d.line([(x, 22), (x, 22 + H)], fill=(255, 230, 0) if k % 5 == 0 else (255, 255, 255), width=1)
            d.line([(24, y), (24 + W, y)], fill=(255, 230, 0) if k % 5 == 0 else (255, 255, 255), width=1)
            if k < 10:
                d.text((x + W / 20 - 3, 6), str(k), fill=(0, 255, 255))
                d.text((6, y + H / 20 - 5), str(k), fill=(0, 255, 255))
        d.text((26, H + 26), f"#{i} {folder}/{name[:80]}", fill=(255, 255, 255))
        tiles.append(t)
    cols = 2 if len(tiles) > 1 else 1
    rows = (len(tiles) + cols - 1) // cols
    cw, ch = max(t.width for t in tiles), max(t.height for t in tiles)
    sheet = Image.new("RGB", (cw * cols, ch * rows), (0, 0, 0))
    for i, t in enumerate(tiles):
        sheet.paste(t, ((i % cols) * cw, (i // cols) * ch))
    sheet.save(out, quality=88)
    for i, (f, n) in enumerate(items):
        print(i, f, n)


if __name__ == "__main__":
    main()
