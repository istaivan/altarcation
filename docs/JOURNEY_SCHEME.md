# JOURNEY — scheme for Fable

© 2026 Douglas P. Stoothoff. This file is the contract. It is not on the glass.
Fable: read this whole file before changing the win, the pause menu, or `localStorage`.
Do not invent a second save menu. Do not copy Rider's sentences onto this glass.

The behavior is Rider of the Nine Planes (`live/src/game.js` `openFiles`, `elevateToSave`,
pause key `J`; `_playbooks/TANDEM_WINDOWS_BUILD_UE5_PLAYBOOK.md` "Desktop saves").
The glass is ALTARCATION: pictures, key-caps, and the Voice Ledger. Nothing else.

**Status: BUILT in v1.38** (2026-11-05). The sections below are the contract as Grok wrote it, kept as
written. What was built, and the twelve places it goes past this text, is "As built" near the end.

## What is wrong today (as it stood at v1.25)

`live/src/game.js` `G.use`, the throne test: stand within 3.2 of `G.throne` and the **last**
`world.rebus` entry is solved, and `G.won` becomes true. Spoilers still say that footstool is
the win. It was the win when the game was three rings. It is not an ending for eighteen works,
three realms, the copper errand, the gallery, and the east course.

There is no campaign progress. There is no run save. `localStorage` key `ak.scores` is the
hi-score table only (`live/src/main.js` `store`). Death with lives left respawns at
`P.checkpoint`. Lives at 0 sets `G.over`. Space on OVER, after a second, calls `toTitle()` and
the run is gone.

Pause (`S.state === 'PAUSE'`) resumes on Escape, P, or Space. It does not keep the run.
Title Space starts a new unbound run. That part stays.

## The three acts (do not merge them)

1. **Title J** opens the shelf of journeys already kept. It does not start a run.
   Title Space / Enter still calls `start()` with **no** slot (`saveSlot = null`).
   A new run is not a journey until pause J keeps it. Before you have walked, there is
   nothing to keep.
2. **Pause J** keeps the run you are already in.
   - No slot yet: the three-sigil name (the same pictures as hi-score entry), then write, then
     **return to the paused run**. Do not call `start()`. Do not go to the title shelf.
   - Slot already bound: write again, speak once, resume pause. Do not open the shelf.
3. **Death** never deletes a bound journey. The file on disk is the last **living** snapshot.
   OVER does not write. If a slot is bound, J on OVER loads that snapshot and the player is
   alive in it. If no slot is bound, OVER has no J, and the voice says nothing was kept.

Lives above 0 stay as they are: checkpoint respawn, no reload of the file. When a slot is
bound, setting `P.checkpoint` also writes the living snapshot, so a later total death rises
at the last door that was solved, not at the title.

## No text

Allowed letters: the title, the copyright line, key-cap labels, the version.
The shelf, the naming, the pause mark, and the death continue show **pictures**.

Rider paints "CONTINUE THY JOURNEY", "REGISTER YOUR NAME", "ELIMINATED.", and
"THIS FILE CANNOT BE READ." Those strings do not come over. The voice says them.
The key-cap **J** is legal. So are the sigil pictures already used for hi-score
(`hud.js` `SIGILS`: lion, eagle, bull, boar, bird, snake, thunderbolt, chariot, arrow).

A journey's name is **three sigils**, not a typed word. The hi-score entry already
does this (`main.js` ENTRY). Reuse that picture. Do not add a letter grid.

## Glass

**Title.** A pulsing key-cap J beside the existing T (briefing) and SPACE. J does not
start the game.

**Shelf (state `FILES`).** Three wax tablets in a column, plus a fourth mark that is
only a sandal (return to the title). A gold ring is the cursor. An empty tablet is blank.
A kept tablet shows its three sigils, a short row of work-sigils that are gold when that
work has been stood in, and a laurel if `won` was true in the snapshot. No abacus digits
required. Arrows move the ring. E or Space on a kept tablet loads it. E or Space on a
blank tablet does nothing (you do not name a journey from the title). X on a kept tablet
arms a break; E again breaks it. A second X, or any other key, disarms. Escape returns
to the title.

**Pause.** Beside ESC and T, a key-cap J. If the run has a slot, a small wax tablet sits
under J so the player can see it is already kept. J writes. It does not open the shelf.

**Naming (state `NAMING`, pause only).** The same three-sigil picker as ENTRY. Escape
returns to PAUSE, not to the shelf and not to the title. When the third sigil is set,
the snapshot is written and the state returns to PAUSE.

**OVER.** The Nike / fallen figure stays. If a slot is bound, add key-cap J. J loads.
Space still returns to the title after a second, and does not delete the file.

`window.ALTARCATION.getState`: `FILES` from the title is `SPLASH`. `NAMING` and `FILES`
opened from pause are `PAUSED`, so the music bed does not restart.

## What a snapshot holds

One JSON object, schema `1`. Pretty enough to diff. No Three objects, no meshes, no
functions. Sets become sorted arrays.

```
schema, version (live/version.js string), seed,
sigil: [three SIGILS ids],
savedAt,
goal: { done, total, met },
player: { x, y, a, pitch, hp, lives, score, weapon, owned, ammo, keys, oil, lamp, map,
          glass, scry, plan, hook, knownRings, checkpoint,
          hero id, coins, bless, wings, moly, thread, pieces, up, amulet id or null,
          gallery: work ids },
medals: work ids,
rebus: [progress per world.rebus index],
doorsOpen: ["x,y", ...],
pushed: ["x,y", ...],
taken: ["itemId@x,y", ...],
dead: ["type@x,y", ...],
copper: { stage, good, carrying },
veilOpen: ["x,y", ...],
visited: work ids the player has stood in,
won: bool
```

`makeWorld(seed)` rebuilds the grid. Apply the snapshot **after** populate, then hide
or remove what `taken` and `dead` name. Doors in `doorsOpen` get `want = 1`. Rebus
progress is copied onto `world.rebus` and the lock faces repainted. If the seed in the
file does not match, refuse the load and speak `jny_broken`. Do not repair a file by
starting a fresh world and pretending it loaded.

A write is temp file, flush, then replace, and the previous good file stays as `.bak`.
A crash mid-write must leave the last good file. The same rule on `localStorage`: write
`ak.journey.bak.<id>` first, then `ak.journey.<id>`.

Web keys: `ak.journeys` (the three-slot index) and `ak.journey.<id>`.
Desktop, when the wrap exists: `%APPDATA%\ALTARCATION\saves\journeys.json` and
`journey-<id>.json`, names sanitized to `[a-z0-9._-]`. The id is the three sigil ids
joined by a dot. Two journeys with the same three sigils are a collision: refuse the
second and speak `jny_taken`. The index holds at most **three** journeys. Rider's
playbook says three files; Rider's `MAX_SLOTS` later became 8. This game stays at three.

The hi-score table is not a journey. Do not store runs in `ak.scores`.

Autosave (no voice): when a slot is bound, write on rebus solved, on copper stage
change, and whenever `P.checkpoint` is assigned. Do not write from `G.over` or `G.won`.
Do not write every frame. Pause J is the one write that speaks.

Quit: `beforeunload` in the page, and the desktop `before-quit` flush if that IPC
exists. Copy Rider's flush shape only if this game's `desktop/main.cjs` has no save
IPC yet. Add the smallest IPC that can put a string and get a string. Do not pull
Rider's saddle, naming grid, or log lines across.

## Progress and the end goal

Count these. Draw them as pictures (work sigils on the wax tablet, gold when done).
Do not draw the count as digits.

**The god's gate (`goalMet`)** — all of these, or the throne still refuses:

- every `world.rebus` entry has `progress >= glyphs.length` (the five ring locks and
  the cella door; the last entry is the one the throne already tests)
- `visited` contains every `WORKS` id (read the array; do not hardcode 18 or 21)

Standing in a cell whose `work[]` is that id sets `visited`. Realms are in `WORKS`.
They count.

**Shown, not required** — pips on the tablet and in the snapshot, not part of `goalMet`,
until Douglas says the god waits on the errands:

- gallery size against `WORKS.length` (`P.gallery`)
- copper `stage >= 8` (the 10,800 delivery in `arcade.js`)
- `P.plan` (the east-course eye)

Fable: do not add those three to `goalMet` in the first wiring. Record them. Draw them
dim or gold. Leave them out of the throne test.

**Throne.** Replace the single last-rebus test with `goalMet(snap)`. If it fails, the
existing `rebus_hint` line still plays when the cella door itself is unread. If the
cella door is read but the journey is not whole, speak `jny_unready` instead of setting
`G.won`. If `goalMet`, set `G.won` and play the existing `victory` line. One win path.
Do not add a second ending screen.

`goal` on the snapshot is `{ done, total, met }` computed at save time from the same
function the throne uses, so the shelf laurel and the throne cannot disagree.

## Speech (Voice Ledger)

Add these to `tools/gen_voice.py` in the same change that calls them. Kind `narrator`,
voice `en-us`, unless noted. Then `VOICE_REUSE=1` and `polyitch -opus --path .` from
the project root. Do not restamp the rest of the ledger.

The briefing officer (`en-gb-x-rp`, kind `officer`) does not say these. The corridor
narrator does. `jny_*` events are explanations (`lineClass` already treats unknown
events as explain). Do not add them to `LIFE_EVENTS`. Death lines that already exist
(`player_dies`) stay the hard knock. The journey lines wait their turn.

| id | event | when | words |
|---|---|---|---|
| `nar_jny_shelf` | `jny_shelf` | title J opens the shelf | "The journeys. Choose a tablet." |
| `nar_jny_empty` | `jny_empty` | the ring lands on a blank tablet | "A blank tablet." |
| `nar_jny_held` | `jny_held` | the ring lands on a kept tablet | "A journey kept. E takes it up." |
| `nar_jny_resume` | `jny_resume` | a kept tablet loads | "You take up the journey." |
| `nar_jny_broken` | `jny_broken` | the file will not parse, or the seed does not match | "This tablet will not open." |
| `nar_jny_arm` | `jny_arm` | X arms a break | "Break this tablet? E again." |
| `nar_jny_erased` | `jny_erased` | the break commits | "The tablet is broken." |
| `nar_jny_name` | `jny_name` | pause J opens the three sigils | "Three pictures. They name this journey." |
| `nar_jny_kept` | `jny_kept` | the first keep from pause commits | "The journey is kept." |
| `nar_jny_again` | `jny_again` | pause J writes an already bound slot | "The journey is kept again." |
| `nar_jny_taken` | `jny_taken` | the three sigils are already on the shelf | "That name is already kept." |
| `nar_jny_fallen` | `jny_fallen` | OVER, and a slot is bound | "You have fallen. The journey remains. J takes it up." |
| `nar_jny_unkept` | `jny_unkept` | OVER, and no slot is bound | "You have fallen. Nothing was kept." |
| `nar_jny_rise` | `jny_rise` | OVER's J finishes loading | "You rise where the journey was kept." |
| `nar_jny_unready` | `jny_unready` | throne, cella door true, `goalMet` false | "The god will not receive you. The journey is not whole." |

`V.focus` is for the briefing deck only. These go through `voice.event`. One line per
arrival: do not re-speak `jny_held` every frame the cursor blinks. Speak when the
index changes.

Spoilers, when the wiring lands: the shelf, the three sigils, pause J, death J, and
what the god now requires (every rebus, every work stood in). Not before it lands.
Do not tell the player the scheme exists.

## Where the code goes

- `live/src/journey.js` — pure `progress`, `goalMet`, `pack`, `unpack`, `slotId`,
  `selfCheck`. No Three, no DOM. `main.js` `runSelfCheck` calls `selfCheck`.
- `live/src/main.js` — states `FILES` and `NAMING`, title J, pause J, OVER J.
  Space on the title must not open the shelf.
- `live/src/hud.js` — `drawShelf`, the pause J cap, the OVER J cap, gold sigils on
  the wax tablet for `visited`. No new words.
- `live/src/game.js` — throne uses `goalMet`. A `G.campaignSnap()` the saver can call
  without reaching into meshes. Apply-snapshot function next to it.
- `live/src/arcade.js` — copper stage is readable (`A.copper.stage`, `carrying`).
  Do not rewrite the copper machine.
- Desktop IPC only if the page cannot persist. Web must work with `localStorage` alone,
  because the itch zip has no Node.

## Checks Fable runs before calling it done

- `selfCheck`: three sigils make a stable id; a duplicate id is refused; `goalMet` is
  false when one work is missing and true when every rebus is solved and every work
  id is visited; gallery, copper, and `plan` do not flip `goalMet`.
- A snapshot packed and unpacked matches. A truncated JSON returns null, not a throw.
- Title Space still starts unbound. Title J never calls `start`.
- Pause J with no slot returns to PAUSE with a file on the shelf. Pause J with a slot
  does not move the player.
- Kill the page after a keep, reload, title J, E: the player is at the saved cell,
  the solved rebus stays solved, a taken item stays taken.
- Die with lives left: checkpoint, file not rolled back to the start.
- Die with no lives, slot bound: the file's `hp` is the living hp from the last keep,
  not 0. J on OVER loads it. Space on OVER leaves the file in place.
- Die with no lives, no slot: no J cap, `jny_unkept` speaks, Space goes to the title.
- `getState` is `PAUSED` while naming from pause.
- No new word on the canvas. Probe a shelf frame and an OVER frame and read them.

## As built (Fable, 2026-11-05, v1.38)

Built whole in one change. The checks above run as `node tools/journey_check.mjs` (pure, three seeds) and
`node tools/probe_journey.mjs` (real Chrome, muted: every line of the checklist, by the real keys). The
frames it writes are `docs/shots/70`–`83-journey-*`; they were looked at for words. There are none.

Where the build goes past this file, and the measurement behind each:

1. **The key `itemId@x,y` is not unique.** On seeds 404 / 1 / 777, three, six and four pairs of placed
   things share a cell. `journey.js entityKeys` appends `#2`, `#3` in placement order; `game.js` stamps
   `e.key` on every entity and `arcade.js` copies it onto what it builds.
2. **The throne answered through a wall.** `dist < 3.2` had no line of sight: the footstool is three cells
   from the peristyle behind the cella's back wall. The gate now needs `losTo(G.throne)`.
3. **A realm is not its corridor.** `gateTo` and the east course stamp a realm's work id on cells outside
   it. "Stood in" for a realm is inside its `REALMS` rectangle, feet on firm floor, not airborne.
4. **The win writes.** "Do not write from `G.won`" would leave the shelf laurel unreachable: no other
   write can ever see `won`. The hoplite is alive at the throne, so it is still a living snapshot. A won
   journey taken up again stands at the footstool with `wonOnce` set, and may go on to the errands.
5. **A work first stood in is also a silent keep.** Otherwise a total death after two new works in one
   ring (no checkpoint between them) would lose the very progress the gate counts.
6. **One-shot prizes are in the snapshot** (`arcade`, `rites`, `traps`, `seen`): the cairn's 5000, a
   strongbox, a klepsydra, a rite, a captive, a fallen wall. Without them, taking a journey up paid them
   again. Living beasts, a field's children, dropped loot, chariots and the omen clock are not kept.
7. **Three more lines than fifteen.** `jny_goal` (the goal, once, at the end of the opening lesson),
   `jny_whole` (the moment the journey becomes whole), `jny_full` (pause J with three journeys kept).
   Nothing told the player the goal, nothing told them it was reached, and a full shelf was mute.
8. **A full shelf from the pause.** Refusing would strand the run: the only way to free a place was the
   title, which ends the run. Pause J opens the shelf (this file's `getState` line already allowed for
   `FILES` from pause); there it can only break a tablet, and the freed place is named at once.
9. **The fallen screen holds 14 s** when a journey can rise (the two lines take about seven), then goes on
   to the hi-score entry as before. Unbound, it is the old 3.2 s. The win waits for Space.
10. **`V.hush()`**: when a run ends or another is taken up, the lessons still waiting to be said are
    dropped (the sentence in the mouth finishes). A hoplite who fell early used to hear the walking lesson
    over his fallen column, and `jny_unkept` waited behind it.
11. **The exe keeps files** (`desktop/main.cjs` `ak-save-get/put/del`, `.tmp` + fsync + `.bak`, a quit
    flush on window close), mirrored from the same store; the web build is `localStorage` alone. The
    hi-score table rides the same bridge as `scores.json`. A blocked or full `localStorage` (itch shares
    one origin) never throws: the session keeps its own copy, so J still rises after a death, and the
    small tablet beside the pause J is drawn faint.
12. **A tablet must fit the world** (`fitsWorld`): same number of locks, each with its ring and length. A
    mismatch is `jny_broken` and the title, never a fresh world passed off as the journey. Names of taken
    and dead things that no longer match are skipped, so a later version that moves a jar does not break
    a tablet; one that changes the locks must raise `SCHEMA` and migrate.

13. **How far a run got** (Douglas, the same sitting: the "8-3" of a 1986 score table, with no digit, and
    the file screen's raised sword for a quest already won). `journey.js farthest` = the deepest of the six
    strata stood in, and the work the hoplite stands in. `hud.js farMark` draws it (six nested squares gold
    in to that stratum, and that work's sigil) in the hi-score table and on every shelf tablet;
    `heroFigure` draws the journey's hero, sword overhead inside a laurel once `won`.

### Decided by Douglas, 2026-11-05 (asked as four multiple-choice questions, all built)

| question | his answer | where |
|---|---|---|
| What counts as a realm done? | **A deed in each.** Hades: free Theseus, or stand in the hound's hall (the hound petrified counts). The march: the cairn above the sea. Olympus: an island beyond the plateau. | `journey.js progress` (`deedIds`, `deeds`), `game.js G.deed`, `arcade.js` (Theseus, the cairn), `world.js skyIslands` |
| Do the errands hold the gate? | **None required.** Gallery, copper and plan are drawn; all three is the crown. | unchanged |
| Laurels on a rise? | **Three again.** | `main.js takeUp` |
| Does the crown ask a medal for every work? | **No: errands only.** | unchanged |

So `goalMet` is: every `world.rebus` entry read, every ring work stood in, every realm stood in with its
deed done. The realms' deeds supersede "Realms are in `WORKS`. They count." above: they count, by a deed.

### Decided by Douglas, 2026-11-05, later the same day (Gothic). Not built.

| question | his answer |
|---|---|
| Who crosses? | One Goth guards the place. The war band behind him wants Olympia's gold. |
| Where? | A new outer quarter, the same rank as the three realms. End of the world draws. SCHEMA rises. |
| The win? | A required deed, at the end of sixteen beats (four acts: scout, horses, gold, gate). |
| Speech? | Wulfila's words, composed into short lines. One timbre for every Goth. The ledger names it Proto-Germanic. |

The quarter is in the northwest. The locks did not move, so SCHEMA stays. Old tablets still open. A run that
has not shut the storm-gate has not finished the journey.

## Do not

- Do not change `G.won` until `journey.js` and the shelf exist in the same change.
- Do not make the east course, the copper delivery, or the gallery block the throne
  in that first change.
- Do not raise `GRID_MAX` or rebuild wasm for this.
- Do not put the journey in the briefing deck. T is the deck. J is the journey.
- Do not speak on autosave.
- Do not delete `ak.scores`.
