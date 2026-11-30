# ALTARCATION — Return to Temple Gyro-Nam — ROADMAP

© 2026 Douglas P. Stoothoff. The living notes: what is decided and done, what is next.
The seed (`Jamference 3 NoText Overview.txt`) says what was wanted; this file says what was built.
Two files, two jobs. The seed is canon and is never edited, moved or tidied.

> 404 BCE, the 94th Olympiad. The Gigantomachy has peeled itself off the Pergamon Altar, the lions
> have walked out of Ashurbanipal's palace walls, and every beast on every metope wants a word with
> Zeus. You are a hoplitodromos runner (the race in armour) with a sling, a strong arm, and three
> rings of masterpieces between you and the god's throne.

## What a stranger sees, loading v0.50 blind

**First frame.** Black, then a marble-white title **ALTARCATION** in a carved, chunky Greek-capital
face, the subtitle *RETURN TO TEMPLE GYRO-NAM* beneath, over a slowly drifting first-person view
down a corridor whose walls are the real Lion Hunt reliefs of Ashurbanipal, then the Gigantomachy,
then the Doric peristyle of Zeus at Olympia. Beneath it **© 2026 Douglas P. Stoothoff**, every letter
riding a plucked lyre string (the Lyre-String Pluck: pulses run along the line, reflect inverted at
the ends and cross). Bottom corner: **v0.50**. Pictograms, never words: a key-cap **SPACE** pulsing
beside a sandal, **WASD**, **E**, **V**.
**Palette.** Weathered Pentelic and Proconnesian marble whites and honey-greys; Mosul alabaster
grey-green for Nineveh; Olympia limestone ochre under painted-stucco reds and Egyptian blue; gold
only for Zeus, keys and pickups. Deliberately absent: any colour or object that is not in the three
works (no generic dungeon stone, no modern props).
**The read.** A Wolfenstein-genre grid world in three concentric rings. Outer ring: palace corridors
of Nineveh lined, as they really were, with the Lion Hunt slabs. Middle ring: the Pergamon podium,
its Gigantomachy frieze wrapping the walls, the great west stair, the Telephos court. Centre: the
Temple of Zeus, 6 x 13 Doric columns, metopes of the Twelve Labours, pediments, and the throne.
Creatures are cut from the reliefs themselves; status bar at the bottom in the early-1990s id
manner: the hoplite's face (from the art), health as an amphora, ammo as pips, score as a Salamis
abacus, keys as owl / thunderbolt / lion tokens.
**The motion.** Creatures fold up off the floor like a pop-up book when they wake. V cycles the look:
pop-up book, voxel, photoreal relief. Doors grind sideways; some walls push.
**The sound.** The first sound is a lyre pluck, then Douglas's title track; creatures cry in
attested ancient onomatopoeia (Aristophanes' frogs and birds, the Akkadian verbs for roar, bark and
bray); victory is *tēnella kallinike*, the Archilochus cry sung for Olympic victors.
**What it is NOT.** Not text: no words on the glass except the title, the copyright line, key-cap
labels and the version. Not pixel art. Not generic fantasy. Not gory (creatures topple to stone).

```text
AUTHORED BY: agent, inferred from the seed's Pergamon/Gigantomachy description and Douglas's asks
(2026-11-03): "semi photorealistic 3D shooter", "vaguely Wolfenstein 3D", "pop-up-book level art ...
at max almost photorealistic ... charming middle-road voxel content", "the graphical CONTENT has to
very seriously be the Great Works of Art ... only Them". If this paragraph does not match what you
see, the build is wrong, not this paragraph.
```

## THE GAME AT v2.00 (Rally 1 — Argon Systems Refresh): the total rundown (keep this true at every seal)

**Version arithmetic:** `1.69 + 0.01 × 31 = 2.00` (CHOROS 6-pillar vocal choreography engine + Go WASM `choros_arbitrate`, C-kernel `ak_los_occlusion` / `ak_trap_zone` compiled to WASM + UE 5.8 L3 DLL, C++ 32-trap physics, Rust `arch_profile`, 8 load-bearing `polyasset` ASCII STL 3D hero meshes + 5 `.doa` audio ornaments, 32 distinct cultural 3D environment models, 32 passive & hostile 3D trap archetypes, Eightfold Oikoumene Chronicle `8 Acts × 8 = 64` plot seals + zero-text `[K]` Chronicle Wheel, `[H]` Echo/Hint instant radar + directive replay, Wave-1 expanded 8 Act Champions & 16 cultural sages, 3 UE5 DataTables, 2-lane RAM-aware `tools/battery.sh` & 9-step `tools/ship.sh`, and 5-minute 16:9+4:3 gameplay videos + full Catty-spec Y8/itch/GameJolt/Steam promo directory at `promo/v2.00/`).

### Multi-Rally Deferral Ledger (`D201`–`D205` — Roadmap to Complete 8× Expansion Across Rallies 2–6)
| ID | Target Rally | Scope & Measurable Done Criteria |
|---|---|---|
| **`D201`** | Rally 2 (`v2.25`) | **Full 8× Voiced Dialogue Cast & 8 Fairground Autoquests:** Generate & voice all 64 bespoke Chronicle Act narration + NPC lines, wire all 8 multi-stage Temple-as-Fairground Joke Autoquests (Aristophanes *Wealth*, Menander *Dyskolos*, Theocritus 15, Herodas *Mime* 4, Zeus Apomyios, Plutarch Delphi guide, Lucian *On Sacrifices*, *Poor Man of Nippur*), run `polyasset voiceprint`/`voicematch` timbre blending across mixed 0 A.D./eSpeak speakers, and add Quarter-specific narrators (Underworld/Olympus/March/Agon/Gothic). |
| **`D202`** | Rally 3 (`v2.50`) | **8× World Sub-Sanctums & Vertical Multi-Floor Ring Wings:** Add 8 dedicated Act Champion Sanctum Arenas + 8 Multi-Floor Tower/Catacomb Risers connected via Shimmer Portals (expanding playable exploration footprint 8× while keeping existing 6 ring locks intact). |
| **`D203`** | Rally 4 (`v2.70`) | **Full 8× Bespoke `polyasset` 3D STL/DXF + DPS Cortex Voxel Mesh Harvest:** Replace remaining relief-chip creatures (`k2`/`k3`, 37 types + 48 new elite/ally variants) with looked-at PD/CC0 museum cuts + Cortex 3D voxel spines, export bespoke `polyasset` STL meshes for all 32 landmarks & 32 traps, and emplace UE5 Blueprints/DataTables toward L4. |
| **`D204`** | Rally 5 (`v2.85`) | **8× Ancient Music Corpus & Co-Op/Versus Stadium Gauntlets:** Transcribe public-domain Orestes papyrus, complete Second Delphic Hymn, Berlin papyrus, Oxyrhynchus hymn & Mesopotamian lyre tunings into `mousike.js` MIDI pieces with nearby singing NPCs, add 8 co-op/versus stadium gauntlets, and add a no-text iconic `polyasset` ROM sound-test screen. |
| **`D205`** | Rally 6 (`v3.00`) | **Memory Diet (`md`), Steam/Valve Compliance (`u`), & Master Trailer Take 2:** Implement ring-streaming texture atlas diet (`< 1.8 GB` GPU/RAM ceiling), mid-run EXE window-close flush probe, Steamworks iconic achievement seals, and a fresh-seed Take 2 5-minute playthrough video spanning all 8 fully voiced Acts. |

## THE GAME AT v1.56: the total rundown (keep this true at every seal)

The seal log below this rundown is the arithmetic. The world is a 352 grid. The rings of time sit at the centre.
Olympus is north, Hades west, the March east, the games ground south, the Goths northwest, Okeanos round the edge.
The win is 6 locks and 23 works (29). Five of those works ask a deed, not a footstep: Hades, the March, Olympus,
the games ground, the Gothic quarter. The ledger has 391 lines. What follows this paragraph, down to the line-count
block, was written at the v1.38 seal and is the previous world's rundown where it still says 256, three realms,
or twenty-seven. The v1.56 log is the one that matches the tree.

## THE GAME AT v1.38: the total rundown (the previous seal)

Written 2026-11-05 by Fable, after the v1.38 seal, for whoever sits down next (Opus, Grok, Muse, Douglas). The
preface above is what a stranger saw at v0.50. This is everything the game is now. `spoilers.txt` carries the
same rundown from the player's side (what each cue means, and the walkthrough). If the two disagree with the
code, the code is right and both get fixed.

**What it is.** A Wolfenstein-genre first-person shooter on a 256 x 256 grid (2.5 m cells, three.js r160), made
for Jamference (theme Great Works of Art, restriction No Text). You are a hoplite of 404 BCE. Every wall, floor,
creature and face is cut from a real work of art or a licensed reconstruction of one. Nothing is written on the
glass but the title, the copyright line, key-caps and the version: everything else is a picture, a sound, or one
of 263 voiced lines in twenty-odd ancient and modern languages.

**The world.** Six concentric rings round the Temple of Zeus at Olympia. The rings are strata of time: you start
in the outermost (the deepest past) and work inward. Each side of a ring is one work, built from its measured
plan; a two-cell road runs round each ring; a gold lock in the ring's inner wall leads one ring in.

| ring | works (N / E / S / W) | key coin | the lock |
|---|---|---|---|
| 5 (start) | Göbekli Tepe / Jericho / Cashtal yn Ard / Ur | tower (Jericho) | north end of the west side |
| 4 | Knossos / Chysauster / Kizil / gatehouse | bull-leaper (Knossos) | west end of the south side |
| 3 | Numantia / Pergamon / Khorsabad / Nineveh | horseman (Numantia) | south end of the east side |
| 2 | Babylon / gatehouse / Cerveteri / Persepolis | lion-and-bull (Persepolis) | east end of the south side |
| 1 | Parthenon / Bassae / gatehouse / Mausoleum | owl (Parthenon) | south end of the east side |
| 0 | Olympia: the Temple of Zeus and the whole Altis | none | the cella door (bull, boar, bird, lion) |

Outside the outer wall, behind time gates: **Hades** (east gate, north half: a roofed maze of chambers, the Styx,
Charon's stalls, Thanatos, Theseus in a chair, Cerberus' hall), **the March of the Ten Thousand** (east gate,
south half: the Great King's camp, the Kentrites, the Kardouchian passes, the cairn above the sea), **Olympus**
(south gate: a stair, a columned plateau, then islands over a chasm, Medusa west, the Chimaera east). Between the
east ring road and the March runs **the east course**: a veiled shaft of seven kinds of sealed door, each opened
by a different tool, and a doorless room reached only through twin mouths.
On seed 404 the world holds 356 hostile creatures (a boss per work), 31 friendly people, 21 rebus medallions,
402 pickups, 44 traps, 27 fields of dragon's teeth, 21 gallery idols, 341 columns raised from the CAD plate.

**The goal (the full win).** One function, `live/src/journey.js progress()`, twenty-seven parts:
- the six locks read true (each ring's rebus: its works' sigils in route order; and the cella door);
- the eighteen ring works stood in (feet on the floor; flying over does not count);
- each of the three realms stood in AND its deed done: Hades, free Theseus or stand in the hound's hall (the
  hound petrified also counts); the March, reach the cairn above the sea; Olympus, stand on an island past the
  plateau.
Then stand at the golden footstool, in sight of it, and press E. That is the only place `G.won` is set.
Not required, and drawn on the journey as faint or gold: the gallery (an idol in each of the 21 works), the Copper
Complaint (Ea-nāṣir's errand, 15,200 points), the plan (the white stone in the doorless room). All three with the
win is the CROWN (gold frame, three laurels). Douglas decided each of these; the table is in `docs/JOURNEY_SCHEME.md`.

**How the player is told.** The narrator says the goal at the end of the opening lesson; a strip of wax above the
status bar stamps each work, door and deed as it is done; the pause screen is a map of the whole journey (nested
squares, each work's sigil on its side, a door on each ring's edge, the realms outside the wall, the errands in a
corner); the god refuses an unfinished journey aloud and shows the strip; "the journey is whole" is said the
moment it is.

**A run.** Title: choose one of four heroes (Heracles hits hardest and eats most, Penthesilea is armoured, Medea's
Gorgon's head reaches farthest, Atalanta is fastest), optionally the klepsydra contest (a timed run), Space.
Three laurels (lives); a death with laurels left returns to the last checkpoint (a lock door or a ring crossing).
In each ring: find the key coin, press E at the ring's medallions in the order the lock shows, open the lock.
Friendly people wear their people's sigil, speak their own tongue, lend the glass, and point to the next
medallion. Weapons: xiphos, sling (hold to whirl), gastraphetes, Zeus' thunderbolt, the Delium fire-tube, the
Cyclopes' six-piece thunderbolt, Apollo's arrows (four blessings), the diskos. Tools: the shield (B), a breath
burst (R), the lamp (L), the wax tablet of walked ground (M), the glass, the scry, the plan, a boat-hook, the
Gorgon's head (Q), fire-pots (F), the pankration kick (C), Daedalus' wings (X), chariots and Pegasus to ride.
Along the way: hunger and food; traps that work both ways (capital, oil, drum, bricks, pit, falling walls, nets,
chains); omens (thunder, eclipse, truce); a medal for each work cleared; four picture-rites, each easy and hard;
owl coins and stalls; amulets; herms; strongboxes; captives who fight beside you; Eris' apple; Ariadne's thread;
Asclepius' springs; the Delphi wager.

**The journey (J).** Title J: a shelf of three wax tablets (never starts a run). Pause J: keep the run you are
in (three sigils name it; kept again silently at doors, rings, works, deeds, copper stages, the win, and as the
page or window closes). When the last laurel goes, J on the fallen screen rises at the last living keep with
three laurels. A tablet shows its hero (sword raised once the god has received it), its name, how far it has got
(the strata and the work it stands in), and the whole journey in two rows. The hi-score table shows the same
how-far mark and a laurel for a win. Web: `localStorage` (`ak.journeys`, `ak.journey.<id>`, `.bak`). Exe: also
files in `%APPDATA%\ALTARCATION\saves`. T is the briefing deck (fourteen pages of diagrams, an officer's voice).

**The look and the sound.** V cycles three looks: pop-up book (creatures fold up off the floor), voxel (true 3D
bodies on DPS Cortex's measured joints, galloping along their own spine), relief (near-photoreal). Every creature
walks on a paper-doll rig; people gesture. 59 Douglas Stoothoff tracks (title 0880 *Yes-No Column, Come To Life!*),
shuffle and three sliders (music, blows, narrator) below the glass; real animal recordings under the ancient
cries; a narrator in the manner of a 1986 arcade announcer. All voices are eSpeak NG placeholders until Douglas
records against `docs/VOICE_LEDGER.md` into `voice_talent/<id>.wav`.

**How it is built.** `live/src`: `world.js` (the grid, the works' plans, the realms, the bestiary, population),
`scene.js` (merged geometry, doors, columns), `art.js`, `game.js` (the loop, actors, traps, the throne, the
snapshot), `arcade.js` (the arcade layer, the copper errand), `rites.js`, `veil.js` (the east course's rules),
`fps_feel.js` (corridor feel, the one-mouth voice policy, the deck), `journey.js` (the goal, the snapshot, the
shelf: pure), `hud.js` (every picture on the glass), `audio.js`, `main.js` (states, input, the store, the bridge),
`polyglot.js` + `twins.js` (twelve polyitch languages, each on a real job behind a parity gate: C kernel, Zig
seed, WAT lyre, Rust, AssemblyScript, Go, D, Grain, Odin, C++, C#, Malbolge). `tools/`: fetchers with provenance,
the art review belt, CAD plate, SFX, the Voice Ledger, music pick, packaging. `desktop/`: the Electron wrap.
Gates before any seal: `node tools/world_check.mjs`, `node tools/parity.mjs`, `node tools/journey_check.mjs`,
`node tools/probe.mjs`, `node tools/probe_journey.mjs` (PW_HOME set, muted), then the five artifacts, zips first
and the exe last, each step alone under `gentle.py`. `AGENTS.md` has the commands.

**What is still a stand-in.** The three realms' walls are fallback stone and the hero cards are pictograms (the
FIGURES crawl's 91 pictures have not been looked at, so none is on the glass). 29 creature bodies in the voxel
look are disclosed reconstructions (named in spoilers.txt). Every voice is a placeholder. The Unreal (UBT) build
has never run (the box has not had 8 GB free). Models that need a login are parked.

**What comes next, in order.** t: one declared list of the player's kept fields, so a snapshot cannot forget a
new one. u: close the packaged exe mid-run and read the saves folder. k2: look at the FIGURES crawl, then realm
walls and hero cards from real figures. r: Numantia's papers (HathiTrust). Then co-op, versus, the grid past 256
(a larger kernel and a wasm rebuild), and Douglas's voice takes. Rules that now bind every change: anything new
the player carries goes into both `campaignSnap` and `applySnap`; world generation only grows at the end of a
draw sequence or on its own stream; if the locks change, raise `journey.js SCHEMA`.

**How it got here.** v0.50 the three-work skeleton (Claude) · v0.80 eighteen works, six rings · v0.85 the
paper-doll rig, eleven languages, every work's art looked at · v0.90 the works' own figures, C# live · v1.00 the
arcade layer and three realms (Claude, Grok) · v1.05 DPS Cortex 3D bodies (Muse) · v1.10 the Copper Complaint
(Muse) · v1.15 one mouth, the corridor glass, four rites (Grok) · v1.20 the boot bar, three sliders (Grok) ·
v1.25 green people, sights, the east course (Grok) · v1.38 the briefing deck, blessings, islands, music (Grok)
and the journey: the full win, the deeds, the shelf, rise from death, the win screen, the how-far marks (Fable).

<!-- LINECOUNT:START -->
## Line count: ALTARCATION v2.00

| Language | lines | files | what it is |
|---|---:|---:|---|
| JavaScript | 13617 | 38 | the game: world, scene, creatures and their paper-doll rig, traps, rebus locks, HUD, voice, twins of every module |
| C | 566 | 2 | the grid kernel: rays, slides, damage (Wasm on the page, native in Unreal); the Malbolge VM |
| Zig | 16 | 1 | the seed stream |
| WAT | 53 | 1 | the Lyre-String Pluck, by hand |
| Rust | 54 | 1 | Doric column radius, the sun rite, and the turning head |
| AssemblyScript | 26 | 1 | the Salamis abacus, the sling's whirl, and the cycling water |
| Go (TinyGo) | 129 | 1 | which line, and whether the mouth may say it |
| D (betterC, CTFE) | 42 | 1 | the pop-up fold table, baked at compile time |
| Grain | 81 | 1 | creature behaviour, and the Knossos floor |
| Odin (#soa) | 42 | 1 | marble chips; a diskos glance throws them |
| C++ (emcc) | 96 | 1 | the falling capital, the drum, the klepsydra, the trap wall, the diskos glance, the hoplite's coast |
| Malbolge | 1 | 1 | the oracle at the ash altar (generated, verified): prints 404 |
| C++ | 84 | 3 | the Unreal module that compiles the kernel and checks it |
| C# | 71 | 4 | the Unreal build rules; the bestiary register contract |
| Python | 9540 | 50 | the art cuts and their review, the rig analysis, the CAD plate, SFX, the Voice Ledger, music pick, fetchers, papers, packaging |
| PowerShell | 180 | 2 | the Wasm build and the UBT build |
| HTML | 50 | 1 | the page |
| CSS | 34 | 1 | layout and the music bar |
| Electron (CJS) | 156 | 2 | the Windows wrap |
| **HAND-WRITTEN CODE** | **24838** | **113** | every language above |
| Test harness | 1876 | 19 | parity battery, browser probe |
| Documentation | 4258 | 15 | roadmap, agents, readme, docs |
| **GRAND TOTAL** | **30972** | **147** | |
<!-- LINECOUNT:END -->

<!-- POLYASSET:START -->

## Unusual formats — v2.00

*Regenerated by `polyasset inventory`, in this spot. Every house file below has a PNG/WAV twin beside it, so the page plays even if every decoder misses.*

| Ext | Files | Bytes | What it is, and why it was worth making |
|---|---:|---:|---|
| **`.pax`** | 157 | 169.3 MB | **PolyAsset eXchange** — the lockfile of a convert pass — every source, house file and twin with hashes, in one zip. |
| **`.stl`** | 8 | 162.9 KB | **ASCII STL** — a mesh UE5 imports directly. A height field stops being a picture. |
| **`.doa`** | 5 | 54.9 KB | **DPS OK Audio** — IMA ADPCM — the 4-bit codec every 90s console shipped. A quarter the size of PCM and decodes in a loop you could write on a napkin. |
| | **170** | **169.5 MB** | across 3 unusual format(s) |

Doctrine: `POLYASSET_PLAYBOOK` §The brag-board.

<!-- POLYASSET:END -->

<!-- POLYBUDGET:START -->

## Budget — the itch ceilings

*Regenerated by `polyasset budget --write`. Do not hand-edit.*

| | now | cap | left |
|---|---:|---:|---:|
| Files | **2817** | 1000 | 0 |
| Size | **1.2 GB** | 500.0 MB | 0 B |

### ⚠ Next steps — do this before the next asset pass

- **OVER the file cap: 2817 files (> 1000). itch will likely reject the Kind=HTML upload.**
- **OVER the size cap: 1.2 GB (> 500.0 MB).**

Room to buy, biggest first:

- **`convert --pack`** — every house file rides inside ONE `bundle.pax`; the page reads members back with the browser's native `DecompressionStream` (no library). **N files become 1** — by far the biggest saving against the file cap.
- **`convert --best`** — emit only the house format that wins for each asset instead of all of them. Roughly 3 files to 1.
- **`--why better`** — drop house files that are pure brag. Combines with everything above. The PNG/WAV twin is never dropped by a motive.
- **`twin reuse`** — a `.png` already shipping in the tree IS the twin — polyasset does not write a duplicate. Free and automatic.
- **`--nineslice / cycle / --mood`** — a UI frame at ~1% of its size; animation with no new frames; a new creature from a remap rather than a new sprite.
- **`polyasset_archive\`** — anything that will not fit the runnable build goes here, at the PROJECT root (outside the web root), and ships in `_ARCHIVE_FULL.zip` — which is not Kind=HTML and is uncapped.

`_ARCHIVE_FULL.zip` is exempt from both ceilings and cannot hurt the `-itch.zip` or the `_FULL.zip` — they are built from a different file set.

Doctrine: `POLYASSET_PLAYBOOK` §Two tools, one file budget · §Buying room (the compression menu).

<!-- POLYBUDGET:END -->

## Douglas's standing asks for this title (2026-11-03, the genesis sitting) — COMPACTION GUARD

Every line below was asked for. A later sitting re-reads this list before touching the game.

1. **Genre:** robust semi-photorealistic 3D shooter, vaguely Wolfenstein 3D in construction (grid,
   doors, push-walls, keys, floors, early-90s id status bar); borrow concepts from Return To Castle
   Hu-Nam (medals, hi-score entry, crisis events, kill feed by pictogram).
2. **World:** concentric rings. Centre = Temple of Zeus (Olympia). Outer layers = the Pergamon Altar
   and "the other" piece the seed names. **Decision:** the other piece is the **Lion Hunt of
   Ashurbanipal** (North Palace, Nineveh, c. 645-635 BCE): it is the only alternative in the seed
   that is BCE, adds a third culture, and is made of the animals the enemies must be. Order from the
   outside in: Nineveh, Pergamon, Olympia. Fully merge all the 3D models into one consistent world.
3. **Content rule:** the graphical CONTENT is the Great Works of Art, the three environments in a
   pleasing mix that is only them. Licensed fan interpretations / reconstructions are fine. Ready-made
   3D models save time: prefer them where licensed (CC0 / CC BY), with provenance.
4. **Look ladder:** minimum pop-up-book (kids' pop-up cutouts of the creatures and architecture);
   maximum near-photoreal ("like we were standing there"); Douglas likes charming middle-road voxel
   content too. **Decision:** all three, live-switchable with V (pictogram only).
5. **Sources:** at least a dozen distinct PD/CC0 sources of the core art; more is better.
   `tools/fetch_pd.py` -> `assets_src/pd/` with a provenance json per file -> `docs/PD_SOURCES.md`.
   Serious archaeological papers (PDF or other) for the levels' architectural origins -> `docs/papers/`.
   True architectural models of the Temple of Zeus in a CAD/CAM context: the levels are raised from
   DXF plates drawn to the excavation dimensions (polyasset, "the drawing is the structure").
6. **Era:** one BCE year with the widest spread over all three: **404 BCE** (94th Olympiad; the Lion
   Hunt is 241 years before it, the Pergamon Altar about 234 years after). Creatures and people are
   plausible within 500 years either way of each work.
7. **Enemies** are the animals and half-mythical animals of the art, plus era-plausible extras of the
   same cultures. **Human NPCs**, friendly or not, of the era. Era-specific weapons.
8. **NO TEXT** (jam restriction, binding): only command-letter key caps (E, WASD, SPACE, V ...), the
   title and the copyright line. Where text would have gone: visual puzzles (rebus and kin), simple,
   linear, not hard, may be lengthy. Wile E. Coyote traps, against the player and rigged by the player.
   `spoilers.txt` at the project root explains every visual-only cue for the developer.
9. **Digitized speech now, voice talent later** (a narrator in the manner of Atari's 1986 Gauntlet).
   Every explanation that would have been text is a voiced line. Authentic ancient languages for NPC
   speech and creature cries: Attic and Elean Greek (Olympia), Hellenistic Koine (Pergamon),
   Neo-Assyrian Akkadian and Aramaic (Nineveh). Attested onomatopoeia where it exists; best guesses
   marked as such. The index (the Voice Ledger) records for each line: language, native script,
   transliteration, IPA, English translation, source, and placeholder vs talent status.
10. **Music:** the DPS Music System with **fifty** Doug Stoothoff tracks, Ogg (itch) and Opus (exe),
    the usual way (polyitch -opus); a chosen title track and a chosen high-score track; shuffle
    button; music and SFX volume sliders.
11. **SFX** for every event (sensible, generated; real CC0 recordings where they exist).
12. **Copyright line** `© 2026 Douglas P. Stoothoff` with a brand-new letter animation never seen in a
    DPS game: **Lyre-String Pluck** (surveyed 2026-11-03: wave, cascade, travelling sine, beacon sweep,
    psi-ribbon, colour-cycle, stretch/dash/twitch all exist; no plucked-string, oar or pendulum yet).
13. **Ship:** the usual UE5/UBT web-game process: `-itch.zip` (primary), `_FULL.zip`,
    `_ARCHIVE_FULL.zip`, `-win-unpacked.zip`, `-win64.exe` (kept ready for a Steam uplift if Douglas
    is happy enough). **No NP / Y8 build yet.**
14. **polyitch from the start**, every language it possesses, each on the job it is best at, JS twins.
    **polyasset** tilts heavily 3D, CAD/CAM for the walls.
15. **Carry 3D learnings** from Flight of the Flightless, Spiracle and Castle Hu-Nam where they save time.
16. **Title** chosen to fit the DPS sense of humour, clean for the jam: **ALTARCATION — Return to Temple
    Gyro-Nam** (an altercation at the altars; Gyro-Nam is to Greek food what Hu-Nam was to Hunan, and
    the "Return to ..." keeps the Wolfenstein lineage). Runner-up: *Clash of the Friezes*.

## Douglas's asks, sitting 2 (2026-11-03, after v0.50) — THE EXPANSION — COMPACTION GUARD

Douglas was pleased with v0.50's layout and gameplay, then asked (answers to my two questions included):
17. **Eighteen works** (x6 the original three), the premise kept: concentric rings, the Temple of Zeus at the
    centre. Every work is again an **architectural layout** like the Zeus temple (built from its measured plan).
18. **Per work, triple** the archaeological 3D and 2D asset sources and **triple the public-domain scientific
    papers** (about 12 per work: pre-1923 excavation reports + open-access studies).
19. **Deeply enrich the existing three levels** with the extra sources (Olympia's whole Altis, Pergamon's acropolis
    and Telephos court, Nineveh's other palace rooms), and **expand the world's physical size accordingly**.
20. **Friendly entities and enemy creatures x6** (the same proportion as the works).
21. **Deep time is welcome:** the early Holocene (Jericho) or any super-old excavation.
22. **Bring in the Tocharians** as best I can, and the languages Douglas named: **Cornish, Manx, Basque,
    Celtiberian**. (Corrected gently: Cornish, Manx and Celtiberian are Celtic, i.e. Indo-European; Basque, via
    its ancestor Aquitanian, is the true isolate. The game also carries the other non-Indo-European tongues its
    works bring: Sumerian and Elamite (isolates), Etruscan, Iberian, Minoan (unclassified). Tocharian is
    Indo-European, its far-eastern branch.)
23. **Where sources are slender, make it fairly obvious who the obscure peoples are**, and **firmly no text**:
    every people gets a picture SIGIL cut from its own art (worn over its NPCs, on its gates and medallions), its
    own voice language, and a narrator line introducing it. Inscriptions inside photographs are cropped out.
24. **Roadmap anything that does not fit this interaction as "soon"**, to preserve it against compaction.

### The eighteen works and the rings (rings are STRATA: distance in time from 404 BCE, outward)
| ring | work | date | people / voice | layout template (measured plan) |
|---|---|---|---|---|
| 0 | Temple of Zeus, Olympia (+ the whole Altis) | 470-456 BCE | Attic, Elean Greek | peristyle 6x13 (done) + Heraion, treasuries, stadium tunnel |
| 1 | Temple of Apollo Epikourios, Bassae | c. 420 BCE | Arcadian Greek | peristyle 6x15, 38.3 x 14.5 m |
| 1 | Parthenon, Athens | 447-432 BCE | Attic Greek | peristyle 8x17, 69.5 x 30.9 m |
| 1 | Mausoleum at Halicarnassus | c. 350 BCE | Carian/Greek | podium 38 x 32 m, 36 Ionic columns, stepped pyramid |
| 2 | Persepolis, Apadana | c. 515 BCE | Old Persian, Elamite | hypostyle 6x6 columns, 60 x 60 m, porticoes |
| 2 | Banditaccia necropolis, Cerveteri (Tomb of the Reliefs) | 7th-3rd c. BCE | Etruscan | tumuli with chamber tombs |
| 2 | Ishtar Gate and Processional Way, Babylon | 575 BCE | Neo-Babylonian, Aramaic | double gate + 250 m walled way |
| 3 | Pergamon Altar (+ acropolis, Telephos court) | c. 180-160 BCE | Koine | podium + frieze walkway (done) |
| 3 | North Palace, Nineveh (+ more rooms) | c. 645 BCE | Neo-Assyrian | galleries (done) |
| 3 | Numantia (with Iberian and Vascon neighbours) | 2nd c. BCE | Celtiberian, Iberian, Aquitanian/Basque | hill town: street grid, double wall |
| 3 | Dur-Sharrukin (Khorsabad), palace of Sargon II | c. 710 BCE | Neo-Assyrian | lamassu gates, courts, throne room |
| 4 | Chysauster courtyard village, Cornwall | c. 100 BCE-300 CE | Cornish | oval courtyard houses |
| 4 | Kizil caves (Tocharian donors) | c. 500-700 CE | Tocharian B (Kuchean), Tocharian A | rock-cut central-pillar caves |
| 4 | Palace of Knossos | c. 1700-1400 BCE | Minoan (Linear A, unread) | central court + labyrinth |
| 5 | Ur: ziggurat and Royal Cemetery | c. 2600-2100 BCE | Sumerian | stepped ziggurat 64 x 46 m |
| 5 | Cashtal yn Ard, Isle of Man (chambered cairn) | c. 3000 BCE | Manx Gaelic (later islanders) | forecourt + five chambers |
| 5 | Tower of Jericho | c. 8000 BCE | none survives: calls and gestures | round tower + inner stair + town wall |
| 5 | Göbekli Tepe | c. 9500 BCE | none survives: calls and gestures | T-pillar circles (enclosures A-D) |

## Douglas's asks, sitting 3 (2026-11-04) — COMPACTION GUARD
25. "Continue exactly as you were doing with a full-budget interaction on all cited deficiencies" (chat + roadmap).
26. **0880 *Yes-No Column, Come To Life!* is the TITLE track, forced over the vocal/genre rule** (VOCAL_OK in
    tools/pick_music.py; done 2026-11-04).
27. **Nothing that requires making a login.** Sketchfab / Scan the World / MyMiniFactory models are PARKED (not
    "soon"); docs/MODELS.md keeps the list for a later decision. Every source must be reachable without an account.
28. **"getting the enemies to have at least crude limb articulations based on best-guess ... a general addition to the
    DPS phaser games process functionality ... so that for example the lions aren't just gliding toward the player
    without walking/striding/running locomotion, in the case of quadrupeds galloping or variants too."** Done v0.85:
    the PAPER-DOLL RIG (live/src/rig_pose.js + rig.js, tools/rig_cutouts.py); the DPS kit in
    `D:/dps phaser projects/tools/paper_doll/` and `PAPER_DOLL_RIG_PLAYBOOK.md`, referenced from the related playbooks.
29. **"for every enemy type, and also for allied or friendly NPCs just gesturing at things ... once built, reference it
    appropriately in the playbooks."** Done: a body plan for all 77 creature and people types; people beckon, POINT to
    their ring's next medallion, talk with their hands.
30. **"other little shifting or wiggling or whatever that the enemy's torso does."** Done: breathing, weight shift,
    footfall bob, gallop rocking and stretch, flinch, lunge, bow draw, skid wobble, head nods.
## Douglas's asks, sitting 4 (2026-11-04) — COMPACTION GUARD
31. "Do an equal size interaction to the last one of equal robustness with an eye to continuing to fulfill anything that
    was promised but not finished." Done v0.90: the promised-but-open items, in order of what a player sees: full-body
    cut-outs chosen by looking (SOON k), the walls' late arrivals reviewed (o), the 1930 public-domain window for the
    papers, the rig's Phaser adapter run for real (p), the four missing real animals (item 6), C# LIVE (the twelfth
    language: item 4), UBT asked of gentle again (q: refused, 4.9 GB free).
## Douglas's asks, sitting 5 (2026-11-04) — COMPACTION GUARD
32. "Go down the roadmap on deferred items and hit as much as you can" (k2/k3 traces, art, papers, UBT...).
    Done v1.00 for the deferred single-player mechanics (Eris' apple, the klepsydra, nets, chains, falling walls,
    Ariadne's thread, Asclepius' springs, the Delphi wager, the gallery, Apollo's arrows, Pegasus). k3's four traces
    were already in the tree. STILL SOON: k2, the unreviewed realm pictures, Numantia's papers. UBT stays parked
    until the box has 8 GB free.
33. The features of Gauntlet 1 and 2 and Gauntlet IV, Ikari Warriors / Victory Road / Ikari III, Heavy Barrel, TNK III,
    Time Soldiers and every Kid Icarus game (coin-op where there is one), "cast in a Wolfenstein 3D sense", "correctly and
    noninfringingly translated to THIS game's plot", No Text, fresh voice and SFX, as the ancients would have seen them,
    cleaving to Great Works of Art, with public-domain stories that match; expand the world's layout for them; roadmap
    what does not fit as SOON. Done v1.00 for the features that fit one player. Co-op and versus stay SOON.
    The translation table is docs/INSPIRATIONS.md; the passages docs/STORIES.md.
Plan this sitting (tick in the log): six bare works sourced and cut; x3 finished for the first three; slab ranking
(no sky, most relief) + texture ATLASES; per-work cut-outs, sigils and glyphs chosen by looking; papers reviewed by
title and the thin works topped up with open-access studies; the other nine polyitch languages; per-work Wile E.
traps; Hu-Nam omens, medals and a pictogram kill feed; the core temple raised from its DXF; real CC0 animal calls
under the cries; itch screenshots at 1920 x 1080; UBT if gentle allows; then ship.
## Douglas's asks, sitting 6 (2026-11-04) — COMPACTION GUARD
34. **"create a 3D visual cortex or borrow one from the internet to infer all cut-out pop-up monsters and
    whatever other methods to get them to properly have proper layout of their torso and limbs to match what
    logically the creature type would truly be in 3D."** Douglas notes a bunch of weird animals that are oval
    shaped, whose presented raster is an unrelated image, such as a still of an archaeological dig. SOON, not
    built this sitting: open-roadmap item s. The gallop stays on the card until that cortex has measured a spine.
    The billboard yaw is left as the camera-facing yaw. A constant extra turn on it would set the oval edge-on.

## Douglas's asks, sitting 8 (2026-11-05, Grok then Fable) — COMPACTION GUARD
35. (to Grok) "do another full budget interaction mostly on wiring things that are promised but missing, and go
    down the general deferrals in the roadmap"; the Mirror Fall tracks to be labelled as the audio they are, and
    "fix the master reference database file in the DPS phaser games system as a whole"; further non-vocal tracks;
    "six islands were promised ... wire those for real", then "if six islands being fixed is deleterious, then
    instead blend it aggregately or additively". Built by Grok in the tree, sealed in v1.38.
36. (to Grok) "when i have a mature DPS game but i notice 'hey it has no final win condition' prep for that wiring
    where it will have overall progress and save-states and the end goal"; "the save menu with (J)ourney like i
    do for other games to continue their journey where they can continue from death"; "the continue to be
    available from pause as we did for things like riders of the nine planes. but always conforming to the
    no-text requirements"; "dont forget the speech wirings for all the save state flow"; "write a global scheme
    as if Fable was about to pick it up". Grok wrote `docs/JOURNEY_SCHEME.md`.
37. (to Fable) "pick up the game ... where grok just left off ... do the deep system analysis: we feel the game is
    now rich but the player wouldnt know what the long-range Full Win condition for the game is, please wire
    that win condition, the win screen, the save state system as described"; "that also encompasses the deep
    system analysis that only fable can do if the global organization of the game is anywhere wrong-headed";
    "remember to read the txt file ... about the premise of the game and the game jam requirements". Done v1.38.
38. (to Fable, mid-sitting) "put the remaining questions for the user to decide in a series of multiple choice".
    Asked, answered, built: **a deed in each realm**; **no errand holds the gate**; **three laurels on a rise**;
    **the crown is the errands only**. The table is in `docs/JOURNEY_SCHEME.md`.
39. (to Fable, mid-sitting) "in the high score list put like i usually do, indicators of partial progress the way
    super mario bros would have '8W-3' in the high scores list in 1986 but, obviously conforming to the no-text
    rule ... also be used in the save state menu of the Journeys the way that the 2nd [quest] status of original
    zelda 1 had link raising his sword. make suitable iconography for both". Done v1.38: the strata mark and the
    hero with the raised sword (spoilers.txt, THE HI-SCORE TABLE and TITLE J).

## Douglas's asks, sitting 9 (2026-11-05, Opus 5.5) — COMPACTION GUARD
40. "now that we're in opus 5.5 do a full budget interaction wiring anything that is promised but not wired, and go
    down the roadmap deferrals and address them all". Found mechanically by `tools/wiring_audit.mjs` (new): the ring
    lines are v0.50's (ring 1 says "Pergamon", ring 2 "Nineveh"; rings 3-8 silent), five silent events (Thanatos'
    cry, the herm, the Khorsabad scribe, freed comrades, Theseus), no ammunition anywhere for Zeus' thunderbolt,
    and shot traces (the thunderbolt's chain, Apollo's arrows, archers' arrows) recorded and never drawn.
41. Asked as multiple choice, answered: **two players = split-screen, player 2 lighter** (P2 on a gamepad or the
    numeric keypad; walks, fights, eats, takes ammo; beasts hunt the nearer player; vehicles, wings, rites and the
    journey stay player 1's; **versus = a sling duel in Olympia's stadium, first to five hits**). Douglas: "the user
    doesnt really have hosting but you could theoretically build the code for it": itch.io hosts static files
    only (no game servers found), so two players are LOCAL. **More weapons than two** (Heracles' club, the boxer's
    himantes, Hermes' kerykeion, the pentathlon javelin). **Grow the grid.**
42. "if in the foregoing expanding to 320 said-no-to an original grand vision, we still want that grander vision for
    the total layout of the entire 3D space of the game. continue on that principle." Asked with maps, answered:
    **THE OIKOUMENE**. The rings of time move to the centre of the world; the realms take the Greek cosmos's own
    quarters: **Olympus NORTH and rising**, **Hades WEST and sinking**, **the March EAST** toward Persia, **the games
    ground SOUTH** (Olympia's stadium, hippodrome, gymnasium and palaestra, from the excavation plans); **Okeanos**
    rings the whole world as its edge; the east course keeps its shaft and gains a second wing. v1.38 tablets may
    stop opening (accepted).
43. "get its levels into the verticals too: up into the sky, down into Hades (Charon etc)" and "in the verticals be
    inspired by Kid Icarus to a great degree (all entries in its series no matter how obscure, right to 2026)":
    the NES/Famicom Disk original (1986), *Of Myths and Monsters* (1991), the Famicom Mini (2004), *3D Classics*
    (2011/12), *Uprising* (2012), the Smash Bros. stages (Skyworld, Palutena's Temple, Reset Bomb Forest), and the
    re-releases to Switch Online. As always: mechanics only, re-told by ancient sources, never a name, picture,
    sound or level of those games (`docs/INSPIRATIONS.md` is the table).
44. **SOON (asked as SOON, not for this sitting):** "we need every joke about religious temples in super ancient times
    down to late antiquity and classical times about how back in those days temple-going might have been less serious
    and more a merging of functions like going to the football game today would be or going to a casino or other
    entertainment functions were 'clumped together' here i mean jokes back in the actual way back historical times
    that people made about irreverance and the combining of functions in the temple experience that we would find
    alien today. infuse the dialogue of the friendly NPCs with this". Open-roadmap item **w** holds the plan.

46. (same sitting) "in the verticals remember we're not forbidding ramps or ladders": the stairs into Hades and the
    ramps between the sky islands stay, and the climb out of Hades gets ladders at every ledge; the camera climbs.
47. (same sitting) "if it isn't here yet we should probably have some teleoprtation features too with the appropriate
    fancy animations and visuals ... that means portals and stuff". The herms and the twin mouths teleported with no
    picture at all. Built: one warp effect for every teleport, swirling portal discs, shimmering time gates, and the
    gates of horn and ivory in the deepest hall of Hades (Odyssey 19.562-567; Aeneid 6.893-898).
48. (same sitting) "in all the stuff preceding make sure non-text symbols are added with appropriate coloration (and
    possible pulsing or cycling based on importance to game progression) to the minimap, since the last time the
    minimap was made more verbose". The round map and the wax tablet draw a SHAPE per kind (not only dots), coloured
    by kind; what a deed still wants pulses gold; portals cycle; the optional stays steady.
49. (same sitting) "probably some cool representation in addition to the minimap would be needed that is 3D to handle the
    heights and belows, sort of a premium minimap display unlock like the Aleph in riders of the nine planes is, but
    translated INTO this game's aesthetic and plot". Built as **the shield of Achilles**: Hephaestus forged it in his
    house on Olympus (Iliad 18.369-617) with the earth, the sea and the sky on it and Okeanos round its rim (18.607),
    which is the Oikoumene's own shape. It lies at the summit; M then turns tablet -> shield -> off. A bronze relief
    of the whole world, heights and depths, the hoplite and the unfinished deeds marked on it.
45. (same sitting) "in the roadmap suggest adding numerous other digitized voice timbres besides just the generic one at
    the start of the game that gives tutorial command references / particularly we need some female voices in there
    too". Open-roadmap item **x**.
50. (same sitting) "on the title screen do we have my standard system that 'X' advances through the splashes and 'Z'
    goes backward in splashes yet? with the implicit scheme of riders of the nine planes navigationally". It did not.
    Built: the SPLASH DECK (main.js visibleDeck/deckGo, hud.js drawDeck): X forward, Z back, round through the title;
    a dot per page, a click on a dot goes there; a page not yet earned (the hall of the best, before any score) is
    absent, not empty (Rider's own rule). A standing scheme for every DPS title (memory: dps-splash-deck-xz).
51. (same sitting) "genuine ancient sheet music's proper midi contents should play to genuine ancient instruments ...
    in a license-permissible way please harvest and infuse at proper plot moments in the game with events and et
    cetera, the rest of this music and get me decent synthesis of the ancient pieces" and "in the same way as you did
    the Irish midi for clover delve, these pieces become full members of this particular DPS game's internal background
    music set in the shuffler button in the music display, and therefore would get appropriate display elements in the
    label in the music system giving attribution and source credit". Open-roadmap item **y**.
52. (same sitting) "read carefully how we solved some of the MIDI in clover delve and maybe avoid the same problems we
    had there, and build a better player than we had back then now that AI is more advanced" / "i mean for our ancient
    pieces in THIS game". Built: `live/src/mousike.js` (its header lists each Clover Delve fault and what replaces it).
53. (same sitting) "if the music suggests brand new autoquests with the attendant new graphical assets, then go create
    them and add them to the game's matrix (and if that means new 3D world-space, then expand the 3D world for those
    quests too". Item **y**.
54. (same sitting) "if there are known recorded vocal intonations that go with the ancient music they should be voiced by
    an NPC nearby where the music plays with some rationalization why theyre doing that / if those lyrics are in
    ancient language text we'd want to hear our voices voice that". Item **y**.
55. (same sitting) "funny play on words or inferences that a trained academic on these ancient civilizations would
    instantly recognize (tasteful, but) super funny jokes you'd need to have studied in higher learning to notice ...
    get a good diverse number of those jokes. from any of the content including the songs getting MIDI treatment / i
    mean that to be in the voiced speech". Item **z**.
56. (same sitting) Voice harvesting: "are there any licence-appropriate OPEN SOURCE VARIANTS of Age of Empires by fan
    communities ... Empire Earth ... Total War ... Age Of Mythology ... if their corresponding text of what theyre
    supposed to be voicing, is also known" / "i do NOT mean their commercial sounds but just things random fans made" /
    "if an entire game is public domain and has ancient voices, but the voices are free to use, expand your search".
    Found (2026-11-05): **0 A.D.** (began as an AoE II fan conversion; now open source) ships human Latin, Greek,
    Persian and Napatan voices, male and female, under CC BY-SA 3.0 (`binaries/data/mods/*/audio`, attribution
    Wildfire Games). Age of Mythology fan voice mods reuse the commercial banks (excluded); Europa Barbarorum's
    researched Latin/Greek/Celtic voices are all rights reserved (excluded unless the EB team grants it); MegaGlest is
    CC BY-SA with no Latin found; Wyrmsun's Proto-Germanic is CC0 but fits no work. **Douglas decided (multiple
    choice): take 0 A.D.'s voices in ALL FOUR languages** (credited; those files and our processed versions stay CC
    BY-SA; where the exact words are unpublished, the file's own name is its meaning: my_lord, what_is_it, attack);
    **LibriVox's Greek Odyssey (public domain, modern pronunciation): skip it.** Item **x2**.
57. (same sitting) "roadmap that having obtained other voice sources to do the appropriate pass of Emplacement into
    existing needs-for-speech through the whole game". Item **x3**.
58. (same sitting) "if an NPC is speaking partly from sample and partly from the artificial-voice that we need to build
    out the capability to blend the timbral quality of the sample into the artificial voice for the rest of That NPC's
    voicing of dialogue so it doesnt sound herky jerky up-down". Item **x4**. "and in the foregoing point out it would be
    super useful for polyasset to learn how to do that for all future games anyway" (x4, and the polyasset playbook).
59. (same sitting) "this brings up a point we need some Gothic content. add to the roadmap that this should be grafted on
    the game with all new content inspired by the way it was handled in A Barnstormer In Oz by PJ Farmer but appropriate
    to our game". Item **g**. Decided 2026-11-05 (four questions). Not built yet.
60. (same day, step 11, three questions) Mesomedes' Hymn to the Sun and Limenios' hymn are read by eye from the
    public-domain editions (Jan, *Musici scriptores graeci*, 1895 and the 1899 supplement; Reinach, 1893–97) into
    our own MIDI. Vocal line only: Boëllmann's 1897 piano part stays out. Heard at the summit and at Bassae.
    The Hurrian hymn to Nikkal is a short guess of our own, and the voice says so, the way the Gothic drone is
    labelled. Each of the three is restored in stretches by an errand, the way the Delphic stones restore the paean.
    A found piece stays found on a rise, because it is a taken thing. The locks do not move.
61. (same day) The line-count page speaks the roadmap table, not the length of the voice ledger. A slider at the
    bottom of that page turns either way through English and the ancient tongues the ledger can voice. Each row is
    an abacus. As a row is said, the rod being spoken lights: ones, tens, hundreds, thousands, ten-thousands,
    hundred-thousands, and millions, including a zero on an empty higher rod. **Standing rule:** `tools/linecount.py`
    keeps those spoken atoms as current as the table. The atoms are digit × place × tongue, so a new total speaks
    the new digits and does not need a new sentence. A clip already on disk is not restamped.

## Douglas's asks, sitting 10 (2026-11-06, Claude Opus 5.5, after Codex/Astra's v1.58) — COMPACTION GUARD
62. "in whatever language in the line-count splash screen that they are reading the lines of code total for each
    programming language, to NAME the programming language either in english or in the same language as the count
    and to build a new toggle for which of these the voices will state the programming's language's name in. make a
    best guess if the equivalent translation doesnt exist in whatever ancient language but get it very close. so
    we'll need a graphical switch for the toggle that looks obvious. it will read the name of the language right
    before reading out the line count's vocalization". Done v1.60: the NAME SWITCH (N, or a click) and 23 x 18 names.
63. "ship the 1.58 failed things under 'gentle'" as one task, alongside the rest. Done: v1.58's -win-unpacked.zip
    and -win64.exe built from the untouched v1.58 tree (`tools/ship_desktop_v158.py`), receipt over all five.
64. "the game jam is due in 4 hours so we do need the gameplay shots ... a good screenshot for the 'ItchSize' like
    630 x 500 px and ... some 2160 px x 2160 px of the splash screen explanations, and several good gameplay shots
    that are diverse, put that in an easy-to-understand directory so i can just put them in the Itch.IO project
    space on the next version ship" / "we harvested the shots in the other games from the harness tests". Done v1.60:
    `itch-page-v1_60/` at the root (cover, splash 2160 x 2160, gameplay 1920 x 1080, README), shot by the harness.
65. (same sitting) "read the agent hygiene playbook to see where the paths of the prior conversation contexts are on
    c:\ and d:". Every store is on C: (there is no D:\Users): Claude `C:\Users\exede\.claude\projects\D--dps-phaser-
    projects-NoText-*` (four sessions, this one included), Cursor (Grok 4.7) `.cursor\projects\d-DPS-Phaser-Projects-
    NoText-*\agent-transcripts`, Grok CLI `.grok\sessions\D%3A%5CDPS%20Phaser%20Projects%5CNoText*\prompt_history.jsonl`,
    Muse `.local\share\muse\sessions\2026\11\04\01a1aa28-*`, Codex/Astra `.codex\sessions\2026\11\05\rollout-*01a1aee2*`
    and `.codex\history.jsonl`. Gemini's CLI only opened the folder (`.gemini\antigravity-cli\log`, 2026-11-05 19:19).

66. (same sitting, after v1.60) "continue the rest of the voice casting with wildly diverging sounding voices for monsters
    and friendly NPCs from the appropriate public domain sources (douglas doesn't have time to do his own voice jokes
    etc) ... diversity of timbre ... and exclamations like 'attack!' in the ancient languages"; then "a light emphasis on
    just making things more clear and sensible to a human player throughout the game as it's already kind of cryptic as
    a puzzle solving game ... stringently adhere to the no-text rule" and "you can beef the tutorials slightly"; then
    "if there's any remaining budget ... work on the rest of the 'still open' list ... and then ship". Done v1.64:
    THE CAST (tools/voice_cast.py), THE NUDGE, the fuller first lesson, and seven temple jokes (item w, part).

## Open roadmap (read before a pass; update before you stop)

## How a release date is spoken

Version arithmetic: 1.68 + 0.01 = 1.69, the spoken catalogue. The same pass adds two joke pockets. They are not a further hundredth: they reuse the Gothic carve and they are not deeds.

The master file DPS_MUSIC_MASTER.txt keeps ordinary Anno Domini dates. It is game-agnostic. The game does not store a second calendar there. A culture's own era is used only when a voice speaks the date. Fifty-nine catalogue dates were already in the master. ID3 had nothing empty to fill. Four ancient pieces have no explicit year (Seikilos, the Gothic drone, the sun hymn, the Hurrian hymn) and the voice does not invent one. The two Delphic paeans and Limenios are 128 BCE, spoken as an Olympiad.

Russian albums, the ones named in Glagolitic, speak a Julian Old Style day and the year от сотворения мира. That is the Byzantine era, the one Russia used until Peter. From January through August the spoken year is the Anno Domini year plus 5508. From September through December it is the Anno Domini year plus 5509, because that year began on 1 September. A year with no month uses plus 5508. The check is Peter's decree: the day after 31 December 7208 is 1 January 1700. In 1900-2099 the Julian day is the Gregorian day minus 13.

Greek albums, and a Greek ancient piece that actually has a year, speak Olympiads counted from 776 BC. An Anno Domini year Y has year-index Y+776. The Olympiad is (index minus 1) divided by 4, plus 1. The year within that Olympiad is (index minus 1) modulo 4, plus 1. 128 BCE is Olympiad 163, year 1 (index = 776 minus 128 plus 1).

Akkadian, which is the Ešrā albums and IstEsra, speaks the Seleucid era, the one used in cuneiform. After April, or a year with no month, the spoken year is the Anno Domini year plus 311. January, February and March use plus 310. A Bronze Age piece older than 312 BC is not forced onto that era. The Hurrian hymn is one of those.

Kantakainen, the Elvish album, has no licensed Quenya voice, so the mouth is Finnish eSpeak, which Douglas approved. The era is the Seventh Age and the year number does not change. The source is J.R.R. Tolkien, The Nature of Middle-earth, edited by Carl F. Hostetter (2021), page 39: "we being in 1960 of the 7th Age." Hostetter treats Gregorian 1960 as year 1960 of the Seventh Age, begun at the Incarnation. Douglas first said Sixth Age. That is the medieval Catholic name for the present age, and it is not the sentence in the book. Finnish "seitsemäs aika" stands in for the Quenya era-name.

The Gothic drone, when a year exists, speaks German "im Jahre N nach Erschaffung der Welt" on that same Byzantine count, because that is the creation-era the German and Russian books shared. The mouth is the game's existing de+m3 Gothic voice. A Gothic piece dated before the era does not use that count.

English albums speak the civil date, and they do not speak an era name.

These mouths are used again only where that language is already the one the moment calls for. The Russian pocket speaks Russian. The birch pocket speaks Finnish, the stand-in, and it does not quote a book. Neither pocket is a deed, and neither changes the twenty-nine things at the god's gate.

**GROK, FIRST (Douglas, 2026-11-06, after v1.66): the music bar loses its words; the title is SPOKEN.** Shipped in v1.69, below. The Peter Jackson accent was not used: no licensed Quenya reference, so Finnish eSpeak is the mouth. Strip the
track-title (and album) TEXT from the music display entirely (`live/index.html` #track-title/#music-album,
`MusicManager.js`; keep the icons, sliders, links and their hover credits as pictures). Instead the track's title is
recited in speech when a track starts (and on hover of the note), through the Voice Ledger's house path
(`tools/gen_voice.py`, one clip per track, ids `mt_<serial>`; Ogg/Opus by polyitch -opus; rides the PAX banks).
Accent by the title's own origin: a DPS title on a Glagolitic-named album -> a thick Russian accent (eSpeak `ru`
reading the English, or a CAST variant); an Akkadian title -> the Akkadian voice the ledger already uses; a Quenya or
Sindarin name (e.g. Kantakainen) -> an Elvish accent in the manner of the Peter Jackson films, measured from FAN-MADE
public-domain / free-licensed Elvish recordings (no film audio; check each licence, provenance beside it), via
polyasset `voiceprint`/`voicematch`; failing those, sites that give free Elvish voicings, licence read first. The
narrator's English for the rest. Update spoilers.txt and the ledger (`docs/VOICE_LEDGER.md`). This comes BEFORE v1.67.

**v1.68 — pause T is the title; the deck T used to open is still there (2026-11-05).** Version arithmetic: 1.66 + 0.01
(the pause menu) + 0.01 (the splash ring from a run, and a click on a count row) = 1.68. In Riders, Escape pauses and
T on that menu returns to the title. ALTARCATION had been using a bare T on the pause menu to open the briefing deck,
so a player who knew Riders read the key as "title" and nothing happened that they expected. Pause T now keeps the
journey and returns to the title, and a pediment sits beside the key so it is not a bare letter. What that T used to
do is not dropped: X on the pause menu opens the deck at the first page, Z opens the last page. From a run the splash
row is every lesson plus the title (the ringed circle at the front). X, Z, the arrows, or a click on that circle keeps
the journey and returns to the title. T from the title and T in a run still open the deck; T or Escape still closes it
back to where it was opened. On the line-count page a click picks the abacus row by the pointer's height and the count
is said again from that row. The old `tools/_pending/v167_ring_patch.py` is not the patch to apply: it sent pause-T
into the pages and then hoped an arrow would reach the title. The spoken catalogue is the section above this one.

**md. SOON: THE MEMORY DIET (Douglas, 2026-11-06: "should we use a button press in the workings of the games ... is it
also unethical to send them a memory hog of a game").** Decided by reasoning, for Douglas to overrule: the easy button
stays on the BUILD box (he consents there) and never ships in a game: a game must not trim other people's programs
(their browser, chat, music), it creates no memory (Windows already trims under pressure, and the trimmed apps stutter
paging back), and a process that touches others looks like a "RAM booster" to antivirus and store review. The duty is
the other way round: do not ship a hog. Measured: the exe's `--ak-smoke` peaks at 3.4-4.2 GB, a Chrome probe ~4.5 GB
(software GL inflates it). Target: under 2 GB on a real GPU. Ways: each ring's atlases fetched when its door is near
(not all at boot; the opening corridor and three looks unchanged), far rings' textures released (releaseScene already
does it on a raise), smaller atlases when `navigator.deviceMemory` is low, Electron's JS heap capped
(`--max-old-space-size`), and the game trimming ONLY ITS OWN working set when paused or minimized (legitimate: it
touches nothing else). Measure before and after with `tools/probe_budget.mjs` and the smoke's peak.
The house has done each part before; borrow, do not reinvent. In order: (1) a SOAK first, Faithful or Fickle's
`tools/perf_soak.mjs` (the packaged exe on a debug port, every frame delta, the governor level, the JS heap and
persistence writes once a second: it found FoF's "stutter-lag every few seconds"), so we know whether ALTARCATION leaks
or only weighs; (2) Flight of the Flightless' "not the whole galaxy at once": stream the rings by nearness;
(3) FoF's GOVERNOR (a smoothed quality level that steps detail down when frames or the heap strain: far creatures,
atlas tier, draw distance); (4) the self-trim on pause or minimize. Douglas, the same evening: "AltarCation doesn't yet
have those bad of a problem, maybe a little bit": modest priority, after the jam.

**x2. The 0 A.D. voices (ask 56, decided).** Fetch `binaries/data/mods/public/audio/voice/{greek,latin,persian,napatan}/civ/*.ogg`
from the 0 A.D. repository (raw files, no login), keep LICENSE.txt beside them, write a provenance row per file (path,
sha1, licence CC BY-SA 3.0, "Wildfire Games, https://www.wildfiregames.com/"), and give the zips a CREDITS/LICENSE note.
Known texts: the Latin list (forum topic 18631: Avē, Quid est?, Domine?, Ambulābō, Pugnābō, Aedificābō, Agrum colam,
Cōgam, Agam, Piscābor, Aggrediar!, Restituam, Vēnābor, Cūrābō, Incēdam!, Recēdam!, Clāmāte! Victrix!!, Praesidium mē
pōnam). Greek female is modern pronunciation (say so in the ledger). Persian and Napatan by file meaning.
Fits: Latin -> Scipio's legion at Numantia (lat, 2nd c. BCE); Persian -> Persepolis and the Great King's men on the
march (peo); Greek -> the hoplites, the comrades, the agon; Napatan -> no work is Kushite yet (hold, or a Kushite
envoy at Persepolis' Apadana: the Kushites bring tribute on its east stair, a carved fact).
Fetched 2026-11-05: 181 ogg and their xml, unchanged, in `assets_src/voice_0ad/` (greek, latin, persian, napatan),
with `LICENSE.txt` and `PROVENANCE.json` (path, sha1, CC BY-SA 3.0, Wildfire Games). The xml names the file and
does not print the words, so the filename remains the meaning. Greek female is modern pronunciation. Seven of
them are spoken (x3). The cries that already said other sentences (`lat_halt`, `opr_halt`, the Attic lines) stay.

**x3. THE EMPLACEMENT PASS (ask 57).** With more voice sources in hand (0 A.D.'s four languages, women's voices among
them; Douglas's talent as it arrives), go through EVERY need for speech in the game, not only new ones: each ledger
line's speaker, language and sex against the best real voice there is for it, and every silent moment that ought to
speak (the audit's `silent` list is the floor, not the ceiling). A line keeps its id (ids are the contract); its
source changes and the ledger says which.
First barks spoken 2026-11-05, without touching a line that already says another sentence: legionary attack,
Immortal attack, the march's to-war, an Amazon's attack (Greek female, modern pronunciation), a comrade's
"I'm coming", "yes" once on the stadium lane, and a Kushite "my lord" once indoors at the Apadana. The rest
of this pass (every other ledger line, every other silence) is still open.

**x4. TIMBRE BLENDING (ask 58).** A speaker who has both sampled lines (0 A.D., talent) and synthesized ones must sound
like ONE person. Build it in `tools/gen_voice.py` as a per-speaker "voice print" measured from that speaker's samples
and applied to every synthesized line of the same speaker: (1) pitch: the samples' median f0 and range set the eSpeak
base pitch and range (and a PSOLA nudge after); (2) spectral envelope: the long-term average spectrum of the samples
against that of the synthesized lines gives a smooth matching EQ (1/3-octave, clamped to +-9 dB); (3) formants: a
small warp toward the samples' F1/F2 means (vocal-tract length); (4) the channel: the samples' bandwidth, noise floor,
room tail and loudness (LUFS) copied onto the synthesized lines (a mic-and-room match, not a voice change); (5)
cadence: speed from the samples' syllables per second. Check by ear (Douglas) and by number (the LTAS distance before
and after, per speaker, written to docs/VOICE_LEDGER.md). Never alter the CC BY-SA samples themselves beyond trims
(they stay CC BY-SA either way); the synthesized lines move toward them.
**Douglas (same ask): polyasset should learn this for all future games anyway.** So it is built ONCE, as a polyasset
capability, not as ALTARCATION-only code: `polyasset voiceprint <samples...> -> <print.json>` (measure: f0 median/range,
LTAS in 1/3 octaves, F1/F2 means, bandwidth, noise floor, room RT, LUFS, syllable rate) and `polyasset voicematch
<print.json> <in.wav> -> <out.wav>` (apply: pitch nudge, matching EQ, formant warp, channel match, loudness), with its
own selfcheck (a synthetic voice pushed toward a synthetic print must land within a set LTAS distance). gen_voice.py
then calls it per speaker; every later DPS game that mixes recorded and synthesized voices gets the same smoothing for
free. Write it into the polyasset playbook (the house copy in `_playbooks/`) when it lands.
Landed 2026-11-05 as polyasset 1.34.0 (`voiceprint`, `voicematch`, selfcheck VOICEPRINT OK; the house playbook and this game's copy both carry the two rows). `tools/gen_voice.py` applies a print only on a fresh eSpeak line, and only when `voice_prints/<speaker>.json` is already on disk. No speaker has a print yet. A talent file and a CC BY-SA sample are not passed through it.

**y. THE ANCIENT MUSIC (asks 51-54).** Harvested so far (tools/fetch_ancient_music.py, Commons, licence read from the
file page): Seikilos.mid (PD), 1st delphic hymn.mid (PD), Primeiro Hino Délfico.mid (PD). Wikimedia has no MIDI of
Mesomedes, the second Delphic hymn, the Hurrian h.6 or the Orestes papyrus (searched 2026-11-05); those come from
public-domain editions (Jan, Musici scriptores graeci 1895 and its 1899 Supplementum; Reinach in BCH 1893-94) read by
eye into our own MIDI, or wait. The player is `mousike.js` (render once, ahead, in a worker; the house <audio> plays
it; credits on the hover label). Sung lyrics in the ancient language by an NPC beside the performance, with a reason:
Seikilos at Euterpe's stele; the Athenians rehearsing the paean for the Pythaïs to Delphi; Limenios' hymn at Bassae
(Apollo Epikourios); the Hurrian hymn to Nikkal at Knossos (a singer from Ugarit, which traded with Kaphtor/Crete);
Mesomedes' Hymn to the Sun on Olympus' summit. Music-suggested autoquests (the stele's lost base and last line; the
Delphic hymn's stones, each found fragment restoring a stretch of the music).
Placed 2026-11-05, for the two scores in hand. Seikilos' stele is in Olympia (the singer gives the three lines,
then the last line and the dedication once the base is found at the Mausoleum). The Athenians rehearse the
Pythaïs paean in the Parthenon: four stones (Parthenon, Bassae, Pergamon, Olympia), each restoring a quarter
of the first hymn, and the fourth the same hymn on the hydraulis. A found stone or the base stays found on a
rise, because it is a taken thing. Limenios' hymn, the Hurrian hymn to Nikkal, and Mesomedes' Hymn to the Sun
are read from the editions Douglas named (ask 60, 2026-11-05): Jan and Reinach, vocal line only, into our own
MIDI, each labelled as that reading. The Hurrian hymn is a short guess, labelled as a guess. Each of the three
comes back in stretches: four pieces, like the Delphic stones. What was read is the opening both looks at
Jan's staff agreed on (Limenios, supplement 1899, p. 23; the Sun hymn, lines 7 and 8 on p. 49). The rest of
those pages was not copied. The Hurrian line is a short guess, labelled as a guess. A found piece stays
found on a rise.
The Gothic drone was made 2026-11-05 and labelled in the voice. Tacitus, Germania 3, gives a low roar that swells
(the barditus, shields held to the mouth). Jordanes says the Goths sang their ancestors. Neither wrote a pitch.
The tune here is a drone on D and a chant that rises a minor third and returns, played on the lyre and pipe
this game already has. It is heard only inside the quarter, and it does not enter the music shuffle.
South of the camp, a short hall and one room hold a Visigoth and a Vandal. They are not a new beat and not
a deed. The Visigoth refuses the medieval name "Gothic song" (the Old Hispanic office, Latin, older than
the Goths in Toledo; it is not played). The Vandal, whose language was hardly written, borrows the Goths'
words for the sea. Looked-at pictures: the Walters eagle fibulae (public domain) and a Boscoreale ship
fresco (CC0). New brief noises: a low swell on entering the quarter, a pin-click, two oar-slaps.

**g. THE GOTHIC GRAFT (ask 59). BUILT 2026-11-05, sealed in v1.56.** Douglas answered four questions:

| question | his answer |
|---|---|
| Who crosses? | **Barnstormer.** One Goth crosses first and guards the gods' world. The war band behind him wants Olympia's gold. |
| Where? | **A new outer quarter**, northwest, the same rank as Hades, the march, and the games ground. Added at the END of the world's draws, into wall only. The locks did not move, so SCHEMA stays. |
| Does it hold the win? | **A required deed**, the sixteenth beat. Four acts of four: the scout, the horses, the gold, the gate. |
| What do they say? | **Wulfila's words**, composed into short lines, every Goth on **one timbre** (Wyrmsun's Proto-Germanic when the samples are in; until then one shared voice, and the ledger says so). Nothing is written on the glass. |

The model remains Farmer's *A Barnstormer in Oz*: a later, harder world breaks in, one of them defends the place, and the rest follow with an appetite for it. Here the later world is the Goths (the Heruli sacked Athens in 267 CE; Alaric's Goths overran Greece in 395-397 CE). They are 600 years after 404 BCE, so they enter by a gate, and the ledger says so. No Gothic notation survives: a drone and a chant, labelled as such, when the quarter is built. Pictures, arms, and minimap marks are new, and every picture is looked at before it ships.

**z. SCHOLARS' JOKES (ask 55).** Voiced in-jokes a trained classicist/Assyriologist would catch at once: tasteful,
cited in the ledger's source column, diverse across all eighteen works, the realms and the songs.
Spoken 2026-11-05, narrator, once each, when you talk to that person. Nothing on the glass. Phidias (Strabo
8.3.30), the Chaldean (Herodotus 1.181), the herald (Pausanias 6.20, the Taraxippos), the Nineveh scribe
(Ashurbanipal's own boast of reading), the Athenian (Penrose 1851, the stylobate), the Carian (Pliny 36.30-31),
Xenophon (Anabasis 4.7.24), Ea-nasir (CDLI P414985), the Elamite scribe (the Fortification rations), the
Etruscan (the spouses' sarcophagus), the Pergamon priest (the Telephos frieze inside the Gigantomachy).
Item **w**, the ancient jokes in the people's own mouths, stays SOON.

**x. BUILT v1.64 except (3) and (4) (ask 45, 66): many voices.** `tools/voice_cast.py CAST` gives all 56 speakers who are
not the narrator, the officer, the singers, the chorus or the one Gothic voice an eSpeak variant, pitch, speed and an
effect (temple, herald, gruff, old, small, ghost, demon, hiss, beast, lion, giant, bird); 14 more 0 A.D. recordings
(SAMPLES) and 6 attested battle-cries (CRIES) are cry FAMILIES (`alt:<cry>`, picked in `audio.js V.cry`). A line is
said again when its cast changes (ledger `cast`). Still open: (3) a narrator per quarter, (4) per-voice digitizing
rate. The v1.60 note follows. **v1.60:** Built: (2) for the Minoan priestess
(`de+f3`), Circe (`grc+f5`), the Amazon's war-cry (`grc+f4`) and the three heroines (`grc+f2`: six `*_f` lines filed
under `event@f`, preferred by `audio.js V.event` while `HEROES[i].female`); `tools/gen_voice.py SPEAKER_VARIANT`
re-says a kept line when its speaker is recast, and each ledger status names its variant (5). Still open: (1) a
variant for every other speaker, (3) a narrator per quarter, (4) per-voice digitizing, and Persephone and Medusa (no
lines of their own yet). The plan as asked: Today almost every placeholder is one eSpeak NG
timbre per FX kind (the narrator `en-us` digitized to 8 kHz, the officer `en-gb-x-rp`, one `npc` pitch for every
person of every people). Suggested, in order: (1) a speaker table in `tools/gen_voice.py` (speaker -> eSpeak voice,
variant, speed, pitch, FX), so a line's voice follows WHO says it, not only its kind; eSpeak NG ships variants
(`+f1` .. `+f5` are female, `+m1` .. `+m7`, `+klatt`, `+whisper`, `+croak`), chosen per speaker after listening.
(2) Women speak in women's voices: the Knossos priestess, the Etruscan of the spouses, Circe, Medusa, Persephone,
the Pythia-like oracle lines, and the three heroines' own lines (Penthesilea, Medea, Atalanta: their names on the
title and their hunger cries). (3) A different digitized narrator for each quarter of the world (an Underworld
voice for Hades, a herald for the games ground, a wind-thin voice for Olympus), the corridor narrator kept for the
lessons. (4) Keep the Gauntlet-style digitizing as the house sound; vary its rate and bits per voice. (5) Mark each
placeholder's timbre in `docs/VOICE_LEDGER.md` so Douglas's talent can cast to it. Regenerate only the lines whose
voice changes (`VOICE_REUSE=1` keeps the rest), then `polyitch -opus`.

**w. PARTLY BUILT v1.64 (ask 44): the temple as a fairground, in the people's own mouths.** Seven jokes are in
(`docs/TEMPLE_JOKES.md`: Epictetus, Diogenes, Aristophanes' *Wealth*, Pausanias' Zeus Apomyios, Plutarch's guides,
Theocritus 15, Aelian), each in the person's tongue and cast voice, then once in English by the narrator. Still open:
the other leads below (after checking their texts) and the AUTOQUESTS seeded from the jokes. The plan as asked: Collect jokes that ANCIENT people
made (not modern jokes about them) about irreverence at temples and festivals, and about the temple as a market,
bank, barbecue, crowd, show and gambling floor at once. Every line is cited to a public-domain text and voiced in
the speaker's own language with its English in the Voice Ledger; nothing is written on the glass. Each friendly
person gets one or two, matched to their people. Leads to verify against the texts before use (from memory, not
yet checked): the priest of Asclepius sweeping the offerings off the altar into his bag at night (Aristophanes,
*Wealth* c. 676-695); Prometheus' trick, the gods' share of a sacrifice being bones wrapped in fat (Hesiod,
*Theogony* 535-557) and Knemon grumbling that sacrificers bring couches and wine for themselves and give the gods
the tail and the gall (Menander, *Dyskolos* c. 447-453); the Syracusan women shoving through the festival crowd at
Alexandria and talking through the hymn (Theocritus 15); women at the Asclepieion of Cos gawking at the
paintings like tourists (Herodas, *Mime* 4); Olympia's heat, crush, bad baths, rain and din, and people going
anyway (Epictetus, *Discourses* 1.6.26-29); a master threatening a slave with a trip to Olympia (Aelian, *Varia
Historia* 14.18); Zeus the Averter of Flies at Olympia (Pausanias 5.14.1); Thales dying of heat at the games
(Diogenes Laertius 1.39); the Delphi guides who would not cut their speech short (Plutarch, *On the Pythian
Oracles* 395A); Diogenes watching temple officials arrest a man who stole a bowl: "the big thieves are leading away
the little one" (Diogenes Laertius 6.45); the gods living on smoke (Lucian, *On Sacrifices*; *Icaromenippus*);
the oracle as a business (Lucian, *Alexander*); the sacrifice-feast and the oracle-monger in Aristophanes' *Peace*
and *Birds*. Then the older works: Mesopotamian and Egyptian satire and proverbs on temple economies (e.g. *The
Poor Man of Nippur*, the Sumerian proverb collections), only where a published translation supports the line.
Leave out anything that is not safe for everyone (the jam's rule 5). Put the collection in `docs/TEMPLE_JOKES.md`
with citations; wire it through `tools/gen_voice.py` (`talk_<person>` events) and `spoilers.txt`.
Douglas, the same day: "also in those jokes, write actual new autoquest missions pertinent to the jokes." So each
joke also seeds a real side errand a person gives, built like the Copper Complaint (a stage machine in `arcade.js`,
pointing arms, voice only, points on delivery). Examples of the shape, to be grounded in the texts first: catch the
priest who sweeps the offerings into his bag at night (*Wealth*), carry the gods their share of a feast before the
picnic eats it (*Dyskolos*), push a gaggle of festival-goers through the crush to the shrine before the hymn ends
(Theocritus 15), fan the flies off the altar at Olympia (Zeus Apomyios), hurry a droning guide through his speech
(Plutarch). Each errand's stages, rewards and lines go in `docs/TEMPLE_JOKES.md` beside the joke it comes from.
Douglas, again: "in the service of those autoquest missions go ahead and grab any assets you need that are public
domain off the internet for new 2D models, 3D models, and sound effects if needed." Standing permission for item w:
fetch through the house tools with provenance (`tools/fetch_pd.py`, `fetch_openverse.py`, `fetch_calls.py`, `harvest_cc0.py`),
PD / CC0 / CC BY only, no login, every picture looked at before it ships (the belt in AGENTS.md).
And: "if the harvesting fails then make some art with polyasset if needed in a pinch" (generated art is disclosed in
spoilers.txt like the reconstruction bodies, and still passes the look).


**JOURNEY: BUILT in v1.38** (`docs/JOURNEY_SCHEME.md`, "As built" and "Decided by Douglas"). The full win is
every lock read, every ring work stood in, and every realm stood in with its deed done. It is said at the start
of a run, stamped in play, mapped on the pause, kept on a shelf of three (title J, pause J, the fallen
screen's J), and enforced in one place (the throne). `node tools/journey_check.mjs` and
`node tools/probe_journey.mjs` are its gates.

### System analysis (Fable, 2026-11-05): where the organization was wrong-headed, and what was done

Found by reading the whole tree and by measuring (three seeds, real Chrome). FIXED means in v1.38.

1. **An ending with no goal. FIXED.** The game had a win test (the last rebus) and no statement of a goal, no
   place that showed progress, and no reason to see three of its twenty-one works. One definition now
   (`journey.js progress`), four tellings (the start line, the stamp, the pause map, the shelf), one gate.
2. **The throne answered through a wall. FIXED.** `dist < 3.2` with no line of sight: the footstool is three
   cells from the peristyle behind the cella. Measured on the grid, then proven in the probe.
3. **The spine is the rings; the realms were leaves. FIXED by Douglas's answer.** The five ring locks force the
   eighteen works. Hades, the march, Olympus and their set pieces hung off the outer wall, unvisited by a
   winner. A footstep would have been a token; each realm now asks its deed.
4. **Wings and Pegasus fly over every ring wall. NOT A FAULT NOW, and worth knowing.** From Knossos (ring 4) a
   flier could reach the temple and win on the four metopes alone. The gate now wants every rebus READ, so
   flying no longer wins. A side effect stands: a ring's key coin is needed only to walk through its door,
   not for the win. Left so on purpose: flight is earned, and the rebus is the knowledge.
5. **A kept run that forgot its one-shots would have been a money pump. FIXED before it shipped.** The cairn's
   5000, a strongbox, a klepsydra, a rite and a captive's 500 are in the snapshot. Not kept, by choice: living
   beasts (asleep at their posts again), a field's children, dropped loot, chariots, the omen clock.
6. **The scheme's own key was not unique. FIXED.** `id@x,y` collides three to six times a seed. Names carry `#n`.
7. **A dead run kept teaching. FIXED.** Lessons queued for a run played on over its fallen column and on the
   title (`audio.js V.hush`).
8. **The win skipped the hi-score.** Space on the win screen went straight to the title. FIXED: it goes on to
   the three pictures.
9. **Two measures of a run that never met.** Score lived in the table; progress lived nowhere. Now the table
   shows how far each run got and whether the god received it, and the shelf shows the same mark.
10. **STILL TRUE, a rule for every later sitting: a journey depends on `makeWorld(seed)` making the same world
    in a later version.** Locks and works are kept by ring and id, so a tablet survives anything but a change
    to the locks themselves (then: raise `journey.js SCHEMA` and migrate). Taken, dead and sprung things are
    kept by placed name: move a jar and that jar comes back. So: add to the world at the END of a draw
    sequence or on its own stream (as Grok's six islands did with `skyRng`), never in the middle.
11. **STILL TRUE: the player is one bag of about ninety fields, written by `game.js`, `arcade.js`, `rites.js` and
    `veil.js`.** Saving a run meant listing them by hand in two files (`campaignSnap`, `applySnap`). A new
    carried thing that is not added there is silently lost on a rise. SOON t below.
12. **STILL TRUE: every run is seed 404** (the Malbolge oracle prints 404; `?seed=` is a developer's door). The
    world is one authored world. Fine for a jam; a second seed-era is a design choice, not a bug.

- DONE (found in the tree at v1.60, built before v1.58): t. One declared list of the player's kept fields
  (`journey.js PLAYER_KEPT` / `PLAYER_DERIVED`), from which the snapshot and its restore are both read, with a
  self-check that fails when `P` grows a field the list does not name.
- SOON u. The exe's quit flush is written and unprobed beyond the smoke's file round-trip: close the window
  mid-run on the packaged exe and read `%APPDATA%\ALTARCATION\saves`.
- SOON v. A second deed per realm for the crown (Cerberus, the Great King, Medusa or the Chimaera), if
  Douglas wants the crown to mean the bosses. Not asked.

0. **THE EXPANSION, "SOON" (whatever of items 17-24 this sitting does not finish; see the log for what did).**
   **SOON: a course past the 256 grid.** `GRID_MAX` is 256 and the C kernel buffer is that size. The three
   realms already occupy the growth from 180 to 256. v1.25's veiled course is the east shaft that was still
   wall (x 178–182, beside the march). A second wing needs a new `GRID_MAX`, a larger kernel buffer, and a
   wasm rebuild. It was not done this sitting.
   a. every work's layout from its measured plan (tools/gen_cad.py draws all 18 plates; dxf3d raises them);
   b. per-work cut-outs chosen by LOOKING at each contact sheet (sigils, creatures, people, glyphs, faces);
   c. papers to ~12 per work (fetch_papers.py WORKS table), PD-checked, ARCHIVE_FULL only;
   d. voice lines for every people (Voice Ledger), each with its sigil and a narrator introduction;
   e. creatures of every work: sirrush and aurochs (Babylon), lamassu and apkallu (Khorsabad), the
      Mausoleum lions, Persepolis lion-and-bull, Etruscan Cerberus (Tomb of the Reliefs), Celtiberian verraco
      boars and bulls, the Manx Irish elk, Kizil jataka animals, Knossos bulls and griffins, Ur's Anzu
      (lion-headed eagle) and rams, Göbekli Tepe's foxes, boars, vultures, scorpions and snakes;
   f. rebus locks per work (each work's own pictures), Wile E. traps per work (a rolling Göbekli pillar, a
      Babylon brick avalanche, a Knossos labyrinth pit);
   g. performance at x6 population: AI updates only near the player; voxel figures instanced per type.
   STATUS at the end of sitting 2 (v0.80), and the "SOON" queue, in order:
   h. **SOON: art for the six works still on fallback stone** (Bassae, Parthenon, Mausoleum, Persepolis, Numantia,
      Khorsabad): their crawls were throttled (Wikimedia 429s) or found nothing (wrong Livius album URLs). Run
      `fetch_pd.py --only bassae,parthenon,mausoleum,persepolis,numantia,khorsabad` (it resumes), `fetch_openverse.py`,
      then the review build and the ship build. Fix the Livius album URLs by looking them up on livius.org.
   i. **SOON: the x3 for the first three works**: Olympia is at 69 + Altis, Pergamon 71, Nineveh 36 source files; the
      crawl stopped short at the rate limit. Same commands; also look at the Altis/acropolis/palace folders' sheets.
   j. **SOON: texture atlases** for the slabs (8 slabs per atlas): the itch zip is at ~780 files (warn 800, cap 1000)
      and each slab variant is a draw call (the scene now shows 8 per work, spread across all of them).
   k. **SOON: hand-cut creatures, people, sigils and glyphs for the fifteen new works**, chosen by looking (today they
      are relief chips cut from their own work's walls, and pictogram discs for sigils).
   l. **SOON: review the papers**: fetch_papers2.py found 170 by title search (pre-1929 archive.org texts); relevance is
      not yet checked by reading. Thin: Bassae 3, Jericho 4, Göbekli 2, Cashtal 7: add open-access modern studies
      (Göbekli Tepe was only identified as Neolithic in 1994: no public-domain literature exists).
   m. SOON: per-work Wile E. traps (rolling Göbekli pillar, Babylon brick avalanche, Knossos labyrinth pit) and the
      Hu-Nam crisis events as omens.
   n. SOON: the DXF made load-bearing for all 18 plates (dxf3d.js), UBT receipt (RAM), the exe Sketchfab models.
   STATUS at v0.85 (sitting 3): h DONE (every work on its own looked-at art: 8-61 slabs, atlased); i DONE for Olympia
   (61) and Nineveh (58), Pergamon 28; j DONE (138 atlas files, the 484 per-slab files gone); l DONE (papers read,
   pruned, 147; Göbekli Tepe has no public-domain literature, the DAI report is linked, not shipped); m DONE (drum,
   bricks, pit; thunder, eclipse, truce; medals; kill feed); n DXF DONE (323/323 columns raised from the plate). STILL
   SOON, in order:
   k. **hand-cut FULL-BODY creatures, people, sigils and glyphs** for all works. Now doubly worth it: a clean
      silhouette passes the rig's plausibility gate and walks on ITS OWN legs (tools/rig_cutouts.py does the rest).
      First: a whole striding lion from the Lion Hunt (today's nin_lion is a head and mane), the Olympia metope animals
      (today they stand on their plinths), and the Stymphalian bird (oly_bird is a woman's bust: re-pick by looking).
   o. SOON: Numantia's walls are thin (4 sources, 8 slabs) and Cashtal's and Göbekli's are 12: a Commons category crawl
      when the rate limit allows, then a review page (`build_art.py --unseen --fresh --only numantia`).
   p. SOON: the Phaser adapter of the rig (`tools/paper_doll/phaser_rig.js`) runs for real in its first Phaser game
      (stand-in tested only); the playbook's status line is updated by whoever does it.
   STATUS at v0.90 (sitting 4): k PARTLY DONE: 41 full-body cut-outs and 9 sigil glyphs from the works (63 of 100
   creature/people types now show their own figure; six walk on legs cut from the picture); o PARTLY (Numantia 10 slabs,
   Kizil 27, Cerveteri 26; Cashtal and Göbekli 12: no new files); p DONE (PHASER RIG REAL OK); C# DONE. STILL SOON:
   k2. the 37 types still on relief chips: Kizil's elephant, monkey, deer, naga; Knossos griffin and dolphin; Ur's Anzu;
      the Manx elk and seal; Chysauster's beasts; Jericho's gazelle and fox; Göbekli's fox, scorpion, snake and aurochs
      (the pillar reliefs are on Commons: crawl `Category:Göbekli Tepe pillars`); the Persepolis homa; Charun; a Roman
      legionary for Numantia; the Celtiberian, Iberian, Vascon, Cornish, Manx, Jericho and Göbekli people (no figures of
      their own survive for most: a reconstruction or a related work's figure, and say which in spoilers.txt).
   k3. trace (poly / polycut) the cut-outs that are still slabs: the Persepolis lion-and-bull, the Kizil knight and monk,
      the Persian and Elamite courtiers, the Cerberus hydria; then their legs and arms come from the picture.
   r. Numantia's papers: Schulten's Numantia I (1914) and IV (1929) are public domain in the US but not on archive.org;
      HathiTrust (no login for public-domain full view) is the next place to look.
   q. SOON: the UBT receipt (gentle's ubt preset wants 8 GB free; never lower it). PARKED, not soon: anything that needs
      a login (Sketchfab, Scan the World, MyMiniFactory models) until Douglas says.
   STATUS at v1.00 (sitting 5): the arcade layer, the three realms (Hades, the March, Olympus) and the deferred
   single-player mechanics are in and probed. C++ `klepsydra_left` and `wall_drop` are LIVE. k3 is PARTLY done
   (Persian, Elamite, Immortal, the Tocharian knight). STILL SOON, in order: s (the 3D visual cortex for the
   pop-up cut-outs: asked 2026-11-04, not built); k2 (the FIGURES crawl finished at 91
   files and has not been looked at, so realm walls stay fallback stone and the hero cards stay pictograms); co-op;
   versus battle; Uprising weapon classes beyond the fan and the homing blessing; r (Numantia's papers); q (UBT,
   at least 8 GB free). PARKED: login models.
   s. DONE v1.05 (see the log). **A 3D visual cortex for every pop-up cut-out** (ask 34). A bunch of creatures are ovals.
      The raster on the oval is an unrelated picture: a still of an archaeological dig, a wall chip, a fragment.
      The paper-doll rig (`live/src/rig.js` LAYOUT, `live/src/rig_pose.js` PLAN_OF) then pins a generic torso and
      legs on that oval. `animateRig` billboards the card at the camera and swings every limb on `rotation.z`, in
      the plane of the card, so an animal running at the player gallops across the screen, a quarter-turn from any
      real spine. The job, in order. (1) Borrow DPS Cortex (`D:\DPS Phaser Projects\DPS Cortex\`, `cortex.py`
      analyze / probe / extract / validate; read `LESSONS.md` first and append it when something surprises you).
      On a sheet it finds regions. On one cut-out it has to classify the picture: creature silhouette, dig
      photograph, relief chip, or junk. Where a sheet tool cannot name a spine, borrow a published animal-pose
      method that runs on this box with no login, name it in the log, and keep its weights out of the itch zip.
      (2) For each bestiary id, infer the 3D body plan that creature type would truly have (quad, biped, bird,
      serpent, swim, arthropod: the plans already in PLAN_OF) and a facing whose nose lies along the spine.
      (3) A dig photograph, or an oval that is not the animal, goes back through the look gate
      (`tools/review_apply.py`, CUTS). Where no honest figure exists, a reconstruction is allowed and
      `spoilers.txt` says which one (the k2 rule). No unseen file reaches the glass. (4) Where a real side-view
      cut-out exists, the torso and the limbs come from that picture's own anatomy, measured by the cortex. A
      generic LAYOUT is the fallback only after the look says the picture has no separable limbs. (5) The gallop
      then swings along that spine: yaw follows the spine, and the gait follows the spine. Until that measurement
      exists, `grp.rotation.y` stays the camera-facing billboard. A constant extra turn on that yaw would present
      the dig-photo oval edge-on and still call the chip a lion. (6) Look at `docs/contact/rigs.jpg` before any
      of it ships.
      **As built (v1.05):** DPS Cortex grew the organ in its own repo (Cortex 2.00: `body3d` classify/spine/
      joint-graph, `context3d` fit, Meaty `primitives`, and `composite.py`, the wolf+pig+bird knack as
      checkable R/P rules harvested from creature design and paleoart). `tools/cortex_rig3d.py` measured all
      59 cut-outs into `live/assets/tex/rig3d.json` (silhouette 14, relief chip 16, oval chip 19, dig photo
      10); the montage `docs/contact/rig3d.jpg` was looked at, and the looked-at manifest face outranks the
      Cortex vote (nin_lion, babylon_sirrush, ur_ram). `live/src/body3d.js` builds hierarchical voxel bodies
      on the graph for the VOXEL look; yaw follows the heading and the gallop pitches about the pelvis, no
      constant billboard turn anywhere. Dig/oval rasters (29) carry disclosed reconstruction bodies, named in
      spoilers.txt; six relief fragments keep the slab. Known limits: necks and heads are plan-generic (the
      sirrush's serpent neck is not yet measured per-picture; Cortex ROADMAP P1 neck-dip), and two montage
      false silhouettes (per_giant, oly_bull) are gated to the slab by the no-plausible-legs rule.

1. **DONE 2026-11-06 (v1.64 tree): the UBT L3 receipt.** After the easy button (21.7 -> 24.1 GB available), under
   `gentle --preset ubt --release`, -MaxParallelActions 6 from headroom: `Result: Succeeded`, the module DLL rewritten
   (53,248 bytes), 337 s (the first makefile's engine scan; the 8 actions themselves 7.4 s), peak 2.67 GB, never under
   20.3 GB free. `docs/UBT_RECEIPT_1_64.json`, `ue5/BUILD_RECEIPT_L3.txt`. The note below is the history.
   **UBT L3 receipt.** `tools/ubt_build.ps1` is written and the module (`ue5/Source/Altarcation`) includes
   `c/altar_kernel.c` unchanged; gentle refused the build on 2026-11-03 (3.9 GB free against the ubt preset's 8).
   The gcc self-test of the same file passes. Run it when the box is emptier; never lower the ubt floor.
2. **Ready-made models** (docs/MODELS.md): the CC BY 4.0 Lion Hunt photogrammetry and the Scan the World pieces
   need Douglas's own Sketchfab / MyMiniFactory login. Then: `live/src/models.js` places a GLB slab as a wall
   in the RELIEF look (GLTFLoader is vendored).
3. DONE v0.85 (323/323). **The DXF becomes load-bearing** (Castle of Fortune v0.88): `live/src/dxf3d.js` raises the temple's
   peristyle and cella FROM `live/assets/cad/altarcation_plan.dxf` at boot, with world.js's numbers as the twin
   and a smoke gate "temple raised from DXF".
4. DONE v0.85 (all LIVE but C#, which stays a twin). **The other nine languages** (docs/POLYGLOT.md): Rust columns, AS abacus, Go planner, D popup table, Grain
   behaviour, Odin chips, C++ traps, C# register, Malbolge oracle. Twins and gates are written; each compiles
   in its own sitting, then `tools/parity.mjs` grows a section.
5. **Better cut-outs.** v0.50's boar, hind and mare come from photos of metope fragments in display cases;
   the lamassu is the Nineveh rearing lion (no lamassu in the three works: build it as a pop-up collage of
   Lion Hunt parts, a licensed fan interpretation). Look for CC0 close-ups of the Louvre metopes; re-cut.
6. DONE v0.85 (dog, horse, cattle, pig, donkey; no honest lion yet). **Real animal calls** under the Akkadian/Greek cries (polyasset `record` + `calls`, CC0 only, provenance).
7. **Voice talent**: Douglas records against docs/VOICE_LEDGER.md into `voice_talent/<id>.wav`; re-run
   `tools/gen_voice.py`. Ask: is 0880 *Yes-No Column, Come To Life!* instrumental? If so it is the title track.
8. DONE v0.85. **More Hu-Nam**: crisis events as Greek omens (an eclipse, Zeus's thunder that frightens creatures, an
   Olympic truce that freezes them), medals, the kill feed as pictograms.
9. **More of each ring**: multiple floors per ring (Wolfenstein floors), the Pergamon Ionic colonnade as real
   geometry, the Telephos court, the Altis's Zanes (cheats' statues) as a rebus, the ash altar of Zeus.
10. **Look ladder polish**: POPUP walls as folded card with visible paper edges; VOXEL creatures greedy-meshed;
    RELIEF path-traced bake for store stills (FOTF tools/bake).
11. DONE v0.85 (`node tools/probe.mjs --size 1920x1080 --out docs/shots-1080`; picks in docs/itch-shots). **Screenshots for itch** at 1920 x 1080 and itch size from `tools/probe.mjs`.

## Interaction log

### 2026-11-06 — v1.66 (Claude Opus 5.5): the music bar's text fits, and nothing else

**Version arithmetic:** 1.65 + **0.01** = 1.66. Douglas first asked for a hover chyron (text sliding left); it was
built, checked, and then, before any file was sealed, replaced at his word: "make sure the text all fits by widening
that area, no scroll" (the stopped seal: `tools/_perf/ship-v166-stopped-for-widen`). Now the title and album take all
the width between the note and the controls (no 18vw cap, no ellipsis), wrap to a second line inside the 34 px bar,
and step their font down (never under 9 px) only if that is still too little (`style.css`, `MusicManager.js` fit()).
Checked in real Chrome with a deliberately crowded control strip: at 1280 px a very long ancient-piece title fits on
two lines at 12.5 px; at 900 px with that strip it cannot, so a narrow window with the real controls is the limit to
look at next. The canvas has no text that overflows; the short-label rule is unchanged.

### 2026-11-06 — v1.65 (Claude Opus 5.5): what the door wants; tonight's tools and playbooks sealed

**Version arithmetic:** 1.64 + **0.01** = 1.65: WHAT THE DOOR WANTS (Douglas: "further clarification ... and
transparency in the game as to what's going on ... lean a little to the gameplay"). Pressing E at a shut ring door, or
at a picture out of order, shows the door's pictures in order (read gold, next pulsing, rest faint) and its coin (bright
if held) for six seconds, points the gold arrow at the missing piece, and has the narrator name it at most once a
minute (`game.js showWant`, `hud.js drawWant`; checked in `tools/probe_nudge.mjs`, frame `door-wants.png`). The seal
also carries the evening's tools and playbooks: gentle's easy button (`release`, `--release`, the chat rule), headroom,
`tools/surge.py` (its first use: the four probes side by side when three fit), `ubt_build.ps1` sized by headroom, the
UBT receipt, and the jam night's learnings in the playbooks. Douglas had 17% of his Claude budget left: this is that
much and no more.

### 2026-11-06 — v1.64 (Claude Opus 5.5): every voice its own, the nudge, a fuller first lesson, the temple jokes

**Version arithmetic:** 1.60 + **0.04** = 1.64 (0.01 x 4). (A v1.63 seal was begun and stopped by gentle's RAM guard
at its first browser probe, every gate before it passed; nothing of it was packaged, and the jokes joined the tree
before the seal was run again: `tools/_perf/ship-v163-stopped-ram`.) [1] THE CAST: 117 lines of 56 speakers re-said in their own
voices, 14 more real recorded voices, 6 attested battle-cries, and every cry a family picked at random; [2] THE NUDGE:
after quiet minutes, one line naming the journey's next step and a big gold arrowhead on the round map; [3] the first
lesson says how a door reads, that people point the way, and what the round map's marks mean; [4] THE TEMPLE
JOKES: seven ancient jokes about the festival and the temple, in seven people's own Greek, then once in English
(`docs/TEMPLE_JOKES.md`, item w).

THE CAST. `tools/voice_cast.py` (imported by gen_voice.py): CAST (speaker -> variant, pitch, speed, effect; eight new
effects written there with numpy: a four-comb reverb, tremolo, ring modulation, a detuned chorus, envelope-shaped
hiss), SAMPLES (0 A.D. files converted to `voice_talent/<id>.wav`, mono 22050, never pitched or filtered: Latin
fight / go out against / march, Persian forward / ready / greetings, Greek women's attack and go out against for the
Amazons, a Greek attack for hoplites, as you wish for a comrade, two women's heal at Asclepius' springs), CRIES
(Aristophanes, Acharnians 281-282 "βάλλε βάλλε, παῖε"; Akkadian dīk, "kill"; Darius' jadiy, "smite" (Behistun);
Latin feri; Akkadian nadru for the lion; βρυχᾶται for the bull). The ledger is 425 lines; 117 placeholders were
re-said (none silent, none clipped, checked by number) and 125 masters re-encoded by polyitch -opus.
THE NUDGE. `game.js G.nextStep()` reads what is (the outermost unread lock's coin, then the picture it wants next, a
work not stood in, a realm's deed, the footstool); `nudgeTick` waits 150 s (then 180 s) of play with no change in the
journey's done count, any lock's progress, the keys held or the deeds; the narrator says one of five lines and
`hud.js` pins a big outlined arrowhead to the round map's rim for 20 s. Nothing is kept (G fields only).
`tools/probe_nudge.mjs` (new, a ship gate): first step is the coin, the timer fires once and the line is heard, the
coin moves the step to the picture, every cry family has two or three voices, a heroine is flagged.

- SHIPPED, five artifacts (every earlier release left in place): `altarcation-v1_64-itch.zip` (270 files, 286.9 MB),
  `_FULL.zip` (545 files, 303.0 MB), `_ARCHIVE_FULL.zip` (7481 files, 5458.1 MB), `-win-unpacked.zip` (696 files,
  551 MB), `-win64.exe` (414 MB); the itch page `itch-page-v1_64/`. Gates: ASSET BANKS OK (835 -> 102), WORLD, JOURNEY,
  PARITY, MOUSIKE, GOTHIC, COOP, REEL, SONGS, LINECOUNT SAY, WIRING; in Chrome from the lean payload BUDGET PROBE OK,
  PROBE OK, JOURNEY PROBE OK, NUDGE PROBE OK (the 14 joke events loaded), ITCH SHOTS OK; the unpacked exe's
  `--ak-smoke` failed [] version 1.64; the portable exe exit 0 under gentle (19.1 GB free at its lowest).
  Two seals before it were stopped by gentle's RAM guard at the first Chrome probe (`ship-v163-stopped-ram`,
  `ship-v164-stopped-ram`): the box had about 5 GB available; Douglas closed what held it and the third ran clean.
- AFTER THE SEAL, the same evening (tools and docs, not in the five):
  THE EASY BUTTON (Douglas: MSI Center's one-press memory release). `gentle.py release` trims every process's working
  set (and, elevated, flushes the modified list), sparing the kernel's own processes, audio, dwm and gentle; `--release`
  on a job presses it once before a refusal and once near the floor, the job spared, the floors unmoved. Every press
  prints `GENTLE-RELEASE RAM before -> after`, rides on the verdict line (`ram_release`) and in `_gentle/release.jsonl`;
  the rule to repeat it in chat is in every CLI's own instruction file and ten playbooks. First press, mid-way through
  the v1.64 exe build: 12.2 -> 23.2 GB available (+11.0 GB, 363 processes). Second, before UBT: 21.7 -> 24.1 GB.
  HEADROOM and SURGE: `gentle.py headroom --per-gb N` (workers that fit above floor + 2 GB, at most the cores);
  `tools/ubt_build.ps1` takes its -MaxParallelActions from it (6 on its first run); `tools/surge.py` runs the four
  Chrome probes side by side inside one gentle job when three fit, measuring again before every launch
  (`tools/ship_release.py`, first used on the next seal).
  The exe tail with room (v1.64) against the same steps starved (v1.60): electron-builder 457 -> 223 s, the unpacked
  smoke 18 -> 8 s, the depot 105 -> 31 s, the portable smoke stopped -> 23 s (lowest free 3.0 -> 19.1 GB).

### 2026-11-06 — v1.60 (Claude Opus 5.5): the rows are named, women speak as women, v1.58 finished, the itch page

**Version arithmetic:** 1.58 + **0.02** = 1.60 (0.01 x 2): [1] THE NAME SWITCH: before each abacus row the voice
names its language, in the count's own tongue or in English, chosen by a gold switch under the tongue track (lyre at
one end, the tongue's picture at the other, key-cap N, or a click); the row's frame and sound arcs light while it is
named; [2] WOMEN'S VOICES: the priestess, Circe, the Amazon's cry, and the three heroines' own cries in eSpeak female
variants. Not counted: v1.58's last two files, the itch page folder, the version-generic ship script.

Where the threads were picked up. Codex/Astra's v1.58 (lossless PAX banks, bounded cache, the D: gentle contingency)
sealed three of five: gentle refused electron-builder at 5.7 GB free (the ship preset wants 6). The tree was checked
untouched since the zips (no file in live/, desktop/ or package.json newer than the itch zip) and the tail resumed
from it: `tools/ship_desktop_v158.py` -> `altarcation-v1_58-win-unpacked.zip` (648 files, 514 MB) and
`-win64.exe` (403 MB); unpacked `--ak-smoke` OK (1.58, twelve languages live, Opus, journey file round-trip). Its
receipt (`tools/_perf/ship-v158/receipt.json`) covers all five. The context came from every agent's own store (ask
65), Douglas's prompts dumped to one file and read whole: Claude (v0.50-v1.00, Fable's journey, Opus 5.5's asks
40-59), Grok CLI, Cursor/Grok 4.7 (v1.56), Muse (v1.05-v1.10), Codex/Astra (v1.58).

THE NAMES. `tools/gen_linecount_voice.py NAMES`: 23 rows x 15 columns (en, grc, lat, got, akk, arc, peo, ett, xce,
eu, kw, gv, tch, sux, omn; Elamite borrows the Akkadian, Iberian and Aquitanian the Basque, both Tocharians share a
column, as their digits already did). A name with a meaning is translated (Python = Pythôn; Rust = robigo, nidwa,
shuhtu; Electron = elektron, glesum; JavaScript = Ptolemy's Iabadiou, "barley-writing"; Odin by Tacitus' Mercury;
the grand total = summa summarum, napharu, shu-nigin); a name without one is said as that tongue says the letters.
spoilers.txt v1.60 lists the scholars' jokes. A row with no entry falls back to its English label in that tongue's
voice and the generator warns. The 414 name clips ride at the END of each tongue's existing strip (cues.json
`names`), so itch gains no file. `rowKey` folds a label the same way in JS and Python ("C++ (emcc)" and "C++" stay
apart). `tools/linecount_say_check.mjs` now fails if any row is unnamed in any tongue.

THE ITCH PAGE (ask 64). `tools/probe_itch.mjs` (new): the square deck as a 1080 x 1080 page at 2x (keycaps keep a
player's size; `?shots=1` lets the 3D render at 2x too), every page in deck order, the count page checked LIVE
(English naming, Greek naming, N flips to English names, a click flips back, three name clips >= 1 s off the strips)
then posed for stills with the voice held; the cover's title with the lyre string left to damp. `tools/itch_page.py`
(new) writes `itch-page-v1_60/` at the root: `1 - cover 630x500 (ItchSize)`, `2 - splash explanations 2160x2160`
(20), `3 - gameplay 1920x1080` (16, chosen by looking at a contact sheet of `probe.mjs --size 1920x1080`;
61-klepsydra left out for a band that reads like lettering), and README.txt (upload order). A JPEG copy rides in
ARCHIVE_FULL (`docs/itch-page/v1_60`; FULL_SKIP has itch-page); the PNG harvests are in `tools/_perf`.
`tools/ship_release.py` is now version-generic and makes both before the zips, from the lean itch payload.

Fossils: a probe that photographs a spoken moment at 2x under software GL loses it (the readback takes a second):
check live, then pose. A held voice must be held BEFORE the page starts speaking, or a pending clip advances the
pose. The portable exe runs the game as a child whose stdout nobody captures: its exit code is its verdict (the
v1.58 ship script asserted a smoke line it could never see). `python -I` hides the user site-packages where numpy
and Pillow live: the project's own tools run without it.

Verified before the packages, by `tools/ship_release.py` (detached, fail-closed, each step under gentle): the recount
(25,948 lines; every row named in every tongue), ASSET BANKS OK (793 originals -> 101 banks, byte-for-byte), WORLD OK,
JOURNEY OK, PARITY OK, MOUSIKE OK, GOTHIC OK, COOP OK, REEL OK, SONGS OK, LINECOUNT SAY OK, WIRING OK; then from the
lean itch payload in real Chrome, muted: BUDGET PROBE OK, PROBE OK, JOURNEY PROBE OK (the five deeds by the real keys),
ITCH SHOTS OK (the switch live both ways, three name clips >= 1 s), ITCH PAGE OK (37 pictures, 15.4 MB).

- SHIPPED, five artifacts (every earlier release left in place): `altarcation-v1_60-itch.zip` (269 files, 299.5 MB),
  `_FULL.zip` (527 files, 315.9 MB), `_ARCHIVE_FULL.zip` (7288 files, 5678.6 MB), `-win-unpacked.zip` (654 files,
  556.1 MB), `-win64.exe` (430.1 MB). The itch zip was opened: index.html at its root, version 1.60, no opus, no wav,
  18 tongues x 23 named rows in `lc/cues.json`, 397 ledger lines with the six heroine lines, their clips in the
  banks' index, no promo folder. The unpacked exe's `--ak-smoke`: failed [], version 1.60, twelve languages live
  (peak 4.23 GB, 3.1 GB free at its lowest). The PORTABLE exe's smoke was stopped twice by gentle at its 3 GB floor
  (7.2 GB free at the start; the owner's browser held about 8 GB); the floor was not lowered. The depot step
  verified the portable is the matching exe (asar package.json 1.60.0). Receipt: `tools/_perf/ship-v160/receipt.json`.
  The itch page: `itch-page-v1_60/` at the root. The itch upload is Douglas's.
- AFTER THE SEAL (docs only, not in the five): this SHIPPED paragraph and the notes below.

NEXT, in order: (1) re-run the portable smoke alone when more memory is free (`python tools/gentle.py run --preset
test -- altarcation-v1_60-win64.exe --ak-smoke`); (2) x, the rest (a variant for every speaker, a narrator per
quarter); (3) w, the temple-as-fairground jokes and their errands; (4) k2, the realm pictures looked at; (5) u, the
exe closed mid-run and the saves folder read; (6) the Greek-accented English narrator Douglas asked Cursor for (licences
first). SOON t is DONE (it was already in the tree, as Codex/Astra found): `journey.js PLAYER_KEPT`, with a self-check
that fails when the player grows a field the list does not name.

### 2026-11-05 ? v1.58: native asset banks and bounded transport

Version arithmetic: 1.56 + 0.02 (two systems: lossless native-media banks; bounded shared transport) = 1.58.
The v1.56 itch payload had 953 files. A polyasset doctor/suggest/shake sweep found no unused showcase
files to discard. `tools/pack_assets.py` stores the original PNG/JPEG/Ogg bytes in small standard PAX
(ZIP_STORED) banks; `asset_bank.js` deduplicates in-flight reads and bounds compressed cache residency.
The package gate verifies every stored member against the loose original before omitting that original
from itch/FULL. Music, art resolution, voices, rigs, quests, world generation and journey schema stay intact.
The two Cousins paintings use a separate loader and remain loose. The line-count speech is already packed.
The browser probe checks all banked hashes and image decoding from the exact lean payload; normal game
and journey probes follow. Audio's pending promises are released after decode and failed reads may retry.
No speed claim is made from loopback alone: the first experiment reduced requests but re-fetched banks
because its 12 MB cache was too small and its grouping mixed works. Final banks group atlases by work,
sprites by figure, with a 32 MB bounded cache. Final measured evidence: `tools/_perf/ship-v158/budget.json`.
Release status is `tools/_perf/ship-v158/SHIP_STATUS.txt`; only receipt.json plus the five files means shipped.

Douglas requested a D: contingency for gentle and documentation in the playbooks. `tools/gentle.py` is a
local copy of the shared D: helper whose lock and ledger both live under this project's tools/_perf/gentle.
All original resource guards remain. A named Windows mutex coordinates fallback copies; an active or
unreadable original C: lock prevents launch, and a later original job makes the fallback yield on its next
watchdog tick. The primary helper does not know the fallback mutex, so this is a contingency, not a silent
replacement of the shared protocol. Details: AGENTIC_SESSION_HYGIENE_PLAYBOOK and LOW_RAM_SHIP_PLAYBOOK.

Recovered context and remaining work are recorded in docs/SYSTEMS_BUDGET_SWEEP.md. The user's final
steering was to prioritize shipping before the remaining usage ran out; further feature work is deferred.


### 2026-11-05 — v1.56: the Oikoumene, the quarters, the songs, the Goths, the line-count page

**Version arithmetic:** 1.38 + **0.18** = 1.56 (0.01 x 18). Each part is something a player sees or hears.
Working notes in the tree said v1.50 while the parts were still being counted. The seal counts all of them.
[1] THE OIKOUMENE. A 352 grid. The rings of time sit at the centre. Olympus is north and rises, Hades is west
and sinks, the March is east, Okeanos rings the edge, and the east course moved with the centre and gained a
second wing. A v1.38 tablet does not open: schema 2, and there is no migration, which Douglas accepted.
[2] THE GAMES GROUND, south of the Altis: the stadium, the hippodrome, the palaestra, the herald, the olive
crown. Its deed is the race in armour, out and back before the water runs out.
[3] THE VERTICALS. Ladders and risers the eye climbs instead of popping up. Clouds, winds, the ferry,
Sisyphus, Tantalus, Ixion's wheel. The talaria catch a fall.
[4] THE WARP. One vortex for every teleport, and the gates of horn and ivory in the deep hall.
[5] THE MARKS. The round map draws a shape for each kind, coloured, and a deed still owed pulses gold.
[6] THE SHIELD OF ACHILLES. M turns the wax tablet, then the shield, then off. The world is on it in relief.
[7] FOUR WEAPONS. The club, the boxers' straps, Hermes' staff, the javelin. Keys 9, 0, minus, equals.
[8] THE SHOTS. The thunderbolt's chain, Apollo's arrows and the archers' arrows are drawn. The thunderbolt
has ammunition.
[9] THE SPLASH DECK. X forward and Z back, through the title and the brief, and a row of dots.
[10] THE ATTRACT. The opening lap of the outer corridor stays first. After it, a purposeful walk or a glide
down a different long hall. A fall cuts to another place.
[11] THE SONGS. Seikilos at the stele, and the base at the Mausoleum. The Delphic paean, restored by four
stones. Limenios at Bassae and the Hymn to the Sun on the summit, the openings both looks at Jan's 1899
staff agreed on, vocal line only, each restored by four pieces. The Nikkal line is a guess, and the voice
says so. Four clay discs bring it in. Found pieces stay found.
[12] A SECOND HOPLITE. The glass splits. The number pad or a gamepad. Beasts hunt the nearer body. The
journey, the keys, the rides and the rites stay with the first.
[13] THE DUEL. Both hoplites in the stadium lane: five pale stones each, first to five. Leaving the lane
clears them.
[14] THE 0 A.D. BARKS. A legionary, an Immortal, a Persian on the march, an Amazon, a comrade, and a Kushite
envoy, once each. The filename is the meaning. Consiste, drauga, and the Attic lines stay.
[15] THE SCHOLARS' ASIDES. The narrator, once, beside that person. Nothing written.
[16] THE GOTHIC QUARTER, northwest, the same rank as the other quarters. Sixteen beats. The sixteenth shuts
the storm and is the deed. One voice for every Goth. The drone is heard only inside the quarter.
[17] THE COUSINS' COURT, south of the camp. A Visigoth by the Walters eagle brooches, a Vandal by the
Boscoreale ship. A swell once, on entering. A pin-click. Two oar-slaps. They are not a beat and not a deed.
[18] THE LINE-COUNT PAGE. One abacus for each row of the roadmap table. Seven rods: ones, tens, hundreds,
thousands, ten-thousands, hundred-thousands, millions. The rod being spoken lights, including a zero on an
empty higher rod. A slider turns either way through English and the ancient tongues. The spoken atoms stay
as current as the table.

The win is 6 locks and 23 works, 29. A realm-work counts when it has been stood in and its deed is done.
Olympus' deed is the summit hall. The gallery is one figure in each work. The line-count speech ships as
one strip per tongue (`live/assets/audio/voice/lc/<tongue>.ogg` and `cues.json`); the atoms stay in
`tools/_stage/lc`, because 1260 loose clips do not fit the itch ceiling. The line-count block below is
rewritten by `tools/linecount.py` with this version.

Muted Chrome, 2026-11-06: `probe_journey.mjs` JOURNEY PROBE OK (five deeds: the hall, the cairn, the
summit, the race, the sixteenth beat) and `probe.mjs` PROBE OK. The five artifacts, none of them
replacing an older one: `altarcation-v1_56-itch.zip` (953 files, 282.9 MB),
`altarcation-v1_56_FULL.zip` (1203 files, 298.5 MB), `altarcation-v1_56_ARCHIVE_FULL.zip` (7084 files,
5241.3 MB), `altarcation-v1_56-win-unpacked.zip` (648 files, 389 MB), `altarcation-v1_56-win64.exe`
(336 MB). The unpacked app and the exe were built into `dist-v156` because `dist-desktop`'s asar was
locked.

### 2026-11-05 — v1.38 (Grok, then Fable): the journey — the full win, the shelf of three, continue from death

**Version arithmetic:** 1.25 + **0.13** = 1.38 (0.01 x 13). Five parts Grok had built in the tree and not sealed,
then eight by Fable. Each is something a player sees or hears.
Grok: [1] the briefing deck (T on the title, in a run, on the pause: fourteen pages of diagrams, an officer's voice
that is not the corridor narrator's, the last page speaking the ledger's length and never painting it); [2] the four
rites speak (the first time one is near, and when an easy or a hard one yields); [3] two more blessings on Apollo's
arrows (one heavy arrow that shoves; a ring of light that walks with you) and a picture of the blessing carried,
under the round map; [4] the music: five Mirror Fall slots now carry the title, number and links of the audio they
are (the shared master was corrected for every DPS game), and nine more instrumental tracks (59 slots); [5] six
further islands on Olympus, blended into the chasm the seeded pack left, the pack untouched.
Fable: [6] THE GOD'S GATE: the full win is every lock read and every work stood in, tested in one place, and the
footstool must be in sight (it answered through the cella's back wall); [7] THE DEEDS: a realm asks more than a
footstep (Theseus or the hound's hall; the cairn above the sea; an island past the plateau), by Douglas's answer;
[8] THE GOAL ON THE GLASS: said at the start of every run, stamped on a strip of wax when a work is first stood
in, mapped on the pause screen, and "the journey is whole" the moment it is; [9] THE SHELF OF THREE: title J, pause
J and three sigils, the same name refused, a tablet broken with X then E, a full shelf opened from the pause;
[10] CONTINUE FROM DEATH: J on the fallen screen rises at the last living keep with three laurels, silent keeps at
doors, rings, works, deeds and copper stages, and every one-shot prize stays spent; [11] THE WIN SCREEN: Nike and
the journey whole, the errands faint or gold, three laurels for a crowned journey, and Space goes on to the
hi-score (it used to skip it); [12] HOW FAR A RUN GOT: the strata mark and the work it ended in, in the hi-score
table and on every shelf tablet, a laurel for a run the god received, and the tablet's hoplite raising a gold sword
once his journey is won; [13] THE EXE KEEPS FILES: journeys and the hi-score table under
`%APPDATA%\ALTARCATION\saves`, written `.tmp` + fsync + `.bak`, flushed as the window closes.
Twenty-two new voice lines (263 in the ledger; the spoken count says "two hundred and sixty-three"), ogg and opus
twins encoded, the other 241 masters not restamped. No new language, no wasm rebuilt, `GRID_MAX` still 256.

How the sitting went. Fable read the seed, this roadmap, spoilers, `docs/JOURNEY_SCHEME.md`, the whole of `live/src`,
Rider's save code, the playbooks that bind this work, and the words Douglas typed to Claude, Grok and Muse (pulled
from their own session stores). Then it measured before it built: `id@x,y` keys collide three to six times a
seed; the footstool is 3.0 cells from the peristyle behind the cella wall; a realm's work id is also stamped on
its gate corridor and on the east course. Douglas was asked four questions as multiple choice in mid-sitting and
answered all four; then asked for the progress marks. The analysis of what was wrong-headed in the game's
organization is "System analysis" in the open roadmap above.

Verified before the packages, each by its own tool:
- `node tools/journey_check.mjs`: JOURNEY OK on seeds 404 / 1 / 777 (969 / 971 / 969 placed things, unique names,
  every work standable on foot, 6 locks + 21 works = 27).
- `node tools/probe_journey.mjs`: JOURNEY PROBE OK twice running, in real Chrome, muted. It presses the real keys:
  title J never starts a run; a new run is unbound; pause J names it and returns to the pause without moving the
  player; the page is killed and the journey taken up at the saved cell with its rebus read, its bow taken and its
  beast stone; a death with laurels left does not roll the tablet back; the last death leaves a LIVING tablet and J
  rises with three laurels; an unbound fall has no J and the voice says so; the throne refuses through the wall,
  refuses the cella door unread, refuses a journey that is not whole, refuses the errands alone, refuses a
  footstep in a realm, and receives the whole journey; the win writes the laurel; a full shelf opens from the
  pause and only breaks; a cut-short tablet opens its `.bak`, and with no `.bak` starts no world.
  Frames `docs/shots/70`–`84-journey-*` were looked at: pictures and key-caps, no word.
- `node tools/probe.mjs`: PROBE OK (the eighteen works, the rig parade, the arcade toys; self-check empty).
- `node tools/parity.mjs`: PARITY OK (untouched). `node tools/world_check.mjs`: WORLD OK.
- Frame rate A/B against the shipped v1.25 itch zip, same script, same spot, software GL: v1.25 38.7 / 43 and
  38 / 45.3 fps in play; this tree 34.7 / 44. No measurable cost.

Fossils (what was wrong along the way):
- **A world raise left the last world on the graphics card.** Only geometries were released. Measured through
  `ALTARCATION.gpu()`: 351 textures at boot, 426 after four raises. A journey raises a world on every rise.
  `main.js releaseScene` now releases the canvas textures a world paints for itself, its materials and the sun's
  shadow map: 351, then 267 / 264 / 292 / 283. Releasing the art's photographs too was tried first and measured:
  every raise then hitched while each wall was uploaded again, and the probe's walk missed two works.
- **A probe that sleeps is a probe that flakes.** The game's clock is frame-capped (`dt <= 0.05`), so a second of
  `S.t` can be several seconds of wall time under a software renderer. A fixed 1.3 s sleep before a key the game
  gates on `S.t > 1` passed on a quiet box and failed on a busy one, and each miss then cost a 60 s wait: it
  looked like a hang. The probe now waits on `S.t` and on frames, logs its steps, has a watchdog, and on a real
  stall pauses the page's JavaScript and prints the stack.
- **A dead run kept teaching.** Lessons queued for a run were spoken over its fallen column and on the title, and
  "nothing was kept" waited behind them. `audio.js V.hush()`.
- **The spoken count would have lied.** `VOICE_REUSE=1` reused `br_count.wav`, which names the ledger's length.
  `gen_voice.py` now says it afresh whenever the ledger on disk speaks a different number.
- **FULL went to 1022 files.** The forty crawler run logs in `tools/` are evidence: ARCHIVE only (982).
- Truncated output hid the cause. The first reading of a failing probe showed the last twelve lines, which
  were consequences; the cause was line one. Print the whole failure list.

- SHIPPED, five artifacts (every earlier release left in place: fifty files, v0.50 to v1.25):
  altarcation-v1_38-itch.zip (783 files, 269.5 MB), _FULL.zip (982 files, 280.1 MB), _ARCHIVE_FULL.zip (6229
  files, 5113.7 MB; the same archive diet: 1046 Heidelberg page images, 373.8 MB, and three repeat volumes,
  90.9 MB, stay out), -win-unpacked.zip (499 files, 355 MB), -win64.exe (307.2 MB). The zips were sealed first
  and the exe copied to the root last, as Douglas asked in mid-ship (he checks the itch zip first). The itch zip
  was opened and listed: index.html at its root, no opus, no uppercase asset path, `src/journey.js`, 263 ledger
  lines of which 22 are the journey's. The unpacked exe's `--ak-smoke` exited 0: version 1.38, twelve languages
  live, Opus, failed empty, and the journey kept from the pause as a FILE (journey-lion.lion.lion.json, the
  index beside it, a `.bak` after the second write, a path refused). The growth over v1.25 (itch +29 MB, exe
  +22 MB) is the nine music tracks. Doorway symlinks made for all five. The itch upload is Douglas's.
  This paragraph was written after the zips, so it is not inside them.
- AFTER THE SEAL, same day, at Douglas's ask: "THE GAME AT v1.38: the total rundown" near the top of this file,
  and "THE WHOLE GAME AT A GLANCE" at the top of `spoilers.txt` (a standing section: rewrite it at every
  release). Docs only: no code changed, the version stays 1.38, the five artifacts are not rebuilt (KEEP-FOREVER)
  and do not contain these two sections. They ride in the next release. The line-count block was regenerated.
  Handoff: Fable's credits were running out as this was written; whoever continues (Opus 5.5 was named) starts
  from these two sections, then `AGENTS.md`, then the "System analysis" and SOON list in the open roadmap.

STILL SOON, in order: t (one declared list of the player's kept fields); u (close the packaged exe's window
mid-run and read the saves folder); k2 (the FIGURES crawl is still unlooked-at: realm walls stay fallback stone,
hero cards stay pictograms, so the tablet's hoplite carries a pictogram on his shield); r (Numantia's papers);
co-op; versus; the grid past 256. PARKED: UBT until the box has 8 GB free; anything that needs a login.

### 2026-11-05 — v1.25 (Grok): green people, sights, the east course

**Version arithmetic:** 1.20 + **0.05** = 1.25 (0.01 x 5): [1] friendly people stand in every work that has them, and they are green on the round map; [2] gold, copper, pale, honey and white dots for keys, cracks, hook-rings, twin mouths and caches; [3] three sights that lift fog (a glass a person lends, a scry behind a pitch crack, a plan in the room with no door; a solved rebus remembers its ring); [4] four ways through a wall (pitch flame, diskos, thunderbolt, a sprint into a loose block) and a boat-hook across a pit; [5] twin mouths, a shot brazier, and a slab that rises and falls. The first door of the course does not open until the glass is earned. No new language. The kernel stays 256. No borrowed names on the glass.

The grid was not grown. A longer wing is SOON, above, in the open roadmap.

- SHIPPED, five artifacts: altarcation-v1_25-itch.zip (729 files, 240.4 MB), _FULL.zip (965 files, 251.0 MB), _ARCHIVE_FULL.zip (6051 files, 4986.1 MB), -win-unpacked.zip (446 files, 332.4 MB), -win64.exe (284.8 MB). The unpacked exe's --ak-smoke exited 0 (version 1.25, twelve languages live, Opus, failed empty). The archive diet is the same as 1.20: 1046 Heidelberg page images (373.8 MB) and the three smaller same-page-count scans (90.9 MB) stay out of the zip. Doorway symlinks point at the five files on D:. v1.20's five stay where they are. Itch upload is still Douglas's.

### 2026-11-05 — v1.20 (Grok): the bar, the narrator slider, the sweep

**Version arithmetic:** 1.15 + **0.05** = 1.20 (0.01 x 5): [1] a gold bar while the stones, the languages and the world are raised, and the same bar when a played world is raised again, with no numerals; [2] a thin gold line under the music while a track is still arriving; [3] a mask slider for the narrator, beside the notes and the wave, so effects no longer scale the speech; [4] a quicker boot, six textures at a time, and Space keeps the seed-404 world nothing has been played in; [5] a peristaltic sweep. No new language. The coast and the diskos glance went to C++. The mouth's admit went to Go. The sun rite and the turning head went to Rust. The sling's whirl and the water's cycle went to AssemblyScript. The Knossos floor went to Grain. A glance throws Odin's chips. The C kernel, Zig, WAT, D, Malbolge and C# kept the jobs they had. `node tools/parity.mjs` printed PARITY OK before this seal (rust_aim 8000, as_feel 3201, go_mouth 384, cpp_motion 8000, grain_tiles 756, and the old gates). The lamp, the hurt shear, the lesson-name list and the Copper Complaint stayed in JS.

The bar, the slider and the sweep were written after the 1.15 seal. This version is that tree. v1.15's five artifacts stay where they are.

- SHIPPED, five artifacts: altarcation-v1_20-itch.zip (713 files, 239.9 MB), _FULL.zip (949 files, 250.6 MB), _ARCHIVE_FULL.zip (6005 files, 4984.7 MB), -win-unpacked.zip (431 files, 331 MB), -win64.exe (284 MB). The unpacked exe's --ak-smoke exited 0 (version 1.20, twelve languages live, Opus). The archive diet is the same as 1.15: 1046 Heidelberg page images (373.8 MB) and the three smaller same-page-count scans (90.9 MB) stay out of the zip. Doorway symlinks point at the five files on D:. Itch upload is still Douglas's.

### 2026-11-05 — v1.15 (Grok): one mouth, the corridor glass, four picture-rites

**Version arithmetic:** 1.10 + **0.05** = 1.15 (0.01 x 5): [1] the hoplite's weight in the corridor (armour keeps its speed, a lamp indoors, a wax tablet of ground actually walked, the shield on B or the right button, a hurt shear, water that cycles, a sky that follows, a hollow slab that sounds once, the diskos); [2] a gold lock when a body sits in the line of the stone, a round radar of beasts and doors, a breath burst on R; [3] the sling, where a tap is the old throw and a held whirl hits harder; [4] four picture-rites, each an easy one and a hard one (sun sandals, the turning head, Knossos diamonds, bronze discs); [5] one narrator. Lessons play in order and are not talked over. A cry, a blow, a death and an omen may share the air with each other once nobody is explaining. The opening clock that stacked the tutorial is gone. The hard floor solves by stepping the first tile, then the last.

The briefing deck and the spoken line-count are not in this ship. No new voice files were generated. The lessons that already existed are the ones that now wait their turn.

- Archive diet. v1.10's archive was 5448 MB, and almost none of that was a zip-method problem: the PDFs and JPEGs are already compressed, so they are stored. Of that, 374 MB was each Heidelberg scan kept twice (the page JPEGs and the PDF bound from them) and 91 MB was a second scan of a volume whose page count matched a larger file already kept (Dennis vol. 1 at 656 pages, Dennis vol. 2 at 614, Michaelis at 392). v1.15's archive leaves those out. Sealed `altarcation-v1_15_ARCHIVE_FULL.zip`, 6004 files, 4984.6 MB. The working tree still has every file. Books that share a title stay when the page counts differ: the Palace of Minos, the four Antiquities of Athens, and the separate editions of Dennis are different volumes. Deflate will not shrink the rest. One copy of the excavation library, the source photographs and the music masters with both twins is about 5 GB, and that is the floor.

- SHIPPED, five artifacts: altarcation-v1_15-itch.zip (712 files, 239.9 MB), _FULL.zip (948 files, 250.5 MB), _ARCHIVE_FULL.zip (6004 files, 4984.6 MB), -win-unpacked.zip (431 files, 331 MB), -win64.exe (284 MB). The unpacked exe's --ak-smoke exited 0 (version 1.15, twelve languages live, Opus). v1.10's five stay where they are. itch and FULL for 1.15 were sealed before the archive diet note; they are not rebuilt.

The gold boot bar, the separate narrator slider, and the kept seed-404 world (Space no longer rebuilds a world nothing has been played in) landed in the working tree after this seal. They are not in the five artifacts above. The version stays 1.15 until the next ship.

Peristaltic sweep, same tree, still not shipped. `node tools/parity.mjs` printed PARITY OK on 2026-11-05, the old gates and the five new ones (rust_aim 8000, as_feel 3201, go_mouth 384, cpp_motion 8000, grain_tiles 756). No new language. The coast and the diskos glance went to C++. The one mouth's admit went to Go, beside the planner. The sun rite and the turning head went to Rust, beside the column. The sling's whirl and the water's cycle went to AssemblyScript, beside the abacus. The Knossos floor went to Grain, beside the creature machine. The diskos already asked the C kernel whether a wall was there, and a glance now throws Odin's chips. Zig still seeds the world the rites stand on. D, WAT, Malbolge and C# kept the jobs they had. The lamp, the hurt shear, the lesson-name list and the Copper Complaint's meshes stayed in JS. `docs/POLYGLOT.md` is the table.

### 2026-11-04 — v1.10, sitting 7 continued (Muse, at Douglas's order): Ea-nāṣir and the Copper Complaint

**Version arithmetic:** 1.05 + **0.05** = 1.10 (0.01 x 5): [1] Ea-nāṣir and Nanni in the game as shades (Ur and
Babylon, oxhide-ingot sigils drawn in `drawGlyph`, Akkadian greetings quoted from the tablet itself); [2] the
whole letter in the game the only way the jam allows — `docs/EA_NASIR.md` carries the CDLI transliteration
and a fresh translation, and thirteen new Voice Ledger lines read it to the player across the errand (204
lines, ogg/opus twins re-encoded); [3] the quest itself in `arcade.js`, in the letter's own order — the
pitch, the bad ingots, the sealed tablet from Šamaš's temple, the complaint dictated, the withheld money-bag
recovered and carried while every beast smells the silver, five fine ingots chosen one by one under the
right of rejection, delivery worth **10,800 points** (ten per mina; ≈15,200 the whole errand, the largest
score in the game) plus 18 owl coins and a Gorgon's-head charge; [4] the spinning head on a pedestal in Ur,
Douglas's meme honored honestly: no portrait of Ea-nāṣir survives and the spinning videos are modern renders
of unverified rights, so DPS Cortex minted its own spin from Ur's own figure for the glass, and a second from
the Met's CC0 Tell Asmar worshipper (40.156, `isPublicDomain: true`, provenance in `assets_src/ea_nasir/`)
for the archive; finishing the quest gilds it; [5] the spinning-GIF production line itself, built as house
tooling: Cortex `spingif` (licence-gated manifest, poster PNG twin, `SPINGIF SELFTEST OK`), playbooked in
POLYASSET_PLAYBOOK "Spinning GIFs", `.gif` STORED in the zips. The probe walks the complaint end to end by
teleport and books the points (gained exactly 15,200; pedestal gold). WORLD OK (npc 27 -> 29), PARITY OK,
PROBE OK. Douglas's three asks in one line: he is in the game, the points are huge, the letter is entire.

- SHIPPED, five artifacts (v1.05 and v1.00 fives left in place): altarcation-v1_10-itch.zip (710 files,
  239.9 MB), _FULL.zip (946 files, 250.5 MB), _ARCHIVE_FULL.zip (7049 files, 5448 MB), -win-unpacked.zip
  (431 files, 331 MB), -win64.exe (283 MB). The unpacked exe's --ak-smoke exited 0 (version 1.10, twelve
  languages live, Opus). 1080p probe OK; itch picks refreshed plus 12-ea-nasir-spins (the gilded pedestal
  in Ur). Ship steps ran from the physical D: root this time; doorway symlinks made for all five. Douglas
  uploads to itch/Steam himself.

### 2026-11-04 — v1.05, sitting 7 (Muse, resuming Grok and Claude): the 3D visual cortex, and the title click published

**Version arithmetic:** 1.00 + **0.05** = 1.05 (0.01 x 5): [1] the title-click fix published at last (the v1.00
itch zip died at scene.js:63, `art.atlasesFor is not a function`, on itch's focus click during loadArt; the
accessors exist from parse and input waits for `S.ready`, now proven by a probe that clicks before ready);
[2] DPS Cortex 2.00's 3D organ run over all 59 cut-outs (`tools/cortex_rig3d.py` -> `live/assets/tex/rig3d.json`,
montage looked at, looked-at faces outranking the vote); [3] hierarchical voxel bodies on the measured graph
(`live/src/body3d.js`) with spine-yaw gallop, wired into all three looks; [4] the compositing knack codified
in Cortex (`composite.py` R/P rules) and 29 disclosed reconstruction bodies named in spoilers.txt; [5] the
probe learns the early click and measures the gallop (yaw, pelvis pitch, leg swing) before framing it, and
eight CC0 Quaternius animals sit measured in the archive as compositing reference (docs/MODELS.md).
Douglas held [1] back on purpose: no 1.01 checkpoint, one larger version with the cortex in it.

Where the threads were picked up: Grok's last sitting (the scene.js:63 note above), Claude's session-before-
last (its actual last was a limit-hit with no work, but its statement of what happens next agreed). The belt
this sitting, each step alone: Cortex selftests (`BODY3D SELFTEST OK`, `COMPOSITE SELFTEST OK`: the sirrush
and the griffin pass, a deliberate glue job faults five ways); `tools/harvest_cc0.py` (gentle, one at a time;
8/8 GLBs re-verified by magic + sha256, joints 38-51, provenance per file); `tools/cortex_rig3d.py`
(classes above; 3 face clashes, all Cortex-inverted against the looked-at manifest, manifest wins);
a headless builder harness over all 59 entries (53 bodies build, 6 relief fragments keep the slab by the
no-plausible-legs gate; feet on the floor, lengths at card parity); then the browser.

Verified before the packages: WORLD OK (356 foes, 341 columns); PARITY OK (all twelve gates, 4.99M checks,
untouched by this sitting); PROBE OK in real Chrome, muted: earlyClick swallowed at TITLE with zero console
errors, state PLAY, fps 61, gallop measured on the restaged Nineveh lion (silhouette body, yaw 0.00 rad
east, pelvis pitch amplitude 0.20 rad, leg swing 1.42 rad, gait gallop). Shots looked at: the title, the
voxel lion side-on in full gallop, the sirrush, the amazon running. One probe lesson, measured: the gorgon
count failed because parade staging sweeps hunters to a stack inside the edge wall belt where the head's
line-of-sight rule rightly saves them; the probe now stages that victim in the open (game unchanged).

Cortex-side, in its own repo (also this sitting): the 2D organ kept and retrofitted (`learn`,
`detect_label_band`, `classify_shape`); Meaty Tesseract's proportions transcribed as MODULES (its animals
bounce in a cube there; that context is `meaty_cube` in context3d); Meaty's docs record no scraped model
repository - the animals were rebuilt procedurally from 2D references, so the public-domain harvest went to
Quaternius/Kenney CC0 directly (licences read on their own pages, no login). Douglas also fixed three
standing permission classes (house-tool work on D:, internet harvest, verification runs) in the Wonder
playbook section 6g.10, both copies, on one yes.

STILL SOON: per-picture neck/head measurement (the sirrush's neck is plan-generic), k2 (the FIGURES crawl
unlooked-at; realm walls stay fallback stone), honest figures for the 29 reconstruction sprites, Numantia's
papers. PARKED, untouched: co-op, versus battle, UBT (8 GB free), login-gated models. No new word on the glass.

- SHIPPED, five artifacts (the five v1.00 left in place): altarcation-v1_05-itch.zip (694 files, 238.7 MB),
  _FULL.zip (928 files, 249.3 MB), _ARCHIVE_FULL.zip (6997 files, 5443 MB), -win-unpacked.zip (418 files,
  329 MB), -win64.exe (281 MB). FULL shed the probe shots and the 59 cortex overlays to ARCHIVE to stay under
  the cap (1011 -> 928). The unpacked exe's --ak-smoke exited 0: version 1.05, all twelve languages live,
  Opus audio. 1080p probe OK; itch picks refreshed, plus a new pick (11-the-voxel-lion-gallops). One doorway
  trap found: zips built from the doorway land on C: only; they were moved to D: and symlinked back, and the
  Wonder playbook says so now (both copies). UBT not asked (parked). Douglas uploads to itch/Steam himself.

### 2026-11-04 — v1.00, sitting 5 (Claude, then Grok): the arcade layer, the three realms, the deferred mechanics

**Version arithmetic:** 0.90 + **0.05** + **0.05** = 1.00 (0.01 x 10).
The first 0.05 is what Claude had built and not shipped: the dungeon layer, the march layer, the angel's-climb layer,
the three realms, the stories, the voices and the SFX.
The second 0.05 is the deferred single-player list: Eris' apple, the klepsydra and its title contest, the nets of the
Fates, Hephaestus' chains, the falling trap walls, Ariadne's thread, the springs of Asclepius, the Delphi wager, the
gallery of the works, Apollo's arrows (fan and homing), and Pegasus.

Claude had stopped at the usage limit with the version still 0.90. Grok closed the probe, the voices, the cues and
this log. Verified before the packages: WORLD OK (one walk, seeds 404 / 1 / 777); PARITY OK, cpp_klepsydra 8000 checks,
cpp_traps live; PROBE OK twice in real Chrome. The second run measured the chase, the drain, the heal and the shot
before it framed the camera: apple 5 to 0.21 with fear 0, klepsydra dropped 8 and left 0.94, thread 8 beads, spring
40 to 54, Pegasus over 24.2, Apollo's fan 3 shots, the fallen wall kind 1, gallery 1. Twelve languages live. Realm
walls still report FALLBACK: fetch_figures.py finished at 91 files and those pictures have not been looked at, so
they are not on the glass. Hero cards stay pictograms. Shots 50-59 are that fallback stone.

STILL SOON: two players, versus battle, the rest of the Uprising weapon classes, k2 chip creatures, the realm-art
review (`build_art.py --unseen --fresh --only hades,anabasis,olympus`, then a look, then a ship build), Numantia's
papers. PARKED: UBT until the box has 8 GB free; anything that needs a login.

- The arcade layer (`live/src/arcade.js`, wired into game.js, main.js, hud.js): four heroes on the title; hunger and
  food; dragon's teeth; Thanatos; the Gorgon's head (Q); shades; Harpy and satyr thieves; Cyclops lobbers; Circe and
  moly; four amulets; herms; strongboxes, bronze keys and the six-piece thunderbolt (keycap 6); fire-pots (F); the
  Delium tube (keycap 5); the pankration kick (C); chariots; captives; owl-coin stalls; Daedalus' wings (X); Medusa;
  the Chimaera. Plus the deferred toys above. The gold arrow is the seventh weapon and has no digit. The title's up
  and down fill the klepsydra; a contest starts at the Hades jar and ends when the water does. Table: docs/INSPIRATIONS.md.
  spoilers.txt carries the v1.00 cues. No new word on the glass.
- The realms: N 180 to 256 (the eighteen works stay inside C = 90). Hades, the March of the Ten Thousand, Olympus,
  behind time gates. The CAD plate still raises 341/341 columns. C# admits rings 0-8.
- k3: four more figures traced (Persian, Elamite, Immortal, the Tocharian knight on his own legs).
- Voices and SFX for the new events are in the ledger (narrator English, eSpeak placeholders) with ogg and opus twins.
  The older masters were not restamped. New SFX: net, water_clock.
- Polyitch: `cpp/traps.cpp` exports `klepsydra_left` and `wall_drop`; twins in `live/src/twins.js`; the cpp_traps gate;
  parity; `traps.wasm` rebuilt with emcc only (7265 bytes). The game calls `impl.*` only. Grain stays six states; the
  apple's chase lives in arcade.js. Polyasset: no new glass art. The cues are pictograms (vessel, apple, beads, gold
  cones, a gold arrow).
- A `//` comment on the same line as code had swallowed the rest of that line three times and the page never booted.
  New comments sit on their own line. Measure first, then frame the shot. Both lessons are playbook Rule 3.
- SHIPPED, five artifacts (v0.90's five left in place): altarcation-v1_00-itch.zip (692 files, 238.6 MB),
  _FULL.zip (999 files, 299.7 MB; one under the 1000 cap), _ARCHIVE_FULL.zip (6901 files, 5421 MB),
  -win-unpacked.zip (418 files, 329 MB), -win64.exe (281 MB). The unpacked exe's --ak-smoke exited 0:
  version 1.00, all twelve languages live, Opus audio. 1080p probe OK (fps 60.5) and the 1280 probe OK
  (fps 60.5); itch picks refreshed in docs/itch-shots. The title reads v1.00. UBT was not asked: 6.1 GB free,
  and the preset wants 8. The Hades shot is still fallback stone. The klepsydra reads as a low block with two
  gold cones, and the Pegasus shot is the rider's view, so the horse's body is under the camera. The numbers
  (drain, chase, heal, flight) are what the probe proved.

### 2026-11-04 — sitting 6, asked and not built: a 3D visual cortex for the pop-up creatures

Douglas asked for a roadmap commitment: create a 3D visual cortex, or borrow one (DPS Cortex, or another method
from the internet), and infer every cut-out pop-up so the torso and the limbs match what that creature would be
in 3D. He notes a bunch of weird animals that are ovals, whose raster is an unrelated picture such as a still of
an archaeological dig. Written as compaction-guard ask 34 and open-roadmap item s. Not built. The gallop is left
on the card. The billboard yaw is unchanged.

The v1.00 itch zip still dies on the title click (`art.atlasesFor is not a function` in scene.js, from itch's
focus click during loadArt). The working tree defines the art accessors at parse and ignores input until
`S.ready`. A muted Chrome probe of that tree reported PROBE OK (`atlasesFor function` at 490 ms, boot complete).
Publishing it needs a new version. The five v1.00 artifacts stay where they are.

### 2026-11-04 — v0.90, sitting 4 (Claude Opus, Claude Code): the works' own figures, C# live, the rig in Phaser

**Version arithmetic:** 0.85 + **0.05** = 0.90 (0.01 x 5): [1] full-body cut-outs of the works' own figures for 41
creatures and people + 9 sigil glyphs, chosen by looking (pick_grid sheets, cuts-review sheets, five outlines traced
by hand), six of them walking on legs cut from the picture; [2] C# LIVE: twelve polyitch languages drive the game;
[3] the paper-doll rig RUN in a real Phaser 3 scene; [4] a real lion, Athena's owl, marsh frogs and an eagle under
their ancient cries; [5] the papers' 1930 window (155 read and kept) and a fourth review round of the walls.
Verified: WORLD OK; PARITY OK (twelve languages, about 5.4 M checks, C# 1,000,000); PROBE OK in real Chrome (fps 33,
C# live at about 300 ms, no 404s, the parade of the new figures, the priestess gesturing); PHASER RIG REAL OK.
SHIPPED, five artifacts: altarcation-v0_90-itch.zip (584 files, 237 MB), _FULL.zip (856 files, 284 MB),
_ARCHIVE_FULL.zip (6289 files, 5.3 GB), -win-unpacked.zip (311 files, 326 MB), -win64.exe (279 MB); the exe's --ak-smoke
exit 0 with all TWELVE languages live inside the ak:// scheme (C# included), Opus audio. 1080p probe OK (fps 32); itch
picks refreshed in docs/itch-shots. UBT: gentle refused again (4.9 GB free, the ubt preset wants 8).
- Fossil (packaging): tools/package_zips.py's SOURCE list never got the nine languages of sitting 3, so the v0.85 FULL
  and ARCHIVE_FULL zips carry no Rust, AssemblyScript, Go, D, Grain, Odin, C++, C# or Malbolge source (keep-forever:
  they stay as they are). Found by LISTING the v0.90 zips; the list is fixed, build outputs (target, bin, obj) skipped,
  and the first v0.90 zips (minutes old, never uploaded, missing the same source) were replaced. FULL now leaves the
  1080p probe shots to ARCHIVE_FULL.

- Cut-outs: `tools/cutouts.py` (CUTS: folder, picture, crop box read off a 10% grid, method). Methods by kind of
  picture: chroma on blue glaze or lapis, chroma on black slip, GrabCut on a museum wall, `poly` (hand-traced on a
  20 x 20 grid of the crop: the Nineveh lion, the Ishtar lion, aurochs, sirrush, the verraco's body), `polycut` (the
  trace as the hard limit, GrabCut inside: the Knossos snake goddess), `slab` where nothing separates. Fossil: every
  automatic method failed on stone-on-stone reliefs; a trace took one look.
- Rig: a near and a far leg side-on make one column (23-28% wide): split; a hanging mane beside a leg: keep the leg's
  densest 14%; facing from the outer fifths' mass (a raised tail had fooled the top-quarter rule); OVERRIDE by name after
  looking at rigs.jpg (a support pillar, a robe's folds, a fragment's "head"); a picture's own plan wins (the kylix
  "sea-horse" is a land horse). Four Greek types share a sibling frieze's figure (ART_SHARED in world.js).
- C#: a private .NET 10 SDK in D:/toolchains/dotnet (Microsoft's signed installer), wasm-tools workload, CLI home and
  NuGet cache on D: (C:'s .NET folders checked: unchanged). Fossils: the emscripten relink fails inside the SDK pack, so
  no WasmBuildNative, so InvariantGlobalization is set in the boot config embedded in dotnet.js (tools/csharp_itch.py)
  and the 4.5 MB of ICU stays out; the runtime's uppercase file names are lowercased by rewriting each resource's `name`
  (its URL) and leaving `virtualPath` (its identity). 4.3 MB, boots beside the art in about 300 ms, never blocks.
- Papers: US public domain moved to "published 1930 or earlier" on 1 January 2026; fetch_papers2.py's window follows.
  Ur of the Chaldees (1929), Koldewey's temples of Babylon and Borsippa (1911), King's History of Babylon, Curzon's Persia
  vol. 2 (Persepolis), Borlase (1769) and Naenia Cornubiae; the Palestine Exploration Fund quarterlies kept only where a
  full-text count found Jericho (vols 7-8, 13-14).
- Calls: pinned by exact title after reading Openverse's titles and tags: Lincoln Park Zoo lions (Terwelp, CC BY 3.0),
  Little Owl (klankbeeld, CC BY 4.0: Athene noctua), Marsh frog (Astounded, CC BY 4.0), short-toed eagles (falconbeard,
  CC BY 3.0). audio.js also layers a call under ambient cries (the frogs).

### 2026-11-04 — v0.85, sitting 3 (Claude Opus, Claude Code): THE PAPER-DOLL RIG, eleven languages, every work looked at

**Version arithmetic:** 0.80 + **0.05** = 0.85 (0.01 x 5): [1] nine more polyitch languages made LIVE (eleven driving
the game, Malbolge's first verified program); [2] per-work Wile E. traps, Hu-Nam omens, medals and the pictogram kill
feed; [3] every one of the eighteen works LOOKED at, sheet by sheet (104+ exclusions with reasons, 60+ junk downloads
deleted for good), texture atlases, real animal calls; [4] the paper-doll rig: no creature glides, people gesture
(Douglas's asks 28-30); [5] the papers read and pruned to 147 and the DXF made load-bearing (323/323).
Verified: WORLD OK; PARITY OK (~4.4 M checks); PROBE OK in real Chrome (fps 32, the rig parade 40-rig-*, the NPC
gestures 44-46, 323/323 columns from the plate, no page errors); the same at 1920 x 1080 (docs/shots-1080; the itch
page's picks in docs/itch-shots). SHIPPED, five artifacts: altarcation-v0_85-itch.zip (473 files, 221.5 MB; v0.80 was
~780 files: the atlases), _FULL.zip (712 files, 263 MB), _ARCHIVE_FULL.zip (6051 files, 4.9 GB: the excavation volumes),
-win-unpacked.zip (296 files, 313 MB), -win64.exe (266 MB); the exe's --ak-smoke exit 0 (version 0.85, eleven modules
live, Opus audio). UBT not attempted: 5.0 GB free against the ubt preset's 8 GB floor (never lowered).

- **The paper-doll rig.** Build half `tools/rig_cutouts.py` (alpha: hip line, legs, knees, head, hem, facing, erase
  rects; a plausibility gate; `docs/contact/rigs.jpg`); pose half `live/src/rig_pose.js` (pure: body plans quad / biped
  / robed / bird / serpent / swim / arthropod; walk-trot-gallop by speed with the phase advanced by DISTANCE, so feet do
  not skate; torso breathing, weight shift, bob, gallop rocking, flinch, lunge, bow draw, skid; gestures wave / point /
  talk / bow); draw half `live/src/rig.js` (hip, knee, shoulder, neck pivots; hinged paper limbs cut from the card's own
  texture where the picture has no plausible legs; strips for serpents and swimmers; voxel limbs; mirror by heading
  with hysteresis; limbs fold away past 30 cells). Friendly people POINT to their ring's next medallion: a no-text hint.
  The generic kit (with a Phaser 3 adapter, stand-in tested) and PAPER_DOLL_RIG_PLAYBOOK.md live at the DPS root.
- Fossils: the v0.50 cut-outs are FRAGMENTS (a lion's head and mane, metopes on their plinths): the first guess animated a
  plinth, hence the gate. A chip's crop used `hash >> 10` (signed): over 2^31 the crop started above the image and about
  half the art-less creatures were near-empty cards since v0.80; `>>>` fixed it, found because the snake's strips showed
  it. The CAD plate wrote 216.5625 as 216.562 (half-to-even) and dxf3d matched at 1 mm (half-up): 315/323; the plate now
  writes 0.1 mm. An automatic title+year duplicate rule pruned the VOLUMES of Olympia, the Antiquities of Athens, the
  Palace of Minos and Dennis's Etruria (36 restored by tools/_stage/restore_papers.py; duplicates are now explicit ids).
  archive.org's year field put Woolley's 1934-1976 Ur volumes at 1927-28: pruned as not public domain.
- Art review (tools/review_apply.py, three rounds): Openverse's keyword hits were Catalan ponds and flamingos for
  "Bassai", a Bucharest monastery and a plant for "Numantia", a political poster at Persepolis, a 2018 Trafalgar
  Square artwork for Khorsabad, butterfly labels named numantia; deleted and listed in assets_src/pd/DELETED.json, so no
  crawl fetches them again. Inscriptions, Kizil's numbered survey photos, aerials, maps and plans are kept off the sheets
  by name pattern; people, captions, museum halls and Roman additions by excluded.json.

### 2026-11-04 — sitting 3 checkpoint log (kept as written mid-sitting)
- Title track 0880 *Yes-No Column, Come To Life!* forced in (VOCAL_OK); `pick_music.py` now stamps copied masters
  with the current time (fossil: shutil.copy2 kept the SOURCE mtime, so a swapped master looked older than its
  stale ogg twin and polyitch -opus skipped it: the old title track would have kept playing).
- **Polyitch: eleven languages LIVE**, each driving the game through `twins.impl` after its gate: C kernel, Zig
  seed, WAT lyre, **Rust** columns (lathes every shaft), **AssemblyScript** abacus, **Go/TinyGo** narrator
  planner, **D** CTFE pop-up table (bit-identical to the twin), **Grain** behaviour (exhaustive ADT match; 212 KB ->
  34 KB by wasm-opt), **Odin** #soa chips, **C++/emcc** trap ballistics, **Malbolge** oracle. C# stays a twin
  (browser-wasm workload absent; installing it would land on C:). `tools/parity.mjs`: ~4.4 M checks, PARITY OK.
- **Malbolge: the first verified program for polyitch's VM.** `tools/gen_malbolge.py` searches it (d == c, one
  character per instruction per address, BFS over * p o) and proves it on an independent Python VM; the WASM VM
  prints "404" in 79 steps. Its output seeds the attract demo. Fossil: the search cap of 24 instructions was too
  shallow (the crazy op converges slowly: 56 reachable values after 11 steps); 80 found it.
- Grain fossil: `grain compile -o <absolute path with spaces>` writes NOTHING and exits 0 (compile in place, move).
- Livius walker: an album of albums is descended (Persepolis gave 0 before); album URLs taken from livius.org.
- Atlases: slabs ship 8 to a 1024 atlas (+ normal atlas); slab candidates ranked by relief detail, sky views out.

### 2026-11-03 — v0.80, THE EXPANSION (sitting 2; Claude Opus, Claude Code)
**Version arithmetic:** 0.50 + **0.30** = 0.80 (0.01 x 30: fifteen new works, each with a measured layout AND its
people/voices; x6 population; the world x6 in area). Early releases jump a lot (house rule).
**Built and verified this sitting:**
- `live/src/world.js` rewritten: 180 x 180 cells (450 m), six rings = strata of time from 404 BCE, eighteen works,
  each stamped from its measured plan on one side of its ring (templates() in world.js), ring roads, five ring
  locks (rebus of the ring's sigils + a key coin), a connectivity pass (every sealed pocket breached outward) and
  snapped spots. `tools/world_check.mjs`: WORLD OK on seeds 404 / 1 / 777: 257 creatures (x6), 24 people (x6),
  223 pickups, 36 traps, 21 medallions, every entity reachable.
- Kernel grid 128 -> 256 (C, twin, UE5 module share the constant): parity 3.55 M checks OK.
- `scene.js`: per-work wall heights and textures; column instancer for Doric, Ionic, Persian, T-pillar, standing
  stone; an entablature for every peristyle; props (Jericho tower, round houses, Zanes, Nike pillar, figure cards);
  the sun's shadow box follows the player. `art.js` serves walls/floors by work (old ring manifests still read).
- `game.js`: creatures keyed by work; people wear their people's SIGIL (a picture disc, no names); the narrator
  introduces each work on first entry; AI and rendering only near the player (x6 population). HUD: six strata
  squares, five ring-key coins.
- Voice Ledger 52 -> **101 lines, 21 languages**: + Neo-Babylonian, Old Persian, Elamite, Etruscan, Celtiberian, Iberian,
  Aquitanian/Basque (eSpeak's ready-made Basque voice), Latin (ready-made), Cornish, Manx, Tocharian A and B, Minoan
  (Linear A, unread), Sumerian, and "no language survives" whistles for Jericho and Göbekli Tepe; 18 narrator
  introductions (how obscure peoples are named without text).
- Sources: `tools/fetch_pd.py` (18 works, POST + 429 backoff, strict categories), `tools/fetch_openverse.py`
  (Openverse: CC0 / PDM / CC BY, server-side filtered), `tools/fetch_papers2.py` (~12 per work, pre-1929 PD).
- Art: 12 of 18 works wear their own seen sources (cats, coffee, soldiers, software ads, a Manchester skyscraper
  were deleted on sight; people/text/plans excluded); 6 on flagged fallback (SOON item h). Papers: 181 sources.
- **Shipped (keep-forever):** `altarcation-v0_80-itch.zip` (780 files, 217 MB), `_FULL.zip` (946, 240 MB),
  `_ARCHIVE_FULL.zip` (3998, 4.9 GB: the PDFs are stored, not deflated), `-win-unpacked.zip` (273, 307 MB),
  `-win64.exe` (260 MB). Gates: WORLD OK (3 seeds), PARITY OK (3.55 M), PROBE OK (muted Chrome, 0 errors, ~48 fps,
  all 18 works photographed: docs/contact/shots-montage.jpg), exe `--ak-smoke` exit 0. UBT: still waiting on RAM.
**Fossils (what was wrong before):** Wikimedia answered 69 of 83 requests 429 to a 1 s GET loop (and 414 to 40 long
titles in a URL) until the walker became one POST per 50 files with Retry-After backoff; category SEARCH brought
impostors ("Detroit Olympia", "Olympia Stadium, Volgograd", "Temple E (Selinunte)") until the expansion works used
explicit categories only and a replica/modern blacklist; the register schema (C# twin) still allowed only rings 0-2
and threw on the first ring-3 creature; `freeIn` compared against a start that did not exist yet (NaN: nothing
placed); ring locks first cut through the middle of the monuments.

### 2026-11-03 — v0.50, the genesis sitting (Claude Opus, Claude Code)
**Version arithmetic:** greenfield, house default **0.50** (INITIAL_UNSPOOL "Version zero"); no increments yet.
**What was built:** the whole skeleton described in the preface, verified in real Chrome (muted probe: PROBE OK,
0 page errors, 0 missing files, ~56-60 fps, 47 creatures and people, C/Zig/WAT LIVE through their gates) and
`tools/parity.mjs` (3,552,000 checks, PARITY OK).
- 166 licence-clean source images of the three works with provenance (CC0 45, PD 58, no-restrictions 4, CC BY 59);
  47 cut into the game. 11 excavation volumes / papers (481 MB, ARCHIVE_FULL only).
- 50 Stoothoff tracks (title 1053 *Eternal Canticle Of The Guardians*, hi-score 1099 *Wine-Dark Sea*), links 50/50
  Spotify, SoundCloud, Tidal, Apple; Amazon 49/50. Ogg + Opus by polyitch -opus.
- 44 SFX, 52 voice lines in six languages, eSpeak NG (installed to D:\toolchains\espeak-ng) placeholders.
- **Shipped (keep-forever):** `altarcation-v0_50-itch.zip` (408 files, 199 MB), `_FULL.zip` (513, 212 MB),
  `_ARCHIVE_FULL.zip` (2199, 1654 MB), `-win-unpacked.zip` (224, 287 MB), `-win64.exe` (241 MB). The packaged exe's
  muted `--ak-smoke` exits 0 (boot, self-check, SPACE starts a run, Opus bed). UBT: refused by gentle (RAM), see item 1.
**What was wrong along the way (fossils):** Livius pages carry two decoys before the photo (the site logo, then a
"wolfie" mascot): every Livius download was a logo until the picker took the page's own asset folder; a fetch
still running while contact sheets were drawn shifted Pergamon's indices (tourists, a coin and a book page came out
as frieze slabs) until crops were pinned by name (`*.viewed.txt`); the WAT lyre differed from its twin in the last
bits until the twin rounded its `c2`/`damp` to f32 like the WAT's params; the probe parked the camera inside the
solid podium and "photographed" the temple from inside stone.

## Genesis manifest (step zero, 2026-11-03)

- **Seed:** `Jamference 3 NoText Overview.txt`, project root, canon, unedited, read whole.
  Part A (jam page, binding): Jamference, theme **Great Works of Art**, restriction **No Text**, AI must
  be part of the build, public-domain artwork only (roughly pre-1923), safe for everyone.
  Part B (Grok sidebar, advisory): the Pergamon Altar pitch; alternatives Trajan's Column, the Lion Hunt
  of Ashurbanipal, the Garden of Earthly Delights. The seed's "Douglas's guidelines" heading is empty;
  the guidelines are Douglas's asks above.
- **Harvest:** 35 playbooks into `_playbooks/`, newest-wins with the 85% high-water guard (four
  high-water restorations: FAST_FAULT_ISOLATION, MUSIC_CONVERSION, TOOLCHAIN_REGISTRY,
  WEB_TO_UE5_MODERNIZATION and WEB_TO_UE5_STAGING took the largest copy). Donor: mostly Damnatio Memoriae.
- **Initial VERSION:** 0.50, defaulted (house rule).
- **Reference titles:** Damnatio Memoriae (ship tools, UBT, Electron, music picker), Flight of the
  Flightless (three.js r160 vendored behind an importmap, static geometry merged per material, chamfered
  stone, boot trace, ESM check), Spiracle (the Voice Ledger), Return To Castle Hu-Nam (Wolfenstein loop).
- **Toolchain probe (polyitch doctor):** cargo, wasm-bindgen, wasm-opt, emcc, MinGW gcc, clang + wasm-ld,
  zig, tinygo, go, dotnet, node, UBT present. D, Grain, Odin compilers not resident -> JS twins only.
  Python ML: numpy, Pillow, scipy, OpenCV, scikit-image (no torch).
- **Host:** 32 GB box with ~2.8 GB free at start: heavy steps go through
  `python "D:/dps phaser projects/tools/gentle.py" run --preset <...> -- ...`.
- **Reconciliations:** the music HUD would show track titles, which is text; Part A wins on the glass:
  the HUD lives below the playfield and shows titles only while the mouse is over it (one constant).
  The version number and copyright line stay (title/logo exception).
- **Scope:** ambitious design; nothing laddered yet.
