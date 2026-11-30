#!/usr/bin/env python3
"""Russian, Finnish, and Akkadian music-bar atoms for the v1.69 half.

Reads live/music-db.js and DPS_MUSIC_MASTER.txt. Writes only under
tools/_stage/mt169/half/. Does not touch live/, the master, or mt169/voice/.

A clip that already has a wav over 400 bytes and a .said sidecar of the
same text is not spoken again. ogg and opus are still filled in if missing.
"""
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import date, timedelta

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, "..", "..", ".."))
MUSIC_DB = os.path.join(ROOT, "live", "music-db.js")
MASTER = r"D:\DPS Phaser Projects\DPS_MUSIC_MASTER.txt"
AKK_OGG = os.path.join(ROOT, "live", "assets", "audio", "voice", "lc", "akk.ogg")
HALF = os.path.join(HERE, "half")
MT = os.path.join(HALF, "mt")

ESPEAK_DIR = r"D:\toolchains\espeak-ng\eSpeak NG"
ESPEAK = os.path.join(ESPEAK_DIR, "espeak-ng.exe")
FFMPEG = r"D:\toolchains\ffmpeg\bin\ffmpeg.exe"

RU_DIGITS = "ноль один два три четыре пять шесть семь восемь девять".split()
FI_DIGITS = "nolla yksi kaksi kolme neljä viisi kuusi seitsemän kahdeksan yhdeksän".split()
DE_DIGITS = "null eins zwei drei vier fünf sechs sieben acht neun".split()
RU_SUF = {"A": "альфа", "B": "бета", "C": "гамма"}
FI_SUF = {"A": "alfa", "B": "beeta", "C": "gamma"}
AKK_SUF = {"A": "[[?alfa]]", "B": "[[b'e:ta]]", "C": "[[g'ama]]"}
RU_NAME = "Дуглас Пи Стоотофф"
FI_NAME = "Douglas P. Stoothoff"
AKK_NAME_SRC = "Douglas P. Stoothoff"

# Longest album name first so Ešrā does not swallow SebēšEšrā.
AKK_ALBUM = [
    ("SebēšEšrā", "[[s'ebe:S ?ES'ra:]]"),
    ("Tišēešrā", "[[tiS'e: ?eS'ra:]]"),
    ("SamāššEšrā", "[[sama:S ?eS'ra:]]"),
    ("ŠalāšEšrā", "[[Sa'la:S ?eS'ra:]]"),
    ("Ḫamišešrā", "[[xamiS'eSra:]]"),
    ("ŠeššEšrā", "[[SeS ?eS'ra:]]"),
    ("Ešrā", "[[?ES'ra:]]"),
]
RU_ALBUM = [
    ("Milostiv", "Милостив"),
    ("Mъdr", "Мудр"),
    ("Naděžn", "Надежн"),
    ("Drьz", "Дрзк"),
    ("Věrьn", "Верн"),
    ("Strast", "Страстн"),
    ("Тврьд", "Тврдо"),
    ("Tvrid", "Тврдо"),
]
RU_MONTH = ["", "января", "февраля", "марта", "апреля", "мая", "июня",
            "июля", "августа", "сентября", "октября", "ноября", "декабря"]
FI_MONTH = ["", "tammikuuta", "helmikuuta", "maaliskuuta", "huhtikuuta",
            "toukokuuta", "kesäkuuta", "heinäkuuta", "elokuuta", "syyskuuta",
            "lokakuuta", "marraskuuta", "joulukuuta"]
EN_MONTH = {n: i for i, n in enumerate(
    ["january", "february", "march", "april", "may", "june", "july",
     "august", "september", "october", "november", "december"], 1)}

# eSpeak en-us -x phonemes, longest first. A trailing variant digit is stripped later.
PHON = [
    ("aI", "ай"), ("aU", "ау"), ("oU", "оу"), ("eI", "ей"), ("OI", "ой"),
    ("i:", "и"), ("u:", "у"), ("3:", "ер"), ("A@", "ар"), ("e@", "э"),
    ("I@", "и"), ("U@", "у"), ("O:", "о"), ("A:", "а"),
    ("tS", "ч"), ("dZ", "дж"), ("I2", "и"), ("t2", "т"), ("O2", "о"), ("@2", "е"),
    ("a", "а"), ("e", "е"), ("i", "и"), ("o", "о"), ("u", "у"),
    ("I", "и"), ("E", "э"), ("V", "а"), ("U", "у"), ("@", "е"),
    ("A", "а"), ("O", "о"), ("3", "ер"), ("0", "о"), ("L", "л"),
    ("p", "п"), ("b", "б"), ("t", "т"), ("d", "д"), ("k", "к"), ("g", "г"),
    ("f", "ф"), ("v", "в"), ("T", "т"), ("D", "з"), ("s", "с"), ("z", "з"),
    ("S", "ш"), ("Z", "ж"), ("h", "х"), ("m", "м"), ("n", "н"), ("N", "н"),
    ("l", "л"), ("r", "р"), ("w", "в"), ("j", "й"),
]
PHON.sort(key=lambda kv: -len(kv[0]))
SINGLE = {k: v for k, v in PHON if len(k) == 1}
SKIP = set("_;#:,-'\"()[]!?2")
UNKNOWN = set()
CYR = re.compile(r"[\u0400-\u04FF]")
MARK = re.compile(r"[ъьѣ]")


def kind_of(album):
    if "Kantakainen" in album:
        return "fi"
    if "Ešr" in album or "ešrā" in album or "ešr" in album.lower():
        return "akk"
    if MARK.search(album) or CYR.search(album):
        return "ru"
    return None


def load_db():
    text = open(MUSIC_DB, encoding="utf-8").read()
    m = re.search(r"window\.ALTAR_MUSIC_DB\s*=\s*(\{.*\})\s*;?\s*$", text, re.S)
    if not m:
        sys.exit("music-db.js has no ALTAR_MUSIC_DB")
    return json.loads(m.group(1))


def load_master():
    rows = []
    with open(MASTER, encoding="utf-8") as f:
        header = f.readline().rstrip("\n").split("\t")
        for line in f:
            parts = line.rstrip("\n").split("\t")
            if len(parts) < len(header):
                parts += [""] * (len(header) - len(parts))
            rows.append(dict(zip(header, parts)))
    return rows


def parse_date(raw):
    s = (raw or "").strip()
    if not s or s == "0000":
        return None
    m = re.fullmatch(r"(\d{4})", s)
    if m:
        return int(m.group(1)), None, None
    m = re.fullmatch(r"(\d{4})-(\d{2})-(\d{2})", s)
    if m:
        y, mo, d = int(m.group(1)), int(m.group(2)), int(m.group(3))
        try:
            date(y, mo, d)
        except ValueError:
            return None
        return y, mo, d
    m = re.fullmatch(r"([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})", s)
    if m:
        mo = EN_MONTH.get(m.group(1).lower())
        if not mo:
            return None
        y, d = int(m.group(3)), int(m.group(2))
        try:
            date(y, mo, d)
        except ValueError:
            return None
        return y, mo, d
    return None


def album_score(master_album, db_album):
    a = (master_album or "").strip()
    b = (db_album or "").strip()
    if not a or not b:
        return 0
    if a == b:
        return 2
    ah, bh = a.split("/")[0].strip(), b.split("/")[0].strip()
    if ah and bh and (ah == bh or ah in b or bh in a):
        return 1
    return 0


def title_score(master_title, db_title):
    a = re.sub(r"\s+", " ", (master_title or "").strip().lower())
    b = re.sub(r"\s+", " ", (db_title or "").strip().lower())
    n = 0
    for x, y in zip(a, b):
        if x != y:
            break
        n += 1
    return n


def date_rank(parsed):
    if not parsed:
        return 0
    _y, mo, d = parsed
    if d:
        return 3
    if mo:
        return 2
    return 1


def choose_date(records, suffix, album, title):
    """catalogue + suffix. Same album beats a fuller date on a different album."""
    pool = [r for r in records if (r.get("suffix") or "").strip() == suffix]
    if not pool:
        return None

    def key(r):
        parsed = parse_date(r.get("release_date"))
        usable = date_rank(parsed) if parsed and parsed[0] >= 1970 else 0
        return (album_score(r.get("album"), album), usable, title_score(r.get("title"), title))

    best = max(pool, key=key)
    parsed = parse_date(best.get("release_date"))
    if not parsed or parsed[0] < 1970:
        return None
    return parsed


def byzantine(year, month):
    # Jan-Aug, and a monthless year: AD+5508. Sep-Dec: AD+5509.
    # 1 January 1700 = 7208.
    if month is not None and month >= 9:
        return year + 5509
    return year + 5508


def to_julian(year, month, day):
    if month and day and 1900 <= year <= 2099:
        d = date(year, month, day) - timedelta(days=13)
        return d.year, d.month, d.day
    return year, month, day


def seleucid(year, month):
    if month is None or month >= 4:
        return year + 311
    return year + 310


def espeak_out(args):
    r = subprocess.run(args, capture_output=True)
    if r.returncode != 0:
        err = (r.stderr or b"").decode("utf-8", "replace")[:400]
        raise RuntimeError("espeak failed " + err)
    return r.stdout.decode("utf-8", "replace")


def write_text(text):
    fd, path = tempfile.mkstemp(suffix=".txt")
    os.close(fd)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    return path


def en_phonemes(text):
    path = write_text(text)
    try:
        raw = espeak_out([ESPEAK, f"--path={ESPEAK_DIR}", "-v", "en-us", "-b", "1", "-q", "-x", "-f", path])
    finally:
        os.remove(path)
    return re.sub(r"\s+", " ", raw.replace("\r", " ").replace("\n", " ")).strip()


def to_cyr(ph):
    i, out = 0, []
    while i < len(ph):
        if ph[i].isspace():
            out.append(" ")
            i += 1
            continue
        hit = False
        for k, v in PHON:
            if ph.startswith(k, i):
                out.append(v)
                i += len(k)
                hit = True
                break
        if hit:
            continue
        if i + 1 < len(ph) and ph[i + 1].isdigit() and ph[i] in SINGLE:
            out.append(SINGLE[ph[i]])
            i += 2
            continue
        if ph[i] in SINGLE:
            out.append(SINGLE[ph[i]])
            i += 1
            continue
        if ph[i] in SKIP or ph[i].isdigit():
            i += 1
            continue
        UNKNOWN.add(ph[i])
        i += 1
    return re.sub(r" +", " ", "".join(out)).strip()


def ru_speakable(text):
    """Latin English would make -v ru switch to an English voice. Cyrillic stays."""
    if not re.search(r"[A-Za-z]", text):
        kept = re.sub(r"[^0-9\u0400-\u04FF]+", " ", text)
        return re.sub(r" +", " ", kept).strip()
    parts = re.split(r"([\u0400-\u04FF]+)", text)
    out = []
    for p in parts:
        if CYR.search(p):
            out.append(p)
        elif re.search(r"[A-Za-z0-9]", p):
            out.append(to_cyr(en_phonemes(p)))
    return re.sub(r" +", " ", " ".join(x for x in out if x)).strip()


def ru_album(album):
    for stem, spoken in RU_ALBUM:
        if stem in album:
            return spoken
    raise SystemExit("no Russian album name for " + album)


def akk_album(album):
    for name, ipa in AKK_ALBUM:
        if name in album:
            return ipa
    raise SystemExit("no Akkadian album IPA for " + album)


def clip_id(accent, text):
    return accent + "_" + hashlib.sha1(text.encode("utf-8")).hexdigest()[:10]


def split_cat(catalogue):
    m = re.fullmatch(r"(\d+)([A-C])?", (catalogue or "").strip())
    if not m:
        return "", ""
    return m.group(1), (m.group(2) or "")


def digit_steps(accent, digits, use_beads):
    steps = []
    for ch in digits:
        if not ch.isdigit():
            continue
        n = int(ch)
        if accent == "akk" and use_beads:
            steps.append(("b", "lc/akk/0_%d" % n))
        elif accent == "ru":
            steps.append(("f", RU_DIGITS[n]))
        elif accent == "fi":
            steps.append(("f", FI_DIGITS[n]))
        else:
            steps.append(("f", "[[%s]]" % en_phonemes(DE_DIGITS[n])))
    return steps


def date_steps(accent, parsed, use_beads):
    if not parsed:
        return []
    year, month, day = parsed
    if accent == "ru":
        y, mo, d = to_julian(year, month, day)
        am = byzantine(y, mo)
        if d and mo:
            phrase = "%d %s, от сотворения мира %d" % (d, RU_MONTH[mo], am)
        elif mo:
            phrase = "%s, от сотворения мира %d" % (RU_MONTH[mo], am)
        else:
            phrase = "от сотворения мира %d" % am
        return [("f", phrase)]
    if accent == "fi":
        if day and month:
            phrase = "%d. %s, seitsemäs aika %d" % (day, FI_MONTH[month], year)
        elif month:
            phrase = "%s, seitsemäs aika %d" % (FI_MONTH[month], year)
        else:
            phrase = "seitsemäs aika %d" % year
        return [("f", phrase)]
    sel = seleucid(year, month)
    return digit_steps("akk", str(sel), use_beads)


def build_slot(row, records, phoneme_name, use_beads):
    accent = kind_of(row["album"])
    cat_digits, suffix = split_cat(row.get("catalogue"))
    parsed = None
    if cat_digits:
        parsed = choose_date(records, suffix, row["album"], row.get("title"))
    steps = []
    if accent == "ru":
        steps.append(("f", ru_speakable(row["title"])))
        steps.append(("f", ru_album(row["album"])))
        steps.extend(digit_steps("ru", cat_digits, False))
        if suffix in RU_SUF:
            steps.append(("f", RU_SUF[suffix]))
        steps.extend(digit_steps("ru", row.get("release") or "", False))
        steps.extend(date_steps("ru", parsed, False))
        steps.append(("f", RU_NAME))
    elif accent == "fi":
        steps.append(("f", re.sub(r"\s+", " ", row["title"]).strip()))
        steps.append(("f", "Kantakainen"))
        steps.extend(digit_steps("fi", cat_digits, False))
        if suffix in FI_SUF:
            steps.append(("f", FI_SUF[suffix]))
        steps.extend(digit_steps("fi", row.get("release") or "", False))
        steps.extend(date_steps("fi", parsed, False))
        steps.append(("f", FI_NAME))
    else:
        steps.append(("f", "[[" + en_phonemes(row["title"]) + "]]"))
        steps.append(("f", akk_album(row["album"])))
        steps.extend(digit_steps("akk", cat_digits, use_beads))
        if suffix in AKK_SUF:
            steps.append(("f", AKK_SUF[suffix]))
        steps.extend(digit_steps("akk", row.get("release") or "", use_beads))
        steps.extend(date_steps("akk", parsed, use_beads))
        steps.append(("f", phoneme_name))
    return accent, parsed, [(k, t) for k, t in steps if t]


def render(accent, text, cid):
    wav = os.path.join(MT, cid + ".wav")
    ogg = os.path.join(MT, cid + ".ogg")
    opus = os.path.join(MT, cid + ".opus")
    said = os.path.join(MT, cid + ".said")
    voice = {"ru": "ru", "fi": "fi", "akk": "de"}[accent]
    fresh = True
    if os.path.isfile(wav) and os.path.getsize(wav) > 400 and os.path.isfile(said):
        with open(said, encoding="utf-8") as f:
            if f.read() == text:
                fresh = False
    if fresh:
        path = write_text(text)
        try:
            espeak_out([ESPEAK, f"--path={ESPEAK_DIR}", "-v", voice, "-b", "1", "-s", "132", "-p", "46", "-w", wav, "-f", path])
        finally:
            os.remove(path)
        if not os.path.isfile(wav) or os.path.getsize(wav) <= 400:
            raise RuntimeError("short wav " + cid)
        with open(said, "w", encoding="utf-8") as f:
            f.write(text)
    for dest, codec, extra in (
        (ogg, "libvorbis", ["-q:a", "4"]),
        (opus, "libopus", ["-b:a", "96k"]),
    ):
        if os.path.isfile(dest) and os.path.getsize(dest) > 400 and not fresh:
            continue
        subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", wav, "-c:a", codec, *extra, dest], check=True)
        if not os.path.isfile(dest) or os.path.getsize(dest) <= 400:
            raise RuntimeError("short " + dest)
    return cid, fresh


def main():
    if byzantine(1700, 1) != 7208:
        sys.exit("Byzantine check failed: 1 January 1700 is not 7208")
    if not os.path.isfile(ESPEAK) or not os.path.isfile(FFMPEG):
        sys.exit("espeak-ng or ffmpeg is not at the D: toolchain path")
    use_beads = os.path.isfile(AKK_OGG) and os.path.getsize(AKK_OGG) > 400
    db = load_db()
    master = load_master()
    by_cat = {}
    for rec in master:
        num = (rec.get("catalogue") or "").strip()
        if not num.isdigit():
            continue
        by_cat.setdefault(str(int(num)), []).append(rec)

    phoneme_name = "[[" + en_phonemes(AKK_NAME_SRC) + "]]"
    os.makedirs(MT, exist_ok=True)
    slots = {}
    jobs = {}
    counts = {"ru": 0, "fi": 0, "akk": 0}
    beads = 0
    empty = []
    chosen = []
    for slot, row in db.items():
        accent = kind_of(row.get("album") or "")
        if not accent:
            continue
        counts[accent] += 1
        cat_digits, _suf = split_cat(row.get("catalogue"))
        records = by_cat.get(str(int(cat_digits)), []) if cat_digits else []
        accent, parsed, steps = build_slot(row, records, phoneme_name, use_beads)
        out = []
        for kind, text in steps:
            if kind == "b":
                out.append({"b": text})
                beads += 1
                continue
            cid = clip_id(accent, text)
            jobs[(accent, text)] = cid
            out.append({"f": "mt/" + cid})
        slots[slot] = out
        if not out:
            empty.append(slot)
        when = ""
        if parsed:
            y, mo, d = parsed
            when = "%04d" % y
            if mo:
                when += "-%02d" % mo
            if d:
                when += "-%02d" % d
        chosen.append("%s %s %s" % (slot, accent, when or "-"))

    print("SLOTS ru=%d fi=%d akk=%d" % (counts["ru"], counts["fi"], counts["akk"]), flush=True)
    print("CLIPS %d  BEADS %d  beads=%s" % (len(jobs), beads, "akk.ogg" if use_beads else "synthesized"), flush=True)
    done = 0
    with ThreadPoolExecutor(max_workers=4) as pool:
        futs = [pool.submit(render, accent, text, cid) for (accent, text), cid in jobs.items()]
        for fut in as_completed(futs):
            cid, fresh = fut.result()
            done += 1
            if done % 10 == 0 or done == len(futs):
                print("RENDER %d/%d %s%s" % (done, len(futs), cid, "" if fresh else " kept"), flush=True)

    index = {"slots": slots}
    with open(os.path.join(HALF, "index.json"), "w", encoding="utf-8") as f:
        json.dump(index, f, ensure_ascii=False, indent=2)
        f.write("\n")

    # Self-check against the db, not against the index we just trusted.
    missing = []
    short = []
    db2 = load_db()
    have = set(slots)
    for slot, row in db2.items():
        if kind_of(row.get("album") or "") and slot not in have:
            missing.append(slot)
        for step in slots.get(slot, []):
            if "b" in step:
                continue
            cid = step["f"].split("/", 1)[1]
            for ext in (".wav", ".ogg", ".opus"):
                p = os.path.join(MT, cid + ext)
                if not os.path.isfile(p) or os.path.getsize(p) <= 400:
                    short.append(cid + ext)
    no_steps = [s for s, steps in slots.items() if not steps]
    lines = [
        "v1.69 speech half. Not copied into live/.",
        "slots: ru %d, fi %d, akk %d" % (counts["ru"], counts["fi"], counts["akk"]),
        "clips: %d" % len(jobs),
        "bead steps: %d" % beads,
        "slots with no steps: %s" % (", ".join(no_steps) if no_steps else "none"),
        "akk digits: %s" % ("beads lc/akk/0_N (akk.ogg present, digits not synthesized)" if use_beads else "synthesized"),
        "check: 1 January 1700 = %d" % byzantine(1700, 1),
    ]
    if UNKNOWN:
        lines.append("unmapped phoneme chars: " + "".join(sorted(UNKNOWN)))
    lines.append("dates:")
    lines.extend(chosen)
    with open(os.path.join(HALF, "README.txt"), "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    print("\n".join(lines[:6]), flush=True)
    if missing or short or no_steps or UNKNOWN:
        print("CHECK FAIL missing=%s short=%d unknown=%s" % (missing, len(set(short)), "".join(sorted(UNKNOWN))), flush=True)
        sys.exit(1)
    print("CHECK OK files=%d" % (len(jobs) * 3), flush=True)


if __name__ == "__main__":
    main()
