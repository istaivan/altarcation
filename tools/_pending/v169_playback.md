# v1.69 playback wiring — NOT APPLIED

Draft only. The v1.68 ship is running. Do not apply these diffs, and do not edit `live/`, `tools/_perf/ship-v168`, `package.json`, `package-lock.json`, `spoilers.txt`, or `ROADMAP.md`, until that ship has finished.

Three diffs below, against the current v1.68 sources. They are not applied. The recital clips are not generated. 1.69 has not shipped.

`assets/audio/voice/mt/index.json` is a slot map. Each step is `{"f":"mt/<id>"}` (a whole file under `assets/audio/voice/`) or `{"b":"lc/<tongue>/<place>_<digit>"}` (a slice of the existing line-count strip). This wiring does not write that file.

## A. live/src/audio.js

`V.reciteSlot(slot)` goes inside `makeVoice`, immediately before `return V`. It calls `ctx()` so the context exists. It does not use the ledger queue, so a repeat still plays. It does not call `stopMouth` or `V.bead`. It waits while `V.explaining`, `V.playing`, `V.q.length`, or `V.beadHold`, and sets `V.playing` only around each clip. A newer call bumps `V.annToken` and stops the previous announcement only. The slice math is the same as `V.bead` (including the 0.02s lead). A queued lesson is handed to `pump()` while we wait, because the queue does not drain itself.

```diff
diff --git a/live/src/audio.js b/live/src/audio.js
--- a/live/src/audio.js
+++ b/live/src/audio.js
@@ -221,5 +221,77 @@ export function makeVoice(base) {
   };
   V.calls = {};
   fetch(base + '../calls/calls.json').then((r) => (r.ok ? r.json() : {})).then((j) => { for (const [k, v] of Object.entries(j || {})) V.calls[k] = v.calls || 0; }).catch(() => {});
+  // Music-bar recital. Not a ledger line: the ledger drops a repeat and cools it.
+  // Not stopMouth and not V.bead: both of those cut a lesson. annToken retires the previous announcement only.
+  V.annToken = 0;
+  let mtMap = null, mtMapP = null;
+  const mtSlots = () => {
+    if (mtMap) return Promise.resolve(mtMap);
+    if (!mtMapP) mtMapP = fetch(base + 'mt/index.json').then((r) => (r.ok ? r.json() : null)).then((j) => { mtMap = j; return j; }).catch(() => null);
+    return mtMapP;
+  };
+  // same cue math as V.bead. lc/<tongue>/<place>_<digit> or lc/<tongue>/n_<rowkey>, one strip per tongue.
+  const sliceOf = (rel) => {
+    const m = /^lc\/([a-z0-9]+)\/(\d)_(\d)$/.exec(rel) || /^lc\/([a-z0-9]+)\/(n)_([a-z0-9]+)$/.exec(rel);
+    if (!m) return Promise.resolve(null);
+    return Promise.all([buffer(base + 'lc/' + m[1] + EXT), lcTable()]).then(([b, table]) => {
+      const named = m[2] === 'n';
+      const row = named ? table && table.names && table.names[m[1]] : table && table.tongues && table.tongues[m[1]] && table.tongues[m[1]][+m[2]];
+      const cue = row && row[named ? m[3] : +m[3]];
+      if (!b || !cue) return null;
+      const lead = cue.o > 0 ? 0.02 : 0;
+      return { b, offset: Math.max(0, cue.o - lead), duration: cue.d + lead };
+    });
+  };
+  const clipOf = (step) => {
+    if (step && step.f) return buffer(base + step.f + EXT).then((b) => (b ? { b, offset: 0, duration: 0 } : null));
+    if (step && step.b) return sliceOf(step.b);
+    return Promise.resolve(null);
+  };
+  // Wait out a lesson, a cry's turn, a bead, or a queued line. pump() is what empties V.q; waiting alone would stall.
+  const untilQuiet = (my) => new Promise((resolve) => {
+    const tick = () => {
+      if (my !== V.annToken) { resolve(false); return; }
+      if (V.explaining || V.playing || V.q.length || V.beadHold) {
+        if (!V.explaining && !V.playing && !V.beadHold && V.q.length) pump();
+        setTimeout(tick, 50); return;
+      }
+      resolve(true);
+    };
+    tick();
+  });
+  const sayClip = (hit, my) => new Promise((resolve) => {
+    if (my !== V.annToken || !hit) { resolve(false); return; }
+    V.announcing = true;
+    V.playing = true;
+    V.annSrc = playBuffer(hit.b, voiceGain, { offset: hit.offset, duration: hit.duration });
+    const dur = Math.max(0.2, hit.duration > 0 ? hit.duration : hit.b.duration);
+    setTimeout(() => {
+      if (my !== V.annToken) { resolve(false); return; }
+      V.announcing = false; V.playing = false; V.annSrc = null;
+      resolve(true);
+    }, dur * 1000);
+  });
+  const dropAnnouncement = () => {
+    if (!V.announcing) return;
+    try { if (V.annSrc) V.annSrc.stop(); } catch (e) { /* already ended */ }
+    V.annSrc = null; V.announcing = false; V.playing = false;
+  };
+  V.reciteSlot = async (slot) => {
+    ctx();
+    const my = ++V.annToken;
+    dropAnnouncement();
+    const map = await mtSlots();
+    const steps = map && map[slot];
+    if (my !== V.annToken || !Array.isArray(steps) || !steps.length) return;
+    for (const step of steps) {
+      if (!(await untilQuiet(my))) return;
+      const hit = await clipOf(step);
+      if (!(await untilQuiet(my))) return;
+      if (!hit) continue;
+      if (!(await sayClip(hit, my))) return;
+    }
+    if (my === V.annToken) pump();
+  };
   return V;
 }
```

## B. live/src/main.js

On `window.ALTARCATION`, next to `setVoiceVolume`. Returns false when the mouth is not there yet (`drive()` can run before `S.voice` exists).

```diff
diff --git a/live/src/main.js b/live/src/main.js
--- a/live/src/main.js
+++ b/live/src/main.js
@@ -963,6 +963,7 @@ window.ALTARCATION = {
   getState: () => (S.state === 'FILES' ? (S.filesBack === 'PAUSE' ? 'PAUSED' : 'SPLASH')
     : ({ TITLE: 'SPLASH', TABLE: 'SPLASH', PLAY: 'PLAYING', PAUSE: 'PAUSED', BRIEF: 'PAUSED', NAMING: 'PAUSED', OVER: 'GAMEOVER', ENTRY: 'GAMEOVER' })[S.state] || 'SPLASH'),
   setSfxVolume, setVoiceVolume, getSfxVolume, getVoiceVolume, unlock,
+  reciteMusic(slot) { if (!(S.voice && S.voice.reciteSlot)) return false; S.voice.reciteSlot(slot); return true; },
   musicCue: () => (S.state === 'PLAY' && S.game && S.game.musicCue ? S.game.musicCue() : null),
   musicSpan: () => (S.game && S.game.musicSpan ? S.game.musicSpan() : 1),
   cueStarted: (slot) => { if (S.game && S.game.cueStarted) S.game.cueStarted(slot); },
```

## C. live/MusicManager.js

`recite(slot, force)` on the manager. It returns immediately when `this.probe` is set. `play()` recites only when the slot changed, so a loop of the same slot does not speak again. `first()` runs on every pointer and every key, so `heardUnlock` lets it speak the current slot once; the flag sticks only after that call lands (or immediately on `?probe`), because a click during boot is too early. `mouseenter` on `#music-hud .note` recites the current slot with force. `boot()` copies its existing `probe` local onto `this.probe` before `drive()`.

```diff
diff --git a/live/MusicManager.js b/live/MusicManager.js
--- a/live/MusicManager.js
+++ b/live/MusicManager.js
@@ -52,10 +52,22 @@
       this.applyVolume();
     }
     url(slot) { return 'assets/music/' + DB[slot].file + EXT; }
+    // Looping the same slot does not speak again. force is the note, and the first gesture.
+    // False while the mouth is not up yet: drive() can run before S.voice exists.
+    recite(slot, force) {
+      if (this.probe || !slot) return false;
+      if (!force && slot === this.saidSlot) return true;
+      const g = window.ALTARCATION;
+      if (!g || !g.reciteMusic || g.reciteMusic(slot) === false) return false;
+      this.saidSlot = slot;
+      return true;
+    }
     play(slot, force) {
       if (!DB[slot] || (slot === this.slot && !force && !this.audio.paused)) return;
-      this.slot = slot;
+      const changed = slot !== this.slot;
+      this.slot = slot;
       this.updateUI();
+      if (changed) this.recite(slot);
       if (DB[slot].ancient) {
         // rendered on first hearing (a second or two, off the main thread); the buffer bar shows the wait
         const M = window.AltarMousike, el = document.getElementById('music-buffer');
@@ -151,16 +163,22 @@
     if ($('music-shuffle')) $('music-shuffle').addEventListener('click', () => { M.unlocked = true; M.shuffleNext(); });
     if ($('music-mute')) { $('music-mute').addEventListener('click', () => M.toggleMute()); $('music-mute').classList.toggle('on', M.muted); }
     const probe = new URLSearchParams(location.search).has('probe');
+    M.probe = probe;
+    let heardUnlock = false;
     const first = () => {
       M.resumeCurrent();
       if (window.ALTARCATION && !probe) {
         window.ALTARCATION.unlock();
         window.ALTARCATION.setSfxVolume(M.sfx);
         window.ALTARCATION.setVoiceVolume(M.voice);
       }
+      // first() is every pointer and every key. One recital, and not until the mouth can take it.
+      if (!heardUnlock && (probe || M.recite(M.slot, true))) heardUnlock = true;
     };
     window.addEventListener('pointerdown', first, { capture: true });
     window.addEventListener('keydown', (e) => { first(); if (e.shiftKey && e.code === 'KeyM') M.shuffleNext(); }, { capture: true });
+    const note = document.querySelector('#music-hud .note');
+    if (note) note.addEventListener('mouseenter', () => M.recite(M.slot, true));
     if (probe) { M.muted = true; M.applyVolume(); }
     M.drive();
   }
```

## Version, when these diffs are applied — do not edit it now

Version becomes 1.69 in three places only:

- `live/version.js`: `export const VERSION = '1.68'` becomes `export const VERSION = '1.69'`.
- `package.json`: `"version": "1.68.0"` becomes `"version": "1.69.0"`.
- `package-lock.json`: the two `"1.68.0"` strings (the root `"version"`, and `packages[""].version`) become `"1.69.0"`.

Do not bump spoilers or ROADMAP in that same edit. Their text is the draft in `v169_docs.md`, and it is pasted only after the clips exist.
