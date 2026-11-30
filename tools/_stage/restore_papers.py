"""One-off (2026-11-04): put back the volumes an over-broad duplicate rule pruned. Re-reads each record's metadata on
archive.org, re-downloads its smallest PDF (cap 90 MB), restores the row in PAPERS2.json and takes it off PRUNED.json."""
import json, os, sys, time, urllib.parse
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
import fetch_papers2 as F
P = F.OUT
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
import prune_papers as PP
pruned = json.load(open(os.path.join(P, "PRUNED.json"), encoding="utf-8"))
rows = json.load(open(os.path.join(P, "PAPERS2.json"), encoding="utf-8"))
back = [r for r in pruned if r["why"] == "another copy of a book already kept" and r["id"] not in PP.DUPLICATE]
keep = [r for r in pruned if r not in back]
print("restoring", len(back), flush=True)
for b in back:
    meta = F.get(f"https://archive.org/metadata/{b['id']}/metadata", binary=False)
    m = (json.loads(meta).get("result") or {}) if meta else {}
    name, size = F.best_pdf(b["id"])
    row = {"id": b["id"], "work": b["work"], "title": b["title"], "year": (str(m.get("date") or m.get("year") or ""))[:4] or None,
           "creator": m.get("creator"), "source": "Internet Archive", "page": f"https://archive.org/details/{b['id']}",
           "license": "public domain in the US (published before 1929)", "pdf": None, "mb": round((size or 0) / 1048576, 1)}
    out = os.path.join(P, b["work"], b["id"] + ".pdf")
    if name and size and size <= F.CAP_MB * 1048576 and not os.path.exists(out):
        data = F.get(f"https://archive.org/download/{b['id']}/{urllib.parse.quote(name)}", timeout=900)
        if data and data[:4] == b"%PDF":
            os.makedirs(os.path.dirname(out), exist_ok=True); open(out, "wb").write(data)
    if os.path.exists(out):
        row["pdf"] = f"assets_src/papers/{b['work']}/{b['id']}.pdf"
    rows.append(row)
    print("  +", b["work"], b["id"], row["mb"], "MB", "pdf" if row["pdf"] else "link only", flush=True)
    json.dump(rows, open(os.path.join(P, "PAPERS2.json"), "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    json.dump(keep + back[back.index(b) + 1:], open(os.path.join(P, "PRUNED.json"), "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    time.sleep(1.0)
print("RESTORED", len(back))
