"""THE CASTING (roadmap item x, Douglas 2026-11-06: "wildly diverging sounding voices for monsters and friendly
NPCs ... diversity of timbre ... exclamations like 'attack!' in the ancient languages"). Imported by gen_voice.py.

1. CAST: WHO says a line picks its timbre. Each speaker: an eSpeak NG variant (m1-m8, f1-f5, croak, whisper,
   grandpa, Demonic, announcer, klatt*, ...), a pitch, a speed, and a post-effect (FX below). The narrator, the
   officer, the singers, the chorus and the one Gothic voice keep theirs. Douglas casts his talent against these
   (docs/VOICE_LEDGER.md names each line's cast).
2. SAMPLES: more real human voices from 0 A.D. (CC BY-SA 3.0, Wildfire Games; assets_src/voice_0ad, provenance
   and licence beside them; Douglas chose all four languages). The filename is the meaning. They are converted
   to voice_talent/<id>.wav unchanged but for mono 22050 Hz, and are never pitched or filtered.
3. CRIES: attested ancient battle-cries for the hostile peoples, filed under alt:<cry id>.
A creature's cry is a FAMILY: its own line and every line filed under alt:<that id>; audio.js V.cry picks one.
"""
import os
import subprocess

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FFMPEG = r"D:\toolchains\ffmpeg\bin\ffmpeg.exe"

# speaker -> (eSpeak variant, pitch 0-99, speed wpm, fx). fx None keeps the line's own kind.
CAST = {
    # women (v1.60)
    "Minoan priestess": ("+f3", 62, 140, "temple"),
    "Circe": ("+f5", 66, 135, None),
    "Amazon": ("+f4", 70, 175, None),
    "heroine": ("+f2", 62, 160, None),
    # the friendly people, each their own mouth
    "Phidias": ("+m3", 42, 138, "npc"),
    "Hellanodikes (judge)": ("+m7", 28, 128, "herald"),
    "priest of Pergamon": ("+m6", 34, 122, "temple"),
    "scribe of Ashurbanipal": ("+m2", 58, 168, "npc"),
    "Elamite scribe": ("+m5", 64, 172, "npc"),
    "Etruscan of Caere": ("+m4", 48, 146, "npc"),
    "Celtiberian": ("+m1", 36, 158, "gruff"),
    "Vascon": ("+m8", 44, 150, "npc"),
    "Cornish farmer": ("+grandpa", 50, 132, "npc"),
    "Manx islander": ("+m4", 56, 150, "npc"),
    "Tocharian knight": ("+m1", 32, 140, "npc"),
    "Tocharian monk": ("+klatt3", 46, 112, "temple"),
    "Sumerian musician": ("+m5", 66, 150, "npc"),
    "herald": ("+announcer", 52, 150, "herald"),
    "comrade": ("+m2", 46, 160, "npc"),
    "Chaldean priest": ("+m6", 38, 118, "temple"),
    "Iberian merchant": ("+m8", 54, 172, "npc"),
    "Athenian": ("+m3", 52, 178, "npc"),
    "Arcadian shepherd": ("+m1", 60, 135, "npc"),
    "Carian": ("+m5", 46, 150, "npc"),
    "merchant": ("+m4", 64, 182, "npc"),
    "Hermes": ("+m2", 74, 195, "small"),
    "Daedalus": ("+grandpa", 44, 130, "old"),
    "Xenophon": ("+m7", 42, 150, "npc"),
    "Theseus": ("+m7", 36, 142, "npc"),
    "Persian courtier": ("+m3", 58, 118, "npc"),
    "Ea-nasir of Ur (a shade)": ("+m6", 52, 186, "ghost"),
    "Nanni (a shade)": ("+m1", 34, 132, "ghost"),
    "guide": ("+m3", 55, 205, "npc"),
    "hero": ("+m7", 30, 150, None),
    "hoplite": ("+m1", 40, 152, None),
    # the hostile peoples
    "Assyrian archer": ("+m5", 36, 150, "gruff"),
    "Persian Immortal": ("+m6", 28, 140, "gruff"),
    "Persian archer": ("+m2", 40, 160, "gruff"),
    "Roman legionary": ("+m7", 32, 165, "gruff"),
    # the underworld
    "Charon": ("+grandpa", 18, 100, "old"),
    "Charun": ("+Demonic", 14, 100, "demon"),
    "Thanatos": ("+Demonic", 10, 95, "demon"),
    "the Keres": ("+whisperf", 50, 150, "ghost"),
    "the shades": ("+whisper", 60, 160, "ghost"),
    "satyr": ("+m8", 76, 182, "small"),
    # the beasts: none of them sounds like another
    "Stymphalian birds": ("+f4", 92, 190, "bird"),
    "eagle / lion-griffin": ("+f2", 80, 170, "bird"),
    "Erymanthian boar": ("+croak", 12, 120, "beast"),
    "Cretan bull": ("+m7", 6, 105, "giant"),
    "snake-legged giant / Hydra": ("+whisper", 40, 150, "hiss"),
    "centaur": ("+m4", 34, 140, "beast"),
    "hound of Artemis": ("+m2", 44, 150, "beast"),
    "Assyrian mastiff": ("+croak", 30, 140, "beast"),
    "onager (wild ass)": ("+m8", 72, 160, "beast"),
    "lion of the royal hunt": ("+croak", 10, 100, "lion"),
    "lamassu (winged bull guardian)": ("+m6", 8, 100, "demon"),
    "Porphyrion, king of the giants": ("+Demonic", 4, 95, "giant"),
}

# 0 A.D. recordings. id, events, speaker, lang, english, file under assets_src/voice_0ad.
SAMPLES = [
    ("aad_lat_fight", ["alt:aad_lat_attack"], "Roman legionary", "lat", "Fight!", "latin/civ/civ_male_fight_1.ogg"),
    ("aad_lat_against", ["alt:aad_lat_attack"], "Roman legionary", "lat", "Go out against them!", "latin/civ/civ_male_go_out_against_1.ogg"),
    ("aad_lat_march", ["alt:lat_halt"], "Roman legionary", "lat", "March!", "latin/civ/civ_male_march_1.ogg"),
    ("aad_peo_forward", ["alt:aad_peo_attack"], "Persian Immortal", "peo", "Forward!", "persian/civ/civ_male_forward_1.ogg"),
    ("aad_peo_forward2", ["alt:aad_peo_war"], "Persian archer", "peo", "Forward!", "persian/civ/civ_male_forward_2.ogg"),
    ("aad_peo_ready", ["alt:opr_halt"], "Persian Immortal", "peo", "Ready!", "persian/civ/civ_male_ready_1.ogg"),
    ("aad_peo_hello", ["talk_persian"], "Persian courtier", "peo", "Greetings.", "persian/civ/civ_male_hello_1.ogg"),
    ("aad_grc_f_attack2", ["alt:aad_grc_f_attack"], "Amazon", "grc-att", "Attack!", "greek/civ/civ_female_attack_2.ogg"),
    ("aad_grc_f_against", ["alt:aad_grc_f_attack", "alt:cry_amazon"], "Amazon", "grc-att", "Go out against them!", "greek/civ/civ_female_go_out_against_1.ogg"),
    ("aad_grc_f_against2", ["alt:cry_amazon"], "Amazon", "grc-att", "Go out against them!", "greek/civ/civ_female_go_out_against_2.ogg"),
    ("aad_grc_attack", ["alt:cry_hoplite"], "hoplite", "grc-att", "Attack!", "greek/civ/civ_male_attack_10.ogg"),
    ("aad_grc_asyouwish", ["talk_comrade", "alt:aad_grc_coming"], "comrade", "grc-att", "As you wish.", "greek/civ/civ_male_Asyouwish_1.ogg"),
    ("aad_grc_f_heal", ["spring"], "a healer at the spring", "grc-att", "Heal.", "greek/civ/civ_female_heal_1.ogg"),
    ("aad_grc_f_heal2", ["spring"], "a healer at the spring", "grc-att", "Heal.", "greek/civ/civ_female_heal_2.ogg"),
]


def sample_rows():
    rows = []
    for lid, events, speaker, lang, en, f in SAMPLES:
        src = "0 A.D. file " + f.split("/")[-1] + " (" + f.split("/")[0] + "). The filename is the meaning. CC BY-SA 3.0, Wildfire Games, https://www.wildfiregames.com/"
        if lang == "grc-att" and "female" in f:
            src += " Modern Greek pronunciation."
        rows.append((lid, events, speaker, lang, en.rstrip("!.").lower(), None, None, "", "", en, src, "filename", "npc", "A real voice (v1.62 casting)."))
    return rows


def ensure_samples(talent_dir):
    """Each SAMPLES file becomes voice_talent/<id>.wav (mono, 22050 Hz, otherwise unchanged). Kept if present."""
    made = 0
    for lid, *_rest, f in SAMPLES:
        dst = os.path.join(talent_dir, lid + ".wav")
        if os.path.isfile(dst) and os.path.getsize(dst) > 1000:
            continue
        src = os.path.join(ROOT, "assets_src", "voice_0ad", *f.split("/"))
        if not os.path.isfile(src):
            raise SystemExit("0 A.D. sample missing: " + src)
        subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", src, "-ac", "1", "-ar", "22050", "-c:a", "pcm_s16le", dst], check=True)
        made += 1
    return made


# attested battle-cries, each filed under the cry it varies
CRIES = [
    ("grc_balle", ["alt:cry_hoplite"], "hoplite", "grc-att", "βάλλε βάλλε, παῖε!", "βάλλε βάλλε, παῖε", "grc", "bálle bálle, paîe!", "[bál.le bál.le pâi̯.e]", "Throw, throw! Strike!", "Aristophanes, Acharnians 281-282 (the charcoal-burners stoning Dikaiopolis)", "attested", "npc", "A charge."),
    ("akk_dik", ["alt:akk_halt"], "Assyrian archer", "akk", "dīk! dīk!", "[[d'i:k d'i:k]]", "de", "dīk! dīk!", "[diːk diːk]", "Kill! Kill!", "dâku, 'to kill', imperative; the annals' own verb (adūk, 'I killed')", "attested", "npc", "Down the hall."),
    ("peo_jadiy", ["alt:opr_halt"], "Persian Immortal", "peo", "𐎩𐎮𐎡𐎹", "[[dZ'adij dZ'adij]]", "de", "jadiy!", "[ˈdʒadij]", "Smite!", "Darius at Behistun (DB 2.20 and passim): paraidiy, avam kāram ... jadiy, 'go, smite that army'", "attested", "npc", "The order of the Behistun rock."),
    ("lat_feri", ["alt:lat_halt"], "Roman legionary", "lat", "Feri! Feri!", "feri feri", "la", "feri! feri!", "[ˈfɛri ˈfɛri]", "Strike! Strike!", "ferīre, 'to strike', imperative", "attested", "npc", "Scipio's men at the wall."),
    ("akk_lion_nadaru", ["alt:cry_lion"], "lion of the royal hunt", "akk", "nadru!", "[[n'adru]]", "de", "nadru", "[ˈnadru]", "Raging!", "nadru, 'wild, raging', the word for the lion in Ashurbanipal's hunt texts", "attested", "lion", "A second roar."),
    ("grc_bryche", ["alt:cry_bull_grc"], "Cretan bull", "grc-att", "βρυχᾶται", "βρυχᾶται", "grc", "brykhâtai", "[bry.kʰâː.tai̯]", "(it bellows)", "βρυχάομαι, the roar of bulls and lions (Iliad 13.393)", "attested", "giant", "A bellow."),
]


# ── the effects ──
def _reverb(x, sr, mix, decay):
    out = np.copy(x)
    for d in (0.0297, 0.0371, 0.0411, 0.0437):
        D = int(sr * d)
        y = np.zeros(len(x) + int(sr * 0.6))
        y[:len(x)] += x
        for n in range(D, len(y)):
            y[n] += decay * y[n - D]
        out = np.pad(out, (0, len(y) - len(out))) + mix * 0.25 * y
    return out


def _trem(x, sr, hz, depth):
    t = np.arange(len(x)) / sr
    return x * (1 - depth + depth * (0.5 + 0.5 * np.sin(2 * np.pi * hz * t)))


def fx(kind, x, sr, h):
    """h: gen_voice's helpers (resample, lowpass, digitize). Returns None for a kind gen_voice already knows."""
    rs, lp, dg = h["resample"], h["lowpass"], h["digitize"]
    if kind == "temple":
        x = _reverb(dg(x, sr, 11025, 8), sr, 0.9, 0.42)
    elif kind == "herald":
        x = lp(x, 3800, sr) - 0.6 * lp(x, 320, sr)
        x = _reverb(np.tanh(x * 1.6), sr, 0.5, 0.3)
    elif kind == "gruff":
        x = dg(lp(np.tanh(x * 2.6) * 0.8, 2700, sr), sr, 11025, 8)
    elif kind == "old":
        x = dg(lp(_trem(x, sr, 6.0, 0.28), 3000, sr), sr, 11025, 8)
    elif kind == "small":
        x = _trem(rs(x, 1.0, 2 ** (-4 / 12)), sr, 9.0, 0.25)
    elif kind == "ghost":
        a, b, c = x, rs(x, 1.0, 1.025), rs(x, 1.0, 0.975)
        n = max(len(a), len(b), len(c)) + 900
        y = np.zeros(n); y[:len(a)] += a; y[450:450 + len(b)] += 0.7 * b; y[900:900 + len(c)] += 0.6 * c
        x = _reverb(lp(_trem(y, sr, 4.5, 0.35), 2600, sr), sr, 1.2, 0.5)
    elif kind == "demon":
        x = rs(x, 1.0, 2 ** (6 / 12))                 # longer = lower
        t = np.arange(len(x)) / sr
        x = 0.6 * x + 0.4 * x * np.sin(2 * np.pi * 38 * t)
        x = _reverb(lp(np.tanh(x * 3.0), 1900, sr), sr, 0.6, 0.38)
    elif kind == "hiss":
        env = lp(np.abs(x), 30, sr)
        noise = np.random.default_rng(7).standard_normal(len(x))
        hiss = noise - lp(noise, 3500, sr)
        x = 0.7 * x + 1.8 * hiss * env
    else:
        return None
    peak = np.max(np.abs(x)) or 1
    return x / peak * 0.89


# CLARITY (Douglas, 2026-11-06: "making things more clear and sensible to a human player ... you can beef the
# tutorials slightly"). The narrator, as ever; nothing on the glass. Three lessons join the opening sequence
# (main.js), and five NUDGES name the next step after three minutes with nothing new stamped (game.js G.nextStep).
CLARITY = [
    ("tut_map", ["tut_map"], "narrator", "en", "The round map. Green are friends. A gold star that throbs is a deed still owed. A gold arrow on its rim points the way.", None, "en-us", "", "", "", "", "narration", "narrator", "Command reference: the marks on the round map."),
    ("tut_people", ["tut_people"], "narrator", "en", "Friendly people point to what you need next. Walk up to them and press E.", None, "en-us", "", "", "", "", "narration", "narrator", "Command reference: the people are the hints."),
    ("tut_lock", ["tut_lock"], "narrator", "en", "Each ring has a gold coin and a locked door. The door shows pictures. Find those pictures, press E at each in the door's order, and it opens.", None, "en-us", "", "", "", "", "narration", "narrator", "The rebus lock, said plainly."),
    ("nar_nudge_coin", ["nudge_coin"], "narrator", "en", "This ring's gold coin is still out there. Follow the gold arrow.", None, "en-us", "", "", "", "", "narration", "narrator", "After three quiet minutes."),
    ("nar_nudge_rebus", ["nudge_rebus"], "narrator", "en", "The door wants its next picture. Follow the gold arrow, and press E there.", None, "en-us", "", "", "", "", "narration", "narrator", "After three quiet minutes."),
    ("nar_nudge_work", ["nudge_work"], "narrator", "en", "A work is still unwalked. Follow the gold arrow, and stand inside it.", None, "en-us", "", "", "", "", "narration", "narrator", "After three quiet minutes."),
    ("nar_nudge_deed", ["nudge_deed"], "narrator", "en", "Beyond the wall, a realm still owes you a deed. Follow the gold arrow.", None, "en-us", "", "", "", "", "narration", "narrator", "After three quiet minutes."),
    ("nar_nudge_throne", ["nudge_throne"], "narrator", "en", "Everything is done. Go to the god's footstool, and press E.", None, "en-us", "", "", "", "", "narration", "narrator", "After three quiet minutes, with the journey whole."),
]


# THE TEMPLE AS FAIRGROUND (roadmap item w, ask 44): jokes the ANCIENTS made about the festival and the temple as a
# crowd, a market, a larder and a show, in the person's own mouth and voice, then once in English by the narrator so
# a player gets the joke. Each is cited (docs/TEMPLE_JOKES.md); "composed" means our Greek, built on the cited
# passage, not a quotation. Fired once per person, the talk after the scholar's aside (game.js JOKE).
JOKES = [
    ("joke_keryx", ["joke_keryx"], "herald", "grc-att", "ἐν Ὀλυμπίᾳ οὐ καυματίζεσθε; οὐ θλίβεσθε; οὐ κακῶς λούεσθε;", "ἐν Ὀλυμπίᾳ οὐ καυματίζεσθε; οὐ θλίβεσθε; οὐ κακῶς λούεσθε;", "grc", "en Olympíāi ou kaumatízesthe? ou thlíbesthe? ou kakôs loúesthe?", "", "At Olympia, don't you roast? Aren't you crushed? Isn't the bathing awful?", "Epictetus, Discourses 1.6.26-28: the heat, the crush, the bad baths, the rain and the din, and everyone goes anyway, for the show", "attested", "npc", "Proud of it."),
    ("joke_athenian", ["joke_athenian"], "Athenian", "grc-att", "οἱ μεγάλοι κλέπται τὸν μικρὸν ἀπάγουσιν.", "οἱ μεγάλοι κλέπται τὸν μικρὸν ἀπάγουσιν.", "grc", "hoi megáloi kléptai tòn mikròn apágousin.", "", "The big thieves are leading away the little one.", "Diogenes the Cynic, watching the temple's officials march off a man who stole a bowl from the treasury (Diogenes Laertius 6.45)", "attested", "npc", "Dry."),
    ("joke_priest", ["joke_priest"], "priest of Pergamon", "grc-koi", "ἥγιζεν εἰς σάκταν τινά.", "ἥγιζεν εἰς σάκταν τινά.", "grc", "hḗgizen eis sáktan tiná.", "", "He consecrated them. Into a sack.", "Aristophanes, Wealth 676-681: the priest of Asclepius, at night, sweeping the cakes and figs off the god's table", "attested", "npc", "A priest, about a colleague. Fondly."),
    ("joke_hellanodikes", ["joke_hellanodikes"], "Hellanodikes (judge)", "grc-ele", "θύομεν τῷ Ἀπομυίῳ Διί, καὶ αἱ μυῖαι ἀπέρχονται πέραν τοῦ Ἀλφειοῦ.", "θύομεν τῷ Ἀπομυίῳ Διί, καὶ αἱ μυῖαι ἀπέρχονται πέραν τοῦ Ἀλφειοῦ.", "grc", "thýomen tôi Apomyíōi Dií, kaì hai myîai apérkhontai péran toû Alpheioû.", "", "We sacrifice to Zeus, Averter of Flies, and the flies go off across the Alpheios.", "Pausanias 5.14.1 (Zeus Apomyios at Olympia; Heracles began it). Composed Greek on Pausanias' account", "composed", "npc", "Perfectly serious."),
    ("joke_guide", ["joke_guide"], "guide", "grc-att", "οὐ παύσομαι πρὶν πάντα τὰ ἐπιγράμματα ἀναγνῶναι.", "οὐ παύσομαι πρὶν πάντα τὰ ἐπιγράμματα ἀναγνῶναι.", "grc", "ou paúsomai prìn pánta tà epigrámmata anagnônai.", "", "I shall not stop until I have read you every inscription.", "Plutarch, On the Pythian Oracles 395A: the guides went through their whole speech, though the visitors begged them to cut it short. Composed Greek", "composed", "npc", "Cheerful, relentless."),
    ("joke_carian", ["joke_carian"], "Carian", "grc-att", "ὦ θεοί, ὅσσος ὄχλος. πῶς καὶ πόκα τοῦτο περᾶσαι χρὴ τὸ κακόν;", "ὦ θεοί, ὅσσος ὄχλος. πῶς καὶ πόκα τοῦτο περᾶσαι χρὴ τὸ κακόν;", "grc", "ô theoí, hóssos ókhlos. pôs kaì póka toûto perâsai khrḕ tò kakón?", "", "Gods, what a crowd! How and when are we to get through this plague?", "Theocritus, Idyll 15.44-45: two women shoving through the festival crowd at Alexandria, in Doric, as at Halicarnassus", "attested", "npc", "Elbows out."),
    ("joke_arcadian", ["joke_arcadian"], "Arcadian shepherd", "grc-att", "οὐκ εἰς μύλωνά σ᾽ ἐμβαλῶ, εἰς Ὀλυμπίαν δ᾽ ἄξω.", "οὐκ εἰς μύλωνά σ᾽ ἐμβαλῶ, εἰς Ὀλυμπίαν δ᾽ ἄξω.", "grc", "ouk eis mýlōná s' embalô, eis Olympían d' áxō.", "", "I won't send you to the mill. I'll take you to Olympia!", "Aelian, Varia Historia 14.18: a master's worst threat to his slave. Composed Greek on Aelian's anecdote", "composed", "npc", "A threat."),
]
JOKE_EN = {
    "keryx": "The festival, said Epictetus: heat, crush, bad baths, rain, din. And everyone goes anyway.",
    "athenian": "Diogenes, watching the temple's men arrest a cup thief: the big thieves are leading away the little one.",
    "priest": "In Aristophanes the priest of Asclepius clears the god's table at night. He consecrates the cakes. Into a sack.",
    "hellanodikes": "Olympia sacrificed to Zeus, Averter of Flies. The flies, says Pausanias, went off across the river.",
    "guide": "Plutarch's temple guides would not stop. Not for begging. Not for anything.",
    "carian": "Theocritus: two women at a festival. Gods, what a crowd. How are we to get through this plague?",
    "arcadian": "Aelian heard a master threaten his slave. Not the mill. Olympia.",
}
JOKES += [("nar_joke_" + pid, ["joke_en_" + pid], "narrator", "en", text, None, "en-us", "", "", "", "the English of joke_" + pid, "narration", "narrator", "Once, straight after the person's own words.") for pid, text in JOKE_EN.items()]
