#!/usr/bin/env python3
"""Sitting 2: the archaeology of all eighteen works, ~12 sources per work (x3), public domain first.

  python tools/fetch_papers2.py [--only ur,knossos] [--probe]

For each work: named public-domain excavation reports (archive.org identifiers found by title search, US public
domain = published before 1929), then open-access modern studies where the publisher serves the PDF openly.
A PDF over CAP_MB is recorded but not downloaded (its link is enough; ARCHIVE_FULL must stay packable).
Writes assets_src/papers/<work>/<ident>.pdf and assets_src/papers/PAPERS2.json (merged with PAPERS.json by
tools/papers_md.py into docs/papers/README.md).
"""
import json
import os
import sys
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets_src", "papers")
UA = "AltarcationAssetFetch/0.80 (single-developer game; provenance kept per file) python-urllib"
CAP_MB = 90
PER_WORK = 12

# work -> archive.org title searches (each yields its best pre-1929 texts) and open-access PDF urls
Q = {
    "olympia": ["olympia ausgrabungen", "olympia curtius", "olympia bötticher", "olympia funde"],
    "pergamon": ["altertümer von pergamon", "pergamon altar", "pergamon ausgrabungen humann"],
    "nineveh": ["nineveh and its remains", "monuments of nineveh", "assyrian sculptures british museum", "nineveh and babylon"],
    "bassae": ["temples of jupiter panhellenius bassae", "phigalian marbles", "temple apollo epicurius bassae", "bassae"],
    "parthenon": ["antiquities of athens stuart", "der parthenon michaelis", "parthenon elgin marbles", "sculptures of the parthenon"],
    "mausoleum": ["discoveries at halicarnassus", "mausoleum of halicarnassus", "travels and discoveries in the levant newton"],
    "persepolis": ["persepolis stolze", "voyage en perse flandin", "iranische felsreliefs", "persepolis inscriptions"],
    "cerveteri": ["cities and cemeteries of etruria", "descrizione di cere antica", "etruscan tombs cervetri", "etruria"],
    "babylon": ["ischtar-tor babylon koldewey", "excavations at babylon koldewey", "babylon wiedererstehende", "babylonian temple"],
    "numantia": ["numantia schulten", "excavaciones de numancia", "numancia", "iberische landeskunde"],
    "khorsabad": ["monument de ninive botta", "ninive et l'assyrie place", "khorsabad", "palais de sargon"],
    "chysauster": ["antiquities of cornwall borlase", "ancient crosses cornwall blight", "cornwall antiquities", "prehistoric cornwall"],
    "kizil": ["altbuddhistische kultstätten turkistan", "chotscho le coq", "buddhistische spätantike", "tocharian"],
    "knossos": ["palace of minos evans", "knossos excavations", "mycenaean tree and pillar cult", "cretan pictographs"],
    "ur": ["ruins of muqeyer taylor", "ur of the chaldees", "ur excavations", "sumerian art"],
    "cashtal": ["manx crosses kermode", "manks antiquities", "isle of man archaeology", "manx archaeological survey"],
    "jericho": ["jericho sellin watzinger", "jericho ausgrabungen", "palestine exploration fund jericho", "excavations jericho"],
    "gobekli": ["neolithic anatolia", "gobekli tepe", "pre-pottery neolithic", "early holocene near east"],
}

# 2026-11-04: targeted top-ups for the thin works (NAMED reports, field-qualified), after the keyword crawl was
# read and pruned (tools/prune_papers.py). Run with --extra.
Q2 = {
    "bassae": ["title:(Apollotempel) AND title:(Bassae)", "title:(Phigaleian)", "title:(Phigalian)", "title:(Jupiter Panhellenius)", "title:(Phigalia)"],
    "numantia": ["title:(Numantia) AND creator:(Schulten)", "title:(Keltiberer)", "title:(Iberische Landeskunde)", "title:(Numancia) AND title:(excavaciones)"],
    "jericho": ["title:(Jericho) AND creator:(Sellin)", "title:(Recovery of Jerusalem)", "title:(Jericho) AND title:(excavation)", "title:(Jericho) AND title:(Ausgrabungen)"],
    "babylon": ["creator:(Koldewey)", "title:(ruins of Babylon) AND creator:(Rich)", "title:(Tempel von Babylon)", "title:(wieder erstehende Babylon)"],
    "cashtal": ["title:(Monumenta de insula Manniae)", "title:(Manx) AND title:(antiquities)", "title:(Isle of Man) AND title:(archaeolog*)", "title:(Manks)"],
    "ur": ["title:(Al-Ubaid)", "title:(Ur) AND title:(excavations)", "title:(Muqayyar)", "title:(Chaldaea) AND creator:(Loftus)"],
    "persepolis": ["title:(Persepolis) AND creator:(Stolze)", "title:(Persepolis) AND title:(Denkmäler)", "title:(Perse) AND creator:(Coste)", "title:(Persepolis) AND creator:(Texier)"],
    "kizil": ["title:(Bilderatlas) AND title:(Mittel-Asiens)", "title:(Hellas Spuren) AND title:(Ostturkistan)", "title:(Turfan) AND title:(Expedition)", "title:(Kultstätten) AND title:(Turkistan)"],
    "knossos": ["title:(Scripta Minoa)", "title:(Prehistoric tombs of Knossos)", "title:(Cretan pictographs)", "title:(Knossos) AND title:(excavations)"],
    "gobekli": ["title:(Urfa) AND title:(travels)", "title:(Edessa) AND title:(antiquities)"],
}
# 2026-11-04, sitting 4: on 1 January 2026 works published in 1930 entered the US public domain (95 years), so the
# window is now 1700-1930 and these named reports come into reach. Run with --extra3. (archive.org's year field can
# still lie: a person READS every new title and checks a volume's real date before the prune.)
Q3 = {
    "numantia": ["title:(Numantia) AND title:(Ergebnisse)", "creator:(Schulten) AND title:(Numantia)", "title:(Celtiberia)", "creator:(Schulten) AND title:(Hispania)"],
    "ur": ["title:(Ur of the Chaldees) AND creator:(Woolley)", "title:(Sumerians) AND creator:(Woolley)", "title:(History and monuments of Ur)", "title:(Al-Ubaid) AND creator:(Hall)"],
    "babylon": ["title:(Stadtmauern von Babylon)", "title:(Tempel von Babylon und Borsippa)", "title:(history of Babylon) AND creator:(King)", "title:(Babylon) AND creator:(Koldewey)"],
    "cashtal": ["title:(Manx antiquities) AND creator:(Kermode)", "title:(Manx Archaeological Survey)", "title:(Isle of Man) AND title:(Antiquarian)"],
    "persepolis": ["title:(Persia and the Persian question)", "title:(Persia past and present)", "title:(Voyage en Perse)", "title:(Travels in Georgia, Persia)"],
    "chysauster": ["title:(prehistoric stone monuments) AND title:(Cornwall)", "title:(Cornwall) AND title:(antiquities) AND creator:(Borlase)", "title:(Naenia Cornubiae)"],
    "jericho": ["title:(Jericho) AND title:(Ergebnisse)", "title:(Jericho) AND creator:(Watzinger)", "title:(Palestine Exploration Fund) AND title:(Quarterly)"],
    "bassae": ["title:(Phigaleia)", "title:(Apollo Epikurios)", "title:(Bassai)"],
}
if "--extra" in sys.argv:
    Q = Q2
if "--extra3" in sys.argv:
    Q = Q3

OPEN = {
    # open-access modern studies, served openly by their publishers (licence recorded as stated by the journal)
    "gobekli": ["https://www.dainst.org/documents/10180/0/Goebekli_Tepe_Booklet.pdf"],
}


def get(url, binary=True, timeout=120):
    for i in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read() if binary else r.read().decode("utf-8", "replace")
        except Exception as e:
            if i == 2:
                print("  FAIL", url[:100], e, flush=True)
                return None
            time.sleep(3 + 4 * i)


def search(q):
    query = f'({q}) AND mediatype:texts AND year:[1700 TO 1930]'   # US public domain as of 2026: published 1930 or earlier
    url = "https://archive.org/advancedsearch.php?" + urllib.parse.urlencode(
        {"q": query, "fl[]": ["identifier", "title", "year", "creator"], "rows": 8, "output": "json", "sort[]": "downloads desc"}, doseq=True)
    txt = get(url, binary=False)
    time.sleep(1.2)
    try:
        return json.loads(txt)["response"]["docs"] if txt else []
    except ValueError:
        return []


def best_pdf(ident):
    meta = get(f"https://archive.org/metadata/{ident}", binary=False)
    time.sleep(1.0)
    if not meta:
        return None, None
    m = json.loads(meta)
    pdfs = [f for f in m.get("files", []) if f.get("name", "").lower().endswith(".pdf")]
    if not pdfs:
        return None, None
    pdfs.sort(key=lambda f: int(f.get("size", 10 ** 12) or 10 ** 12))
    return pdfs[0]["name"], int(pdfs[0].get("size", 0) or 0)


def main():
    only = set(sys.argv[sys.argv.index("--only") + 1].split(",")) if "--only" in sys.argv else None
    probe = "--probe" in sys.argv
    rows_path = os.path.join(OUT, "PAPERS2.json")
    rows = json.load(open(rows_path, encoding="utf-8")) if os.path.exists(rows_path) else []
    have = {(r["work"], r["id"]) for r in rows}
    pruned_f = os.path.join(OUT, "PRUNED.json")   # read and rejected by a person: never fetched again
    if os.path.exists(pruned_f):
        have |= {(r["work"], r["id"]) for r in json.load(open(pruned_f, encoding="utf-8"))}
    for work, qs in Q.items():
        if only and work not in only:
            continue
        d = os.path.join(OUT, work)
        os.makedirs(d, exist_ok=True)
        n = sum(1 for r in rows if r["work"] == work)
        print(f"== {work} ({n} already)", flush=True)
        seen = set()
        for q in qs:
            if n >= PER_WORK:
                break
            for doc in search(q):
                ident = doc["identifier"]
                if ident in seen or (work, ident) in have or n >= PER_WORK:
                    continue
                seen.add(ident)
                name, size = best_pdf(ident)
                if not name:
                    continue
                title = doc.get("title", ident)
                title = title if isinstance(title, str) else "; ".join(title)
                row = {"id": ident, "work": work, "title": title[:160], "year": doc.get("year"), "creator": doc.get("creator"),
                       "source": "Internet Archive", "page": f"https://archive.org/details/{ident}",
                       "license": "public domain in the US (published 1930 or earlier; public domain since 2026 at the latest)", "pdf": None, "mb": round(size / 1048576, 1)}
                if not probe and size and size <= CAP_MB * 1048576:
                    out = os.path.join(d, ident + ".pdf")
                    if not os.path.exists(out):
                        data = get(f"https://archive.org/download/{ident}/{urllib.parse.quote(name)}", timeout=900)
                        if data and data[:4] == b"%PDF":
                            open(out, "wb").write(data)
                    if os.path.exists(out):
                        row["pdf"] = f"assets_src/papers/{work}/{ident}.pdf"
                rows.append(row); have.add((work, ident)); n += 1
                print(f"  + {ident} ({row['mb']} MB) {title[:70]}", flush=True)
                json.dump(rows, open(rows_path, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
        for url in OPEN.get(work, []):
            ident = url.rsplit("/", 1)[-1].rsplit(".", 1)[0]
            out = os.path.join(d, ident + ".pdf")
            data = None if probe or os.path.exists(out) else get(url, timeout=300)
            if data and data[:4] == b"%PDF":
                open(out, "wb").write(data)
            if os.path.exists(out) and (work, ident) not in have:
                rows.append({"id": ident, "work": work, "title": ident, "source": url, "license": "open access (publisher)",
                             "pdf": f"assets_src/papers/{work}/{ident}.pdf"})
        json.dump(rows, open(rows_path, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    print("TOTAL", len(rows), {w: sum(1 for r in rows if r["work"] == w) for w in Q}, flush=True)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    main()
