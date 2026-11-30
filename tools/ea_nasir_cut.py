#!/usr/bin/env python3
# ALTARCATION: cut the Met worshipper photo to alpha by corner flood (studio-grey background).
#   python tools/ea_nasir_cut.py
# In: assets_src/ea_nasir/met_worshipper_40.156.jpg  Out: assets_src/ea_nasir/worshipper_cut.png
# The cut feeds the ARCHIVE spin GIF only (DPS Cortex spin-gif). LOOK at the result before use:
# flood cuts eat pale stone that matches the backdrop; tolerance here is conservative on purpose.
import sys
from collections import deque
from pathlib import Path
from PIL import Image
sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets_src/ea_nasir/met_worshipper_40.156.jpg"
OUT = ROOT / "assets_src/ea_nasir/worshipper_cut.png"
TOL = 15   # per-step neighbour distance (sum of channel deltas) the backdrop flood may climb

def main():
    img = Image.open(SRC).convert("RGB")
    w, h = img.size
    px = img.load()
    seeds = [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1), (w // 2, 0), (w // 2, h - 1)]
    seen = bytearray(w * h)
    q = deque(seeds)
    for x, y in seeds:
        seen[y * w + x] = 1
    # local flood: the studio backdrop is a gradient, so walk it by neighbour similarity,
    # not by distance from the corner colours (a global flood stops halfway down the grey)
    while q:
        x, y = q.popleft()
        c = px[x, y]
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and not seen[ny * w + nx]:
                n = px[nx, ny]
                if abs(n[0] - c[0]) + abs(n[1] - c[1]) + abs(n[2] - c[2]) <= TOL:
                    seen[ny * w + nx] = 1
                    q.append((nx, ny))
    # hole-fill: shadowed stone the flood leaked into is ENCLOSED by kept rim; restore its
    # original pixels. Only transparency reachable from the border stays transparent.
    reach = bytearray(w * h)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if seen[y * w + x] and not reach[y * w + x]:
                reach[y * w + x] = 1; q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if seen[y * w + x] and not reach[y * w + x]:
                reach[y * w + x] = 1; q.append((x, y))
    while q:
        x, y = q.popleft()
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and seen[ny * w + nx] and not reach[ny * w + nx]:
                reach[ny * w + nx] = 1; q.append((nx, ny))
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    op = out.load()
    n = 0
    for y in range(h):
        for x in range(w):
            if not reach[y * w + x]:
                op[x, y] = px[x, y] + (255,)
                n += 1
    bbox = out.getchannel("A").getbbox()
    if bbox:
        out = out.crop(bbox)
    out.save(OUT)
    print(f"EA CUT OK {OUT} kept {n}/{w*h} px -> {out.size}")

if __name__ == "__main__":
    main()
