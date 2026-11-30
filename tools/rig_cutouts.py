#!/usr/bin/env python3
"""THE PAPER-DOLL RIG, build half (DPS generic): find the limbs of a 2D cut-out so a 3D card can walk.

  python tools/rig_cutouts.py          # adds sprites[id].rig to live/assets/tex/manifest.json, draws docs/contact/rigs.jpg
                                       # (tools/build_art.py calls rig_all() itself, so a ship build keeps its rigs)

A side-view cut-out of an animal is a torso with legs hanging under it; a standing figure is a torso over two legs
(or over a robe). From the ALPHA alone, best guess, no learning:
  1. the HIP line: quadruped = the lowest row whose longest opaque run spans >= 45% of the figure (the belly);
     biped = the crotch (the lowest row with ONE run, above rows with two runs a gap apart);
  2. LEGS: under the hip, column coverage >= 30% of the band, runs of such columns (gaps <= 1% merged), narrow
     slivers dropped, more than four merged pairwise (nearest first); a KNEE at the narrowest row between 35% and 70%
     of each leg;
  3. FACE: which way the figure looks (the top quarter's centre of mass leans to the head); FORE/HIND (quadruped) or
     L/R (biped) by side; NEAR/FAR alternating, so a far leg is drawn behind the torso, darker;
  4. HEAD (quadruped: the head-side top corner; standing figure: the top 17%) and HEM (robed figure: the bottom 35%);
  5. ERASE rectangles: what the torso texture must lose so a swinging leg does not leave its painted twin behind
     (an overlap strip stays on both, like the tab of a split-pin paper doll).
Everything is normalised to the image (u right, v down). The game side is live/src/rig.js (pose maths + three.js
assembly). LOOK at docs/contact/rigs.jpg after a build: wrong guesses are fixed in OVERRIDE, by name.
"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEX = os.path.join(ROOT, "live", "assets", "tex")

# the body plan each cut-out is analysed for (the creature's plan at run time comes from live/src/rig.js PLAN_OF)
PLAN = {
    "nin_lion": "quad", "nin_lioness": "quad", "nin_onager": "quad", "per_griffin": "quad", "oly_centaur": "quad", "oly_bull": "quad",
    "oly_boar": "quad", "oly_mare": "quad", "oly_bird": "bird", "per_giant": "biped", "per_porphyrion": "biped", "oly_geryon": "biped",
    "oly_phidias": "robed", "oly_judge": "robed",
    "cerveteri_sea_horse": "quad",   # the picture (a kylix) shows a land horse with its rider: it gallops, it does not swim
}
# sitting 4: every cut-out named <work>_<creature> takes its creature's plan from live/src/rig_pose.js PLAN_OF (one
# table, read here, so the two never disagree); people (live/src/world.js P rows) are robed.
def _plans_from_game():
    import re
    out = {}
    try:   # a game without the rig yet (or without people) just has no table to read
        js = open(os.path.join(ROOT, "live", "src", "rig_pose.js"), encoding="utf-8").read()
        world = open(os.path.join(ROOT, "live", "src", "world.js"), encoding="utf-8").read()
    except OSError:
        return {}, set()
    for plan, ids in re.findall(r"^\s*(quad|biped|bird|serpent|swim|arthropod): '([^']*)'", js, re.M):
        for i in ids.split():
            out[i] = plan
    people = set(re.findall(r"P\('([a-z_]+)', '[a-z]+'", world))
    return out, people


def plan_for(sid):
    if sid in PLAN:
        return PLAN[sid]
    plans, people = _plans_from_game()
    cid = sid.split("_", 1)[1] if "_" in sid else sid
    return "robed" if cid in people else plans.get(cid)


# looked at on docs/contact/rigs.jpg; a wrong guess is corrected here by name (keys as in the rig dict)
OVERRIDE = {
    "babylon_sirrush": {"face": 1},           # the tail stands as tall as the neck: the head is on the right
    "mausoleum_lion": {"face": 1},
    # looked at on rigs.jpg 2026-11-04 (sitting 4): wrong guesses fixed by name
    "mausoleum_marble_lion": {"face": 1, "card": True},   # its hind "leg" is the museum's support pillar
    "oly_centaur": {"card": True},                         # the "legs" are a robe's folds (a metope fragment)
    "nin_lion": {"head": False},                           # the head hangs low; the top corner is mane: the lion moves whole
}
OV = 0.035   # the overlap strip (fraction of height) kept on both torso and limb


def runs(row):
    """(start, end) of each opaque run in a boolean row."""
    d = np.diff(np.concatenate(([0], row.astype(np.int8), [0])))
    return list(zip(np.nonzero(d == 1)[0], np.nonzero(d == -1)[0]))


def merge_cols(cols, gap):
    out = []
    for x in cols:
        if out and x - out[-1][1] <= gap:
            out[-1][1] = x
        else:
            out.append([x, x])
    return out


def analyze(rgba, plan, ov=None):
    ov = ov or {}
    a = rgba[..., 3] > 110
    ys, xs = np.nonzero(a)
    if len(xs) < 200:
        return None
    X0, X1, Y0, Y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    A = a[Y0:Y1, X0:X1]
    H, W = A.shape
    U = lambda x: float((X0 + x) / a.shape[1])
    V = lambda y: float((Y0 + y) / a.shape[0])
    # facing: which outer fifth carries more mass in the upper body (a head outweighs a tail; 2026-11-04 sitting 4: the
    # top-quarter centre of mass called the Nineveh lion right-facing because its tail is raised)
    up = A[: max(1, int(0.6 * H))]
    lm, rm = up[:, : max(1, W // 5)].mean(), up[:, W - max(1, W // 5):].mean()
    face = ov.get("face") or (1 if rm >= lm else -1)
    rig = {"face": face, "bbox": [U(0), V(0), U(W), V(H)], "legs": [], "head": None, "hem": None, "erase": []}
    if plan == "bird":
        return rig
    longest = np.array([max((e - s for s, e in runs(r)), default=0) for r in A]) / W
    nruns = np.array([len(runs(r)) for r in A])
    hip = int(ov["hip"] * H) if "hip" in ov else None
    if hip is not None:
        pass
    elif plan == "quad":
        for y in range(int(0.9 * H), int(0.3 * H), -1):
            if all(longest[y - k] >= 0.45 for k in range(3)):
                hip = y
                break
    elif plan == "biped":
        for y in range(int(0.92 * H), int(0.35 * H), -1):
            if nruns[y] == 1 and nruns[min(H - 1, y + 2)] >= 2:
                hip = y
                break
    if plan in ("biped", "robed"):   # a standing figure's head: the top 17%, pivot at the neck
        hv = int(0.17 * H)
        cols = np.nonzero(A[:hv].any(0))[0]
        if len(cols):
            rig["head"] = {"r": [U(cols.min()), V(0), U(cols.max() + 1), V(hv + OV * H)], "p": [U((cols.min() + cols.max()) / 2), V(hv)]}
            rig["erase"].append([U(cols.min() - 2), V(0), U(cols.max() + 3), V(hv - OV * H)])
    if plan == "robed" or (plan == "biped" and hip is None):
        hv = int(0.65 * H)
        rig["hem"] = {"r": [U(0), V(hv - OV * H), U(W), V(H)], "p": [U(W / 2), V(hv)]}
        rig["erase"].append([U(0), V(hv + OV * H), U(W), V(H)])
        return rig
    if hip is None:
        return rig
    band = A[hip:]
    cov = band.sum(0) / max(1, band.shape[0])
    blobs = [b for b in merge_cols(list(np.nonzero(cov >= 0.3)[0]), max(2, int(0.01 * W))) if b[1] - b[0] + 1 >= 0.025 * W]
    want = 4 if plan == "quad" else 2
    # a column wider than 18% of the figure is two legs seen side-on (a near and a far one) while legs are still
    # wanted; otherwise it is a leg with something hanging beside it (a mane, a hem): keep its densest 14%
    for _ in range(4):
        wide = [i for i, b in enumerate(blobs) if b[1] - b[0] + 1 > 0.18 * W]
        if not wide:
            break
        i = max(wide, key=lambda j: blobs[j][1] - blobs[j][0])
        b0, b1 = blobs[i]
        if len(blobs) < want:
            m = (b0 + b1) // 2
            blobs[i:i + 1] = [[b0, m - 1], [m + 1, b1]]
        else:
            k = max(2, int(0.14 * W))
            win = np.convolve(cov[b0:b1 + 1], np.ones(k), "valid")
            s0 = b0 + int(np.argmax(win))
            blobs[i] = [s0, s0 + k - 1]
    if "legs" in ov:   # read off docs/contact/rigs.jpg: [[u0, u1], ...] as fractions of the figure's width
        blobs = [[int(u0 * W), int(u1 * W)] for u0, u1 in ov["legs"]]
    while len(blobs) > want:   # merge the closest neighbours
        gaps = [blobs[i + 1][0] - blobs[i][1] for i in range(len(blobs) - 1)]
        i = int(np.argmin(gaps))
        blobs[i:i + 2] = [[blobs[i][0], blobs[i + 1][1]]]
    legs = []
    for bx0, bx1 in blobs:
        sub = A[hip:, bx0:bx1 + 1]
        rows = np.nonzero(sub.any(1))[0]
        if not len(rows) or rows.max() < 0.08 * H:
            continue
        bottom = hip + rows.max() + 1
        widths = sub.sum(1)
        lo, hi = int(0.35 * (bottom - hip)), int(0.7 * (bottom - hip))
        knee = hip + (lo + int(np.argmin(widths[lo:hi])) if hi > lo else (bottom - hip) // 2)
        legs.append({"r": [U(bx0), V(hip - OV * H), U(bx1 + 1), V(bottom)], "p": [U((bx0 + bx1) / 2), V(hip)], "knee": V(knee), "cx": (bx0 + bx1) / 2})
        rig["erase"].append([U(bx0 - 1), V(hip + OV * H), U(bx1 + 2), V(bottom)])
    mid = W / 2
    for side in (0, 1):
        group = [l for l in legs if (l["cx"] >= mid) == bool(side)]
        group.sort(key=lambda l: l["cx"])
        for k, l in enumerate(group):
            head_side = (l["cx"] >= mid) == (face > 0)
            l["role"] = ("fore" if head_side else "hind") if plan == "quad" else ("r" if l["cx"] >= mid else "l")
            l["near"] = (k % 2 == 0)
    # plausibility (2026-11-04, after LOOKING at rigs.jpg: the v0.50 cut-outs are fragments, a lion's head and mane,
    # metopes on their plinths, and the first guess animated plinths): legs only if they look like legs; otherwise
    # the figure is a CARD and walks on paper split-pin legs (live/src/rig.js), its picture untouched.
    ok = not ov.get("card") and ("legs" in ov or len(legs) >= 2 and all(0.03 * W <= (l["r"][2] - l["r"][0]) * a.shape[1] <= 0.22 * W and (l["r"][3] - l["p"][1]) * a.shape[0] >= 0.14 * H for l in legs))
    if not ok:
        rig["card"] = True
        rig["head"], rig["erase"] = None, []   # a fragment's top is not a head: the card moves as one piece
        return rig
    rig["legs"] = [{k: v for k, v in l.items() if k != "cx"} for l in legs]
    rig["hip"] = V(hip)
    if plan == "quad" and ov.get("head", True):   # the head: the head-side top corner, pivot low on its inner edge (the neck)
        hw, hh = int(0.26 * W), int(0.55 * (hip if hip else H))
        x0 = W - hw if face > 0 else 0
        sub = A[:hh, x0:x0 + hw]
        if sub.sum() > 0.15 * hw * hh:
            px = x0 if face > 0 else x0 + hw
            rig["head"] = {"r": [U(x0), V(0), U(x0 + hw), V(hh)], "p": [U(px), V(hh * 0.8)]}
            ex0 = x0 + int(OV * W) if face > 0 else x0
            rig["erase"].append([U(ex0), V(0), U(ex0 + hw - int(OV * W)), V(hh - OV * H)])
    return rig


def rig_all(man, sheet=True):
    out = []
    for sid, s in man.get("sprites", {}).items():
        plan = plan_for(sid)
        if not plan or s.get("cut") in ("cameo", "slab"):
            s.pop("rig", None)
            continue
        im = Image.open(os.path.join(ROOT, "live", s["file"]) if not os.path.isabs(s["file"]) else s["file"]).convert("RGBA")
        rig = analyze(np.asarray(im), plan, OVERRIDE.get(sid))
        if rig is None:
            continue
        rig["plan"] = plan
        s["rig"] = rig
        out.append((sid, im, rig))
    if sheet and out:
        cell = 260
        sh = Image.new("RGB", (cell * 5, cell * ((len(out) + 4) // 5)), (40, 52, 40))
        dr = ImageDraw.Draw(sh)
        for i, (sid, im, rig) in enumerate(out):
            t = im.copy()
            t.thumbnail((cell - 10, cell - 26))
            ox, oy = (i % 5) * cell + 5, (i // 5) * cell + 5
            sh.paste(t, (ox, oy), t)
            P = lambda u, v: (ox + u * t.width, oy + v * t.height)
            for e in rig["erase"]:
                dr.rectangle([P(e[0], e[1]), P(e[2], e[3])], outline=(90, 90, 90))
            if rig.get("hip"):
                dr.line([P(0, rig["hip"]), P(1, rig["hip"])], fill=(255, 220, 60))
            for l in rig["legs"]:
                col = (255, 80, 60) if l["role"] in ("fore", "r") else (80, 160, 255)
                dr.rectangle([P(l["r"][0], l["r"][1]), P(l["r"][2], l["r"][3])], outline=col, width=2 if l["near"] else 1)
                dr.line([P(l["r"][0], l["knee"]), P(l["r"][2], l["knee"])], fill=col)
                dr.ellipse([P(*l["p"])[0] - 3, P(*l["p"])[1] - 3, P(*l["p"])[0] + 3, P(*l["p"])[1] + 3], fill=(255, 255, 255))
            for part, col in (("head", (120, 255, 120)), ("hem", (255, 120, 255))):
                if rig.get(part):
                    r = rig[part]["r"]
                    dr.rectangle([P(r[0], r[1]), P(r[2], r[3])], outline=col, width=2)
                    q = P(*rig[part]["p"])
                    dr.ellipse([q[0] - 3, q[1] - 3, q[0] + 3, q[1] + 3], fill=col)
            dr.text((ox, oy + cell - 22), f"{sid} {rig['plan']} legs {len(rig['legs'])} face {'>' if rig['face'] > 0 else '<'}", fill=(255, 255, 255))
        os.makedirs(os.path.join(ROOT, "docs", "contact"), exist_ok=True)
        sh.save(os.path.join(ROOT, "docs", "contact", "rigs.jpg"), quality=84)
    return {sid: len(r["legs"]) for sid, _, r in out}


def main():
    f = os.path.join(TEX, "manifest.json")
    man = json.load(open(f, encoding="utf-8"))
    got = rig_all(man)
    json.dump(man, open(f, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("rigs", got)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    main()
