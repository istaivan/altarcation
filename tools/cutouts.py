#!/usr/bin/env python3
"""FULL-BODY cut-outs of the creatures, people and sigils of all eighteen works, chosen by LOOKING (2026-11-04).

  python tools/cutouts.py --review        # docs/contact/cuts-review.jpg: every crop by every method, to choose by eye
  (tools/build_art.py imports CUTS / GLYPH_CUTS and cut() for the ship build)

Every box was read off a tools/pick_grid.py sheet of the named source (a picture of the work itself, from the
viewed source folders). An id is the art name the game looks up: a bestiary or people row's `<work>_<id>`
(live/src/world.js B() and P()), or a v0.50 sprite it replaces (nin_lion was a head and mane; oly_bird was a
woman's bust from the Stymphalian metope). A clean silhouette lets the paper-doll rig find the creature's own legs.

Methods (the review sheet shows all of them; the table records the one chosen):
  chroma_blue  a warm figure on blue glaze or lapis (Ishtar Gate bricks, the Standard of Ur): blue and dark grout out
  chroma_dark  a red-figure painting on black slip: the black out
  grabcut      a statue or object against a plain museum wall
  relief       carved stone on stone: the mask is where the carving is (edge density), the smooth ground out
  slab         nothing separates (a fresco, a weathered relief): the panel itself, as a card with soft corners
"""
import json
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets_src", "pd")

# id -> (folder, file name or unambiguous prefix, (x0, y0, x1, y1) of the whole picture, method)
CUTS = {
    # creatures
    # the Nineveh lion in full stride, HAND-TRACED on a 20 x 20 grid of its crop (every automatic method failed: stone on stone)
    "nin_lion": ("nineveh", "lion-being-killed-in-the-royal-lion-hunt-scene", (0.1, 0.13, 0.9, 0.8), "poly", [(0.025, 0.625), (0.040, 0.550), (0.070, 0.490), (0.100, 0.400), (0.150, 0.315), (0.225, 0.260), (0.325, 0.245), (0.425, 0.270), (0.460, 0.320), (0.550, 0.350), (0.650, 0.360), (0.725, 0.370), (0.765, 0.380), (0.825, 0.365), (0.890, 0.300), (0.945, 0.200), (0.960, 0.110), (0.985, 0.100), (0.990, 0.140), (0.950, 0.260), (0.890, 0.380), (0.810, 0.440), (0.790, 0.475), (0.810, 0.550), (0.830, 0.650), (0.850, 0.750), (0.890, 0.840), (0.930, 0.900), (0.940, 0.940), (0.865, 0.950), (0.830, 0.910), (0.780, 0.800), (0.730, 0.730), (0.680, 0.775), (0.665, 0.860), (0.650, 0.930), (0.570, 0.935), (0.580, 0.880), (0.615, 0.840), (0.630, 0.740), (0.610, 0.680), (0.550, 0.670), (0.480, 0.680), (0.470, 0.750), (0.490, 0.830), (0.540, 0.890), (0.530, 0.930), (0.460, 0.930), (0.430, 0.880), (0.380, 0.780), (0.350, 0.730), (0.300, 0.780), (0.250, 0.840), (0.230, 0.900), (0.180, 0.930), (0.170, 0.880), (0.190, 0.820), (0.200, 0.770), (0.160, 0.790), (0.130, 0.890), (0.080, 0.900), (0.060, 0.800), (0.050, 0.730), (0.030, 0.680)]),
    "nin_mastiff": ("nineveh", "nineveh-palace-of-a-urbanipal-a-urbanipal-s-lion-hunt-4-livius", (0.03, 0.53, 0.56, 0.99), "grabcut"),
    "babylon_lion": ("babylon", "l-p-oroszl-n-a-babil-ni-felvonul-si-tr-l.jpg", (0.05, 0.08, 0.93, 0.93), "poly", [(0.020, 0.550), (0.075, 0.530), (0.150, 0.500), (0.220, 0.420), (0.250, 0.325), (0.280, 0.250), (0.350, 0.225), (0.450, 0.215), (0.550, 0.225), (0.650, 0.200), (0.750, 0.150), (0.800, 0.075), (0.875, 0.040), (0.940, 0.075), (0.980, 0.125), (0.975, 0.180), (0.925, 0.200), (0.900, 0.250), (0.880, 0.325), (0.850, 0.425), (0.830, 0.525), (0.825, 0.625), (0.860, 0.725), (0.915, 0.825), (0.930, 0.900), (0.850, 0.910), (0.810, 0.850), (0.750, 0.725), (0.700, 0.675), (0.675, 0.775), (0.640, 0.875), (0.630, 0.930), (0.575, 0.930), (0.590, 0.825), (0.600, 0.700), (0.550, 0.650), (0.475, 0.650), (0.425, 0.700), (0.430, 0.800), (0.475, 0.875), (0.500, 0.930), (0.430, 0.930), (0.380, 0.825), (0.350, 0.725), (0.325, 0.675), (0.300, 0.750), (0.250, 0.850), (0.230, 0.925), (0.160, 0.925), (0.180, 0.825), (0.230, 0.725), (0.265, 0.625), (0.280, 0.500), (0.285, 0.400), (0.250, 0.465), (0.190, 0.535), (0.110, 0.585), (0.030, 0.615)]),
    "babylon_aurochs": ("babylon", "striding-bull-from-ishtar-gate", (0.18, 0.18, 0.79, 0.8), "poly", [(0.870, 0.300), (0.850, 0.225), (0.880, 0.090), (0.840, 0.110), (0.800, 0.175), (0.760, 0.050), (0.740, 0.125), (0.700, 0.225), (0.625, 0.275), (0.500, 0.320), (0.350, 0.330), (0.200, 0.360), (0.150, 0.390), (0.120, 0.475), (0.100, 0.625), (0.080, 0.725), (0.060, 0.825), (0.040, 0.925), (0.090, 0.950), (0.120, 0.850), (0.150, 0.775), (0.160, 0.875), (0.190, 0.950), (0.250, 0.950), (0.230, 0.850), (0.230, 0.725), (0.275, 0.625), (0.375, 0.625), (0.475, 0.650), (0.490, 0.775), (0.480, 0.900), (0.470, 0.950), (0.530, 0.950), (0.540, 0.825), (0.575, 0.725), (0.615, 0.825), (0.650, 0.925), (0.700, 0.940), (0.680, 0.825), (0.650, 0.700), (0.650, 0.575), (0.700, 0.450), (0.750, 0.375), (0.825, 0.350)]),
    "babylon_sirrush": ("babylon", "babilonesi-drago-mushhushshu", (0.05, 0.03, 0.93, 0.91), "poly", [(0.050, 0.050), (0.100, 0.040), (0.120, 0.080), (0.130, 0.175), (0.170, 0.325), (0.230, 0.440), (0.300, 0.470), (0.450, 0.475), (0.600, 0.460), (0.660, 0.420), (0.700, 0.350), (0.750, 0.275), (0.780, 0.210), (0.820, 0.150), (0.820, 0.100), (0.860, 0.120), (0.920, 0.170), (0.980, 0.220), (0.920, 0.240), (0.850, 0.250), (0.800, 0.280), (0.750, 0.380), (0.730, 0.490), (0.720, 0.625), (0.740, 0.725), (0.790, 0.825), (0.840, 0.930), (0.800, 0.975), (0.740, 0.940), (0.710, 0.825), (0.650, 0.700), (0.610, 0.680), (0.575, 0.775), (0.550, 0.875), (0.560, 0.970), (0.490, 0.970), (0.500, 0.850), (0.520, 0.710), (0.450, 0.680), (0.375, 0.690), (0.350, 0.775), (0.380, 0.875), (0.420, 0.970), (0.350, 0.970), (0.300, 0.875), (0.275, 0.750), (0.230, 0.780), (0.170, 0.850), (0.130, 0.930), (0.180, 0.980), (0.100, 0.980), (0.080, 0.940), (0.120, 0.825), (0.180, 0.725), (0.190, 0.625), (0.170, 0.525), (0.120, 0.375), (0.080, 0.225), (0.050, 0.125)]),
    "khorsabad_lamassu": ("khorsabad", "mus-e-du-louvre-paris-1030bdd3", (0.33, 0.09, 0.92, 0.99), "grabcut"),
    "khorsabad_great_lamassu": ("khorsabad", "mus-e-du-louvre-paris-9622b18f", (0.29, 0.18, 0.79, 0.93), "grabcut"),
    "khorsabad_horse": ("khorsabad", "khorsabad-relief-of-a-horse-livius", (0.0, 0.05, 1.0, 1.0), "slab"),
    "persepolis_lion": ("persepolis", "bas-relief-of-lion-attacking-bull", (0.45, 0.22, 0.92, 0.95), "slab"),
    "persepolis_bull": ("persepolis", "bas-relief-of-lion-attacking-bull", (0.08, 0.05, 0.6, 0.62), "slab"),
    "persepolis_immortal": ("persepolis", "tribute-bearers-on-the-apadana-staircase-20", (0.0, 0.03, 0.22, 0.99), "poly", [(0.050, 0.020), (0.400, 0.015), (0.480, 0.100), (0.510, 0.200), (0.490, 0.260), (0.600, 0.270), (0.820, 0.250), (0.830, 0.310), (0.730, 0.380), (0.650, 0.440), (0.630, 0.530), (0.620, 0.690), (0.650, 0.850), (0.680, 0.980), (0.050, 0.980), (0.030, 0.750), (0.020, 0.500), (0.030, 0.250)]),
    "mausoleum_lion": ("mausoleum", "halicarnassus-mausoleum-lion-2-livius", (0.04, 0.02, 0.99, 0.98), "grabcut"),
    "mausoleum_marble_lion": ("mausoleum", "halicarnassus-mausoleum-lion-2-livius", (0.04, 0.02, 0.99, 0.98), "grabcut"),
    "mausoleum_amazon": ("mausoleum", "amazonomaquia-1ca814bd", (0.52, 0.12, 0.93, 0.98), "slab"),
    "mausoleum_quadriga_horse": ("mausoleum", "hellenic-war-museum-plaster-cast", (0.0, 0.18, 0.33, 0.8), "grabcut"),
    "bassae_amazon": ("bassae", "bassai-sculptures-from-the-temple-of-apollo-429-400-bc-greece-6d619137", (0.6, 0.15, 0.78, 0.66), "chroma_dark"),
    "parthenon_centaur": ("parthenon", "athens-acropolis-museum-marble-parthenon-metope-c4639a13", (0.22, 0.06, 0.8, 0.95), "grabcut"),
    "parthenon_frieze_horse": ("parthenon", "parth-non-plaque-de-la-frise-des-panath-n-es-c-t-nord-4", (0.08, 0.06, 0.95, 0.92), "grabcut"),
    "ur_onager": ("ur", "ur-chariot.jpg", (0.5, 0.17, 1.0, 0.99), "chroma_blue"),
    "ur_ram": ("ur", "standard-of-ur-bm-u-11164", (0.165, 0.36, 0.3, 0.58), "chroma_blue"),
    "cerveteri_cerberus": ("cerveteri", "herakles-kerberos-eurystheus-louvre-e701", (0.12, 0.22, 0.72, 0.85), "slab"),
    "cerveteri_sea_horse": ("cerveteri", "caere-hunter-on-horseback-livius", (0.13, 0.15, 0.87, 0.9), "chroma_blue"),
    "knossos_bull": ("knossos", "bull-leaping-fresco", (0.26, 0.26, 0.74, 0.68), "grabcut"),
    "knossos_minotaur": ("knossos", "charging-bull-fresco-3b145b3c", (0.25, 0.37, 0.76, 0.76), "grabcut"),
    "oly_bird": ("olympia_altis", "olympia-griffin-livius", (0.02, 0.0, 0.98, 1.0), "grabcut"),
    "gobekli_boar": ("gobekli", "wildschweinskulptur", (0.04, 0.05, 0.98, 0.79), "grabcut"),
    "gobekli_vulture": ("gobekli", "vogelmenschenrelief", (0.12, 0.0, 0.92, 0.98), "grabcut"),
    "numantia_verraco_boar": ("numantia", "verraco-bero-14cd4252", (0.05, 0.3, 0.49, 0.88), "poly", [(0.025, 0.200), (0.075, 0.125), (0.250, 0.090), (0.450, 0.090), (0.650, 0.125), (0.800, 0.175), (0.900, 0.250), (0.970, 0.350), (0.960, 0.425), (0.900, 0.450), (0.800, 0.490), (0.700, 0.525), (0.400, 0.530), (0.150, 0.520), (0.050, 0.475), (0.020, 0.350)]),
    "numantia_verraco_bull": ("numantia", "toros-o-verracos", (0.12, 0.52, 0.37, 0.82), "chroma_dark"),
    # people (friendly): each from their own work's art
    "knossos_priestess": ("knossos", "knossos-statuette-of-a-woman-holding-two-snakes", (0.17, 0.01, 0.85, 0.99), "polycut", [(0.485, 0.010), (0.529, 0.051), (0.603, 0.092), (0.603, 0.163), (0.559, 0.214), (0.632, 0.255), (0.779, 0.265), (0.868, 0.235), (0.853, 0.173), (0.897, 0.163), (0.941, 0.214), (0.926, 0.296), (0.779, 0.306), (0.632, 0.327), (0.618, 0.449), (0.662, 0.602), (0.721, 0.755), (0.779, 0.908), (0.721, 0.990), (0.250, 0.990), (0.191, 0.908), (0.250, 0.755), (0.309, 0.602), (0.353, 0.449), (0.338, 0.327), (0.191, 0.306), (0.044, 0.296), (0.029, 0.214), (0.074, 0.163), (0.118, 0.173), (0.103, 0.235), (0.191, 0.265), (0.338, 0.255), (0.412, 0.214), (0.368, 0.163), (0.368, 0.092), (0.441, 0.051)]),
    "cerveteri_etruscan": ("cerveteri", "caere-sarcophagus-of-the-spouses", (0.55, 0.02, 0.98, 0.56), "grabcut"),
    "kizil_tocharian_knight": ("kizil", "kizil-knights-bdce-812", (0.02, 0.1, 0.4, 0.95), "poly", [(0.200, 0.010), (0.650, 0.010), (0.700, 0.080), (0.830, 0.150), (0.920, 0.280), (0.930, 0.450), (0.900, 0.630), (0.830, 0.690), (0.800, 0.800), (0.880, 0.920), (0.870, 0.980), (0.610, 0.980), (0.620, 0.850), (0.530, 0.780), (0.440, 0.860), (0.450, 0.980), (0.180, 0.980), (0.190, 0.850), (0.150, 0.680), (0.080, 0.600), (0.050, 0.400), (0.100, 0.230), (0.180, 0.110)]),
    "kizil_tocharian_monk": ("kizil", "kizil-knights-and-monks", (0.82, 0.08, 0.93, 0.62), "slab"),
    "ur_sumerian_musician": ("ur", "standard-of-ur-peace-side", (0.875, 0.08, 0.935, 0.3), "chroma_blue"),
    "persepolis_persian": ("persepolis", "tribute-bearers-on-the-apadana-staircase-20", (0.6, 0.03, 0.87, 0.99), "poly", [(0.275, 0.015), (0.575, 0.015), (0.570, 0.120), (0.640, 0.140), (0.670, 0.220), (0.650, 0.300), (0.750, 0.350), (0.820, 0.450), (0.880, 0.575), (0.930, 0.640), (0.880, 0.670), (0.840, 0.630), (0.830, 0.725), (0.790, 0.875), (0.800, 0.980), (0.200, 0.980), (0.190, 0.875), (0.130, 0.700), (0.080, 0.660), (0.030, 0.630), (0.060, 0.550), (0.130, 0.430), (0.210, 0.350), (0.330, 0.310), (0.300, 0.225), (0.280, 0.120)]),
    "persepolis_elamite_scribe": ("persepolis", "tribute-bearers-on-the-apadana-staircase-20", (0.4, 0.04, 0.62, 0.99), "poly", [(0.250, 0.020), (0.550, 0.010), (0.680, 0.150), (0.760, 0.210), (0.780, 0.330), (0.820, 0.475), (0.870, 0.600), (0.810, 0.650), (0.800, 0.780), (0.830, 0.980), (0.230, 0.980), (0.220, 0.800), (0.200, 0.600), (0.230, 0.400), (0.270, 0.300), (0.250, 0.180), (0.230, 0.100)]),
    "khorsabad_assyrian_scribe": ("khorsabad", "mus-e-du-louvre-paris-b105fae2", (0.76, 0.17, 0.98, 0.99), "grabcut"),
    "parthenon_athenian": ("parthenon", "parth-non-plaque-de-la-frise-des-panath-n-es-c-t-nord-1", (0.38, 0.02, 0.63, 0.96), "slab"),
    "mausoleum_carian": ("mausoleum", "amazonomaquia-1ca814bd", (0.1, 0.0, 0.57, 0.98), "slab"),
    "bassae_arcadian": ("bassae", "bassai-sculptures-from-the-temple-of-apollo-429-400-bc-greece-6d619137", (0.5, 0.2, 0.6, 0.66), "relief"),
}
# a medallion's / lock tile's picture of a people's SIGIL, cut from that people's own work (jpg, drawn into a disc)
GLYPH_CUTS = {
    "sirrush": ("babylon", "babilonesi-drago-mushhushshu", (0.45, 0.05, 0.95, 0.55)),
    "lionbull": ("persepolis", "bas-relief-of-lion-attacking-bull", (0.15, 0.08, 0.8, 0.8)),
    "bull_leap": ("knossos", "bull-leaping-fresco", (0.26, 0.24, 0.74, 0.7)),
    "lyre": ("ur", "standard-of-ur-peace-side", (0.86, 0.06, 0.95, 0.32)),
    "spouses": ("cerveteri", "caere-sarcophagus-of-the-spouses", (0.58, 0.02, 0.98, 0.5)),
    "lamassu": ("khorsabad", "mus-e-du-louvre-paris-1030bdd3", (0.34, 0.08, 0.6, 0.5)),
    "knight": ("kizil", "kizil-knights-bdce-812", (0.04, 0.12, 0.42, 0.62)),
    "amazon": ("mausoleum", "amazonomaquia-1ca814bd", (0.55, 0.15, 0.92, 0.75)),
    "horseman": ("cerveteri", "caere-hunter-on-horseback-livius", (0.15, 0.15, 0.85, 0.88)),
}


def resolve(folder, prefix):
    d = os.path.join(SRC, folder)
    names = sorted(f for f in os.listdir(d) if f.endswith(".jpg") and (f == prefix or f.startswith(prefix)))
    exact = [n for n in names if n == prefix or n == prefix + ".jpg"]
    if exact:
        return exact[0]
    if len(names) != 1:
        raise SystemExit(f"cutouts: '{folder}/{prefix}' matches {len(names)} files")
    return names[0]


def source(folder, prefix, box):
    name = resolve(folder, prefix)
    im = Image.open(os.path.join(SRC, folder, name)).convert("RGB")
    w, h = im.size
    prov = {}
    pj = os.path.join(SRC, folder, name[:-4] + ".json")
    if os.path.exists(pj):
        p = json.load(open(pj, encoding="utf-8"))
        prov = {k: p.get(k) for k in ("title", "page", "license", "artist", "credit", "source")}
    prov["file"] = f"assets_src/pd/{folder}/{name}"
    prov["box"] = list(box)
    return im.crop((int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h))), prov


def _clean(m, keep_ratio=0.12):
    """Close small gaps, keep the big pieces (a tail may be its own piece), fill the holes."""
    h, w = m.shape
    k = max(3, int(min(h, w) * 0.012) | 1)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((k, k), np.uint8))
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, lab, stats, _ = cv2.connectedComponentsWithStats(m)
    if n > 1:
        areas = stats[1:, cv2.CC_STAT_AREA]
        big = areas.max()
        m = np.isin(lab, [1 + i for i, a in enumerate(areas) if a >= keep_ratio * big]).astype(np.uint8) * 255
    fill = m.copy()
    ff = np.zeros((h + 2, w + 2), np.uint8)
    cv2.floodFill(fill, ff, (0, 0), 255)
    return m | cv2.bitwise_not(fill)


def _grabcut(a, init=None, iters=5):
    h, w = a.shape[:2]
    bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    bgr = cv2.cvtColor(a, cv2.COLOR_RGB2BGR)
    if init is None:
        mask = np.zeros((h, w), np.uint8)
        cv2.grabCut(bgr, mask, (int(w * 0.03), int(h * 0.03), int(w * 0.94), int(h * 0.94)), bgd, fgd, iters, cv2.GC_INIT_WITH_RECT)
    else:
        mask = np.where(init > 0, cv2.GC_PR_FGD, cv2.GC_PR_BGD).astype(np.uint8)
        b = max(2, int(min(h, w) * 0.015))
        mask[:b, :] = mask[-b:, :] = cv2.GC_BGD
        mask[:, :b] = mask[:, -b:] = cv2.GC_BGD
        cv2.grabCut(bgr, mask, None, bgd, fgd, iters, cv2.GC_INIT_WITH_MASK)
    return np.where((mask == 1) | (mask == 3), 255, 0).astype(np.uint8)


def mask_for(im, method, poly=None):
    a = np.asarray(im)
    h, w = a.shape[:2]
    f = a.astype(np.int16)
    R, G, B = f[..., 0], f[..., 1], f[..., 2]
    lum = 0.3 * R + 0.59 * G + 0.11 * B
    if method in ("poly", "polycut") and poly:   # hand-traced outline (fractions of the crop)
        m = np.zeros((h, w), np.uint8)
        cv2.fillPoly(m, [np.array([(int(x * w), int(y * h)) for x, y in poly], np.int32)], 255)
        if method == "poly":
            return m
        # polycut: the trace is the hard limit (outside = background for certain); GrabCut tightens the inside
        gc = np.where(m > 0, cv2.GC_PR_FGD, cv2.GC_BGD).astype(np.uint8)
        bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
        cv2.grabCut(cv2.cvtColor(a, cv2.COLOR_RGB2BGR), gc, None, bgd, fgd, 6, cv2.GC_INIT_WITH_MASK)
        return _clean(np.where((gc == 1) | (gc == 3), 255, 0).astype(np.uint8) & m, keep_ratio=0.05)
    if method == "chroma_blue":     # glaze and lapis are blue; grout is dark; the figure is warm or pale
        bg = ((B - np.maximum(R, G)) > 10) | (lum < 62)
        return _clean(_grabcut(a, init=np.where(bg, 0, 255).astype(np.uint8)))
    if method == "chroma_dark":     # red-figure on black slip
        bg = (lum < 70) & ((np.max(f, axis=2) - np.min(f, axis=2)) < 60)
        return _clean(_grabcut(a, init=np.where(bg, 0, 255).astype(np.uint8)), keep_ratio=0.3)
    if method == "grabcut":
        return _clean(_grabcut(a), keep_ratio=0.25)
    if method == "relief":          # where the chisel worked: edge density, the smooth ground left out
        g = cv2.GaussianBlur(cv2.cvtColor(a, cv2.COLOR_RGB2GRAY), (0, 0), max(1.0, min(h, w) / 300))
        med = float(np.median(g))
        e = cv2.Canny(g, int(max(10, 0.4 * med)), int(min(255, 1.1 * med)))
        r = max(5, int(min(h, w) * 0.035) | 1)
        dens = cv2.blur((e > 0).astype(np.float32), (r, r))
        m = (dens > max(0.06, float(np.percentile(dens, 45)))).astype(np.uint8) * 255
        m = cv2.erode(cv2.dilate(m, np.ones((r // 2 | 1, r // 2 | 1), np.uint8)), np.ones((r // 3 | 1, r // 3 | 1), np.uint8))
        return _clean(m, keep_ratio=0.2)
    # slab: the panel itself
    m = np.zeros((h, w), np.uint8)
    rad = int(min(h, w) * 0.06)
    cv2.rectangle(m, (rad, 0), (w - rad, h), 255, -1)
    cv2.rectangle(m, (0, rad), (w, h - rad), 255, -1)
    for cx, cy in ((rad, rad), (w - rad, rad), (rad, h - rad), (w - rad, h - rad)):
        cv2.circle(m, (cx, cy), rad, 255, -1)
    return m


def cut(im, method, poly=None):
    """-> (RGBA cropped to the figure, fill fraction of its box, the method used)."""
    m = mask_for(im, method, poly)
    frac = float(m.mean() / 255)
    if method != "slab" and (frac < 0.08 or frac > 0.97):   # nothing found or everything: the panel itself
        m, method = mask_for(im, "slab"), "slab"
    alpha = Image.fromarray(m).filter(ImageFilter.GaussianBlur(1.2))
    rgba = im.copy()
    rgba.putalpha(alpha)
    bb = alpha.point(lambda v: 255 if v > 40 else 0).getbbox()
    return (rgba.crop(bb) if bb else rgba), round(frac, 3), method


def review():
    methods = ["chroma_blue", "chroma_dark", "grabcut", "relief", "slab", "poly"]
    cell = 150
    rows = []
    for cid, (folder, prefix, box, chosen, *poly) in CUTS.items():
        im, _ = source(folder, prefix, box)
        im.thumbnail((420, 420))
        tiles = []
        for mth in methods:
            rgba, frac, used = cut(im, mth, poly[0] if poly else None)
            t = Image.new("RGB", (cell, cell + 16), (40, 90, 40) if mth == chosen else (40, 40, 52))
            th = rgba.copy(); th.thumbnail((cell - 6, cell - 6))
            t.paste(th, ((cell - th.width) // 2, (cell - th.height) // 2), th)
            ImageDraw.Draw(t).text((3, cell + 1), f"{mth[:11]} {frac:.2f}{'' if used == mth else '>slab'}", fill=(255, 255, 255))
            tiles.append(t)
        row = Image.new("RGB", (cell * (len(methods) + 1) + 4, cell + 16), (18, 18, 18))
        src = im.copy(); src.thumbnail((cell, cell))
        row.paste(src, (0, 0))
        ImageDraw.Draw(row).text((2, cell + 1), cid[:24], fill=(255, 220, 90))
        for i, t in enumerate(tiles):
            row.paste(t, (cell * (i + 1) + 4, 0))
        rows.append(row)
    os.makedirs(os.path.join(ROOT, "docs", "contact"), exist_ok=True)
    per = 14
    for p in range(0, len(rows), per):
        chunk = rows[p:p + per]
        sheet = Image.new("RGB", (chunk[0].width, sum(r.height for r in chunk)), (0, 0, 0))
        y = 0
        for r in chunk:
            sheet.paste(r, (0, y)); y += r.height
        sheet.save(os.path.join(ROOT, "docs", "contact", f"cuts-review-{p // per}.jpg"), quality=84)
    print("review sheets", (len(rows) + per - 1) // per)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if "--review" in sys.argv:
        review()


def apply(only=None):
    """Re-cut the CUTS sprites and GLYPH_CUTS glyphs into the existing live manifest (a ship build does the same as part
    of everything else; this is the fast path after a trace or a method changes), then re-rig."""
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import build_art as BA
    from rig_cutouts import rig_all
    f = os.path.join(BA.OUT, "manifest.json")
    man = json.load(open(f, encoding="utf-8"))
    for sid, (folder, prefix, box, method, *poly) in CUTS.items():
        if only and sid not in only:
            continue
        im, prov = source(folder, prefix, box)
        c, frac, used = cut(BA.fit(im, 900, 900), method, poly[0] if poly else None)
        c = BA.fit(c, 512, 512)
        man["sprites"][sid] = {"file": BA.save_png(c, f"sprites/{sid}.png"), "normal": BA.save_jpg(BA.normal_map(c.convert("RGB"), 1.6), f"sprites/{sid}_n.jpg", 88),
                               "w": round(c.width / max(c.height, 1), 3), "h": 1.0, "cut": used, "fill": frac, "from": prov}
    for gid, (folder, prefix, box) in GLYPH_CUTS.items():
        im, prov = source(folder, prefix, box)
        man["glyphs"][gid] = {"file": BA.save_jpg(BA.fit(im, 256, 256), f"glyphs/{gid}.jpg"), "from": prov}
    print("rigs", rig_all(man))
    json.dump(man, open(f, "w", encoding="utf-8"), ensure_ascii=False, indent=1)


if __name__ == "__main__" and "--apply" in sys.argv:
    i = sys.argv.index("--apply")
    apply(set(sys.argv[i + 1].split(",")) if len(sys.argv) > i + 1 else None)
