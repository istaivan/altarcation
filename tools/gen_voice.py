#!/usr/bin/env python3
"""The Voice Ledger: every spoken line in ALTARCATION, its language, and its digitized placeholder.

  python tools/gen_voice.py      -> live/assets/audio/voice/<id>.wav + ledger.json, docs/VOICE_LEDGER.md

WHY: the jam forbids text, so every explanation is a voice (a narrator in the manner of Atari's 1986
Gauntlet), and NPCs and creatures speak the languages of their works: Attic and Elean Greek at Olympia,
Hellenistic Koine at Pergamon, Neo-Assyrian Akkadian and Aramaic at Nineveh.

THE PLACEHOLDER: eSpeak NG (D:\\toolchains\\espeak-ng), the only ready-made synthesizer with an Ancient Greek
voice (grc; reconstructed vowels, not modern Greek). Greek is fed as Greek script. Akkadian and Aramaic
have no synthesizer anywhere (checked 2026-11-03), so their scholarly IPA is fed as eSpeak phonemes on the
German voice, which owns /ʃ x ʔ/ and long vowels (q -> k, emphatics -> plain: marked best guess). Then a
"digitized" pass: Gauntlet's narrator was an ~8 kHz LPC chip, so the narrator is decimated to 8 kHz and
quantised to 6 bits; beasts are pitched down and growled; the chorus is three detuned voices.

THE TALENT: a take recorded by Douglas at voice_talent/<id>.wav (any rate, mono or stereo) replaces the
placeholder on the next run; the ledger marks it "talent". Nothing else changes: ids are the contract.
A voice print (polyasset voiceprint, JSON in voice_prints/<speaker>.json) may nudge a fresh eSpeak
placeholder toward a measured voice: pitch at most 3 semitones, EQ at most 9 dB, formants 0.92 to 1.08.
A talent file is never passed through it, and neither is a CC BY-SA sample.

ATTESTATION GRADES: attested (the word/cry is in an ancient text, cited) · verb-derived (a comic-book cry
made from an attested onomatopoeic verb, the way English comics print GROWL) · composed (grammatical
sentence from attested words) · dialect-reconstructed · narration (modern English).
"""
import json
import os
import shutil
import subprocess
import sys
import wave

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import voice_cast  # noqa: E402  (v1.62: the casting: CAST, SAMPLES, CRIES, the new effects)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "live", "assets", "audio", "voice")
TALENT = os.path.join(ROOT, "voice_talent")
STAGE = os.path.join(ROOT, "tools", "_stage", "voice")
ESPEAK_DIR = r"D:\toolchains\espeak-ng\eSpeak NG"
ESPEAK = os.path.join(ESPEAK_DIR, "espeak-ng.exe")
SR = 22050

LANGS = {
    "en": "English narration (the Gauntlet-style announcer)",
    "en-rp": "English, received pronunciation",
    "grc-att": "Attic Greek, 5th c. BCE (Olympia's visitors)",
    "grc-ele": "Elean Doric Greek (Olympia's own people and judges)",
    "grc-koi": "Hellenistic Koine Greek, 2nd c. BCE (Pergamon)",
    "akk": "Neo-Assyrian Akkadian, 7th c. BCE (Nineveh)",
    "arc": "Imperial Aramaic (Assyria's everyday tongue)",
    "akk-nb": "Neo-Babylonian Akkadian, 6th c. BCE (Babylon)",
    "peo": "Old Persian, 6th-5th c. BCE (Persepolis)",
    "elx": "Achaemenid Elamite, a language isolate (Persepolis' scribes)",
    "ett": "Etruscan, non-Indo-European (Tyrsenian), 7th-3rd c. BCE (Caere)",
    "xce": "Celtiberian, Continental Celtic (Indo-European), 2nd c. BCE (Numantia)",
    "xib": "Iberian, non-Indo-European, unclassified (Numantia's neighbours)",
    "xaq": "Aquitanian, the attested ancestor of Basque: the isolate (the Vascons)",
    "lat": "Old Latin, 2nd c. BCE (Scipio's legions at Numantia)",
    "kw": "Cornish, Brittonic Celtic (Indo-European); the village's own speech is unrecorded",
    "gv": "Manx Gaelic, Goidelic Celtic (Indo-European); the cairn-builders' tongue is lost",
    "txb": "Tocharian B (Kuchean), the far-eastern Indo-European branch (Kizil)",
    "xto": "Tocharian A (Agnean), its sister language",
    "omn": "Minoan (Linear A): unread, unclassified",
    "sux": "Sumerian, a language isolate (Ur)",
    "got": "Gothic, 4th c. CE. Wulfila's words. One timbre for every Goth: Wyrmsun Proto-Germanic when the samples are in; until then one shared eSpeak voice.",
    "npt": "Napatan, the Kushite envoy's recording (0 A.D.). The words were not published; the filename is the meaning.",
    "none": "no language survives: calls and gestures only (Jericho, Göbekli Tepe)",
}

# id, events, speaker, lang, native, tts (text, or [[phonemes]]), voice, translit, ipa, en, source, grade, fx, direction
L = [
    # ── the narrator (English; the talent's main part) ──
    ("nar_welcome", ["game_start"], "narrator", "en", "Welcome, hoplite. The games begin!", None, "en-us", "", "", "", "", "narration", "narrator", "Big arena announcer. A grin in the voice."),
    ("nar_p2_join", ["p2_join"], "narrator", "en", "A second hoplite.", None, "en-us", "", "", "", "", "narration", "narrator", "Short. The glass has just split."),
    ("nar_duel_go", ["duel_go"], "narrator", "en", "The stadium. Sling stones. First to five.", None, "en-us", "", "", "", "the games ground, the stade", "narration", "narrator", "A herald, brief."),
    ("nar_duel_hit", ["duel_hit"], "narrator", "en", "A hit.", None, "en-us", "", "", "", "", "narration", "narrator", "One word."),
    ("nar_duel_a", ["duel_a"], "narrator", "en", "The first hoplite.", None, "en-us", "", "", "", "", "narration", "narrator", "The left eye won."),
    ("nar_duel_b", ["duel_b"], "narrator", "en", "The second hoplite.", None, "en-us", "", "", "", "", "narration", "narrator", "The right eye won."),
    ("nar_scholar_phidias", ["scholar_phidias"], "narrator", "en", "If he stood up, he would take the roof with him.", None, "en-us", "", "", "If he stood up, he would take the roof with him.", "Strabo, Geography 8.3.30, on the Zeus of Phidias at Olympia", "narration", "narrator", "Aside, for anyone who has read Strabo. Once."),
    ("nar_scholar_chaldean", ["scholar_chaldean"], "narrator", "en", "There is a couch upstairs. One woman sleeps there. The priests say the god does the visiting.", None, "en-us", "", "", "There is a couch upstairs. One woman sleeps there. The priests say the god does the visiting.", "Herodotus 1.181, the shrine on the temple of Bel in Babylon", "narration", "narrator", "Dry. The Chaldean's own claim, reported."),
    ("nar_scholar_keryx", ["scholar_keryx"], "narrator", "en", "At one point on the course, the horses shy. Pausanias looked. Nothing was there.", None, "en-us", "", "", "At one point on the course, the horses shy. Pausanias looked. Nothing was there.", "Pausanias 6.20.15-19, the Taraxippos in the hippodrome at Olympia", "narration", "narrator", "The herald, not laughing."),
    ("nar_scholar_scribe", ["scholar_scribe"], "narrator", "en", "The king learned the hard tablets. He had it written down that he had.", None, "en-us", "", "", "The king learned the hard tablets. He had it written down that he had.", "Ashurbanipal's own account of his scribal education, in his annals", "narration", "narrator", "The scribe does not comment."),
    ("nar_scholar_athenian", ["scholar_athenian"], "narrator", "en", "The floor rises in the middle. It was measured. It was on purpose.", None, "en-us", "", "", "The floor rises in the middle. It was measured. It was on purpose.", "F. C. Penrose, An Investigation of the Principles of Athenian Architecture (1851), the curvature of the Parthenon's stylobate", "narration", "narrator", "Pleased with the trick."),
    ("nar_scholar_carian", ["scholar_carian"], "narrator", "en", "He died before it was done. They finished it. By then it was theirs.", None, "en-us", "", "", "He died before it was done. They finished it. By then it was theirs.", "Pliny, Natural History 36.30-31, the Mausoleum finished after its patrons as a monument to the artists", "narration", "narrator", "A professional courtesy."),
    ("nar_scholar_xenophon", ["scholar_xenophon"], "narrator", "en", "They cried out that they could see the sea. The sea was not home.", None, "en-us", "", "", "They cried out that they could see the sea. The sea was not home.", "Xenophon, Anabasis 4.7.24", "narration", "narrator", "He was there. He still had to write the rest."),
    ("nar_scholar_ea_nasir", ["scholar_ea_nasir"], "narrator", "en", "Nanni wrote about the copper. Ea-nasir kept the letter.", None, "en-us", "", "", "Nanni wrote about the copper. Ea-nasir kept the letter.", "the complaint tablet from Nanni to Ea-nasir, CDLI P414985, found in the merchant's house at Ur", "narration", "narrator", "The oldest bad review, filed."),
    ("nar_scholar_elamite_scribe", ["scholar_elamite_scribe"], "narrator", "en", "The palace archive is barley, wine, and who received them.", None, "en-us", "", "", "The palace archive is barley, wine, and who received them.", "the Persepolis Fortification tablets, Elamite records of rations", "narration", "narrator", "An accountant's empire."),
    ("nar_scholar_etruscan", ["scholar_etruscan"], "narrator", "en", "The couple on the lid are still at dinner.", None, "en-us", "", "", "The couple on the lid are still at dinner.", "the Sarcophagus of the Spouses, Cerveteri", "narration", "narrator", "They look comfortable."),
    ("nar_scholar_priest", ["scholar_priest"], "narrator", "en", "The giants are for the public. Telephos, on the inside, is the family.", None, "en-us", "", "", "The giants are for the public. Telephos, on the inside, is the family.", "the Gigantomachy and the Telephos frieze of the Great Altar at Pergamon", "narration", "narrator", "The Attalids' advertisement, and their pedigree."),
    ("song_seikilos", ["song_seikilos"], "singer", "grc-att", "Ὅσον ζῇς, φαίνου. μηδὲν ὅλως σὺ λυποῦ. πρὸς ὀλίγον ἐστὶ τὸ ζῆν.", "Ὅσον ζῇς, φαίνου. μηδὲν ὅλως σὺ λυποῦ. πρὸς ὀλίγον ἐστὶ τὸ ζῆν.", "grc", "hóson zêis, phaínou", "", "While you live, shine. Do not grieve at all. Life is short.", "the Epitaph of Seikilos, the three lines cut on the stele above the notation", "attested", "npc", "Sung beside the lyre, at Euterpe's stele. The last line waits for the base."),
    ("song_seikilos_last", ["song_seikilos_last"], "singer", "grc-att", "τὸ τέλος ὁ χρόνος ἀπαιτεῖ. Εἰκὼν ἡ λίθος εἰμί. τίθησί με Σεικίλος.", "τὸ τέλος ὁ χρόνος ἀπαιτεῖ. Εἰκὼν ἡ λίθος εἰμί. τίθησί με Σεικίλος.", "grc", "tò télos ho khrónos apaiteî", "", "Time demands the end. I am an image in stone. Seikilos set me here.", "the last line of the epitaph, and the dedication on the base (National Museum of Denmark, inv. 14897)", "attested", "npc", "Said when the base is found, and again at the stele."),
    ("song_pythais_wait", ["song_pythais_wait"], "narrator", "en", "The Athenians are rehearsing. The paean is still in pieces.", None, "en-us", "", "", "", "the First Delphic Hymn, inscribed for the Pythaïs of 128 BCE on the Athenian Treasury", "narration", "narrator", "In the Parthenon, before any stone of the hymn is carried."),
    ("song_pythais", ["song_pythais"], "narrator", "en", "The paean for Delphi. Another stretch of it comes back.", None, "en-us", "", "", "", "Athenaios, the First Delphic Hymn; four stones restore it, and the last brings the water organ", "narration", "narrator", "Each stone lengthens the hymn. Four stones, and the hydraulis."),
    ("song_stone", ["song_stone"], "narrator", "en", "A stone of the hymn.", None, "en-us", "", "", "", "a fragment of the First Delphic Hymn, found away from the rehearsal", "narration", "narrator", "One word for each stone."),
    ("nar_ambrosia", ["low_health"], "narrator", "en", "Hoplite needs ambrosia, badly!", None, "en-us", "", "", "", "after Gauntlet (1986): 'Elf needs food badly'", "narration", "narrator", "Gauntlet homage: deadpan urgency."),
    ("nar_petrified", ["player_dies"], "narrator", "en", "Hoplite has been petrified.", None, "en-us", "", "", "", "", "narration", "narrator", "Mock-solemn."),
    ("nar_drink", ["drink"], "narrator", "en", "Nectar. Delicious.", None, "en-us", "", "", "", "", "narration", "narrator", "Wine-critic smug."),
    ("nar_key", ["key"], "narrator", "en", "A key! Somewhere, a door just got nervous.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_bellybow", ["weapon_gastraphetes"], "narrator", "en", "The belly bow! Brace it on your stomach, and crank.", None, "en-us", "", "", "", "Heron of Alexandria, Belopoeica (the gastraphetes, c. 400 BCE)", "narration", "narrator", ""),
    ("nar_keraunos", ["weapon_keraunos"], "narrator", "en", "The thunderbolt of Zeus. Try not to drop it.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_trap", ["trap_rigged"], "narrator", "en", "Archimedes would be proud.", None, "en-us", "", "", "", "", "narration", "narrator", "Cartoon-physics glee."),
    ("nar_locked", ["locked"], "narrator", "en", "Locked. Read the pictures on the door, from left to right.", None, "en-us", "", "", "", "", "narration", "narrator", "This is a HINT line: the rebus doors depend on it."),
    ("nar_wrong", ["rebus_wrong"], "narrator", "en", "Wrong order. Start again.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_solved", ["rebus_solved"], "narrator", "en", "The door accepts your answer.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_throne", ["rebus_hint"], "narrator", "en", "The god will not receive you until the last door reads true.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_friendly", ["friendly_fire"], "narrator", "en", "Don't shoot the help!", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_boss", ["boss_down"], "narrator", "en", "Another labour done.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_ring2", ["enter_ring_3"], "narrator", "en", "Nineveh. The king is hunting, and so are the lions.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_ring1", ["enter_ring_3"], "narrator", "en", "Pergamon. Mind the giants. Their legs bite.", None, "en-us", "", "", "", "", "narration", "narrator", "The giants' legs are snakes. Let that land."),
    ("nar_ring0", ["enter_ring_0"], "narrator", "en", "Olympia. Wipe your sandals.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("tut_move", ["tut_move"], "narrator", "en", "W, A, S, D to walk. The mouse to look.", None, "en-us", "", "", "", "", "narration", "narrator", "Command reference: the only place the controls are explained."),
    ("tut_fire", ["tut_fire"], "narrator", "en", "Space, or click, to throw.", None, "en-us", "", "", "", "", "narration", "narrator", "Command reference."),
    ("tut_use", ["tut_use"], "narrator", "en", "E to open, to press, and to talk.", None, "en-us", "", "", "", "", "narration", "narrator", "Command reference."),
    ("tut_weapons", ["tut_weapons"], "narrator", "en", "One through four, to change arms.", None, "en-us", "", "", "", "", "narration", "narrator", "Command reference."),
    ("tut_look", ["tut_look"], "narrator", "en", "V changes how the world is drawn. Paper, blocks, or stone.", None, "en-us", "", "", "", "", "narration", "narrator", "Command reference."),
    ("nar_victory", ["victory"], "narrator", "en", "Hail, glorious victor!", None, "en-us", "", "", "", "", "narration", "narrator", "Play it after the chorus's tenella."),
    # ── the chorus and the hoplite himself (Greek) ──
    ("grc_tenella", ["victory", "boss_down"], "chorus", "grc-att", "τήνελλα καλλίνικε", "τήνελλα καλλίνικε", "grc", "tḗnella kallínike", "[tɛ̌ː.nel.la kal.lí.ni.ke]", "Tenella! Hail, glorious victor!",
     "Archilochus fr. 324 West; Pindar, Olympian 9.1-3 (sung at Olympia for victors); Aristophanes, Birds 1764", "attested", "chorus", "Three voices, stadium crowd. 'tenella' imitates the lyre's twang."),
    ("grc_heureka", ["secret"], "hoplite", "grc-att", "εὕρηκα", "εὕρηκα", "grc", "heúrēka", "[hěu̯.rɛː.ka]", "I have found it!", "Archimedes (3rd c. BCE), as told by Vitruvius, De architectura 9 pref. 10", "attested", "npc", "Delighted."),
    ("grc_oimoi", ["player_dies"], "hoplite", "grc-att", "οἴμοι, τέθνηκα", "οἴμοι, τέθνηκα", "grc", "oímoi, téthnēka", "[ǒi̯.moi̯ tét.tʰnɛː.ka]", "Alas! I am dead!", "οἴμοι and τέθνηκα passim in Attic tragedy and comedy", "attested", "npc", "Overacted tragedy."),
    ("grc_attatai", ["low_health"], "hoplite", "grc-att", "ἀτταταῖ", "ἀτταταῖ", "grc", "attataî", "[at.ta.tâi̯]", "Ow, ow, ow!", "Sophocles, Philoctetes 785-790; Aristophanes", "attested", "npc", ""),
    ("grc_euge", ["rebus_solved"], "hoplite", "grc-att", "εὖγε", "εὖγε", "grc", "eû ge", "[êu̯.ɡe]", "Well done!", "Aristophanes, passim", "attested", "npc", ""),
    ("grc_ie_paian", ["drink"], "hoplite", "grc-att", "ἰὴ παιάν", "ἰὴ παιάν", "grc", "iḕ paián", "[i.ɛ̂ː pai̯.án]", "Hail, Healer! (the paean cry to Apollo)", "Aristophanes, Peace 453-455; the paean refrain", "attested", "npc", "Sung, briefly."),
    ("att_phidias_hint", ["talk_phidias"], "Phidias", "grc-att", "χαῖρε, ὦ ξένε· ὁ θεὸς ἔνδον κάθηται.", "χαῖρε, ὦ ξένε. ὁ θεὸς ἔνδον κάθηται.", "grc", "khaîre, ô xéne; ho theòs éndon káthētai", "[kʰâi̯.re ɔ̂ː ksé.ne | ho tʰe.ós én.don ká.tʰɛː.tai̯]", "Greetings, stranger. The god sits within.",
     "composed in classical Attic; Phidias' workshop at Olympia (c. 435 BCE)", "composed", "npc", "Proud craftsman, dusty hands."),
    ("att_phidias_read", ["talk_phidias"], "Phidias", "grc-att", "τὰς εἰκόνας ἀνάγνωθι.", "τὰς εἰκόνας ἀνάγνωθι.", "grc", "tàs eikónas anágnōthi", "[tás eː.kó.nas a.náŋ.nɔː.tʰi]", "Read the pictures.",
     "composed; γν said [ŋn] (W. S. Allen, Vox Graeca)", "composed", "npc", "Points at the door."),
    ("ele_judge_warn", ["talk_hellanodikes"], "Hellanodikes (judge)", "grc-ele", "οὐ χρήμασιν, ἀλλὰ ποδῶν τάχει", "οὐ χρήμασιν, ἀλλὰ ποδῶν τάχει", "grc", "ou khrḗmasin, allà podôn tákhei", "[uː kʰrɛ̌ː.ma.sin | al.là po.dɔ̂ːn tá.kʰeː]",
     "Not with money, but with swiftness of feet (does one win at Olympia).", "the inscription on a Zan (a bronze Zeus paid for by cheats' fines), quoted by Pausanias 5.21.4", "attested", "npc", "Stern purple-robed judge with a switch."),
    ("ele_judge_adikeir", ["friendly_fire", "talk_hellanodikes"], "Hellanodikes (judge)", "grc-ele", "ἀδικεῖρ!", "ἀδικεῖρ!", "grc", "adikeîr", "[a.di.kêːr]", "You are cheating! (You do wrong!)",
     "Elean rhotacism of final -s (C. D. Buck, The Greek Dialects §60.3): Attic ἀδικεῖς", "dialect-reconstructed", "npc", "The final R is the Elean joke: say it like a growl."),
    ("koi_priest_hint", ["talk_priest"], "priest of Pergamon", "grc-koi", "ἀνάβηθι εἰς τὸν βωμόν.", "ἀνάβηθι εἰς τὸν βωμόν.", "grc", "anábēthi eis tòn bōmón", "[a.ná.bɛː.tʰi iːs tom bɔː.món]", "Go up to the altar.",
     "composed in early Koine (ει already [iː])", "composed", "npc", ""),
    ("koi_priest_giants", ["talk_priest"], "priest of Pergamon", "grc-koi", "οἱ γίγαντες ἐκ τῶν λίθων ἐξῆλθον.", "οἱ γίγαντες ἐκ τῶν λίθων ἐξῆλθον.", "grc", "hoi gígantes ek tôn líthōn exêlthon", "[hy ˈɡi.ɡan.tes ek tɔ̂ːn ˈli.tʰɔːn ek.ˈsɛːl.tʰon]",
     "The giants have come out of the stones.", "composed in early Koine", "composed", "npc", "Worried."),
    # ── creatures (Greek) ──
    ("cry_birds", ["cry_birds"], "Stymphalian birds", "grc-att", "τοροτοροτοροτοροτίξ· κικκαβαῦ", "τοροτοροτοροτοροτίξ, κικκαβαῦ", "grc", "torotorotorotorotíx; kikkabaû", "[to.ro.to.ro.to.ro.to.ro.tíks | kik.ka.bâu̯]", "(birdsong; the owl's hoot)",
     "Aristophanes, Birds 261 and 267 (414 BCE)", "attested", "bird", "Shrill and metallic."),
    ("cry_pig", ["cry_pig"], "Erymanthian boar", "grc-att", "κοΐ κοΐ· γρῦ", "κοΐ κοΐ, γρῦ", "grc", "koḯ koḯ; grŷ", "[ko.í ko.í | ɡrŷː]", "Oink oink! Grunt!",
     "Aristophanes, Acharnians 780-800 (the Megarian's 'piglets'); γρῦ, Plutus 17", "attested", "beast", "The Acharnians gag: a pig speaking Greek pig."),
    ("cry_bull_grc", ["cry_bull_grc"], "Cretan bull", "grc-att", "μῦ μῦ", "μῦ μῦ", "grc", "mŷ mŷ", "[mŷː mŷː]", "Moo, moo.",
     "the sound μῦ (Aristophanes, Knights 10); lowing is μυκάομαι", "verb-derived", "beast", ""),
    ("cry_snake", ["cry_snake"], "snake-legged giant / Hydra", "grc-att", "σίζ", "σίσδ σίσδ", "grc", "síz(d)", "[sízd]", "Hiss!",
     "Homer, Odyssey 9.394 (the Cyclops' eye hissed: σίζ'); Attic ζ = [zd]", "attested", "beast", "Attic zeta is zd: hiss into a buzz."),
    ("cry_eagle", ["cry_eagle"], "eagle / lion-griffin", "grc-att", "κλάγ κλάγ", "κλάγ κλάγ", "grc", "klág klág", "[kláŋ kláŋ]", "Scree! Scree!",
     "from κλαγγή / κλάζω, the scream of birds (Iliad 3.3; 16.429)", "verb-derived", "bird", ""),
    ("cry_horse", ["cry_horse"], "centaur", "grc-att", "ἐλελεῦ", "ἐλελελεῦ", "grc", "eleleû", "[e.le.lêu̯]", "(the war-cry)",
     "Aristophanes, Birds 364; Xenophon, Anabasis 1.8.18", "attested", "beast", "Half horse: whinny the last syllable."),
    ("cry_dog_grc", ["cry_dog_grc"], "hound of Artemis", "grc-att", "βαὺ βαύ", "βαὺ βαύ", "grc", "baù baú", "[bàu̯ báu̯]", "Woof woof!",
     "from the onomatopoeic verb βαΰζω 'to bark' (Aeschylus, Persians 13)", "verb-derived", "beast", ""),
    ("grc_giant_roar", ["grc_giant_roar"], "Porphyrion, king of the giants", "grc-att", "ἀλαλαί", "ἀλαλαί", "grc", "alalaí", "[a.la.lái̯]", "(the battle-cry)",
     "Aristophanes, Birds 953; Pindar fr. 78 (Alala, daughter of War)", "attested", "giant", ""),
    ("cry_frogs", ["ambient_frogs"], "frogs of the Alpheios", "grc-att", "βρεκεκεκὲξ κοὰξ κοάξ", "βρεκεκεκὲξ κοὰξ κοάξ", "grc", "brekekekèx koàx koáx", "[bre.ke.ke.kéks ko.áks ko.áks]", "(croak)",
     "Aristophanes, Frogs 209 (405 BCE: one year before the game's 404 BCE)", "attested", "bird", ""),
    # ── Nineveh (Akkadian, Aramaic) ──
    ("akk_scribe_hint", ["talk_scribe", "talk_assyrian_scribe"], "scribe of Ashurbanipal", "akk", "lū šulmu ana kâša", "[[lu: S'ulmu 'ana k'a:Sa]]", "de", "lū šulmu ana kâša", "[luː ˈʃulmu ˈana ˈkaːʃa]", "May it be well with you.",
     "the greeting formula of Neo-Assyrian letters (State Archives of Assyria: 'lū šulmu ana šarri bēlīya')", "attested", "npc", "Polite court scribe."),
    ("akk_scribe_images", ["talk_scribe", "talk_assyrian_scribe"], "scribe of Ashurbanipal", "akk", "ṣalmāni amur", "[[s'alma:ni 'amur]]", "de", "ṣalmāni amur", "[sˤalˈmaːni ˈamur]", "Look at the images!",
     "ṣalmu 'image, statue' (CAD Ṣ); amur, imperative of amāru 'to see'. ṣ voiced plain s here: best guess", "composed", "npc", ""),
    ("akk_halt", ["akk_halt"], "Assyrian archer", "akk", "izziz! ša šarri anāku", "[[?izz'iz Sa S'arri ?ana:ku]]", "de", "izziz! ša šarri anāku", "[ˈizziz ʃa ˈʃarri aˈnaːku]", "Stop! I am the king's man!",
     "izziz, imperative of izuzzu 'to stand'; ša šarri 'royal servant'. German final devoicing gives [izzis]: best guess", "composed", "npc", "Barked order."),
    ("cry_lion", ["cry_lion"], "lion of the royal hunt", "akk", "išgum!", "[[?iSg'u:m]]", "de", "išgum", "[ˈiʃɡum]", "It roared! (ROAR!)",
     "šagāmu 'to roar', said of lions, bulls and the storm-god (CAD Š/1 s.v. šagāmu): the Akkadian comic-book ROAR", "verb-derived", "lion", "The joke: a lion shouting the Akkadian word for ROAR."),
    ("cry_dog_akk", ["cry_dog_akk"], "Assyrian mastiff", "akk", "nabāḫ! nabāḫ!", "[[nab'a:x nab'a:x]]", "de", "nabāḫ", "[naˈbaːx]", "Bark! Bark!",
     "nabāḫu 'to bark' (CAD N/1 s.v. nabāḫu); ḫ = [x]", "verb-derived", "beast", "The ḫ is a throat-scrape: it IS the bark."),
    ("cry_onager", ["cry_onager"], "onager (wild ass)", "akk", "nagāg!", "[[nag'a:g@]]", "de", "nagāg", "[naˈɡaːɡ]", "Bray! (hee-haw)",
     "nagāgu 'to bray' (CAD N/1 s.v. nagāgu)", "verb-derived", "beast", "Stretch the long ā like a hee-haw."),
    ("cry_bull_akk", ["cry_bull_akk"], "lamassu (winged bull guardian)", "akk", "rīmu išgum!", "[[r'i:mu ?iSg'u:m]]", "de", "rīmu išgum", "[ˈriːmu ˈiʃɡum]", "The wild bull bellowed!",
     "rīmu 'wild bull'; šagāmu 'to roar/bellow' (CAD Š/1)", "composed", "giant", "Huge, slow, stone-throated."),
    ("arc_greet", ["talk_scribe"], "scribe of Ashurbanipal", "arc", "šlām lāk", "[[Sl'a:m l'a:k]]", "de", "šlām lāk", "[ʃlaːm laːk]", "Peace to you.",
     "Old/Imperial Aramaic letter greeting (šlm lk)", "attested", "npc", "The everyday tongue of Assyria's streets."),
    ("nar_work_gobekli", ["enter_work_gobekli"], "narrator", "en", 'Göbekli Tepe. Eleven and a half thousand years ago, hunters raised these pillars. Nobody knows what they called them.', None, "en-us", "", "", "", "", "narration", "narrator", "Introduces the work and its people (the only place their names are said)."),
    ("nar_work_jericho", ["enter_work_jericho"], "narrator", "en", 'Jericho. This tower is five thousand years older than the pyramids. Mind the stairs.', None, "en-us", "", "", "", "", "narration", "narrator", "Introduces the work and its people (the only place their names are said)."),
    ("nar_work_cashtal", ["enter_work_cashtal"], "narrator", "en", "Cashtal yn Ard, on the Isle of Man. The cairn is Neolithic. The Manx tongue came much later, but it is the islanders' own.", None, "en-us", "", "", "", "", "narration", "narrator", "Introduces the work and its people (the only place their names are said)."),
    ("nar_work_ur", ["enter_work_ur"], "narrator", "en", 'Ur of the Sumerians. Their language has no living relatives at all.', None, "en-us", "", "", "", "", "narration", "narrator", "Introduces the work and its people (the only place their names are said)."),
    ("nar_work_knossos", ["enter_work_knossos"], "narrator", "en", 'Knossos. The Minoans wrote in Linear A. We still cannot read a word of it.', None, "en-us", "", "", "", "", "narration", "narrator", "Introduces the work and its people (the only place their names are said)."),
    ("nar_work_chysauster", ["enter_work_chysauster"], "narrator", "en", 'Chysauster, in Cornwall. Courtyard houses, and a language that very nearly died.', None, "en-us", "", "", "", "", "narration", "narrator", "Introduces the work and its people (the only place their names are said)."),
    ("nar_work_kizil", ["enter_work_kizil"], "narrator", "en", 'The caves of Kizil. The Tocharians: the easternmost Indo-Europeans, with red hair and long swords.', None, "en-us", "", "", "", "", "narration", "narrator", "Introduces the work and its people (the only place their names are said)."),
    ("nar_work_khorsabad", ["enter_work_khorsabad"], "narrator", "en", 'Dur-Sharrukin, the palace of Sargon. The bulls at the gate have five legs. Count them.', None, "en-us", "", "", "", "", "narration", "narrator", "Introduces the work and its people (the only place their names are said)."),
    ("nar_work_nineveh", ["enter_work_nineveh"], "narrator", "en", 'Nineveh. The king is hunting, and so are the lions.', None, "en-us", "", "", "", "", "narration", "narrator", "Introduces the work and its people (the only place their names are said)."),
    ("nar_work_numantia", ["enter_work_numantia"], "narrator", "en", 'Numantia. Celtiberians, Iberians, and their Vascon neighbours, whose tongue became Basque. Rome is at the gate.', None, "en-us", "", "", "", "", "narration", "narrator", "Introduces the work and its people (the only place their names are said)."),
    ("nar_work_pergamon", ["enter_work_pergamon"], "narrator", "en", 'Pergamon. Mind the giants. Their legs bite.', None, "en-us", "", "", "", "", "narration", "narrator", "Introduces the work and its people (the only place their names are said)."),
    ("nar_work_babylon", ["enter_work_babylon"], "narrator", "en", 'Babylon. The Ishtar Gate. Every brick is blue, and every dragon is watching.', None, "en-us", "", "", "", "", "narration", "narrator", "Introduces the work and its people (the only place their names are said)."),
    ("nar_work_persepolis", ["enter_work_persepolis"], "narrator", "en", 'Persepolis. Persians in the palace, and Elamite scribes keeping the accounts.', None, "en-us", "", "", "", "", "narration", "narrator", "Introduces the work and its people (the only place their names are said)."),
    ("nar_work_cerveteri", ["enter_work_cerveteri"], "narrator", "en", 'Caere. The Etruscans built their tombs like houses. Knock first.', None, "en-us", "", "", "", "", "narration", "narrator", "Introduces the work and its people (the only place their names are said)."),
    ("nar_work_mausoleum", ["enter_work_mausoleum"], "narrator", "en", 'Halicarnassus. The tomb so famous that every tomb since is named after it.', None, "en-us", "", "", "", "", "narration", "narrator", "Introduces the work and its people (the only place their names are said)."),
    ("nar_work_parthenon", ["enter_work_parthenon"], "narrator", "en", 'Athens. The Parthenon, freshly painted. Do not touch the frieze.', None, "en-us", "", "", "", "", "narration", "narrator", "Introduces the work and its people (the only place their names are said)."),
    ("nar_work_bassae", ["enter_work_bassae"], "narrator", "en", "Bassae. Apollo's temple in the Arcadian hills, with centaurs indoors.", None, "en-us", "", "", "", "", "narration", "narrator", "Introduces the work and its people (the only place their names are said)."),
    ("nar_work_olympia", ["enter_work_olympia"], "narrator", "en", 'Olympia. Wipe your sandals.', None, "en-us", "", "", "", "", "narration", "narrator", "Introduces the work and its people (the only place their names are said)."),
    ("peo_darius", ["talk_persian"], "Persian courtier", "peo", "𐎠𐎭𐎶 𐎭𐎠𐎼𐎹𐎺𐎢𐏁 𐏋 𐎺𐏀𐎼𐎣", "[[?ad'am da:rajav'auS xSa:jaT'ija vazr'aka]]", "de", "adam Dārayavauš xšāyaθiya vazraka", "[aˈdam daːraˈjavauʃ xʃaːˈjaθija vazˈraka]", "I am Darius, the great king.", "Darius, Bisitun inscription DB §1", "attested", "npc", "Proud herald quoting the king."),
    ("opr_halt", ["opr_halt"], "Persian Immortal", "peo", "𐎭𐎼𐎢𐎥", "[[dr'auga dr'auga]]", "de", "drauga!", "[ˈdrauɡa]", "The Lie! (you are the Lie!)", "drauga, 'the Lie', the arch-enemy of Darius' inscriptions (DB §10, §54)", "verb-derived", "npc", "Shouted accusation."),
    ("elx_darius", ["talk_elamite_scribe"], "Elamite scribe", "elx", "u Dariyamauš sunki", "[[?u: dari:jam'auS s'unki]]", "de", "u Dariyamauš sunki", "[u dariˈjamauʃ ˈsunki]", "I, Darius, the king.", "Bisitun inscription, Elamite version §1", "attested", "npc", "Dry accountant reading the king's words."),
    ("elx_halmi", ["talk_elamite_scribe"], "Elamite scribe", "elx", "halmi!", "[[h'almi h'almi]]", "de", "halmi", "[ˈhalmi]", "Your sealed pass! (show me your halmi)", "halmi, the sealed travel authority of the Persepolis Fortification tablets", "composed", "npc", "Holds out a hand for your papers."),
    ("ett_tomb", ["talk_etruscan"], "Etruscan of Caere", "ett", "𐌄𐌂𐌀 𐌔𐌖𐌈𐌉", "[[?'eka s'utHi]]", "de", "eca suθi", "[ˈeka ˈsutʰi]", "This is the tomb.", "the tomb formula eca suθi (Etruscan funerary inscriptions)", "attested", "npc", "Hospitable host of a house for the dead."),
    ("ett_mi", ["talk_etruscan"], "Etruscan of Caere", "ett", "𐌌𐌉 𐌋𐌀𐌓𐌈𐌉𐌀", "[[m'i: l'artHia]]", "de", "mi Larθia", "[mi ˈlartʰia]", "I am Larthia's. (said by her silver)", "'speaking object' formula on the Regolini-Galassi tomb silver, found at Caere itself", "attested", "npc", "A playful voice: the object speaks."),
    ("ett_charun", ["ett_charun"], "Charun", "ett", "𐌙𐌀𐌓𐌖𐌍", "[[kH'arun]]", "de", "Charun", "[ˈkʰarun]", "Charun! (the hammer-bearer of the dead)", "the name χarun, painted beside him in Etruscan tombs", "attested", "giant", "Deep, slow, hollow."),
    ("akk_nebuchadnezzar", ["talk_chaldean"], "Chaldean priest", "akk-nb", "Nabû-kudurri-uṣur šar Bābili", "[[nab'u: kudurriuS'ur S'ar ba:bili]]", "de", "Nabû-kudurri-uṣur šar Bābili", "[naˈbuː kudurriuˈsˤur ˈʃar ˈbaːbili]", "Nebuchadnezzar, king of Babylon.", "the royal titulary stamped on the Ishtar Gate's own bricks", "attested", "npc", "Reads it off a brick, proudly."),
    ("xce_kar", ["talk_celtiberian"], "Celtiberian", "xce", "kar", "[[k'ar k'ar]]", "de", "kar", "[kar]", "A pact! (hospitality)", "kar on the bronze tesserae hospitales (Celtiberian guest-tokens)", "attested", "npc", "Offers a bronze token shaped like a hand."),
    ("xce_contrebia", ["talk_celtiberian"], "Celtiberian", "xce", "Kontebiaz Belaiskaz", "[[kont'ebiaz bel'aiskaz]]", "de", "Kontebiaz Belaiskaz", "[konˈtebiaz beˈlaiskaz]", "From Contrebia Belaisca!", "the town's name on the Botorrita bronzes and its coins (ablative -az)", "attested", "npc", "Where they're from, with pride."),
    ("xib_salir", ["talk_iberian"], "Iberian merchant", "xib", "salir", "[[s'alir s'alir]]", "eu", "salir", "[ˈsalir]", "Silver! (payment)", "salir on Iberian coins and lead letters; its meaning ('silver, money') is the usual reading, not certain", "dialect-reconstructed", "npc", "A trader's call. Iberian sounds a lot like Basque."),
    ("xaq_cison", ["talk_vascon"], "Vascon", "xaq", "Cison! Andere!", "Gison! Andere!", "eu", "cison, andere", "[ˈkison ˈandere]", "Man! Lady! (Aquitanian; Basque gizon, andre)", "Aquitanian name elements on Roman-era stones (Cison-, Andere-), the ancestors of Basque gizon and andre", "attested", "npc", "Their tongue outlived Rome: say it like a living word."),
    ("xaq_kaixo", ["talk_vascon"], "Vascon", "xaq", "Kaixo!", "Kaixo!", "eu", "kaixo", "[kaiʃo]", "Hello! (modern Basque)", "modern Basque greeting: the language's living voice (anachronism, on purpose)", "narration", "npc", "Cheerful, a wink across two thousand years."),
    ("lat_halt", ["lat_halt"], "Roman legionary", "lat", "Consiste!", "consiste!", "la", "consiste", "[konˈsiste]", "Halt!", "Latin imperative of consistere", "attested", "npc", "Barked order. Scipio's siege, 133 BCE."),
    ("aad_lat_attack", ["aad_lat_attack"], "Roman legionary", "lat", "attack", None, None, "", "", "Attack.", "0 A.D. file civ_male_attack_1.ogg. The words were not published; the filename is the meaning. CC BY-SA 3.0, Wildfire Games, https://www.wildfiregames.com/", "filename", "npc", "The first stone he throws. The halt he already shouted stays Consiste."),
    ("aad_peo_attack", ["aad_peo_attack"], "Persian Immortal", "peo", "attack", None, None, "", "", "Attack.", "0 A.D. file civ_male_attack_1.ogg (Persian). The filename is the meaning. CC BY-SA 3.0, Wildfire Games.", "filename", "npc", "The first arrow, in the palace."),
    ("aad_peo_war", ["aad_peo_war"], "Persian archer", "peo", "to war", None, None, "", "", "To war.", "0 A.D. file civ_male_to_war_1.ogg. The filename is the meaning. CC BY-SA 3.0, Wildfire Games.", "filename", "npc", "The Great King's men on the march, the first arrow."),
    ("aad_grc_f_attack", ["aad_grc_f_attack"], "Amazon", "grc-att", "attack", None, None, "", "", "Attack.", "0 A.D. Greek female civ voice, civ_female_attack_1.ogg. Modern pronunciation. The filename is the meaning. CC BY-SA 3.0, Wildfire Games.", "filename", "npc", "The first arrow. Modern Greek, said so."),
    ("aad_grc_coming", ["aad_grc_coming"], "hoplite", "grc-att", "I'm coming", None, None, "", "", "I'm coming.", "0 A.D. file civ_male_Imcoming_1.ogg. The filename is the meaning. CC BY-SA 3.0, Wildfire Games.", "filename", "npc", "A comrade's first blow. The war-cry eleleu still wakes him."),
    ("aad_grc_yes", ["aad_grc_yes"], "hoplite", "grc-att", "yes", None, None, "", "", "Yes.", "0 A.D. file civ_male_yes_1.ogg. The filename is the meaning. CC BY-SA 3.0, Wildfire Games.", "filename", "npc", "Once, on the stadium lane."),
    ("aad_npt_lord", ["aad_npt_lord"], "Kushite envoy", "npt", "my lord", None, None, "", "", "My lord.", "0 A.D. Napatan file civ_male_my_lord_01.ogg. No work is Kushite; he stands in the Apadana, where the east stair shows Kush bringing tribute. The filename is the meaning. CC BY-SA 3.0, Wildfire Games.", "filename", "npc", "Once, indoors at Persepolis."),
    ("kw_dew", ["talk_cornish_farmer"], "Cornish farmer", "kw", "Dew genes!", "[[d'Eu g'En@s]]", "de", "Dew genes", "[deu ˈɡenəs]", "God be with you!", "Middle Cornish leave-taking (Pascon agan Arluth, c. 1400; the medieval dramas)", "attested", "npc", "Warm. A language that nearly died, then came back."),
    ("kw_bleit", ["talk_cornish_farmer"], "Cornish farmer", "kw", "Bleit!", "[[bl'eit]]", "de", "bleit", "[bleit]", "Wolf! (look out)", "Old Cornish bleit 'wolf', Vocabularium Cornicum (c. 1100)", "attested", "npc", "A warning shouted across the fields."),
    ("gv_moghrey", ["talk_manx_fisher"], "Manx islander", "gv", "Moghrey mie!", "[[m'O:r@ m'aI]]", "de", "Moghrey mie", "[ˈmɔːrə mai]", "Good morning!", "Manx Gaelic (Cregeen's Dictionary, 1835)", "attested", "npc", "Fisherman's greeting from a much later island."),
    ("gv_traa", ["talk_manx_fisher"], "Manx islander", "gv", "Traa dy liooar.", "[[tr'e: d@ lj'u:@r]]", "de", "traa dy liooar", "[treː də ˈljuːər]", "Time enough. (no hurry)", "the Manx proverb 'traa dy liooar'", "attested", "npc", "Unhurried, amused."),
    ("txb_walo", ["talk_tocharian_knight"], "Tocharian knight", "txb", "walo Swarnatepe", "[[w'alo swarnat'epe]]", "de", "walo Swarnatepe", "[ˈwalo swarnaˈtepe]", "(I serve) King Suvarṇadeva!", "walo 'king' and the Kuchean king Swarnatepe, named in Tocharian B documents (7th c.)", "composed", "npc", "A knight in the long coat of the Kizil donor paintings."),
    ("txb_kartse", ["talk_tocharian_knight"], "Tocharian knight", "txb", "kartse!", "[[k'@rtse]]", "de", "kartse", "[ˈkərtse]", "Good!", "Tocharian B kartse 'good'", "attested", "npc", ""),
    ("xto_buddha", ["talk_tocharian_monk"], "Tocharian monk", "xto", "pättāñkät", "[[p@tt'a:Nk@t]]", "de", "pättāñkät", "[pəˈtːaːɲkət]", "The Buddha (literally 'Buddha-god').", "Tocharian A pättāñkät (the Maitreyasamiti-Nāṭaka manuscripts)", "attested", "npc", "Quiet, reverent."),
    ("omn_asasarame", ["talk_priestess"], "Minoan priestess", "omn", "𐘀𐘒𐘒𐘞𐘌", "[[?a:sasa:r'ame]]", "de", "a-sa-sa-ra-me", "[asasaˈrame]", "(a word of the libation prayer: meaning unknown)", "the Linear A libation formula on stone offering tables", "attested", "npc", "Sung. Nobody alive knows what it means."),
    ("omn_kuro", ["talk_priestess"], "Minoan priestess", "omn", "𐘅𐘞", "[[k'uro]]", "de", "ku-ro", "[ˈkuro]", "Total! (it sits where sums go)", "Linear A ku-ro, read as 'total' from its place in accounts", "dialect-reconstructed", "npc", "She counts your treasure."),
    ("sux_silim", ["talk_sumerian_musician"], "Sumerian musician", "sux", "𒁲𒈠", "[[s'ilim m'a]]", "de", "silim-ma", "[siˈlimma]", "Be well! (greeting)", "Sumerian silim 'health, well-being', the greeting of letters", "attested", "npc", "Plucks the bull lyre between words."),
    ("sux_urmah", ["talk_sumerian_musician"], "Sumerian musician", "sux", "𒌨𒈤", "[[?'ur max]]", "de", "ur-maḫ", "[ur max]", "Lion! (literally 'great dog')", "Sumerian ur-maḫ 'lion'", "attested", "npc", "A warning, half laughing."),
    ("cry_amazon", ["cry_amazon"], "Amazon", "grc-att", "ἀλαλαί", "ἀλαλαί", "grc", "alalaí", "[a.la.lái̯]", "(the battle-cry)", "Aristophanes, Birds 953 (the Greek war-cry)", "attested", "bird", "High and fierce."),
    ("grc_athenian", ["talk_athenian"], "Athenian", "grc-att", "γλαῦκ᾽ εἰς Ἀθήνας", "γλαῦκ εἰς Ἀθήνας", "grc", "glaûk' eis Athḗnas", "[ɡlâu̯k eːs atʰɛ̌ːnaːs]", "An owl to Athens! (coals to Newcastle)", "the proverb, Aristophanes, Birds 301", "attested", "npc", "Dry Athenian wit."),
    ("grc_arcadian", ["talk_arcadian"], "Arcadian shepherd", "grc-att", "Ἄπολλον Ἐπικούριε", "Ἄπολλον Ἐπικούριε", "grc", "Ápollon Epikoúrie", "[á.pol.lon e.pi.kóː.ri.e]", "Apollo the Helper!", "the temple's own epithet (Pausanias 8.41.7-9)", "attested", "npc", ""),
    ("grc_carian", ["talk_carian"], "Carian", "grc-att", "Μαύσωλλος", "Μαύσωλλος", "grc", "Maúsōllos", "[máu̯.sɔːl.los]", "Mausolus! (the king whose tomb this is)", "Mausolus of Caria (r. 377-353 BCE); Carian itself is only partly read", "attested", "npc", "Says the name as if it explains everything."),
    ("none_hunter", ["talk_hunter", "talk_hunter_child"], "hunter of the hills", "none", "(a two-tone whistle)", None, None, "", "", "(a hunting call)", "no language of the Pre-Pottery Neolithic survives", "narration", "npc", "Whistle through the fingers, then a hum."),
    ("none_townsman", ["talk_townsman"], "townsman of Jericho", "none", "(a whistle and a hum)", None, None, "", "", "(a greeting call)", "no language of the Pre-Pottery Neolithic survives", "narration", "npc", "Friendly; the oldest town on earth."),
    ("nar_omen_thunder", ["omen_thunder"], "narrator", "en", "Zeus is in a mood. Everything that bites is running.", None, "en-us", "", "", "", "", "narration", "narrator", "An omen: say it like a weather report from Olympus."),
    ("grc_bronta", ["omen_thunder"], "chorus", "grc-att", "Ζεὺς βροντᾷ", "Ζεὺς βροντᾷ", "grc", "Zeùs brontâi", "[zdêu̯s bron.tâːi̯]", "Zeus thunders!", "composed from βροντάω 'to thunder' (Iliad 8.133 ἐβρόντησε)", "composed", "chorus", "The crowd, awed."),
    ("nar_omen_eclipse", ["omen_eclipse"], "narrator", "en", "An eclipse. The beasts wake in the dark.", None, "en-us", "", "", "", "", "narration", "narrator", "Hushed."),
    ("nar_omen_truce", ["omen_truce"], "narrator", "en", "Ekecheiria! The Olympic truce. Nobody fights.", None, "en-us", "", "", "", "", "narration", "narrator", "Officious; a herald's proclamation."),
    ("grc_ekecheiria", ["omen_truce"], "herald", "grc-att", "ἐκεχειρία", "ἐκεχειρία", "grc", "ekekheiría", "[e.ke.kʰeː.rí.aː]", "The truce! (literally, a holding of hands)", "Thucydides 5.49: the Olympic truce of 420 BCE, and the Spartans fined for breaking it", "attested", "npc", "Ringing, from the judges' stand."),
    ("nar_medal", ["medal"], "narrator", "en", "A whole work cleared. Have a medal.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_drum", ["drum"], "narrator", "en", "Incoming column!", None, "en-us", "", "", "", "", "narration", "narrator", "Cartoon alarm."),
    ("nar_pit", ["pit_fall"], "narrator", "en", "Mind the matting.", None, "en-us", "", "", "", "", "narration", "narrator", "Too late, and amused."),
    # ── v0.95 THE ARCADE LAYER (live/src/arcade.js, docs/INSPIRATIONS.md): heroes, hunger, the Gorgon, the realms ──
    ("grc_hero_heracles", ["hero_heracles"], "narrator", "grc-att", "Ἡρακλῆς", "Ἡρακλῆς", "grc", "Hēraklês", "[hɛː.rak.lɛ̂ːs]", "Heracles!", "the hero's name", "attested", "narrator", "Announced, like a herald at the games."),
    ("grc_hero_penthesilea", ["hero_penthesilea"], "narrator", "grc-att", "Πενθεσίλεια", "Πενθεσίλεια", "grc", "Penthesíleia", "[pen.tʰe.sí.lej.ja]", "Penthesilea, queen of the Amazons!", "the heroine's name (Aethiopis; the Mausoleum's Amazon frieze)", "attested", "narrator", "Announced."),
    ("grc_hero_medea", ["hero_medea"], "narrator", "grc-att", "Μήδεια", "Μήδεια", "grc", "Mḗdeia", "[mɛ̌ː.dej.ja]", "Medea!", "the sorceress's name (Euripides; Apollonius)", "attested", "narrator", "Announced, a little warily."),
    ("grc_hero_atalanta", ["hero_atalanta"], "narrator", "grc-att", "Ἀταλάντη", "Ἀταλάντη", "grc", "Atalántē", "[a.ta.lán.tɛː]", "Atalanta!", "the huntress's name (Calydonian boar)", "attested", "narrator", "Announced."),
    ("grc_peino", ["hungry_heracles", "hungry_penthesilea", "hungry_medea", "hungry_atalanta"], "hero", "grc-att", "πεινῶ, πεινῶ", "πεινῶ πεινῶ", "grc", "peinô, peinô", "[peː.nɔ̂ː peː.nɔ̂ː]", "I'm starving, starving!", "πεινάω, 'to be hungry' (the comic Heracles' complaint)", "attested", "npc", "Plaintive."),
    ("nar_hungry_heracles", ["hungry_heracles"], "narrator", "en", "Heracles is hungry. Heracles is always hungry.", None, "en-us", "", "", "", "Aristophanes, Frogs: the glutton Heracles", "narration", "narrator", "Long-suffering."),
    ("nar_hungry_penthesilea", ["hungry_penthesilea"], "narrator", "en", "The Amazon queen needs food. Soon.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_hungry_medea", ["hungry_medea"], "narrator", "en", "Medea could do with a bite. Of food, Medea.", None, "en-us", "", "", "", "", "narration", "narrator", "Nervous."),
    ("nar_hungry_atalanta", ["hungry_atalanta"], "narrator", "en", "Atalanta has run on an empty stomach long enough.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_eat", ["eat"], "narrator", "en", "Much better.", None, "en-us", "", "", "", "", "narration", "narrator", "Satisfied."),
    ("grc_oxos", ["sour_wine"], "hero", "grc-att", "ὄξος!", "ὄξος", "grc", "óxos!", "[ók.sos]", "Vinegar!", "ὄξος, soured wine", "attested", "npc", "Spitting it out."),
    ("grc_idou_gorgo", ["gorgon"], "hero", "grc-att", "ἰδοὺ ἡ Γοργώ", "ἰδοὺ ἡ Γοργώ", "grc", "idoù hē Gorgṓ", "[i.dǔː hɛː ɡor.ɡɔ̌ː]", "Behold, the Gorgon!", "composed: ἰδού 'behold' + Γοργώ (Iliad 5.741)", "composed", "npc", "Holding it high."),
    ("nar_gorgon_get", ["gorgon_get"], "narrator", "en", "A Gorgon's head. Mind where you point it.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_wrestle", ["wrestle"], "narrator", "en", "Heracles wrestles Death. Euripides wrote this one.", None, "en-us", "", "", "", "Euripides, Alcestis", "narration", "narrator", "Ringside."),
    ("nar_thanatos_down", ["thanatos_down"], "narrator", "en", "Death is beaten. For now.", None, "en-us", "", "", "", "", "narration", "narrator", "Awed."),
    ("nar_thanatos_leaves", ["thanatos_leaves"], "narrator", "en", "Death has had his fill. He'll be back.", None, "en-us", "", "", "", "", "narration", "narrator", "Ominous."),
    ("nar_lair_down", ["lair_down"], "narrator", "en", "The dragon's teeth, pulled.", None, "en-us", "", "", "", "Ovid, Metamorphoses 3: Cadmus", "narration", "narrator", ""),
    ("nar_amulet_gyges", ["amulet_gyges"], "narrator", "en", "The ring of Gyges. They can't see you.", None, "en-us", "", "", "", "Plato, Republic 2.359d", "narration", "narrator", "Whispered."),
    ("nar_amulet_lion", ["amulet_lion"], "narrator", "en", "The Nemean lion's skin. Nothing gets through.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_amulet_mirror", ["amulet_mirror"], "narrator", "en", "Perseus' shield. Turn it on them.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_amulet_aegis", ["amulet_aegis"], "narrator", "en", "Athena's aegis. They'll run.", None, "en-us", "", "", "", "Iliad 15.229", "narration", "narrator", ""),
    ("grc_elaune", ["chariot"], "hero", "grc-att", "ἔλαυνε!", "ἔλαυνε", "grc", "élaune!", "[é.lau̯.ne]", "Drive!", "ἐλαύνω, to drive a chariot (Iliad passim)", "attested", "npc", "Snapping the reins."),
    ("nar_horses_tired", ["horses_tired"], "narrator", "en", "The horses are blown. Find water.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_chariot_wreck", ["chariot_wreck"], "narrator", "en", "Off the chariot! Off!", None, "en-us", "", "", "", "", "narration", "narrator", "Alarmed."),
    ("nar_weapon_delium", ["weapon_delium"], "narrator", "en", "The fire-tube of Delium. Thucydides, book four.", None, "en-us", "", "", "", "Thucydides 4.100", "narration", "narrator", "Scholarly glee."),
    ("nar_piece", ["piece"], "narrator", "en", "A piece of the Cyclopes' thunderbolt.", None, "en-us", "", "", "", "Hesiod, Theogony 139-146", "narration", "narrator", ""),
    ("grc_keraunos", ["cyclopes"], "chorus", "grc-att", "κεραυνός!", "κεραυνός", "grc", "keraunós!", "[ke.rau̯.nós]", "The thunderbolt!", "Hesiod, Theogony 141", "attested", "chorus", "Thunderous."),
    ("nar_cyclopes", ["cyclopes"], "narrator", "en", "The thunderbolt is whole. The Cyclopes made this one for Zeus.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_cyclopes_gone", ["cyclopes_gone"], "narrator", "en", "And the pieces scatter again.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("grc_pankration", ["kick"], "hero", "grc-att", "παγκράτιον!", "παγκράτιον", "grc", "pankrátion!", "[paŋ.krá.ti.on]", "Pankration!", "the Olympic all-in fight (from 648 BCE)", "attested", "npc", "A grunt."),
    ("grc_eleutheros", ["captive_freed"], "comrade", "grc-att", "ἐλεύθερος!", "ἐλεύθερος", "grc", "eleútheros!", "[e.léu̯.tʰe.ros]", "Free!", "ἐλεύθερος", "attested", "npc", "Overjoyed."),
    ("nar_captive_freed", ["captive_freed"], "narrator", "en", "A comrade, free. He's with you now.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_theseus_freed", ["theseus_freed"], "narrator", "en", "Theseus, off the chair of forgetfulness. Heracles did the same.", None, "en-us", "", "", "", "Apollodorus 2.5.12", "narration", "narrator", ""),
    ("grc_peprata", ["sold"], "merchant", "grc-att", "πέπραται", "πέπραται", "grc", "péprātai", "[pé.praː.tai̯]", "Sold!", "πιπράσκω, perfect passive", "attested", "npc", "Merchant's bark."),
    ("nar_no_coin", ["no_coin"], "narrator", "en", "Owls, not promises. You need more coin.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_need_key", ["need_key"], "narrator", "en", "Locked. A bronze key opens it.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("grc_kleptes", ["thief"], "hero", "grc-att", "κλέπτης!", "κλέπτης", "grc", "kléptēs!", "[klép.tɛːs]", "Thief!", "κλέπτης", "attested", "npc", "Shouted after it."),
    ("nar_pig", ["pig"], "narrator", "en", "Circe's cup. Oink.", None, "en-us", "", "", "", "Odyssey 10.237-240", "narration", "narrator", "Trying not to laugh."),
    ("nar_pig_gone", ["pig_gone"], "narrator", "en", "You again. Good.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("grc_moly", ["moly", "talk_hermes"], "Hermes", "grc-att", "μῶλυ", "μῶλυ", "grc", "mōly", "[mɔ̂ː.ly]", "Moly.", "Odyssey 10.305: the herb Hermes gave Odysseus against Circe", "attested", "npc", "Holding out the herb."),
    ("nar_moly_saves", ["moly_saves"], "narrator", "en", "The moly holds. Circe's cup does nothing.", None, "en-us", "", "", "", "", "narration", "narrator", "Smug."),
    ("nar_wings_get", ["wings_get"], "narrator", "en", "Daedalus' wings. Wax and feathers. X to fly.", None, "en-us", "", "", "", "Ovid, Metamorphoses 8.183-235", "narration", "narrator", ""),
    ("lat_inter_utrumque", ["fly"], "Daedalus", "lat", "inter utrumque vola", "inter utrumque vola", "la", "inter utrumque vola", "[ˈɪn.tɛr ʊˈtrʊŋ.kʷɛ ˈwɔ.la]", "Fly between the two (the sea and the sun)!", "Ovid, Metamorphoses 8.206", "attested", "npc", "A father's warning."),
    ("nar_too_high", ["too_high"], "narrator", "en", "Too near the sun!", None, "en-us", "", "", "", "", "narration", "narrator", "Alarmed."),
    ("nar_wax_melts", ["wax_melts"], "narrator", "en", "The wax is melting!", None, "en-us", "", "", "", "", "narration", "narrator", "Panicked."),
    ("nar_fall", ["fall"], "narrator", "en", "That's a long way down.", None, "en-us", "", "", "", "", "narration", "narrator", "Wincing."),
    ("nar_stone_gaze", ["stone_gaze"], "narrator", "en", "Don't look at her!", None, "en-us", "", "", "", "", "narration", "narrator", "Urgent."),
    ("nar_medusa_reflect", ["medusa_reflect"], "narrator", "en", "Her own gaze, turned back on her.", None, "en-us", "", "", "", "Ovid, Metamorphoses 4.782", "narration", "narrator", ""),
    ("nar_chimera_fire", ["chimera_fire"], "narrator", "en", "Fire! The Chimera breathes it.", None, "en-us", "", "", "", "Iliad 6.181-182", "narration", "narrator", ""),
    ("grc_thalatta", ["thalatta"], "the Ten Thousand", "grc-att", "θάλαττα θάλαττα", "θάλαττα θάλαττα", "grc", "thálatta thálatta", "[tʰá.lat.ta tʰá.lat.ta]", "The sea! The sea!", "Xenophon, Anabasis 4.7.24", "attested", "chorus", "A great shout from the ridge."),
    ("nar_thalatta", ["thalatta"], "narrator", "en", "The sea. The march is over.", None, "en-us", "", "", "", "", "narration", "narrator", "Moved."),
    ("nar_upgrade", ["upgrade"], "narrator", "en", "Stronger.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_enter_hades", ["enter_work_hades"], "narrator", "en", "The house of Hades. Mind the Styx, and the one who takes breath.", None, "en-us", "", "", "", "", "narration", "narrator", "Hushed."),
    ("nar_enter_anabasis", ["enter_work_anabasis"], "narrator", "en", "The march of the Ten Thousand. Head south, for the sea.", None, "en-us", "", "", "", "Xenophon, Anabasis", "narration", "narrator", ""),
    ("nar_enter_olympus", ["enter_work_olympus"], "narrator", "en", "Olympus. Climb, and don't look down.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("grc_dyobolo", ["talk_charon"], "Charon", "grc-att", "δύ' ὀβολώ", "δύ ὀβολώ", "grc", "dý' obolṓ", "[dý o.bo.lɔ̌ː]", "Two obols.", "Aristophanes, Frogs 140: Charon's fare", "attested", "npc", "A bored ferryman."),
    ("grc_epi_thalattan", ["talk_xenophon"], "Xenophon", "grc-att", "ἐπὶ θάλατταν", "ἐπὶ θάλατταν", "grc", "epì thálattan", "[e.pí tʰá.lat.tan]", "To the sea!", "composed (Anabasis' march to the sea)", "composed", "npc", "Pointing south."),
    ("grc_tetrigyiai", ["cry_shade"], "the shades", "grc-att", "τετριγυῖαι", "τετριγυῖαι", "grc", "tetrigyîai", "[te.tri.ɡyî.ai̯]", "(they gibber, like bats)", "Odyssey 24.5-9", "attested", "beast", "Thin and squeaking."),
    ("cry_shade", ["cry_shade"], "the shades", "grc-att", "τρίζουσι", "τρίζουσι", "grc", "trízousi", "[trí.zdou̯.si]", "(they squeak)", "Odyssey 24.5: τρίζουσαι", "attested", "beast", "Squeaking."),
    ("cry_satyr", ["cry_satyr"], "satyr", "grc-att", "εὐοῖ!", "εὐοῖ", "grc", "euoî!", "[eu̯.oî]", "Euoi! (the Bacchic cry)", "Euripides, Bacchae 141", "attested", "npc", "Drunken glee."),
    ("cry_circe", ["cry_circe"], "Circe", "grc-att", "ἔρχεο νῦν συφεόνδε", "ἔρχεο νῦν συφεόνδε", "grc", "érkheo nŷn sypheónde", "[ér.kʰe.o nŷːn sy.pʰe.ón.de]", "Off to the sty with you now!", "Odyssey 10.320", "attested", "npc", "Sweet, and wicked."),
    ("cry_hoplite", ["cry_hoplite"], "hoplite", "grc-att", "ἐλελεῦ", "ἐλελεῦ", "grc", "eleleû", "[e.le.lêu̯]", "Eleleu! (the war cry)", "Aristophanes, Birds 364", "attested", "npc", "A charge."),
    # v1.00 the deferred cues. Narrator only: the glass stays wordless, and these lines say what the picture means.
    ("nar_eris", ["eris"], "narrator", "en", "The apple of Eris. Everything wants it, and the score doubles.", None, "en-us", "", "", "", "the Judgement of Paris", "narration", "narrator", "A warning, and a dare."),
    ("nar_eris_gone", ["eris_gone"], "narrator", "en", "The apple's spell fades.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_klepsydra", ["klepsydra"], "narrator", "en", "The water clock is running. Gather the owls before it empties.", None, "en-us", "", "", "", "the Athenian law-court klepsydra", "narration", "narrator", ""),
    ("nar_klepsydra_out", ["klepsydra_out"], "narrator", "en", "The water is gone.", None, "en-us", "", "", "", "", "narration", "narrator", "Final."),
    ("nar_net", ["net"], "narrator", "en", "The net of the Fates. You are held.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_chains", ["chains"], "narrator", "en", "Hephaestus' chains. Kick them apart.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    # v1.10 the Copper Complaint (UET 5, 81 = CDLI P414985, Ur c. 1750 BCE; the whole letter is docs/EA_NASIR.md).
    # Narrator tells it in English because the glass stays wordless; the two shades also greet in Akkadian.
    ("nar_copper_pitch", ["copper_pitch"], "narrator", "en", "Ea-nasir, the copper merchant of Ur, makes you a promise thirty-seven centuries old: I will give fine quality copper ingots, he says. Fine quality.", None, "en-us", "", "", "", "UET 5, 81 obverse 4-6", "narration", "narrator", "Warm salesmanship."),
    ("nar_copper_bad", ["copper_bad"], "narrator", "en", "These ingots are not fine. Take them or go away, says Ea-nasir. Somewhere across the rings, a man named Nanni is reaching for a clay tablet.", None, "en-us", "", "", "", "UET 5, 81 obverse 8-11", "narration", "narrator", ""),
    ("nar_copper_tablet", ["copper_tablet"], "narrator", "en", "The sealed tablet from the temple of Shamash. It says what was paid to the palace, on Ea-nasir's behalf, in full.", None, "en-us", "", "", "", "UET 5, 81 reverse 25-26", "narration", "narrator", ""),
    ("nar_copper_nanni1", ["copper_nanni1"], "narrator", "en", "Tell Ea-nasir, says Nanni. When you came, you said to me: I will give fine quality copper ingots. You left having said this, but you did not do so. You put ingots that were not good before my messenger, and said: if you want to take them, take them; if you do not want to take them, go away.", None, "en-us", "", "", "", "UET 5, 81 obverse 1-11 (our translation)", "narration", "narrator", "Quoting, with rising heat."),
    ("nar_copper_bag", ["copper_bag"], "narrator", "en", "Nanni's money-bag, withheld in enemy territory. Every beast between here and Babylon can smell the silver.", None, "en-us", "", "", "", "UET 5, 81 reverse 27-29", "narration", "narrator", ""),
    ("nar_copper_nanni3", ["copper_nanni3"], "narrator", "en", "What do you take me for, that you treat me with such contempt? I sent messengers, gentlemen like ourselves, and twice you sent them back empty-handed through enemy territory. I paid the palace eighteen talents of copper for you, and you held back my money-bag. It is now up to you to return it in full.", None, "en-us", "", "", "", "UET 5, 81 obverse 12-18, reverse 22-29 (our translation)", "narration", "narrator", "Full indignation."),
    ("nar_copper_choose", ["copper_choose"], "narrator", "en", "From now on, choose the ingots one by one, here in the forecourt. And mind: you hold the right of rejection.", None, "en-us", "", "", "", "UET 5, 81 reverse 30-34", "narration", "narrator", ""),
    ("nar_copper_good", ["copper_good"], "narrator", "en", "Fine quality. This one rings true.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_copper_reject", ["copper_reject"], "narrator", "en", "Not fine. Rejected, as is your right.", None, "en-us", "", "", "", "UET 5, 81 reverse 30-34", "narration", "narrator", "Flat."),
    ("nar_copper_carry", ["copper_carry"], "narrator", "en", "Five fine ingots, chosen one by one. Now carry them to Nanni, through enemy territory, and do not come back empty-handed.", None, "en-us", "", "", "", "UET 5, 81 obverse 14-16, inverted at last", "narration", "narrator", ""),
    ("nar_copper_done", ["copper_done"], "narrator", "en", "Take note, says Nanni, that from now on I will accept no copper that is not of fine quality. The oldest complaint in the world is settled, thirty-seven centuries late, and the points, all ten thousand eight hundred of them, are yours.", None, "en-us", "", "", "", "UET 5, 81 reverse 30-34 (our translation)", "narration", "narrator", "Triumph, deadpan."),
    ("akk_eanasir_hint", ["talk_ea_nasir"], "Ea-nasir of Ur (a shade)", "akk", "uruda ebbutim anaddin", "[[ur'uda ebbu:tim an'addin]]", "de", "uruda ebbutim anaddin", "[uˈruda ebˈbuːtim aˈnaddin]", "Fine quality copper, I will give!",
     "the promise itself, UET 5, 81 obverse 6: (uruda) eb-bu-tim a-na-ad-di-in", "attested", "npc", "Oily merchant's welcome."),
    ("akk_nanni_hint", ["talk_nanni"], "Nanni (a shade)", "akk", "anamini taššanni", "[[ana m'ini: taSS'anni]]", "de", "anamini taššanni", "[anaˈmiːni taʃˈʃanni]", "What do you take me for?",
     "the complaint's most quoted line, UET 5, 81 obverse 12: a-na mi-ni-im ta-asz-sza-an-ni", "attested", "npc", "Smouldering."),
    ("nar_chains_break", ["chains_break"], "narrator", "en", "The chains give.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_thread", ["thread"], "narrator", "en", "Ariadne's thread. Follow the gold beads.", None, "en-us", "", "", "", "the labyrinth of Knossos", "narration", "narrator", ""),
    ("nar_spring", ["spring"], "narrator", "en", "Asclepius' spring. Drink.", None, "en-us", "", "", "", "", "narration", "narrator", "Gentle."),
    ("nar_wager", ["wager"], "narrator", "en", "The tripod takes your owls. The hunt grows harder, and richer.", None, "en-us", "", "", "", "the tripod at Delphi", "narration", "narrator", ""),
    ("nar_wager_done", ["wager_done"], "narrator", "en", "The flame on the tripod goes out.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_idol", ["idol"], "narrator", "en", "A work, for the gallery.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_gallery", ["gallery"], "narrator", "en", "The gallery is complete.", None, "en-us", "", "", "", "", "narration", "narrator", "Proud."),
    ("nar_bless_spread", ["bless_spread"], "narrator", "en", "The arrows fan.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_bless_homing", ["bless_homing"], "narrator", "en", "The arrows bend toward what they hate.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_weapon_apollo", ["weapon_apollo"], "narrator", "en", "Apollo's arrows of light.", None, "en-us", "", "", "", "the temple at Bassae", "narration", "narrator", ""),
    ("nar_pegasus", ["pegasus"], "narrator", "en", "Pegasus. Look up to climb. Look down to come to earth.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_pegasus_tired", ["pegasus_tired"], "narrator", "en", "The horse is spent.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_contest", ["contest"], "narrator", "en", "The water-clock contest. One jar, and then the run ends.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_wall_fall", ["wall_fall"], "narrator", "en", "The wall is falling.", None, "en-us", "", "", "", "", "narration", "narrator", "Sharp."),
    # v1.25 the veiled course. Pictures and these lines. No names of other games, and no words on the glass.
    ("grc_guide_door", ["talk_guide"], "guide", "grc-att", "ἴδε τὴν θύραν τὴν σκοτεινήν.", "ἴδε τὴν θύραν τὴν σκοτεινήν.", "grc", "íde tḕn thýran tḕn skoteinḗn", "[í.de tɛ̀ːn tʰý.ran tɛ̀ːn sko.tei̯.nɛ̌ːn]", "Look at the dark door.", "composed, for the east door a person opens", "composed", "npc", "Points east, at the wall."),
    ("nar_glass", ["glass"], "narrator", "en", "A person lends you a glass. The dark door in the east wall will know you, and the wax tablet shows who is friendly.", None, "en-us", "", "", "", "", "narration", "narrator", "Quiet, as if handing something over."),
    ("nar_scry", ["scry"], "narrator", "en", "The scry. Cracks, rings and twin mouths show through the fog, and the mouths wake.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_plan", ["plan"], "narrator", "en", "The plan of a place you have entered. The tablet keeps the whole of it.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_hook_get", ["hook_get"], "narrator", "en", "A boat-hook. Face a pale ring across a gap, and press E.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_hook_go", ["hook_go"], "narrator", "en", "Across.", None, "en-us", "", "", "", "", "narration", "narrator", "Short."),
    ("nar_veil_dark", ["veil_dark"], "narrator", "en", "That door stays dark until a person lends you a glass.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_veil_pitch", ["veil_pitch"], "narrator", "en", "Pitch. The fire-tube eats this crack.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_veil_diskos", ["veil_diskos"], "narrator", "en", "A plaster crack. Throw the diskos.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_veil_bolt", ["veil_bolt"], "narrator", "en", "The thunderbolt breaks this one.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_veil_sprint", ["veil_sprint"], "narrator", "en", "A loose block. Run at it.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_veil_shot", ["veil_shot"], "narrator", "en", "Shoot the brazier. The crack hears the shot.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_ring_seen", ["ring_seen"], "narrator", "en", "The tablet remembers this ring.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_mouth", ["mouth"], "narrator", "en", "Two mouths, one passage. You keep a little of your speed.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_weapon_diskos", ["weapon_diskos"], "narrator", "en", "The diskos. It glances once off the stone.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("br_feet", ["br_feet"], "officer", "en-rp", "The feet. W, A, S and D walk the corridor. Shift runs.", None, "en-gb-x-rp", "", "", "", "", "narration", "officer", ""),
    ("br_eye", ["br_eye"], "officer", "en-rp", "The eye. The mouse looks. The arrow keys turn.", None, "en-gb-x-rp", "", "", "", "", "narration", "officer", ""),
    ("br_hand", ["br_hand"], "officer", "en-rp", "The hand. E takes up what lies before you, and uses the thing you carry.", None, "en-gb-x-rp", "", "", "", "", "narration", "officer", ""),
    ("br_sling", ["br_sling"], "officer", "en-rp", "The sling. A tap throws. Hold the shot and it hits harder.", None, "en-gb-x-rp", "", "", "", "", "narration", "officer", ""),
    ("br_shield", ["br_shield"], "officer", "en-rp", "The shield. Hold the right mouse button, or B, and the blows glance.", None, "en-gb-x-rp", "", "", "", "", "narration", "officer", ""),
    ("br_lamp", ["br_lamp"], "officer", "en-rp", "The lamp. L raises it indoors. Oil burns while it is raised.", None, "en-gb-x-rp", "", "", "", "", "narration", "officer", ""),
    ("br_map", ["br_map"], "officer", "en-rp", "The wax tablet. M opens it. What you have walked is drawn there.", None, "en-gb-x-rp", "", "", "", "", "narration", "officer", ""),
    ("br_rebus", ["br_rebus"], "officer", "en-rp", "A locked door shows pictures. Read them from left to right, and press E in that order.", None, "en-gb-x-rp", "", "", "", "", "narration", "officer", ""),
    ("br_sun", ["br_sun"], "officer", "en-rp", "The sun sandals. The pale one is wide: stand on it and look up. The three hard ones must be taken in order, one, then two, then three.", None, "en-gb-x-rp", "", "", "", "", "narration", "officer", ""),
    ("br_mask", ["br_mask"], "officer", "en-rp", "The turning head. The slow one only drags your feet. The quick one freezes you unless the shield is up. Stand on the bronze ring behind it.", None, "en-gb-x-rp", "", "", "", "", "narration", "officer", ""),
    ("br_tiles", ["br_tiles"], "officer", "en-rp", "The diamond floor. The easy pair changes only the tile you stand on. The hard row changes that tile and the next. First, then last.", None, "en-gb-x-rp", "", "", "", "", "narration", "officer", ""),
    ("br_mirror", ["br_mirror"], "officer", "en-rp", "The bronze discs. The easy one is already true: stand in the pale pool. The hard pair must both face their ticks. E turns the disc you are looking at.", None, "en-gb-x-rp", "", "", "", "", "narration", "officer", ""),
    ("br_hold", ["br_hold"], "officer", "en-rp", "Hold still when a head is turning, and keep the shield up. T opens this deck again. Escape pauses the run.", None, "en-gb-x-rp", "", "", "", "", "narration", "officer", ""),
    ("br_count", ["br_count"], "officer", "en-rp", "zero", None, "en-gb-x-rp", "", "", "", "", "narration", "officer", "The spoken length of this ledger. The glass draws no digits."),
    ("nar_rite_easy", ["rite_easy"], "narrator", "en", "The easy rite yields.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_rite_hard", ["rite_hard"], "narrator", "en", "The hard rite yields.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_helios_near", ["helios_near"], "narrator", "en", "Sun sandals. Stand on the pale one and look up. The three marked ones wait their turn.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_mask_near", ["mask_near"], "narrator", "en", "A turning head. The slow one drags you. The quick one holds you still unless the shield is up. The bronze ring is the prize.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_tile_near", ["tile_near"], "narrator", "en", "Diamond tiles. Step on them. The easy ones change only themselves. The hard ones change the next tile too.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_disc_near", ["disc_near"], "narrator", "en", "Bronze discs. Stand in the pale pool when the disc already faces true. E turns the one you look at, until both ticks agree.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_bless_heavy", ["bless_heavy"], "narrator", "en", "One heavy arrow. It shoves what it strikes.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_bless_orbit", ["bless_orbit"], "narrator", "en", "A ring of light walks with you, and burns what it touches.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    # THE JOURNEY (docs/JOURNEY_SCHEME.md): every step of keeping, taking up and losing a run, said and never painted.
    # The corridor narrator says these (not the briefing officer). They are explanations: they wait their turn.
    ("nar_jny_shelf", ["jny_shelf"], "narrator", "en", "The journeys. Choose a tablet.", None, "en-us", "", "", "", "", "narration", "narrator", "Title J opens the shelf of three wax tablets."),
    ("nar_jny_empty", ["jny_empty"], "narrator", "en", "A blank tablet.", None, "en-us", "", "", "", "", "narration", "narrator", "The ring lands on a blank tablet."),
    ("nar_jny_held", ["jny_held"], "narrator", "en", "A journey kept. E takes it up.", None, "en-us", "", "", "", "", "narration", "narrator", "The ring lands on a kept tablet."),
    ("nar_jny_resume", ["jny_resume"], "narrator", "en", "You take up the journey.", None, "en-us", "", "", "", "", "narration", "narrator", "A kept tablet loads."),
    ("nar_jny_broken", ["jny_broken"], "narrator", "en", "This tablet will not open.", None, "en-us", "", "", "", "", "narration", "narrator", "The file will not parse, or it is not this world's."),
    ("nar_jny_arm", ["jny_arm"], "narrator", "en", "Break this tablet? E again.", None, "en-us", "", "", "", "", "narration", "narrator", "X arms a break. Wary."),
    ("nar_jny_erased", ["jny_erased"], "narrator", "en", "The tablet is broken.", None, "en-us", "", "", "", "", "narration", "narrator", "The break commits."),
    ("nar_jny_name", ["jny_name"], "narrator", "en", "Three pictures. They name this journey.", None, "en-us", "", "", "", "", "narration", "narrator", "Pause J opens the three sigils."),
    ("nar_jny_kept", ["jny_kept"], "narrator", "en", "The journey is kept.", None, "en-us", "", "", "", "", "narration", "narrator", "The first keep from the pause. Settled."),
    ("nar_jny_again", ["jny_again"], "narrator", "en", "The journey is kept again.", None, "en-us", "", "", "", "", "narration", "narrator", "Pause J on a run already bound."),
    ("nar_jny_taken", ["jny_taken"], "narrator", "en", "That name is already kept.", None, "en-us", "", "", "", "", "narration", "narrator", "The three sigils are already on the shelf."),
    ("nar_jny_fallen", ["jny_fallen"], "narrator", "en", "You have fallen. The journey remains. J takes it up.", None, "en-us", "", "", "", "", "narration", "narrator", "The last life is gone, and a tablet is bound. Not unkind."),
    ("nar_jny_unkept", ["jny_unkept"], "narrator", "en", "You have fallen. Nothing was kept.", None, "en-us", "", "", "", "", "narration", "narrator", "The last life is gone, and no tablet is bound."),
    ("nar_jny_rise", ["jny_rise"], "narrator", "en", "You rise where the journey was kept.", None, "en-us", "", "", "", "", "narration", "narrator", "J on the fallen screen has finished loading."),
    ("nar_jny_unready", ["jny_unready"], "narrator", "en", "The god will not receive you. The journey is not whole.", None, "en-us", "", "", "", "", "narration", "narrator", "At the throne: the cella door reads true, and a work or a door is still missing."),
    # three more than the scheme's fifteen, each for a hole the wiring found: nobody told the player the goal,
    # nobody told them when it was reached, and a full shelf had no voice.
    ("nar_jny_goal", ["jny_goal"], "narrator", "en", "Stand in every work. Read every door. Do the deed each realm asks. Then the god will receive you. Pause, and J keeps the journey.", None, "en-us", "", "", "", "", "narration", "narrator", "The long-range goal, once, at the start of a new run. Plain. This is the line a player must not miss."),
    ("nar_jny_whole", ["jny_whole"], "narrator", "en", "The journey is whole. The god waits on his throne.", None, "en-us", "", "", "", "", "narration", "narrator", "The moment the last work is stood in or the last door reads true. Hushed, then proud."),
    ("nar_jny_full", ["jny_full"], "narrator", "en", "Three journeys are kept. Break a tablet, and this one takes its place.", None, "en-us", "", "", "", "", "narration", "narrator", "Pause J with a full shelf: the shelf opens so one can be broken with X."),
    # THE DEEDS (Douglas, 2026-11-05): a realm asks more than a footstep. Each is said the first time you stand in it.
    ("nar_jny_deed_hades", ["jny_deed_hades"], "narrator", "en", "Hades asks a deed. Free Theseus from his chair, or stand in the hall of the hound.", None, "en-us", "", "", "", "Apollodorus 2.5.12 (Heracles frees Theseus)", "narration", "narrator", "First footstep in Hades (west of the rings, sinking)."),
    ("nar_jny_deed_anabasis", ["jny_deed_anabasis"], "narrator", "en", "The march asks a deed. Reach the cairn above the sea.", None, "en-us", "", "", "", "Xenophon, Anabasis 4.7.24", "narration", "narrator", "First footstep on the march (east of the rings)."),
    ("nar_jny_deed_olympus", ["jny_deed_olympus"], "narrator", "en", "Olympus asks a deed. Climb to the summit, to the hall of the gods.", None, "en-us", "", "", "", "Iliad 1.498-499 (the highest peak of many-ridged Olympus)", "narration", "narrator", "First footstep on Olympus (north of the rings, rising)."),
    ("nar_jny_deed", ["jny_deed"], "narrator", "en", "The deed is done. The god has marked it.", None, "en-us", "", "", "", "", "narration", "narrator", "A realm's deed is done. Satisfied."),
    # ── v1.50 THE OIKOUMENE: every new thing says what it is (the glass stays wordless) ──
    ("nar_ring_1", ["enter_ring_1"], "narrator", "en", "The temples of the Greeks. Bassae, the Parthenon, the tomb of Mausolus.", None, "en-us", "", "", "", "", "narration", "narrator", "First time across into ring 1. Proud."),
    ("nar_ring_2", ["enter_ring_2"], "narrator", "en", "Persepolis, Caere and Babylon. Kings, and the houses of their dead.", None, "en-us", "", "", "", "", "narration", "narrator", "Ring 2."),
    ("nar_ring_4", ["enter_ring_4"], "narrator", "en", "Chysauster, Kizil, Knossos. Mind the bull.", None, "en-us", "", "", "", "", "narration", "narrator", "Ring 4."),
    ("nar_ring_5", ["enter_ring_5"], "narrator", "en", "The deep past. Ur, the cairn, Jericho, and the oldest temple of all.", None, "en-us", "", "", "", "", "narration", "narrator", "Ring 5, the outermost. Awed."),
    ("nar_ring_6", ["enter_ring_6"], "narrator", "en", "Down. Every step west goes deeper.", None, "en-us", "", "", "", "", "narration", "narrator", "Hades, the realm west of the rings. Low."),
    ("nar_ring_7", ["enter_ring_7"], "narrator", "en", "East, with the Ten Thousand.", None, "en-us", "", "", "", "", "narration", "narrator", "The march."),
    ("nar_ring_8", ["enter_ring_8"], "narrator", "en", "North, and up. Every island is higher than the last.", None, "en-us", "", "", "", "", "narration", "narrator", "Olympus."),
    ("nar_ring_9", ["enter_ring_9"], "narrator", "en", "South, to the games.", None, "en-us", "", "", "", "", "narration", "narrator", "The games ground."),
    ("nar_enter_agon", ["enter_work_agon"], "narrator", "en", "The games ground. The stadium, the hippodrome, the wrestling school.", None, "en-us", "", "", "", "Pausanias 6.20-21 (the stadium and hippodrome at Olympia)", "narration", "narrator", "Arena announcer again."),
    ("nar_jny_deed_agon", ["jny_deed_agon"], "narrator", "en", "The games ask a deed. Win the race in armour.", None, "en-us", "", "", "", "Pausanias 5.8.10 (the hoplite race, from 520 BCE)", "narration", "narrator", "First footstep on the games ground."),
    ("nar_weapon_club", ["weapon_club"], "narrator", "en", "The club of Heracles. Wild olive, and heavy. Nine to hold it.", None, "en-us", "", "", "", "Pausanias 2.31.10 (the club of wild olive at Troezen)", "narration", "narrator", ""),
    ("nar_weapon_himantes", ["weapon_himantes"], "narrator", "en", "The boxer's straps. Fast, and close. Zero to hold them.", None, "en-us", "", "", "", "Iliad 23.684 (the oxhide straps)", "narration", "narrator", ""),
    ("nar_weapon_kerykeion", ["weapon_kerykeion"], "narrator", "en", "The herald's staff of Hermes. The farther it reaches, the harder it strikes. Minus to hold it.", None, "en-us", "", "", "", "Iliad 24.343-344 (the rod of Hermes)", "narration", "narrator", ""),
    ("nar_weapon_akon", ["weapon_akon"], "narrator", "en", "The javelin, with its throwing loop. Equals to hold it.", None, "en-us", "", "", "", "the pentathlon javelin and its ankyle", "narration", "narrator", ""),
    ("nar_talaria", ["talaria"], "narrator", "en", "The winged sandals of Hermes. The next fall, they catch you.", None, "en-us", "", "", "", "Odyssey 5.44-46", "narration", "narrator", ""),
    ("nar_talaria_saves", ["talaria_saves"], "narrator", "en", "The sandals caught you.", None, "en-us", "", "", "", "", "narration", "narrator", "Relieved."),
    ("nar_aspis", ["aspis"], "narrator", "en", "The shield of Achilles. On it, the whole world, and you upon it. M to look.", None, "en-us", "", "", "", "Iliad 18.478-608", "narration", "narrator", "Wonder. This is the 3D map's only explanation."),
    ("nar_jar_good", ["jar_good"], "narrator", "en", "From the jar of good things.", None, "en-us", "", "", "", "Iliad 24.527-533 (the two jars on the threshold of Zeus)", "narration", "narrator", ""),
    ("nar_jar_pandora", ["jar_pandora"], "narrator", "en", "Pandora's jar! Everything flew out. Only Hope stayed in.", None, "en-us", "", "", "", "Hesiod, Works and Days 94-98", "narration", "narrator", "Oops, then a little hope."),
    ("nar_herm", ["herm"], "narrator", "en", "Hermes sends you on.", None, "en-us", "", "", "", "", "narration", "narrator", "Quick."),
    ("nar_ker_alarm", ["ker_alarm"], "narrator", "en", "A Ker has seen you. It calls the shades.", None, "en-us", "", "", "", "Iliad 18.535-538; Hesiod, Shield 248-257", "narration", "narrator", "Urgent."),
    ("nar_race_go", ["race_go"], "narrator", "en", "The race in armour! To the far post and back, before the water runs out.", None, "en-us", "", "", "", "Pausanias 5.8.10", "narration", "narrator", "Starter's call."),
    ("nar_race_lost", ["race_lost"], "narrator", "en", "The water has run out.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_race_won", ["race_won"], "narrator", "en", "Victor in the race in armour!", None, "en-us", "", "", "", "", "narration", "narrator", "Arena roar."),
    ("nar_hippo_go", ["hippo_go"], "narrator", "en", "The chariots are off! Round the far post, twice.", None, "en-us", "", "", "", "Pausanias 6.20.10-19", "narration", "narrator", ""),
    ("nar_hippo_won", ["hippo_won"], "narrator", "en", "The chariot wins!", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_taraxippos", ["taraxippos"], "narrator", "en", "The Taraxippos! The horses take fright at the turn.", None, "en-us", "", "", "", "Pausanias 6.20.15-19 (the horse-scarer at Olympia)", "narration", "narrator", ""),
    ("grc_embaine", ["ferry"], "Charon", "grc-att", "ἔμβαινε", "ἔμβαινε", "grc", "émbaine", "[ém.bai̯.ne]", "Get in!", "composed: ἐμβαίνω (Aristophanes, Frogs 180-200, Charon at his boat)", "composed", "npc", "Bored ferryman."),
    ("nar_ferry_over", ["ferry_over"], "narrator", "en", "The far shore.", None, "en-us", "", "", "", "", "narration", "narrator", "Hushed."),
    ("nar_ferry_fare", ["ferry_fare"], "narrator", "en", "No obol, no crossing.", None, "en-us", "", "", "", "Aristophanes, Frogs 140", "narration", "narrator", ""),
    ("nar_bridge", ["bridge"], "narrator", "en", "The bridge comes down.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_okeanos", ["okeanos"], "narrator", "en", "Okeanos, the river round the world. Nobody swims it.", None, "en-us", "", "", "", "Iliad 18.607", "narration", "narrator", ""),
    ("nar_cloud", ["cloud"], "narrator", "en", "A cloud will carry you. Stand still.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("nar_crumble", ["crumble"], "narrator", "en", "It's crumbling! Keep moving.", None, "en-us", "", "", "", "", "narration", "narrator", "Urgent."),
    ("nar_aeolus", ["aeolus"], "narrator", "en", "A wind of Aeolus!", None, "en-us", "", "", "", "Odyssey 10.19-22", "narration", "narrator", "Whoosh."),
    ("nar_sisyphus", ["sisyphus"], "narrator", "en", "Sisyphus' stone. It always comes back down.", None, "en-us", "", "", "", "Odyssey 11.593-600", "narration", "narrator", ""),
    ("nar_sisyphus_near", ["sisyphus_near"], "narrator", "en", "Mind the hill. Something rolls down it.", None, "en-us", "", "", "", "", "narration", "narrator", "A warning."),
    ("nar_tantalus", ["tantalus"], "narrator", "en", "Tantalus' fruit. It draws back from the hand.", None, "en-us", "", "", "", "Odyssey 11.582-592", "narration", "narrator", ""),
    ("nar_ixion", ["ixion"], "narrator", "en", "Ixion's wheel. It burns.", None, "en-us", "", "", "", "Pindar, Pythian 2.21-48", "narration", "narrator", ""),
    ("nar_gate_ivory", ["gate_ivory"], "narrator", "en", "The gate of ivory. False dreams go out this way, and so do you.", None, "en-us", "", "", "", "Odyssey 19.562-567; Aeneid 6.893-898", "narration", "narrator", ""),
    ("nar_gate_horn", ["gate_horn"], "narrator", "en", "The gate of horn, the gate of true dreams. The Isles of the Blessed.", None, "en-us", "", "", "", "Odyssey 19.562-567; Works and Days 170-173", "narration", "narrator", "Hushed wonder."),
    ("nar_gate_elysium", ["gate_elysium"], "narrator", "en", "Back to the world.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("grc_akouete", ["talk_keryx"], "herald", "grc-att", "ἀκούετε λεῴ", "ἀκούετε λεῴ", "grc", "akoúete leṓi", "[a.kǔː.e.te le.ɔ̌ːi̯]", "Hear ye, people!", "the herald's formula: Aristophanes, Acharnians 1000; Peace 551; Birds 448", "attested", "npc", "Ringing, from the judges' stand."),
    ("grc_hegou", ["talk_comrade"], "comrade", "grc-att", "ἡγοῦ, ἑψόμεθα", "ἡγοῦ, ἑψόμεθα", "grc", "hēgoû, hepsómetha", "[hɛː.ɡôː hep.só.me.tʰa]", "Lead, we will follow.", "composed: ἡγέομαι (imperative) + ἕπομαι (future)", "composed", "npc", "Ready."),
    ("grc_charin_oida", ["talk_theseus"], "Theseus", "grc-att", "χάριν σοι οἶδα", "χάριν σοι οἶδα", "grc", "khárin soi oîda", "[kʰá.rin soi̯ ôi̯.da]", "I am grateful to you.", "composed: the idiom χάριν οἶδα (Xenophon; Plato, passim)", "composed", "npc", "A hero, freed, a little embarrassed."),
    ("cry_thanatos", ["cry_thanatos"], "Thanatos", "grc-att", "ἆ ἆ· τί σὺ πρὸς μελάθροις;", "ἆ ἆ, τί σὺ πρὸς μελάθροις;", "grc", "â â; tí sỳ pròs meláthrois?", "[âː âː | tí sý prós me.lá.tʰroi̯s]", "Ah, ah! What are you doing at this house?", "Euripides, Alcestis 28-29 (Thanatos enters)", "attested", "beast", "Cold, and slow."),
    ("cry_ker", ["cry_ker"], "the Keres", "grc-att", "ἀραβεῦσαι ὀδόντας", "ἀραβεῦσαι ὀδόντας", "grc", "arabeûsai odóntas", "[a.ra.bêu̯.sai̯ o.dón.tas]", "(gnashing their teeth)", "Hesiod, Shield of Heracles 249-250 (the dark Keres, gnashing their white teeth)", "attested", "beast", "A hiss through teeth."),
    # ── the Gutthiuda. ONE timbre for every Goth: de+m3 until Wyrmsun's Proto-Germanic samples exist.
    # Words are Wulfila's lexicon; the sentences are composed. The narrator says what they mean. ──
    ("nar_jny_gutthiuda", ["jny_deed_gutthiuda"], "narrator", "en", "A later people came through a storm. One of them guards this house. The band behind him wants the gold.", None, "en-us", "", "", "", "the Gutthiuda, decided 2026-11-05", "narration", "narrator", "Quiet, and a little cold."),
    ("nar_enter_gutthiuda", ["enter_work_gutthiuda"], "narrator", "en", "The Gutthiuda. A storm let a later people in. One of them stands guard.", None, "en-us", "", "", "", "", "narration", "narrator", "Hushed."),
    ("nar_ring_10", ["enter_ring_10"], "narrator", "en", "Northwest, outside the rings. The storm is still open.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("goth_b01", ["goth_b01"], "gutan", "got", "sai, ik qam faur", "sai, ik qam faur", "de+m3", "sai, ik qam faur", "", "Behold, I came before the others.", "composed from Wulfila's words (sai, ik, qiman, faur)", "composed", "npc", "The scout. Same timbre as every Goth."),
    ("goth_n01", ["goth_n01"], "narrator", "en", "He came through the storm ahead of his own people.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("goth_b02", ["goth_b02"], "gutan", "got", "guþ ist sunjis", "guth ist sunjis", "de+m3", "guþ ist sunjis", "", "God is true. The statues answer.", "composed (guþ, ist, sunja)", "composed", "npc", "Same timbre."),
    ("goth_n02", ["goth_n02"], "narrator", "en", "He has seen that the gods of this house are real.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("goth_b03", ["goth_b03"], "gutan", "got", "gif mis liuhath", "gif mis liuhath", "de+m3", "gif mis liuhath", "", "Give me a light.", "composed (giban, mis, liuhath)", "composed", "npc", "Same timbre."),
    ("goth_n03", ["goth_n03"], "narrator", "en", "He wants a light from the gods. An owl coin will do.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("goth_b04", ["goth_b04"], "gutan", "got", "fidwor waurstwa", "fidwor waurstwa", "de+m3", "fidwor waurstwa", "", "Four works.", "composed (fidwor, waurstw)", "composed", "npc", "Same timbre."),
    ("goth_n04", ["goth_n04"], "narrator", "en", "He will guard this house. Four labours stand in the way: the horses, the gold, the priest, the king. Then shut the gate.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("goth_b05", ["goth_b05"], "gutan", "got", "afbandi aihwans", "afbandi aihwans", "de+m3", "afbandi aihwans", "", "Unbind the horses.", "composed", "composed", "npc", "Same timbre."),
    ("goth_n05", ["goth_n05"], "narrator", "en", "The first tether.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("goth_b06", ["goth_b06"], "gutan", "got", "anþar", "anthar", "de+m3", "anþar", "", "Another.", "composed (anþar)", "composed", "npc", "Same timbre."),
    ("goth_n06", ["goth_n06"], "narrator", "en", "The second tether.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("goth_b07", ["goth_b07"], "gutan", "got", "þridja. aihwans lausai", "thridja. aihwans lausai", "de+m3", "þridja", "", "The third. The horses are loose.", "composed", "composed", "npc", "Same timbre."),
    ("goth_n07", ["goth_n07"], "narrator", "en", "The horses are loose. The band will not ride.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("goth_b08", ["goth_b08"], "gutan", "got", "sa hairdeis driusiþ", "sa hairdeis driusith", "de+m3", "sa hairdeis driusiþ", "", "The herder falls.", "composed", "composed", "npc", "Same timbre."),
    ("goth_n08", ["goth_n08"], "narrator", "en", "The herder is down. They will come on foot.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("goth_b09", ["goth_b09"], "gutan", "got", "gulþ. nim.", "gulth. nim.", "de+m3", "gulþ", "", "Gold. Take it.", "composed (gulþ, niman)", "composed", "npc", "Same timbre."),
    ("goth_n09", ["goth_n09"], "narrator", "en", "A piece of Olympia's gold, melted toward a torc. Take it back.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("goth_b10", ["goth_b10"], "gutan", "got", "anþar gulþ", "anthar gulth", "de+m3", "anþar gulþ", "", "More gold.", "composed", "composed", "npc", "Same timbre."),
    ("goth_n10", ["goth_n10"], "narrator", "en", "The second piece.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("goth_b11", ["goth_b11"], "gutan", "got", "þridja gulþ", "thridja gulth", "de+m3", "þridja gulþ", "", "The third piece.", "composed", "composed", "npc", "Same timbre."),
    ("goth_n11", ["goth_n11"], "narrator", "en", "The third piece.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("goth_b12", ["goth_b12"], "gutan", "got", "fidworþa gulþ", "fidwortha gulth", "de+m3", "fidworþa gulþ", "", "The fourth piece. The altar's gold is whole.", "composed", "composed", "npc", "Same timbre."),
    ("goth_n12", ["goth_n12"], "narrator", "en", "The fourth piece. The gold of the Altis is back together.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("goth_b13", ["goth_b13"], "gutan", "got", "sa gudja þahaidau", "sa gudja thahaidau", "de+m3", "sa gudja þahaidau", "", "Let their priest be silent.", "composed (gudja)", "composed", "npc", "Same timbre."),
    ("goth_n13", ["goth_n13"], "narrator", "en", "Their priest says the statues are empty. The thunder says otherwise.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("goth_b14", ["goth_b14"], "gutan", "got", "sa wardja", "sa wardja", "de+m3", "sa wardja", "", "The guard.", "composed", "composed", "npc", "Same timbre."),
    ("goth_n14", ["goth_n14"], "narrator", "en", "The king's guard.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("goth_b15", ["goth_b15"], "gutan", "got", "sa þiudans. is wili gulþ", "sa thiudans. is wili gulth", "de+m3", "sa þiudans", "", "The king. He wants the gold.", "composed (þiudans, wiljan, gulþ)", "composed", "npc", "Same timbre."),
    ("goth_n15", ["goth_n15"], "narrator", "en", "The king of the band. He came for the gold of Olympia.", None, "en-us", "", "", "", "", "narration", "narrator", ""),
    ("goth_b16", ["goth_b16"], "gutan", "got", "galuk þata daur. ik standa", "galuk thata daur. ik standa", "de+m3", "galuk þata daur", "", "Shut that door. I stand.", "composed (galukan, daur, standan)", "composed", "npc", "Same timbre. The deed."),
    ("goth_n16", ["goth_n16"], "narrator", "en", "The storm-gate shuts. The first Goth stays. The deed is done.", None, "en-us", "", "", "", "", "narration", "narrator", "Quiet."),
    ("song_gutthiuda", ["song_gutthiuda"], "narrator", "en", "No notes of theirs survive. A drone, low, and swelling.", None, "en-us", "", "", "", "Tacitus, Germania 3, the barditus: a harsh murmur, shields at the mouth, the voice coming back lower and fuller; Jordanes, Getica, that the Goths sang their ancestors. The pitches are ours.", "narration", "narrator", "Said once, on entering the quarter. The label for a made drone."),
    ("song_gutthiuda_chant", ["song_gutthiuda_chant"], "gutan", "got", "saggws. saggws. sa þiudans standiþ.", "saggws. saggws. sa thiudans standith.", "de+m3", "saggws", "", "A song. A song. The king stands.", "composed from Wulfila's saggws, þiudans, standan. The tune is not his.", "composed", "npc", "Same timbre as every Goth. Slow."),
    ("goth_visi", ["goth_visi"], "gutan", "got", "saggws ni unsar.", "saggws ni unsar.", "de+m3", "saggws ni unsar", "", "The song is not ours.", "composed from Wulfila's ni, saggws, unsar. He means the office later called the Gothic song.", "composed", "npc", "Same timbre. Once, in the cousins' court."),
    ("goth_visi_nar", ["goth_visi_nar"], "narrator", "en", "They called the old Spanish office the Gothic song. It was Latin, and it was older than the Goths in Toledo. It is not this drone.", None, "en-us", "", "", "", "cantus gothicus and officium gothicum are older names for the Old Hispanic liturgy. Latin, begun before the Goths settled Toledo, and most of its neumes cannot be read as pitches. It is not played.", "narration", "narrator", "Once."),
    ("goth_vand", ["goth_vand"], "gutan", "got", "saiws. ni þata daur.", "saiws. ni thata daur.", "de+m3", "saiws", "", "The sea. Not that gate.", "Vandalic was hardly written. He borrows Wulfila's saiws and daur, and the same voice.", "composed", "npc", "Same timbre. Once."),
    ("goth_vand_nar", ["goth_vand_nar"], "narrator", "en", "Cousins of the Goths. They took the sea, and Carthage. Their own words were hardly written, so he uses theirs.", None, "en-us", "", "", "", "The Vandals crossed to Africa and took Carthage in 439. Almost no Vandalic sentence survives.", "narration", "narrator", "Once."),
    ("song_limenios_wait", ["song_limenios_wait"], "narrator", "en", "At Bassae they are waiting on Limenios. The hymn is still in pieces.", None, "en-us", "", "", "", "Limenios, the second Delphic hymn, for the Pythais of 128 BCE. Later than this Olympiad. The opening is Jan, supplement 1899, page 23.", "narration", "narrator", "At the mark, before any piece is carried."),
    ("song_limenios_slip", ["song_limenios_slip"], "narrator", "en", "A piece of Limenios. The opening Jan printed.", None, "en-us", "", "", "", "Jan, Musici scriptores graeci, supplement 1899, p. 23. Vocal line only.", "narration", "narrator", "Each slip lengthens the opening."),
    ("song_limenios", ["song_limenios"], "singer", "grc-att", "Ἴτ' ἐπὶ τηλέσκοπον τάνδε Παρνασίαν.", "It' epi teleskopeon tande Parnasian.", "grc", "it epi teleskopeon", "", "Come to this far-seen Parnassian height.", "the opening line under Jan's staff, supplement 1899, p. 23", "attested", "npc", "Sung while the opening is still short."),
    ("song_limenios_full", ["song_limenios_full"], "singer", "grc-att", "Ἴτ' ἐπὶ τηλέσκοπον τάνδε Παρνασίαν, δικώρυφον κλειτύν.", "It' epi teleskopeon tande Parnasian, dikoryphon kleityn.", "grc", "it epi teleskopeon", "", "Come to this far-seen Parnassian height, the twin-peaked slope.", "the first two clauses under the same staff", "attested", "npc", "Said when the four pieces are carried."),
    ("song_sun_wait", ["song_sun_wait"], "narrator", "en", "On the summit, a hymn to the Sun. Mesomedes is later than this year. The gate let the song through. It is still in pieces.", None, "en-us", "", "", "", "Mesomedes, Hymn to the Sun, Hadrian's time. Jan, supplement 1899, p. 49, lines 7 and 8, where his staff begins.", "narration", "narrator", "At the summit, before any piece."),
    ("song_sun_slip", ["song_sun_slip"], "narrator", "en", "A piece of the hymn to the Sun. Jan's reading.", None, "en-us", "", "", "", "Jan, supplement 1899, p. 49.", "narration", "narrator", "Each slip lengthens those two lines."),
    ("song_sun", ["song_sun"], "singer", "grc-att", "Χιονοβλεφάρου πάτερ Ἀοῦς.", "Chionoblepharou pater Aous.", "grc", "khionoblepharu pater aous", "", "Father of the snow-lidded Dawn.", "Mesomedes, Hymn to the Sun, line 7, under Jan's staff", "attested", "npc", "Sung while the line is still short."),
    ("song_sun_full", ["song_sun_full"], "singer", "grc-att", "Χιονοβλεφάρου πάτερ Ἀοῦς, ῥοδόεσσαν ὃς ἄντυγα πώλων.", "Chionoblepharou pater Aous, rhodoessan hos antyga polon.", "grc", "khionoblepharu", "", "Father of the snow-lidded Dawn, you who drive the horses' rosy chariot-rail.", "lines 7 and 8, the stretch Jan prints on that page", "attested", "npc", "Said when the four pieces are carried."),
    ("song_nikkal_wait", ["song_nikkal_wait"], "narrator", "en", "At Knossos, a song for Nikkal. The tablet's notes are still argued.", None, "en-us", "", "", "", "Hurrian hymn h.6, from Ugarit, about 1400 BCE. No agreed pitch reading. The tune here is ours.", "narration", "narrator", "Before any piece."),
    ("song_nikkal_slip", ["song_nikkal_slip"], "narrator", "en", "Another piece of the guess.", None, "en-us", "", "", "", "A made line, labelled as a guess, the way the Gothic drone is labelled.", "narration", "narrator", "Each slip lengthens the guess."),
    ("song_nikkal", ["song_nikkal"], "narrator", "en", "A guess, low and short. Not the tablet's own notes.", None, "en-us", "", "", "", "Composed for ALTARCATION. Not a reading of h.6.", "narration", "narrator", "While the guess is still short."),
    ("song_nikkal_full", ["song_nikkal_full"], "narrator", "en", "Four pieces. Still a guess. The clay did not give up its notes.", None, "en-us", "", "", "", "The whole made line. Still not claimed as the tablet.", "narration", "narrator", "When the four pieces are carried."),
    # x (2), 2026-11-06: the three heroines speak in a woman's voice. The Greek is the same (none of these words
    # is gendered); the line is filed under the event with @f, and audio.js prefers it while a heroine plays.
    ("grc_peino_f", ["hungry_penthesilea@f", "hungry_medea@f", "hungry_atalanta@f"], "heroine", "grc-att", "πεινῶ, πεινῶ", "πεινῶ πεινῶ", "grc", "peinô, peinô", "[peː.nɔ̂ː peː.nɔ̂ː]", "I'm starving, starving!", "πεινάω, 'to be hungry'; the same words as Heracles, in her voice", "attested", "npc", "Plaintive, and annoyed about it."),
    ("grc_oxos_f", ["sour_wine@f"], "heroine", "grc-att", "ὄξος!", "ὄξος", "grc", "óxos!", "[ók.sos]", "Vinegar!", "ὄξος, soured wine", "attested", "npc", "Spitting it out."),
    ("grc_idou_gorgo_f", ["gorgon@f"], "heroine", "grc-att", "ἰδοὺ ἡ Γοργώ", "ἰδοὺ ἡ Γοργώ", "grc", "idoù hē Gorgṓ", "[i.dǔː hɛː ɡor.ɡɔ̌ː]", "Behold, the Gorgon!", "composed: ἰδού 'behold' + Γοργώ (Iliad 5.741)", "composed", "npc", "Holding it high."),
    ("grc_elaune_f", ["chariot@f"], "heroine", "grc-att", "ἔλαυνε!", "ἔλαυνε", "grc", "élaune!", "[é.lau̯.ne]", "Drive!", "ἐλαύνω, to drive a chariot (Iliad passim)", "attested", "npc", "Snapping the reins."),
    ("grc_pankration_f", ["kick@f"], "heroine", "grc-att", "παγκράτιον!", "παγκράτιον", "grc", "pankrátion!", "[paŋ.krá.ti.on]", "Pankration!", "the Olympic all-in fight; Spartan girls wrestled, says Plutarch (Lycurgus 14)", "attested", "npc", "A grunt."),
    ("grc_kleptes_f", ["thief@f"], "heroine", "grc-att", "κλέπτης!", "κλέπτης", "grc", "kléptēs!", "[klép.tɛːs]", "Thief!", "κλέπτης", "attested", "npc", "Shouted after it."),
]

# x (2): WHO says a line picks the timbre, not only its kind. A woman speaks in an eSpeak female variant
# (chosen per speaker; Douglas casts the talent against these). The variant joins the line's voice, and a
# line kept under VOICE_REUSE is said again when the ledger on disk shows it in another voice.
# v1.62: the whole cast lives in tools/voice_cast.py (CAST per speaker; the v1.60 women are in it).
# More 0 A.D. voices and attested battle-cries join the ledger at its END (ids are the contract).
L += voice_cast.CRIES + voice_cast.sample_rows() + voice_cast.CLARITY + voice_cast.JOKES

FX_PARAMS = {  # eSpeak speed, pitch
    "narrator": (145, 38), "npc": (150, 52), "chorus": (135, 45), "beast": (115, 22), "lion": (100, 12), "giant": (95, 8), "bird": (175, 90),
    "officer": (152, 46),
}


def british_cardinal(n):
    ones = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
            "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"]
    tens = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"]
    n = int(n)
    if n < 20:
        return ones[n]
    if n < 100:
        return tens[n // 10] + ("" if n % 10 == 0 else "-" + ones[n % 10])
    head = ones[n // 100] + " hundred"
    rest = n % 100
    return head if rest == 0 else head + " and " + british_cardinal(rest)


def run_espeak(text, voice, speed, pitch, wav):
    os.makedirs(STAGE, exist_ok=True)
    txt = os.path.join(STAGE, "line.txt")
    with open(txt, "w", encoding="utf-8") as f:
        f.write(text)
    subprocess.run([ESPEAK, f"--path={ESPEAK_DIR}", "-v", voice, "-b", "1", "-s", str(speed), "-p", str(pitch), "-w", wav, "-f", txt], check=True,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def read_wav(p):
    with wave.open(p, "rb") as w:
        sr, ch, n = w.getframerate(), w.getnchannels(), w.getnframes()
        x = np.frombuffer(w.readframes(n), dtype="<i2").astype(np.float64) / 32768
    if ch > 1:
        x = x.reshape(-1, ch).mean(axis=1)
    return x, sr


def resample(x, sr_in, sr_out):
    if sr_in == sr_out or not len(x):
        return x
    n = int(len(x) * sr_out / sr_in)
    return np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x)


def lowpass(x, cut, sr):
    a = np.exp(-2 * np.pi * cut / sr)
    try:
        from scipy.signal import lfilter
        return lfilter([1 - a], [1, -a], x)
    except Exception:
        return x


def digitize(x, sr, rate=8000, bits=6):
    step = sr / rate
    idx = (np.floor(np.arange(len(x)) / step) * step).astype(int)
    held = x[np.clip(idx, 0, len(x) - 1)]
    q = 2 ** (bits - 1)
    return np.round(held * q) / q


def pitch(x, semis):
    return resample(x, 1.0, 2 ** (-semis / 12)) if semis else x


def fx(x, sr, kind):
    cast_fx = voice_cast.fx(kind, x, sr, {"resample": resample, "lowpass": lowpass, "digitize": digitize})
    if cast_fx is not None:
        return cast_fx
    if kind == "narrator":
        x = digitize(lowpass(x, 3400, sr), sr, 8000, 6)
    elif kind == "npc":
        x = digitize(x, sr, 11025, 8)
    elif kind == "chorus":
        a, b, c = x, resample(x, 1.0, 1.03), resample(x, 1.0, 0.97)
        n = max(len(a), len(b), len(c)) + 800
        out = np.zeros(n)
        out[:len(a)] += a; out[300:300 + len(b)] += b * 0.8; out[700:700 + len(c)] += c * 0.8
        x = digitize(out, sr, 11025, 8)
    elif kind in ("beast", "lion", "giant"):
        semis = {"beast": 4, "lion": 7, "giant": 9}[kind]
        x = resample(x, 1.0, 2 ** (semis / 12))          # longer = lower
        tt = np.arange(len(x)) / sr
        growl = 0.55 + 0.45 * np.sin(2 * np.pi * (32 if kind != "beast" else 45) * tt)
        x = np.tanh(x * growl * 3.0) * 0.8
        x = lowpass(x, 2200 if kind != "beast" else 3000, sr)
    elif kind == "bird":
        x = resample(x, 1.0, 0.8)                        # shorter = higher
        x = digitize(x, sr, 16000, 8)
    peak = np.max(np.abs(x)) or 1
    return x / peak * 0.89


def write_wav(p, x, sr):
    with wave.open(p, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())


def prior_count():
    """The count the ledger on disk speaks (the words of br_count), or None."""
    try:
        with open(os.path.join(OUT, "ledger.json"), encoding="utf-8") as f:
            for row in json.load(f).get("lines", []):
                if row.get("id") == "br_count":
                    return row.get("native")
    except (OSError, ValueError):
        pass
    return None


def apply_voice_print(x, sr, speaker):
    """A fresh eSpeak line may be nudged when voice_prints/<speaker>.json is already there.
    No file means the waveform is returned as spoken. Talent takes never reach this function.
    """
    path = os.path.join(ROOT, "voice_prints", speaker + ".json")
    if not os.path.isfile(path):
        return x, False
    home = r"D:\DPS Polyasset UE5 Tool"
    if home not in sys.path:
        sys.path.insert(0, home)
    from polyasset.voiceprint import apply_file
    return apply_file(x, sr, path), True


def main():
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(TALENT, exist_ok=True)
    lines = []
    reuse = os.environ.get("VOICE_REUSE") == "1"
    print("0 A.D. samples converted:", voice_cast.ensure_samples(TALENT))
    before = {}
    try:
        with open(os.path.join(OUT, "ledger.json"), encoding="utf-8") as f:
            before = {l["id"]: l.get("cast", "") for l in json.load(f).get("lines", [])}
    except (OSError, ValueError):
        pass
    for (lid, events, speaker, lang, native, tts, voice, translit, ipa, en, source, grade, kind, direction) in L:
        # THE CAST: who says it picks the voice (variant, pitch, speed, effect). A recast line is said again.
        cast = voice_cast.CAST.get(speaker) if voice else None
        speed, ptch = FX_PARAMS.get(kind, FX_PARAMS["npc"])
        if cast:
            variant, ptch, speed, cfx = cast
            if "+" not in voice:
                voice = voice + variant
            kind = cfx or kind
        sig = f"{voice}|{ptch}|{speed}|{kind}" if cast else ""
        if lid == "br_count":
            native = en = tts = british_cardinal(len(L))
        talent = os.path.join(TALENT, lid + ".wav")
        raw = os.path.join(STAGE, lid + ".raw.wav")
        outp = os.path.join(OUT, lid + ".wav")
        # A ledger addition must not restamp every existing wav: the ogg and opus twins
        # are dated against the master, and a full rewrite would force a whole-tree encode.
        # The one exception is the spoken count: it names the length of this list, so it is
        # said afresh whenever the list has grown (a reused count would speak the old number).
        if lid == "br_count" and not os.path.exists(talent):
            keep = reuse and os.path.exists(outp) and prior_count() == native
            reuse_this = keep
        else:
            reuse_this = reuse and os.path.exists(outp) and not os.path.exists(talent)
            # a recast speaker: the kept clip is in another voice, so it is said again
            if reuse_this and cast and before.get(lid, "") != sig:
                reuse_this = False
        if reuse_this:
            x, sr = read_wav(outp)
            if sr != SR:
                x = resample(x, sr, SR)
            status = "placeholder (eSpeak NG " + (voice or "kept") + ")"
        elif os.path.exists(talent):
            x, sr = read_wav(talent)
            x = resample(x, sr, SR)
            status = "talent"
            if kind == "narrator":
                x = fx(x, SR, "narrator")
        elif voice is None:   # no language survives: a hunter's two-tone whistle and a hum (synthesised)
            t = np.arange(int(SR * 1.4)) / SR
            f = np.where(t < 0.45, 1400 + 500 * t / 0.45, np.where(t < 0.6, 0, 1900 - 700 * (t - 0.6) / 0.8))
            x = np.sin(2 * np.pi * np.cumsum(f) / SR) * (f > 0) * np.minimum(1, np.minimum(t, 1.4 - t) * 20) * 0.6
            x += 0.25 * np.sin(2 * np.pi * 140 * t) * np.exp(-((t - 1.1) ** 2) / 0.02)
            x = x / (np.max(np.abs(x)) or 1) * 0.89
            status = "placeholder (synthesised call: no language survives)"
        else:
            run_espeak(tts or native, voice, speed, ptch, raw)
            x, sr = read_wav(raw)
            x = fx(resample(x, sr, SR), SR, kind)
            x, printed = apply_voice_print(x, SR, speaker)
            status = "placeholder (eSpeak NG " + voice + ("" if not printed else ", print " + speaker) + ")"
        if not reuse_this:
            write_wav(outp, x, SR)
        lines.append({"id": lid, "events": events, "speaker": speaker, "lang": lang, "language": LANGS[lang], "native": native, "translit": translit,
                      "ipa": ipa, "en": en or native, "source": source, "grade": grade, "fx": kind, "direction": direction, "status": status,
                      "cast": sig if not os.path.exists(talent) else "", "file": lid, "seconds": round(len(x) / SR, 2), "cooldown": 20 if lid in ("nar_drink", "grc_ie_paian") else 8})
    ledger = {"title": "ALTARCATION Voice Ledger", "note": "ids are the contract; record voice_talent/<id>.wav to replace a placeholder", "languages": LANGS, "lines": lines}
    with open(os.path.join(OUT, "ledger.json"), "w", encoding="utf-8") as f:
        json.dump(ledger, f, ensure_ascii=False, indent=1)
    write_md(lines)
    print("voice lines", len(lines), "talent", sum(1 for l in lines if l["status"] == "talent"))


def write_md(lines):
    md = ["# ALTARCATION — Voice Ledger (the talent's index)", "",
          "Generated by `tools/gen_voice.py`; do not hand-edit. Record a take as `voice_talent/<id>.wav` and re-run the tool: the",
          "placeholder is replaced, everything else stays. The narrator is meant in the manner of the announcer of Atari's",
          "*Gauntlet* (1986). No line is ever shown on screen as text (the jam's NO TEXT rule): this file is the only script.", "",
          "**Grades:** attested = the word is in an ancient text (cited) · verb-derived = a comic-book cry made from an attested",
          "onomatopoeic verb (as English comics print GROWL) · composed = a grammatical sentence from attested words ·",
          "dialect-reconstructed · narration = modern English.", ""]
    for code, name in LANGS.items():
        rows = [l for l in lines if l["lang"] == code]
        if not rows:
            continue
        md += [f"## {name}", "", "| id | when | speaker | native | transliteration | IPA | English | grade | source | direction | status |", "|---|---|---|---|---|---|---|---|---|---|---|"]
        for l in rows:
            md.append(f"| `{l['id']}` | {', '.join(l['events'])} | {l['speaker']} | {l['native']} | {l['translit']} | {l['ipa']} | {l['en']} | {l['grade']} | {l['source']} | {l['direction']} | {l['status']} |")
        md.append("")
    os.makedirs(os.path.join(ROOT, "docs"), exist_ok=True)
    with open(os.path.join(ROOT, "docs", "VOICE_LEDGER.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(md))


if __name__ == "__main__":
    main()
