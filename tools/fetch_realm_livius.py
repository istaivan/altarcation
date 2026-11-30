#!/usr/bin/env python3
"""The realms' walls from Livius.org (Jona Lendering's photographs, CC0): no rate limit, provenance kept per file.
  python tools/fetch_realm_livius.py      -> assets_src/pd/<realm>/<slug>.jpg + .json (then build_art --unseen, LOOK, keep)
The march: the Nereid Monument and Payava's tomb at Xanthus (c. 390-360 BCE, Greek hoplites in a Persian satrapy).
Olympus: the Siphnian and Athenian treasuries at Delphi (gods, giants, Heracles, Theseus) and the Delphi museum."""
import json, os, sys, time
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tools"))
sys.argv = [sys.argv[0]]
import fetch_pd as F
L = "https://www.livius.org/pictures/"
ALBUMS = {
    "anabasis": [L + "turkey/kinik-xanthus/xanthus-nereid-monument/", L + "turkey/kinik-xanthus/xanthus-payava-s-tomb-relief/", L + "turkey/kinik-xanthus/xanthus-payava-s-tomb/"],
    "olympus": [L + "greece/delphi/delphi-016-treasury-of-the-siphnians/", L + "greece/delphi/delphi-020-treasury-of-the-athenians/", L + "greece/delphi/delphi-200-delphi-museum-pieces/"],
}
def main():
    for realm, albums in ALBUMS.items():
        d = os.path.join(F.OUT, realm); os.makedirs(d, exist_ok=True); n = 0
        for a in albums:
            for x in F.livius_album(a):
                name = F.slug(x["title"]) + ".jpg"
                if name in F.DENIED: continue
                dst = os.path.join(d, name)
                if not os.path.exists(dst):
                    data = F.get(x["url"], binary=True); time.sleep(0.8)
                    if not data or not F.save_image(data, dst): continue
                    x["work"] = realm; x["file"] = f"assets_src/pd/{realm}/{name}"
                    json.dump(x, open(dst[:-4] + ".json", "w", encoding="utf-8"), indent=1, ensure_ascii=False)
                n += 1
        print(realm, n, flush=True)
if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace"); main()
