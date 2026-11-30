#!/usr/bin/env python3
"""Sitting 2: a second, faster door to licence-clean photographs of the works: Openverse (api.openverse.org),
the open-licence image index. Filtered SERVER-SIDE to CC0, the Public Domain Mark and plain CC BY; Wikimedia-hosted
results are skipped (tools/fetch_pd.py owns those, politely). Every file gets the same provenance record as
fetch_pd.py and lands in assets_src/pd/<work>/ beside them.

  python tools/fetch_openverse.py [--only ur,kizil]

Anonymous Openverse allows ~20 requests a minute and ~200 a day: this makes about 3 per work.
"""
import json
import os
import sys
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets_src", "pd")
UA = "AltarcationAssetFetch/0.80 (single-developer game; provenance kept per file) python-urllib"
PER_WORK = 90
Q = {
    "gobekli": ["Göbekli Tepe", "Gobekli Tepe pillar", "Sanliurfa museum neolithic"],
    "jericho": ["Tell es-Sultan Jericho", "Tower of Jericho", "Jericho neolithic"],
    "cashtal": ["Cashtal yn Ard", "Isle of Man chambered cairn", "Manx cross"],
    "ur": ["Ziggurat of Ur", "Royal Cemetery of Ur", "Standard of Ur"],
    "knossos": ["Knossos palace", "Knossos fresco", "Minoan fresco Heraklion"],
    "chysauster": ["Chysauster", "Carn Euny", "Cornwall Iron Age village"],
    "kizil": ["Kizil caves", "Kizil Grottoes mural", "Tocharian"],
    "khorsabad": ["Khorsabad", "Lamassu Louvre", "Dur-Sharrukin relief", "Sargon II relief", "Assyrian winged bull"],
    "numantia": ["Numancia ruinas", "Numantia Soria", "Numancia yacimiento", "Numancia casa celtibérica"],   # 2026-11-04: the broad ones drew any Iberian object
    "babylon": ["Ishtar Gate", "Processional Way Babylon", "Babylon lion glazed brick"],
    "persepolis": ["Persepolis", "Apadana Persepolis", "Persepolis relief", "Persepolis lion bull", "Persepolis column capital"],
    "cerveteri": ["Cerveteri necropolis", "Banditaccia", "Etruscan tomb Cerveteri"],
    "mausoleum": ["Mausoleum of Halicarnassus", "Halicarnassus frieze British Museum", "Mausolus", "Mausoleum Bodrum", "Amazonomachy frieze"],
    "parthenon": ["Parthenon frieze", "Parthenon metope", "Parthenon Acropolis", "Elgin marbles", "Parthenon pediment"],
    "bassae": ["Temple of Apollo Epicurius",   # 2026-11-04: bare "Bassae" matched Catalan "bassa" (pond)
               "Bassae frieze British Museum", "Phigalian marbles", "Bassai temple Arcadia"],
    "nineveh_palaces": ["Assyrian relief British Museum", "Nineveh relief", "Lachish relief"],
    "pergamon_acropolis": ["Pergamon acropolis", "Pergamon theatre", "Telephus frieze"],
    "olympia_altis": ["Olympia Greece ruins", "Olympia Heraion", "Olympia Philippeion"],
}
OK = {"cc0", "pdm", "by"}


def get(url, binary=False, timeout=60):
    for i in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                d = r.read()
                return d if binary else d.decode("utf-8", "replace")
        except Exception as e:
            if i == 2:
                print("  FAIL", url[:100], e, flush=True)
                return None
            time.sleep(8 * (i + 1))


# files a person LOOKED AT and deleted as not the work (a Catalan pond for "Bassai", a Bucharest monastery for
# "Numantia"...): never downloaded again. Written by tools/review_apply.py.
_DF = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets_src", "pd", "DELETED.json")
DENIED = set(json.load(open(_DF, encoding="utf-8"))) if os.path.exists(_DF) else set()


def slug(s):
    import re
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:80] or "img"


def main():
    only = set(sys.argv[sys.argv.index("--only") + 1].split(",")) if "--only" in sys.argv else None
    for work, qs in Q.items():
        if only and work not in only:
            continue
        d = os.path.join(OUT, work)
        os.makedirs(d, exist_ok=True)
        kept = 0
        print(f"== {work}", flush=True)
        for q in qs:
            if kept >= PER_WORK:
                break
            url = "https://api.openverse.org/v1/images/?" + urllib.parse.urlencode({"q": q, "license": "cc0,pdm,by", "page_size": 20, "mature": "false"})
            txt = get(url)
            time.sleep(3.5)
            if not txt:
                continue
            try:
                res = json.loads(txt).get("results", [])
            except ValueError:
                continue
            for r in res:
                if kept >= PER_WORK or r.get("license") not in OK or "wikimedia" in (r.get("provider") or "") or "wikimedia" in (r.get("url") or ""):
                    continue
                if (r.get("width") or 1000) < 700:
                    continue
                name = slug((r.get("title") or "") + "-" + (r.get("id") or "")[:8])
                dst = os.path.join(d, name + ".jpg")
                if name + ".jpg" in DENIED:   # looked at and deleted as not the work (assets_src/pd/DELETED.json)
                    continue
                if not os.path.exists(dst):
                    data = get(r["url"], binary=True, timeout=90)
                    time.sleep(0.6)
                    if not data or data[:2] != b"\xff\xd8":
                        continue
                    open(dst, "wb").write(data)
                lic = {"cc0": "CC0 1.0", "pdm": "Public Domain Mark 1.0", "by": "CC BY " + (r.get("license_version") or "")}[r["license"]]
                rec = {"title": r.get("title"), "page": r.get("foreign_landing_url"), "url": r.get("url"), "license": lic.strip(),
                       "license_url": r.get("license_url"), "artist": (r.get("creator") or "")[:200], "credit": r.get("attribution", "")[:300],
                       "description": "", "date": "", "source": "Openverse / " + (r.get("provider") or "?"), "work": work, "file": f"assets_src/pd/{work}/{name}.jpg"}
                json.dump(rec, open(dst[:-4] + ".json", "w", encoding="utf-8"), indent=1, ensure_ascii=False)
                kept += 1
        print(f"  kept {kept}", flush=True)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    main()
