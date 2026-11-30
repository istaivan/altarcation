// MusicManager.js: the DPS Music System for ALTARCATION. Douglas P. Stoothoff's own instrumental catalogue,
// bundled locally (Ogg on itch, Opus in the exe), driven by the game's phase through window.ALTARCATION.
// HUD ids (house contract): track-title, music-album, music-{spotify,soundcloud,tidal,amazon,apple},
// music-shuffle, music-mute, music-vol, sfx-vol, voice-vol. DB: window.ALTAR_MUSIC_DB (tools/pick_music.py; links from
// DPS_MUSIC_MASTER.txt, never hand-typed). Display order: title · #serial · [release numeral] · α/β/γ.
// v1.50 THE ANCIENT PIECES (window.ALTAR_ANCIENT_DB, tools/ancient_music_db.py): full members of the shuffle, as
// Clover Delve's Irish MIDI were. Each is a genuine surviving melody, rendered once on ancient instruments by
// src/mousike.js (window.AltarMousike.url) into a WAV this same <audio> element plays: so the slider, mute, shuffle
// and buffer bar are the catalogue's own. Their label gives the work, its maker, place and date, where the stone is,
// the instruments, and the score's source and licence; the five streaming links give way to one SOURCE link.
// The game can CUE a piece at its plot moment (window.ALTARCATION.musicCue), and is told when it starts (cueStarted),
// so a singer beside the players can sing with them.
(function () {
  'use strict';
  const DB = Object.assign({}, window.ALTAR_MUSIC_DB || {}, window.ALTAR_ANCIENT_DB || {});
  const EXT = /Electron/i.test(navigator.userAgent) ? '.opus' : '.ogg';
  const FIVE = ['spotify', 'soundcloud', 'tidal', 'amazon', 'apple'];
  const GREEK = { A: 'α', B: 'β', C: 'γ' };   // remaster suffixes are consecutive: A B C (never G)
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private window */ } },
  };
  function toRoman(n) {
    n = parseInt(n, 10); if (!(n > 0 && n < 4000)) return '';
    const T = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
    let s = ''; for (const [v, r] of T) while (n >= v) { s += r; n -= v; } return s;
  }
  class MusicManager {
    constructor() {
      this.audio = new Audio(); this.audio.preload = 'auto';
      this.slot = null; this.muted = store.get('ak.music_muted', false);
      this.volume = store.get('ak.music_volume', 0.55);
      this.sfx = store.get('ak.sfx_volume', 0.8);
      this.voice = store.get('ak.voice_volume', 0.92);
      this.audio.addEventListener('progress', () => this.paintBuffer());
      this.audio.addEventListener('waiting', () => this.paintBuffer());
      this.audio.addEventListener('canplay', () => this.paintBuffer());
      this.audio.addEventListener('playing', () => this.paintBuffer());
      this.audio.addEventListener('emptied', () => this.paintBuffer());
      this.bgm = Object.keys(DB).filter((k) => /^bgm\d+$/.test(k) || (DB[k].ancient && !DB[k].cueOnly));
      this.cueOn = null; this.cueSaid = null; this.cueSpan = 1;
      this.audio.addEventListener('timeupdate', () => {
        const span = this.cueSpan || 1, d = this.audio.duration;
        if (this.cueOn && span < 0.999 && d && isFinite(d) && this.audio.currentTime >= d * span - 0.04) this.audio.currentTime = 0;
      });
      this.audio.addEventListener('playing', () => {
        const g = window.ALTARCATION;
        if (this.cueOn && this.cueOn === this.slot && this.cueSaid !== this.audio.src && g && g.cueStarted) { this.cueSaid = this.audio.src; g.cueStarted(this.slot); }
      });
      this.order = []; this.unlocked = false; this.phase = null;
      this.audio.addEventListener('ended', () => { this.cueSaid = null; if (this.cueOn) this.play(this.cueOn, true); else if (this.phase === 'PLAYING') this.shuffleNext(); else this.play(this.slot, true); });
      this.applyVolume();
    }
    url(slot) { return 'assets/music/' + DB[slot].file + EXT; }
    // Looping the same slot does not speak again. force is the note, and the first gesture.
    // False while the mouth is not up yet: drive() can run before S.voice exists.
    recite(slot, force) {
      if (this.probe || !slot) return false;
      if (!force && slot === this.saidSlot) return true;
      const g = window.ALTARCATION;
      if (!g || !g.reciteMusic || g.reciteMusic(slot) === false) return false;
      this.saidSlot = slot;
      return true;
    }
    play(slot, force) {
      if (!DB[slot] || (slot === this.slot && !force && !this.audio.paused)) return;
      const changed = slot !== this.slot;
      this.slot = slot;
      this.updateUI();
      if (changed) this.recite(slot);
      if (DB[slot].ancient) {
        // rendered on first hearing (a second or two, off the main thread); the buffer bar shows the wait
        const M = window.AltarMousike, el = document.getElementById('music-buffer');
        if (!M) { this.shuffleNext(); return; }
        if (el) el.hidden = false;
        M.url(slot).then((u) => {
          if (this.slot !== slot) return;   // the player moved on while it rendered
          this.audio.src = u; this.audio.currentTime = 0;
          if (this.unlocked && !this.muted) this.audio.play().catch(() => {});
          this.paintBuffer();
        }).catch(() => { if (this.slot === slot && !this.cueOn) this.shuffleNext(); });
        return;
      }
      this.audio.src = this.url(slot);
      this.audio.currentTime = 0;
      if (this.unlocked && !this.muted) this.audio.play().catch(() => {});
    }
    resumeCurrent() {
      this.unlocked = true;
      if (this.slot && this.audio.paused && !this.muted) this.audio.play().catch(() => {});
    }
    shuffleNext() {
      if (!this.bgm.length) return;
      if (!this.order.length) { this.order = this.bgm.slice().sort(() => Math.random() - 0.5); }
      let next = this.order.shift();
      if (next === this.slot && this.order.length) next = this.order.shift();   // never repeat the current one
      this.play(next, true);
    }
    shuffleGameplay() { this.shuffleNext(); }
    setVolume(v) { this.volume = v; store.set('ak.music_volume', v); this.applyVolume(); }
    setSfx(v) { this.sfx = v; store.set('ak.sfx_volume', v); if (window.ALTARCATION) window.ALTARCATION.setSfxVolume(v); }
    setVoice(v) { this.voice = v; store.set('ak.voice_volume', v); if (window.ALTARCATION) window.ALTARCATION.setVoiceVolume(v); }
    paintBuffer() {
      const a = this.audio, el = document.getElementById('music-buffer');
      if (!el) return;
      const d = a.duration;
      let frac = 0, show = false;
      if (d && isFinite(d) && a.buffered.length) {
        frac = a.buffered.end(a.buffered.length - 1) / d;
        show = frac < 0.98 && !a.paused;
      } else show = a.networkState === 2 && !a.paused;
      el.hidden = !show;
      const fill = el.firstElementChild;
      if (fill) fill.style.transform = 'scaleX(' + Math.max(0.04, Math.min(1, frac)) + ')';
    }
    toggleMute() {
      this.muted = !this.muted; store.set('ak.music_muted', this.muted); this.applyVolume();
      if (this.muted) this.audio.pause(); else this.resumeCurrent();
      const b = document.getElementById('music-mute'); if (b) b.classList.toggle('on', this.muted);
    }
    // v2.00 CHOROS dynamic sidechain music ducking: smoothly glides to 38% while foreground voice speaks
    setVoiceDuck(active) {
      this._duckTarget = active ? 0.38 : 1.0;
      if (this._duck == null) this._duck = 1.0;
    }
    stepDuck() {
      if (this._duck == null) this._duck = 1.0;
      const target = this._duckTarget == null ? 1.0 : this._duckTarget;
      if (Math.abs(this._duck - target) > 0.005) {
        const rate = target < this._duck ? 0.22 : 0.07;
        this._duck += (target - this._duck) * rate;
        this.applyVolume();
      }
    }
    applyVolume() {
      const duck = this._duck == null ? 1.0 : this._duck;
      this.audio.volume = this.muted ? 0 : Math.max(0, Math.min(1, this.volume * duck));
    }
    updateUI() {
      const t = DB[this.slot]; if (!t) return;
      const el = document.getElementById('track-title');
      const src = document.getElementById('music-source');
      if (el) { el.textContent = ''; el.removeAttribute('title'); }
      const al = document.getElementById('music-album'); if (al) { al.textContent = ''; al.removeAttribute('title'); }
      if (t.ancient) {
        for (const s of FIVE) { const a = document.getElementById('music-' + s); if (a) { a.removeAttribute('href'); a.removeAttribute('title'); a.style.display = 'none'; } }
        if (src) { src.removeAttribute('title'); if (t.score.page) { src.href = t.score.page; src.style.display = ''; } else { src.removeAttribute('href'); src.style.display = 'none'; } }
        return;
      }
      for (const s of FIVE) { const a = document.getElementById('music-' + s); if (a) a.style.display = ''; }
      if (src) { src.removeAttribute('href'); src.removeAttribute('title'); src.style.display = 'none'; }
      for (const s of FIVE) { const a = document.getElementById('music-' + s); if (a) { if (t.urls && t.urls[s]) a.href = t.urls[s]; else a.removeAttribute('href'); } }
    }
    drive() {
      this.stepDuck();
      const g = window.ALTARCATION;
      const phase = g && g.getState ? g.getState() : 'SPLASH';
      // a plot moment's piece (the game names it while it holds; the bed comes back after)
      const cue = g && g.musicCue ? g.musicCue() : null;
      const span = g && g.musicSpan ? Math.max(0, Math.min(1, +g.musicSpan() || 0)) : 1;
      if (cue && DB[cue] && (cue !== this.cueOn || span > (this.cueSpan || 0) + 0.01)) { this.cueOn = cue; this.cueSpan = span || 1; this.cueSaid = null; this.play(cue, true); }
      else if (!cue && this.cueOn) { this.cueOn = null; this.cueSpan = 1; if (phase === 'PLAYING') this.shuffleNext(); else this.phase = null; }
      if (!this.cueOn && phase !== this.phase) {
        const was = this.phase; this.phase = phase;
        if (phase === 'SPLASH') this.play('title');
        else if (phase === 'PLAYING' && was !== 'PAUSED') this.shuffleNext();
        else if (phase === 'GAMEOVER') this.play('hiscore');
        else if (phase === 'PAUSED') { /* hold */ }
      }
      requestAnimationFrame(() => this.drive());
    }
  }
  function boot() {
    const M = new MusicManager();
    window.AltarMusic = M;
    const $ = (id) => document.getElementById(id);
    const mv = $('music-vol'), sv = $('sfx-vol'), vv = $('voice-vol');
    if (mv) { mv.value = Math.round(M.volume * 100); mv.addEventListener('input', () => M.setVolume(mv.value / 100)); }
    if (sv) { sv.value = Math.round(M.sfx * 100); sv.addEventListener('input', () => M.setSfx(sv.value / 100)); }
    if (vv) { vv.value = Math.round(M.voice * 100); vv.addEventListener('input', () => M.setVoice(vv.value / 100)); }
    if ($('music-shuffle')) $('music-shuffle').addEventListener('click', () => { M.unlocked = true; M.shuffleNext(); });
    if ($('music-mute')) { $('music-mute').addEventListener('click', () => M.toggleMute()); $('music-mute').classList.toggle('on', M.muted); }
    const probe = new URLSearchParams(location.search).has('probe');
    M.probe = probe;
    let heardUnlock = false;
    const first = () => {
      M.resumeCurrent();
      if (window.ALTARCATION && !probe) {
        window.ALTARCATION.unlock();
        window.ALTARCATION.setSfxVolume(M.sfx);
        window.ALTARCATION.setVoiceVolume(M.voice);
      }
      // first() is every pointer and every key. One recital, and not until the mouth can take it.
      if (!heardUnlock && (probe || M.recite(M.slot, true))) heardUnlock = true;
    };
    window.addEventListener('pointerdown', first, { capture: true });
    window.addEventListener('keydown', (e) => { first(); if (e.shiftKey && e.code === 'KeyM') M.shuffleNext(); }, { capture: true });
    const note = document.querySelector('#music-hud .note');
    if (note) note.addEventListener('mouseenter', () => M.recite(M.slot, true));
    if (probe) { M.muted = true; M.applyVolume(); }
    M.drive();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  // the ancient pieces render off the main thread; the worker fetches a midi URL the page resolved
  let worker = null, job = 0;
  const cache = new Map(), pending = new Map();
  function mousike() {
    if (worker) return worker;
    worker = new Worker(new URL('src/mousike_worker.js', location.href), { type: 'module' });
    worker.onmessage = (e) => {
      const { id, wav, error } = e.data || {}, p = pending.get(id);
      if (!p) return;
      pending.delete(id);
      if (error || !wav) p.rej(new Error(error || 'render'));
      else p.res(URL.createObjectURL(new Blob([wav], { type: 'audio/wav' })));
    };
    return worker;
  }
  window.AltarMousike = {
    url(slot) {
      if (cache.has(slot)) return Promise.resolve(cache.get(slot));
      const row = (window.ALTAR_ANCIENT_DB || {})[slot];
      if (!row || !row.midi) return Promise.reject(new Error('no piece'));
      const abs = new URL(row.midi, location.href).href;
      return new Promise((res, rej) => {
        const id = ++job;
        pending.set(id, { res: (u) => { cache.set(slot, u); res(u); }, rej });
        mousike().postMessage({ id, url: abs, arr: row.arr });
      });
    },
  };
})();

// v1.66 FIT, NOT SCROLL (Douglas: "make sure the text all fits by widening that area, no scroll"): the title and album
// take all the width between the note and the controls (style.css); if a very long title still does not fit at a
// narrow window, its font steps down until it does (never under 10 px). Re-fitted on hover, a track change, a resize.
(function () {
  function fit(el) {
    el.style.fontSize = ''; el.style.lineHeight = '';
    let px = parseFloat(getComputedStyle(el).fontSize) || 13;
    while ((el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) && px > 9) { px -= 0.5; el.style.fontSize = px + 'px'; el.style.lineHeight = Math.round(px + 2) + 'px'; }
  }
  function wire() {
    const host = document.getElementById('music-hud'); if (!host) return;
    const all = () => host.querySelectorAll('.fit-text');
    const refit = () => all().forEach(fit);
    host.addEventListener('mouseenter', refit);
    window.addEventListener('resize', refit);
    const mo = new MutationObserver(refit);
    all().forEach((el) => mo.observe(el, { childList: true, characterData: true, subtree: true }));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
