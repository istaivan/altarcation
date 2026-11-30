#!/usr/bin/env python3
"""The public-domain STORIES behind the arcade layer (docs/INSPIRATIONS.md): each feature borrowed in spirit from an
arcade game is re-told through an ancient story, and the story is fetched, kept with its provenance, and the passage
that carries the feature is quoted in docs/STORIES.md (tools/stories_md.py).

  python tools/fetch_stories.py        -> assets_src/stories/<slug>.txt + STORIES.json

Project Gutenberg plain texts (public domain in the US; no login), found by title through the Gutendex catalogue API.
"""
import json
import os
import sys
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets_src", "stories")
UA = "AltarcationStoryFetch/0.95 (single-developer game; provenance kept) python-urllib"

# slug -> (Gutendex search, an author word that must appear, what the game takes from it)
STORIES = {
    "anabasis": ("Anabasis Xenophon", "xenophon", "the Ten Thousand fight their way home through Persia (the march); scythed chariots at Cunaxa; Thalatta!"),
    "thucydides": ("History of the Peloponnesian War", "thucydides", "pitch-and-sulphur fire at Plataea (2.77); the flame-tube at Delium (4.100); the Olympic truce (5.49)"),
    "theogony": ("Hesiod Homeric Hymns Homerica", "hesiod", "the Cyclopes forge Zeus's thunder and lightning (Theogony 139-146, 501-506); Tartarus"),
    "odyssey": ("Odyssey", "homer", "Circe's swine and Hermes' moly (X); the shades of the dead (XI); the Cyclops (IX)"),
    "metamorphoses": ("Metamorphoses Ovid", "ovid", "Daedalus and Icarus (VIII); Cadmus sows the dragon's teeth (III); Perseus and the Gorgon (IV-V)"),
    "metamorphoses2": ("#26073", "ovid", "Daedalus and Icarus (VIII 183-235): the wings of wax"),
    "republic": ("Republic Plato", "plato", "the ring of Gyges (II, 359d): invisibility"),
    "alcestis": ("Alcestis", "euripides", "Heracles wrestles Death (Thanatos) at the tomb"),
    "frogs": ("Frogs Aristophanes", "aristophanes", "Heracles the glutton; Charon's two obols; brekekekex koax koax"),
    "bulfinch": ("Age of Fable", "bulfinch", "Bellerophon, Pegasus and the Chimaera; Atalanta; Medea"),
    "wonder_book": ("Wonder-Book for Girls and Boys", "hawthorne", "The Chimaera; The Gorgon's Head (a later epoch's retelling)"),
    "tanglewood": ("Tanglewood Tales", "hawthorne", "Circe's Palace; The Minotaur; The Dragon's Teeth"),
    "heroes": ("The Heroes Greek fairy tales", "kingsley", "Perseus; the Argonauts; Theseus"),
    "argonautica": ("Argonautica", "apollonius", "Medea, the sorceress (the hero who spends magic)"),
}


def get(url, binary=False):
    for i in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=90) as r:
                b = r.read()
                return b if binary else b.decode("utf-8", "replace")
        except Exception as e:
            if i == 2:
                print("  FAIL", url[:90], e, flush=True)
                return None
            time.sleep(4 + 4 * i)


def main():
    os.makedirs(OUT, exist_ok=True)
    sj = os.path.join(OUT, "STORIES.json")
    rows = json.load(open(sj, encoding="utf-8")) if os.path.exists(sj) else []
    done = {r["slug"] for r in rows}
    for slug, (q, author, use) in STORIES.items():
        if slug in done:
            continue
        if q.startswith("#"):   # a known ebook number (the search found the wrong volume)
            txt = get("https://gutendex.com/books/" + q[1:]); hits = [json.loads(txt)] if txt else []
        else:
            txt = get("https://gutendex.com/books/?" + urllib.parse.urlencode({"search": q})); hits = json.loads(txt or "{}").get("results", [])
        time.sleep(1.5)
        hits = [h for h in hits if any(author in (a.get("name") or "").lower() for a in h.get("authors", [])) and "en" in h.get("languages", [])]
        if not hits:
            print(f"  {slug}: nothing found", flush=True); continue
        h = sorted(hits, key=lambda b: -b.get("download_count", 0))[0]
        fmt = h.get("formats", {})
        url = next((u for k, u in fmt.items() if k.startswith("text/plain")), None)
        if not url:
            print(f"  {slug}: no plain text", flush=True); continue
        dst = os.path.join(OUT, slug + ".txt")
        if not os.path.exists(dst):
            data = get(url, binary=True)
            time.sleep(1.5)
            if not data:
                continue
            open(dst, "wb").write(data)
        rows.append({"slug": slug, "id": h["id"], "title": h["title"], "authors": [a["name"] for a in h.get("authors", [])],
                     "translators": [a["name"] for a in h.get("translators", [])], "page": f"https://www.gutenberg.org/ebooks/{h['id']}",
                     "license": "public domain in the US (Project Gutenberg)", "file": f"assets_src/stories/{slug}.txt", "use": use,
                     "kb": round(os.path.getsize(dst) / 1024)})
        print(f"  {slug:14s} #{h['id']:6d} {h['title'][:60]}", flush=True)
        json.dump(rows, open(sj, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    json.dump(rows, open(os.path.join(OUT, "STORIES.json"), "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    print("STORIES", len(rows))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    main()
