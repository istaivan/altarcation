#!/usr/bin/env python3
"""Numbered contact sheets of the source art, so crops are chosen by LOOKING (house rule).

  python tools/contact_sheet.py            -> docs/contact/contact-<work>.jpg + contact-<work>.txt
The number on each cell is its index in sorted(assets_src/pd/<work>/*.jpg); the .txt lists them.
"""
import glob
import os

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CELL, COLS = 170, 9


def sheet(work):
    files = sorted(glob.glob(os.path.join(ROOT, "assets_src", "pd", work, "*.jpg")))
    if not files:
        return
    rows = (len(files) + COLS - 1) // COLS
    im = Image.new("RGB", (COLS * CELL, rows * CELL), (20, 18, 16))
    d = ImageDraw.Draw(im)
    for i, f in enumerate(files):
        try:
            t = Image.open(f).convert("RGB")
        except Exception:
            continue
        t.thumbnail((CELL - 6, CELL - 6))
        x, y = (i % COLS) * CELL, (i // COLS) * CELL
        im.paste(t, (x + (CELL - t.width) // 2, y + (CELL - t.height) // 2))
        d.rectangle([x, y, x + 34, y + 20], fill=(0, 0, 0))
        d.text((x + 4, y + 4), str(i), fill=(255, 220, 90))
    out = os.path.join(ROOT, "docs", "contact")
    os.makedirs(out, exist_ok=True)
    im.save(os.path.join(out, f"contact-{work}.jpg"), quality=82)
    with open(os.path.join(out, f"contact-{work}.txt"), "w", encoding="utf-8") as fh:
        for i, f in enumerate(files):
            fh.write(f"{i}\t{os.path.basename(f)}\n")
    print(work, len(files))


if __name__ == "__main__":
    for w in ("nineveh", "pergamon", "olympia"):
        sheet(w)
