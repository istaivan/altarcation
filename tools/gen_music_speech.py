# ALTARCATION v1.69 music-recital speech.
# Speaks each music-db slot and each anc_* slot into tools/_stage/mt169/voice only.
# Does not write live/, the master, or a ship directory.

import argparse
import csv
import hashlib
import json
import re
import subprocess
import sys
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STAGE = ROOT / "tools" / "_stage" / "mt169"
VOICE_DIR = STAGE / "voice"
MT_DIR = VOICE_DIR / "mt"
DATES_JSON = STAGE / "dates.json"
MASTER = Path(r"D:\DPS Phaser Projects\DPS_MUSIC_MASTER.txt")
MUSIC_DB = ROOT / "live" / "music-db.js"
ANCIENT_DB = ROOT / "live" / "music-ancient.js"
LIVE_LC = ROOT / "live" / "assets" / "audio" / "voice" / "lc"
ESPEAK_DIR = Path(r"D:\toolchains\espeak-ng\eSpeak NG")
ESPEAK = ESPEAK_DIR / "espeak-ng.exe"
FFMPEG = Path(r"D:\toolchains\ffmpeg\bin\ffmpeg.exe")

VOICES = {
    "en": "en-us",
    "ru": "ru",
    "fi": "fi",
    "grc": "grc",
    "akk": "de",
    "got": "de+m3",
}

RU_DIGITS = "ноль один два три четыре пять шесть семь восемь девять".split()
FI_DIGITS = "nolla yksi kaksi kolme neljä viisi kuusi seitsemän kahdeksan yhdeksän".split()
EN_DIGITS = "zero one two three four five six seven eight nine".split()

EN_MONTHS = ["", "January", "February", "March", "April", "May", "June",
             "July", "August", "September", "October", "November", "December"]
RU_GEN = ["", "января", "февраля", "марта", "апреля", "мая", "июня",
          "июля", "августа", "сентября", "октября", "ноября", "декабря"]
RU_NOM = ["", "январь", "февраль", "март", "апрель", "май", "июнь",
          "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"]
FI_PART = ["", "tammikuuta", "helmikuuta", "maaliskuuta", "huhtikuuta", "toukokuuta",
           "kesäkuuta", "heinäkuuta", "elokuuta", "syyskuuta", "lokakuuta",
           "marraskuuta", "joulukuuta"]
FI_NOM = ["", "tammikuu", "helmikuu", "maaliskuu", "huhtikuu", "toukokuu",
          "kesäkuu", "heinäkuu", "elokuu", "syyskuu", "lokakuu", "marraskuu", "joulukuu"]
MONTH_INDEX = {name.lower(): i for i, name in enumerate(EN_MONTHS) if name}
MONTH_INDEX.update({n[:3]: i for n, i in list(MONTH_INDEX.items())})

# Curated album mouths. Keys are casefolded stems.
RU_ALBUMS = {
    "milostiv": "Милостив",
    "mdr": "Мудр",
    "nadezn": "Надежн",
    "drzk": "Дрзк",
    "vern": "Верн",
    "тврдо": "Тврдо",
    "strastn": "Страстн",
}
GR_ALBUMS = {
    "novemdeka": "νόβεμ δέκα",
    "septedeka": "σέπτε δέκα",
    "octodeka": "ὀκτώ δέκα",
    "rhombus": "ῥόμβος",
    "hepta": "ἑπτά",
    "hexa": "ἕξα",
}
AKK_ALBUMS = {
    "ešrā": "[[?ES'ra:]]",
    "sebēšešrā": "[[sEb'e:S?ES'ra:]]",
    "tišēešrā": "[[t'iSe:?eS'ra:]]",
    "samāššešrā": "[[sAm'a:SS?ES'ra:]]",
    "šalāšešrā": "[[SAl'a:S?ES'ra:]]",
    "ḫamišešrā": "[[xAm'iS?eS'ra:]]",
    "šeššešrā": "[[S'eSS?ES'ra:]]",
}
REMASTER = {
    "A": {"en": "alpha", "fi": "alfa", "ru": "альфа", "grc": "ἄλφα", "got": "Alpha"},
    "B": {"en": "beta", "fi": "beeta", "ru": "бета", "grc": "βῆτα", "got": "Beta"},
    "C": {"en": "gamma", "fi": "gamma", "ru": "гамма", "grc": "γάμμα", "got": "Gamma"},
}
ARTIST = {
    "en": "Douglas P. Stoothoff",
    "fi": "Douglas P. Stoothoff",
    "ru": "Дуглас П. Стутофф",
    "grc": "Δούγλας Π. Στοοθόφ",
    "got": "Douglas P. Stoothoff",
}

FOLD = {
    "á": "a", "à": "a", "â": "a", "ä": "a", "ã": "a", "å": "a", "ā": "a", "ă": "a", "ą": "a",
    "é": "e", "è": "e", "ê": "e", "ë": "e", "ē": "e", "ě": "e", "ę": "e", "ė": "e",
    "í": "i", "ì": "i", "î": "i", "ï": "i", "ī": "i", "ı": "i",
    "ó": "o", "ò": "o", "ô": "o", "ö": "o", "õ": "o", "ō": "o", "ő": "o",
    "ú": "u", "ù": "u", "û": "u", "ü": "u", "ū": "u", "ŭ": "u", "ů": "u", "ű": "u",
    "ý": "y", "ÿ": "y", "ñ": "n", "ń": "n", "ň": "n",
    "ç": "c", "č": "c", "ć": "c", "š": "s", "ś": "s", "ş": "s", "ṣ": "s",
    "ž": "z", "ź": "z", "ż": "z", "ř": "r", "ł": "l", "đ": "d", "ð": "d", "þ": "th",
    "ø": "o", "æ": "ae", "œ": "oe", "ß": "ss", "ḫ": "h", "ḥ": "h",
}
RU_DI = [
    ("sch", "ш"), ("sh", "ш"), ("ch", "ч"), ("th", "т"), ("ph", "ф"), ("wh", "в"),
    ("gh", ""), ("ck", "к"), ("qu", "кв"), ("ee", "и"), ("oo", "у"), ("ou", "у"),
    ("ea", "и"), ("ai", "ей"), ("ay", "ей"), ("ey", "ей"), ("oy", "ой"), ("ow", "оу"),
    ("aw", "о"), ("ng", "нг"), ("x", "кс"),
]
RU_CH = {
    "a": "а", "b": "б", "c": "к", "d": "д", "e": "е", "f": "ф", "g": "г", "h": "х",
    "i": "и", "j": "дж", "k": "к", "l": "л", "m": "м", "n": "н", "o": "о", "p": "п",
    "q": "к", "r": "р", "s": "с", "t": "т", "u": "у", "v": "в", "w": "в", "y": "и", "z": "з",
}
GR_DI = [
    ("th", "θ"), ("ph", "φ"), ("ch", "χ"), ("sh", "σ"), ("ts", "τσ"),
    ("ee", "ι"), ("oo", "ου"), ("ou", "ου"), ("ea", "ι"),
    ("ai", "αι"), ("ay", "αι"), ("ei", "ει"), ("ey", "ει"), ("oy", "οι"), ("ow", "ου"),
    ("qu", "κ"),
]
GR_CH = {
    "a": "α", "b": "β", "c": "κ", "d": "δ", "e": "ε", "f": "φ", "g": "γ", "h": "χ",
    "i": "ι", "j": "ι", "k": "κ", "l": "λ", "m": "μ", "n": "ν", "o": "ο", "p": "π",
    "q": "κ", "r": "ρ", "s": "σ", "t": "τ", "u": "υ", "v": "β", "w": "β", "x": "ξ",
    "y": "ι", "z": "ζ",
}
GR_ONES = ["οὐδέν", "ἕν", "δύο", "τρία", "τέσσαρα", "πέντε", "ἕξ", "ἑπτά", "ὀκτώ", "ἐννέα"]
GR_TEENS = ["δέκα", "ἕνδεκα", "δώδεκα", "τρεισκαίδεκα", "τεσσαρεσκαίδεκα", "πεντεκαίδεκα",
            "ἑκκαίδεκα", "ἑπτακαίδεκα", "ὀκτωκαίδεκα", "ἐννεακαίδεκα"]
GR_TENS = ["", "", "εἴκοσι", "τριάκοντα", "τεσσαράκοντα", "πεντήκοντα", "ἑξήκοντα",
           "ἑβδομήκοντα", "ὀγδοήκοντα", "ἐνενήκοντα"]
GR_HUND = ["", "ἑκατόν", "διακόσια", "τριακόσια", "τετρακόσια", "πεντακόσια",
           "ἑξακόσια", "ἑπτακόσια", "ὀκτακόσια", "ἐνακόσια"]


def am_year(year, month):
    """Byzantine Anno Mundi. Jan-Aug and a monthless year use +5508; Sep-Dec use +5509."""
    if not month or month < 9:
        return year + 5508
    return year + 5509


def to_julian(year, month, day):
    """Gregorian minus 13 days in 1900-2099. The spoken Russian day uses this."""
    shift = 13 if 1900 <= year <= 2099 else 0
    d = date(year, month, day) - timedelta(days=shift)
    return d.year, d.month, d.day


def year_index(year):
    """776 BC is index 1. Positive year is AD. Negative year is BC (-128 = 128 BC)."""
    if year > 0:
        return year + 776
    if year < 0:
        return 777 - (-year)
    return None


def olympiad_parts(year):
    idx = year_index(year)
    return (idx - 1) // 4 + 1, (idx - 1) % 4 + 1


def seleucid(year, month):
    """Month >= 4, or no month: AD+311. Jan-Mar: AD+310."""
    if month is None or month >= 4:
        return year + 311
    return year + 310


def _check_calendars():
    assert am_year(1700, 1) == 7208
    jy, jm, jd = to_julian(2025, 10, 16)
    assert (jy, jm, jd) == (2025, 10, 3)
    assert am_year(2025, 10) == 7534
    assert olympiad_parts(-776) == (1, 1)
    assert olympiad_parts(-128) == (163, 1)
    assert seleucid(2024, None) == 2335
    assert seleucid(2024, 3) == 2334
    assert seleucid(2024, 4) == 2335


def gr_cardinal(n):
    n = int(n)
    if n < 0:
        return "μείον " + gr_cardinal(-n)
    if n < 10:
        return GR_ONES[n]
    if n < 20:
        return GR_TEENS[n - 10]
    if n < 100:
        tens, ones = divmod(n, 10)
        return GR_TENS[tens] if ones == 0 else GR_TENS[tens] + " " + GR_ONES[ones]
    if n < 1000:
        hund, rest = divmod(n, 100)
        return GR_HUND[hund] if rest == 0 else GR_HUND[hund] + " " + gr_cardinal(rest)
    if n < 10000:
        thou, rest = divmod(n, 1000)
        head = "χίλια" if thou == 1 else gr_cardinal(thou) + " χιλιάδες"
        return head if rest == 0 else head + " " + gr_cardinal(rest)
    return " ".join(GR_ONES[int(ch)] for ch in str(n))


def spell_greek_numbers(text):
    return re.sub(r"\d+", lambda m: gr_cardinal(int(m.group(0))), text)


def final_sigma(text):
    return re.sub(r"σ(?![Α-ωά-ώἈ-ῼ])", "ς", text)


def fold_text(text):
    out = []
    for ch in text:
        low = ch.lower()
        out.append(FOLD.get(low, ch))
    return "".join(out)


def strip_unspeakable(text):
    """Drop CJK, kana, and fullwidth kana. A Latin or Cyrillic reading in the title remains."""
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
        elif ch == "y" and (i == 0 or (i + 1 < len(w) and w[i + 1] in "aeiou")):
            out.append("й")
        else:
            out.append(RU_CH.get(ch, ""))
        i += 1
    return "".join(out)


def gr_letters(word):
    w = word.lower().replace("'", "")
    i = 0
    out = []
    while i < len(w):
        hit = False
        for dig, rep in GR_DI:
            if w.startswith(dig, i):
                out.append(rep)
                i += len(dig)
                hit = True
                break
        if hit:
            continue
        out.append(GR_CH.get(w[i], ""))
        i += 1
    return "".join(out)


def _walk_letters(text, letter_fn):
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
    return _walk_letters(text, ru_letters)


def to_greek(text):
    text = fold_text(clean_base(text))
    text = text.replace("&", " καὶ ").replace("#", " ἀριθμός ")
    spoken = final_sigma(_walk_letters(text, gr_letters))
    return tidy(spell_greek_numbers(spoken))


def ru_stem(album):
    """Fold carons (Naděžnъ has both ě and ž) and drop the Glagolitic yer letters."""
    stem = fold_text(album.split("/")[0].strip().casefold())
    for ch in "ъьѣ":
        stem = stem.replace(ch, "")
    return re.sub(r"[^a-zа-яё]+", "", stem)


def ru_album(album):
    stem = ru_stem(album)
    if stem in RU_ALBUMS:
        return RU_ALBUMS[stem]
    return to_russian(album.split("/")[0])


def gr_album(album):
    flat = re.sub(r"[^a-z0-9]+", "", album.casefold())
    for key in ("novemdeka", "septedeka", "octodeka", "rhombus", "hepta", "hexa"):
        if key in flat:
            spoken = GR_ALBUMS[key]
            if "earlier" in album.casefold():
                spoken += " καὶ πρότερον"
            return spoken
    return to_greek(album)


def akk_album_key(album):
    return re.sub(r"\s+", "", album.casefold())


def is_cyrillic_album(album):
    if any(ch in album for ch in "ъьѣ"):
        return True
    return any("\u0400" <= ch <= "\u04ff" for ch in album)


def is_esra_album(album):
    return ("Ešr" in album) or ("ešrā" in album)


def is_greek_album(album):
    flat = re.sub(r"[^a-z0-9]+", "", album.casefold())
    return any(k in flat for k in ("rhombus", "hexa", "hepta", "octodeka", "novemdeka", "septedeka"))


def is_kanta(album):
    return "kantakainen" in album.casefold()


def accent_of_album(album):
    if is_cyrillic_album(album):
        return "ru"
    if is_esra_album(album):
        return "akk"
    if is_greek_album(album):
        return "grc"
    if is_kanta(album):
        return "fi"
    return "en"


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
    raise RuntimeError("no JSON object in " + str(path))


def parse_date(raw):
    """A usable AD date, or None. Empty, 0000, and year < 1970 are not dates."""
    s = (raw or "").strip()
    if not s or s in ("0000", "0"):
        return None
    y = m = d = None
    hit = re.fullmatch(r"(\d{4})-(\d{2})-(\d{2})", s)
    if hit:
        y, m, d = int(hit.group(1)), int(hit.group(2)), int(hit.group(3))
    else:
        hit = re.fullmatch(r"(\d{4})-(\d{2})", s)
        if hit:
            y, m = int(hit.group(1)), int(hit.group(2))
        else:
            hit = re.fullmatch(r"(\d{4})", s)
            if hit:
                y = int(hit.group(1))
            else:
                hit = re.fullmatch(r"([A-Za-z]+)\.?\s+(\d{1,2}),\s*(\d{4})", s)
                if hit:
                    m = MONTH_INDEX.get(hit.group(1).lower())
                    d = int(hit.group(2))
                    y = int(hit.group(3))
                    if not m:
                        return None
    if y is None or y < 1970:
        return None
    try:
        if d:
            date(y, m, d)
        elif m:
            date(y, m, 1)
    except ValueError:
        return None
    return (y, m, d)


def date_spec(d):
    return (d[2] is not None, d[1] is not None)


def norm_title(text):
    text = (text or "").casefold().replace("’", "'")
    text = re.sub(r"[^a-z0-9]+", " ", text)
    return " ".join(text.split())


def load_master():
    csv.field_size_limit(10_000_000)
    by = {}
    with MASTER.open(encoding="utf-8", newline="") as fh:
        for row in csv.DictReader(fh, delimiter="\t"):
            key = (row["catalogue"].strip(), row["suffix"].strip().upper())
            by.setdefault(key, []).append(row)
    return by


def master_date(rows, title):
    """('date', tuple) | ('block', None) for 0000 or year<1970 | ('lack', None)."""
    if not rows:
        return "lack", None
    usable = []
    blocked = False
    for row in rows:
        raw = (row.get("release_date") or "").strip()
        if not raw:
            continue
        if raw in ("0000", "0"):
            blocked = True
            continue
        parsed = parse_date(raw)
        if parsed:
            usable.append((parsed, row))
            continue
        year = re.match(r"(\d{4})", raw)
        if year and int(year.group(1)) < 1970:
            blocked = True
    if not usable:
        return ("block", None) if blocked else ("lack", None)
    want = norm_title(title)
    titled = [item for item in usable if norm_title(item[1].get("title")) == want]
    pool = titled or usable
    best = max(pool, key=lambda item: date_spec(item[0]))
    if best[0][2] is None:
        richer = [item for item in usable
                  if item[0][0] == best[0][0] and date_spec(item[0]) > date_spec(best[0])]
        if richer:
            best = max(richer, key=lambda item: date_spec(item[0]))
    return "date", best[0]


def load_id3():
    """Optional. A missing or half-written file is not a wait."""
    if not DATES_JSON.is_file():
        return {}
    try:
        data = json.loads(DATES_JSON.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        print("dates.json skipped:", exc)
        return {}
    found = {}

    def take(slot, value):
        if isinstance(value, dict):
            value = value.get("id3_date") or value.get("date")
        if slot and isinstance(value, str) and value.strip():
            found[str(slot)] = value.strip()

    if isinstance(data, dict):
        body = data.get("slots") if isinstance(data.get("slots"), dict) else data
        if isinstance(body, dict):
            for key, value in body.items():
                if key in ("slots", "note", "notes"):
                    continue
                take(key, value)
    elif isinstance(data, list):
        for item in data:
            if isinstance(item, dict):
                take(item.get("slot") or item.get("id") or item.get("catalogue"), item)
    return found


def explicit_year(made):
    """First explicit year in `made`. Bare 3-digit numbers are not years. Negative means BC."""
    if not made:
        return None
    pat = re.compile(
        r"\b(?:(\d{1,4})\s*(BCE|BC|CE|AD)|(BCE|BC|CE|AD)\s*(\d{1,4})|(\d{4}))\b",
        re.I,
    )
    hit = pat.search(made)
    if not hit:
        return None
    if hit.group(1):
        number, era = int(hit.group(1)), hit.group(2).upper()
    elif hit.group(4):
        number, era = int(hit.group(4)), hit.group(3).upper()
    else:
        number, era = int(hit.group(5)), "AD"
    if number == 0:
        return None
    return -number if era in ("BC", "BCE") else number


def catalogue_parts(catalogue):
    hit = re.fullmatch(r"(\d{4})([A-C])?", (catalogue or "").strip(), re.I)
    if not hit:
        return "", ""
    return hit.group(1), (hit.group(2) or "").upper()


class Speaker:
    def __init__(self):
        self.jobs = {}
        self._pho = {}
        self._line = VOICE_DIR / "_line.txt"

    def phonemes(self, text):
        text = tidy(fold_text(clean_base(text)).replace("&", " and ").replace("#", " number "))
        if text in self._pho:
            return self._pho[text]
        self._line.parent.mkdir(parents=True, exist_ok=True)
        self._line.write_text(text, encoding="utf-8")
        proc = subprocess.run(
            [str(ESPEAK), f"--path={ESPEAK_DIR}", "-v", "en-us", "-q", "-x", "-f", str(self._line)],
            check=True, capture_output=True,
        )
        raw = proc.stdout
        if raw.startswith(b"\xff\xfe") or raw.startswith(b"\xfe\xff"):
            got = raw.decode("utf-16")
        else:
            got = raw.decode("utf-8", "replace")
        lines = [ln.strip() for ln in got.splitlines() if ln.strip()]
        pho = " ".join(lines)
        pho = re.sub(r"\([a-z]{2,}\)", "", pho).strip()
        if not pho:
            raise RuntimeError("espeak -x returned nothing for: " + text)
        wrapped = pho if pho.startswith("[[") else "[[" + pho + "]]"
        if not wrapped.endswith("]]"):
            wrapped += "]]"
        self._pho[text] = wrapped
        return wrapped

    def say(self, accent, text):
        text = tidy(text) if accent != "akk" else text.strip()
        if not text:
            raise RuntimeError("empty " + accent + " line")
        if accent == "ru" and re.search(r"[A-Za-z]", text):
            raise RuntimeError("Latin left in Russian: " + text)
        if accent == "grc" and re.search(r"[A-Za-z0-9]", text):
            raise RuntimeError("Latin or a digit left in Greek: " + text)
        if accent == "akk" and not (text.startswith("[[") and text.endswith("]]")):
            raise RuntimeError("Akkadian line is not [[phonemes]]: " + text)
        digest = hashlib.sha1(text.encode("utf-8")).hexdigest()[:10]
        cid = accent + "_" + digest
        voice = VOICES[accent]
        prev = self.jobs.get(cid)
        if prev and prev[0] != text:
            raise RuntimeError("hash collision " + cid)
        self.jobs[cid] = (text, voice, accent)
        return {"f": "mt/" + cid}

    def digits(self, accent, number):
        steps = []
        for ch in str(number):
            if not ch.isdigit():
                continue
            n = int(ch)
            if accent in ("en", "grc", "akk") and (LIVE_LC / (accent + ".ogg")).is_file():
                steps.append({"b": "lc/%s/0_%s" % (accent, ch)})
            elif accent == "ru":
                steps.append(self.say("ru", RU_DIGITS[n]))
            elif accent == "fi":
                steps.append(self.say("fi", FI_DIGITS[n]))
            elif accent == "grc":
                steps.append(self.say("grc", GR_ONES[n]))
            elif accent == "akk":
                steps.append(self.say("akk", self.phonemes(EN_DIGITS[n])))
            else:
                steps.append(self.say(accent, EN_DIGITS[n]))
        return steps

    def words(self, accent, text):
        if accent == "ru":
            return self.say("ru", to_russian(text))
        if accent == "grc":
            return self.say("grc", to_greek(text))
        if accent == "akk":
            return self.say("akk", self.phonemes(text))
        if accent == "fi":
            return self.say("fi", tidy(clean_base(text).replace("&", " ja ").replace("#", " numero ")))
        if accent == "got":
            return self.say("got", tidy(clean_base(text).replace("&", " und ").replace("#", " Nummer ")))
        return self.say("en", tidy(clean_base(text).replace("&", " and ").replace("#", " number ")))


def en_date(ymd):
    y, m, d = ymd
    if d and m:
        return "%s %s, %s" % (EN_MONTHS[m], d, y)
    if m:
        return "%s %s" % (EN_MONTHS[m], y)
    return str(y)


def ru_date(ymd):
    y, m, d = ymd
    am = am_year(y, m)
    if d and m:
        _jy, jm, jd = to_julian(y, m, d)
        return "%s %s, от сотворения мира %s" % (jd, RU_GEN[jm], am)
    if m:
        return "%s, от сотворения мира %s" % (RU_NOM[m], am)
    return "от сотворения мира %s" % am


def fi_date(ymd):
    y, m, d = ymd
    if d and m:
        return "seitsemäs aika, %s. %s %s" % (d, FI_PART[m], y)
    if m:
        return "seitsemäs aika, %s %s" % (FI_NOM[m], y)
    return "seitsemäs aika %s" % y


def got_date(ymd):
    y, m, _d = ymd
    if y < 1:
        return ""
    return "im Jahre %s nach Erschaffung der Welt" % am_year(y, m)


def date_steps(sp, accent, ymd):
    if accent == "en":
        return [sp.words("en", en_date(ymd))]
    if accent == "ru":
        return [sp.say("ru", ru_date(ymd))]
    if accent == "fi":
        return [sp.say("fi", fi_date(ymd))]
    if accent == "got":
        phrase = got_date(ymd)
        return [sp.say("got", phrase)] if phrase else []
    if accent == "grc":
        oly, yin = olympiad_parts(ymd[0])
        steps = [sp.say("grc", "Ὀλυμπιάς")]
        steps += sp.digits("grc", oly)
        steps.append(sp.say("grc", "ἔτος"))
        steps += sp.digits("grc", yin)
        return steps
    if accent == "akk":
        # Digit beads of the Seleucid year. The era-word is skipped on purpose.
        if ymd[0] < 1:
            return []
        return sp.digits("akk", seleucid(ymd[0], ymd[1]))
    return []


def ancient_accent(slot):
    if slot == "anc_gutthiuda":
        return "got"
    if slot == "anc_nikkal":
        return "akk"
    return "grc"


def album_line(accent, album):
    if accent == "ru":
        return ru_album(album)
    if accent == "grc":
        return gr_album(album)
    if accent == "akk":
        key = akk_album_key(album)
        if key not in AKK_ALBUMS:
            raise RuntimeError("no Akkadian IPA for album " + album)
        return AKK_ALBUMS[key]
    if accent == "fi":
        return tidy(clean_base(album))
    return tidy(clean_base(album))


def build_catalogue(sp, slot, row, ymd):
    accent = accent_of_album(row.get("album") or "")
    steps = [sp.words(accent, row.get("title") or slot)]
    album = (row.get("album") or "").strip()
    if album:
        if accent == "akk":
            steps.append(sp.say("akk", album_line(accent, album)))
        elif accent == "ru":
            steps.append(sp.say("ru", album_line(accent, album)))
        elif accent == "grc":
            steps.append(sp.say("grc", album_line(accent, album)))
        else:
            steps.append(sp.words(accent, album_line(accent, album)))
    digits, suffix = catalogue_parts(row.get("catalogue") or "")
    if digits:
        steps += sp.digits(accent, digits)
    if suffix in REMASTER:
        if accent == "akk":
            steps.append(sp.say("akk", sp.phonemes(REMASTER[suffix]["en"])))
        else:
            steps.append(sp.say(accent, REMASTER[suffix][accent]))
    release = (row.get("release") or "").strip()
    if re.fullmatch(r"\d+", release) and int(release) != 0:
        steps += sp.digits(accent, release)
    if ymd:
        steps += date_steps(sp, accent, ymd)
    if accent == "akk":
        steps.append(sp.say("akk", sp.phonemes(ARTIST["en"])))
    else:
        steps.append(sp.say(accent, ARTIST[accent]))
    return accent, steps


def build_ancient(sp, slot, row):
    accent = ancient_accent(slot)
    steps = [sp.words(accent, row.get("title") or slot)]
    maker = (row.get("maker") or "").strip()
    if maker:
        steps.append(sp.words(accent, maker))
    year = explicit_year(row.get("made") or "")
    if year:
        # Ancient dates have a year and no month. Seleucid therefore uses the monthless rule.
        ymd = (year, None, None) if year > 0 else (year, None, None)
        if accent == "grc" or year > 0:
            steps += date_steps(sp, accent, ymd)
    return accent, steps


def slot_date(slot, row, master, id3):
    digits, suffix = catalogue_parts(row.get("catalogue") or "")
    rows = master.get((digits, suffix), []) if digits else []
    status, ymd = master_date(rows, row.get("title") or "")
    if status == "date":
        return ymd
    if status == "block":
        return None
    raw = id3.get(slot) or (id3.get(digits) if digits else None) or id3.get(row.get("catalogue") or "")
    return parse_date(raw) if raw else None


def render_step(step, jobs):
    if "b" in step:
        return "b:" + step["b"]
    cid = step["f"].split("/", 1)[1]
    text = jobs[cid][0]
    if len(text) > 80:
        text = text[:77] + "..."
    return "f:" + text


def synth_one(cid, text, voice):
    wav = MT_DIR / (cid + ".wav")
    ogg = MT_DIR / (cid + ".ogg")
    opus = MT_DIR / (cid + ".opus")
    said = MT_DIR / (cid + ".said")
    fresh = not (wav.is_file() and wav.stat().st_size > 400 and said.is_file()
                 and said.read_text(encoding="utf-8") == text)
    if fresh:
        line = VOICE_DIR / "_line.txt"
        line.write_text(text, encoding="utf-8")
        subprocess.run(
            [str(ESPEAK), f"--path={ESPEAK_DIR}", "-v", voice, "-b", "1", "-s", "132", "-p", "46",
             "-w", str(wav), "-f", str(line)],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        said.write_text(text, encoding="utf-8")
        if not wav.is_file() or wav.stat().st_size <= 400:
            raise RuntimeError("espeak wav too small for " + cid + ": " + text[:120])
    if not ogg.is_file() or ogg.stat().st_size <= 400:
        subprocess.run(
            [str(FFMPEG), "-y", "-hide_banner", "-loglevel", "error", "-i", str(wav),
             "-c:a", "libvorbis", "-q:a", "4", str(ogg)],
            check=True,
        )
    if not opus.is_file() or opus.stat().st_size <= 400:
        subprocess.run(
            [str(FFMPEG), "-y", "-hide_banner", "-loglevel", "error", "-i", str(wav),
             "-c:a", "libopus", "-b:a", "96k", str(opus)],
            check=True,
        )


def self_check(slots, jobs):
    empty = []
    missing = []
    clip_ids = set()
    for slot, steps in slots.items():
        if not steps:
            empty.append(slot)
        for step in steps:
            if "b" in step:
                lang = step["b"].split("/")[1]
                ogg = LIVE_LC / (lang + ".ogg")
                if not ogg.is_file():
                    missing.append(slot + " bead " + step["b"])
                continue
            cid = step["f"].split("/", 1)[1]
            clip_ids.add(cid)
            for ext in (".wav", ".ogg", ".opus"):
                path = MT_DIR / (cid + ext)
                if not path.is_file() or path.stat().st_size <= 400:
                    missing.append(str(path))
    print("SLOTS %d" % len(slots))
    print("NONEMPTY %d" % (len(slots) - len(empty)))
    print("CLIPS %d" % len(clip_ids))
    print("EMPTY %s" % (", ".join(empty) if empty else "none"))
    print("MISSING %d" % len(missing))
    for item in missing[:30]:
        print(" MISSING " + item)
    if empty or missing or len(clip_ids) != len(jobs):
        print("SELF-CHECK FAIL")
        return False
    print("SELF-CHECK OK")
    return True


def write_readme(slots, jobs):
    from collections import Counter
    slot_n = Counter()
    for slot, steps in slots.items():
        accent = "none"
        for step in steps:
            if "f" in step:
                accent = step["f"].split("/", 1)[1].split("_", 1)[0]
                break
            if "b" in step:
                accent = step["b"].split("/")[1]
                break
        slot_n[accent] += 1
    clip_n = Counter(accent for _text, _voice, accent in jobs.values())
    empty = [slot for slot, steps in slots.items() if not steps]
    lines = [
        "ALTARCATION v1.69 music recital",
        "slots %d" % len(slots),
        "clips %d" % len(jobs),
        "accent slots: " + ", ".join("%s %d" % (k, slot_n[k]) for k in sorted(slot_n)),
        "accent clips: " + ", ".join("%s %d" % (k, clip_n[k]) for k in sorted(clip_n)),
        "slots with no steps: " + (", ".join(empty) if empty else "none"),
    ]
    (STAGE / "README.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
    return lines


def main():
    _check_calendars()
    if not ESPEAK.is_file() or not FFMPEG.is_file():
        print("STOP espeak or ffmpeg is missing")
        print("espeak", ESPEAK, ESPEAK.is_file())
        print("ffmpeg", FFMPEG, FFMPEG.is_file())
        return 2
    parser = argparse.ArgumentParser(description="Speak ALTARCATION v1.69 music recitals into the stage.")
    parser.add_argument("--dry", action="store_true", help="Print the recital plan and write no audio.")
    args = parser.parse_args()

    music = load_js_object(MUSIC_DB)
    ancient = load_js_object(ANCIENT_DB)
    master = load_master()
    id3 = load_id3()
    if not args.dry:
        MT_DIR.mkdir(parents=True, exist_ok=True)
    sp = Speaker()
    slots = {}
    accents = {}
    dated = 0
    for slot, row in music.items():
        ymd = slot_date(slot, row, master, id3)
        if ymd:
            dated += 1
        accent, steps = build_catalogue(sp, slot, row, ymd)
        slots[slot] = steps
        accents[slot] = accent
    for slot, row in ancient.items():
        accent, steps = build_ancient(sp, slot, row)
        slots[slot] = steps
        accents[slot] = accent
        if explicit_year(row.get("made") or ""):
            dated += 1

    if args.dry:
        for slot, steps in slots.items():
            shown = " | ".join(render_step(step, sp.jobs) for step in steps)
            print("%s [%s] %s" % (slot, accents[slot], shown))
        print("PLAN slots %d clips %d dated %d" % (len(slots), len(sp.jobs), dated))
        return 0

    total = len(sp.jobs)
    for n, cid in enumerate(sorted(sp.jobs), 1):
        text, voice, _accent = sp.jobs[cid]
        synth_one(cid, text, voice)
        (STAGE / "HEARTBEAT.txt").write_text("synth %d/%d %s\n" % (n, total, cid), encoding="utf-8")
        if n == 1 or n % 20 == 0 or n == total:
            print("synth %d/%d" % (n, total))
    line = VOICE_DIR / "_line.txt"
    if line.exists():
        line.unlink()
    for probe in (STAGE / "_probe.txt", STAGE / "_probe.wav"):
        if probe.exists():
            probe.unlink()
    index = {"slots": slots}
    (VOICE_DIR / "index.json").write_text(
        json.dumps(index, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    for line_out in write_readme(slots, sp.jobs):
        print(line_out)
    print("dated %d" % dated)
    return 0 if self_check(slots, sp.jobs) else 1


if __name__ == "__main__":
    sys.exit(main())
