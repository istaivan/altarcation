#!/usr/bin/env python3
"""Spoken atoms for the line-count page.

One clip per digit (0-9), place (0 ones ... 6 millions) and tongue.
The splash reads the roadmap table and plays these clips in order, so a
recount speaks the new digits without a new sentence.

The atoms stay in tools/_stage/lc. What ships is one strip per tongue
(live/assets/audio/voice/lc/<tongue>.wav and its ogg and opus) plus
cues.json. itch holds about a thousand files, and 1260 separate clips
do not fit.

Standing rule (Douglas, 2026-11-05): whenever tools/linecount.py rewrites
the roadmap line-count block, this file is run. A clip that is already on
disk is left alone. python tools/gen_linecount_voice.py
"""
import json
import os
import re
import shutil
import subprocess
import sys
import wave
from concurrent.futures import ThreadPoolExecutor, as_completed

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "live", "assets", "audio", "voice", "lc")
STAGE = os.path.join(ROOT, "tools", "_stage", "lc")
GAP = 0.08
ESPEAK_DIR = r"D:\toolchains\espeak-ng\eSpeak NG"
ESPEAK = os.path.join(ESPEAK_DIR, "espeak-ng.exe")
FFMPEG = r"D:\toolchains\ffmpeg\bin\ffmpeg.exe"

# id, espeak voice, note, digits[10] from 0, places[7] from ones through millions.
# The note is for the ledger of this folder. It is never drawn.
TONGUES = [
    ("en", "en-us",
     "English, the narrator's voice. The page used to speak only how many lines are in the voice ledger.",
     ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"],
     ["ones", "tens", "hundreds", "thousands", "ten thousands", "hundred thousands", "millions"]),
    ("grc", "grc",
     "One Ancient Greek voice. Attic, Elean and Koine share it, because that is the Greek voice we can muster. Places run by myriads: ten-thousands, ten myriads, a hundred myriads.",
     ["οὐδέν", "εἷς", "δύο", "τρεῖς", "τέσσαρες", "πέντε", "ἕξ", "ἑπτά", "ὀκτώ", "ἐννέα"],
     ["μονάδες", "δεκάδες", "ἑκατοντάδες", "χιλιάδες", "μυριάδες", "δεκάδες μυριάδων", "ἑκατοντάδες μυριάδων"]),
    ("lat", "la",
     "Latin, the legionary's voice. A million is decies centena milia.",
     ["nihil", "unus", "duo", "tres", "quattuor", "quinque", "sex", "septem", "octo", "novem"],
     ["unitates", "decades", "centeni", "milia", "decem milia", "centum milia", "decies centena milia"]),
    ("got", "de+m3",
     "Gothic, Wulfila's number-words, the one Goth voice (de+m3 until Wyrmsun). A million is a thousand of thousands.",
     ["ni waiht", "ains", "twai", "threis", "fidwor", "fimf", "saihs", "sibun", "ahtau", "niun"],
     ["ainata", "taihunda", "hunda", "thusundja", "taihun thusundjos", "hunda thusundjo", "thusundi thusundjo"]),
    ("akk", "de",
     "Akkadian, best-guess pronunciation on the voice the ledger already uses. Neo-Babylonian shares these words.",
     ["ula", "ishten", "shina", "shalash", "erba", "khamish", "sheshshet", "sebe", "samane", "tishe"],
     ["ishten", "eshret", "meat", "lim", "esher lim", "meat lim", "lim lim"]),
    ("arc", "de",
     "Imperial Aramaic, best-guess pronunciation on the scribe's voice.",
     ["la", "khad", "tren", "telata", "arba", "khamsha", "shitta", "shaba", "temanya", "tisha"],
     ["khadin", "asarta", "meah", "alafin", "asrah alafin", "meah alafin", "alef alafin"]),
    ("peo", "de",
     "Old Persian where the numerals are known (aiva, duva); the rest is the closest Avestan, on the same voice as the Old Persian lines.",
     ["naechish", "aiva", "duva", "thri", "chathwar", "pancha", "khshvash", "hapta", "ashta", "nava"],
     ["aiva", "dasa", "sata", "hazahra", "dasa hazahra", "sata hazahra", "hazahra hazahra"]),
    ("elx", "de",
     "Achaemenid Elamite wrote numbers as signs. These are the Akkadian words his tablets also use, in the Elamite scribe's voice.",
     ["ula", "ishten", "shina", "shalash", "erba", "khamish", "sheshshet", "sebe", "samane", "tishe"],
     ["ishten", "eshret", "meat", "lim", "esher lim", "meat lim", "lim lim"]),
    ("ett", "de",
     "Etruscan dice-words for one through six; seven through nine are the later set and are debated. Place-names are not recorded, so the Latin places are said in his voice. No native zero: nihil.",
     ["nihil", "thu", "zal", "ci", "sa", "mach", "huth", "semph", "cezp", "nurph"],
     ["unitates", "decades", "centeni", "milia", "decem milia", "centum milia", "decies centena milia"]),
    ("xce", "de",
     "Celtiberian numerals are barely attested. These are Old Irish, the closest Q-Celtic, in the voice the ledger already uses.",
     ["ni", "oen", "da", "tri", "cethair", "coic", "se", "secht", "ocht", "noi"],
     ["oen", "deich", "cet", "mile", "deich mile", "cet mile", "mile mile"]),
    ("xib", "eu",
     "Iberian number-words are unrecorded. Basque is the voice the ledger already gives this merchant, and these are Basque numbers.",
     ["hutsa", "bat", "bi", "hiru", "lau", "bost", "sei", "zazpi", "zortzi", "bederatzi"],
     ["banaka", "hamarreko", "ehuneko", "milako", "hamar milako", "ehun milako", "mila milako"]),
    ("xaq", "eu",
     "Aquitanian number-words are unrecorded. These are Basque, the living descendant, on the Vascon's voice.",
     ["hutsa", "bat", "bi", "hiru", "lau", "bost", "sei", "zazpi", "zortzi", "bederatzi"],
     ["banaka", "hamarreko", "ehuneko", "milako", "hamar milako", "ehun milako", "mila milako"]),
    ("kw", "de",
     "Cornish numerals, the farmer's voice. The village speech of the work is unrecorded; this is the later Cornish we can say.",
     ["nyns", "onan", "dew", "try", "peswar", "pymp", "whegh", "seyth", "eth", "naw"],
     ["onan", "deg", "cans", "mil", "deg mil", "cans mil", "mil mil"]),
    ("gv", "de",
     "Manx numerals, the islander's voice. The cairn-builders' tongue is lost; this is the later Manx we can say.",
     ["veg", "nane", "jees", "tree", "kiare", "queig", "shey", "shiaght", "hoght", "nuy"],
     ["nane", "jeih", "keead", "milley", "jeih milley", "keead milley", "milley milley"]),
    ("txb", "de",
     "Tocharian B numerals, attested, on the knight's voice.",
     ["ma", "she", "wi", "trai", "shtwer", "pish", "shkas", "shukt", "okt", "nu"],
     ["she", "shak", "kante", "yaltse", "shak yaltse", "kante yaltse", "yaltse yaltse"]),
    ("xto", "de",
     "Tocharian A numerals, attested, on the same voice as the knight. Six is sak and ten is shak, so they stay apart.",
     ["ma", "sas", "wu", "tre", "shtwar", "pan", "sak", "shpat", "okat", "nu"],
     ["sas", "shak", "kant", "walts", "shak walts", "kant walts", "walts walts"]),
    ("sux", "de",
     "Sumerian counts by sixties. The digits are Sumerian. Hundred and thousand are the later words a scribe would have heard from Akkadian, so the seven decimal rods can be named.",
     ["nu", "dish", "min", "esh", "limmu", "ya", "ash", "imin", "ussu", "ilimmu"],
     ["dish", "u", "me", "lim", "u lim", "me lim", "lim lim"]),
    ("omn", "de",
     "Minoan number-words are unread. These are the later Greek of Crete, in the priestess's voice, not the Ancient Greek synthesizer.",
     ["ouden", "heis", "duo", "treis", "tessares", "pente", "hex", "hepta", "okto", "ennea"],
     ["monades", "dekades", "hekatontades", "khiliades", "myriades", "dekades myriadon", "hekatontades myriadon"]),
]


# THE ROW NAMES (Douglas, 2026-11-06): before a row's digits, its programming language is NAMED, in the
# same tongue as the count or in English (the switch on the page). Where the name means something it is
# translated; where it means nothing it is said the way that tongue would say the letters. Every entry is a
# best guess on a placeholder voice, and the notes say which are jokes a classicist would catch. Nothing
# here is drawn. Columns: en, grc, lat, got, akk (Elamite borrows it), arc, peo, ett, xce (Old Irish),
# eu (Iberian and Aquitanian borrow it, as their digits do), kw, gv, tch (both Tocharians), sux, omn.
# The key is the row label folded as live/src/linecount_say.js rowKey folds it.
NAME_COLS = ["en", "grc", "lat", "got", "akk", "arc", "peo", "ett", "xce", "eu", "kw", "gv", "tch", "sux", "omn"]
NAME_OF = {"elx": "akk", "xib": "eu", "xaq": "eu", "txb": "tch", "xto": "tch"}
NAMES = {
    # Java is Ptolemy's Iabadiou, "barley island" (Geography 7.2.29; Sanskrit yava-dvipa): so, barley-writing.
    "javascript": ["JavaScript", "Ἰαβαδίου γραφή", "scriptura Iabadii", "gamelins barizeina", "shitir sheim", "ktav saarin",
                   "yava dipi", "zich iabadi", "scribend eorna", "garagar idazkia", "skrif heydh", "screeuyn oarn",
                   "yava pustak", "dub she", "Iavadiu grafi"],
    # Latin C is the Greek gamma, carried through Etruria. Sumerian KA is a mouth.
    "c": ["C", "γάμμα", "ce", "kusma", "ka", "kaf", "ka", "ke", "ce", "ze", "ke", "ke", "ka", "ka", "gamma"],
    # The skolion, the drinking song that went round the table zigzag. Sumerian zig: to rise. Basque sigi-saga.
    "zig": ["Zig", "σκόλιον", "flexuosum", "wräkws", "egru", "akkim", "zig", "zich", "cam", "sigi-saga", "kamm", "cam",
            "zig", "zig", "skolion"],
    # WAT, said as it reads: what?
    "wat": ["WAT, the WebAssembly text", "τί ἐστι;", "quid est?", "hwa ist?", "minum?", "mah?", "kat?", "ipa?", "cid?",
            "zer?", "pyth?", "cre?", "kuse?", "ana?", "ti?"],
    # Robigo, kept off the wheat by the Robigalia. Gothic nidwa, the rust of Matthew 6:19. Akkadian shuhtu,
    # verdigris on copper (ask Ea-nasir).
    "rust": ["Rust", "ἰός", "robigo", "nidwa", "shukhtu", "khelda", "zang", "robigo", "meirg", "herdoila", "gossen", "meirg",
             "rust", "rust", "ios"],
    # The script of the ekklesia, the assembly that voted.
    "assemblyscript": ["AssemblyScript", "ἐκκλησίας γραφή", "scriptura contionis", "gamelins gakumthais", "shitir pukhrim",
                       "ktav knishta", "hanjamana dipi", "zich spural", "scribend oenaig", "batzar idazkia",
                       "skrif cuntelles", "screeuyn chaglym", "asembli skript", "dub unken", "ekklisias grafi"],
    # Go, little go. Old Persian paraidiy is Darius' own "go forth" (Behistun). Old Irish eirg.
    "gotinygo": ["Go, TinyGo", "ἴθι· μικρὸν ἴθι", "vade, vade parve", "gang, leitil gang", "alik, alik tsekhru",
                 "ezel, ezel zeira", "paraidiy, kamna paraidiy", "go, tini go", "eirg, eirg becc", "zoaz, zoaz txiki",
                 "ke, ke byghan", "immee, immee beg", "go, tini go", "gin-na, gin-na tur", "ithi, mikron ithi"],
    # Dalet is a door. The Gothic letter is dags, a day. Etruscan wrote no D at all.
    "dbettercctfe": ["D", "δέλτα", "de", "dags", "daltum", "dalath", "da", "te", "de", "de", "de", "de", "da", "da", "delta"],
    "grain": ["Grain", "σῖτος", "granum", "korn", "sheum", "ibura", "yava", "granum", "gran", "alea", "ys", "arroo", "yava",
              "she", "sitos"],
    # Tacitus: the Germans worship Mercury most (Germania 9), which is Wodan. So: Hermes, Mercurius, Nabu's
    # star, Tir, Turms, and Caesar's Gaulish Mercury, Lug.
    "odinsharpsoa": ["Odin", "Ἑρμῆς", "Mercurius", "Wodans", "Nabu", "Nebo", "Tiri", "Turms", "Lug", "Odin", "Lugh", "Lugh",
                     "Odin", "Nisaba", "Ermis"],
    # C, more, more, of the loom: the web. Basque sarea is a net and the internet. Sumerian sa, a net.
    "cppemcc": ["C plus plus, for the web", "γάμμα, πλέον, πλέον, τοῦ ἱστοῦ", "ce plus plus, telae",
                "kusma, maiza, maiza, in natja", "ka, atar, atar, sha shetim", "kaf, yatir, yatir, d'reshta",
                "ka, vasiy, vasiy, dama", "ke, plus, plus, telae", "ce, tuilled, tuilled, lin",
                "ze, gehiago, gehiago, sarekoa", "ke, moy, moy, roos", "ke, smoo, smoo, lieen", "ka, plus plus, web",
                "ka, dirig, dirig, sa", "gamma, pleon, pleon, tu istu"],
    # Dante's Malebolge, the evil ditches. A bolgia is a Latin bulga, a Gaulish bag; Gothic balgs, a wineskin.
    "malbolge": ["Malbolge", "κακαὶ τάφροι", "malae bulgae", "ubilai balgeis", "khirati lemnetu", "khafirey bishey",
                 "duzh kanta", "malbulga", "droch-bolg", "zulo gaiztoak", "sagh drog", "builg olk", "malbolge", "e hul",
                 "kakes tafri"],
    # The Unreal module: C, more, more, of what is not (Parmenides would object).
    "cpp": ["C plus plus, for Unreal", "γάμμα, πλέον, πλέον, τοῦ μὴ ὄντος", "ce plus plus, non entis",
            "kusma, maiza, maiza, ni wisands", "ka, atar, atar, sha la ibashshu", "kaf, yatir, yatir, d'layt",
            "ka, vasiy, vasiy, naiy astiy", "ke, plus, plus, non verum", "ce, tuilled, tuilled, ni fir",
            "ze, gehiago, gehiago, ez-egiazkoa", "ke, moy, moy, anwir", "ke, smoo, smoo, neu-firrinagh",
            "ka, plus plus, unreal", "ka, dirig, dirig, nu-gal", "gamma, pleon, pleon, tu mi ontos"],
    # Oxys is sharp and, in music, high. Old Persian tigra, pointed (the Tigris; the pointed-hat Scythians).
    "csharp": ["C sharp", "γάμμα ὀξύ", "ce acutum", "kusma hwass", "ka, shelu", "kaf, khariph", "ka, tigra", "ke acutum",
               "ce, ger", "ze, zorrotza", "ke, lymm", "ke, geyre", "ka, sharp", "ka, kud", "gamma oksi"],
    # Python was Delphi's own serpent before it was anything else. Azhi Dahaka; Akkadian bashmu; Sumerian mush.
    "python": ["Python", "Πύθων", "Python", "waurms", "bashmu", "khiwya", "azhi", "Puthun", "nathir", "sugea", "nader",
               "ard-nieu", "Python", "mush", "Pithon"],
    # The shell of power: the kochlos, also the conch the Tritons blow.
    "powershell": ["PowerShell", "κράτους κόχλος", "concha potestatis", "skalja mahtais", "ayartu emuki", "kelipat khaila",
                   "tauman", "concha potestatis", "blaesc cumachta", "botere maskorra", "krogen nerth", "sliggan niart",
                   "pauer shel", "pauer shel", "kratus kochlos"],
    # Hypertext, a text that lies above. Latin textus was woven before it was read. Old Persian upariy, above.
    "html": ["HTML", "ὑπερκείμενον", "textus", "gamelins ufaro", "shitru eliu", "ktav ila", "upariy dipi", "ha te em el",
             "scribend uasal", "hipertestua", "skrif a-ugh", "screeuyn erskyn", "ha te em el", "sar an-ta", "iperkimenon"],
    # Cascading styles: a style was a stilus before it was a look. So, falling styluses.
    "css": ["CSS", "καταρράκτου γραφίδες", "stili cadentes", "tse es es", "tse es es", "tse es es", "tse es es",
            "stili cadentes", "tse es es", "ur-jauzi estiloak", "tse es es", "tse es es", "tse es es", "tse es es",
            "katarraktu grafides"],
    # Electron is the Greek word for amber. The Aestii called it glesum (Tacitus, Germania 45). Persian kahruba,
    # the straw-robber.
    "electroncjs": ["Electron", "ἤλεκτρον", "electrum", "glesum", "elmeshu", "elektron", "kahruba", "electre", "electron",
                    "anbarra", "ambr", "ambyr", "elektron", "elmesh", "ilektron"],
    # Manu scripta: the manuscript. Gothic handuwaurhts, made by hand (Mark 14:58). Sumerian shu, hand; sar, write.
    "handwrittencode": ["hand-written code, all of it", "χειρόγραφα πάντα", "manu scripta omnia", "handuwaurht all",
                        "sha katim kalama", "ktav yad kulla", "dasta haruva", "manu scripta", "lamscribend uile",
                        "eskuz idatzia, dena", "dorn-skrif oll", "laue-screeut ooilley", "shar po", "shu sar",
                        "chirografa panta"],
    # Basanos, the touchstone that tries gold. The baru, the diviner who inspected. Gothic kustus, the proof.
    "testharness": ["the test harness", "βάσανοι", "probationes", "kustus", "barutum", "nisyona", "azmaya", "probationes",
                    "promad", "probak", "prov", "prowal", "test", "igi bar", "vasani"],
    # Hypomnemata, the notes. Commentarii, as Caesar's. Dipi is what Darius called his own inscriptions.
    "documentation": ["the documentation", "ὑπομνήματα", "commentarii", "bokos", "tuppatu", "siphraya", "dipi", "zichu",
                      "lebair", "liburuak", "lyvrow", "lioaryn", "pustak", "dub dub", "ipomnimata"],
    # Summa summarum is Plautus. Napharu is the word under every Babylonian account; shu-nigin, the Sumerian total line.
    "grandtotal": ["the grand total", "τὸ σύμπαν", "summa summarum", "allata", "napkharu", "kolla", "haruva", "summa", "uile",
                   "guztira", "oll warbarth", "ooilley cooidjagh", "po", "shu-nigin", "to simpan"],
}


def row_key(label):
    s = label.lower().replace("+", "p").replace("#", "sharp")
    return "".join(c for c in s if c.isascii() and c.isalnum())


def table_rows():
    """The rows the page will speak, read from live/linecount.js the way the page reads them."""
    src = open(os.path.join(ROOT, "live", "linecount.js"), encoding="utf-8").read()
    body = json.loads(src[src.index("=") + 1:src.rindex(";")].strip())
    rows = []
    for line in body.split("\n"):
        m = re.match(r"^\| (.+?) \| \**(\d+)\** \|", line)
        if not m:
            continue
        name = m.group(1).replace("*", "").strip()
        if not name or name == "Language" or name.startswith("-"):
            continue
        rows.append((row_key(name), name))
    return rows


def name_text(tid, key, label):
    col = NAME_OF.get(tid, tid)
    entry = NAMES.get(key)
    if entry and col in NAME_COLS:
        return entry[NAME_COLS.index(col)]
    return label   # best guess: the English label in this tongue's mouth


def fresh(path, master):
    return os.path.isfile(path) and os.path.getsize(path) > 400 and os.path.getmtime(path) >= os.path.getmtime(master) - 1


def atom_wav(tongue, place, digit):
    return os.path.join(STAGE, tongue, f"{place}_{digit}.wav")


def name_wav(tongue, key):
    return os.path.join(STAGE, tongue, f"n_{key}.wav")


def say(voice, text, wav, speed="168"):
    txt = wav + ".txt"
    with open(txt, "w", encoding="utf-8") as f:
        f.write(text)
    subprocess.run(
        [ESPEAK, f"--path={ESPEAK_DIR}", "-v", voice, "-b", "1", "-s", speed, "-p", "46", "-w", wav, "-f", txt],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    os.remove(txt)


def one(job):
    tongue, voice, place, digit, text = job
    os.makedirs(os.path.join(STAGE, tongue), exist_ok=True)
    if place == "n":
        # a row name: said again whenever its words change (the .said file holds what the clip says)
        wav = name_wav(tongue, digit)
        said = wav + ".said"
        if os.path.isfile(wav) and os.path.getsize(wav) > 400 and os.path.isfile(said)                 and open(said, encoding="utf-8").read() == text:
            return False
        say(voice, text, wav, "150")
        with open(said, "w", encoding="utf-8") as f:
            f.write(text)
        return True
    wav = atom_wav(tongue, place, digit)
    legacy = os.path.join(OUT, tongue, f"{place}_{digit}.wav")
    if not (os.path.isfile(wav) and os.path.getsize(wav) > 400) and os.path.isfile(legacy) and os.path.getsize(legacy) > 400:
        shutil.copyfile(legacy, wav)
    if os.path.isfile(wav) and os.path.getsize(wav) > 400:
        return False
    say(voice, text, wav)
    return True


def pack(rows):
    cues, names = {}, {}
    for tid, *_rest in TONGUES:
        paths = [atom_wav(tid, p, d) for p in range(7) for d in range(10)]
        if not all(os.path.isfile(p) and os.path.getsize(p) > 400 for p in paths):
            sys.exit(f"{tid} strip is missing an atom")
        with wave.open(paths[0]) as w0:
            rate, sw, ch = w0.getframerate(), w0.getsampwidth(), w0.getnchannels()
            params = w0.getparams()
        gap_n = int(rate * GAP)
        gap = b"\x00" * (gap_n * sw * ch)
        frames, table, at = [], [], 0
        for p in range(7):
            row = []
            for d in range(10):
                with wave.open(atom_wav(tid, p, d)) as w:
                    if (w.getframerate(), w.getsampwidth(), w.getnchannels()) != (rate, sw, ch):
                        sys.exit(f"{tid} atom {p}_{d} does not match the first clip")
                    n = w.getnframes()
                    frames.append(w.readframes(n))
                row.append({"o": round(at / rate, 4), "d": round(n / rate, 4)})
                at += n
                if not (p == 6 and d == 9):
                    frames.append(gap)
                    at += gap_n
            table.append(row)
        cues[tid] = table
        # the row names ride at the end of the same strip (no new file on itch)
        names[tid] = {}
        for key, _label in rows:
            nw = name_wav(tid, key)
            with wave.open(nw) as w:
                if (w.getframerate(), w.getsampwidth(), w.getnchannels()) != (rate, sw, ch):
                    sys.exit(f"{tid} name {key} does not match the first clip")
                n = w.getnframes()
                frames.append(gap); at += gap_n
                frames.append(w.readframes(n))
            names[tid][key] = {"o": round(at / rate, 4), "d": round(n / rate, 4)}
            at += n
        out_wav = os.path.join(OUT, tid + ".wav")
        with wave.open(out_wav, "w") as w:
            w.setparams(params)
            w.writeframes(b"".join(frames))
        for ext, args in ((".ogg", ["-c:a", "libvorbis", "-q:a", "4"]), (".opus", ["-c:a", "libopus", "-b:a", "96k"])):
            dest = os.path.join(OUT, tid + ext)
            if not fresh(dest, out_wav):
                subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", out_wav, *args, dest], check=True)
        folder = os.path.join(OUT, tid)
        if os.path.isdir(folder):
            shutil.rmtree(folder)
        print(f"linecount strip {tid} {at / rate:.1f}s", flush=True)
    with open(os.path.join(OUT, "cues.json"), "w", encoding="utf-8") as f:
        json.dump({"gap": GAP, "tongues": cues, "names": names}, f, ensure_ascii=False)
    print(f"linecount strips: {len(cues)} tongues, {len(rows)} row names each")


def main():
    if not os.path.isfile(ESPEAK) or not os.path.isfile(FFMPEG):
        sys.exit("espeak-ng or ffmpeg is not at the D: toolchain path")
    jobs = []
    notes = []
    for tid, voice, note, digits, places in TONGUES:
        if len(digits) != 10 or len(places) != 7:
            sys.exit(f"{tid} needs 10 digits and 7 places")
        notes.append({"id": tid, "voice": voice, "note": note})
        for place, place_word in enumerate(places):
            for digit, digit_word in enumerate(digits):
                jobs.append((tid, voice, place, digit, f"{digit_word}, {place_word}"))
    rows = table_rows()
    for key, entry in NAMES.items():
        if len(entry) != len(NAME_COLS):
            sys.exit(f"name {key} needs {len(NAME_COLS)} columns, has {len(entry)}")
    unnamed = [label for key, label in rows if key not in NAMES]
    if unnamed:
        print("WARNING: no names yet for " + ", ".join(unnamed) + ": each tongue says the English label (add them to NAMES)")
    said = {}
    for tid, voice, *_ in TONGUES:
        said[tid] = {}
        for key, label in rows:
            text = name_text(tid, key, label)
            said[tid][key] = text
            jobs.append((tid, voice, "n", key, text))
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, "note.json"), "w", encoding="utf-8") as f:
        json.dump({"places": ["ones", "tens", "hundreds", "thousands", "ten-thousands", "hundred-thousands", "millions"],
                   "tongues": notes, "names": said}, f, ensure_ascii=False, indent=1)
    made = 0
    done = 0
    errors = []
    with ThreadPoolExecutor(max_workers=4) as pool:
        futs = {pool.submit(one, job): job for job in jobs}
        for fut in as_completed(futs):
            job = futs[fut]
            done += 1
            try:
                if fut.result():
                    made += 1
            except Exception as e:
                errors.append(f"{job[0]}/{job[2]}_{job[3]}: {e}")
            if done % 200 == 0 or done == len(jobs):
                print(f"linecount voice {done}/{len(jobs)}", flush=True)
    print(f"linecount voice atoms: {made} written, {len(jobs) - made - len(errors)} kept, {len(errors)} failed, {len(TONGUES)} tongues")
    if errors:
        print("\n".join(errors[:12]))
        sys.exit(1)
    pack(rows)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    main()
