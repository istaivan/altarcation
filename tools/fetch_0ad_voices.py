#!/usr/bin/env python3
"""Fetch 0 A.D.'s four civ voice sets. CC BY-SA 3.0, Wildfire Games.

The ogg and the xml beside it are stored byte for byte. A processed copy, if a
later pass makes one, stays CC BY-SA too. Where the spoken words were never
published, the file's own name is the meaning.

  python tools/fetch_0ad_voices.py
"""
import hashlib
import json
import os
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets_src", "voice_0ad")
API = "https://api.github.com/repos/0ad/0ad/contents/binaries/data/mods/public/audio/voice/{lang}"
RAW = "https://raw.githubusercontent.com/0ad/0ad/master/binaries/data/mods/public/audio/voice/{lang}/{path}"
LANGS = ("greek", "latin", "persian", "napatan")
CREDIT = "Wildfire Games, https://www.wildfiregames.com/"
LICENCE = "CC BY-SA 3.0"
NOTE = {
    "greek": "Greek female lines are modern pronunciation. Male lines are the civ barks. Where the words are unpublished, the filename is the meaning.",
    "latin": "Scipio's legion at Numantia. Known forum list (topic 18631) names several of these; where a file is not on that list, the filename is the meaning.",
    "persian": "Persepolis and the Great King's men on the march. The filename is the meaning.",
    "napatan": "No work is Kushite. Held for a Kushite envoy at Persepolis' Apadana (the east stair shows Kush bringing tribute). The filename is the meaning.",
}
UA = {"User-Agent": "altarcation-fetch (DPS; voice provenance)"}


def get(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def listing(lang):
    rows = json.loads(get(API.format(lang=lang)).decode("utf-8"))
    civ = next(r for r in rows if r["name"] == "civ" and r["type"] == "dir")
    files = json.loads(get(civ["url"]).decode("utf-8"))
    return [f for f in files if f["type"] == "file" and f["name"].endswith((".ogg", ".xml"))]


def main():
    os.makedirs(OUT, exist_ok=True)
    proven = []
    for lang in LANGS:
        folder = os.path.join(OUT, lang, "civ")
        os.makedirs(folder, exist_ok=True)
        for f in listing(lang):
            dest = os.path.join(folder, f["name"])
            data = get(RAW.format(lang=lang, path="civ/" + f["name"]))
            with open(dest, "wb") as o:
                o.write(data)
            proven.append({
                "file": f"assets_src/voice_0ad/{lang}/civ/{f['name']}",
                "upstream": f"binaries/data/mods/public/audio/voice/{lang}/civ/{f['name']}",
                "sha1": hashlib.sha1(data).hexdigest(),
                "bytes": len(data),
                "licence": LICENCE,
                "credit": CREDIT,
                "note": NOTE[lang],
            })
            print(lang, f["name"], len(data))
    licence_note = (
        "These voice files are from 0 A.D. (Wildfire Games), path "
        "binaries/data/mods/public/audio/voice/{greek,latin,persian,napatan}/civ/.\n"
        "Licence: CC BY-SA 3.0. Credit: Wildfire Games, https://www.wildfiregames.com/\n"
        "The files in this folder are the upstream bytes. A processed copy stays CC BY-SA 3.0.\n"
        "Greek female lines are modern pronunciation. Where the spoken words were not published,\n"
        "the filename is the meaning.\n"
    )
    with open(os.path.join(OUT, "LICENSE.txt"), "w", encoding="utf-8", newline="\n") as f:
        f.write(licence_note)
    with open(os.path.join(OUT, "PROVENANCE.json"), "w", encoding="utf-8") as f:
        json.dump({"credit": CREDIT, "licence": LICENCE, "files": proven}, f, indent=1)
    ogg = [p for p in proven if p["file"].endswith(".ogg")]
    print("files", len(proven), "ogg", len(ogg))


if __name__ == "__main__":
    main()
