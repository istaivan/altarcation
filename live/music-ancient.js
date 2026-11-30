// ALTARCATION: the ancient pieces (v1.50). Written by tools/ancient_music_db.py from
// assets_src/music_ancient/PROVENANCE.json. Do not hand-type a link or a licence.
window.ALTAR_ANCIENT_DB = {
 "anc_seikilos": {
  "ancient": true,
  "cueOnly": false,
  "midi": "assets/music/ancient/seikilos.mid",
  "title": "Epitaph of Seikilos",
  "maker": "Seikilos, for Euterpe",
  "made": "Tralles, Asia Minor; 1st c. CE (dating debated)",
  "object": "marble grave stele, National Museum of Denmark, Copenhagen (inv. 14897)",
  "words": "Ὅσον ζῇς, φαίνου· μηδὲν ὅλως σὺ λυποῦ· πρὸς ὀλίγον ἐστὶ τὸ ζῆν, τὸ τέλος ὁ χρόνος ἀπαιτεῖ.",
  "played": "lyra, then aulos, then both over the drone",
  "score": {
   "source": "Wikimedia Commons, Seikilos.mid",
   "page": "https://commons.wikimedia.org/wiki/File%3ASeikilos.mid",
   "licence": "Public domain",
   "author": "anonymous Commons contributor"
  },
  "arr": {
   "tempo": 0.82,
   "gap": 1.4,
   "room": {
    "rt60": 1.6,
    "wet": 0.2
   },
   "passes": [
    {
     "parts": [
      {
       "instr": "lyra",
       "gain": 1.0,
       "pan": -0.1
      }
     ]
    },
    {
     "parts": [
      {
       "instr": "lyra",
       "gain": 0.8,
       "pan": -0.3
      },
      {
       "instr": "aulos",
       "gain": 0.62,
       "pan": 0.3
      }
     ]
    },
    {
     "parts": [
      {
       "instr": "aulos",
       "gain": 0.7,
       "pan": 0.15
      },
      {
       "instr": "lyra",
       "gain": 0.7,
       "pan": -0.35,
       "oct": -1
      }
     ],
     "drone": {
      "gain": 0.22
     }
    }
   ]
  }
 },
 "anc_delphic1": {
  "ancient": true,
  "cueOnly": false,
  "midi": "assets/music/ancient/delphic1.mid",
  "title": "First Delphic Hymn to Apollo (paean)",
  "maker": "Athenaios son of Athenaios (\"an Athenian, son of an Athenian\": name or ethnic, the scholars still argue)",
  "made": "Delphi, 128 BCE, for the Athenian Pythaïs",
  "object": "inscribed on the south wall of the Athenian Treasury at Delphi (Delphi Archaeological Museum)",
  "words": "",
  "played": "kithara and aulos together (heterophony), the drone beneath",
  "score": {
   "source": "Wikimedia Commons, 1st delphic hymn.mid",
   "page": "https://commons.wikimedia.org/wiki/File%3A1st_delphic_hymn.mid",
   "licence": "Public domain",
   "author": "User:Rnabet"
  },
  "arr": {
   "tempo": 0.9,
   "gap": 1.6,
   "room": {
    "rt60": 2.2,
    "wet": 0.24
   },
   "passes": [
    {
     "parts": [
      {
       "instr": "kithara",
       "chs": [
        0
       ],
       "gain": 1.0,
       "pan": -0.25
      },
      {
       "instr": "aulos",
       "chs": [
        1
       ],
       "gain": 0.55,
       "pan": 0.3
      }
     ],
     "drone": {
      "gain": 0.18
     }
    },
    {
     "parts": [
      {
       "instr": "aulos",
       "chs": [
        1
       ],
       "gain": 0.75,
       "pan": 0.2
      },
      {
       "instr": "kithara",
       "chs": [
        0
       ],
       "gain": 0.8,
       "pan": -0.3,
       "oct": -1
      }
     ],
     "drone": {
      "gain": 0.24
     }
    }
   ]
  }
 },
 "anc_delphic1b": {
  "ancient": true,
  "cueOnly": false,
  "midi": "assets/music/ancient/delphic1b.mid",
  "title": "First Delphic Hymn, on the hydraulis",
  "maker": "Athenaios son of Athenaios; the water organ after Ktesibios of Alexandria",
  "made": "Delphi, 128 BCE (in 90 BCE Antipatros of Eleutherna won at Delphi on the hydraulis: an inscription)",
  "object": "the hymn: the Athenian Treasury, Delphi; the organ: Hero, Pneumatica 1.42; the Aquincum organ (228 CE)",
  "words": "",
  "played": "hydraulis (three ranks), krotala",
  "score": {
   "source": "Wikimedia Commons, Primeiro Hino Délfico.mid",
   "page": "https://commons.wikimedia.org/wiki/File%3APrimeiro_Hino_D%C3%A9lfico.mid",
   "licence": "Public domain",
   "author": "by an anonymous Athenian for the Pythian Games. midi sequence by tetraktys (talk) 00:40, 16 December 2009 (UTC)"
  },
  "arr": {
   "tempo": 0.95,
   "gap": 1.2,
   "room": {
    "rt60": 2.6,
    "wet": 0.28
   },
   "passes": [
    {
     "parts": [
      {
       "instr": "hydraulis",
       "gain": 1.0,
       "pan": 0
      }
     ]
    },
    {
     "parts": [
      {
       "instr": "hydraulis",
       "gain": 0.9,
       "pan": -0.1
      },
      {
       "instr": "syrinx",
       "tracks": [
        1
       ],
       "oct": 1,
       "gain": 0.35,
       "pan": 0.35
      }
     ],
     "beat": {
      "instr": "krotala",
      "every": 0.77,
      "accent": 5,
      "gain": 0.35
     }
    }
   ]
  }
 },
 "anc_gutthiuda": {
  "ancient": true,
  "cueOnly": true,
  "midi": "assets/music/ancient/gutthiuda.mid",
  "title": "A Gothic drone",
  "maker": "composed for ALTARCATION",
  "made": "no Gothic notation survives; the shape is Tacitus, Germania 3, and Jordanes on ancestral song",
  "object": "none. There is no stone and no score.",
  "words": "saggws. saggws. sa þiudans standiþ.",
  "played": "a drone under four notes, slow, on the lyre this game already has",
  "score": {
   "source": "Tacitus, Germania 3 (the barditus); Jordanes, Getica (ancestral song). The notes were written here.",
   "page": "",
   "licence": "composed for ALTARCATION",
   "author": "ALTARCATION"
  },
  "arr": {
   "tempo": 0.72,
   "gap": 0.8,
   "seed": 16,
   "room": {
    "rt60": 2.4,
    "wet": 0.22
   },
   "passes": [
    {
     "parts": [
      {
       "instr": "aulos",
       "chs": [
        1
       ],
       "gain": 0.55,
       "pan": 0
      }
     ],
     "drone": {
      "instr": "aulos",
      "gain": 0.2
     }
    },
    {
     "parts": [
      {
       "instr": "lyra",
       "chs": [
        0
       ],
       "gain": 0.85,
       "pan": -0.15
      },
      {
       "instr": "aulos",
       "chs": [
        1
       ],
       "gain": 0.4,
       "pan": 0.2
      }
     ],
     "drone": {
      "instr": "aulos",
      "gain": 0.28
     }
    }
   ]
  }
 },
 "anc_limenios": {
  "ancient": true,
  "cueOnly": true,
  "midi": "assets/music/ancient/limenios.mid",
  "title": "Limenios, the opening",
  "maker": "Jan, Musici scriptores graeci, supplement 1899, p. 23",
  "made": "128 BCE, the second Delphic hymn. The opening bars, read twice from that page.",
  "object": "the Athenian Treasury at Delphi",
  "words": "Ἴτ' ἐπὶ τηλέσκοπον τάνδε Παρνασίαν, δικώρυφον κλειτύν.",
  "played": "the vocal line on the lyre. No piano part.",
  "score": {
   "source": "Jan, supplement 1899, p. 23. Vocal line only. The 1897 piano accompaniment was not used.",
   "page": "",
   "licence": "public-domain edition, pitches read into our MIDI",
   "author": "Jan, Musici scriptores graeci, supplement 1899, p. 23"
  },
  "arr": {
   "tempo": 0.85,
   "gap": 0.3,
   "seed": 23,
   "room": {
    "rt60": 2.2,
    "wet": 0.18
   },
   "passes": [
    {
     "parts": [
      {
       "instr": "lyra",
       "chs": [
        0
       ],
       "gain": 0.9,
       "pan": 0
      }
     ]
    }
   ]
  }
 },
 "anc_sun": {
  "ancient": true,
  "cueOnly": true,
  "midi": "assets/music/ancient/sun.mid",
  "title": "Mesomedes, Hymn to the Sun, lines 7 and 8",
  "maker": "Jan, Musici scriptores graeci, supplement 1899, p. 49",
  "made": "Hadrian's time. Later than 404. The staff on that page begins at line 7.",
  "object": "none. The hymn is from the manuscripts.",
  "words": "Χιονοβλεφάρου πάτερ Ἀοῦς, ῥοδόεσσαν ὃς ἄντυγα πώλων.",
  "played": "the vocal line on the lyre",
  "score": {
   "source": "Jan, supplement 1899, p. 49, lines 7 and 8, read twice.",
   "page": "",
   "licence": "public-domain edition, pitches read into our MIDI",
   "author": "Jan, Musici scriptores graeci, supplement 1899, p. 49"
  },
  "arr": {
   "tempo": 0.8,
   "gap": 0.3,
   "seed": 7,
   "room": {
    "rt60": 2.6,
    "wet": 0.22
   },
   "passes": [
    {
     "parts": [
      {
       "instr": "lyra",
       "chs": [
        0
       ],
       "gain": 0.9,
       "pan": 0
      }
     ]
    }
   ]
  }
 },
 "anc_nikkal": {
  "ancient": true,
  "cueOnly": true,
  "midi": "assets/music/ancient/nikkal.mid",
  "title": "A guess toward Nikkal",
  "maker": "composed for ALTARCATION",
  "made": "the Hurrian hymn h.6 has no agreed pitches. This line is ours.",
  "object": "a clay tablet from Ugarit. Its notes are not these.",
  "words": "",
  "played": "four short phrases on the lyre",
  "score": {
   "source": "No pitch reading was copied. The voice says it is a guess.",
   "page": "",
   "licence": "composed for ALTARCATION",
   "author": "ALTARCATION"
  },
  "arr": {
   "tempo": 0.7,
   "gap": 0.4,
   "seed": 6,
   "room": {
    "rt60": 1.8,
    "wet": 0.16
   },
   "passes": [
    {
     "parts": [
      {
       "instr": "lyra",
       "chs": [
        0
       ],
       "gain": 0.85,
       "pan": 0
      }
     ]
    }
   ]
  }
 }
};
