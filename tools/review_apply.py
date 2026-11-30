#!/usr/bin/env python3
"""Apply one LOOK at the built contact sheets (docs/contact/built-<work>.jpg) to the art gates.

  python tools/review_apply.py            # applies REVIEWS (every dated round below; re-running is harmless)

Three verdicts per file, all written down so the next sitting does not look twice:
  DELETE   not the work at all (a pond, a monastery, a snail, a political poster): the download and its provenance
           record are removed, and assets_src/pd/DELETED.json keeps the name so no crawl fetches it again.
  EXCLUDE  the work, but wrong on a wall (people, printed text or digits, maps, plans, Roman additions, museum halls):
           docs/contact/excluded.json {name: why}; build_art.py never offers it again.
  KEEP     looked at and good: appended to docs/contact/built-<work>.viewed.txt, the ship build's gate.
Names may be given by an unambiguous prefix (sheet listings truncate long names); a prefix that matches nothing or
more than one file stops the run.
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets_src", "pd")
CONTACT = os.path.join(ROOT, "docs", "contact")
FOLDER = {"olympia": "olympia_altis", "pergamon": "pergamon_acropolis", "nineveh": "nineveh_palaces"}

# 2026-11-04, sitting 3, round 1: all eighteen sheets after the crawls of the day (Claude, looking at each tile)
R1 = {
    "bassae": {
        "delete": {"bassa-al-centre-de-fauna-de-torreferrussa": "a Catalan wildlife-centre pond ('bassa')",
                   "vista-dels-flamencs": "flamingos at a Catalan pond", "instal-lacions-d-ungulats": "deer at a Catalan wildlife centre"},
        "exclude": {"temple-of-apollo-epicurius-from-greek-pictures": "printed text above the engraving",
                    "edward-lear-temple-apollo-in-bassae": "a printed museum label along the bottom",
                    "temple-of-apollo-at-bassai-from-the-nw-by-paul-des-granges-1869.jpg": "printed caption (its crop is kept)",
                    "bassai-sculptures-from-the-temple-of-apollo-429-400-bc-greece-d2fa633e": "museum hall, a visitor's arm",
                    "bassae-phiglie-temple-d-apollon-fa-ade-sud-gl-iv-h-2-cropped.jpg": "the same photograph as the des Granges south crop"},
        "keep": ["temple-of-apollo-epicurius-bassae-nm2007", "temple-of-apollo-at-bassai-from-the-nw-by-paul-des-granges-1869-crop",
                 "temple-of-apollo-at-bassai-from-the-s-by-paul-des-granges-1869-crop", "narrative-of-a-journey-through-greece-in-1830",
                 "bassai-sculptures-from-the-temple-of-apollo-429-400-bc-greece-6d619137",
                 "temple-of-apollo-at-bassai-from-the-n-by-paul-des-granges-1869-crop", "epikourios-apollo-temple-east-side"],
    },
    "parthenon": {
        "delete": {"nautical-diagram-of-the-sinking-of-the-elgin-marbles": "an Admiralty chart of a shipwreck",
                   "diagram-of-the-sinking-of-the-elgin-marbles": "a sketch map of a shipwreck",
                   "jefferson-building-putti": "the Library of Congress, Washington"},
        "exclude": {"parthenon-psf": "clip-art line drawing (reads as a cartoon on a wall)",
                    "part-of-the-parthenon-frieze-wood-engraving-wellcome-v0013508": "printed caption",
                    "esselborn2-dib-032": "labelled architectural elevation",
                    "heads-of-the-horses-in-the-elgin-marbles": "handwriting across the etching",
                    "parthenon-acropolis-athens-greece-93b07ee2": "the Acropolis slope and scaffolding, not the temple",
                    "zigzag-journeys-in-the-levant": "printed caption", "architectural-details-of-the-portico-of-the-parthenon": "labelled drawing",
                    "parthenon-acropolis-athens-greece-a1ea7045": "aerial of a ruin field"},
        "keep": ["parth-non-plaque-de-la-frise-des-panath-n-es-c-t-nord-4", "parth-non-plaque-de-la-frise-des-panath-n-es-c-t-nord-1",
                 "parth-non-plaque-de-la-frise-des-panath-n-es-c-t-nord-3", "parth-non-plaque-de-la-frise-des-panath-n-es-c-t-nord-2",
                 "parth-non-plaque-de-la-frise-des-panath-n-es-c-t-nord-gl"],
    },
    "mausoleum": {
        "delete": {},
        "exclude": {"halicarnassus-mosaic-of-phobos-livius": "a Roman villa mosaic, not the Mausoleum",
                    "woodcut-illustration-of-artemisia-ii": "blackletter text", "the-tomb-of-mausolus-lacma": "Latin caption",
                    "halicarnassus-mausoleum.jpg": "a visitor sitting on a drum",
                    "halicarnassus-mosaic-of-the-city-goddess-livius": "a Roman villa mosaic",
                    "the-british-museum-the-entrance-facade-during-the-delivery": "printed caption; the British Museum",
                    "art-mise-met-dp818808": "engraved caption", "corin-holding-a-fragment": "a person"},
        "keep": ["mausoleum-at-halicarnassus-cd7a7031", "mausoleum-at-halicarnassus-c62b8690", "mausoleum-at-halicarnassus-11cc995d",
                 "mausoleum-at-halicarnassus-67e11394", "mausoleum-at-halicarnassus-4c147dd5", "amazonomaquia-1ca814bd",
                 "mausoleum-of-halicarnassus-excavation-of-north-side", "mausoleum-of-halicarnassus-2004"],
    },
    "persepolis": {
        "delete": {"khamenei-poster-at-persepolis": "a political poster"},
        "exclude": {"ch-nb-persien-persepolis-nomaden": "nomads' camp: people", "20081014-l1010789-51179120613": "a visitor at the gate",
                    "ruinen-von-persepolis-1920-55": "a badly stained print", "a-history-of-all-nations": "printed caption",
                    "apadana-persepolis-iran-b7ae5507": "photographer's watermark text",
                    "reconstruction-of-the-palace-complex-in-persepolis-1973": "museum hall (a fire extinguisher)",
                    "persepolis-palace-of-darius-west-entrance-inscription": "a whole slab of inscription reads as text"},
        "keep": ["armenian-livius", "persepolis-iran-8", "persepolis-iran-6", "persepolis-iran-9", "parthian-livius",
                 "gate-of-all-nations-persepolis-51179120943", "gandaran-livius", "lydian-tribute-bearers-on-the-apadana-staircase"],
    },
    "numantia": {
        "delete": {"berraco-church-blossom": "a plant called 'palo berraco'", "antim-monastery-oct-2006-2-": "a Bucharest monastery",
                   "antim-monastery-oct-2006-11-": "a Bucharest monastery", "antim-monastery-oct-2006-10-": "a Bucharest monastery",
                   "antim-monastery-oct-2006-3-": "a Bucharest monastery", "la-moderna-numancia": "a nineteenth-century battle painting",
                   "35-numantia-1-14-1-83c-42a-17k2-77b204c2.jpg": "a map-app screenshot with its copyright text"},
        "exclude": {"verraco-bero-c1fd5a37": "a person touching the boar", "verraco-294bd5d5": "a child beside the boar",
                    "verraco-bero-14cd4252": "a person at the edge", "toros-o-verracos": "museum shelves",
                    "moneda-ibera-mapa-de-profundidad": "lettering on the coin", "torque-23523873519": "a small object, not a wall",
                    "plato-52123169017": "an unidentified dish"},
        "keep": ["numancia-soria-8d931172"],
    },
    "khorsabad": {
        "delete": {"assyrian-winged-bull-png-sticker": "a clip-art sticker with its transparency grid baked in",
                   "the-invisible-enemy-should-not-exist-4-4937ffe7.jpg": "a 2018 London artwork, not Khorsabad", "the-invisible-enemy-should-not-exist-1-2e538e32.jpg": "the same 2018 artwork in Trafalgar Square"},
        "exclude": {"esselborn2-dib-019": "handwritten and printed captions", "west-asiatic-architecture-74": "labelled plans",
                    "reconstructed-model-of-palace-of-sargon": "printed caption", "sacred-geography-and-antiquities-1872": "people in the foreground"},
        "keep": ["khorsabad-palace-courtyard-reconstruction", "feathers-b885c504"],
    },
    "pergamon": {
        "delete": {},
        "exclude": {"anatolia-turkey-8021fb68": "a hazy landscape, half sky", "stoa-of-attalos-ancient-agora-of-athens": "Athens, rebuilt in the 1950s",
                    "greece-altar-on-the-acropolis-of-pergamon-6cc54a5e": "printed caption", "pergamon-plus-poppy": "the Roman Trajaneum against the sky",
                    "pergamon-altar-on-a-coin-livius": "lettering on the coin", "pergamon-theater-attalus-iii-philometor-livius": "a portrait head"},
        "keep": ["pergamon-altar-auge-establishes-the-cult-of-athena-livius", "pergamon-altar-zeus-livius"],
    },
    "nineveh": {
        "delete": {},
        "exclude": {"history-of-egypt-chaldea-syria-babylonia-and-assyria-1903": "printed caption",
                    "01930-j-diske-fanger-assyrisk-billede": "a modern line drawing (reads as clip art)",
                    "ridpath-s-universal-history": "printed caption, a modern crowd", "lamassu-al-british-museum-1852": "printed caption, a Victorian crowd"},
        "keep": ["archers-on-bas-relief-from-sennacherib-s-palace-f33744ee", "drawing-of-the-siege-of-lachish-from-the-ninevah-expedition",
                 "drawing-of-sennacherib-before-city-of-lachish", "london-11-0313-08-british-museum", "relief-depicting-a-cavalryman-crossing-a-stream",
                 "neo-assyrian-bas-relief-nineveh-palace-of-sennacherib-63c3e12e", "neo-assyrian-bas-relief-nineveh-palace-of-sennacherib-ba8167d0",
                 "nineveh-palace-of-senacherib-lachish-room-2-livius", "nineveh-palace-of-a-urbanipal-a-urbanipal-s-lion-hunt-5-livius",
                 "assyrian-relief-of-an-attack-on-an-enemy-town-from-kalhu", "neo-assyrian-bas-relief-siege-of-lachish-and-khorsabad-c63f101f"],
    },
    "olympia": {
        "delete": {},
        "exclude": {"ruins-of-olympia-greece-2-72131be5": "visitors", "olympia-nymphaeum-of-herodes-atticus-livius": "Roman, 2nd century CE",
                    "in-wall-heating-system": "Roman baths", "archaeological-site-of-olympia-model-philippeion-temple": "labels on the model",
                    "philippeion-zu-olympia": "labelled elevation with a scale"},
        "keep": ["olympia-katakolon-greece-12", "olympia-11.jpg", "ruins-of-olympia-greece-3-8ad5ba11", "ruins-of-olympia-greece-4-882b99e9",
                 "olympia-23.jpg", "olympia-katakolon-greece-13", "ruins-of-olympia-greece-5-afd7a5bf", "olympia-9.jpg",
                 "lizard-at-temple-of-hera-olympia", "olympia-temple-of-zeus-columns-livius"],
    },
    "babylon": {
        "delete": {},
        "exclude": {"schedelsche-weltchronik-d-025": "a page of blackletter text", "1.jpg": "an unidentified engraving", "2.jpg": "an unidentified engraving",
                    "athanasius-kircher-turris-babel": "a lettered banner (and a fantasy tower)",
                    "the-story-of-the-greatest-nations": "Belshazzar's feast: people", "ridpath-s-universal-history": "printed caption, people",
                    "iraq-babylon-the-ishtar-gate-loc-matpc-07385": "the same photograph as ishtar-gate.jpg, with a man in it",
                    "no-known-restrictions-ishtar-gate-iraq-from-matson": "the same photograph again",
                    "cylinder-seal-and-sketch-depicting-nergal": "script and a sketch", "eclectic-chronicle": "a hand copy of a tablet: script"},
        "keep": ["nabu-kudurri-usur", "ishtar-gate.jpg", "the-ishtar-gate-of-ancient-babylon-reconstructed-with-original-bricks",
                 "an-auroch-symbol-of-adad", "lions-along-the-processional-way", "babylon-the-city-wellcome", "ishtar-gate-of-babylon-6th-cent-bce-ny-carlsberg"],
    },
    "kizil": {
        "delete": {},
        "exclude": {"caves-1-17-kizil-in-1912-and-2015": "modern doors and stairs on the cliff", "kizil-group-with-the-chimney-cave-a": "printed captions",
                    "corbelled-ceiling-caves": "cave numbers painted on the rock", "cave-of-the-16-sword-bearers-plan": "a plan",
                    "kizil-group-with-the-chimney.jpg": "a plan", "cave-with-the-fresco-floor-plan": "a plan"},
        "keep": ["cave-of-the-zebu-cart-zebu-cart-mural", "a-cave-at-kizil.jpg", "a-cave-at-kizil-entrance-lunette-detail"],
    },
    "cerveteri": {
        "delete": {"cistus-incanus-necropoli-della-banditaccia": "a flowering shrub", "necropolis-of-the-banditaccia-5c57100d": "a snail"},
        "exclude": {"necropolis-of-the-banditaccia-ec5dc84f": "a numbered tag on the stone", "necropolis-of-the-banditaccia-9a4f3d77": "a person",
                    "republican-rome-her-conquests": "the modern town", "cerveteri-museo-nazionale-cerite-05": "museum hall and a sign",
                    "cerveteri-museo-nazionale-cerite-00": "the medieval castle", "cerveteri-museo-nazionale-cerite-03": "a medieval street",
                    "cerveteri-tomb-9f246b41": "visitors"},
        "keep": ["cerveteri-tomb-ec4d64eb", "necropolis-of-the-banditaccia-5c50eda7", "cerveteri-tomb-b2b27227", "herakles-kerberos-eurystheus-louvre-e701",
                 "cerveteri-tomb-ab939a1d", "cerveteri-tomb-f8e081af", "necropolis-of-the-banditaccia-10107dc9"],
    },
    "chysauster": {
        "delete": {"lanyon-quoit-10": "a National Trust sign", "zennor-cornwall": "a modern village and car park"},
        "exclude": {"the-holy-well-carn-euny-ancient-settlement-cornwall-ae0215ee": "a sign and rags on a tree", "lanyon-quoit-09": "carved letters",
                    "the-holy-well-carn-euny-ancient-settlement-cornwall-cb24ef68": "the medieval holy well, not the village",
                    "druidical-antiquities-1785": "engraved labels", "the-fogu-carn-euny-ancient-settlement-cornwall-ffdd2327": "a visitor"},
        "keep": ["the-fogu-carn-euny-ancient-settlement-cornwall-1c74593c", "chysauster-a42730da", "the-fogu-carn-euny-ancient-settlement-cornwall-3f098655",
                 "the-fogu-carn-euny-ancient-settlement-cornwall-6253992f", "chysauster-a0ac611d", "chysauster-e6a2e937", "chysauster-cee93437"],
    },
    "gobekli": {
        "delete": {"date-palm-fruit-on-the-ephesian-artemis": "a captioned figure about Ephesus"},
        "exclude": {"g-bekli-tepe-1.jpg": "the modern shelter roof fills the view", "g-bekli-tepe-5.jpg": "the modern shelter roof",
                    "g-bekli-tepe-4.jpg": "the modern shelter roof", "edessa-mosaic-of-a-lady-livius": "a Roman mosaic from Urfa",
                    "the-archaeological-site-of-g-bekli-tepe-main-excavation-area": "an aerial",
                    "figurine-of-helios-livius": "Roman", "capital-in-marine-style-livius": "Roman"},
        "keep": ["g-bekli-tepe-3.jpg", "g-bekli-tepe-2.jpg", "vogelmenschenrelief-kalkstein", "wildschweinskulptur-kalkstein"],
    },
    "jericho": {
        "delete": {"jericho-tel-sultan-k-387": "a cable-car station"},
        "exclude": {"tell-es-sultan.jpg": "an aerial", "mount-of-temptation-from-jericho": "a person", "jericho-2-110-tel-sultan": "a sign",
                    "jericho-tel-sultan-k-407": "the modern monastery on the cliff"},
        "keep": ["2010-06-16-11-12-30-israel-jericho-jh-52791553820", "2010-06-16-11-08-04-israel-jericho-jh-52791612433", "jericho-2-085-tel-sultan",
                 "2010-06-16-11-17-35-israel-jericho-jh-52790606357", "tell-es-sultan-b4b993ea", "jericho-2-112-tel-sultan", "jericho-tel-es-sultan3"],
    },
    "knossos": {
        "delete": {},
        "exclude": {"limenas-chersonisou": "Malia, and a crowd", "knossos-paleis-muurschildering-van-tribune": "a printed caption bar"},
        "keep": ["knossos-nordostmagazine-04", "minoan-pavements-and-walls-in-knossos", "knossos-nordostmagazine-06",
                 "knossos-k-nigliche-gem-cher-obergeschoss-01", "knossos-01.jpg", "knossos-s-dwesteingang-04", "creta-palazzo-di-cnosso",
                 "knossos-s-dwesteingang-02", "cnossos-4-staircase", "knossos-k-nigliche-gem-cher-obergeschoss-02",
                 "knossos-k-nigliche-gem-cher-abfluss-03", "knossos-k-nigliche-gem-cher-abfluss-04", "knossos-k-nigliche-gem-cher-abfluss-05"],
    },
    "ur": {
        "delete": {},
        "exclude": {"ur-excavations-1900": "printed caption", "ziggurat-at-eridu": "Eridu, not Ur", "ziggurat-of-ur-59597681": "a museum display panel",
                    "british-museum-46398719262": "museum case and wall", "standard-of-ur-battle-scene": "museum case",
                    "the-standard-of-ur-c-2500-bc-856970ba": "museum case", "young-attendant-wearing-gold-headdress": "human remains",
                    "denis-bourez-british-museum": "a steeply skewed view"},
        "keep": ["standard-of-ur-war", "standard-of-ur-peace-side", "standard-of-ur-bm-u-11164", "ur-mosaic", "ur-chariot", "british-museum-44632298990"],
    },
    "cashtal": {
        "delete": {},
        "exclude": {"a-manx-wild-boar-on-maughold-cross-133": "a painted catalogue number (133) on the stone: digits"},
        "keep": ["king-orry-s-grave-laxey"],
        "unkeep": ["a-manx-wild-boar-on-maughold-cross-133"],
    },
}
# 2026-11-04, round 2: the second page of the thin works (build_art.py --unseen --fresh --only ...: only names nobody had
# looked at yet). Göbekli Tepe and Cashtal had nothing further to show.
R2 = {
    "numantia": {
        "delete": {"fountain-pool-of-the-inner-courtyard-mezquita-cordoba": "the Mezquita of Córdoba", "mezquita-in-cordoba-spain": "the Mezquita of Córdoba",
                   "monnaie-imitation-arverne-bronze-atelier-incertain-gaule-btv1b8550370c-1-of-2": "a Gaulish coin",
                   "monnaie-imitation-arverne-bronze-atelier-incertain-gaule-btv1b8550370c-2-of-2": "a Gaulish coin",
                   "antim-monastery-oct-2006-7-": "a Bucharest monastery", "numancia-4-0219deda": "a naval rescue (the ship Numancia)",
                   "euploea-pierreti-numantia-fruhstorfer-1910-6fa89d83.jpg": "butterfly specimen labels (Leiden)", "euploea-pierreti-numantia-fruhstorfer-1910-8f253997.jpg": "butterfly specimen labels (Leiden)", "euploea-pierreti-numantia-fruhstorfer-1910-c3e5e556.jpg": "butterfly specimen labels (Leiden)", "euploea-pierreti-numantia-fruhstorfer-1910-f521e9b1.jpg": "butterfly specimen labels (Leiden)"},
        "exclude": {"styles-of-ornament-exhibited-in-designs": "a numbered ornament plate", "2905-arracada": "an Iberian earring, not Numantia",
                    "albacete-museo-provincial-4": "museum hall", "soria-material-gr-fico-ruinas-de-numancia": "printed postcard caption",
                    "scipio-en-de-bruid-van-numantia": "engraved caption, people (and the story is New Carthage)",
                    "cup-skyphos-ib-rico": "a cup, not a wall", "numancia-soria-4b6bfb78": "a modern weaving"},
        "keep": ["083-numancia-bb2a941f", "077-numancia-789630bc"],
    },
    "khorsabad": {
        "delete": {},
        "exclude": {"lamassu-from-khorsabad-7244dc16": "visitors in the gallery"},
        "keep": ["mus-e-du-louvre-paris-b105fae2", "relief-head-eunuch-gypsum-dur-sharrukin", "khorsabad-relief-of-sargon-and-sennacherib-king-sargon-livius",
                 "relief-head-bearded-man-gypsum-dur-sharrukin", "mus-e-du-louvre-paris-326e427c", "periodo-neo-assiro-fasce-bronzee",
                 "mus-e-du-louvre-paris-9622b18f", "mus-e-du-louvre-paris-1030bdd3", "khorsabad-relief-of-courtiers-livius",
                 "khorsabad-relief-of-sargon-ii-livius", "sargon-ii-khorsabad-louvre-14012018-1", "khorsabad-relief-of-a-horse-livius",
                 "khorsabad-head-of-a-lamassu-livius", "neo-assyrian-stone-relief-from-khorsabad-palace-of-sargon-ii-721-705-bc-709aa7a9",
                 "khorsabad-relief-of-two-courtiers-livius"],
    },
    "parthenon": {
        "delete": {},
        "exclude": {"vue-de-l-acropole-parth-non-vieux-temple-erechth-ion": "an archive stamp and number", "elgin-marbles-british-museum-2": "mostly bare museum wall",
                    "elgin-marbles-british-museum-1": "museum hall", "parth-non-reconstitution-du-fronton-ouest": "a mounted print, mostly mount",
                    "vue-nord-est-du-parth-non": "printed caption on the mount", "elgin-marbles-d2dfd916": "a gallery label",
                    "parth-non-reconstitution-du-fronton-est-2": "handwriting on the mount", "acropolis-of-athens-under-clouds": "a crowd of visitors"},
        "keep": ["parth-non-plaque-de-la-frise-des-panath-n-es-c-t-est-gl-i-a-b-96-328", "elgin-marbles-13890456", "parthenon-acropolis-of-athens-2",
                 "parth-non-plaque-de-la-frise-ionique-des-panath-n-es-c-t-nord-1-gl-i-a-b-91-333",
                 "parth-non-plaque-de-la-frise-ionique-des-panath-n-es-c-t-nord-gl-i-a-b-90", "cyclopedia-of-architecture-carpentry-and-building",
                 "acropolis-athens-02", "the-parthenon-3473190054"],
    },
    "kizil": {
        "delete": {},
        "exclude": {"cave-4-figures": "line drawings with printed captions", "kizil-caves-painters": "a museum label", "cave-of-the-stairs": "a survey photo (cave numbers)",
                    "cave-of-the-prayer-wheel-motifs": "drawings with printed captions", "german-expedition-at-kizil-cave-4": "the 1906 expedition: people",
                    "cave-with-the-fresco-floor-motifs": "printed figure caption", "warrior-statuettes-from-kizil": "small figurines, not a wall",
                    "kizil-caves-kuqa-xinjiang-china-panoramio": "modern facades and visitors", "location-of-the-cave-group": "a map",
                    "cave-92-121-paul-pelliot-1907": "a survey photo (cave numbers)"},
        "keep": ["tocharian-devotee-cave-118-kizil", "kizil-knights-bdce-812", "peinture-murale-guimet-151107-2", "kizil-first-period-300-395-ce",
                 "horseman-and-deities-on-chariot", "kizil-knights-and-monks"],
    },
    "bassae": {
        "delete": {"mirant-la-fauna-de-la-bassa-de-centre": "a bird-watcher at a Catalan pond", "dr-samah-bassas": "a 2016 conference photograph",
                   "cigonya-alemanya-de-pas-a-la-bassa": "a stork at a Catalan pond", "mirant-la-fauna-de-la-bassa-des-de-l-observatori": "a bird-watcher",
                   "cigonya-salvatge-emprenent-el-vol": "a stork in flight"},
        "exclude": {"temple-of-apollo-at-bassai-from-the-s-by-paul-des-granges-1869.jpg": "printed caption (its crop is kept)",
                    "bassae-phiglie-temple-d-apollon-fa-ade-sud-gl-iv-h-2.jpg": "printed caption", "ith-me-et-mess-ne-arm-vi-15": "printed caption",
                    "temple-of-apollo-at-bassai-from-the-n-by-paul-des-granges-1869.jpg": "printed caption (its crop is kept)",
                    "bassae-phiglie-le-temple-d-apollon-avec-la-montagne-ithome": "printed caption",
                    "the-temple-of-apollo-at-bassae-ia-mma": "the same watercolour as met-dp820952"},
        "keep": ["edward-lear-1812-1888-the-temple-of-apollo-at-bassae-460-fitzwilliam", "the-temple-of-apollo-epicurius-at-bassae-by-edward-dodwell",
                 "epikourios-apollo-temple-west-side", "the-temple-of-apollo-at-bassae-met-dp820952"],
    },
    "persepolis": {
        "delete": {"pescader-as-santiago-chi": "a fish market in Santiago de Chile"},
        "exclude": {"vmz-523-01-049-antoin-sevruguin": "printed caption", "ch-nb-persien-persepolis-automobil": "an exhibition wall of photographs",
                    "apadana-staircase-a857eb39": "the modern shelter roof", "takhtejamshid-1184": "modern scaffolding", "img.jpg": "a group of people",
                    "030614-perspolice-img-1273-2": "a visitor", "ch-nb-persien-persepolis-ausgrabungen-u-menschen": "an exhibition wall, people"},
        "keep": ["persepolis-997009158123505171", "sogdian-tribute-bearers-on-the-apadana-staircase-14", "persepolis-hall-of-100-columns-relief-of-carriers-livius",
                 "persepolis-panoramio-15", "persepolis-apadana-east-stairs-southern-part-lydians-1-livius", "bas-relief-of-lion-attacking-bull-persepolis",
                 "ahura-mazda-5e9e2380", "tribute-bearers-on-the-apadana-staircase-20", "persepolis-apadana-east-stairs-southern-part-sogdians-2-livius"],
    },
    "babylon": {
        "delete": {"original-1863-sheet-music-cover-of-babylon-is-fallen": "American sheet music"},
        "exclude": {"the-bible-hand-book-an-introduction": "printed caption", "completed-scale-paper-model-of-the-ishtar-gate": "a paper model in a glass case",
                    "history-of-darius-the-great-1850": "printed caption"},
        "keep": ["l-p-oroszl-n-a-babil-ni-felvonul-si-tr-l.jpg", "babilonesi-drago-mushhushshu", "glazed-brick-panel-showing-a-roaring-lion",
                 "babylon-1932", "discoveries-among-the-ruins-of-nineveh-and-babylon", "the-procession-street-of-babylon-38927520034",
                 "35-ishtar-gate-8d9536e8", "l-p-oroszl-n-a-babil-ni-felvonul-si-tr-l-2", "striding-bull-from-ishtar-gate", "ishtar-gate-sirrush",
                 "processional-way-babylon-ca-575-bce", "l-p-oroszl-n-a-babil-ni-felvonul-si-tr-l-3"],
    },
    "mausoleum": {
        "delete": {},
        "exclude": {"p4270588": "the modern town and a car", "mausoleum-at-halicarnassus-6f63191d": "an unidentified night render",
                    "mausoleum-at-halicarnassus-502575c3": "a Roman floor mosaic", "artemisia-building-the-mausolaeum-simon-vouet": "a Baroque painting: people",
                    "mausoleum-at-halicarnassus-fae9998f": "a museum model against a teal wall", "horse-hoof-from-the-summit": "a fragment, not a wall",
                    "brianna-holding-a-fragment": "a person", "halicarnassus-mausoleum-model-livius": "a museum model on a table"},
        "keep": ["mausoleum-panoramio-tom-pet-k", "hellenic-war-museum-plaster-cast-of-frieze", "halicarnassus-mausoleum-relief-of-an-amazonomachy-5-livius",
                 "halicarnassus-mausoleum-lion-2-livius"],
    },
}
# 2026-11-04, round 3: Numantia's third page (the Openverse queries "Celtiberian", "verraco", "Iberian sculpture" drew
# Iberian museum objects and Spanish monuments from everywhere; tools/fetch_openverse.py's queries were narrowed).
R3 = {
    "numantia": {
        "delete": {"santa-maria-la-blanca-4": "a synagogue in Toledo", "img-9997-2f4dda30": "a street in Segovia",
                   "euploea-netscheri-numantia-fruhstorfer-1910-af373e22.jpg": "butterfly specimen labels (Leiden)",
                   "euploea-netscheri-numantia-fruhstorfer-1910-38fcb919.jpg": "butterfly specimen labels (Leiden)",
                   "intricate-ceiling-decoration-of-the-mezquita-cordoba": "the Mezquita of Córdoba",
                   "vomiting-lion-fountain-segovia": "a fountain in Segovia", "35-numantia-1-14-1-83c-42a-17km2-fb32f26c.jpg": "a map-app screenshot",
                   "antim-monastery-oct-2006-9-": "a Bucharest monastery"},
        "exclude": {"cup-skyphos-ib-ric-bmvb": "a cup, not a wall", "museu-dom-diogo-de-sousa-17": "a museum case and its label",
                    "vaso-ib-rico-50053297408": "a vase, not a wall", "museo-provincial-de-teruel": "bowls in a museum",
                    "muro-soria-aa0b6a58": "a landscape, mostly sky", "collar-celt-bero": "a necklace, not a wall", "cabezas-ib-ricas": "museum heads"},
        "keep": ["numancia-soria-a6e7ae52"],
    },
}
# 2026-11-04, round 4 (sitting 4): fresh pages of the files the Commons crawl landed after round 3, thin works first.
R4 = {
    "numantia": {
        "delete": {"vno-tinto-numanthia": "a bottle of wine called Numanthia", "sphynx-like-sculpture-in-segovia": "a sculpture in Segovia"},
        "exclude": {"museu-dom-diogo-de-sousa-12": "torcs in a museum case", "torque-28808651063": "a torc, not a wall",
                    "20070522-madrid-lady-of-elche": "the Lady of Elche: Iberian, not Numantia", "leon-15-museo-by-dpc": "a small bronze, not a wall",
                    "horse-lacma-m-76-97-884": "a small bronze, not a wall", "torques-2-idade-do-ferro": "a torc, not a wall",
                    "timiaterio-31277404078": "an incense burner in a case", "produzione-iberica-sombrero-de-copa": "a vase, not a wall",
                    "plano-de-las-ruinas-de-numancia": "a printed plan with lettering"},
        "keep": ["numancia-soria-f255c2a2"],
    },
    "cerveteri": {
        "delete": {"stadio-galli-cerveteri": "a football stadium", "ceri-img-7374": "a street of modern Ceri"},
        "exclude": {"cerveteri-museo-nazionale-cerite-06": "museum hall", "cerveteri-tomb-bfa6c378": "a small sign on the tomb",
                    "cerveteri-tomb-83cfe372": "a modern walkway", "ceri-img-7317": "a road sign", "eurytios-krater-louvre-e635": "painted name labels: letters",
                    "necropolis-of-the-banditaccia-337d643d": "a visitor", "cerveteri-museo-nazionale-cerite-04": "museum hall",
                    "cerveteri-museo-nazionale-cerite-02": "the castle and a car", "deceased-with-funeral-procession-cerveteri": "a museum label beside it",
                    "necropolis-of-the-banditaccia-4d25715e": "a man walking his dogs"},
        "keep": ["necropolis-of-the-banditaccia-587468c2", "banditaccia-necropolis-cerveteri-10a1a8db", "cerveteri-coperchio-di-sarcofago",
                 "circeo-marble-sarcophagus-depicting-deceased"],
    },
    "kizil": {
        "delete": {},
        "exclude": {"grunwedel-recording-a-painting": "the 1906 expedition at work: people"},
        "keep": ["collapsed-central-pillar-cave-at-kizil", "devotees-and-monks-kizil", "kizil-heads-of-devatas", "fragments-of-buddhist-wall-painting-kyzil"],
    },
}
REVIEWS = [R1, R2, R3, R4]


def resolve(folder, prefix, gone=()):
    names = sorted(f for f in os.listdir(folder) if f.endswith(".jpg")) + [g for g in gone if g not in os.listdir(folder)]
    for exact in (prefix, prefix + ".jpg"):   # a whole name (with or without .jpg) wins over a prefix
        if exact in names:
            return exact
    hits = sorted({n for n in names if n.startswith(prefix)})
    if len(hits) != 1:
        sys.exit(f"STOP (nothing changed): '{prefix}' matches {len(hits)} files in {folder}: {hits[:4]}")
    return hits[0]


def main():
    ex_f, del_f = os.path.join(CONTACT, "excluded.json"), os.path.join(SRC, "DELETED.json")
    excluded = json.load(open(ex_f, encoding="utf-8")) if os.path.exists(ex_f) else {}
    deleted = json.load(open(del_f, encoding="utf-8")) if os.path.exists(del_f) else {}
    # phase 1: resolve every name (a bad prefix stops the run before anything is touched)
    plan = []
    for review in REVIEWS:
        for work, v in review.items():
            folder = os.path.join(SRC, FOLDER.get(work, work))
            dels = {resolve(folder, p, deleted): why for p, why in v.get("delete", {}).items()}
            exs = {}   # excluding is the safe verdict: a prefix may cover several files (all of them seen on the sheet)
            for p, why in v.get("exclude", {}).items():
                hits = [n for n in sorted(os.listdir(folder)) if n.endswith(".jpg") and n.startswith(p)]
                if not hits:
                    sys.exit(f"STOP (nothing changed): exclude '{p}' matches nothing in {folder}")
                exs.update({n: why for n in hits})
            keeps = [resolve(folder, p) for p in v.get("keep", [])]
            plan.append((work, folder, dels, exs, keeps, v.get("unkeep", [])))
    # phase 2: apply
    for work, folder, dels, exs, keeps, unkeep in plan:
        for n, why in dels.items():
            for f in (n, n[:-4] + ".json"):
                if os.path.exists(os.path.join(folder, f)):
                    os.remove(os.path.join(folder, f))
            deleted[n] = {"work": work, "why": why}
        for n, why in exs.items():
            excluded[n] = f"{work}: {why}"
        vf = os.path.join(CONTACT, f"built-{work}.viewed.txt")
        kept = [ln.strip() for ln in open(vf, encoding="utf-8")] if os.path.exists(vf) else []
        kept = [k for k in kept if k and not any(k.startswith(u) for u in unkeep)]
        kept += [n for n in keeps if n not in kept]
        with open(vf, "w", encoding="utf-8", newline="\n") as fh:
            fh.write("\n".join(kept) + "\n")
    json.dump(excluded, open(ex_f, "w", encoding="utf-8"), indent=1, ensure_ascii=False, sort_keys=True)
    json.dump(deleted, open(del_f, "w", encoding="utf-8"), indent=1, ensure_ascii=False, sort_keys=True)
    print("excluded", len(excluded), "deleted", len(deleted))
    for work, *_ in plan:
        vf = os.path.join(CONTACT, f"built-{work}.viewed.txt")
        print(f"  {work:11s} kept {sum(1 for ln in open(vf, encoding='utf-8') if ln.strip())}")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    main()
