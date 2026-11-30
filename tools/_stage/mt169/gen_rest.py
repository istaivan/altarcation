# English, Greek, and ancient recital clips. The other agent owns Russian, Finnish, and the Ešrā albums.
# Writes only under tools/_stage/mt169/rest/. Does not touch live/ or the master.
import hashlib, json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(r"D:\DPS Phaser Projects\NoText VoiceTalent Jamference AI Game Jam Hack 3 2023-11-03")
STAGE = ROOT / "tools" / "_stage" / "mt169" / "rest"
VOICE = STAGE / "mt"
MASTER = Path(r"D:\DPS Phaser Projects\DPS_MUSIC_MASTER.txt")
ESPEAK_DIR = r"D:\toolchains\espeak-ng\eSpeak NG"
ESPEAK = os.path.join(ESPEAK_DIR, "espeak-ng.exe")
FFMPEG = r"D:\toolchains\ffmpeg\bin\ffmpeg.exe"
LC = ROOT / "live" / "assets" / "audio" / "voice" / "lc"

MONTHS = {n: i for i, n in enumerate(
    ["january","february","march","april","may","june","july","august","september","october","november","december"], 1)}
RU_M = ["января","февраля","марта","апреля","мая","июня","июля","августа","сентября","октября","ноября","декабря"]
FI_M = ["tammikuuta","helmikuuta","maaliskuuta","huhtikuuta","toukokuuta","kesäkuuta","heinäkuuta","elokuuta","syyskuuta","lokakuuta","marraskuuta","joulukuuta"]
EN_M = ["January","February","March","April","May","June","July","August","September","October","November","December"]

def slots_of(path):
    text = path.read_text(encoding="utf-8")
    out = []
    for m in re.finditer(r'"(title|hiscore|bgm\d+|anc_[a-z]+)"\s*:\s*\{', text):
        body = text[m.end(): m.end() + 1800]
        def g(k, body=body):
            mm = re.search(r'"%s"\s*:\s*"([^"]*)"' % k, body)
            return mm.group(1) if mm else ""
        out.append({"slot": m.group(1), "title": g("title"), "album": g("album"),
                     "catalogue": g("catalogue"), "release": g("release"),
                     "maker": g("maker"), "made": g("made"), "ancient": m.group(1).startswith("anc_")})
    return out

def accent_album(album):
    a = album or ""
    if re.search(r"[а-яА-ЯёЁъьѣ]", a):
        return "ru"
    if re.search(r"ešrā|Ešr", a, re.I):
        return "akk"
    low = re.sub(r"[^a-z]", "", a.lower())
    if any(k in low for k in ("rhombus","hexa","hepta","octodeka","novemdeka","septedeka")):
        return "grc"
    if "kantakainen" in low:
        return "fi"
    return "en"

def ancient_accent(slot):
    if slot == "anc_gutthiuda":
        return "got"
    if slot == "anc_nikkal":
        return "akk"
    return "grc"

def mine():
    rows = []
    for s in slots_of(ROOT / "live" / "music-db.js"):
        if accent_album(s["album"]) in ("en", "grc"):
            s["accent"] = accent_album(s["album"])
            rows.append(s)
    for s in slots_of(ROOT / "live" / "music-ancient.js"):
        if not s["ancient"]:
            continue
        s["accent"] = ancient_accent(s["slot"])
        rows.append(s)
    return rows

def master_dates():
    found = {}
    if not MASTER.is_file():
        return found
    lines = MASTER.read_text(encoding="utf-8", errors="replace").splitlines()
    if not lines:
        return found
    head = lines[0].split("\t")
    try:
        ic, isu, it, idt = head.index("catalogue"), head.index("suffix"), head.index("title"), head.index("release_date")
    except ValueError:
        return found
    for line in lines[1:]:
        p = line.split("\t")
        if len(p) <= idt:
            continue
        cat = re.sub(r"\D", "", p[ic])[-4:].zfill(4) if re.search(r"\d", p[ic]) else ""
        suf = (p[isu] or "").strip().upper()[:1]
        raw = (p[idt] or "").strip()
        y = raw[:4]
        if not (y.isdigit() and 1970 <= int(y) <= 2027):
            continue
        found[(cat, suf, p[it].strip().lower())] = raw
        found.setdefault((cat, suf), raw)
    return found

def parse_ad(raw):
    if not raw:
        return None
    raw = raw.strip()
    m = re.match(r"^(\d{4})$", raw)
    if m:
        return int(m.group(1)), None, None
    m = re.match(r"^(\d{4})-(\d{2})-(\d{2})", raw)
    if m:
        return int(m.group(1)), int(m.group(2)), int(m.group(3))
    m = re.search(r"([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})", raw)
    if m and m.group(1).lower() in MONTHS:
        return int(m.group(3)), MONTHS[m.group(1).lower()], int(m.group(2))
    m = re.search(r"(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})", raw)
    if m and m.group(2).lower() in MONTHS:
        return int(m.group(3)), MONTHS[m.group(2).lower()], int(m.group(1))
    m = re.search(r"(19|20)\d{2}", raw)
    if m and 1970 <= int(m.group(0)) <= 2027:
        return int(m.group(0)), None, None
    return None

def julian(y, m, d):
    shift = (y // 100) - (y // 100) // 4 - 2
    g = date(y, m, d) - timedelta(days=shift)
    return g.year, g.month, g.day

def anno_mundi(y, m):
    return y + (5509 if m >= 9 else 5508)

def olympiad(year, bc=False):
    idx = (776 - year + 1) if bc else (year + 776)
    return (idx - 1) // 4 + 1, (idx - 1) % 4 + 1

def to_gr(text):
    s = text.lower()
    rules = [("th","θ"),("ch","χ"),("sh","σ"),("ph","φ"),("a","α"),("b","μπ"),("c","κ"),("d","δ"),
             ("e","ε"),("f","φ"),("g","γ"),("h","χ"),("i","ι"),("j","ζ"),("k","κ"),("l","λ"),
             ("m","μ"),("n","ν"),("o","ο"),("p","π"),("q","κ"),("r","ρ"),("s","σ"),("t","τ"),
             ("u","ου"),("v","β"),("w","ου"),("x","ξ"),("y","ι"),("z","ζ")]
    out, i = [], 0
    while i < len(s):
        hit = False
        for a, b in rules:
            if s.startswith(a, i):
                out.append(b); i += len(a); hit = True; break
        if not hit:
            ch = s[i]
            out.append(ch if ch in " -,'." else " ")
            i += 1
    return "".join(out)

def say(voice, text, wav):
    VOICE.mkdir(parents=True, exist_ok=True)
    said = wav + ".said"
    if os.path.isfile(wav) and os.path.getsize(wav) > 400 and os.path.isfile(said) and open(said, encoding="utf-8").read() == text:
        return
    tmp = wav + ".txt"
    with open(tmp, "w", encoding="utf-8") as f:
        f.write(text)
    subprocess.run([ESPEAK, f"--path={ESPEAK_DIR}", "-v", voice, "-b", "1", "-s", "132", "-p", "46", "-w", wav, "-f", tmp],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    os.remove(tmp)
    with open(said, "w", encoding="utf-8") as f:
        f.write(text)

def encode(wav):
    for ext, args in ((".ogg", ["-c:a","libvorbis","-q:a","4"]), (".opus", ["-c:a","libopus","-b:a","96k"])):
        dest = wav[:-4] + ext
        if os.path.isfile(dest) and os.path.getsize(dest) > 400 and os.path.getmtime(dest) >= os.path.getmtime(wav):
            continue
        subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", wav, *args, dest], check=True)

def sid(accent, text):
    return accent + "_" + hashlib.sha1(text.encode("utf-8")).hexdigest()[:10]

def bead(tongue, digit):
    ogg = LC / (tongue + ".ogg")
    if ogg.is_file() and ogg.stat().st_size > 400:
        return {"b": "lc/%s/0_%d" % (tongue, digit)}
    return None

def date_phrase(accent, parsed):
    if not parsed:
        return None
    y, m, d = parsed
    if accent == "en":
        if m:
            return "%s %d, %d" % (EN_M[m - 1], d, y)
        return str(y)
    if accent == "grc":
        ol, yr = olympiad(y, bc=False)
        return "Ὀλυμπιάς %d ἔτος %d" % (ol, yr)
    if accent == "got":
        mm = m or 1
        return "im Jahre %d nach Erschaffung der Welt" % anno_mundi(y, mm)
    if accent == "akk":
        mm = m or 4
        return str(y + (311 if mm >= 4 else 310))
    return None

def year_in_prose(made):
    m = re.search(r"(\d{3,4})\s*BCE", made or "", re.I)
    if m:
        return int(m.group(1)), True
    m = re.search(r"(\d{3,4})\s*(?:CE|AD)", made or "", re.I)
    if m:
        return int(m.group(1)), False
    return None

def steps_for(row, dates):
    accent = row["accent"]
    voice = {"en": "en-us", "grc": "grc", "got": "de+m3", "akk": "de"}[accent]
    bits = []
    def add(text, v=voice):
        i = sid(accent, text)
        bits.append((i, v, text, {"f": "mt/" + i}))
    if row["ancient"]:
        title = row["title"]
        maker = row["maker"]
        add(to_gr(title) if accent == "grc" else title)
        if maker:
            add(to_gr(maker) if accent == "grc" else maker)
        yb = year_in_prose(row["made"])
        if yb and accent == "grc":
            year, bc = yb
            ol, yr = olympiad(year, bc=bc)
            add("Ὀλυμπιάς %d ἔτος %d" % (ol, yr))
        elif yb and accent == "got":
            year, bc = yb
            # a BCE year is not the Byzantine count; say the year in the German mouth
            add(("vor Christus " if bc else "im Jahre ") + str(year))
        return bits
    cat = row["catalogue"] or ""
    m = re.match(r"^(\d{4})([A-C])?$", cat)
    num, suf = (m.group(1), m.group(2) or "") if m else (re.sub(r"\D", "", cat)[-4:], "")
    title = row["title"]
    album = row["album"]
    if accent == "grc":
        add(to_gr(title))
        names = {"hexa": "ἕξα", "hepta": "ἑπτά", "septedeka": "σέπτε δέκα", "novemdeka": "νόβεμ δέκα", "octodeka": "ὀκτὼ δέκα", "rhombus": "ῥόμβος"}
        key = re.sub(r"[^a-z]", "", album.lower())
        add(names.get(key, to_gr(album)))
    else:
        add(title)
        add(album)
    tongue = {"en": "en", "grc": "grc", "akk": "akk"}.get(accent)
    for ch in num:
        b = bead(tongue, int(ch)) if tongue else None
        if b:
            bits.append((None, None, None, b))
        else:
            add(ch)
    if suf:
        word = {"A": "alpha", "B": "beta", "C": "gamma"}[suf]
        add(to_gr(word) if accent == "grc" else word)
    rel = re.sub(r"\D", "", row["release"] or "")
    for ch in rel:
        b = bead(tongue, int(ch)) if tongue else None
        if b:
            bits.append((None, None, None, b))
        else:
            add(ch)
    raw = dates.get((num, suf, title.strip().lower())) or dates.get((num, suf))
    phrase = date_phrase(accent, parse_ad(raw))
    if phrase:
        if accent == "akk" and phrase.isdigit():
            for ch in phrase:
                b = bead("akk", int(ch))
                if b:
                    bits.append((None, None, None, b))
                else:
                    add(ch)
        else:
            add(phrase)
    who = "Δουγλας Πι Στουτοφ" if accent == "grc" else "Douglas P. Stoothoff"
    add(who)
    return bits

def main():
    if not os.path.isfile(ESPEAK) or not os.path.isfile(FFMPEG):
        sys.exit("espeak or ffmpeg missing")
    rows = mine()
    dates = master_dates()
    jobs = {}
    index = {}
    for row in rows:
        built = steps_for(row, dates)
        index[row["slot"]] = [step for *_x, step in built]
        for i, v, text, _step in built:
            if i:
                jobs[i] = (v, text)
    print("slots", len(index), "clips", len(jobs), flush=True)
    def one(item):
        i, (v, text) = item
        wav = str(VOICE / (i + ".wav"))
        say(v, text, wav)
        encode(wav)
        return i
    with ThreadPoolExecutor(max_workers=4) as ex:
        futs = [ex.submit(one, it) for it in jobs.items()]
        n = 0
        for fu in as_completed(futs):
            fu.result()
            n += 1
            if n % 20 == 0:
                print("encoded", n, flush=True)
    missing = []
    for slot, steps in index.items():
        if not steps:
            missing.append(slot)
        for step in steps:
            if "f" in step:
                stem = VOICE / (step["f"].split("/", 1)[1])
                for ext in (".wav", ".ogg", ".opus"):
                    p = Path(str(stem) + ext)
                    if not p.is_file() or p.stat().st_size < 400:
                        missing.append(step["f"] + ext)
    STAGE.mkdir(parents=True, exist_ok=True)
    (STAGE / "index.json").write_text(json.dumps({"slots": index}, ensure_ascii=False, indent=1), encoding="utf-8")
    (STAGE / "README.txt").write_text("rest slots %d clips %d missing %d\n" % (len(index), len(jobs), len(missing)), encoding="utf-8")
    print("REST DONE slots", len(index), "clips", len(jobs), "missing", len(missing), flush=True)
    if missing:
        print("\n".join(missing[:20]))
        sys.exit(1)

if __name__ == "__main__":
    main()
