#!/usr/bin/env python3
"""The itch page's pictures, in one folder Douglas can upload from as it stands.

    python tools/itch_page.py [--deck <harvest>] [--play <harvest>]

Reads the harness's own frames (PLATFORM_PRESENTATION_PLAYBOOK: store art is shot by the harness, chosen
by LOOKING), never a hand-made picture:
  --deck  tools/probe_itch.mjs output (the square deck at 2160 x 2160, and the title at 1260 x 1000)
  --play  tools/probe.mjs --size 1920x1080 output (the walk through the works, realms and toys)
and writes, at the project root, itch-page-v<X_YY>/ with numbered folders in upload order:
  1 - cover 630x500 (ItchSize)/   the cover, house token "ItchSize" (Cat Blaster's naming)
  2 - splash explanations 2160x2160/   the title and every briefing page, in deck order
  3 - gameplay 1920x1080/   the picked gameplay frames, in deck order (Play01 ...)
plus README.txt (what each is, and the upload order). A copy of the JPEGs goes to docs/itch-page/v<X_YY>/
(ARCHIVE_FULL only: package_zips FULL_SKIP has itch-page). The PNG harvests are evidence: they move to
tools/_perf/itch-harvest-v<X_YY>/ and are never zipped.
The GAMEPLAY picks are by name, after looking at a contact sheet of the harvest. A frame with anything that
reads as lettering is left out (61-klepsydra's band, 2026-11-06), as are flashes and weapon close-ups.
"""
import os
import re
import shutil
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SLUG = "Altarcation"

# deck frame stem -> name on the page, in deck order (fps_feel.js BRIEF order)
DECK = [
    ("deck-00-title", "Title"),
    ("deck-01-brief-0", "Walk"), ("deck-02-brief-1", "Look"), ("deck-03-brief-2", "Use"), ("deck-04-brief-3", "Sling"),
    ("deck-05-brief-4", "Shield"), ("deck-06-brief-5", "Lamp"), ("deck-07-brief-6", "WaxTablet"), ("deck-08-brief-7", "Rebus"),
    ("deck-09-brief-8", "SunRite"), ("deck-10-brief-9", "TurningHead"), ("deck-11-brief-10", "KnossosTiles"),
    ("deck-12-brief-11", "BronzeDiscs"), ("deck-13-brief-12", "PauseAndJourney"),
    ("deck-14-count-en-naming", "LineCountEnglish"),
    ("deck-14b-count-greek-named-in-greek", "LineCountGreekNamedInGreek"),
    ("deck-14c-count-greek-tens-rod", "LineCountGreekTensRod"),
    ("deck-14d-count-greek-named-in-english", "LineCountGreekNamedInEnglish"),
    ("deck-14e-count-akkadian-named-in-akkadian", "LineCountAkkadian"),
    ("deck-14f-count-sumerian-thousands-rod", "LineCountSumerian"),
]
# gameplay frame stem -> name, chosen by looking (docs: ROADMAP v1.60 log)
PLAY = [
    ("02-nineveh-start", "NinevehCorridor"), ("11-nineveh", "LionHuntRelief"), ("14-babylon", "IshtarGateBricks"),
    ("06-ur", "UrStandard"), ("09-kizil", "KizilCaves"), ("13-pergamon", "PergamonFrieze"), ("17-mausoleum", "MausoleumBeasts"),
    ("16-cerveteri", "CerveteriTomb"), ("30-olympia-temple", "TempleOfZeus"), ("56-stall", "TempleAndStall"),
    ("51-realm-march", "MarchChariot"), ("71-copper-pedestal", "CopperPedestal"), ("72-aspis-summit", "ShieldOfAchilles"),
    ("76-warp", "Warp"), ("33-look-voxel", "VoxelLook"), ("63-spring", "AsclepiusSpring"),
]


def version():
    txt = open(os.path.join(ROOT, "live", "version.js"), encoding="utf-8").read()
    return re.search(r"VERSION\s*=\s*'([^']+)'", txt).group(1)


def jpg(src, dst, size=None):
    im = Image.open(src).convert("RGB")
    if size and im.size != size:
        im = im.resize(size, Image.LANCZOS)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    im.save(dst, quality=92, optimize=True, progressive=True)
    return im.size, os.path.getsize(dst)


def arg(k, d):
    return sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d


def main():
    ver = version()
    vus = ver.replace(".", "_")
    deck = os.path.join(ROOT, arg("--deck", f"docs/itch-page/_harvest-deck-v{vus.replace('_', '')}"))
    play = os.path.join(ROOT, arg("--play", "docs/itch-page/_harvest-1080"))
    out = os.path.join(ROOT, f"itch-page-v{vus}")
    if os.path.exists(out):
        sys.exit(f"{out} exists: this version's page is already made (KEEP-FOREVER)")
    d_cover = os.path.join(out, "1 - cover 630x500 (ItchSize)")
    d_deck = os.path.join(out, "2 - splash explanations 2160x2160")
    d_play = os.path.join(out, "3 - gameplay 1920x1080")
    made, missing = [], []
    cover = os.path.join(deck, "cover-src-title-1260x1000.png")
    if os.path.isfile(cover):
        made.append(jpg(cover, os.path.join(d_cover, f"{SLUG}_Title - ItchSize 630 x 500.jpg"), (630, 500)))
    else:
        missing.append(cover)
    for i, (stem, name) in enumerate(DECK, 1):
        src = os.path.join(deck, stem + ".png")
        if not os.path.isfile(src):
            missing.append(src); continue
        made.append(jpg(src, os.path.join(d_deck, f"{SLUG}_Splash{i:02d}_{name} - 2160 x 2160.jpg"), (2160, 2160)))
    for i, (stem, name) in enumerate(PLAY, 1):
        src = os.path.join(play, stem + ".png")
        if not os.path.isfile(src):
            missing.append(src); continue
        made.append(jpg(src, os.path.join(d_play, f"{SLUG}_Play{i:02d}_{name} - Itch 1920 x 1080.jpg"), (1920, 1080)))
    if missing:
        sys.exit("missing frames:\n  " + "\n  ".join(missing))
    with open(os.path.join(out, "README.txt"), "w", encoding="utf-8") as f:
        f.write(f"""ALTARCATION v{ver}: the itch.io page's pictures (shot by the game's own harness, muted Chrome)

1 - cover 630x500 (ItchSize)
    The cover image. itch.io: Edit game > Cover image. Upload it to the screenshots as well if it should
    show on the page (uploading any screenshot hides the cover there).

2 - splash explanations 2160x2160
    The title and every page of the splash deck (X forward, Z back): the fourteen briefing pages, then the
    line-count page six ways (English; Greek with each row's language named in Greek; a Greek rod lit;
    Greek digits with the names in English; Akkadian; Sumerian). The gold switch with the lyre at one end
    is the new name switch (N).

3 - gameplay 1920x1080
    Sixteen frames across the works and the realms, in the order a player meets them: Nineveh's corridor,
    the Lion Hunt, Babylon, Ur, Kizil, Pergamon, the Mausoleum, Cerveteri, Olympia, the March, the copper
    pedestal, the shield of Achilles, the warp, the voxel look, Asclepius' spring.

Upload order is the filename order. No frame carries a word: pictures, key-caps and the version only.
""")
    # the archive's copy (JPEGs only)
    arch = os.path.join(ROOT, "docs", "itch-page", f"v{vus}")
    if os.path.exists(arch):
        shutil.rmtree(arch)
    shutil.copytree(out, arch)
    # the PNG harvests are evidence: out of every zip
    ev = os.path.join(ROOT, "tools", "_perf", f"itch-harvest-v{vus}")
    os.makedirs(ev, exist_ok=True)
    for h in (deck, play):
        if os.path.isdir(h) and os.path.dirname(h) == os.path.join(ROOT, "docs", "itch-page"):
            shutil.move(h, os.path.join(ev, os.path.basename(h)))
    total = sum(b for _, b in made)
    print(f"ITCH PAGE OK v{ver}: {len(made)} pictures, {total / 1e6:.1f} MB -> {out}")


if __name__ == "__main__":
    main()
