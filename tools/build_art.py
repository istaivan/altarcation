#!/usr/bin/env python3
"""The three works, cut into the game: wall slabs, floors, creature cut-outs, rebus glyphs, faces, specials.

  python tools/build_art.py      -> live/assets/tex/** + live/assets/tex/manifest.json (+ provenance per output)
                                   docs/contact/contact-built.jpg (LOOK at it: house rule, art is checked by eye)

Every crop below was chosen by looking at docs/contact/contact-<work>.jpg (indices are into the sorted file list
of assets_src/pd/<work>/). Boxes are fractions (x0, y0, x1, y1) of the source image.
  walls    vertical windows slid across a relief (the face of a cell is taller than wide), several per photo
  normals  tangent-space normal from the photo's own luminance (polyasset `pbr`, the Sobel recipe; JS twin none:
           baked here once)
  sprites  OpenCV GrabCut inside the box; if the cut is implausible (<15% or >93% of the box) a cameo oval is
           used instead (a pop-up book can cut a cameo). Alpha feathered 1.5 px.
EXCLUDED by eye (not the art, or text on the glass): see EXCLUDE.
"""
import json
import os
import re
import shutil
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets_src", "pd")
OUT = os.path.join(ROOT, "live", "assets", "tex")

EXCLUDE = {
    "olympia": {37: "Livius logo, not a photo", 51: "1944 Swiss stamp: printed text", 17: "museum gallery, not the art", 11: "a different statue (Nikeratos)"},
    "pergamon": {1: "1941 family photograph", 6: "portrait of the excavator", 7: "portrait of the excavator", 9: "portrait of the excavator",
                 28: "Miletus market gate, not the altar", 30: "cast collection (other works)", 31: "cast collection", 32: "cast collection",
                 33: "handwritten postcard: text", 4: "tourists in front of the frieze"},
    "nineveh": {27: "Livius logo", 32: "a 19th-c. sculptor's studio, not the art", 28: "inscribed tablet: text"},
}
# ring -> [(work, index, windows)]  (ring 0 Olympia, 1 Pergamon, 2 Nineveh)
WALLS = {
    2: [("nineveh", i, 3) for i in (0, 1, 2, 4, 5, 12, 14, 21, 22, 29, 9, 26)],
    1: [("pergamon", i, 3) for i in (11, 19, 5, 13, 14, 12, 8)] + [("pergamon", 22, 2), ("pergamon", 23, 2)],
    # Olympia: stone, metopes and pediment groups only. Looked at 2026-11-03: #2 carries a tourist; the general
    # views (#3 #26 #27 #33-35 #53) put sky on a wall. Out.
    0: [("olympia", 16, 6), ("olympia", 30, 4), ("olympia", 18, 4), ("olympia", 44, 4), ("olympia", 14, 3), ("olympia", 15, 3)],
}
ASPECT = {2: 2.5 / 4.2, 1: 2.5 / 4.6, 0: 0.5}
FLOORS = {2: [("nineveh", 15, (0.05, 0.05, 0.95, 0.95))], 1: [("pergamon", 5, (0.0, 0.82, 1.0, 1.0))], 0: [("olympia", 16, (0.0, 0.0, 1.0, 1.0))]}
SPRITES = {
    "nin_lion": ("nineveh", 18, (0.01, 0.06, 0.99, 0.97)), "nin_lioness": ("nineveh", 10, (0.08, 0.18, 0.96, 0.92)),
    "nin_mastiff": ("nineveh", 31, (0.02, 0.1, 0.78, 0.98)), "nin_onager": ("nineveh", 7, (0.25, 0.04, 0.72, 0.56)),
    "nin_archer": ("nineveh", 8, (0.02, 0.0, 0.98, 1.0)), "nin_lamassu": ("nineveh", 6, (0.42, 0.0, 1.0, 1.0)),
    "nin_scribe": ("nineveh", 22, (0.04, 0.02, 0.24, 0.98)),
    "per_giant": ("pergamon", 14, (0.03, 0.03, 0.97, 0.98)), "per_griffin": ("pergamon", 5, (0.52, 0.08, 0.96, 0.92)),
    "per_hound": ("pergamon", 11, (0.0, 0.05, 0.42, 0.98)), "per_eagle": ("pergamon", 19, (0.58, 0.0, 1.0, 0.62)),
    "per_porphyrion": ("pergamon", 19, (0.42, 0.0, 1.0, 1.0)), "per_priest": ("pergamon", 12, (0.22, 0.06, 0.78, 0.99)),
    "oly_centaur": ("olympia", 41, (0.04, 0.02, 0.98, 0.98)), "oly_bull": ("olympia", 8, (0.02, 0.02, 0.98, 0.98)),
    "oly_bird": ("olympia", 49, (0.03, 0.03, 0.97, 0.97)), "oly_boar": ("olympia", 46, (0.03, 0.03, 0.97, 0.97)),
    "oly_hind": ("olympia", 7, (0.03, 0.03, 0.97, 0.97)), "oly_mare": ("olympia", 23, (0.03, 0.03, 0.97, 0.97)),
    "oly_geryon": ("olympia", 12, (0.03, 0.03, 0.97, 0.97)), "oly_phidias": ("olympia", 32, (0.05, 0.02, 0.95, 0.99)),
    "oly_judge": ("olympia", 31, (0.38, 0.0, 0.62, 1.0)),
}
GLYPHS = {
    "lion": ("nineveh", 18, (0.0, 0.12, 0.36, 0.78)), "chariot": ("nineveh", 30, (0.58, 0.3, 1.0, 1.0)), "arrow": ("nineveh", 15, (0.25, 0.15, 0.75, 0.65)),
    "eagle": ("pergamon", 19, (0.6, 0.0, 1.0, 0.5)), "snake": ("pergamon", 14, (0.25, 0.45, 0.85, 1.0)), "thunderbolt": ("olympia", 9, (0.05, 0.05, 0.95, 0.95)),
    "bull": ("olympia", 8, (0.4, 0.04, 0.96, 0.62)), "boar": ("olympia", 46, (0.1, 0.25, 0.9, 0.9)), "bird": ("olympia", 49, (0.1, 0.1, 0.9, 0.9)),
}
FACES = [("pergamon", 13, (0.12, 0.0, 0.62, 0.58)), ("olympia", 32, (0.28, 0.0, 0.78, 0.42)), ("pergamon", 8, (0.15, 0.05, 0.85, 0.95))]
SPECIAL = {
    "zeus": ("olympia", 24, (0.22, 0.06, 0.8, 0.96), "cut"), "nike": ("olympia", 39, (0.18, 0.0, 0.86, 1.0), "cut"),
    "east_pediment": ("olympia", 14, (0.0, 0.1, 1.0, 0.95), "plain"), "west_pediment": ("olympia", 15, (0.0, 0.1, 1.0, 0.95), "plain"),
}
METOPES = [("olympia", i) for i in (8, 46, 12, 7, 23, 49)]


def src_list(work):
    """Indices mean the contact sheet as it was LOOKED AT: docs/contact/contact-<work>.viewed.txt freezes it.
    (2026-11-03: a fetch still running while the sheets were drawn grew pergamon/ from 34 to 71 files and every
    index after #10 pointed at a different picture: tourists, a coin, a book page. Names, not positions.)"""
    viewed = os.path.join(ROOT, "docs", "contact", f"contact-{work}.viewed.txt")
    if os.path.exists(viewed):
        with open(viewed, encoding="utf-8") as fh:
            return [ln.rstrip("\r\n").split("\t", 1)[1] for ln in fh if "\t" in ln]
    d = os.path.join(SRC, work)
    return sorted(f for f in os.listdir(d) if f.endswith(".jpg"))


def load(work, idx):
    if idx in EXCLUDE.get(work, {}):
        raise SystemExit(f"{work}#{idx} is excluded: {EXCLUDE[work][idx]}")
    name = src_list(work)[idx]
    im = Image.open(os.path.join(SRC, work, name)).convert("RGB")
    prov = {}
    pj = os.path.join(SRC, work, name[:-4] + ".json")
    if os.path.exists(pj):
        p = json.load(open(pj, encoding="utf-8"))
        prov = {k: p.get(k) for k in ("title", "page", "license", "artist", "credit", "source")}
    prov["file"] = f"assets_src/pd/{work}/{name}"
    return im, prov


def crop(im, box):
    w, h = im.size
    return im.crop((int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h)))


def normal_map(im, strength=2.2):
    g = np.asarray(im.convert("L"), dtype=np.float32) / 255.0
    g = cv2.GaussianBlur(g, (0, 0), 1.2)
    dx = cv2.Sobel(g, cv2.CV_32F, 1, 0, ksize=3) * strength
    dy = cv2.Sobel(g, cv2.CV_32F, 0, 1, ksize=3) * strength
    n = np.dstack([-dx, -dy, np.ones_like(g)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    return Image.fromarray(((n * 0.5 + 0.5) * 255).astype(np.uint8))


def tone(im):
    """Lift museum-lit photos toward even daylight so neighbouring slabs sit together."""
    a = np.asarray(im, dtype=np.float32)
    lum = a.mean(axis=2, keepdims=True)
    a = a + (128 - lum.mean()) * 0.5
    a = (a - a.mean()) * 1.05 + a.mean()
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


FORCE_CAMEO = {"nin_archer"}   # GrabCut left a diagonal sliver of the king's bow arm (looked at 2026-11-03)


def cutout(im, force_cameo=False):
    a = np.asarray(im)
    h, w = a.shape[:2]
    if force_cameo:
        m = np.zeros((h, w), np.uint8)
        cv2.ellipse(m, (w // 2, h // 2), (int(w * 0.47), int(h * 0.47)), 0, 0, 360, 255, -1)
        rgba = im.copy(); rgba.putalpha(Image.fromarray(m).filter(ImageFilter.GaussianBlur(1.5)))
        return rgba, "cameo", 1.0
    mask = np.zeros((h, w), np.uint8)
    rect = (int(w * 0.04), int(h * 0.04), int(w * 0.92), int(h * 0.92))
    bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    method = "grabcut"
    try:
        cv2.grabCut(cv2.cvtColor(a, cv2.COLOR_RGB2BGR), mask, rect, bgd, fgd, 5, cv2.GC_INIT_WITH_RECT)
        m = np.where((mask == 1) | (mask == 3), 255, 0).astype(np.uint8)
    except cv2.error:
        m = np.zeros((h, w), np.uint8)
    frac = m.mean() / 255
    if frac < 0.15 or frac > 0.93:
        method = "cameo"
        m = np.zeros((h, w), np.uint8)
        cv2.ellipse(m, (w // 2, h // 2), (int(w * 0.47), int(h * 0.47)), 0, 0, 360, 255, -1)
    else:
        m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
        n, lab, stats, _ = cv2.connectedComponentsWithStats(m)
        if n > 1:
            big = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
            m = np.where(lab == big, 255, 0).astype(np.uint8)
    alpha = Image.fromarray(m).filter(ImageFilter.GaussianBlur(1.5))
    rgba = im.copy()
    rgba.putalpha(alpha)
    bb = alpha.getbbox()
    if bb:
        rgba = rgba.crop(bb)
    return rgba, method, round(frac, 3)


def save_jpg(im, rel, q=86):
    p = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    im.save(p, quality=q, optimize=True)
    return "assets/tex/" + rel


def save_png(im, rel):
    p = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    im.save(p, optimize=True)
    return "assets/tex/" + rel


def fit(im, maxw, maxh):
    im = im.copy()
    im.thumbnail((maxw, maxh), Image.LANCZOS)
    return im



# ── sitting 2 (v0.80): eighteen works. The first three keep their hand-picked crops above; their enrichment folders
#    and the fifteen new works are cut AUTOMATICALLY into wall slabs, then every built slab is LOOKED AT on
#    docs/contact/built-<work>.jpg and anything wrong goes into EXCLUDE_AUTO by file name (house rule kept: what
#    ships was seen). Ring index (old) -> work id for the hand-picked tables:
RING_WORK = {0: "olympia", 1: "pergamon", 2: "nineveh"}
AUTO_SRC = {
    "olympia": ["olympia_altis"], "pergamon": ["pergamon_acropolis"], "nineveh": ["nineveh_palaces"],
    "bassae": ["bassae"], "parthenon": ["parthenon"], "mausoleum": ["mausoleum"], "persepolis": ["persepolis"], "cerveteri": ["cerveteri"],
    "babylon": ["babylon"], "numantia": ["numantia"], "khorsabad": ["khorsabad"], "chysauster": ["chysauster"], "kizil": ["kizil"],
    "knossos": ["knossos"], "ur": ["ur"], "cashtal": ["cashtal"], "jericho": ["jericho"], "gobekli": ["gobekli"],
    # v0.95 the realms; "folder:prefix" borrows only the named files of another folder (the Tomb of the Reliefs at
    # Cerveteri, whose carved Cerberus and household of the dead suit the house of Hades)
    "hades": ["hades", "cerveteri:cerveteri-tomba-dei-rilievi"], "anabasis": ["anabasis"], "olympus": ["olympus"],
}
AUTO_CAP = 30            # slabs per work (itch budget: ~120 KB a slab with its normal map)
EXCLUDE_AUTO = {         # file names seen to be wrong on the built contact sheets (people, text, museum halls, maps)
    'plant-tissues-on-pillar-of-g-bekli-tepe-c8426745.jpg',   # a figure with printed labels and a scale bar: text (2026-11-03)
    'knossos-relief-of-demeter-livius.jpg',                     # Roman, not Minoan (2026-11-03)
    'fotografi-fr-n-olympia-grekland-hallwylska-museet-104600.jpg',   # looked at 2026-11-03: people, text, a plan, or human remains
    'medieval-architecture-its-origins-and-development-with-lists-of-monuments-and-bi.jpg',   # looked at 2026-11-03: people, text, a plan, or human remains
    'carn-euny-ancient-settlement-cornwall-09bb9fd1.jpg',   # looked at 2026-11-03: people, text, a plan, or human remains
    'carn-euny-ancient-settlement-cornwall-1be9a77f.jpg',   # looked at 2026-11-03: people, text, a plan, or human remains
    'a-visit-to-the-zig-1b8a0165.jpg',   # looked at 2026-11-03: people, text, a plan, or human remains
    'me-at-cashtal-yn-ard-4b6704be.jpg',   # looked at 2026-11-03: people, text, a plan, or human remains
    'a-plastered-skull-from-the-ancient-city-of-jericho-in-palestine-7000-bce-b245d8f.jpg',   # looked at 2026-11-03: people, text, a plan, or human remains
    'entrance-to-the-throne-room-at-the-ruins-of-the-minoan-knossos-palace-ce1c9085.jpg',   # looked at 2026-11-03: people, text, a plan, or human remains
}
# 2026-11-04 (sitting 3): every sheet LOOKED AT again; the real-but-unsuitable files and the reason for each live in
# docs/contact/excluded.json (written by tools/review_apply.py), and whole kinds of file are kept off the sheets by name:
# inscription slabs and tablets (they read as text), Kizil's 1912 survey photos (cave numbers painted on the rock),
# top-down aerials, maps, plans, stratigraphy diagrams, PNG stickers.
_EX = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "docs", "contact", "excluded.json")
if os.path.exists(_EX):
    EXCLUDE_AUTO |= set(json.load(open(_EX, encoding="utf-8")))
EXCLUDE_PAT = re.compile(r"^caves-\d|inscription|tablet|top-down-aerial|(^|-)map(-|\.)|floor-plan|(^|-)plan\.jpg|stratigraphy|png-sticker")
# (also 2026-11-03: Openverse's 'Tower of Jericho' returned a Manchester skyscraper, a checkpoint tower, ducks, a fountain
#  and a signboard reading 'The oldest city of the world'. Those downloads were deleted from assets_src, not excluded.)


def seen_list(work):
    """docs/contact/built-<work>.viewed.txt: the files a person LOOKED AT and kept (2026-11-03: crawls kept landing files
    between a look and a build: Manx cats, a Starbucks coffee, soldiers, software ads). No list, no automatic slabs,
    unless --unseen (which only feeds the review sheets)."""
    f = os.path.join(ROOT, "docs", "contact", f"built-{work}.viewed.txt")
    if not os.path.exists(f):
        return None
    return {ln.strip() for ln in open(f, encoding="utf-8") if ln.strip()}


def auto_walls(work, man, contacts):
    k = len(man["walls"].get(work, []))
    seen = seen_list(work)
    if seen is None and "--unseen" not in sys.argv:
        return
    for spec in AUTO_SRC.get(work, []):
        folder, _, only = spec.partition(":")
        d = os.path.join(SRC, folder)
        if not os.path.isdir(d):
            continue
        for fn in ranked(d, sorted(f for f in os.listdir(d) if f.endswith(".jpg") and f.startswith(only))):
            if k >= AUTO_CAP + (36 if work in ("olympia", "pergamon", "nineveh") else 0) or fn in EXCLUDE_AUTO or EXCLUDE_PAT.search(fn):
                continue
            if seen is not None and fn not in seen and "--unseen" not in sys.argv:
                continue
            if "--fresh" in sys.argv and seen is not None and fn in seen:   # review paging: only what nobody has looked at
                continue
            try:
                im = Image.open(os.path.join(d, fn)).convert("RGB")
            except Exception:
                continue
            if min(im.size) < 500:
                continue
            prov = {}
            pj = os.path.join(d, fn[:-4] + ".json")
            if os.path.exists(pj):
                pr = json.load(open(pj, encoding="utf-8"))
                prov = {kk: pr.get(kk) for kk in ("title", "page", "license", "artist", "credit", "source")}
            prov["file"] = f"assets_src/pd/{folder}/{fn}"
            im = tone(im)
            W, H = im.size
            ww = min(W, int(H * 0.5))
            for j in range(2 if W > ww * 1.6 else 1):
                x0 = int((W - ww) * (j + 0.5) / 2) if W > ww * 1.6 else (W - ww) // 2
                tile = im.crop((x0, 0, x0 + ww, H)).resize((320, 640), Image.LANCZOS)
                TILES.setdefault(work, []).append(tile)
                man["walls"].setdefault(work, []).append({"from": prov, "src_name": fn})
                contacts.setdefault(work, []).append((tile, fn))
                k += 1
    if work not in man["floors"] and man["walls"].get(work):
        first = man["walls"][work][0]
        im = TILES[work][0]
        fl = im.crop((0, int(im.height * 0.8), im.width, im.height)).resize((512, 512), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.2))
        man["floors"][work] = [{"file": save_jpg(fl, f"floors/{work}_0.jpg"), "from": first["from"]}]


def built_sheets(contacts):
    for work, tiles in contacts.items():
        cell, cols = 110, 10
        rows = (len(tiles) + cols - 1) // cols
        sheet = Image.new("RGB", (cols * cell, rows * (cell * 2 + 14)), (16, 14, 12))
        dr = ImageDraw.Draw(sheet)
        for i, (t, fn) in enumerate(tiles):
            x, y = (i % cols) * cell, (i // cols) * (cell * 2 + 14)
            sheet.paste(fit(t, cell - 4, cell * 2 - 4), (x + 2, y + 2))
            dr.text((x + 3, y + cell * 2), str(i), fill=(255, 220, 90))
        sheet.save(os.path.join(ROOT, "docs", "contact", f"built-{work}.jpg"), quality=78)
        with open(os.path.join(ROOT, "docs", "contact", f"built-{work}.txt"), "w", encoding="utf-8") as fh:
            for i, (_, fn) in enumerate(tiles):
                fh.write(f"{i}\t{fn}\n")


TILES = {}   # work -> slab images (PIL), packed into atlases; v0.85: no per-slab files ship any more


def ranked(d, names):
    """Most relief first; a view whose top quarter is mostly sky is dropped (sky on a wall read wrong, 2026-11-03)."""
    scored = []
    for fn in names:
        try:
            im = Image.open(os.path.join(d, fn)).convert("RGB")
        except Exception:
            continue
        im.thumbnail((256, 256))
        a = np.asarray(im, dtype=np.float32)
        top = a[: a.shape[0] // 4]
        sky = np.mean((top[..., 2] > top[..., 0] + 12) & (top[..., 2] > 120))
        g = cv2.cvtColor(a.astype(np.uint8), cv2.COLOR_RGB2GRAY)
        detail = float(cv2.Laplacian(g, cv2.CV_32F).var())
        if sky > 0.45:
            continue
        scored.append((detail * (1 - sky), fn))
    return [fn for _, fn in sorted(scored, reverse=True)]


def pack_atlases(man):
    """Eight slabs to a 1024 x 1024 atlas (4 x 2 cells of 256 x 512, 8 px gutters against mip bleeding), with the
    matching normal-map atlas. manifest["atlases"][work] = [{file, normal, cells}]; each wall entry gets atlas/cell."""
    man["atlases"] = {}
    CW, CH, G = 256, 512, 8
    for work, tiles in TILES.items():
        out = []
        for a in range(0, len(tiles), 8):
            img = Image.new("RGB", (1024, 1024), (128, 120, 108))
            nrm = Image.new("RGB", (1024, 1024), (128, 128, 255))
            chunk = tiles[a:a + 8]
            for c, t in enumerate(chunk):
                x, y = (c % 4) * CW, (c // 4) * CH
                body = t.resize((CW - 2 * G, CH - 2 * G), Image.LANCZOS)
                pad = body.resize((CW, CH), Image.LANCZOS)          # the gutter repeats the edge colours
                img.paste(pad, (x, y)); img.paste(body, (x + G, y + G))
                nb = normal_map(body)
                nrm.paste(nb.resize((CW, CH)), (x, y)); nrm.paste(nb, (x + G, y + G))
                man["walls"][work][a + c].update({"atlas": len(out), "cell": c})
            n = len(out)
            out.append({"file": save_jpg(img, f"atlas/{work}_{n}.jpg", 84), "normal": save_jpg(nrm, f"atlas/{work}_{n}_n.jpg", 86),
                        "cells": len(chunk), "grid": [4, 2], "gutter": G / 1024})
        man["atlases"][work] = out


def main():
    if "--fresh" not in sys.argv:
        # generated here on every build: a review build's unvetted cells, or v0.80's per-slab files, must never ship
        for sub in ("atlas", "walls"):
            shutil.rmtree(os.path.join(OUT, sub), ignore_errors=True)
    man = {"walls": {}, "floors": {}, "sprites": {}, "glyphs": {}, "faces": [], "special": {}, "built_by": "tools/build_art.py"}
    auto_contacts = {}
    contact = []
    for ring, items in WALLS.items():
        k = 0
        for work, idx, windows in items:
            im, prov = load(work, idx)
            im = tone(im)
            W, H = im.size
            ww = min(W, int(H * ASPECT[ring]))
            for j in range(windows):
                x0 = int((W - ww) * (j + 0.5) / windows)
                tile = im.crop((x0, 0, x0 + ww, H)).resize((384, int(384 / ASPECT[ring])), Image.LANCZOS)
                TILES.setdefault(RING_WORK[ring], []).append(tile)
                man["walls"].setdefault(RING_WORK[ring], []).append({"from": prov})
                contact.append(tile)
                k += 1
    for ring, items in FLOORS.items():
        for j, (work, idx, box) in enumerate(items):
            im, prov = load(work, idx)
            t = crop(tone(im), box).resize((512, 512), Image.LANCZOS)
            man["floors"].setdefault(RING_WORK[ring], []).append({"file": save_jpg(t, f"floors/r{ring}_{j}.jpg"), "from": prov})
    only = set(sys.argv[sys.argv.index("--only") + 1].split(",")) if "--only" in sys.argv else None
    for work in AUTO_SRC:
        if only and work not in only:
            continue
        auto_walls(work, man, auto_contacts)
    if "--fresh" in sys.argv:   # a review page only: no atlases, no manifest (the ship build writes those)
        built_sheets(auto_contacts)
        print("review page", {w: len(t) for w, t in auto_contacts.items()})
        return
    built_sheets(auto_contacts)
    pack_atlases(man)
    for sid, (work, idx, box) in SPRITES.items():
        im, prov = load(work, idx)
        c, method, frac = cutout(fit(crop(im, box), 640, 640), sid in FORCE_CAMEO)
        c = fit(c, 512, 512)
        f = save_png(c, f"sprites/{sid}.png")
        n = save_jpg(normal_map(c.convert("RGB"), 1.6), f"sprites/{sid}_n.jpg", 88)
        man["sprites"][sid] = {"file": f, "normal": n, "w": round(c.width / max(c.height, 1), 3), "h": 1.0, "cut": method, "fill": frac, "from": prov}
        contact.append(Image.alpha_composite(Image.new("RGBA", c.size, (40, 80, 40, 255)), c).convert("RGB"))
    # sitting 4: FULL-BODY cut-outs and sigil glyphs of all eighteen works, chosen by looking (tools/cutouts.py CUTS)
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from cutouts import CUTS, GLYPH_CUTS, source, cut as cut_figure
    built = []
    for sid, (folder, prefix, box, method, *poly) in CUTS.items():
        im, prov = source(folder, prefix, box)
        c, frac, used = cut_figure(fit(im, 900, 900), method, poly[0] if poly else None)
        c = fit(c, 512, 512)
        f = save_png(c, f"sprites/{sid}.png")
        n = save_jpg(normal_map(c.convert("RGB"), 1.6), f"sprites/{sid}_n.jpg", 88)
        man["sprites"][sid] = {"file": f, "normal": n, "w": round(c.width / max(c.height, 1), 3), "h": 1.0, "cut": used, "fill": frac, "from": prov}
        built.append((sid, used, c))
    for gid, (folder, prefix, box) in GLYPH_CUTS.items():
        im, prov = source(folder, prefix, box)
        man["glyphs"][gid] = {"file": save_jpg(fit(im, 256, 256), f"glyphs/{gid}.jpg"), "from": prov}
    cell, cols = 230, 6
    sheet = Image.new("RGB", (cell * cols, (cell + 18) * ((len(built) + cols - 1) // cols)), (40, 70, 40))
    dr = ImageDraw.Draw(sheet)
    for i, (sid, used, c) in enumerate(built):
        t = fit(c, cell - 8, cell - 8)
        x, y = (i % cols) * cell, (i // cols) * (cell + 18)
        sheet.paste(t, (x + (cell - t.width) // 2, y + (cell - t.height) // 2), t)
        dr.text((x + 4, y + cell), f"{sid} [{used}]", fill=(255, 255, 255))
    sheet.save(os.path.join(ROOT, "docs", "contact", "cuts-built.jpg"), quality=86)
    for gid, (work, idx, box) in GLYPHS.items():
        im, prov = load(work, idx)
        g = fit(crop(im, box), 256, 256)
        man["glyphs"][gid] = {"file": save_jpg(g, f"glyphs/{gid}.jpg"), "from": prov}
    for j, (work, idx, box) in enumerate(FACES):
        im, prov = load(work, idx)
        man["faces"].append({"file": save_jpg(fit(crop(im, box), 256, 256), f"faces/face{j}.jpg"), "from": prov})
    for key, (work, idx, box, mode) in SPECIAL.items():
        im, prov = load(work, idx)
        c = crop(im, box)
        if mode == "cut":
            c, method, _ = cutout(fit(c, 900, 900))
            f = save_png(fit(c, 768, 1024), f"special/{key}.png")
        else:
            c = fit(c, 1024, 512)
            f = save_jpg(c, f"special/{key}.jpg")
        man["special"][key] = {"file": f, "w": c.width, "h": c.height, "from": prov}
    # the metope band: six Labours side by side, each squared (triglyph gaps are geometry's job)
    tiles = []
    provs = []
    for work, idx in METOPES:
        im, prov = load(work, idx)
        s = min(im.size)
        tiles.append(im.crop(((im.width - s) // 2, (im.height - s) // 2, (im.width - s) // 2 + s, (im.height - s) // 2 + s)).resize((256, 256), Image.LANCZOS))
        provs.append(prov)
    band = Image.new("RGB", (256 * len(tiles), 256))
    for i, t in enumerate(tiles):
        band.paste(t, (i * 256, 0))
    man["special"]["metopes"] = {"file": save_jpg(band, "special/metopes.jpg"), "w": band.width, "h": band.height, "from": provs}
    # the paper-doll rig (tools/rig_cutouts.py): limbs found in each cut-out's alpha, kept in the manifest
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from rig_cutouts import rig_all
    print("rigs", rig_all(man))
    with open(os.path.join(OUT, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(man, f, ensure_ascii=False, indent=1)
    # contact sheet of what was built, to be looked at
    cell = 150
    cols = 12
    rows = (len(contact) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * cell, rows * cell), (16, 14, 12))
    for i, t in enumerate(contact):
        t = fit(t, cell - 4, cell - 4)
        sheet.paste(t, ((i % cols) * cell + 2, (i // cols) * cell + 2))
    os.makedirs(os.path.join(ROOT, "docs", "contact"), exist_ok=True)
    sheet.save(os.path.join(ROOT, "docs", "contact", "contact-built.jpg"), quality=80)
    print("walls", {k: len(v) for k, v in man["walls"].items()}, "sprites", len(man["sprites"]),
          "cameo", [k for k, v in man["sprites"].items() if v["cut"] == "cameo"], "glyphs", len(man["glyphs"]), "special", list(man["special"]))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    main()
