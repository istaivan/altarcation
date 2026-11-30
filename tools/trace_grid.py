#!/usr/bin/env python3
"""Draw CUTS crops with a 20 x 20 tracing grid, side by side, to trace an outline by eye (tools/cutouts.py "poly").
  python tools/trace_grid.py <out.jpg> <height_px> <cut id> [<cut id> ...]
Grid labels are in twentieths of the crop; a traced point (x, y) is entered as (x / 20, y / 20)."""
import os
import sys
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cutouts import CUTS, source


def grid(cid, H):
    im, _ = source(*CUTS[cid][:3])
    w = max(1, int(im.width * H / im.height)); im = im.resize((w, H))
    d = ImageDraw.Draw(im)
    for k in range(21):
        x, y = w * k / 20, H * k / 20
        col = (255, 230, 0) if k % 5 == 0 else (255, 255, 255)
        d.line([(x, 0), (x, H)], fill=col); d.line([(0, y), (w, y)], fill=col)
        if k < 20:
            d.text((x + 1, 1), str(k), fill=(0, 255, 255)); d.text((1, y + 1), str(k), fill=(0, 255, 255))
    d.text((4, H - 12), cid, fill=(255, 60, 60))
    return im


if __name__ == "__main__":
    out, H, ids = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
    ims = [grid(c, H) for c in ids]
    sheet = Image.new("RGB", (sum(i.width for i in ims) + 6 * len(ims), H), (0, 0, 0))
    x = 0
    for i in ims:
        sheet.paste(i, (x, 0)); x += i.width + 6
    sheet.save(out, quality=90)
