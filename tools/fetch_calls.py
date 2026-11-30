#!/usr/bin/env python3
"""Real animal calls under the ancient-language cries (POLYASSET "Closer to real": record + calls).

  python tools/fetch_calls.py     -> assets_src/calls/<animal>/<file> + .provenance.json, then polyasset calls slices them
                                     into live/assets/audio/calls/<animal>_<n>.wav (masters; polyitch -opus twins them)

Wikimedia Commons audio categories, licence read on each file's own page (public domain, CC0 or plain CC BY; never
SA / NC / ND). The Akkadian or Greek cry stays the voice; the real call sits under it, quieter (audio.js).
"""
import json
import os
import subprocess
import sys
import time
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tools"))
ONLY = set(sys.argv[sys.argv.index("--only") + 1].split(",")) if "--only" in sys.argv else None
sys.argv = [sys.argv[0]]
import fetch_pd as F   # its polite api(): POST, maxlag, Retry-After backoff; and its licence rule

ANIMALS = {
    "lion": ["Audio files of lions", "Sounds of lions"], "dog": ["Audio files of dogs", "Dog barks"],
    "horse": ["Audio files of horses", "Horse sounds"], "cattle": ["Audio files of cattle", "Cow sounds"],
    "pig": ["Audio files of pigs", "Pig sounds"], "donkey": ["Audio files of donkeys", "Donkey sounds"],
    "eagle": ["Audio files of Accipitridae", "Audio files of eagles"], "owl": ["Audio files of owls", "Audio files of Strigidae"],
    "frog": ["Audio files of frogs", "Audio files of Anura"],
}
# 2026-11-04 (sitting 4): recordings chosen by READING their titles, tags and provenance on Openverse (Freesound),
# pinned by exact title so a search never again hands back a "Zombie (Or Monster Or Lion) Roar". (Openverse query, title)
PIN = {
    "lion": ("lion roar zoo", "Lions Roar at Lincoln Park Zoo.wav"),                         # Terwelp, field recording, real lions
    "owl": ("little owl call", "Little Owl 210811_0307.wav"),                                # klankbeeld: Athene noctua, Athena's owl
    "frog": ("marsh frog", "Biophonic invasion Marsh frog Rhine river Switzerland"),         # Pelophylax ridibundus, the Frogs' frog
    "eagle": ("eagle call", "short toed eagles.wav"),                                        # falconbeard: Circaetus gallicus, Spain
}
OUT = os.path.join(ROOT, "assets_src", "calls")
LIVE = os.path.join(ROOT, "live", "assets", "audio", "calls")
POLYASSET = r"D:\DPS Polyasset UE5 Tool\tools\polyasset.ps1"


def files_in(cat):
    r = F.api(action="query", generator="categorymembers", gcmtitle="Category:" + cat, gcmtype="file", gcmlimit=50,
              prop="imageinfo", iiprop="url|extmetadata|mime|size")
    out = []
    for p in (r.get("query", {}) or {}).get("pages", []):
        ii = (p.get("imageinfo") or [None])[0]
        if not ii or not str(ii.get("mime", "")).startswith(("audio/", "application/ogg")) or ii.get("size", 0) > 6_000_000:
            continue
        em = ii.get("extmetadata", {})
        out.append({"title": p["title"], "page": ii.get("descriptionurl"), "url": ii.get("url"),
                    "license": F.strip(em.get("LicenseShortName", {}).get("value")), "artist": F.strip(em.get("Artist", {}).get("value"))[:200]})
    return out


def main():
    os.makedirs(LIVE, exist_ok=True)
    cj = os.path.join(LIVE, "calls.json")
    made = json.load(open(cj, encoding="utf-8-sig")) if os.path.exists(cj) else {}
    for animal, cats in ANIMALS.items():
        if ONLY and animal not in ONLY:
            continue
        d = os.path.join(OUT, animal)
        os.makedirs(d, exist_ok=True)
        got = None
        if animal in PIN:   # the pinned recording, found by its exact title
            import urllib.parse
            q, title = PIN[animal]
            txt = F.get("https://api.openverse.org/v1/audio/?" + urllib.parse.urlencode({"q": q, "license": "cc0,pdm,by", "page_size": 20, "mature": "false"}))
            time.sleep(4)
            for r in json.loads(txt or "{}").get("results", []):
                if r.get("title") == title and r.get("license") in ("cc0", "pdm", "by"):
                    lic = {"cc0": "CC0 1.0", "pdm": "Public Domain Mark 1.0", "by": "CC BY " + (r.get("license_version") or "")}[r["license"]]
                    got = {"title": r["title"], "page": r.get("foreign_landing_url"), "url": r["url"], "license": lic.strip(), "artist": (r.get("creator") or "")[:200],
                           "source": "Openverse / " + (r.get("provider") or "?")}
                    break
            if not got:
                print(f"  {animal}: the pinned recording '{title}' was not found", flush=True)
                continue
        for cat in ([] if got else cats):
            for f in files_in(cat):
                if F.license_ok(f["license"]):
                    got = f
                    break
            if got:
                break
        if not got:   # Openverse audio: CC0 / PDM / CC BY filtered server-side, previews download without any login
            import urllib.parse
            q = {"lion": "lion roar", "dog": "dog bark", "horse": "horse neigh", "cattle": "cow moo", "pig": "pig grunt", "donkey": "donkey bray",
                 "eagle": "hawk scream", "owl": "owl hoot", "frog": "frog croak"}[animal]
            txt = F.get("https://api.openverse.org/v1/audio/?" + urllib.parse.urlencode({"q": q, "license": "cc0,pdm,by", "page_size": 10, "mature": "false"}))
            time.sleep(4)
            try:
                for r in json.loads(txt or "{}").get("results", []):
                    if r.get("license") in ("cc0", "pdm", "by") and (r.get("duration") or 0) < 60000 and r.get("url"):
                        lic = {"cc0": "CC0 1.0", "pdm": "Public Domain Mark 1.0", "by": "CC BY " + (r.get("license_version") or "")}[r["license"]]
                        got = {"title": r.get("title"), "page": r.get("foreign_landing_url"), "url": r["url"], "license": lic.strip(), "artist": (r.get("creator") or "")[:200],
                               "source": "Openverse / " + (r.get("provider") or "?")}
                        break
            except ValueError:
                pass
        if not got:
            print(f"  {animal}: no licence-clean recording found", flush=True)
            continue
        ext = os.path.splitext(got["url"])[1].lower() or ".ogg"
        src = os.path.join(d, animal + ext)
        if not os.path.exists(src):
            data = F.get(got["url"], binary=True, tries=4)
            if not data:
                continue
            open(src, "wb").write(data)
        json.dump(got, open(src + ".provenance.json", "w", encoding="utf-8"), indent=1, ensure_ascii=False)
        # polyasset calls: slice into single vocalisations, ranked and mastered
        prefix = os.path.join(LIVE, animal)
        cp = subprocess.run(["powershell", "-ExecutionPolicy", "Bypass", "-File", POLYASSET, "calls", src, "-o", prefix, "--max", "3"],
                            capture_output=True, text=True, cwd=os.path.dirname(os.path.dirname(POLYASSET)))
        n = len([x for x in os.listdir(LIVE) if x.startswith(animal + "_") and x.endswith(".wav")])
        made[animal] = {"source": got["page"], "license": got["license"], "artist": got["artist"], "calls": n}
        print(f"  {animal}: {got['license']}  {n} calls  {got['title'][:60]}", flush=True)
        if n == 0:
            print("    polyasset said:", (cp.stdout + cp.stderr)[-300:], flush=True)
        time.sleep(1.0)
    json.dump(made, open(cj, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    print("CALLS", {k: v["calls"] for k, v in made.items()})


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    main()
