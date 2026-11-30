#!/usr/bin/env python3
"""Fifty from the Stoothoff catalogue for ALTARCATION: a title track, a hi-score track, bgm01..bgm48.

  python tools/pick_music.py --list     # eligible candidates with their scores (nothing copied)
  python tools/pick_music.py            # choose, copy the masters, write live/music-db.js
  D:/polyitch/target/debug/polyitch.exe -opus --path .    # every master -> .ogg (itch) + .opus (exe)

THE RULES (MUSIC_CONVERSION_PLAYBOOK)
  - Douglas's own instrumental tracks only: catalogue serial 0573 and up; no vocal marker; SoundCloud's
    Folk & Singer-Songwriter genre is out; no cover of another franchise.
  - Links come from D:\\DPS Phaser Projects\\DPS_MUSIC_MASTER.txt, never typed by hand. A track needs at least
    Spotify and SoundCloud there; all five is preferred and scored up.
  - The master mp3 must be on disk (320 for COBY); it is copied byte for byte. polyitch -opus makes the twins.
THE CHOICE
  Theme first (an ancient-world shooter at the altars: Greek, epic, stone, beasts, hunt, sea, gods), then
  "shipped before in a DPS game's music DB" (those were curated instrumental), then all-five-links.
  FIXED below says why the title and hi-score tracks are what they are.
"""
import json
import os
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PHASER = Path(r"D:\DPS Phaser Projects")
MASTER = PHASER / "DPS_MUSIC_MASTER.txt"
COBY = [Path(r"C:\Users\exede\OneDrive\Desktop\SoundCloud tracks\320 for COBY"), Path(r"D:\SoundCloud tracks\320 for COBY")]
MUSIC = ROOT / "live" / "assets" / "music"
DB_JS = ROOT / "live" / "music-db.js"
FIVE = ["spotify", "soundcloud", "tidal", "amazon", "apple"]
VOCAL = re.compile(r"lyric|vocal|sung|singing|\bsong\b|voice|\brap\b|karaoke|a cappella|acapella|choir|cover|sex", re.I)
FIXED = {
    "title": ("0880", "Yes-No Column, Come To Life!: the columns and statues of eighteen works come to life. That is the game. "
                      "IN BY DOUGLAS'S WORD, 2026-11-04 ('allow yes-no column come to life. force it into the musics over the "
                      "rules'): SoundCloud files it under Folk & Singer-Songwriter; VOCAL_OK below lets it past that filter."),
    "hiscore": ("1099", "Wine-Dark Sea: Homer's oinops pontos; the voyage home after the altars, for the names on the abacus."),
}
VOCAL_OK = {"0880": "Yes-No Column, Come To Life! (Folk & Singer-Songwriter on SoundCloud): in by Douglas's word, 2026-11-04"}
THEME = [
    (r"wine-dark|odyss|iliad|homer|aegean|thalass|mermaid|sea\b", 6), (r"demigod|\bgods?\b|divine|olymp|zeus|titan|giant", 7),
    (r"column|pillar|stone|marble|statue|frieze|ruin|relic|basalt|granite|thunder|hammer", 5),
    (r"hiss|serpent|snake|lion|bull|boar|eagle|hunt|beast|wolf|dragon|wyrm|myth|hero|quest|legend", 5),
    (r"king|queen|throne|empire|kingdom|castle|fortress|siege|war|battle|march|fall", 3),
    (r"ancient|antiqu|elder|eternal|ages|sun|dawn|dusk|night|storm", 2), (r"whimsy|allegro|toccata|fugue|suite|rag", 1),
]
LOWER = re.compile(r"(?i)crybully|hostage|zombie|penetration|hypergamy|cult|demonic|diabolus|horrible|allahu|christmas|knish|mustard|cat's out")


def rows():
    lines = MASTER.read_text(encoding="utf-8").splitlines()
    head = lines[0].split("\t")
    out = []
    for ln in lines[1:]:
        c = ln.split("\t")
        r = dict(zip(head, c + [""] * (len(head) - len(c))))
        out.append(r)
    return out


def masters():
    found = {}
    for base in COBY:
        if not base.exists():
            continue
        for p in base.rglob("*.mp3"):
            m = re.match(r"(\d{4})([A-Z]?)_", p.name)
            if m:
                found.setdefault(m.group(1) + m.group(2), p)
    return found


def shipped_titles():
    seen = set()
    for mm in list(PHASER.glob("*/live/MusicManager.js")) + list(PHASER.glob("*/js/MusicManager.js")) + list(PHASER.glob("*/live/music-db.js")):
        try:
            for t in re.findall(r"title\s*:\s*['\"]([^'\"]+)['\"]", mm.read_text(encoding="utf-8", errors="replace")):
                seen.add(norm(t))
        except OSError:
            pass
    return seen


def norm(s):
    s = re.sub(r"\(mastered with[^)]*\)|\bv\d+\b|final|submission for.*$|\(.*?\)", "", s, flags=re.I)
    return re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()


def display(t):
    t = re.sub(r"\s*\((?:v\d+\s*)?mastered with[^)]*\)", "", t, flags=re.I)
    t = re.sub(r"\s+submission for .*$", "", t, flags=re.I)
    t = re.sub(r"\s+v\d+( FINAL)?$", "", t, flags=re.I)
    return t.strip()


def eligible():
    ms, shipped = masters(), shipped_titles()
    best = {}
    for r in rows():
        cat, suf = r.get("catalogue", ""), r.get("suffix", "")
        if not re.fullmatch(r"\d{4}", cat or "") or int(cat) < 573:
            continue
        key = cat + suf
        if key not in ms:
            continue
        t = r.get("title", "")
        if key not in VOCAL_OK and (VOCAL.search(t) or "singer-songwriter" in (r.get("sc_genre", "") or "").lower()):
            continue
        if not (r.get("spotify") and r.get("soundcloud")):
            continue
        score = sum(w for pat, w in THEME if re.search(pat, t, re.I))
        if LOWER.search(t):
            score -= 8
        n_links = sum(1 for s in FIVE if r.get(s))
        score += n_links * 0.6 + (3 if norm(t) in shipped else 0)
        row = {"key": key, "title": display(t), "album": r.get("album", ""), "release": r.get("release_no", ""), "score": round(score, 2),
               "urls": {s: r.get(s, "") for s in FIVE}, "master": str(ms[key]), "shipped": norm(t) in shipped}
        if key not in best or row["score"] > best[key]["score"] or sum(1 for s in FIVE if row["urls"][s]) > sum(1 for s in FIVE if best[key]["urls"][s]):
            best[key] = row
    return sorted(best.values(), key=lambda r: -r["score"])


def main():
    cands = eligible()
    if "--list" in sys.argv:
        for r in cands[:120]:
            print(f"{r['score']:6.2f} {r['key']:6} {'S' if r['shipped'] else ' '} {sum(1 for s in FIVE if r['urls'][s])}/5  {r['title'][:80]}  [{r['album']}]")
        print("eligible", len(cands))
        return
    by = {r["key"]: r for r in cands}
    pick = {}
    for slot, (key, why) in FIXED.items():
        if key in by:
            pick[slot] = dict(by[key], why=why)
    rest = [r for r in cands if r["key"] not in {p["key"] for p in pick.values()}]
    for i, r in enumerate(rest[:48]):
        pick[f"bgm{i + 1:02d}"] = r
    MUSIC.mkdir(parents=True, exist_ok=True)
    db = {}
    for slot, r in pick.items():
        fname = "titlebgm" if slot == "title" else slot
        dst = MUSIC / (fname + ".mp3")
        if not dst.exists() or dst.stat().st_size != Path(r["master"]).stat().st_size:
            shutil.copy2(r["master"], dst)
            os.utime(dst, None)   # 2026-11-04: copy2 kept the SOURCE mtime, so a swapped master looked older than its stale ogg twin
        db[slot] = {"title": r["title"], "release": r["release"], "catalogue": r["key"], "album": r["album"], "file": fname, "urls": r["urls"]}
    js = ("// ALTARCATION music DB: written by tools/pick_music.py from DPS_MUSIC_MASTER.txt. Do not hand-type a link.\n"
          "// Douglas P. Stoothoff's own instrumental catalogue. Slots: title, hiscore, bgm01..bgm48.\n"
          "window.ALTAR_MUSIC_DB = " + json.dumps(db, ensure_ascii=False, indent=1) + ";\n")
    DB_JS.write_text(js, encoding="utf-8")
    sel = ROOT / "docs" / "music"
    sel.mkdir(parents=True, exist_ok=True)
    (sel / "selection.json").write_text(json.dumps(pick, ensure_ascii=False, indent=1), encoding="utf-8")
    cov = {s: sum(1 for v in db.values() if v["urls"].get(s)) for s in FIVE}
    print("slots", len(db), "coverage", cov)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    main()
