#!/usr/bin/env python3
"""Pictures of the FIGURES the bestiary and the people still lack (ROADMAP SOON k2), searched by name on Wikimedia
Commons, licence read file by file (public domain, CC0, PDM, plain CC BY: never SA / NC / ND).

  python tools/fetch_figures.py [--only ur_anzu,cerveteri_charun]   -> assets_src/pd/<work>/<slug>.jpg + .json

Every query names a figure in its OWN work or culture (Ur's Anzu is the copper Imdugud relief from al-Ubaid; Charun is
in Cerveteri's Tomb of the Reliefs; a legionary of the Numantine war is on the Altar of Domitius Ahenobarbus, c. 100
BCE). Nothing here reaches the game unseen: tools/pick_grid.py draws them, tools/cutouts.py CUTS names the ones kept.
Slow on purpose (Wikimedia's rate limit): run it in the background.
"""
import json
import os
import sys
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tools"))
ONLY = set(sys.argv[sys.argv.index("--only") + 1].split(",")) if "--only" in sys.argv else None
sys.argv = [sys.argv[0]]
import fetch_pd as F   # polite api() with backoff, get(), license_ok(), save_image(), slug(), strip(), DENIED

PER_QUERY = 4
RETRY = []
FIGS = {   # art id -> (work folder, Commons file searches)
    "ur_anzu": ("ur", ["Imdugud relief al-Ubaid", "Anzu lion-headed eagle Ubaid copper"]),
    "gobekli_fox": ("gobekli", ["Göbekli Tepe fox relief", "Gobekli Tepe pillar fox"]),
    "gobekli_scorpion": ("gobekli", ["Göbekli Tepe scorpion"]),
    "gobekli_snake": ("gobekli", ["Göbekli Tepe snakes pillar", "Gobekli Tepe snake relief"]),
    "gobekli_aurochs": ("gobekli", ["Göbekli Tepe pillar 2 bull fox crane", "Gobekli Tepe aurochs"]),
    "gobekli_hunter": ("gobekli", ["Urfa man statue Balıklıgöl", "Urfa Man Şanlıurfa Museum"]),
    "kizil_elephant": ("kizil", ["Kizil caves elephant", "Kizil mural elephant"]),
    "kizil_monkey": ("kizil", ["Kizil caves monkey jataka", "Kizil mural monkey"]),
    "kizil_deer": ("kizil", ["Kizil caves deer", "Kizil jataka deer"]),
    "kizil_naga": ("kizil", ["Kizil naga king", "Kizil caves dragon"]),
    "knossos_griffin": ("knossos", ["Knossos throne room griffin", "griffin fresco Knossos"]),
    "knossos_dolphin": ("knossos", ["Knossos dolphin fresco", "dolphin fresco queen's megaron Knossos"]),
    "persepolis_homa_griffin": ("persepolis", ["Persepolis griffin capital", "Homa capital Persepolis"]),
    "khorsabad_apkallu": ("khorsabad", ["winged genie Khorsabad Louvre", "Apkallu Dur-Sharrukin"]),
    "cerveteri_charun": ("cerveteri", ["Tomba dei Rilievi Cerveteri", "Charun Etruscan relief"]),
    "cerveteri_panther": ("cerveteri", ["Caeretan hydria panther", "Etruscan panther Cerveteri"]),
    "numantia_legionary": ("numantia", ["Altar of Domitius Ahenobarbus soldiers", "Domitius Ahenobarbus relief Louvre"]),
    "numantia_numantine_wolf": ("numantia", ["Numancia cerámica pintada caballo", "Numantine painted pottery"]),
    "numantia_iberian": ("numantia", ["Osuna reliefs Iberian warrior", "Iberian warrior relief Osuna"]),
    "numantia_celtiberian": ("numantia", ["Celtiberian warrior", "Lusitanian warrior statue"]),
    "cashtal_irish_elk": ("cashtal", ["Manx cross stag", "Gaut's cross Michael Isle of Man"]),
    "cashtal_manx_fisher": ("cashtal", ["Thorwald's Cross Andreas", "Manx cross figure"]),
    "parthenon_owl": ("parthenon", ["owl skyphos Attic", "glaux skyphos"]),
    "babylon_chaldean": ("babylon", ["kudurru Nebuchadnezzar figure", "Babylonian priest relief"]),
    # glyphs for the sigils still drawn as pictograms (tools/cutouts.py GLYPH_CUTS)
    "glyph_tower": ("jericho", ["Tower of Jericho Tell es-Sultan"]),
    "glyph_cup": ("chysauster", ["Rillaton cup", "Bronze Age gold cup Cornwall"]),
    # ── sitting 5: the arcade layer (docs/INSPIRATIONS.md). Heroes, the realms' creatures, bosses and friends: every one
    #    a figure in a great work within 500 years of 404 BCE.
    "hero_heracles": ("olympia", ["Heracles metope Olympia Atlas apples", "Heracles Olympia metope Louvre"]),
    "hero_medea": ("olympus", ["Medea chariot Lucanian calyx krater Cleveland", "Medea vase Policoro painter"]),
    "hero_atalanta": ("olympus", ["Atalanta lekythos Douris Cleveland", "Atalanta Peleus wrestling vase"]),
    "hero_penthesilea": ("mausoleum", ["Penthesilea painter kylix Achilles", "Achilles Penthesilea Exekias amphora"]),
    "hades_thanatos": ("hades", ["Euphronios krater Sarpedon Hypnos Thanatos", "Sarpedon krater Hypnos Thanatos"]),
    "hades_tuchulcha": ("hades", ["Tuchulcha Tomba dell'Agamennone", "Tomba dell'Orco Tuchulcha"]),
    "hades_charon": ("hades", ["Charon lekythos", "Charon white-ground lekythos"]),
    "hades_theseus": ("hades", ["Theseus vase painting", "Theseus Codrus painter kylix"]),
    "anabasis_scythed_chariot": ("anabasis", ["Alexander Mosaic Darius chariot", "Persian chariot relief Persepolis"]),
    "anabasis_xenophon": ("anabasis", ["Nereid Monument hoplite", "Greek hoplite relief Nereid Monument"]),
    "anabasis_hoplite": ("anabasis", ["hoplite vase painting", "Riace bronze warrior"]),
    "olympus_medusa": ("olympus", ["Gorgon pediment Corfu Artemis temple", "Medusa Corfu pediment"]),
    "olympus_chimera": ("olympus", ["Chimera of Arezzo", "Chimera Arezzo bronze"]),
    "olympus_harpy": ("olympus", ["Harpy Tomb Xanthos relief", "Harpy monument British Museum"]),
    "olympus_pegasus": ("olympus", ["Pegasus Bellerophon relief", "Pegasus vase painting"]),
    "olympus_circe": ("olympus", ["Circe Odysseus vase", "Circe Kabeiric skyphos"]),
    "olympus_hermes": ("olympus", ["Hermes Praxiteles Olympia", "Hermes and the Infant Dionysus"]),
    "olympus_satyr": ("olympus", ["satyr vase painting red figure", "Dancing Satyr Mazara"]),
    "olympus_daedalus": ("olympus", ["Daedalus Icarus relief Villa Albani", "Daedalus Icarus Pompeii fresco"]),
    "olympus_cyclops": ("olympus", ["Eleusis amphora Polyphemus", "Polyphemus blinding vase"]),
}
# the three realms' WALLS (eight files a query): great works of the Underworld, of Xenophon's march, of the gods above
WALLS = {
    "hades": ["Underworld krater Munich Antikensammlungen", "Tomba dell'Orco Tarquinia", "Altamura krater underworld", "Apulian volute krater Hades Persephone", "Tomba dei Demoni Azzurri Tarquinia"],
    "anabasis": ["Nereid Monument frieze British Museum", "Alexander Sarcophagus battle", "Heroon of Trysa frieze", "Payava tomb British Museum relief"],
    "olympus": ["Siphnian Treasury frieze Delphi", "Parthenon east frieze gods", "Gigantomachy vase painting", "Delphi treasury of the Athenians metopes"],
}
FIGS.update({f"walls_{w}_{i}": (w, [q]) for w, qs in WALLS.items() for i, q in enumerate(qs)})
WALL_PER_QUERY = 8


def search_files(q, n):
    r = F.api(action="query", generator="search", gsrsearch=q, gsrnamespace=6, gsrlimit=max(8, n * 2), prop="imageinfo",
              iiprop="url|extmetadata|size|mime", iiurlwidth=F.WIDTH)
    out = []
    for p in sorted((r.get("query", {}) or {}).get("pages", []), key=lambda p: p.get("index", 99)):
        ii = (p.get("imageinfo") or [None])[0]
        if not ii or ii.get("mime") not in ("image/jpeg", "image/png", "image/tiff"):
            continue
        em = ii.get("extmetadata", {})
        out.append({"title": p["title"], "page": ii.get("descriptionurl"), "url": ii.get("thumburl") or ii.get("url"),
                    "width": ii.get("width"), "height": ii.get("height"), "license": F.strip(em.get("LicenseShortName", {}).get("value")),
                    "license_url": F.strip(em.get("LicenseUrl", {}).get("value")), "artist": F.strip(em.get("Artist", {}).get("value"))[:200],
                    "credit": F.strip(em.get("Credit", {}).get("value"))[:200], "description": F.strip(em.get("ImageDescription", {}).get("value"))[:300],
                    "source": "Wikimedia Commons", "query": q})
    return out


def main():
    got = {}
    for fid, (folder, queries) in FIGS.items():
        if ONLY and fid not in ONLY:
            continue
        d = os.path.join(F.OUT, folder)
        os.makedirs(d, exist_ok=True)
        names = []
        per = WALL_PER_QUERY if fid.startswith("walls_") else PER_QUERY
        for q in queries:
            kept = 0
            for x in search_files(q, per):
                if kept >= per or not F.license_ok(x["license"]) or (x.get("width") or 0) < 500:
                    continue
                name = F.slug(x["title"]) + ".jpg"
                if name in F.DENIED:
                    continue
                dst = os.path.join(d, name)
                if not os.path.exists(dst):
                    data = F.get(x["url"], binary=True)
                    time.sleep(3.0)
                    if not data:   # upload.wikimedia.org throttles (429): one slow retry, then the end-of-run pass
                        time.sleep(25); data = F.get(x["url"], binary=True)
                    if not data or not F.save_image(data, dst):
                        RETRY.append((x, dst)); continue
                    x["work"], x["figure"], x["file"] = folder, fid, f"assets_src/pd/{folder}/{name}"
                    json.dump(x, open(dst[:-4] + ".json", "w", encoding="utf-8"), indent=1, ensure_ascii=False)
                names.append(name); kept += 1
            time.sleep(1.0)
        got[fid] = names
        print(f"{fid:26s} {len(names)}  " + " | ".join(n[:50] for n in names), flush=True)
    for x, dst in RETRY:   # the throttled ones, slowly
        time.sleep(20)
        data = F.get(x["url"], binary=True)
        if data and F.save_image(data, dst):
            x["work"], x["figure"], x["file"] = os.path.basename(os.path.dirname(dst)), x.get("figure"), os.path.relpath(dst, ROOT).replace(os.sep, "/")
            json.dump(x, open(dst[:-4] + ".json", "w", encoding="utf-8"), indent=1, ensure_ascii=False)
            print("  retried", os.path.basename(dst), flush=True)
    json.dump(got, open(os.path.join(ROOT, "tools", "_stage", "figures.json"), "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    print("FIGURES", sum(len(v) for v in got.values()))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    main()
