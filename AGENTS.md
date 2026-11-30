# ALTARCATION: agent notes (Claude, Codex/Astra, Grok, Gemini, any)

Read `ROADMAP.md` first (blind-load preface, Douglas's standing asks = the COMPACTION GUARD, open roadmap,
genesis manifest), then `spoilers.txt` (what every visual-only cue means), then the playbooks in `_playbooks/`
that touch what you are about to change. The seed `Jamference 3 NoText Overview.txt` is canon: never edited,
moved or tidied.

## Standing asks (Douglas) — the short list; the full list is in ROADMAP.md
- NO TEXT on the glass (jam rule): only the title, the copyright line, key-cap labels and the version. A thing the
  player must know is a picture, a puzzle (rebus), a sound, or a VOICE LINE in `tools/gen_voice.py` (the Voice
  Ledger). Never add a word to the canvas. Update `spoilers.txt` for every new cue.
- The graphics ARE the three works (Lion Hunt of Ashurbanipal, Pergamon Altar, Temple of Zeus at Olympia) and
  licensed fan reconstructions of them. Every new picture goes through `tools/fetch_pd.py` (provenance) and is
  chosen by LOOKING at `docs/contact/` (`tools/contact_sheet.py`), then pinned by NAME in `tools/build_art.py`.
- Era 404 BCE (94th Olympiad). Creatures and people plausible within 500 years of each work.
- Version = `0.01 x magnitude`; arithmetic in the ROADMAP log. The one version is `live/version.js`.
- Four zips and the exe every release: `-itch.zip` (primary), `_FULL.zip`, `_ARCHIVE_FULL.zip`,
  `-win-unpacked.zip`, `-win64.exe`. Never delete a prior zip or exe. No NP/Y8 build yet.
- itch-clean: no remote fetch, lowercase forward-slash paths. `tools/package_zips.py` refuses anything else.
- Every polyitch language gets a real job and a JS twin in `live/src/twins.js`; a module goes live only through
  its boot parity gate (`live/src/polyglot.js`) and `tools/parity.mjs`.

## v0.80 (eighteen works) additions to the belt
```
python tools/fetch_pd.py --only <works>      # Commons (POST, 429 backoff, explicit categories only) + Livius; slow on purpose
python tools/fetch_openverse.py              # Openverse CC0/PDM/CC BY (Flickr etc.); skips Wikimedia-hosted results
python tools/fetch_papers2.py                # ~12 papers per work (archive.org, pre-1929); PAPERS2.json; tools/papers_md.py
python tools/build_art.py --unseen           # REVIEW BUILD ONLY: writes docs/contact/built-<work>.jpg for every new file
#   LOOK at each built-<work>.jpg; delete junk downloads (not the work); exclude real-but-unsuitable files in
#   EXCLUDE_AUTO (people, text, plans, human remains); write docs/contact/built-<work>.viewed.txt (the kept names)
python tools/build_art.py                    # SHIP BUILD: only files on a .viewed.txt list become slabs
node tools/world_check.mjs                   # ONE WALK, x6 counts, five ring locks (seeds 404 / 1 / 777)
python tools/gen_cad.py                      # the plate of the whole 18-work world (reads world.js)
```
Rules learned in v0.80: an image query by keyword returns cats, coffee, soldiers and skyscrapers ("Manx", "Ur",
"Tower of Jericho"): nothing from a crawl reaches the glass without a look. A crawl still running while you build
lands unseen files: the .viewed.txt lists are the gate.

## v0.85 (eleven languages live, atlases, real calls) additions to the belt
```
python tools/fetch_papers2.py --extra        # targeted top-ups (field-qualified archive.org queries, Q2) for thin works
python tools/prune_papers.py                 # READ the new titles first; off-topic ones go into OFF (PRUNED.json: never refetched)
python tools/papers_md.py                    # docs/papers/README.md
python tools/fetch_calls.py                  # real animal calls (Commons, then Openverse audio CC0/PDM/BY) -> polyasset calls
python tools/gen_malbolge.py                 # the Malbolge oracle: BFS-generated, verified by an independent Python VM
python tools/build_art.py --unseen           # review sheets (also writes atlases: never ship from this run)
python tools/build_art.py                    # SHIP: 8 slabs per 1024 atlas (live/assets/tex/atlas/<work>_<n>.jpg + _n); also rigs
python tools/build_art.py --unseen --fresh --only w1,w2   # a review PAGE: only names nobody has looked at yet (no atlases)
python tools/review_apply.py                 # the verdicts of a look: DELETE (DELETED.json, never refetched) / EXCLUDE
                                             #   (docs/contact/excluded.json, with the reason) / KEEP (built-<work>.viewed.txt)
python tools/rig_cutouts.py                  # the paper-doll rig: limbs from each cut-out's alpha -> LOOK at docs/contact/rigs.jpg
```
## v0.90 additions to the belt
```
python tools/pick_grid.py <out.jpg> <folder>/<prefix> ...   # a 10% grid on source pictures: read a crop box off it
python tools/cutouts.py --review             # every CUTS crop by every method -> docs/contact/cuts-review-*.jpg (choose by eye)
python tools/cutouts.py --apply [ids]        # fast path: re-cut sprites + glyphs into the manifest and re-rig (no full build)
python tools/fetch_papers2.py --extra3       # the 1930 window (US public domain since 1 Jan 2026), then READ + prune
python tools/fetch_calls.py --only lion,owl  # PIN = recordings chosen by title; calls.json is merged, never overwritten
python tools/csharp_itch.py                  # (build_wasm.ps1 runs it) the .NET module lowercased + invariant for itch
node D:/dps phaser projects/tools/paper_doll/test_phaser_real.mjs   # the rig in a real Phaser 3 scene
```
C#: ONLY the private SDK `D:/toolchains/dotnet` (workloads, CLI home, NuGet cache on D:). Never `dotnet` from PATH (C:).

THE PAPER-DOLL RIG (Douglas, 2026-11-04: no creature glides; people gesture): `live/src/rig_pose.js` (pure pose),
`live/src/rig.js` (three.js), wiring in `game.js` (`rigBody`, `animateRig`, `pointTarget`); the probe's parade
(`docs/shots/40-rig-*`, `44..46-npc-*`) is how it is looked at. The generic kit and its playbook:
`D:/dps phaser projects/tools/paper_doll/`, `PAPER_DOLL_RIG_PLAYBOOK.md`.
Rules learned in v0.85: a field-qualified query still finds namesakes (creator:Koldewey = the polar explorer too;
"Recovery of Jerusalem" = Tasso): READ every new paper title before the prune. A module that installs into `impl`
has to pass its gate first; the game only ever calls `impl.*`. Grain will not write to an absolute `-o` path that
has spaces. Nothing that needs a login (Sketchfab, MyMiniFactory, Scan the World downloads) until Douglas says.

## v1.00 (arcade layer, three realms, deferred single-player mechanics)
The dungeon, the march and the angel's climb live in `live/src/arcade.js` (heroes, hunger, lairs, Thanatos, the
Gorgon's head, shades, thieves, chariots, wings, the klepsydra contest). Hades, the March and Olympus are rings 6–8.
C++ exports `klepsydra_left` and `wall_drop` (twins, gate, parity, `traps.wasm`). New cues are pictograms, Voice Ledger
lines and SFX. Realm walls stay fallback stone until the FIGURES crawl is looked at:
`python tools/build_art.py --unseen --fresh --only hades,anabasis,olympus`, then LOOK, `review_apply`, then a ship
build. Never ship an `--unseen` run. Co-op and versus were built at v1.56; UBT has its L3 receipt (v1.64 tree, docs/UBT_RECEIPT_1_64.json).

## v1.05 (DPS Cortex 2.00 bodies, title click) additions to the belt
```
python tools/cortex_rig3d.py                 # Cortex body3d over every cut-out -> live/assets/tex/rig3d.json; LOOK at docs/contact/rig3d.jpg
python tools/harvest_cc0.py                  # CC0 Quaternius animals via gentle -> assets_src/models_cc0 (+ provenance + measure each)
python tools/measure_glb.py <glb> <out.json> # joint/skeleton measurement of one GLB (measurement only: never shipped as itself)
#   in D:/DPS Phaser Projects/DPS Cortex:  python cortex.py selftest-body3d ; python cortex.py selftest-composite ; python cortex.py composite --rules
```
The VOXEL look is `live/src/body3d.js` on that pack: spine yaw along heading, gallop pitch at the pelvis, no
constant billboard turn. Dig-photo/oval rasters carry DISCLOSED reconstruction bodies (spoilers.txt names the
29); a looked-at manifest `face` outranks the Cortex vote, and the joints mirror with it. The probe clicks
before `S.ready` and measures the gallop; stage its victims in the open (parade clearing stacks hunters inside
the edge wall belt, where line-of-sight checks rightly fail).

## v1.10 (the Copper Complaint) additions to the belt
```
python tools/ea_nasir_cut.py                 # Met CC0 worshipper photo -> alpha (archive spin only; LOOK at the cut)
#   in D:/DPS Phaser Projects/DPS Cortex:  python cortex.py spin-gif <sprite.png> --out <x_spin.gif> --licence "..." ; python cortex.py selftest-spingif
```
Ea-nāṣir (Ur) and Nanni (Babylon) are PEOPLE with `sigil: 'copper'`; the quest state machine is `A.copper`
in `arcade.js` (stages in the letter's order; carrying silver draws every beast via the `drawn` condition;
10,800 points on delivery). The entire letter is `docs/EA_NASIR.md` (CDLI P414985 + our translation) and
Voice Ledger `copper_*` lines — never text on the glass. The spinning GIF on the Ur pedestal is Cortex-minted
from `ur_sumerian_musician`; the meme's own videos are NOT used (modern renders, unverified rights), and the
Met CC0 spin rides in ARCHIVE only. Ship steps that create new root files run from the physical `D:` root
(the doorway trap, Wonder §6g).

## v1.38 (the JOURNEY: the full win, the shelf of three, continue from death) additions to the belt
```
node tools/journey_check.mjs                 # the journey's pure half + the real world on seeds 404 / 1 / 777 -> JOURNEY OK
node tools/probe_journey.mjs                 # real Chrome, muted: the scheme's whole checklist by the real keys -> JOURNEY PROBE OK
#   (PW_HOME as for probe.mjs; frames docs/shots/70..84-journey-*: LOOK at them for words; a stall prints the page's stack)
VOICE_REUSE=1 python tools/gen_voice.py      # new lines only; br_count (the spoken length of the ledger) is said afresh by itself
```
THE GOAL is one function, `live/src/journey.js progress()`: every `world.rebus` read, every ring work stood in, every
realm stood in WITH ITS DEED (Hades: Theseus freed or the hound's hall; the march: the cairn; Olympus: an island
past the plateau). Errands (gallery, copper, plan) are drawn and never hold the gate; all three is the crown. The
throne (`game.js G.use`) is the only place that sets `G.won`. Douglas decided each of those: the table is in
`docs/JOURNEY_SCHEME.md`. T is the deck, J is the journey: do not merge them.
A KEPT RUN is `G.campaignSnap()` -> `journey.js pack` -> the shelf (`main.js journeyKV`: localStorage, and files in the
exe) and back through `G.applySnap()`. **Anything new the player carries or the world remembers must be added to
BOTH `campaignSnap` and `applySnap`** (and `arcade.js A.snap/A.restore`, `rites.js R.snap/R.restore`), or it is
silently lost on a rise. A one-shot prize that is not kept is paid again on every rise.
**World generation is now a contract with every kept journey.** Taken, dead and sprung things are kept by the
name `makeWorld(seed)` gave them (`journey.js entityKeys`). Add to the world at the END of a draw sequence or on its
own stream (as the six further islands did with `skyRng`); never insert a draw in the middle. If the LOCKS change,
raise `journey.js SCHEMA` and write the migration: `fitsWorld` refuses a tablet whose locks are not the world's.
A world raise releases what the last world painted for itself (`main.js releaseScene`: canvas textures, materials,
the shadow map), not the art's photographs. A probe waits on the game's clock (`S.t`, frame-capped), never a sleep.

## The belt, each step ALONE (32 GB box, often < 4 GB free: heavy steps through gentle.py)
```
python tools/fetch_pd.py              # PD/CC0/CC BY sources + provenance (rate-limited by Wikimedia: be patient)
python tools/fetch_papers.py          # excavation volumes (Heidelberg IIIF) + Layard (archive.org) -> assets_src/papers
python tools/contact_sheet.py         # then LOOK at docs/contact/*.jpg; copy contact-<work>.txt -> .viewed.txt
python tools/build_art.py             # walls, floors, cut-outs, glyphs, faces, specials -> LOOK at contact-built.jpg
python tools/pd_sources_md.py         # docs/PD_SOURCES.md
python tools/gen_cad.py               # the DXF plate of the world (polyasset decode reads it back)
python tools/gen_sfx.py               # SFX masters
python tools/gen_voice.py             # the Voice Ledger: eSpeak NG placeholders, or voice_talent/<id>.wav when recorded
python tools/pick_music.py            # 50 catalogue tracks + live/music-db.js (links from DPS_MUSIC_MASTER.txt)
python "D:/dps phaser projects/tools/gentle.py" run --preset light --floor-gb 1.5 --cap-gb 1 -- D:/polyitch/target/debug/polyitch.exe -opus --path .
powershell -ExecutionPolicy Bypass -File tools/build_wasm.ps1   # C, Zig, WAT (+ modules.json)
node tools/parity.mjs                 # compiled == twins, millions of checks
node tools/probe.mjs                  # real Chrome, muted, screenshots -> docs/shots (PW_HOME = a playwright-core folder)
python "D:/dps phaser projects/tools/gentle.py" run --preset ubt -- powershell -ExecutionPolicy Bypass -File tools/ubt_build.ps1
python tools/linecount.py ; python tools/package_zips.py
npx electron-builder --win portable dir ; python tools/package_steam_depot.py
```
Smokes and probes are always muted. Never Compress-Archive. Waits are bounded.

## Where things are
- `live/src/world.js` the concentric grid (Nineveh / Pergamon / Olympia plus Hades, the March and Olympus), the bestiary, people, pickups, traps,
  rebus locks · `scene.js` merged walls/floors/risers, doors, the measured temple · `art.js` textures, cut-outs,
  the look ladder (V) · `game.js` the Wolfenstein loop · `arcade.js` the heroes, the realms' toys and the klepsydra · `hud.js` title (Lyre-String Pluck), status bar, hi-score
  sigils · `audio.js` SFX + Voice Ledger player (Go planner twin) · `polyglot.js` gates · `twins.js` every twin ·
  `journey.js` the goal, the snapshot, the shelf (pure; node runs it) · `main.js` also the states FILES and NAMING.
- `docs/JOURNEY_SCHEME.md` the journey's contract, what was built past it, and Douglas's four decisions.
- `docs/VOICE_LEDGER.md` the talent's index · `docs/PD_SOURCES.md` · `docs/papers/README.md` · `docs/POLYGLOT.md`
  · `docs/MODELS.md` ready-made 3D models · `docs/cad/plan.png` the plate · `docs/shots/` probe screenshots.

## v1.60 (the rows named, women's voices, the itch page) additions to the belt
```
python tools/gen_linecount_voice.py          # (linecount.py runs it) digits AND row names; NAMES = 23 rows x 15 tongue columns
node tools/linecount_say_check.mjs           # fails if any roadmap row is unnamed in any tongue (add the row to NAMES)
VOICE_REUSE=1 python tools/gen_voice.py      # SPEAKER_VARIANT recasts a speaker (eSpeak +f1..+f5); a recast line is said again
node tools/probe_itch.mjs --out <dir>        # the square deck at 2160 x 2160 (1080 at 2x) + the cover's title; ITCH SHOTS OK
python tools/itch_page.py --deck <dir> --play <probe.mjs --size 1920x1080 dir>   # itch-page-v<X_YY>/ at the root
python tools/ship_release.py                 # version-generic now (reads live/version.js); detached: run it with UE Python
```
A heroine's cry is the ledger line filed under `event@f` (audio.js prefers it while `HEROES[i].female`). A new
programming-language row in `tools/linecount.py` needs its names in `gen_linecount_voice.py NAMES` (else every
tongue says the English label, with a warning). The line-count names ride at the end of each tongue's strip:
never add a loose clip to `live/assets/audio/voice/lc/`. Run the project's tools WITHOUT `python -I` (numpy and
Pillow live in the user site-packages). The portable exe's smoke prints nothing we can capture: exit 0 is its verdict.

## v1.64 (the cast, the nudge, the temple jokes) additions to the belt
```
VOICE_REUSE=1 python tools/gen_voice.py      # tools/voice_cast.py: CAST (who sounds how), SAMPLES (0 A.D. -> voice_talent), CRIES
node tools/probe_nudge.mjs                   # the nudge, the cry families, the heroine flag (a ship gate); NUDGE PROBE OK
```
A new speaker gets a CAST row or speaks in the default npc voice. A new battle-cry or recorded bark that varies a
creature's cry is filed under `alt:<cry id>`, never as a new cry id. A recast line is said again by itself (the ledger
keeps each line's `cast`). The nudge reads the journey; give it a step only through `G.nextStep()`.

## THE EASY BUTTON and SURGE (2026-11-06) — on every ship, with the rest of gentle
```
python "D:/dps phaser projects/tools/gentle.py" release                       # the button: trim working sets (MSI Center's memory release)
python "D:/dps phaser projects/tools/gentle.py" headroom --per-gb 4.5          # how many workers of 4.5 GB fit above the floor now
python "D:/dps phaser projects/tools/gentle.py" run --preset test --release -- node tools/probe.mjs     # probes and heavy smokes
python "D:/dps phaser projects/tools/gentle.py" run --preset encode --release -- D:/polyitch/target/debug/polyitch.exe -opus --path .
python "D:/dps phaser projects/tools/gentle.py" run --preset ubt --release -- powershell -ExecutionPolicy Bypass -File tools/ubt_build.ps1
python tools/surge.py --per-gb 4.5 --floor-gb 3 -- name cmd ... ;; name cmd ...   # side by side INSIDE one gentle job
```
`--release` on EVERY heavy step: the exe (electron-builder, both smokes, the depot) and UBT above all, then the Chrome
probes, heavy polyitch and heavy polyasset; the itch zips rarely need it. `tools/ship_release.py` passes it on every
step and surges the four probes when headroom fits three. **Every press's before -> after is repeated in chat.**
UBT's compile actions come from headroom (2.5 GB a cl.exe, at most 8). Never lower a floor; if one press is not
enough, ask Douglas to close what is holding the memory.
