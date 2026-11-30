#!/usr/bin/env python3
"""Fetch the public-domain / CC0 / CC BY source images of the three works, with provenance.

  python tools/fetch_pd.py                 # discover + download (skips files already here)
  python tools/fetch_pd.py --list          # discover only, print what would be taken

Sources
  Wikimedia Commons  categories of each work, walked one level deep plus category search; a file is
                     taken only when its own page's LicenseShortName is public domain, CC0, or CC BY
                     (no SA / NC / ND / GFDL).
  Livius.org         Jona Lendering's albums; a picture is taken only when its own page links CC0 1.0.

Writes  assets_src/pd/<work>/<slug>.jpg  and  assets_src/pd/<work>/<slug>.json  (provenance)
        assets_src/pd/MANIFEST.json      (one row per file); docs/PD_SOURCES.md is written from it
        by tools/pd_sources_md.py.
No credential, no cookie, no email. A plain user agent naming the project, as Wikimedia asks.
"""
import html
import io
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets_src", "pd")
UA = "AltarcationAssetFetch/0.50 (single-developer game; provenance kept per file) python-urllib"
API = "https://commons.wikimedia.org/w/api.php"
WIDTH = 1920
PER_WORK_CAP = 180   # sitting 2: x3 per work (the first three had ~33-71 on disk)


def W(cats, search, livius=()):
    return {"commons": list(cats), "search": list(search), "livius": list(livius)}


L = "https://www.livius.org/pictures/"
# Sitting 2 (2026-11-03): fifteen new works, and the first three enriched with their surroundings.
MORE = {
    "olympia_altis": W(["Heraion of Olympia", "Philippeion", "Treasuries of Olympia", "Stadium of Olympia", "Workshop of Phidias",
                        "Palaestra of Olympia", "Leonidaion", "Pelopion", "Nike of Paionios", "Echo Stoa"],
                       ["Olympia Heraion", "Olympia stadium", "Olympia Philippeion", "Olympia treasuries"],
                       [L + "greece/olympia/"]),
    "pergamon_acropolis": W(["Acropolis of Pergamon", "Telephus frieze", "Trajaneum (Pergamon)", "Theatre of Pergamon", "Library of Pergamon",
                             "Temple of Athena (Pergamon)"], ["Pergamon acropolis", "Telephos frieze", "Pergamon theatre"], [L + "turkey/bergama-pergamon/"]),
    "nineveh_palaces": W(["Lachish reliefs", "South-West Palace of Sennacherib", "Assyrian reliefs in the British Museum", "Nergal Gate",
                          "Garden party relief of Ashurbanipal"], ["Nineveh reliefs British Museum", "Sennacherib palace relief", "Lachish relief"],
                         [L + "iraq/mosul-nineveh/"]),
    "bassae": W(["Temple of Apollo Epicurius at Bassae", "Bassae frieze", "Temple of Apollo Epikourios"], ["Bassae temple", "Bassae frieze"],
                []),
    "parthenon": W(["Parthenon", "Parthenon frieze", "Parthenon metopes", "Elgin Marbles", "Parthenon sculptures in the British Museum",
                    "Carrey drawings of the Parthenon", "Parthenon pediments"], ["Parthenon frieze", "Parthenon metope", "Parthenon pediment"],
                   [L + "greece/athens/athens-acropolis/athens-parthenon/"]),
    "mausoleum": W(["Mausoleum at Halicarnassus", "Mausoleum of Halicarnassus frieze", "Mausoleum of Halicarnassus in the British Museum"],
                   ["Mausoleum Halicarnassus", "Halicarnassus Amazonomachy"], [L + "turkey/bodrum-halicarnassus/"]),
    "persepolis": W(["Apadana (Persepolis)", "Persepolis", "Reliefs of Persepolis", "Gate of All Nations", "Tachara"],
                    ["Persepolis Apadana", "Persepolis relief", "Persepolis lion bull"], [L + "iran/persepolis/persepolis-apadana/", L + "iran/persepolis/persepolis-gate-of-all-nations/", L + "iran/persepolis/persepolis-palace-of-darius/", L + "iran/persepolis/persepolis-hall-of-100-columns/", L + "iran/persepolis/persepolis-palace-of-xerxes/"]),
    "cerveteri": W(["Banditaccia necropolis", "Tomb of the Reliefs", "Cerveteri", "Sarcophagus of the Spouses", "Etruscan tombs in Cerveteri"],
                   ["Banditaccia", "Tomba dei Rilievi", "Cerveteri tumulus"], [L + "italy/cerveteri-caere/"]),
    "babylon": W(["Ishtar Gate", "Processional Way (Babylon)", "Mušḫuššu", "Babylon", "Lions of Babylon (glazed bricks)"],
                 ["Ishtar Gate", "Babylon processional way lion", "Mushhushshu"], [L + "iraq/babylon/"]),
    "numantia": W(["Numantia", "Celtiberians", "Celtiberian art", "Verracos", "Iberian art", "Lady of Elche", "Ancient coins of Hispania"],
                  ["Numantia ruins", "Celtiberian pottery Numantia", "verraco", "Iberian sculpture"], []),
    "khorsabad": W(["Dur-Sharrukin", "Lamassu", "Khorsabad reliefs in the Louvre", "Palace of Sargon II"],
                   ["Khorsabad lamassu", "Dur-Sharrukin relief", "Sargon II palace"], [L + "iraq/khorsabad/"]),
    "chysauster": W(["Chysauster Ancient Village", "Carn Euny", "Rillaton Cup", "Iron Age Cornwall", "Men-an-Tol", "Lanyon Quoit"],
                    ["Chysauster", "Carn Euny fogou", "Cornwall Iron Age village"]),
    "kizil": W(["Kizil Caves", "Tocharians", "Kizil cave paintings", "Tocharian donors", "Kumtura Caves"],
               ["Kizil caves murals", "Tocharian donors painting", "Kucha cave painting"]),
    "knossos": W(["Knossos", "Palace of Knossos", "Bull-Leaping Fresco", "Minoan frescos", "Minoan snake goddess figurines", "Throne room of Knossos"],
                 ["Knossos palace", "Knossos fresco", "Minoan bull leaping"], [L + "greece/knossos/"]),
    "ur": W(["Ziggurat of Ur", "Royal Cemetery at Ur", "Standard of Ur", "Ram in a Thicket", "Bull's head lyre of Ur", "Ur (Mesopotamia)"],
            ["Ziggurat of Ur", "Standard of Ur", "Royal Cemetery of Ur"], [L + "iraq/el-muqayyar-ur/"]),
    "cashtal": W(["Cashtal yn Ard", "Megalithic monuments in the Isle of Man", "Manx crosses", "Calf of Man Crucifixion", "King Orry's Grave",
                  "Meayll Circle"], ["Cashtal yn Ard", "Manx cross", "Isle of Man chambered cairn"]),
    "jericho": W(["Tell es-Sultan", "Tower of Jericho", "Ancient Jericho"], ["Tower of Jericho", "Tell es-Sultan Jericho"], [L + "israel/tel-es-sultan-jericho/"]),
    "gobekli": W(["Göbekli Tepe", "Göbekli Tepe pillars", "Şanlıurfa Archaeology Museum", "Neolithic of Anatolia"],
                 ["Göbekli Tepe pillar", "Gobekli Tepe enclosure", "Göbekli Tepe fox relief"], [L + "turkey/sanli-urfa-edessa/"]),
}

WORKS = {
    "olympia": {
        "commons": ["Temple of Zeus (Olympia)", "Temple of Zeus at Olympia", "Metopes of the Temple of Zeus at Olympia",
                    "Pediments of the Temple of Zeus at Olympia", "Statue of Zeus at Olympia",
                    "East pediment of the Temple of Zeus at Olympia", "West pediment of the Temple of Zeus at Olympia"],
        "search": ["Temple of Zeus Olympia", "Olympia metopes", "Olympia pediment sculptures", "Statue of Zeus Olympia"],
        "livius": ["https://www.livius.org/pictures/greece/olympia/olympia-temple-of-zeus/"],
    },
    "pergamon": {
        "commons": ["Pergamon Altar", "Gigantomachy frieze of the Pergamon Altar", "Telephus frieze",
                    "Pergamon Altar in the Pergamon Museum"],
        "search": ["Pergamon Altar", "Pergamon Altar Gigantomachy", "Pergamonaltar"],
        "livius": ["https://www.livius.org/pictures/turkey/bergama-pergamon/pergamon-altar/"],
    },
    "nineveh": {
        "commons": ["Lion Hunt of Ashurbanipal", "Lion hunt reliefs of Ashurbanipal", "Room C, North Palace of Nineveh",
                    "North Palace of Ashurbanipal", "Dying lioness (relief)"],
        "search": ["Ashurbanipal lion hunt", "Lion hunt of Ashurbanipal", "North Palace Nineveh reliefs"],
        "livius": ["https://www.livius.org/pictures/iraq/mosul-nineveh/nineveh-palace-of-assurbanipal/"],
    },
}
WORKS.update(MORE)
# `python tools/fetch_pd.py --only bassae,parthenon` fetches just those works
if "--only" in sys.argv:
    _only = set(sys.argv[sys.argv.index("--only") + 1].split(","))
    WORKS = {k: v for k, v in WORKS.items() if k in _only}


def get(url, binary=False, tries=3):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                data = r.read()
                return data if binary else data.decode("utf-8", "replace")
        except Exception as e:  # network trouble is reported, never fatal
            if i == tries - 1:
                print("  FAIL", url[:120], e)
                return None
            time.sleep(2 + 3 * i)


def api(**params):
    """POST (no 414 on long title lists), maxlag, and a real backoff on 429 (sitting 2: a GET loop at 1 s a call was
    answered 429 sixty-nine times in eighty lines; the crawl crawled). Honours Retry-After."""
    params.update(format="json", formatversion="2", maxlag="5")
    body = urllib.parse.urlencode(params).encode()
    for i in range(6):
        try:
            req = urllib.request.Request(API, data=body, headers={"User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded"})
            with urllib.request.urlopen(req, timeout=60) as r:
                txt = r.read().decode("utf-8", "replace")
            time.sleep(1.0)
            d = json.loads(txt)
            if d.get("error", {}).get("code") == "maxlag":
                time.sleep(6); continue
            return d
        except urllib.error.HTTPError as e:
            wait = int(e.headers.get("Retry-After") or 0) or (15 * (i + 1))
            print(f"  api {e.code}: waiting {wait}s", flush=True)
            time.sleep(wait)
        except Exception as e:
            time.sleep(5 * (i + 1))
    return {}


BAD_CAT = re.compile(r"(?i)nashville|replica|copy|copies|lego|miniature|stamps?\b|banknote|modern|night|arena|stadium,|garmisch|volgograd|detroit|"
                     r"munich|football|cinema|film|video game|people at|tourists|souvenir|hotel|restaurant|street|station|ship|selinunte|"
                     r"in popular culture|reconstruction drawings by .*20\d\d|\b(19[3-9]\d|20\d\d)\b")


def commons_gen(cats, cap):
    """Files and their licence metadata in ONE call per 50 files (generator=categorymembers + imageinfo),
    the category itself plus its direct subcategories."""
    out, seen_cats, seen = [], set(), set()
    queue = list(cats)
    sub_budget = 30
    while queue and len(out) < cap * 3:
        cat = queue.pop(0)
        if cat in seen_cats:
            continue
        seen_cats.add(cat)
        cont = {}
        while True:
            r = api(action="query", generator="categorymembers", gcmtitle=cat, gcmtype="file", gcmlimit=50, prop="imageinfo",
                    iiprop="url|extmetadata|size|mime", iiurlwidth=WIDTH, **cont)
            for p in (r.get("query", {}) or {}).get("pages", []):
                ii = (p.get("imageinfo") or [None])[0]
                if not ii or p["title"] in seen or ii.get("mime") not in ("image/jpeg", "image/png", "image/tiff"):
                    continue
                seen.add(p["title"])
                em = ii.get("extmetadata", {})
                out.append({"title": p["title"], "page": ii.get("descriptionurl"), "url": ii.get("thumburl") or ii.get("url"),
                            "width": ii.get("width"), "height": ii.get("height"), "license": strip(em.get("LicenseShortName", {}).get("value")),
                            "license_url": strip(em.get("LicenseUrl", {}).get("value")), "artist": strip(em.get("Artist", {}).get("value"))[:200],
                            "credit": strip(em.get("Credit", {}).get("value"))[:200], "description": strip(em.get("ImageDescription", {}).get("value"))[:300],
                            "date": strip(em.get("DateTimeOriginal", {}).get("value"))[:60], "source": "Wikimedia Commons"})
            if "continue" in r and len(out) < cap * 3:
                cont = {k: v for k, v in r["continue"].items() if k != "continue"}
            else:
                break
        if sub_budget > 0 and cat in cats:
            r = api(action="query", list="categorymembers", cmtitle=cat, cmtype="subcat", cmlimit=50)
            stem = [t for t in re.findall(r"[A-Za-zÀ-ž]{5,}", cat.replace("Category:", "")) if t.lower() not in ("temple", "palace", "ancient", "museum")]
            for m in r.get("query", {}).get("categorymembers", []):
                t = m["title"]
                # sitting 2: a subcategory must share the parent's distinctive word and must not be a replica,
                # a modern namesake, or an arena ("Parthenon (Nashville)", "Olympia Stadium, Volgograd" were real hits)
                if BAD_CAT.search(t) or (stem and not any(w.lower() in t.lower() for w in stem)):
                    continue
                if sub_budget > 0:
                    queue.append(t); sub_budget -= 1
    return out


def find_categories(names, searches):
    cats = []
    for n in names:
        r = api(action="query", titles="Category:" + n)
        pages = r.get("query", {}).get("pages", [])
        if pages and not pages[0].get("missing"):
            cats.append(pages[0]["title"])
    for s in searches:
        r = api(action="query", list="search", srnamespace=14, srsearch=s, srlimit=6)
        for hit in r.get("query", {}).get("search", []):
            cats.append(hit["title"])
    out = []
    for c in cats:
        if c not in out:
            out.append(c)
    return out


def walk(cat, depth, seen, files):
    if cat in seen or len(files) > 900:
        return
    seen.add(cat)
    cont = {}
    while True:
        r = api(action="query", list="categorymembers", cmtitle=cat, cmlimit=200, cmtype="file|subcat", **cont)
        for m in r.get("query", {}).get("categorymembers", []):
            if m["ns"] == 6:
                files.add(m["title"])
            elif m["ns"] == 14 and depth > 0:
                walk(m["title"], depth - 1, seen, files)
        if "continue" in r:
            cont = {"cmcontinue": r["continue"]["cmcontinue"]}
        else:
            break


def strip(s):
    return html.unescape(re.sub(r"<[^>]+>", "", s or "")).strip()


def commons_info(titles):
    out = []
    titles = sorted(titles)
    for i in range(0, len(titles), 40):
        r = api(action="query", titles="|".join(titles[i:i + 40]), prop="imageinfo",
                iiprop="url|extmetadata|size|mime", iiurlwidth=WIDTH)
        for p in r.get("query", {}).get("pages", []):
            ii = (p.get("imageinfo") or [None])[0]
            if not ii or ii.get("mime") not in ("image/jpeg", "image/png", "image/tiff"):
                continue
            em = ii.get("extmetadata", {})
            out.append({
                "title": p["title"], "page": ii.get("descriptionurl"), "url": ii.get("thumburl") or ii.get("url"),
                "width": ii.get("width"), "height": ii.get("height"),
                "license": strip(em.get("LicenseShortName", {}).get("value")),
                "license_url": strip(em.get("LicenseUrl", {}).get("value")),
                "artist": strip(em.get("Artist", {}).get("value"))[:200],
                "credit": strip(em.get("Credit", {}).get("value"))[:200],
                "description": strip(em.get("ImageDescription", {}).get("value"))[:300],
                "date": strip(em.get("DateTimeOriginal", {}).get("value"))[:60],
                "source": "Wikimedia Commons",
            })
    return out


def license_ok(lic):
    """Public domain, CC0, or plain CC BY. Never SA / NC / ND / GFDL."""
    l = (lic or "").strip().lower()
    if not l:
        return False
    if l.startswith(("public domain", "pd", "cc0", "cc-zero", "no restrictions")):
        return True
    if re.search(r"\b(sa|nc|nd)\b|share|noncommercial|noderiv|gfdl", l):
        return False
    return bool(re.match(r"cc[ -]by[ -]\d", l)) or l in ("attribution", "cc by")


def livius_album(url, depth=3, seen=None):
    """A Livius page that links to CHILD pages under its own path is an album: descend (up to 3 levels). A leaf page is
    a picture: take its own photo (the highest asset folder: the logo and the 'wolfie' mascot live in low ones).
    (2026-11-04: v0.80 treated a sub-album's cover as a picture and never descended: Persepolis gave 0 of ~300.)"""
    seen = seen if seen is not None else set()
    if url in seen:
        return []
    seen.add(url)
    page = get(url)
    time.sleep(0.5)
    if not page:
        return []
    base = "https://www.livius.org"
    path = urllib.parse.urlparse(url).path
    kids = sorted({l.replace(base, "") for l in re.findall(r'href="((?:https://www\.livius\.org)?/pictures/[^"#?]+/)"', page)
                   if l.replace(base, "").startswith(path) and l.replace(base, "") != path})
    if kids and depth > 0:
        out = []
        for k in kids:
            out += livius_album(base + k, depth - 1, seen)
        return out
    cands = [c for c in re.findall(r'(/site/assets/files/\d+/[^"\'\s]+?\.jpe?g)', page, re.I)
             if not re.search(r"livius|logo|wolfie|\.\d+x\d+", c.rsplit("/", 1)[-1], re.I)]
    cands.sort(key=lambda c: -int(re.search(r"/files/(\d+)/", c).group(1)))
    if not cands or "publicdomain/zero" not in page:
        return []
    t = re.search(r"<title>([^<]+)</title>", page)
    return [{"title": strip(t.group(1)) if t else path, "page": url, "url": base + cands[0],
             "license": "CC0 1.0", "license_url": "https://creativecommons.org/publicdomain/zero/1.0/",
             "artist": "Jona Lendering (Livius.org)", "credit": "Livius.org, CC0 1.0", "description": "",
             "date": "", "source": "Livius.org"}]


# files a person LOOKED AT and deleted as not the work: never downloaded again (written by tools/review_apply.py)
_DF = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets_src", "pd", "DELETED.json")
DENIED = set(json.load(open(_DF, encoding="utf-8"))) if os.path.exists(_DF) else set()


def slug(s):
    s = re.sub(r"^File:", "", s)
    s = re.sub(r"\.[a-z0-9]{2,4}$", "", s, flags=re.I)
    s = re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")
    return s[:80] or "img"


def save_image(data, dst):
    if data[:2] == b"\xff\xd8":
        open(dst, "wb").write(data)
        return True
    try:
        from PIL import Image
        Image.open(io.BytesIO(data)).convert("RGB").save(dst, quality=92)
        return True
    except Exception:
        return False


def main():
    list_only = "--list" in sys.argv
    manifest = []
    for work, spec in WORKS.items():
        print(f"== {work}", flush=True)
        good, info = [], []
        if "--livius-only" not in sys.argv:
            # sitting 2: the expansion works use only their EXPLICIT categories (search found impostors)
            cats = find_categories(spec["commons"], [] if work in MORE else spec["search"])
            cats = [c for c in cats if not BAD_CAT.search(c)]
            print("  categories:", len(cats), "|", "; ".join(c.replace("Category:", "") for c in cats[:14]), flush=True)
            have = len([f for f in os.listdir(os.path.join(OUT, work)) if f.endswith(".jpg")]) if os.path.isdir(os.path.join(OUT, work)) else 0
            info = commons_gen(cats, max(0, PER_WORK_CAP - have))
            good = [x for x in info if license_ok(x["license"])]
        print(f"  commons files {len(info)}  license-clean {len(good)}", flush=True)
        liv = []
        for a in spec["livius"]:
            liv += livius_album(a)
        print(f"  livius CC0 {len(liv)}", flush=True)
        take = (liv + good)[:PER_WORK_CAP]
        os.makedirs(os.path.join(OUT, work), exist_ok=True)
        for x in take:
            x["work"] = work
            x["file"] = f"assets_src/pd/{work}/{slug(x['title'])}.jpg"
            dst = os.path.join(ROOT, x["file"])
            if os.path.basename(dst) in DENIED:   # looked at and deleted as not the work (assets_src/pd/DELETED.json)
                continue
            if not list_only and not os.path.exists(dst):
                data = get(x["url"], binary=True)
                time.sleep(1.6)
                if not data or not save_image(data, dst):
                    continue
                with open(dst[:-4] + ".json", "w", encoding="utf-8") as f:
                    json.dump(x, f, indent=1, ensure_ascii=False)
            if list_only or os.path.exists(dst):
                manifest.append(x)
        print(f"  kept {sum(1 for m in manifest if m['work'] == work)}", flush=True)
    if not list_only:
        # the manifest is every provenance record ON DISK (a rate-limited run must not shrink it)
        manifest = []
        for work in WORKS:
            d = os.path.join(OUT, work)
            for fn in sorted(os.listdir(d)) if os.path.isdir(d) else []:
                if fn.endswith(".json") and os.path.exists(os.path.join(d, fn[:-5] + ".jpg")):
                    with open(os.path.join(d, fn), encoding="utf-8") as fh:
                        manifest.append(json.load(fh))
        with open(os.path.join(OUT, "MANIFEST.json"), "w", encoding="utf-8") as f:
            json.dump(manifest, f, indent=1, ensure_ascii=False)
    lic = {}
    for m in manifest:
        lic[m["license"]] = lic.get(m["license"], 0) + 1
    print("TOTAL", len(manifest), lic, flush=True)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    main()
