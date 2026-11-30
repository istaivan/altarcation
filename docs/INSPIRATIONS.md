# The arcade layer: what came from where (v1.00)

Douglas asked (2026-11-04, sitting 5) for the features of a shelf of coin-op games to live inside ALTARCATION:
**Gauntlet** (1985), **Gauntlet II** (1986) and the console sequel **Gauntlet IV** (1993); **Ikari Warriors** (1986),
**Victory Road** (1986) and **Ikari III: The Rescue** (1989); **Heavy Barrel** (1987); **TNK III** (1985); **Time Soldiers**
(1987); and the **Kid Icarus** series (1986, 1991, 2012). They were to be "correctly and noninfringingly translated to THIS
game's plot", within the No Text rule, "very carefully" as the ancients would have seen them, cleaving to the jam's
theme, Great Works of Art, with public-domain stories behind them.

## The rules this layer keeps

- **Mechanics, not expression.** Only *kinds* of feature were taken (a monster generator, a vehicle with fuel, a super-weapon
  assembled from pieces). No name, character, picture, sound, music, level layout or catch-phrase of any of those games
  appears in the game, in its files or on its glass. Their titles appear only here and in the ROADMAP, as the record of
  the ask.
- **Every feature is re-told by an ancient source**, quoted in `docs/STORIES.md` from a public-domain text (Project
  Gutenberg, fetched by `tools/fetch_stories.py`).
- **Every new figure is a great work** within 500 years of 404 BCE, chosen by looking, from public-domain, CC0 or CC BY
  photographs (`tools/fetch_figures.py`, `tools/fetch_realm_livius.py`, provenance per file, `docs/PD_SOURCES.md`).
- **No text.** Every new state is a picture on the status bar, a sound (`tools/gen_sfx.py`) or a voice line in an ancient
  language with its translation in the Voice Ledger (`tools/gen_voice.py`, `docs/VOICE_LEDGER.md`); `spoilers.txt` says
  what each cue means.

## The dungeon crawl (Gauntlet, Gauntlet II, Gauntlet IV)

| The arcade idea | In ALTARCATION | The ancient source / the great work | Status |
|---|---|---|---|
| four heroes with their own strengths | **Heracles** (strong, slow, always hungry), **Penthesilea** (armoured), **Medea** (strongest magic), **Atalanta** (fastest, quickest shots); chosen on the title by picture | the Olympia metopes; the Penthesilea kylix; the Policoro hydria (Medea); Douris' Atalanta lekythos | DONE |
| health drains, food restores; poisoned food | strength drains as you go; barley cake, figs, cheese; **sour wine** turns to vinegar | Greek comedy's hungry Heracles (Aristophanes, *Frogs*) | DONE |
| the narrator's warnings about food | each hero's own hunger line, in Greek (*peinô, peinô*: "I'm starving") and in English | | DONE |
| monster generators that keep spawning | **fields of sown dragon's teeth**: armed men and beasts spring up until you destroy them (three blows of stone) | Cadmus (Ovid, *Met.* 3.101-130) | DONE |
| Death, which only magic can stop | **Thanatos**: weapons pass through him; he takes life by touch, then leaves; the Gorgon's head stops him, or Heracles' own arms | Euripides, *Alcestis*; the Euphronios krater | DONE |
| the screen-clearing potion | **the Gorgon's head** (Q): everything in sight turns to stone | Perseus (Ovid, *Met.* 4-5) | DONE |
| ghosts that strike once | **shades**, gibbering like bats | *Odyssey* 24.5-9 | DONE |
| thieves that snatch and run | **Harpies** and **satyrs** steal a Gorgon's head, a key, fire-pots or coins; kill them to get it back | Phineus and the Harpies (Apollonius, *Argonautica* 2) | DONE |
| lobbers | the **Cyclops** throws boulders where you were; Kardouchian slingers lob from the heights | *Odyssey* 9.481 | DONE |
| sorcerers who vanish | **Circe** vanishes and reappears | *Odyssey* 10 | DONE |
| amulets: invisibility, invulnerability, reflective shots, repulsiveness | **the ring of Gyges**, **the Nemean lion's skin**, **Perseus' mirror shield** (arrows and Medusa's gaze go back), **Athena's aegis** (they flee) | Plato, *Republic* 2.359d; *Iliad* 15.229 | DONE |
| transporters | **herms of Hermes**, the god of ways: step to one and you are at its twin | | DONE |
| acid floors | **the Styx** burns as you wade | | DONE |
| a stat shop (Gauntlet IV) | the stalls also sell strength, armour, speed and magic, three times each | | DONE |
| exits to the next level | **time gates** in the outer ring's wall lead to the realms | | DONE |
| the dragon | the **Chimaera** breathes fire | the Chimera of Arezzo (c. 400 BCE); *Iliad* 6.181 | DONE |
| two to four players at once | (a single-player game) | | SOON |
| "it" (Gauntlet II: all monsters chase whoever is tagged) | **Eris' golden apple**: whoever holds it draws every creature, for double score | the Judgement of Paris | DONE |
| timed treasure rooms | **the klepsydra** (the water-clock of the law courts) drains while you gather a treasury's gold | | DONE |
| stun tiles, force fields, trap walls | nets of the Fates, Hephaestus' unseen chains, walls that fall | | DONE |
| Gauntlet IV's battle and record modes | the title's klepsydra contest is the timed run (up or down fills the jar; the run ends when the water does). Two players at once stay open | | PART |

## The commando march (Ikari Warriors, Victory Road, Ikari III)

| The arcade idea | In ALTARCATION | The ancient source / the great work | Status |
|---|---|---|---|
| commandos fighting their way home through enemy country | **the March of the Ten Thousand**: a realm of its own, from the Great King's camp, across the Kentrites, through the Kardouchian passes, to the sea; reach the cairn and the army cries *thálatta thálatta* | Xenophon, *Anabasis* (401-399 BCE: three years from the game's "now"); the Nereid Monument's battle friezes | DONE |
| empty tanks to climb into; fuel; jump out before it blows | **chariots** (Olympia, Persepolis, Ur, the camp): E to take the reins; the horses tire and must be watered at a trough; a wrecked chariot throws you | the scythed chariots at Cunaxa (*Anabasis* 1.8.10) | DONE |
| enemy tanks | **scythed chariots** charge in straight lines; the Great King's own is the march's boss | | DONE |
| grenades | **fire-pots** of pitch and sulphur (F) | Thucydides 2.77 (Plataea, 429 BCE) | DONE |
| the rotary aim (fire one way, move another) | in a chariot the horses go where you steer and your aim goes where you look | | DONE |
| power-ups | pictures, never letters: pots, pitch, the fire-tube, upgrades | | DONE |
| Victory Road's warp into a demon world | the time gate to **Hades** | | DONE |
| Ikari III's martial arts | the **pankration** kick (C): it hurts, knocks back and stuns | the Olympic all-in fight, from 648 BCE | DONE |
| Ikari III's rescue | **captive comrades** in the Great King's pen, and **Theseus** chained in Hades; freed, they fight beside you | Apollodorus 2.5.12 | DONE |
| two players at once | | | SOON |

## The six-piece gun (Heavy Barrel)

| The arcade idea | In ALTARCATION | Source | Status |
|---|---|---|---|
| keys dropped by enemies open crates | **bronze keys** drop from the fallen; **strongboxes** in the works and the realms open with one | | DONE |
| six pieces make the super-weapon, for a while | **the Cyclopes' thunderbolt** in six bronze pieces (weapon 6): whole, it chains lightning for 25 seconds, then the pieces scatter again | Hesiod, *Theogony* 139-146, 501-506 | DONE |
| the flamethrower | **the Delium fire-tube** (weapon 5) | Thucydides 4.100 (Delium, 424 BCE) | DONE |

## The tank (TNK III)

| The arcade idea | In ALTARCATION | Status |
|---|---|---|
| a turret that turns apart from the hull | the chariot: A/D steer the horses, the mouse aims the archer | DONE |
| fuel and upgrades | the horses' wind (water them); the stalls' upgrades | DONE |

## The era-hopper (Time Soldiers)

| The arcade idea | In ALTARCATION | Status |
|---|---|---|
| warping between eras | the rings ARE eras (strata of time); the time gates open three realms beyond them | DONE |
| rescuing comrades lost in time | captives in the realms, who join you | DONE |
| enemies of each era | every ring's and realm's creatures are its own art's | DONE |

## The angel's climb (Kid Icarus, Of Myths and Monsters, Uprising)

| The arcade idea | In ALTARCATION | The ancient source / the great work | Status |
|---|---|---|---|
| hearts as money; shops; the black market | **owl coins** (the owls of Athens) buy at **stalls** (the agora at Olympia, the march's camp, Olympus) and from **Charon** at the Styx | Charon's fare (Aristophanes, *Frogs*) | DONE |
| a wizard who turns you into a vegetable; the cure | **Circe's cup** turns you into a pig (no weapon, no hands); **moly**, Hermes' herb, wards it off | *Odyssey* 10.237-306 | DONE |
| flight that runs out | **Daedalus' wings** (X): fly over the walls; fly too high and the wax melts | Ovid, *Met.* 8.183-235 (*inter utrumque vola*) | DONE |
| the climb up out of the depths | **Olympus**: a stair out of the south gate, then islands in the sky over a chasm (fall and you are hauled back). The seeded pack stays; six further discs are blended into the gaps it left | the Siphnian and Athenian treasuries at Delphi (Livius, CC0) | DONE |
| Medusa at the end | **Medusa**: look at her face and you stiffen to stone, unless Perseus' shield is up, which turns her gaze on her | the Gorgon of the Corfu pediment (c. 580 BCE) | DONE |
| the sacred treasures | Perseus' mirror shield; **Apollo's arrows of light**; **riding Pegasus** | Bassae; the Olympus plateau | DONE |
| centurions who help at the end | your freed comrades | | DONE |
| the fortress map and its tools | **Ariadne's thread** (gold beads toward the realm's gate, or back to the start) | the labyrinth of Knossos | DONE |
| hot springs | the springs of Asclepius heal, up to the overfed brim | Olympia; the Olympus plateau | DONE |
| the fiend's cauldron (wager for difficulty) | **the tripod at Delphi**: stake owl coins, harder creatures, a bigger reward | the Olympus plateau | DONE |
| idols to collect | a gallery of the works themselves, one plinth in each work and realm | | DONE |
| the weapon classes of Uprising | four blessings on Apollo's arrows: they fan, they bend, one heavy arrow shoves, a ring of light walks with you. Further classes stay open | | PART |
