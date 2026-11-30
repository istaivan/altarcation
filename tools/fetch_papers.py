#!/usr/bin/env python3
"""The archaeological sources behind the levels' architecture, gathered with provenance.

  python tools/fetch_papers.py            # fetch what is missing
  python tools/fetch_papers.py --probe    # only report which sources answer

Public-domain excavation reports (pre-1923), as page images via Heidelberg's open IIIF service
(its HTML pages sit behind a bot wall; the IIIF manifest and image API do not), bound into one PDF
per volume with Pillow. Layard's volumes from archive.org as their own PDFs. Open-access modern
papers only where the publisher serves the PDF openly; their licence is recorded, and they stay in
assets_src/papers/ (ARCHIVE_FULL only, never the itch zip).

Writes assets_src/papers/<id>/page-NNNN.jpg, assets_src/papers/<id>.pdf, assets_src/papers/PAPERS.json.
docs/papers/README.md (citations + what each source gave the levels) is hand-written from PAPERS.json.
"""
import io
import json
import os
import sys
import time
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets_src", "papers")
UA = "AltarcationAssetFetch/0.50 (single-developer game; provenance kept per file) python-urllib"
PAGE_W = 1400
MAX_PAGES = 260

# Heidelberg diglit ids. Several spellings are tried; the manifest that answers is the one used.
HEIDELBERG = [
    ("pergamon1906", "Altertümer von Pergamon III,1: Der grosse Altar, der obere Markt (Text). J. Schrammen, Berlin 1906", "pergamon"),
    ("pergamon1906a", "Altertümer von Pergamon III,1: Der grosse Altar (Tafeln), Berlin 1906", "pergamon"),
    ("pergamon1910", "Altertümer von Pergamon III,2: Die Friese des grossen Altars. H. Winnefeld, Berlin 1910", "pergamon"),
    ("pergamon1910a", "Altertümer von Pergamon III,2: Die Friese des grossen Altars (Tafeln), Berlin 1910", "pergamon"),
    ("curtiusadler1892", "Olympia, Ergebnisse II: Die Baudenkmäler (Tafelband I). Curtius & Adler, Berlin 1892", "olympia"),
    ("curtiusadler1892a", "Olympia, Ergebnisse II: Die Baudenkmäler (Text). Curtius & Adler, Berlin 1892", "olympia"),
    ("curtiusadler1896", "Olympia, Ergebnisse II: Die Baudenkmäler (Tafelband II). Curtius & Adler, Berlin 1896", "olympia"),
    ("curtius1896", "Olympia, Ergebnisse: Die Baudenkmäler, Berlin 1896", "olympia"),
    ("curtius1892", "Olympia, Ergebnisse: Die Baudenkmäler, Berlin 1892", "olympia"),
    ("curtius1892a", "Olympia, Ergebnisse II: Die Baudenkmäler (Tafelband 1), Berlin 1892", "olympia"),
    ("curtius1892b", "Olympia, Ergebnisse II: Die Baudenkmäler (Textband 2), Berlin 1892", "olympia"),
    ("curtius1896a", "Olympia, Ergebnisse II: Die Baudenkmäler, Berlin 1896", "olympia"),
    ("curtius1890", "Olympia, Ergebnisse IV: Die Bronzen, Berlin 1890", "olympia"),
    ("curtiusadler1894", "Olympia, Ergebnisse III: Die Bildwerke in Stein und Thon (Tafeln). Treu, Berlin 1894", "olympia"),
    ("curtiusadler1894_v2", "Olympia, Ergebnisse III: Die Bildwerke in Stein und Thon. Treu, Berlin 1894", "olympia"),
    ("curtius1897", "Olympia, Ergebnisse I: Topographie und Geschichte. Curtius & Adler, Berlin 1897", "olympia"),
]

ARCHIVE = [
    ("second-series-of-the-monuments-of-nineveh", "A. H. Layard, A Second Series of the Monuments of Nineveh, London 1853", "nineveh"),
    ("the-monuments-of-nineveh.-from-drawings-made-on-the-spot", "A. H. Layard, The Monuments of Nineveh, from drawings made on the spot, London 1849", "nineveh"),
    ("ninevehbabylonna00layauoft", "A. H. Layard, Nineveh and Babylon (second expedition 1849-51), London 1853", "nineveh"),
]

OPEN = [
    ("https://www.edition-topoi.org/download_pdf/bsa_034_05.pdf", "edition-topoi-bsa-034-05", "Edition Topoi, Berlin Studies of the Ancient World 34, ch. 5 (open access)", "pergamon"),
]


def get(url, binary=True, timeout=90):
    for i in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                data = r.read()
                return data if binary else data.decode("utf-8", "replace")
        except Exception as e:
            if i == 2:
                print("  FAIL", url[:110], e, flush=True)
                return None
            time.sleep(3 + 4 * i)


def heidelberg(hid, title, work, probe, rows):
    man = get(f"https://digi.ub.uni-heidelberg.de/diglit/iiif/{hid}/manifest.json", binary=False)
    if not man or not man.lstrip().startswith("{"):
        print(f"  -- {hid}: no manifest", flush=True)
        return
    m = json.loads(man)
    label = m.get("label")
    if isinstance(label, dict):
        label = " ".join(sum(label.values(), []))
    canvases = []
    for seq in m.get("sequences", []):
        canvases += seq.get("canvases", [])
    if not canvases and m.get("items"):
        canvases = m["items"]
    services = []
    for c in canvases:
        try:
            svc = c["images"][0]["resource"]["service"]["@id"]
        except Exception:
            try:
                svc = c["items"][0]["items"][0]["body"]["service"][0]["id"]
            except Exception:
                continue
        services.append(svc)
    print(f"  OK {hid}: {len(services)} pages | {str(label)[:90]}", flush=True)
    row = {"id": hid, "title": title, "label": label, "work": work, "pages": len(services), "source": "Universitätsbibliothek Heidelberg (IIIF)",
           "license": "Public domain (published 1892-1910; scans served openly via IIIF)",
           "manifest": f"https://digi.ub.uni-heidelberg.de/diglit/iiif/{hid}/manifest.json",
           "viewer": f"https://digi.ub.uni-heidelberg.de/diglit/{hid}"}
    rows.append(row)
    if probe:
        return
    d = os.path.join(OUT, hid)
    os.makedirs(d, exist_ok=True)
    pages = []
    for i, svc in enumerate(services[:MAX_PAGES]):
        p = os.path.join(d, f"page-{i + 1:04d}.jpg")
        if not os.path.exists(p):
            data = get(f"{svc}/full/{PAGE_W},/0/default.jpg")
            time.sleep(0.25)
            if not data or data[:2] != b"\xff\xd8":
                continue
            open(p, "wb").write(data)
        pages.append(p)
    bind_pdf(pages, os.path.join(OUT, hid + ".pdf"), title)
    row["pdf"] = f"assets_src/papers/{hid}.pdf"
    row["kept_pages"] = len(pages)


def bind_pdf(pages, out, title):
    if not pages or os.path.exists(out):
        return
    from PIL import Image
    ims = []
    for p in pages:
        try:
            ims.append(Image.open(p).convert("RGB"))
        except Exception:
            pass
    if ims:
        ims[0].save(out, save_all=True, append_images=ims[1:], resolution=120.0, title=title)
        for im in ims:
            im.close()


def archive(ident, title, work, probe, rows):
    meta = get(f"https://archive.org/metadata/{ident}", binary=False)
    if not meta:
        return
    m = json.loads(meta)
    files = [f["name"] for f in m.get("files", []) if f["name"].lower().endswith(".pdf")]
    lic = m.get("metadata", {}).get("licenseurl") or "Public domain by age (published 1849-1853)"
    print(f"  {'OK' if files else '--'} {ident}: pdfs {files[:2]}", flush=True)
    if not files:
        return
    row = {"id": ident, "title": title, "work": work, "source": "Internet Archive", "license": lic,
           "page": f"https://archive.org/details/{ident}", "pdf": f"assets_src/papers/{ident}.pdf"}
    rows.append(row)
    if probe:
        return
    out = os.path.join(OUT, ident + ".pdf")
    if not os.path.exists(out):
        data = get(f"https://archive.org/download/{ident}/{urllib.request.quote(files[0])}", timeout=600)
        if data and data[:4] == b"%PDF":
            open(out, "wb").write(data)


def open_paper(url, ident, title, work, probe, rows):
    out = os.path.join(OUT, ident + ".pdf")
    data = None if probe or os.path.exists(out) else get(url, timeout=300)
    ok = os.path.exists(out) or (data and data[:4] == b"%PDF")
    print(f"  {'OK' if ok or probe else '--'} {ident}", flush=True)
    if data and data[:4] == b"%PDF":
        open(out, "wb").write(data)
    if ok or probe:
        rows.append({"id": ident, "title": title, "work": work, "source": url, "license": "open access (see publisher page)",
                     "pdf": f"assets_src/papers/{ident}.pdf"})


def main():
    probe = "--probe" in sys.argv
    os.makedirs(OUT, exist_ok=True)
    rows = []
    print("== Heidelberg IIIF", flush=True)
    for hid, title, work in HEIDELBERG:
        heidelberg(hid, title, work, probe, rows)
    print("== archive.org", flush=True)
    for ident, title, work in ARCHIVE:
        archive(ident, title, work, probe, rows)
    print("== open access", flush=True)
    for url, ident, title, work in OPEN:
        open_paper(url, ident, title, work, probe, rows)
    if not probe:
        with open(os.path.join(OUT, "PAPERS.json"), "w", encoding="utf-8") as f:
            json.dump(rows, f, indent=1, ensure_ascii=False)
    print("TOTAL sources", len(rows), flush=True)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    main()
