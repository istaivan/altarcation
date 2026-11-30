#!/usr/bin/env python3
"""docs/STORIES.md: for every feature of the arcade layer, the PUBLIC-DOMAIN passage it rests on, quoted from the texts
tools/fetch_stories.py kept in assets_src/stories/ (Project Gutenberg). A passage is found by a phrase that is in it.

  python tools/stories_md.py
"""
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets_src", "stories")

# (feature, story slug, phrases to find the passage by, in order of preference)
PASSAGES = [
    ("The march (the commando run home through enemy country)", "anabasis", ["The sea! the sea!", "Thalatta", "the sea"]),
    ("Scythed chariots: the tank, as the ancients met it", "anabasis", ["scythe", "scythed"]),
    ("Fire-pots (the grenade)", "thucydides", ["sulphur", "brimstone", "pitch"]),
    ("The Delium fire-tube (the flame weapon)", "thucydides", ["bellows", "great beam"]),
    ("The Cyclopes' thunderbolt, in pieces (the six-piece super-weapon)", "theogony", ["Cyclopes", "thunder and lightning"]),
    ("Sown dragon's teeth (the monster generators)", "metamorphoses", ["teeth", "serpent's teeth"]),
    ("The Gorgon's head (the screen-clearing magic)", "metamorphoses", ["Gorgon", "Medusa"]),
    ("Daedalus' wings, and the wax (flight with a limit)", "metamorphoses2", ["wax", "Icarus"]),
    ("The ring of Gyges (the invisibility amulet)", "republic", ["Gyges"]),
    ("Heracles wrestles Death (Death, whom weapons cannot kill)", "alcestis", ["wrestle", "Death"]),
    ("Heracles the glutton (the hungry hero's narrator)", "frogs", ["hungry", "pea-soup", "eat"]),
    ("Charon's fare (the shop in the Underworld)", "frogs", ["obol", "two obols"]),
    ("Circe's swine and Hermes' moly (the transformation curse and its cure)", "odyssey", ["Moly", "moly"]),
    ("The shades (the ghosts)", "odyssey", ["gibbering", "bats", "squeak"]),
    ("The Harpies (the thieves)", "argonautica", ["Harpies", "harpies"]),
    ("Medea (the sorceress hero)", "argonautica", ["maiden Medea", "daughter of Aeetes", "Medea"]),
    ("Bellerophon, Pegasus and the Chimaera (the fire-breathing boss)", "bulfinch", ["Chimæra", "Chimaera", "Chimera"]),
    ("Atalanta (the swift hero)", "bulfinch", ["Atalanta"]),
    ("Circe's palace, retold in a later age", "tanglewood", ["Circe"]),
    ("The Minotaur's labyrinth, retold", "tanglewood", ["labyrinth", "Minotaur"]),
    ("Perseus and the Gorgon, retold for children (1856)", "heroes", ["Gorgon", "Medusa"]),
    ("Heracles and the golden apples (the strongest hero)", "wonder_book", ["Hercules"]),
]


def body(text):
    a = text.find("*** START OF"); b = text.find("*** END OF")
    if a >= 0:
        text = text[text.find("\n", a) + 1:]
    if b >= 0:
        text = text[:text.find("*** END OF")]
    return text


def passage(text, phrases, width=700):
    for ph in phrases:
        i = text.find(ph)
        if i < 0:
            continue
        a = text.rfind("\n\n", 0, i); a = 0 if a < 0 else a + 2
        b = text.find("\n\n", i); b = len(text) if b < 0 else b
        if b - a > width:   # a long paragraph: centre a window on the phrase
            a = max(a, i - width // 2); b = min(b, a + width)
        return re.sub(r"\s+", " ", text[a:b]).strip()
    return None


def main():
    meta = {r["slug"]: r for r in json.load(open(os.path.join(SRC, "STORIES.json"), encoding="utf-8"))}
    out = ["# The stories behind the arcade layer", "",
           "Every feature ALTARCATION v0.95 took in spirit from an arcade game of the 1980s is re-told through an ancient",
           "story (or a later public-domain retelling of one). The passage it rests on is quoted below from a public-domain",
           "text, fetched from Project Gutenberg by `tools/fetch_stories.py` and kept in `assets_src/stories/`.",
           "The table of which arcade idea became which feature is `docs/INSPIRATIONS.md`.", ""]
    found = 0
    for feat, slug, phrases in PASSAGES:
        m = meta.get(slug)
        f = os.path.join(SRC, slug + ".txt")
        if not m or not os.path.exists(f):
            out += [f"## {feat}", "", f"*({slug}: text not fetched yet)*", ""]; continue
        p = passage(body(open(f, encoding="utf-8", errors="replace").read()), phrases)
        who = ", ".join(m.get("authors") or []) + ((" (tr. " + ", ".join(m["translators"]) + ")") if m.get("translators") else "")
        out += [f"## {feat}", "", f"From *{m['title']}*, {who}. [Project Gutenberg #{m['id']}]({m['page']}), {m['license']}.", ""]
        out += ["> " + (p or "(the phrase was not found in this edition)"), ""]
        found += bool(p)
    open(os.path.join(ROOT, "docs", "STORIES.md"), "w", encoding="utf-8").write("\n".join(out) + "\n")
    print(f"STORIES.md: {found} / {len(PASSAGES)} passages quoted")


if __name__ == "__main__":
    main()
