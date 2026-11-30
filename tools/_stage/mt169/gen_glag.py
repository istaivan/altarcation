# Russian, Finnish, and Ešrā recital clips for v1.69.
# Writes only under tools/_stage/mt169/glag/. Does not touch live/ or the master.
import hashlib
import json
import re
import subprocess
import sys
import unicodedata
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(r"D:\DPS Phaser Projects\NoText VoiceTalent Jamference AI Game Jam Hack 3 2023-11-03")
STAGE = ROOT / "tools" / "_stage" / "mt169" / "glag"
MT = STAGE / "mt"
PLAN = ROOT / "tools" / "_stage" / "mt169" / "plan.json"
MUSIC_DB = ROOT / "live" / "music-db.js"
LC = ROOT / "live" / "assets" / "audio" / "voice" / "lc"
ESPEAK_DIR = Path(r"D:\toolchains\espeak-ng\eSpeak NG")
ESPEAK = ESPEAK_DIR / "espeak-ng.exe"
FFMPEG = Path(r"D:\toolchains\ffmpeg\bin\ffmpeg.exe")

RU_DIGITS = "ноль один два три четыре пять шесть семь восемь девять".split()
FI_DIGITS = "nolla yksi kaksi kolme neljä viisi kuusi seitsemän kahdeksan yhdeksän".split()
RU_GEN = ["", "января", "февраля", "марта", "апреля", "мая", "июня",
          "июля", "августа", "сентября", "октября", "ноября", "декабря"]
FI_PART = ["", "tammikuuta", "helmikuuta", "maaliskuuta", "huhtikuuta", "toukokuuta",
           "kesäkuuta", "heinäkuuta", "elokuuta", "syyskuuta", "lokakuuta",
           "marraskuuta", "joulukuuta"]
FI_NOM = ["", "tammikuu", "helmikuu", "maaliskuu", "huhtikuu", "toukokuu",
          "kesäkuu", "heinäkuu", "elokuu", "syyskuu", "lokakuu", "marraskuu", "joulukuu"]
RU_ALBUMS = {
    "milostiv": "Милостив",
    "mdr": "Мудр",
    "nadezn": "Надежн",
    "drzk": "Дрзк",
    "vern": "Верн",
    "тврдо": "Тврдо",
    "strastn": "Страстн",
}
AKK_ALBUMS = {
    "Ešrā": "[[?ES'ra:]]",
    "SebēšEšrā": "[[s'ebe:S ?ES'ra:]]",
    "Tišēešrā": "[[tiS'e: ?eS'ra:]]",
    "SamāššEšrā": "[[sama:S ?eS'ra:]]",
    "ŠalāšEšrā": "[[Sa'la:S ?eS'ra:]]",
    "Ḫamišešrā": "[[xamiS'eSra:]]",
    "ŠeššEšrā": "[[SeS ?eS'ra:]]",
}
REMASTER = {
    "A": {"ru": "альфа", "fi": "alfa", "akk": "[[?alfa]]"},
    "B": {"ru": "бета", "fi": "beeta", "akk": "[[b'e:ta]]"},
    "C": {"ru": "гамма", "fi": "gamma", "akk": "[[g'ama]]"},
}
WHO = {
    "ru": "Дуглас Пи Стоотофф",
    "fi": "Douglas P. Stoothoff",
}
FOLD = {
    "á": "a", "à": "a", "â": "a", "ä": "a", "ã": "a", "å": "a", "ā": "a", "ă": "a", "ą": "a",
    "é": "e", "è": "e", "ê": "e", "ë": "e", "ē": "e", "ě": "e", "ę": "e", "ė": "e",
    "í": "i", "ì": "i", "î": "i", "ï": "i", "ī": "i", "ı": "i",
    "ó": "o", "ò": "o", "ô": "o", "ö": "o", "õ": "o", "ō": "o", "ő": "o",
    "ú": "u", "ù": "u", "û": "u", "ü": "u", "ū": "u", "ŭ": "u", "ů": "u", "ű": "u",
    "ý": "y", "ÿ": "y", "ñ": "n", "ń": "n", "ň": "n",
    "ç": "c", "č": "c", "ć": "c", "š": "s", "ś": "s", "ş": "s",
    "ž": "z", "ź": "z", "ż": "z", "ř": "r", "ł": "l", "đ": "d", "ð": "d", "þ": "th",
    "ø": "o", "æ": "ae", "œ": "oe", "ß": "ss", "ḫ": "h", "ḥ": "h",
}
RU_DI = [
    ("sch", "ш"), ("sh", "ш"), ("ch", "ч"), ("th", "т"), ("ph", "ф"), ("wh", "в"),
    ("ck", "к"), ("qu", "кв"), ("ee", "и"), ("oo", "у"), ("ou", "у"), ("ea", "и"),
    ("ai", "ей"), ("ay", "ей"), ("ey", "ей"), ("oy", "ой"), ("ow", "оу"), ("aw", "о"),
    ("ng", "нг"), ("x", "кс"),
]
RU_CH = {
    "a": "а", "b": "б", "c": "к", "d": "д", "e": "е", "f": "ф", "g": "г", "h": "х",
    "i": "и", "j": "дж", "k": "к", "l": "л", "m": "м", "n": "н", "o": "о", "p": "п",
    "q": "к", "r": "р", "s": "с", "t": "т", "u": "у", "v": "в", "w": "в", "y": "и", "z": "з",
}


def load_js_object(path):
    text = path.read_text(encoding="utf-8")
    i = text.index("{")
    depth = 0
    for j in range(i, len(text)):
        if text[j] == "{":
            depth += 1
        elif text[j] == "}":
            depth -= 1
            if depth == 0:
                return json.loads(text[i:j + 1])
    raise RuntimeError("no object in " + str(path))


def am_year(year, month):
    if not month or month < 9:
        return year + 5508
    return year + 5509


def to_julian(year, month, day):
    shift = 13 if 1900 <= year <= 2099 else 0
    got = date(year, month, day) - timedelta(days=shift)
    return got.year, got.month, got.day


def seleucid(year, month):
    if month is None or month >= 4:
        return year + 311
    return year + 310


def parse_ad(raw):
    if raw is None:
        return None
    s = str(raw).strip()
    if not s:
        return None
    m = re.fullmatch(r"(\d{4})-(\d{2})-(\d{2})", s)
    if m:
        return int(m.group(1)), int(m.group(2)), int(m.group(3))
    m = re.fullmatch(r"(\d{4})-(\d{2})", s)
    if m:
        return int(m.group(1)), int(m.group(2)), None
    m = re.fullmatch(r"(\d{4})", s)
    if m:
        return int(m.group(1)), None, None
    return None


def check_calendars():
    assert am_year(1700, 1) == 7208
    assert to_julian(2025, 10, 30) == (2025, 10, 17)
    assert to_julian(2025, 5, 9) == (2025, 4, 26)
    assert seleucid(2024, None) == 2335
    assert seleucid(2024, 3) == 2334
    assert seleucid(2024, 4) == 2335
    assert seleucid(2025, 2) == 2335
    assert seleucid(2025, None) == 2336


def fold_text(text):
    return "".join(FOLD.get(ch.lower(), ch) if ch.lower() in FOLD else ch for ch in text)


def strip_unspeakable(text):
    return re.sub(r"[\u3040-\u30ff\u3400-\u9fff\uff66-\uff9f]", " ", text)


def clean_base(text):
    text = text or ""
    text = text.replace("_", " ")
    text = text.replace("—", ", ").replace("–", ", ").replace("…", " ")
    text = text.replace(";", ",")
    text = text.replace('"', " ").replace("“", " ").replace("”", " ")
    text = text.replace("’", "'").replace("‘", "'")
    text = strip_unspeakable(text)
    text = re.sub(r"\s+", " ", text).strip(" ,")
    return text


def tidy(text):
    text = text.replace("(", ", ").replace(")", " ")
    text = re.sub(r"\s+", " ", text)
    text = re.sub(r"\s+,", ",", text)
    text = re.sub(r",\s*,", ",", text)
    return text.strip(" ,")


def ru_letters(word):
    w = word.lower().replace("'", "")
    i = 0
    out = []
    while i < len(w):
        hit = False
        for dig, rep in RU_DI:
            if w.startswith(dig, i):
                out.append(rep)
                i += len(dig)
                hit = True
                break
        if hit:
            continue
        ch = w[i]
        if ch == "c" and i + 1 < len(w) and w[i + 1] in "eiy":
            out.append("с")
        else:
            out.append(RU_CH.get(ch, ""))
        i += 1
    return "".join(out)


def walk_letters(text, letter_fn):
    out = []
    buf = []

    def flush():
        if buf:
            out.append(letter_fn("".join(buf)))
            buf.clear()

    for ch in text:
        if ch.isascii() and ch.isalpha():
            buf.append(ch)
        elif ch == "'":
            continue
        else:
            flush()
            out.append(ch)
    flush()
    return tidy("".join(out))


def to_russian(text):
    text = fold_text(clean_base(text))
    text = text.replace("&", " и ").replace("#", " номер ")
    spoken = walk_letters(text, ru_letters)
    if re.search(r"[A-Za-z]", spoken):
        raise RuntimeError("Latin left in Russian: " + spoken)
    return spoken


def ru_album(album):
    head = album.split("/")[0].strip()
    folded = fold_text(head.casefold())
    for ch in ("\u044a", "\u044c", "\u0463"):
        folded = folded.replace(ch, "")
    key = re.sub(r"[^a-z\u0400-\u04ff]+", "", folded)
    if key not in RU_ALBUMS:
        raise RuntimeError("no Russian album mouth for " + album + " (" + key + ")")
    return RU_ALBUMS[key]


def akk_album(album):
    key = re.sub(r"\s+", "", unicodedata.normalize("NFC", album).casefold())
    table = {
        re.sub(r"\s+", "", unicodedata.normalize("NFC", name).casefold()): ipa
        for name, ipa in AKK_ALBUMS.items()
    }
    if key not in table:
        raise RuntimeError("no Akkadian IPA for album " + album)
    return table[key]


def ru_date(ymd):
    y, m, d = ymd
    am = am_year(y, m)
    if d and m:
        _jy, jm, jd = to_julian(y, m, d)
        return "%d %s, от сотворения мира %d" % (jd, RU_GEN[jm], am)
    if m:
        names = ["", "январь", "февраль", "март", "апрель", "май", "июнь",
                 "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"]
        return "%s, от сотворения мира %d" % (names[m], am)
    return "от сотворения мира %d" % am


def fi_date(ymd):
    y, m, d = ymd
    if d and m:
        return "seitsemäs aika, %d. %s %d" % (d, FI_PART[m], y)
    if m:
        return "seitsemäs aika, %s %d" % (FI_NOM[m], y)
    return "seitsemäs aika %d" % y


def fi_title(text):
    text = clean_base(text).replace("&", " ja ").replace("#", " numero ")
    return tidy(text)


def sid(accent, text):
    return accent + "_" + hashlib.sha1(text.encode("utf-8")).hexdigest()[:10]


def phonemes(text, cache):
    text = tidy(fold_text(clean_base(text)).replace("&", " and ").replace("#", " number "))
    if text in cache:
        return cache[text]
    tmp = STAGE / "_pho.txt"
    STAGE.mkdir(parents=True, exist_ok=True)
    tmp.write_text(text, encoding="utf-8")
    proc = subprocess.run(
        [str(ESPEAK), "--path=" + str(ESPEAK_DIR), "-v", "en-us", "-q", "-x", "-f", str(tmp)],
        check=True, capture_output=True,
    )
    raw = proc.stdout
    if raw.startswith(b"\xff\xfe") or raw.startswith(b"\xfe\xff"):
        got = raw.decode("utf-16")
    else:
        got = raw.decode("utf-8", "replace")
    lines = [ln.strip() for ln in got.splitlines() if ln.strip()]
    pho = re.sub(r"\([a-z]{2,}\)", "", " ".join(lines)).strip()
    if not pho:
        raise RuntimeError("espeak -x empty for: " + text)
    wrapped = pho if pho.startswith("[[") else "[[" + pho + "]]"
    if not wrapped.endswith("]]"):
        wrapped += "]]"
    cache[text] = wrapped
    return wrapped


def catalogue_parts(catalogue):
    hit = re.fullmatch(r"(\d{4})([A-C])?", (catalogue or "").strip(), re.I)
    if not hit:
        raise RuntimeError("bad catalogue " + str(catalogue))
    return hit.group(1), (hit.group(2) or "").upper()


def release_digits(release):
    if release is None:
        return ""
    if isinstance(release, int):
        return str(release)
    s = str(release).strip()
    return s if re.fullmatch(r"\d+", s) else ""


def build(plan_slots, music):
    by_plan = {row["slot"]: row for row in plan_slots}
    cache = {}
    jobs = {}
    index = {}
    accents = {}

    def add(accent, text, steps):
        if accent == "akk" and not (text.startswith("[[") and text.endswith("]]")):
            raise RuntimeError("Akkadian line is not phonemes: " + text)
        if accent == "ru" and re.search(r"[A-Za-z]", text):
            raise RuntimeError("Latin left in Russian: " + text)
        cid = sid(accent, text)
        prev = jobs.get(cid)
        if prev and prev[0] != text:
            raise RuntimeError("hash collision " + cid)
        voice = {"ru": "ru", "fi": "fi", "akk": "de"}[accent]
        jobs[cid] = (text, voice)
        steps.append({"f": "mt/" + cid})

    def digit_steps(accent, number, steps):
        for ch in str(number):
            n = int(ch)
            if accent == "akk" and (LC / "akk.ogg").is_file() and (LC / "akk.ogg").stat().st_size > 400:
                steps.append({"b": "lc/akk/0_%d" % n})
            elif accent == "ru":
                add("ru", RU_DIGITS[n], steps)
            elif accent == "fi":
                add("fi", FI_DIGITS[n], steps)
            else:
                add("akk", phonemes(["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"][n], cache), steps)

    for slot, row in music.items():
        plan = by_plan.get(slot)
        if not plan or plan.get("accent") not in ("ru", "fi", "akk"):
            continue
        accent = plan["accent"]
        title = row.get("title") or plan.get("title") or slot
        album = plan.get("album") or row.get("album") or ""
        digits, suffix = catalogue_parts(plan.get("catalogue") or row.get("catalogue") or "")
        ymd = parse_ad(plan.get("ad_date"))
        steps = []
        if accent == "ru":
            add("ru", to_russian(title), steps)
            add("ru", ru_album(album), steps)
        elif accent == "fi":
            add("fi", fi_title(title), steps)
            add("fi", fi_title(album), steps)
        else:
            add("akk", phonemes(title, cache), steps)
            add("akk", akk_album(album), steps)
        digit_steps(accent, digits, steps)
        if suffix:
            add(accent, REMASTER[suffix][accent], steps)
        rel = release_digits(plan.get("release"))
        if rel:
            digit_steps(accent, rel, steps)
        if ymd:
            if accent == "ru":
                add("ru", ru_date(ymd), steps)
            elif accent == "fi":
                add("fi", fi_date(ymd), steps)
            else:
                digit_steps("akk", seleucid(ymd[0], ymd[1]), steps)
        if accent == "akk":
            add("akk", phonemes("Douglas P. Stoothoff", cache), steps)
        else:
            add(accent, WHO[accent], steps)
        if not steps:
            raise RuntimeError("no steps for " + slot)
        index[slot] = steps
        accents[slot] = accent
    return index, jobs, accents


def say(voice, text, wav):
    said = wav.with_suffix(".said")
    done = wav.is_file() and wav.stat().st_size > 400 and said.is_file() and said.read_text(encoding="utf-8") == text
    if not done:
        tmp = wav.with_suffix(".txt")
        tmp.write_text(text, encoding="utf-8")
        subprocess.run(
            [str(ESPEAK), "--path=" + str(ESPEAK_DIR), "-v", voice, "-b", "1", "-s", "132", "-p", "46",
             "-w", str(wav), "-f", str(tmp)],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        tmp.unlink(missing_ok=True)
        said.write_text(text, encoding="utf-8")
        if not wav.is_file() or wav.stat().st_size <= 400:
            raise RuntimeError("wav too small " + wav.name)


def encode(wav):
    for ext, args in ((".ogg", ["-c:a", "libvorbis", "-q:a", "4"]), (".opus", ["-c:a", "libopus", "-b:a", "96k"])):
        dest = wav.with_suffix(ext)
        if dest.is_file() and dest.stat().st_size > 400 and dest.stat().st_mtime >= wav.stat().st_mtime:
            continue
        subprocess.run(
            [str(FFMPEG), "-y", "-hide_banner", "-loglevel", "error", "-i", str(wav), *args, str(dest)],
            check=True,
        )


def self_check(index, jobs):
    missing = []
    clip_ids = set()
    for slot, steps in index.items():
        if not steps:
            missing.append(slot + " empty")
        for step in steps:
            if "b" in step:
                continue
            cid = step["f"].split("/", 1)[1]
            clip_ids.add(cid)
            for ext in (".wav", ".ogg", ".opus"):
                path = MT / (cid + ext)
                if not path.is_file() or path.stat().st_size <= 400:
                    missing.append(str(path))
            said = MT / (cid + ".said")
            if not said.is_file() or said.read_text(encoding="utf-8") != jobs[cid][0]:
                missing.append(str(said))
    return clip_ids, missing


def main():
    check_calendars()
    dry = "--dry" in sys.argv
    if not dry and (not ESPEAK.is_file() or not FFMPEG.is_file()):
        print("STOP espeak or ffmpeg missing")
        return 2
    plan = json.loads(PLAN.read_text(encoding="utf-8"))
    music = load_js_object(MUSIC_DB)
    index, jobs, accents = build(plan["slots"], music)
    from collections import Counter
    counts = Counter(accents.values())
    print("slots", len(index), "clips", len(jobs),
          "ru", counts["ru"], "fi", counts["fi"], "akk", counts["akk"], flush=True)
    if dry:
        for slot, steps in list(index.items())[:3]:
            shown = []
            for step in steps:
                if "b" in step:
                    shown.append(step["b"])
                else:
                    shown.append(jobs[step["f"].split("/", 1)[1]][0][:60])
            print(slot, " | ".join(shown))
        return 0
    MT.mkdir(parents=True, exist_ok=True)

    def one(item):
        cid, (text, voice) = item
        wav = MT / (cid + ".wav")
        say(voice, text, wav)
        encode(wav)
        return cid

    with ThreadPoolExecutor(max_workers=3) as ex:
        futs = [ex.submit(one, it) for it in jobs.items()]
        n = 0
        for fu in as_completed(futs):
            fu.result()
            n += 1
            if n % 15 == 0 or n == len(futs):
                print("encoded", n, flush=True)
    clip_ids, missing = self_check(index, jobs)
    (STAGE / "index.json").write_text(
        json.dumps({"slots": index}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    lines = [
        "glag recital clips",
        "slots %d" % len(index),
        "clips %d" % len(jobs),
        "accent slots: ru %d, fi %d, akk %d" % (counts["ru"], counts["fi"], counts["akk"]),
        "missing %d" % len(missing),
    ]
    (STAGE / "README.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("GLAG DONE slots", len(index), "clips", len(clip_ids), "missing", len(missing), flush=True)
    if missing:
        print("\n".join(missing[:20]))
        return 1
    if len(clip_ids) != len(jobs):
        print("clip set mismatch", len(clip_ids), len(jobs))
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
