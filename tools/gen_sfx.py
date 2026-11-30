#!/usr/bin/env python3
"""Every sound effect, synthesised (numpy): era-flavoured where the era has a sound.

  python tools/gen_sfx.py        -> live/assets/sfx/<id>.wav (masters) + manifest.json
  then polyitch -opus            -> .ogg (itch) + .opus (exe) twins beside each master

The lyre is Karplus-Strong (a plucked gut string); the salpinx (the Greek war trumpet) is a band-limited
sawtooth with lip vibrato; bronze is inharmonic partials (1, 2.76, 5.40, 8.93) with long decay; stone is
filtered brown noise with grinding amplitude modulation. Mastered to a common peak (-1 dBFS).
"""
import json
import os
import sys
import wave

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "live", "assets", "sfx")
SR = 44100
rng = np.random.default_rng(404)


def t(d):
    return np.arange(int(SR * d)) / SR


def env(n, a=0.005, r=0.2, shape=4.0):
    e = np.ones(n)
    na = max(1, int(a * SR))
    e[:na] = np.linspace(0, 1, na)
    tail = np.exp(-np.arange(n) / (r * SR) * shape / 4)
    return e * tail


def lp(x, cut):
    a = np.exp(-2 * np.pi * cut / SR)
    y = np.zeros_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a) * x[i] + a * acc
        y[i] = acc
    return y


def lp_fast(x, cut):   # one-pole via cumulative trick on short buffers is fine; use scipy if present
    try:
        from scipy.signal import lfilter
        a = np.exp(-2 * np.pi * cut / SR)
        return lfilter([1 - a], [1, -a], x)
    except Exception:
        return lp(x, cut)


def hp(x, cut):
    return x - lp_fast(x, cut)


def bp(x, lo, hi):
    return lp_fast(hp(x, lo), hi)


def noise(d):
    return rng.standard_normal(int(SR * d))


def brown(d):
    w = rng.standard_normal(int(SR * d))
    b = np.cumsum(w)
    b -= lp_fast(b, 20)
    return b / (np.max(np.abs(b)) + 1e-9)


def ks(freq, d, damp=0.996, bright=0.5):
    """Karplus-Strong plucked string: the lyre (and the bow's string, and the sling's cord)."""
    n = int(SR * d)
    p = max(2, int(SR / freq))
    buf = (rng.random(p) * 2 - 1) * 1.0
    buf = lp_fast(buf, 1500 + bright * 6000)
    out = np.zeros(n)
    for i in range(n):
        v = buf[i % p]
        out[i] = v
        buf[i % p] = damp * 0.5 * (v + buf[(i + 1) % p])
    return out


def bronze(freq, d, decay=1.6):
    x = t(d)
    s = sum(a * np.sin(2 * np.pi * freq * r * x) * np.exp(-x * decay * r ** 0.6) for r, a in [(1, 1), (2.76, 0.55), (5.40, 0.3), (8.93, 0.16)])
    return s * env(len(x), 0.002, d)


def salpinx(freqs, durs, vib=5.5):
    out = []
    for f, d in zip(freqs, durs):
        x = t(d)
        ph = 2 * np.pi * np.cumsum(f * (1 + 0.012 * np.sin(2 * np.pi * vib * x))) / SR
        saw = sum(np.sin(k * ph) / k for k in range(1, 14))
        e = np.minimum(1, x / 0.04) * np.minimum(1, (d - x) / 0.06)
        out.append(lp_fast(saw * e, 2600))
    return np.concatenate(out)


def grind(d, rate=9):
    x = t(d)
    b = brown(d)
    am = 0.55 + 0.45 * np.sin(2 * np.pi * rate * x + 3 * np.sin(2 * np.pi * 1.3 * x))
    return lp_fast(b * am, 900) + 0.15 * bp(noise(d), 300, 2500) * am


def clicks(d, n, f_lo=2000, f_hi=7000, decay=0.004):
    out = np.zeros(int(SR * d))
    for _ in range(n):
        at = int(rng.random() * (len(out) - 600))
        f = f_lo + rng.random() * (f_hi - f_lo)
        k = np.arange(600) / SR
        out[at:at + 600] += np.sin(2 * np.pi * f * k) * np.exp(-k / decay) * (0.4 + rng.random() * 0.6)
    return out


def thud(f=70, d=0.35):
    x = t(d)
    return np.sin(2 * np.pi * f * x * (1 - 0.4 * x / d)) * np.exp(-x * 14) + 0.3 * lp_fast(noise(d), 400) * np.exp(-x * 30)


def mix(*parts):
    n = max(len(p) for p in parts)
    out = np.zeros(n)
    for p in parts:
        out[:len(p)] += p
    return out


def at(x, delay):
    return np.concatenate([np.zeros(int(SR * delay)), x])


def whoosh(d, lo=300, hi=3000):
    x = t(d)
    nz = noise(d)
    seg = 8
    out = np.zeros_like(nz)
    for i in range(seg):
        a, b = i * len(nz) // seg, (i + 1) * len(nz) // seg
        c = lo + (hi - lo) * np.sin(np.pi * (i + 0.5) / seg)
        out[a:b] = bp(nz, c * 0.6, c * 1.4)[a:b]
    return out * np.sin(np.pi * x / d) ** 2


DORIAN = [293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25, 587.33]   # D Dorian on the lyre

SOUNDS = {
    "lyre_pluck": lambda: ks(DORIAN[int(rng.integers(0, 8))], 1.6, 0.997, 0.4),
    "swing": lambda: whoosh(0.28, 400, 2600) * 0.8,
    "sling": lambda: mix(whoosh(0.32, 200, 900) * (1 + np.sin(2 * np.pi * 14 * t(0.32))) * 0.4, at(clicks(0.05, 1, 1500, 2500, 0.01), 0.3)),
    "bow": lambda: mix(ks(82.4, 0.6, 0.99, 0.7) * 0.9, thud(110, 0.15) * 0.5),
    "thunder": lambda: mix(clicks(0.35, 60, 1500, 9000, 0.002) * 0.6, lp_fast(brown(1.8), 160) * env(int(SR * 1.8), 0.01, 1.8) * 1.4),
    "empty": lambda: clicks(0.06, 1, 2500, 3000, 0.003),
    "hurt": lambda: mix(thud(90, 0.25), bp(noise(0.22), 500, 1400) * env(int(SR * 0.22), 0.01, 0.2) * 0.6),
    "death": lambda: mix(salpinx([220, 196, 147], [0.25, 0.25, 0.6]) * 0.25, at(thud(55, 0.6), 0.7)),
    "petrify": lambda: mix(clicks(0.6, 40, 1800, 6000, 0.003) * 0.7, grind(0.6, 20) * 0.5),
    "hit_flesh": lambda: thud(120, 0.18),
    "hit_stone": lambda: mix(clicks(0.1, 4, 3000, 8000, 0.002), thud(180, 0.1) * 0.4),
    "rope_snap": lambda: mix(ks(196, 0.35, 0.98, 0.9), clicks(0.04, 2, 3000, 5000, 0.002)),
    "amphora_break": lambda: mix(clicks(0.5, 70, 1500, 6000, 0.006) * 0.8, at(lp_fast(noise(0.5), 1200) * env(int(SR * 0.5), 0.01, 0.4) * 0.5, 0.03)),
    "crash": lambda: mix(thud(48, 0.9) * 1.2, lp_fast(noise(0.8), 1400) * env(int(SR * 0.8), 0.002, 0.5) * 0.7, clicks(0.7, 30, 800, 4000, 0.01) * 0.5),
    "slip": lambda: mix(np.sin(2 * np.pi * np.cumsum(np.linspace(900, 300, int(SR * 0.4))) / SR) * env(int(SR * 0.4), 0.01, 0.4) * 0.4, at(thud(80, 0.2), 0.38)),
    "drink": lambda: mix(*[at(np.sin(2 * np.pi * np.cumsum(np.linspace(260, 180, int(SR * 0.12))) / SR) * env(int(SR * 0.12), 0.01, 0.1), k * 0.22) for k in range(3)]),
    "ammo": lambda: clicks(0.3, 14, 900, 2200, 0.006),
    "treasure": lambda: mix(bronze(1318, 0.9, 3), at(bronze(1760, 0.8, 3) * 0.6, 0.08)),
    "key": lambda: mix(bronze(987, 0.7, 4), at(bronze(1480, 0.6, 4) * 0.7, 0.06), at(bronze(1175, 0.6, 4) * 0.5, 0.12)),
    "weapon_up": lambda: salpinx([392, 523.25, 659.25], [0.12, 0.12, 0.45]) * 0.6,
    "door": lambda: grind(1.0, 7) * 0.9,
    "pushwall": lambda: grind(2.0, 4) * 1.0,
    "locked": lambda: mix(thud(95, 0.15), at(thud(95, 0.15), 0.16)),
    "nope": lambda: thud(140, 0.12) * 0.6,
    "chime": lambda: bronze(880, 1.2, 2),
    "buzz": lambda: lp_fast(np.sign(np.sin(2 * np.pi * 110 * t(0.35))), 900) * env(int(SR * 0.35), 0.005, 0.3) * 0.4,
    "solved": lambda: mix(ks(DORIAN[0], 1.2), at(ks(DORIAN[2], 1.2), 0.13), at(ks(DORIAN[4], 1.4), 0.26), at(ks(DORIAN[7], 1.6), 0.39)),
    "victory": lambda: mix(*[at(ks(f, 2.2), i * 0.02) for i, f in enumerate([DORIAN[0], DORIAN[3], DORIAN[4], DORIAN[7]])], at(salpinx([440, 587.33], [0.3, 0.9]) * 0.4, 0.4)),
    "fanfare": lambda: salpinx([392, 392, 523.25, 392, 659.25], [0.18, 0.12, 0.3, 0.15, 0.8]) * 0.7,
    "popup": lambda: mix(whoosh(0.18, 1500, 5000) * 0.7, at(clicks(0.03, 1, 1800, 2400, 0.004), 0.15)),
    "bite": lambda: mix(clicks(0.05, 2, 1200, 2000, 0.004), at(lp_fast(noise(0.3), 300) * (0.6 + 0.4 * np.sin(2 * np.pi * 40 * t(0.3))) * env(int(SR * 0.3), 0.01, 0.3), 0.04)),
    "arrow": lambda: mix(np.sin(2 * np.pi * np.cumsum(np.linspace(2400, 1600, int(SR * 0.25))) / SR) * 0.15 * env(int(SR * 0.25), 0.01, 0.25), at(thud(150, 0.12), 0.24)),
    "switch": lambda: mix(clicks(0.05, 1, 1200, 1600, 0.004), at(clicks(0.05, 1, 2000, 2400, 0.003), 0.05)),
    "page_turn": lambda: whoosh(0.25, 2000, 7000) * 0.6,
    "pause": lambda: ks(DORIAN[0] / 2, 0.6, 0.99),
    "start": lambda: salpinx([293.66, 440, 587.33], [0.18, 0.18, 0.6]) * 0.6,
    # v0.95 the arcade layer (live/src/arcade.js)
    "eat": lambda: mix(*[at(lp_fast(noise(0.07), 1800) * env(int(SR * 0.07), 0.003, 0.06) * 0.7, k * 0.13) for k in range(3)]),
    "spit": lambda: mix(bp(noise(0.25), 1500, 5000) * env(int(SR * 0.25), 0.005, 0.2) * 0.8, thud(130, 0.1) * 0.4),
    "gorgon": lambda: mix(clicks(1.0, 90, 1500, 7000, 0.003) * 0.7, grind(1.0, 26) * 0.6, at(salpinx([110, 98], [0.3, 0.7]) * 0.5, 0.05)),
    "amulet_on": lambda: mix(bronze(1046.5, 1.2, 2), at(bronze(1568, 1.1, 2) * 0.6, 0.1), at(bronze(2093, 1.0, 2) * 0.4, 0.2)),
    "amulet_off": lambda: mix(bronze(1568, 0.8, 4) * 0.5, at(bronze(1046.5, 0.9, 4) * 0.4, 0.12)),
    "chariot_mount": lambda: mix(clicks(0.25, 6, 600, 1500, 0.01), at(thud(90, 0.25), 0.1)),
    "chariot_wheels": lambda: mix(grind(0.6, 18) * 0.6, *[at(thud(70, 0.08) * 0.5, k * 0.15) for k in range(4)]),
    "chest_open": lambda: mix(grind(0.45, 12) * 0.7, at(bronze(660, 0.6, 5) * 0.4, 0.4)),
    "piece_get": lambda: mix(salpinx([523.25, 659.25, 783.99], [0.1, 0.1, 0.4]) * 0.5, at(clicks(0.2, 12, 3000, 8000, 0.002) * 0.6, 0.05)),
    "fire_whoosh": lambda: mix(whoosh(0.45, 200, 1400) * 0.9, lp_fast(noise(0.45), 900) * env(int(SR * 0.45), 0.02, 0.4) * 0.6, clicks(0.45, 18, 1000, 4000, 0.004) * 0.4),
    "kick": lambda: mix(whoosh(0.15, 300, 1500) * 0.6, at(thud(85, 0.18), 0.1)),
    "clang": lambda: mix(bronze(740, 0.5, 6), bronze(1110, 0.4, 7) * 0.6),
    "shimmer": lambda: mix(*[at(bronze(f, 0.5, 5) * 0.35, i * 0.05) for i, f in enumerate([1318, 1568, 1760, 2093, 2637])]),
    "lair_crumble": lambda: mix(grind(1.2, 8) * 0.8, clicks(1.2, 50, 800, 5000, 0.006) * 0.6, thud(55, 0.6)),
    "oink": lambda: lp_fast(np.sign(np.sin(2 * np.pi * np.cumsum(np.linspace(180, 120, int(SR * 0.25))) / SR)) * (0.5 + 0.5 * np.sin(2 * np.pi * 28 * t(0.25))), 1100) * env(int(SR * 0.25), 0.01, 0.2) * 0.5,
    "wing_flap": lambda: mix(*[at(whoosh(0.18, 150, 900) * 0.7, k * 0.22) for k in range(2)]),
    "wax": lambda: mix(lp_fast(noise(1.2), 700) * env(int(SR * 1.2), 0.2, 0.9) * 0.4, clicks(1.2, 30, 2000, 6000, 0.002) * 0.3),
    "land": lambda: mix(thud(70, 0.3), whoosh(0.2, 200, 800) * 0.4),
    "fall": lambda: mix(np.sin(2 * np.pi * np.cumsum(np.linspace(900, 120, int(SR * 1.1))) / SR) * env(int(SR * 1.1), 0.02, 1.0) * 0.4, at(thud(50, 0.5), 1.0)),
    "thief": lambda: mix(*[at(ks(f, 0.25, 0.97, 0.8) * 0.6, i * 0.07) for i, f in enumerate([587.33, 659.25, 783.99, 659.25])]),
    "shade": lambda: mix(np.sin(2 * np.pi * np.cumsum(np.linspace(1800, 2600, int(SR * 0.3))) / SR) * env(int(SR * 0.3), 0.01, 0.3) * 0.3, bp(noise(0.3), 2000, 6000) * env(int(SR * 0.3), 0.01, 0.3) * 0.3),
    "thanatos": lambda: mix(*[at(lp_fast(noise(0.35), 500) * env(int(SR * 0.35), 0.05, 0.3) * 0.8, k * 0.45) for k in range(3)], at(salpinx([73.4], [1.2]) * 0.25, 0.1)),
    "coin_buy": lambda: mix(*[at(bronze(f, 0.4, 6) * 0.5, i * 0.06) for i, f in enumerate([2637, 2349, 2794])]),
    # v1.00: the Fates' net, and the klepsydra as it starts to run
    "net": lambda: mix(whoosh(0.22, 400, 2200) * 0.6, ks(164.8, 0.4, 0.985, 0.6) * 0.5, at(thud(90, 0.12), 0.18)),
    "water_clock": lambda: mix(*[at(np.sin(2 * np.pi * np.cumsum(np.linspace(520, 380, int(SR * 0.16))) / SR) * env(int(SR * 0.16), 0.01, 0.14) * 0.45, k * 0.22) for k in range(4)], bronze(880, 0.8, 3) * 0.25),
    # the cousins' court: a low swell (the barditus, not a recording), a pin of the eagle brooch, two oar-slaps
    "barditus": lambda: mix(lp_fast(brown(0.7), 160) * env(int(SR * 0.7), 0.14, 0.55) * 1.2, lp_fast(noise(0.7), 420) * env(int(SR * 0.7), 0.22, 0.5) * 0.28),
    "fibula": lambda: mix(bronze(1560, 0.16, 9) * 0.45, at(clicks(0.04, 2, 3200, 6400, 0.002) * 0.35, 0.015)),
    "oar": lambda: mix(at(lp_fast(noise(0.11), 680) * env(int(SR * 0.11), 0.004, 0.09) * 0.85, 0.0), at(lp_fast(noise(0.15), 480) * env(int(SR * 0.15), 0.006, 0.13) * 0.75, 0.2)),
}


def write(path, x):
    x = np.asarray(x, dtype=np.float64)
    peak = np.max(np.abs(x)) or 1.0
    x = x / peak * 0.89   # -1 dBFS
    n = int(SR * 0.01)
    if len(x) > 2 * n:
        x[-n:] *= np.linspace(1, 0, n)
    pcm = (x * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())


def main():
    only = [a for a in sys.argv[1:] if not a.startswith("-")]
    os.makedirs(OUT, exist_ok=True)
    ids = []
    for sid, fn in SOUNDS.items():
        if only and sid not in only:
            continue
        variants = 3 if sid in ("lyre_pluck", "hit_stone", "bite", "chime") else 1
        for v in range(variants):
            name = sid if v == 0 else f"{sid}_v{v}"
            write(os.path.join(OUT, name + ".wav"), fn())
            ids.append(name)
    man = os.path.join(OUT, "manifest.json")
    if only and os.path.exists(man):
        old = json.load(open(man, encoding="utf-8")).get("ids") or []
        drop = set()
        for sid in only:
            drop.add(sid)
            drop.update(x for x in old if x.startswith(sid + "_v"))
        ids = [x for x in old if x not in drop] + ids
    with open(man, "w", encoding="utf-8") as f:
        json.dump({"ids": ids, "note": "synthesised by tools/gen_sfx.py; .ogg on itch, .opus in the exe"}, f, indent=1)
    print("sfx", len(ids))


if __name__ == "__main__":
    main()
