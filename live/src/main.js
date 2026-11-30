// main.js: boot, the state machine, input, the attract flythrough, and the bridge the Music System reads.
// States: TITLE (attract + hi-score table) -> PLAY <-> PAUSE -> OVER -> ENTRY -> TABLE -> TITLE.
// The journey (docs/JOURNEY_SCHEME.md): TITLE -J-> FILES (the shelf of three; E takes one up -> PLAY);
// PAUSE -J-> NAMING (three sigils) -> PAUSE, kept; OVER -J-> PLAY at the last living keep.
import * as THREE from 'three';
import { makeWorld, CELL, C, RINGS, N, K, PEOPLE } from './world.js';
import { buildScene, applyLook, followSun } from './scene.js';
import { art, loadArt, LOOK } from './art.js';
import { selfCheck as assetBankCheck } from './asset_bank.js';
import { makeGame, WEAPONS } from './game.js';
import { steer, pick, placesFrom, corridorsFrom, follow } from './reel.js';
import { selfCheck as arcadeCheck, HEROES } from './arcade.js';
import { makeShelf, memoryKV, pack, encode, unpack, slotId, SIGILS, KEY_INDEX, playerFieldsCheck, selfCheck as journeyCheck } from './journey.js';
import { makeHud } from './hud.js';
import { makeSfx, makeVoice, unlock, setSfxVolume, setVoiceVolume, getSfxVolume, getVoiceVolume } from './audio.js';
import { loadPolyglot, pg } from './polyglot.js';
import { loadPlate, raiseFromPlate } from './dxf3d.js';
import { ORACLE, impl } from './twins.js';
import { VERSION } from '../version.js';
import { selfCheck as feelCheck, BRIEF, briefTurn } from './fps_feel.js';
import { LINECOUNT } from '../linecount.js';
import { TONGUES, countRows, placesOf, tongueIndex, nameTongue, NAME_EN, NAME_SAME } from './linecount_say.js';
import { selfCheck as veilCheck, worldCheck } from './veil.js';
import { makeMeter, selfCheck as meterCheck } from './progress.js';
import { makeAspis, aspisRect, deedSpots, selfCheck as aspisCheck } from './aspis.js';
import { loadStlModels, stlStats, stlSelfCheck } from './stl3d.js';
import { traps3dSelfCheck } from './traps3d.js';
import { chronicleSelfCheck } from './chronicle.js';
window.akMark && window.akMark('main.js');

const params = new URLSearchParams(location.search);
const PROBE = params.has('probe');
const $ = (id) => document.getElementById(id);
const gameEl = $('game'), viewEl = $('view'), overlay = $('overlay');

const renderer = new THREE.WebGLRenderer({ canvas: viewEl, antialias: true, powerPreference: 'high-performance' });
// ?shots=1 (the itch-page harness only) lets a 2x frame render the 3D at 2x too; players keep the 1.5 cap
renderer.setPixelRatio(Math.min(/[?&]shots=1\b/.test(location.search) ? 2 : 1.5, window.devicePixelRatio || 1));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 400);

const S = { state: 'TITLE', heroIdx: 0, t: 0, overT: 0, table: [], keys: new Set(), mouseDX: 0, mouseDY: 0, fireHeld: false, rmb: false, burstEdge: false, game: null, view: null, best: null, attractT: 0, rebuilding: false, briefI: 0, briefBack: 'TITLE',
  // the journey: the tablet this run is bound to (null = unbound: nothing has been kept), and the shelf screen
  slot: null, slotSigil: null, volatile: false, keepDirty: false, keepAt: 0, canRise: false, filesI: 0, filesArm: false, filesBack: 'TITLE', shelfRows: [] };
const bootEl = $('boot'), bootFill = $('boot-fill');
const meter = makeMeter({ art: 62, poly: 18, plate: 4, audio: 4, world: 12 });
let building = false;

function showBoot() {
  if (!bootEl) return;
  bootEl.classList.remove('done');
  bootEl.classList.add('indeterminate');
  bootEl.setAttribute('aria-valuenow', '0');
}
function paintBoot() {
  if (!bootEl) return;
  const f = meter.get();
  bootEl.classList.remove('indeterminate');
  if (bootFill) bootFill.style.transform = 'scaleX(' + f.toFixed(4) + ')';
  bootEl.setAttribute('aria-valuenow', String(Math.round(f * 100)));
}
function paintWorld(f) {
  if (!bootEl) return;
  const x = Math.max(0, Math.min(1, f));
  bootEl.classList.remove('indeterminate', 'done');
  if (bootFill) bootFill.style.transform = 'scaleX(' + x.toFixed(4) + ')';
  bootEl.setAttribute('aria-valuenow', String(Math.round(x * 100)));
}
function hideBoot() {
  if (!bootEl) return;
  bootEl.classList.remove('indeterminate');
  bootEl.classList.add('done');
  bootEl.setAttribute('aria-valuenow', '100');
}
function failBoot(e) { window.__AK_ERRORS++; akMark('BOOT FAIL ' + (e && e.stack || e)); console.error(e); }
const store = {
  get() { try { return JSON.parse(localStorage.getItem('ak.scores') || '[]'); } catch (e) { return []; } },
  put(list) {
    const text = JSON.stringify(list.slice(0, 10));
    try { localStorage.setItem('ak.scores', text); } catch (e) { /* private mode */ }
    // the exe also keeps the table as a file (scores.json beside the journeys): a cloud syncs files
    const d = window.dpsDesktop && window.dpsDesktop.save;
    if (d) Promise.resolve(d.put('scores.json', text)).catch(() => false);
  },
};

// ── THE JOURNEYS' STORE (journey.js makeShelf is handed this). The hi-score table above is not a journey. ──
// Web: localStorage, keys ak.journeys / ak.journey.<id> / ak.journey.bak.<id>. itch serves every game from
// one origin, so a write may meet a full quota: it never throws, and the session keeps its own copy, so a
// kept journey still rises after a death even when the browser will not hold it past the tab.
// Exe: every write is also a file, %APPDATA%\ALTARCATION\saves\journeys.json and journey-<id>.json
// (desktop/main.cjs: .tmp, fsync, the previous file to .bak), which is what a cloud can sync.
const mem = memoryKV();
const desk = window.dpsDesktop && window.dpsDesktop.save ? window.dpsDesktop.save : null;
const fileOf = (k) => (k === KEY_INDEX ? 'journeys.json' : /^ak\.journey\.(?!bak\.)[a-z0-9._-]+$/.test(k) ? 'journey-' + k.slice(11) + '.json' : null);
const puts = new Set();
const journeyKV = {
  get(k) { if (mem.map.has(k)) return mem.get(k); try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) {
    mem.set(k, v);
    let stored = true;
    try { localStorage.setItem(k, v); } catch (e) { stored = false; }
    const f = desk && fileOf(k);
    if (f) { const p = Promise.resolve(desk.put(f, v)).catch(() => false); puts.add(p); p.then(() => puts.delete(p)); stored = true; }
    return stored;
  },
  del(k) {
    mem.del(k);
    try { localStorage.removeItem(k); } catch (e) { /* blocked: the session copy is gone, which is what the shelf reads */ }
    const f = desk && fileOf(k);
    if (f) Promise.resolve(desk.del(f)).catch(() => false);
    return true;
  },
};
const shelf = makeShelf(journeyKV);
const alive = () => !!(S.game && S.game.player.hp > 0 && !S.game.over);
// the exe at boot: a journey file that is newer than the browser's copy (or that the browser never had)
// is taken onto the shelf, and a journey the files never had is written out
async function hydrateShelf() {
  if (!desk) return;
  try {
    // the hi-score table: a browser that has forgotten it takes the file's
    if (!S.table.length) {
      const sc = await desk.get('scores.json');
      for (const t of [sc && sc.main, sc && sc.bak]) { try { const a = JSON.parse(t); if (Array.isArray(a) && a.length) { S.table = a.filter((r) => r && Array.isArray(r.sigil) && Number.isFinite(r.score)).slice(0, 10); S.best = S.table[0] || null; break; } } catch (e) { /* the .bak next */ } }
    }
    const idx = await desk.get('journeys.json');
    let rows = [];
    for (const t of [idx && idx.main, idx && idx.bak]) { try { const a = JSON.parse(t); if (Array.isArray(a)) { rows = a; break; } } catch (e) { /* the .bak next */ } }
    for (const r of rows) {
      const id = slotId(r && r.sigil);
      if (!id) continue;
      const f = await desk.get('journey-' + id + '.json');
      const snap = unpack(f && f.main) || unpack(f && f.bak), local = shelf.read(id);
      if (snap && (!local || String(snap.savedAt) > String(local.savedAt))) shelf.write(snap);
    }
    for (const r of shelf.rows()) if (!rows.some((q) => slotId(q && q.sigil) === r.id)) { const s = shelf.read(r.id); if (s) shelf.write(s); }
  } catch (e) { akMark('shelf hydrate ' + (e && e.message)); }
}
// Write the run to its tablet. create = the three sigils of a first keep. The game hands over nothing
// while the hoplite is down (campaignSnap is null), so a death can never be what the tablet holds.
function writeJourney(create) {
  const raw = S.game && S.world ? S.game.campaignSnap() : null;
  if (!raw) return 'dead';
  const res = shelf.write(pack(raw, { version: VERSION, seed: S.world.seed, sigil: create || S.slotSigil, savedAt: new Date().toISOString() }), !!create);
  if (res === 'ok' || res === 'volatile') { S.volatile = res === 'volatile'; S.keepDirty = false; S.keepAt = performance.now(); }
  return res;
}
// the game calls this at a rebus solved, a door or a ring crossed (a checkpoint), a work first stood in,
// a new stage of the copper errand, and the win. Silent, and never every frame: the loop writes it.
function keeper(why) {
  if (!S.slot) return;
  if (why === 'won') { writeJourney(); return; }
  S.keepDirty = true;
}

async function boot() {
  showBoot();
  const [poly, plate] = await Promise.all([
    loadPolyglot((f) => { meter.set('poly', f); paintBoot(); }),
    loadPlate((f) => { meter.set('plate', f); paintBoot(); }),
    loadArt((f) => { meter.set('art', f); paintBoot(); }),
    loadStlModels(),
  ]);
  S.plate = plate;
  S.poly = poly;
  S.kernel = poly.kernel;
  S.sfx = makeSfx(new URL('../assets/sfx/', import.meta.url).href);
  S.voice = makeVoice(new URL('../assets/audio/voice/', import.meta.url).href);
  await Promise.all([S.sfx.load(), S.voice.load()]);
  meter.set('audio', 1); paintBoot();
  S.lyre = poly.lyreFactory();
  S.hud = makeHud(overlay, S.lyre);
  S.hud.onPluck = () => { if (S.state === 'TITLE') S.sfx.play('lyre_pluck', { gain: 0.25 }); };
  S.table = store.get();
  S.best = S.table[0] || null;
  await hydrateShelf();
  await newWorld(Number(params.get('seed')) || 404);
  resize();
  window.addEventListener('resize', resize);
  akMark('boot complete');
  hideBoot();
  S.ready = true;
  requestAnimationFrame(loop);
}

// A world that is being replaced gives back what it held on the graphics card. Only the geometries used
// to be released; every raise left its lock faces, medallions, sigil discs, materials and the sun's shadow
// map behind (measured: 351 textures at boot, 426 after four raises). A journey raises a world on every
// rise, so it matters now. Only the pictures a world paints for itself are released (canvas textures: a
// lock's face, a medallion, a sigil disc, the sky). The art's own photographs (the wall atlases, the
// cut-outs) stay on the card: releasing those too was tried and measured, and every raise then hitched
// for seconds as each wall was uploaded again the first time it was seen.
function releaseScene(scene) {
  const mats = new Set(), texs = new Set();
  scene.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) for (const m of Array.isArray(o.material) ? o.material : [o.material]) mats.add(m);
    if (o.isLight && o.shadow && o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; }
  });
  for (const m of mats) {
    for (const k of Object.keys(m)) { const v = m[k]; if (v && v.isTexture && v.isCanvasTexture) texs.add(v); }
    m.dispose();
  }
  for (const t of texs) t.dispose();
  renderer.renderLists.dispose();
}
async function newWorld(seed) {
  S.rebuilding = true;
  try {
    if (S.view) releaseScene(S.view.scene);
    if (S.aspis) { S.aspis.dispose(); S.aspis = null; }
    S.view = null;
    S.game = null;
    S.world = makeWorld(seed);
    S.world.seed = seed;
    if (S.plate) raiseFromPlate(S.world, S.plate);   // the drawing is the structure
    const onRow = (f) => { if (!S.ready) { meter.set('world', f); paintBoot(); } else paintWorld(f); };
    S.view = await buildScene(S.world, renderer, onRow);
    applyLook(S.view, art.look);
    S.game = makeGame({ world: S.world, view: S.view, kernel: S.kernel, sfx: S.sfx, voice: S.voice, camera });
    S.game.keep = keeper;
    S.game.setLook(art.look);
    S.world.pristine = true;
    if (!S.ready) { meter.set('world', 1); paintBoot(); }
  } finally {
    S.rebuilding = false;
  }
}

function resize() {
  const w = gameEl.clientWidth, h = gameEl.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  S.hud && S.hud.resize();
}

// ── input: the glass keeps the keys while the match is on (house standing section) ──
const SWALLOW = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End', 'Tab', 'Backspace']);
window.addEventListener('keydown', (e) => {
  if (e.target && e.target.tagName === 'INPUT') return;
  unlockAll();
  if (SWALLOW.has(e.code) || (e.altKey && !e.ctrlKey)) e.preventDefault();
  if (e.repeat) return;
  S.keys.add(e.code);
  onKey(e.code);
});
window.addEventListener('keyup', (e) => S.keys.delete(e.code));
gameEl.addEventListener('contextmenu', (e) => e.preventDefault());
gameEl.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (S.state === 'PLAY') cycleWeapon(Math.sign(e.deltaY));
  else if (onCountPage()) setCountTongue((S.countTongue | 0) + Math.sign(e.deltaY), true);
}, { passive: false });
let countDrag = null;
gameEl.addEventListener('mousedown', (e) => {
  unlockAll();
  if (e.button === 1) e.preventDefault();
  if (S.state === 'PLAY') {
    if (document.pointerLockElement !== gameEl) { gameEl.requestPointerLock && gameEl.requestPointerLock(); return; }   // the click that takes focus does not fire
    if (e.button === 0) S.fireHeld = true;
    if (e.button === 2) S.rmb = true;
  } else {
    const r = gameEl.getBoundingClientRect(), lx = e.clientX - r.left, ly = e.clientY - r.top;
    if (onCountPage() && e.button === 0 && S.hud.countNameHit && S.hud.countNameHit(lx, ly)) { flipCountNames(); return; }
    if (onCountPage() && e.button === 0 && S.hud.countHit) {
      const slot = S.hud.countHit(lx, ly);
      if (slot != null) { setCountTongue(slot, true); countDrag = { x: e.clientX, t: slot }; return; }
    }
    // a click's height picks the abacus row, and the count is said again from that row
    if (onCountPage() && e.button === 0 && S.hud.countRowHit) {
      const row = S.hud.countRowHit(lx, ly);
      if (row != null) { S.sfx.play('switch'); startCount(row); return; }
    }
    if (S.state === 'PAUSE' && e.button === 0 && S.hud.pauseHit) {
      const k = S.hud.pauseHit(lx, ly);
      if (k === 't') { onKey('KeyT'); return; }
      if (k === 'x') { onKey('KeyX'); return; }
      if (k === 'z') { onKey('KeyZ'); return; }
    }
    if (inRunDeck() && S.hud.deckHit) {
      const hit = S.hud.deckHit(lx, ly);
      if (hit != null) { runDeckGo(hit); return; }
    }
    if (inDeck() && S.ready && !building) {
      // a dot under the pages goes straight to its page; anywhere else on the title starts, as it always did
      const hit = S.hud.deckHit && S.hud.deckHit(lx, ly);
      if (hit != null && (S.world && S.world.pristine)) deckGo(hit);
      else if (S.state === 'TITLE') start().catch(failBoot);
    }
  }
});
window.addEventListener('mouseup', (e) => { if (e.button === 0) { S.fireHeld = false; countDrag = null; } if (e.button === 2) S.rmb = false; });
window.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement === gameEl) { S.mouseDX += e.movementX; S.mouseDY += e.movementY; }
  if (countDrag && S.hud.countSlider) {
    const step = S.hud.countSlider.w / TONGUES.length;
    setCountTongue(tongueIndex(countDrag.t, Math.round((e.clientX - countDrag.x) / step), TONGUES.length), false);
  }
});
// range sliders eat arrow keys: keep them out of the game's way (Faithful or Fickle v12.24 note)
for (const el of document.querySelectorAll('#music-controls input')) {
  el.addEventListener('keydown', (e) => e.stopPropagation()); el.addEventListener('pointerup', () => { el.blur(); gameEl.focus(); });
}

function unlockAll() { unlock(); if (window.AltarMusic && window.AltarMusic.resumeCurrent) window.AltarMusic.resumeCurrent(); }
function cycleWeapon(d) { const P = S.game.player, n = WEAPONS.length; for (let i = 1; i <= n; i++) { const w = (P.weapon + d * i + n * 2) % n; if (P.owned[w]) { P.weapon = w; S.sfx.play('switch'); return; } } }

function onKey(code) {
  const st = S.state;
  // itch focuses the iframe with a click while the slabs are still loading. That click must not build the world.
  if (!S.ready && st === 'TITLE') return;
  if (S.rebuilding || building) return;
  // THE SPLASH DECK (Douglas's standing scheme, as in Rider of the Nine Planes): X forward, Z back, round through the title
  // X/Z walk the splash dots. From a run the row is every lesson plus the title (the page the set was missing).
  if ((code === 'KeyX' || code === 'KeyZ') && (inDeck() || inRunDeck())) {
    const dir = code === 'KeyX' ? 1 : -1;
    if (inRunDeck()) { runDeckGo(runDeckIndex() + dir); return; }
    if (st === 'TABLE' && !(S.world && S.world.pristine)) { toTitle().catch(failBoot); return; }   // after a run: the title first
    deckGo(deckIndex() + dir); return;
  }
  if (code === 'KeyV' && (st === 'PLAY' || st === 'TITLE')) { const look = (art.look + 1) % 3; S.game.setLook(look); applyLook(S.view, look); S.sfx.play('page_turn'); return; }
  // T opens the briefing deck from the title and from a run. On the pause menu T is the title, as in Riders,
  // so it is not handled here.
  if (code === 'KeyT' && (st === 'TITLE' || st === 'PLAY')) {
    S.briefBack = st; S.briefI = 0; S.state = 'BRIEF';
    document.exitPointerLock && document.exitPointerLock();
    speakPage(0);
    return;
  }
  if (st === 'BRIEF') {
    if (code === 'Escape' || code === 'KeyT') { stopCount(); S.state = S.briefBack || 'TITLE'; return; }
    if (onCountPage() && (code === 'Comma' || code === 'BracketLeft')) { setCountTongue((S.countTongue | 0) - 1, true); return; }
    if (onCountPage() && (code === 'Period' || code === 'BracketRight')) { setCountTongue((S.countTongue | 0) + 1, true); return; }
    if (onCountPage() && code === 'KeyN') { flipCountNames(); return; }
    const dir = (code === 'ArrowRight' || code === 'ArrowDown' || code === 'Space') ? 1 : (code === 'ArrowLeft' || code === 'ArrowUp') ? -1 : 0;
    if (!dir) return;
    // opened from a run: the arrows use the same ring as X/Z, and one stop is the title
    if (inRunDeck()) { runDeckGo(runDeckIndex() + dir); return; }
    const turn = briefTurn(S.briefI, dir, BRIEF.length);
    S.briefI = turn.i;
    if (turn.speak) speakPage(turn.i);
    return;
  }
  if (st === 'FILES') { filesKey(code); return; }
  if (st === 'NAMING') { namingKey(code); return; }
  if (st === 'TITLE') {
    // J: the shelf of kept journeys. It never starts a run; Space still starts one that is bound to nothing.
    if (code === 'KeyJ') { openShelf('TITLE'); return; }
    // v0.95: the four heroes (arcade.js HEROES), chosen by picture: left/right or 1-4, the narrator names each
    const pick = code === 'ArrowLeft' ? (S.heroIdx + 3) % 4 : code === 'ArrowRight' ? (S.heroIdx + 1) % 4 : /^Digit[1-4]$/.test(code) ? Number(code.slice(5)) - 1 : null;
    if (pick !== null) { S.heroIdx = pick; S.hud.heroIdx = pick; S.t = Math.min(S.t, 4); S.sfx.play('switch'); unlock(); S.voice.event('hero_' + ['heracles', 'penthesilea', 'medea', 'atalanta'][pick], 3); return; }
    if (code === 'ArrowUp' || code === 'ArrowDown') { S.contest = !S.contest; S.hud.contest = S.contest; S.sfx.play('switch'); if (S.contest) S.voice.event('contest', 2); return; }
    if (code === 'Space' || code === 'Enter') { start().catch(failBoot); return; }
  }
  if (st === 'PLAY') {
    if (code === 'Escape' || code === 'KeyP') { S.state = 'PAUSE'; document.exitPointerLock && document.exitPointerLock(); S.sfx.play('pause'); return; }
    if (code === 'KeyK') { S.state = 'CHRONICLE'; document.exitPointerLock && document.exitPointerLock(); S.sfx.play('page_turn'); return; }
    if (code === 'KeyH') { S.game.echoHint && S.game.echoHint(); return; }
    if (code === 'Backspace') { S.voice && S.voice.skipCurrent && S.voice.skipCurrent(); return; }
    if (code === 'KeyE') S.game.use();
    if (S.game.key && /^Key[QFCX]$/.test(code)) { S.game.key(code); return; }
    // M: the wax tablet on and off; with the shield of Achilles it turns tablet -> shield -> off
    if (code === 'KeyM') {
      const P = S.game.player;
      if (!P.aspis) P.map = !P.map;
      else if (P.map) { P.map = false; P.view3d = true; } else if (P.view3d) P.view3d = false; else P.map = true;
      S.sfx.play('switch'); return;
    }
    if (code === 'KeyL') { S.game.player.lamp = S.game.player.lamp === false; S.sfx.play('switch'); return; }
    if (code === 'KeyR') { S.burstEdge = true; return; }
    // 1-8 the old eight; 9 0 - = the club, the himantes, the kerykeion and the akon (v1.50)
    const wk = /^Digit[1-9]$/.test(code) ? Number(code.slice(5)) - 1 : ({ Digit0: 9, Minus: 10, Equal: 11 })[code];
    if (wk != null && wk < WEAPONS.length) { if (S.game.player.owned[wk]) { S.game.player.weapon = wk; S.sfx.play('switch'); } }
    return;
  }
  if (st === 'CHRONICLE') {
    if (code === 'Escape' || code === 'KeyK' || code === 'Space') { S.state = 'PLAY'; S.sfx.play('page_turn'); }
    return;
  }
  if (st === 'PAUSE') {
    if (code === 'Escape' || code === 'KeyP' || code === 'Space') { S.state = 'PLAY'; S.sfx.play('pause'); }
    // Riders: Escape pauses, T on the pause menu is the title, J is the journey.
    // The deck T used to open from here is X (first page) and Z (last page), and that ring includes the title.
    else if (code === 'KeyT') { stopCount(); quitKeep(); toTitle().catch(failBoot); }
    else if (code === 'KeyJ') pauseKeep();
    else if (code === 'KeyX') openRunDeck(0);
    else if (code === 'KeyZ') openRunDeck(BRIEF.length - 1);
    return;
  }
  if (st === 'ENTRY') {
    const H = S.hud;
    pickSigil(code);
    if (H.sigil.length === 3) {
      // far: how far this run got (its deepest stratum, and the work it ended in), drawn beside its abacus
      S.table.push({ sigil: H.sigil.slice(), score: S.game.player.score, won: S.game.won, v: VERSION, far: S.game.far ? S.game.far() : null });
      S.table.sort((a, b) => b.score - a.score); store.put(S.table); S.best = S.table[0];
      S.state = 'TABLE'; S.t = 0;
    }
    return;
  }
  if (st === 'OVER') {
    // the fall: J rises at the last living keep, and the file stays where it is whichever key is pressed.
    // the win: Space goes on to the three pictures (it used to skip them and go to the title).
    if (code === 'KeyJ' && S.canRise) { takeUp(S.slot, 'rise').catch(failBoot); return; }
    if (code === 'Space' || code === 'Enter') {
      if (S.game.won) { if (S.t > 2.5) { S.state = 'ENTRY'; S.t = 0; S.hud.sigil = []; S.hud.cursor = 0; } }
      else if (S.t > 1) toTitle().catch(failBoot);
    }
    return;
  }
  if (st === 'TABLE') { if (code === 'Space' && S.t > 1) toTitle().catch(failBoot); }
}

// ── THE SPLASH DECK ── Douglas's standing scheme (Rider of the Nine Planes): on the splash side of the game X steps
// forward through the pages and Z steps back, both wrapping round through the title; a row of dots shows where you
// are, and a click on a dot goes straight there. The pages: the title, the hall of the best (only once there is a
// score in it: a page not yet earned is absent, not empty), then each page of the brief, each said by the narrator.
// A page reached by hand is held (30 s) rather than hurried on by the attract clock.
function visibleDeck() { return ['TITLE', ...(S.table.length ? ['TABLE'] : []), ...BRIEF.map((_, i) => 'BRIEF:' + i)]; }
function inDeck() { return S.state === 'TITLE' || S.state === 'TABLE' || (S.state === 'BRIEF' && S.briefBack === 'TITLE'); }
function deckIndex() {
  const d = visibleDeck(), id = S.state === 'TABLE' ? 'TABLE' : S.state === 'BRIEF' ? 'BRIEF:' + (S.briefI | 0) : 'TITLE';
  return Math.max(0, d.indexOf(id));
}
function deckGo(i) {
  const d = visibleDeck(), n = d.length, id = d[((i % n) + n) % n];
  S.sfx.play('page_turn'); S.deckHold = true; S.t = 0;
  if (id === 'TITLE') { stopCount(); S.state = 'TITLE'; return; }
  if (id === 'TABLE') { stopCount(); S.state = 'TABLE'; S.fromAttract = true; return; }
  S.state = 'BRIEF'; S.briefBack = 'TITLE'; S.briefI = Number(id.slice(6));
  speakPage(S.briefI);
}
// From a run the splash set is every lesson and, at the front of the row, the title. The first dot keeps
// its ring. Stepping or clicking onto it keeps the journey and returns to the title.
function runDeck() { return ['TITLE', ...BRIEF.map((_, i) => 'BRIEF:' + i)]; }
function inRunDeck() { return S.state === 'BRIEF' && S.briefBack && S.briefBack !== 'TITLE'; }
function runDeckIndex() {
  const i = runDeck().indexOf('BRIEF:' + (S.briefI | 0));
  return i < 0 ? 1 : i;
}
function openRunDeck(page) {
  S.briefBack = 'PAUSE';
  S.briefI = Math.max(0, Math.min(BRIEF.length - 1, page | 0));
  S.state = 'BRIEF';
  document.exitPointerLock && document.exitPointerLock();
  S.sfx.play('page_turn');
  speakPage(S.briefI);
}
function runDeckGo(i) {
  const d = runDeck(), n = d.length, id = d[((i % n) + n) % n];
  S.sfx.play('page_turn'); S.t = 0;
  if (id === 'TITLE') { stopCount(); quitKeep(); toTitle().catch(failBoot); return; }
  S.state = 'BRIEF';
  S.briefI = Number(id.slice(6));
  speakPage(S.briefI);
}

function onCountPage() {
  return S.state === 'BRIEF' && BRIEF[S.briefI | 0] && BRIEF[S.briefI | 0].id === 'count';
}
function speakPage(i) {
  const page = BRIEF[i];
  if (page && page.id === 'count') startCount();
  else { stopCount(); if (S.voice && page) S.voice.focus(page.voice); }
}
let countToken = 0;
function stopCount() {
  countToken++;
  S.countLit = null;
  if (S.voice) S.voice.quiet();
}
function setCountTongue(t, force) {
  const i = tongueIndex(t, 0, TONGUES.length);
  if (!force && i === (S.countTongue | 0)) return;
  S.countTongue = i;
  if (onCountPage()) startCount();
}
// THE NAME SWITCH (Douglas, 2026-11-06): each row's programming language is named before its digits, in the
// count's own tongue or in English. N or a click on the switch flips it; the count starts again from the top.
// Kept in this browser only (a viewer's convenience); the page works without it.
S.countNames = (() => { try { return localStorage.getItem('ak.lcName') === NAME_EN ? NAME_EN : NAME_SAME; } catch (e) { return NAME_SAME; } })();
function flipCountNames() {
  S.countNames = S.countNames === NAME_EN ? NAME_SAME : NAME_EN;
  try { localStorage.setItem('ak.lcName', S.countNames); } catch (e) { /* private window: the switch still works */ }
  if (S.sfx) S.sfx.play('switch');
  if (onCountPage()) startCount();
}
function startCount(fromRow) {
  const token = ++countToken;
  const rows = countRows(LINECOUNT);
  const tongue = TONGUES[tongueIndex(S.countTongue | 0, 0, TONGUES.length)];
  if (S.voice) S.voice.quiet();
  let row = Math.max(0, fromRow | 0);
  if (row >= rows.length) row = 0;
  const lit = (r, place, naming) => { S.countLit = { tongue: S.countTongue | 0, row: r, place, naming: !!naming, names: S.countNames }; };
  const nextRow = () => {
    if (token !== countToken || !onCountPage()) return;
    if (row >= rows.length) {
      lit(-1, -1);
      if (S.voice) S.voice.beadHold = false;
      return;
    }
    const places = placesOf(rows[row].n);
    let p = 0;
    const nextPlace = () => {
      if (token !== countToken || !onCountPage()) return;
      if (p >= places.length) { row++; nextRow(); return; }
      const pl = places[p++];
      lit(row, pl.place);
      const play = S.voice ? S.voice.bead('lc/' + tongue.id + '/' + pl.place + '_' + pl.digit) : Promise.resolve(0.35);
      play.then((dur) => { if (token !== countToken) return; setTimeout(nextPlace, Math.max(60, (dur || 0.35) * 1000)); });
    };
    // the row's name first: its frame lights, no rod does; then a breath, then the rods
    lit(row, -1, true);
    const who = nameTongue(S.countNames, tongue.id);
    const named = S.voice && rows[row].key ? S.voice.bead('lc/' + who + '/n_' + rows[row].key) : Promise.resolve(0);
    named.then((dur) => { if (token !== countToken) return; setTimeout(nextPlace, Math.max(60, (dur || 0) * 1000 + 220)); });
  };
  nextRow();
}

// the three-picture name, shared by the hi-score entry and the journey's naming
function pickSigil(code) {
  const H = S.hud, n = SIGILS.length;
  if (code === 'ArrowLeft' || code === 'KeyA') H.cursor = (H.cursor + n - 1) % n;
  if (code === 'ArrowRight' || code === 'KeyD') H.cursor = (H.cursor + 1) % n;
  if (code === 'Backspace') H.sigil.pop();
  if ((code === 'Space' || code === 'KeyE' || code === 'Enter') && H.sigil.length < 3) { H.sigil.push(SIGILS[H.cursor]); S.sfx.play('chime'); }
}

// ── THE JOURNEY: three acts that are never merged (docs/JOURNEY_SCHEME.md) ──
// 1. Title J opens the shelf. 2. Pause J keeps the run you are in. 3. A death never deletes a kept journey.
function openShelf(back) {
  S.filesBack = back; S.filesI = 0; S.filesArm = false; S.shelfRows = shelf.list();
  S.state = 'FILES';
  document.exitPointerLock && document.exitPointerLock();
  S.sfx.play('page_turn');
  // from the pause the shelf is full and the run wants a place: the only act there is to break a tablet
  S.voice.event(back === 'PAUSE' ? 'jny_full' : 'jny_shelf', 3);
}
function filesKey(code) {
  const rows = S.shelfRows, n = rows.length + 1, row = rows[S.filesI] || null, fromPause = S.filesBack === 'PAUSE';
  const use = code === 'KeyE' || code === 'Space' || code === 'Enter';
  if (S.filesArm) {
    // armed: E again breaks it. A second X, or any other key, disarms (and that key does nothing else).
    S.filesArm = false;
    if (use && row) {
      shelf.erase(row.id); S.shelfRows = shelf.list();
      S.sfx.play('crash'); S.voice.event('jny_erased', 3);
      if (fromPause) openNaming();
    } else S.sfx.play('switch');
    return;
  }
  if (code === 'Escape') { S.state = S.filesBack; S.t = 0; S.sfx.play('switch'); return; }
  const up = code === 'ArrowUp' || code === 'KeyW', down = code === 'ArrowDown' || code === 'KeyS';
  if (up || down) {
    S.filesI = (S.filesI + (up ? n - 1 : 1)) % n; S.sfx.play('switch');
    // one line per arrival, and only when the ring has moved onto a tablet
    if (!fromPause && S.filesI < rows.length) S.voice.event(rows[S.filesI] ? 'jny_held' : 'jny_empty', 2);
    return;
  }
  if (code === 'KeyX') {
    if (row) { S.filesArm = true; S.sfx.play('buzz'); S.voice.event('jny_arm', 3); } else S.sfx.play('nope');
    return;
  }
  if (use) {
    if (S.filesI === rows.length) { S.state = S.filesBack; S.t = 0; S.sfx.play('switch'); return; }
    // a blank tablet does nothing here (a journey is named from the pause, once there is a run to keep)
    if (!row || fromPause) { S.sfx.play('nope'); return; }
    takeUp(row.id, 'resume').catch(failBoot);
  }
}
function openNaming() {
  S.state = 'NAMING'; S.hud.sigil = []; S.hud.cursor = 0;
  S.sfx.play('page_turn'); S.voice.event('jny_name', 3);
}
function namingKey(code) {
  const H = S.hud;
  // backing out returns to the paused run: not to the shelf, not to the title
  if (code === 'Escape') { H.sigil = []; S.state = 'PAUSE'; S.sfx.play('switch'); return; }
  pickSigil(code);
  if (H.sigil.length < 3) return;
  const sig = H.sigil.slice(), res = writeJourney(sig);
  H.sigil = [];
  if (res === 'ok' || res === 'volatile') { S.slot = slotId(sig); S.slotSigil = sig; S.state = 'PAUSE'; S.sfx.play('solved'); S.voice.event('jny_kept', 3); }
  else if (res === 'taken') { S.sfx.play('buzz'); S.voice.event('jny_taken', 3); }
  else if (res === 'full') openShelf('PAUSE');
  else { S.state = 'PAUSE'; S.sfx.play('buzz'); }
}
function pauseKeep() {
  if (!alive()) { S.sfx.play('nope'); return; }
  if (S.slot) {
    // already bound: write again, say so once, stay paused. The shelf does not open.
    const res = writeJourney();
    if (res === 'ok' || res === 'volatile') { S.sfx.play('chime'); S.voice.event('jny_again', 3); } else S.sfx.play('buzz');
    return;
  }
  if (shelf.full()) { openShelf('PAUSE'); return; }
  openNaming();
}
// Take a kept journey up: raise the world from the tablet's own seed, then lay the tablet over it.
// how = 'resume' (from the shelf) or 'rise' (J on the fallen screen).
async function takeUp(id, how) {
  if (building || !S.ready) return;
  const snap = shelf.read(id);
  if (!snap) { S.sfx.play('buzz'); S.voice.event('jny_broken', 3); return; }
  building = true;
  try {
    showBoot();
    await newWorld(snap.seed);
    hideBoot();
    if (!S.game || S.world.seed !== snap.seed || !S.game.applySnap(snap)) {
      // the tablet is not this world's. The world just raised is untouched, and it is NOT passed off as the journey.
      S.slot = null; S.slotSigil = null; S.state = 'TITLE'; S.t = 0;
      S.sfx.play('buzz'); S.voice.event('jny_broken', 3);
      return;
    }
    S.world.pristine = false;
    S.slot = id; S.slotSigil = snap.sigil.slice(); S.volatile = false; S.keepDirty = false; S.keepAt = performance.now(); S.canRise = false;
    S.heroIdx = Math.max(0, HEROES.findIndex((h) => h.id === snap.player.hero)); S.hud.heroIdx = S.heroIdx;
    // rising from a fall: the strength of the keep and never less than a third of an amphora, and all three
    // laurels again (Douglas, 2026-11-05: otherwise a long journey is kept at one laurel for good)
    if (how === 'rise') { S.game.player.hp = Math.max(S.game.player.hp, 35); S.game.player.lives = 3; }
    S.state = 'PLAY'; S.t = 0;
    gameEl.focus();
    S.sfx.play('start');
    S.voice.hush();
    S.voice.event(how === 'rise' ? 'jny_rise' : 'jny_resume', 3);
    S.game.events.push({ t: 50, fn: function frogs() { if (S.game.lastRing === 0) S.voice.event('ambient_frogs', 0); S.game.events.push({ t: S.game.t + 40, fn: frogs }); } });
  } finally {
    building = false;
  }
}

function parkAtStart() {
  const P = S.game.player, st = S.world.start;
  P.x = st.x; P.y = st.y; P.a = st.angle; P.pitch = 0; P.vx = 0; P.vy = 0; P.slide = 0;
}
async function start() {
  if (!S.ready || S.state !== 'TITLE' || building) return;
  building = true;
  try {
    const seed = Number(params.get('seed')) || 404;
    // the attract only walks the player. The doors, the creatures and the seed are still the boot world.
    if (!(S.world && S.world.pristine && S.world.seed === seed && S.game)) {
      showBoot();
      await newWorld(seed);
      hideBoot();
    } else { restoreReel(); parkAtStart(); }
    if (!S.game || !S.world) return;
    S.world.pristine = false;
    // a new run is bound to nothing. It becomes a journey when pause J keeps it.
    S.slot = null; S.slotSigil = null; S.volatile = false; S.keepDirty = false; S.canRise = false;
    S.game.setHero(S.heroIdx || 0);
    S.game.contest = !!S.contest;
    if (S.contest && S.game.arcade) {
      const c = S.game.arcade.clocks.find((q) => q.work === 'hades') || S.game.arcade.clocks[0];
      if (c) { S.game.player.x = c.x + 1.2; S.game.player.y = c.y; S.game.player.a = 0; }
    }
    S.state = 'PLAY'; S.t = 0;
    gameEl.focus();
    S.sfx.play('start');
    // v2.00 CHOROS progressive disclosure: crisp 2-beat launch (Welcome + Goal), while tut_* lessons trigger
    // just-in-time on first approach to foes, doors, people, medallions, and arms (or on demand via [H]!).
    S.voice.sequence(['game_start', 'jny_goal']);
    // the frogs of the Alpheios, now and then, while on the Altis. A knock, so
    // they wait until the lesson has finished, then they may sit under the cries.
    S.game.events.push({ t: 50, fn: function frogs() { if (S.game.lastRing === 0) S.voice.event('ambient_frogs', 0); S.game.events.push({ t: S.game.t + 40, fn: frogs }); } });
  } finally {
    building = false;
  }
}
async function toTitle() {
  // the oracle can hand back a different seed, so this raise is a real second wait
  if (building) return;
  building = true;
  S.state = 'TITLE'; S.t = 0; S.hud.sigil = [];
  S.attractT = 0; S.beat = null; S.reelList = null; S.reelSnap = null; S.reelSalt = 0;
  // the title holds no run. A kept journey stays on its tablet; nothing here deletes it.
  S.slot = null; S.slotSigil = null; S.canRise = false; S.keepDirty = false;
  S.voice.hush();
  try {
    showBoot();
    await newWorld(Number(impl.oracle) || Number(ORACLE));
    hideBoot();
  } finally {
    building = false;
  }
}

// the attract flythrough: Nineveh's gallery, the north gate, the Pergamon walkway, the stair, the temple
// the attract flythrough (v0.80): down each ring's road in turn, from the deep past (Göbekli Tepe) to Olympia
const PATH = []; { const d = RINGS[5].d1 - 1.5; PATH.push([C - d, C - d], [C + d, C - d], [C + d, C + d], [C - d, C + d], [C - d, C - d]); }   // the outer ring's road: no wall in the way
const GLIDE = (RINGS[5].d1 - 1.5) * 2 * 0.055;   // cells per second, the opening road's own pace
function takeReelSnap() {
  if (S.reelSnap || !S.game) return;
  const G = S.game, P = G.player, A = G.arcade;
  const colors = [];
  for (const a of G.actors) {
    const g = a.body && a.body.grp;
    if (!g) continue;
    g.traverse((m) => { if (m.material && m.material.color) colors.push([m.material, m.material.color.getHex()]); });
  }
  S.reelSnap = {
    t: G.t, nextOmen: G.nextOmen, omen: G.omen, events: G.events.slice(),
    lives: P.lives, score: P.score, hp: P.hp, ammo: { ...P.ammo },
    medals: [...G.medals], visited: [...G.visited], deeds: [...G.deeds],
    lastRing: G.lastRing, lastWork: G.lastWork,
    actors: G.actors.map((a) => ({ x: a.x, y: a.y, a: a.a, hp: a.hp, dead: a.dead, st: a.st, fold: a.fold, hinge: a.body && a.body.hinge ? a.body.hinge.rotation.x : 0 })),
    items: G.items.map((it) => it.taken),
    doors: (S.view && S.view.doors ? S.view.doors : []).map((d) => ({ open: d.open, want: d.want })),
    colors,
    jars: A ? A.jars.map((j) => j.opened) : null,
    boxes: A ? A.boxes.map((b) => b.open) : null,
  };
}
function restoreReel() {
  const s = S.reelSnap;
  if (!s || !S.game) return;
  const G = S.game, P = G.player, A = G.arcade;
  G.t = s.t; G.nextOmen = s.nextOmen; G.omen = s.omen; G.events = s.events.slice();
  G.over = false; G.reel = false; G.reelCut = false;
  P.lives = s.lives; P.score = s.score; P.hp = s.hp; Object.assign(P.ammo, s.ammo);
  G.medals = new Set(s.medals); G.visited = new Set(s.visited); G.deeds = new Set(s.deeds);
  G.lastRing = s.lastRing; G.lastWork = s.lastWork;
  G.actors.forEach((a, i) => {
    const b = s.actors[i]; if (!b) return;
    a.x = b.x; a.y = b.y; a.a = b.a; a.hp = b.hp; a.dead = b.dead; a.st = b.st; a.fold = b.fold; a.deadT = 0;
    if (a.body && a.body.hinge) a.body.hinge.rotation.x = b.hinge;
  });
  G.items.forEach((it, i) => { it.taken = s.items[i]; if (it.mesh) it.mesh.visible = !it.taken; });
  (S.view && S.view.doors || []).forEach((d, i) => { const b = s.doors[i]; if (b) { d.open = b.open; d.want = b.want; } });
  for (const [mat, hex] of s.colors) mat.color.setHex(hex);
  for (const a of G.actors) { const g = a.body && a.body.grp; if (g) g.traverse((m) => { if (m.userData) m.userData.grey = 0; }); }
  if (A && s.jars) A.jars.forEach((j, i) => { j.opened = s.jars[i]; });
  if (A && s.boxes) A.boxes.forEach((b, i) => { if (!s.boxes[i]) { b.open = false; if (b.lid) { b.lid.rotation.x = 0; b.lid.position.z = 0; } } });
}
function foeAhead(P) {
  for (const a of S.game.actors) {
    if (a.dead || a.friendly) continue;
    const dx = a.x - P.x, dy = a.y - P.y;
    if (dx * dx + dy * dy > 196) continue;
    let da = Math.atan2(dy, dx) - P.a;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    if (Math.abs(da) < 0.45) return true;
  }
  return false;
}
function reelChoices() {
  if (S.reelList) return S.reelList;
  const places = placesFrom(S.world).map((p) => ({ kind: 'place', ...p }));
  const halls = corridorsFrom(S.world, RINGS[5].d1 - 1.5);
  const list = [];
  const n = Math.max(places.length, halls.length);
  for (let i = 0; i < n; i++) {
    if (i < halls.length) list.push(halls[i]);
    if (i < places.length) list.push(places[i]);
  }
  S.reelList = list;
  return list;
}
function nextBeat(last) {
  S.reelSalt = (S.reelSalt | 0) + 1;
  const b = pick(reelChoices(), last, S.reelSalt * 17 + 404);
  if (!b) return null;
  if (b.kind === 'corridor') return { kind: 'corridor', id: b.id, path: b.path, t: 0 };
  return { kind: 'place', id: b.id, x: b.x, y: b.y, gx: b.gx, gy: b.gy, t: 0 };
}
function reelFrame(dt) {
  const G = S.game;
  if (!S.beat) S.beat = nextBeat(null);
  if (!S.beat) return;
  const P = G.player;
  if (S.beat.kind === 'corridor') {
    G.reel = false;
    const path = S.beat.path, n = path.length - 1;
    const i = Math.min(n - 1, Math.floor(S.beat.t));
    const seg = Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]) || 1;
    S.beat.t += dt * GLIDE / seg;
    if (S.beat.t >= n) { const id = S.beat.id; restoreReel(); S.beat = nextBeat(id); return; }
    const p = follow(path, S.beat.t);
    P.x = p.x; P.y = p.y; P.a = p.a; P.pitch = 0.04;
    G.camera(); followSun(S.view, camera.position.x, camera.position.z);
    return;
  }
  if (S.beat.dying) {
    S.beat.hold += dt;
    if (S.beat.hold > 0.9) { const id = S.beat.id; restoreReel(); S.beat = nextBeat(id); }
    G.camera(); followSun(S.view, camera.position.x, camera.position.z);
    return;
  }
  if (S.beat.t === 0) {
    restoreReel();
    takeReelSnap();
    P.x = S.beat.x; P.y = S.beat.y; P.hp = 100; P.pitch = 0; P.vx = 0; P.vy = 0; P.hx = 0; P.hy = 0;
    P.a = Math.atan2(S.beat.gy - P.y, S.beat.gx - P.x);
  }
  S.beat.t += dt;
  const input = steer(P.x, P.y, P.a, S.beat.gx, S.beat.gy, foeAhead(P));
  G.reel = true; G.reelCut = false;
  G.update(dt, { fwd: input.fwd, strafe: 0, turn: input.turn, run: false, fire: input.fire, guard: false, burst: false, mouseDX: 0, mouseDY: 0, p2On: false });
  G.reel = false;
  G.camera(); followSun(S.view, camera.position.x, camera.position.z);
  if (G.reelCut || P.hp <= 0 || S.beat.t > 18) {
    S.beat.dying = true; S.beat.hold = 0; P.hp = 0;
    if (!G.reelCut && S.sfx) S.sfx.play('death');
  }
}
function attract(dt) {
  const n = PATH.length - 1;
  if (S.attractT < n) {
    S.attractT += dt * 0.055;
    const t = Math.min(S.attractT, n - 1e-6), i = Math.floor(t), f = t - i, e = f * f * (3 - 2 * f);
    const a = PATH[i], b = PATH[i + 1];
    const x = a[0] + (b[0] - a[0]) * e, y = a[1] + (b[1] - a[1]) * e;
    const P = S.game.player;
    P.x = x; P.y = y; P.a = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.sin(S.t * 0.3) * 0.25; P.pitch = 0.05;
    S.game.camera(); followSun(S.view, camera.position.x, camera.position.z);
    return;
  }
  reelFrame(dt);
}

let last = performance.now();
function loop(now) {
  if (S.rebuilding || !S.view || !S.game) { last = now; requestAnimationFrame(loop); return; }
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  S.t += dt;
  const G = S.game;
  if (S.state === 'TITLE') {
    attract(dt);
    S.hud.stepLyre(dt);
    S.hud.drawTitle(S.best);
    S.hud.drawDeck(deckIndex(), visibleDeck().length);
    if (S.t > (S.deckHold ? 30 : 14) && S.table.length) { S.state = 'TABLE'; S.t = 0; S.fromAttract = true; S.deckHold = false; }
  } else if (S.state === 'PLAY') {
    const k = S.keys;
    const input = {
      fwd: (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0),
      strafe: (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0),
      turn: (k.has('ArrowRight') ? 1 : 0) - (k.has('ArrowLeft') ? 1 : 0),
      run: k.has('ShiftLeft') || k.has('ShiftRight'),
      fire: S.fireHeld || k.has('Space') || k.has('ControlLeft'),
      guard: k.has('KeyB') || S.rmb,
      burst: S.burstEdge,
      mouseDX: S.mouseDX, mouseDY: S.mouseDY,
    };
    {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const gp = pads && pads[0];
      const dead = (v) => (v != null && Math.abs(v) > 0.22 ? v : 0);
      const p2 = {
        fwd: (k.has('Numpad8') ? 1 : 0) - (k.has('Numpad2') ? 1 : 0) - (gp && gp.axes ? dead(gp.axes[1]) : 0),
        strafe: (k.has('Numpad6') ? 1 : 0) - (k.has('Numpad4') ? 1 : 0) + (gp && gp.axes ? dead(gp.axes[0]) : 0),
        turn: (k.has('Numpad9') ? 1 : 0) - (k.has('Numpad7') ? 1 : 0) + (gp && gp.axes ? dead(gp.axes[2] || 0) : 0),
        fire: k.has('Numpad0') || k.has('NumpadEnter') || !!(gp && gp.buttons && ((gp.buttons[7] && gp.buttons[7].pressed) || (gp.buttons[0] && gp.buttons[0].pressed))),
      };
      input.p2 = p2;
      input.p2On = !!(p2.fwd || p2.strafe || p2.turn || p2.fire);
    }
    S.burstEdge = false;
    S.mouseDX = S.mouseDY = 0;
    G.update(dt, input);
    G.camera();
    S.view.lamp.position.copy(camera.position);
    {
      const sight = G.sight;
      const cx = Math.floor(G.player.x), cy = Math.floor(G.player.y);
      const indoors = cx >= 0 && cy >= 0 && cx < N && cy < N && !S.world.sky[cy * N + cx];
      S.view.lamp.intensity = sight ? sight.intensity : (indoors ? 14 : 0);
      if (sight && S.view.scene.fog) { S.view.scene.fog.near = sight.near; S.view.scene.fog.far = sight.far; }
    }
    followSun(S.view, camera.position.x, camera.position.z);
    {
      const ecl = G.omen && G.omen.kind === 'eclipse';
      const sight = G.sight || { sun: 1, hemi: 1 };
      S.view.sun.intensity += (((ecl ? 0.25 : 2.4) * sight.sun) - S.view.sun.intensity) * Math.min(1, dt * 2);
      S.view.hemi.intensity += (((ecl ? 0.22 : 0.95) * sight.hemi) - S.view.hemi.intensity) * Math.min(1, dt * 2);
    }
    S.hud.drawPlay(G, dt);
    // the silent keep: at most one write a second and a half, and none while the hoplite is down
    if (S.keepDirty && S.slot && now - S.keepAt > 1500 && alive()) writeJourney();
    if (G.over || G.won) {
      S.state = 'OVER'; S.t = 0; S.overT = 0; document.exitPointerLock && document.exitPointerLock();
      if (G.won) S.sfx.play('fanfare');
      else if (G.player.hp <= 0) {
        // a fall. OVER writes nothing. A kept journey is still on its tablet: J takes it up.
        S.voice.hush();
        S.canRise = !!(S.slot && shelf.read(S.slot));
        S.voice.event(S.canRise ? 'jny_fallen' : S.slot ? 'jny_broken' : 'jny_unkept', 3);
      } else S.canRise = false;
    }
  } else if (S.state === 'CHRONICLE') {
    S.hud.drawPlay(G, 0); S.hud.drawChronicle(G);
  } else if (S.state === 'PAUSE') {
    S.hud.drawPlay(G, 0); S.hud.drawPause({ pr: G.progress(true), sigil: S.slotSigil, volatile: S.volatile });
  } else if (S.state === 'FILES') {
    // from the title the shelf stands alone over the flythrough (the title's own keys would show through it)
    if (S.filesBack === 'TITLE') { attract(dt); S.hud.stepLyre(dt); } else S.hud.drawPlay(G, 0);
    S.hud.drawShelf(S.shelfRows, S.filesI, S.filesArm, S.filesBack === 'PAUSE');
  } else if (S.state === 'NAMING') {
    S.hud.drawPlay(G, 0); S.hud.drawNaming();
  } else if (S.state === 'BRIEF') {
    const back = S.briefBack || 'TITLE';
    if (back === 'TITLE') { attract(dt); S.hud.stepLyre(dt); S.hud.drawTitle(S.best); }
    else { S.hud.drawPlay(G, 0); if (back === 'PAUSE') S.hud.drawPause({ pr: G.progress(true), sigil: S.slotSigil, volatile: S.volatile }); }
    S.hud.drawBrief(S.briefI | 0, onCountPage() ? { ...(S.countLit || { tongue: S.countTongue | 0, row: -1, place: -1 }), names: S.countNames } : null);
    if (back === 'TITLE') S.hud.drawDeck(deckIndex(), visibleDeck().length);
    else S.hud.drawDeck(runDeckIndex(), runDeck().length);
  } else if (S.state === 'OVER') {
    G.update(dt, { fwd: 0, strafe: 0, turn: 0 }); G.camera();
    S.hud.drawPlay(G, dt); S.hud.drawOver(G.won, S.t, { pr: G.progress(true), sigil: S.slotSigil, canRise: S.canRise });
    // the win waits for Space (and goes on by itself in the end); a fall with a kept journey waits long
    // enough for the voice and the J; a fall with nothing kept moves on as it always did
    if (S.t > (G.won ? 45 : S.canRise ? 14 : 3.2)) { S.state = 'ENTRY'; S.t = 0; S.hud.sigil = []; S.hud.cursor = 0; }
  } else if (S.state === 'ENTRY') {
    S.hud.drawEntry(G.player.score);
  } else if (S.state === 'TABLE') {
    attract(dt); S.hud.drawTable(S.table);
    if (S.world && S.world.pristine) S.hud.drawDeck(deckIndex(), visibleDeck().length);
    // from the attract the world is still the title's own: go back to it without raising another
    if (S.t > (S.deckHold ? 30 : 8)) { if (S.world && S.world.pristine) { S.state = 'TITLE'; S.t = 0; S.deckHold = false; } else toTitle().catch(failBoot); }
  }
  if (S.rebuilding || !S.view || !S.game) { requestAnimationFrame(loop); return; }
  renderEyes();
  drawShield();
  requestAnimationFrame(loop);
}

// one eye until a second hoplite joins; then the glass splits, left and right, and the first eye is put back
function renderEyes() {
  const w = gameEl.clientWidth, h = gameEl.clientHeight, q = S.state === 'PLAY' && S.game.p2;
  if (!q) {
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    renderer.render(S.view.scene, camera);
    return;
  }
  const hw = w >> 1;
  renderer.setScissorTest(true);
  camera.aspect = hw / h; camera.updateProjectionMatrix();
  renderer.setViewport(0, 0, hw, h); renderer.setScissor(0, 0, hw, h);
  S.game.camera();
  renderer.render(S.view.scene, camera);
  renderer.setViewport(hw, 0, w - hw, h); renderer.setScissor(hw, 0, w - hw, h);
  S.game.camera(q);
  renderer.render(S.view.scene, camera);
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  S.game.camera();
}

// the shield of Achilles (aspis.js): raised once per world, the first time it is looked at; drawn into the square
// hud.js frames, over the main view, while the player carries it and has turned M to it
function drawShield() {
  const G = S.game, P = G && G.player;
  if (!P || !P.aspis || !P.view3d || P.map || !['PLAY', 'PAUSE', 'OVER'].includes(S.state)) return;
  if (!S.aspis) S.aspis = makeAspis(S.world, deedSpots(S.world));
  const r = aspisRect(gameEl.clientWidth, gameEl.clientHeight, S.hud.barH ? S.hud.barH() : 0), Hc = gameEl.clientHeight;
  S.aspis.render(renderer, P.x, P.y, P.a, G.deeds || new Set(), S.t, { x: r.cx - r.r, y: Hc - (r.cy + r.r), w: r.r * 2, h: r.r * 2 });
  renderer.setViewport(0, 0, gameEl.clientWidth, Hc);
}

// the bridge: the Music System reads the phase; the three sliders below the glass set music, blows, and the narrator
window.ALTARCATION = {
  version: VERSION,
  // the shelf from the title is the splash; naming, and the shelf opened from the pause, are a paused run,
  // so the music bed does not restart as if the player had quit
  getState: () => (S.state === 'FILES' ? (S.filesBack === 'PAUSE' ? 'PAUSED' : 'SPLASH')
    : ({ TITLE: 'SPLASH', TABLE: 'SPLASH', PLAY: 'PLAYING', PAUSE: 'PAUSED', BRIEF: 'PAUSED', NAMING: 'PAUSED', OVER: 'GAMEOVER', ENTRY: 'GAMEOVER' })[S.state] || 'SPLASH'),
  setSfxVolume, setVoiceVolume, getSfxVolume, getVoiceVolume, unlock,
  reciteMusic(slot) { if (!(S.voice && S.voice.reciteSlot)) return false; S.voice.reciteSlot(slot); return true; },
  musicCue: () => (S.state === 'PLAY' && S.game && S.game.musicCue ? S.game.musicCue() : null),
  musicSpan: () => (S.game && S.game.musicSpan ? S.game.musicSpan() : 1),
  cueStarted: (slot) => { if (S.game && S.game.cueStarted) S.game.cueStarted(slot); },
  get S() { return S; }, pg,
  press(code) { onKey(code); },
  deck: () => { const r = gameEl.getBoundingClientRect(); return { i: deckIndex(), n: visibleDeck().length, state: S.state, page: visibleDeck()[deckIndex()], dots: (S.hud.deckDotsAt ? S.hud.deckDotsAt() : []).map((d) => [d.x + r.left, d.y + r.top]) }; },
  // the journey, for the probe and the exe's smoke: the shelf, the store under it, and the two verbs
  journey: { shelf, kv: journeyKV, write: writeJourney, takeUp, desk: !!desk },
  // v2.00 telemetry for harnesses and playthrough pilot
  v200: () => ({
    stl: stlStats(),
    models3d: S.game && S.game.models3d ? { placed: S.game.models3d.placed.length, catalog: S.game.models3d.catalogCount } : null,
    traps3d: S.game && S.game.traps3d ? { placed: S.game.traps3d.traps.length, catalog: S.game.traps3d.catalogCount, hostile: S.game.traps3d.hostileCount, passive: S.game.traps3d.passiveCount } : null,
    chronicle: S.game && S.game.chronicle ? S.game.chronicle() : null,
    expanded: S.game ? S.game.v2Expanded : null,
    voice: S.voice && S.voice.state ? S.voice.state() : null,
  }),
  // what the renderer is holding (three.js counts): a world raised again must not leave the last one behind
  gpu: () => ({ ...renderer.info.memory, programs: renderer.info.programs ? renderer.info.programs.length : 0, heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : 0 }),
  runSelfCheck() {
    const f = [];
    if (!S.world || S.world.entities.length < 60) f.push('world has too few entities');
    if (!S.view || S.view.meshes.length < 6) f.push('scene merged into too few meshes');
    // merged = a dozen materials per work at most (v0.80: 18 works; unmerged would be ~35,000 quads)
    if (S.view && S.view.meshes.length > 18 * 12) f.push('scene not merged: ' + S.view.meshes.length + ' meshes');
    const k = S.kernel; if (k.ray(S.world.start.x, S.world.start.y, -1, 0, 50) <= 0) f.push('kernel ray from the start returns nothing');
    if (typeof art.atlasesFor !== 'function' || typeof art.wallsFor !== 'function') f.push('art accessors');
    if (!art.walls || art.walls.some((w) => !w.length)) f.push('a ring has no wall art');
    if (!S.lyre || S.lyre.u.length < 64) f.push('lyre string missing');
    if (!impl.klepsydraLeft || impl.klepsydraLeft(0, 12) !== 1 || impl.klepsydraLeft(12, 12) !== 0) f.push('klepsydra twin');
    if (!impl.wallDrop || impl.wallDrop(0, 4) !== 0 || impl.wallDrop(10, 3) !== 3) f.push('wall-drop twin');
    if (!S.game.arcade || !S.game.arcade.clocks || !S.game.arcade.clocks.length) f.push('no klepsydra in the world');
    if (!S.game.arcade.pegasi || !S.game.arcade.pegasi.length) f.push('Pegasus was not placed');
    if (S.plate && S.world.plate.raised < S.world.plate.of) f.push('columns raised from DXF ' + S.world.plate.raised + ' / ' + S.world.plate.of);
    if (window.__AK_ERRORS) f.push('page errors: ' + window.__AK_ERRORS);
    f.push(...feelCheck());
    f.push(...arcadeCheck());
    f.push(...veilCheck());
    if (S.world) f.push(...worldCheck(S.world, K, PEOPLE));
    f.push(...meterCheck());
    f.push(...assetBankCheck());
    f.push(...aspisCheck());
    f.push(...stlSelfCheck());
    f.push(...traps3dSelfCheck());
    f.push(...chronicleSelfCheck());
    if (S.game) { const odd = playerFieldsCheck(Object.keys(S.game.player)); if (odd.length) f.push('journey: player fields neither kept nor transient: ' + odd.join(' ')); }
    // the journey: the pure half, then the live game packed, written and read back through a store of its own
    f.push(...journeyCheck());
    if (!S.game.campaignSnap || !S.game.applySnap || !S.game.progress) f.push('journey: the game has no snapshot');
    else {
      const raw = S.game.campaignSnap(), pr = S.game.progress(true);
      if (pr.total !== S.world.rebus.length + pr.works.length || pr.total < 20) f.push('journey: the gate does not count this world: ' + pr.total);
      if (raw) {
        const snap = pack(raw, { version: VERSION, seed: S.world.seed, sigil: ['lion', 'eagle', 'bull'], savedAt: 'check' }), back = unpack(encode(snap));
        if (!back || encode(back) !== encode(snap)) f.push('journey: the live game does not survive its own tablet');
        const probe = makeShelf(memoryKV());
        if (probe.write(snap, true) !== 'ok' || !probe.read('lion.eagle.bull')) f.push('journey: the live game could not be kept');
      }
    }
    const ps = getSfxVolume(), pv = getVoiceVolume();
    setSfxVolume(0.33); setVoiceVolume(0.66);
    if (Math.abs(getSfxVolume() - 0.33) > 1e-9 || Math.abs(getVoiceVolume() - 0.66) > 1e-9) f.push('narrator volume still follows the blows slider');
    setSfxVolume(0.1);
    if (Math.abs(getVoiceVolume() - 0.66) > 1e-9) f.push('the blows slider moved the narrator');
    setSfxVolume(ps); setVoiceVolume(pv);
    return f;
  },
};
// Quit. A bound run is written as the page goes (a tab closed, the exe's window closed). The exe also asks
// first (desktop/main.cjs 'ak-flush') and waits for the files, because a file write is not done when it is asked for.
const quitKeep = () => { if (S.slot && ['PLAY', 'PAUSE', 'NAMING', 'BRIEF'].includes(S.state) && alive()) writeJourney(); };
window.addEventListener('beforeunload', quitKeep);
if (desk && desk.onFlush) desk.onFlush(async () => { try { quitKeep(); await Promise.all([...puts]); } finally { desk.flushed(); } });
if (PROBE) { setSfxVolume(0); setVoiceVolume(0); }
boot().catch((e) => { window.__AK_ERRORS++; akMark('BOOT FAIL ' + (e.stack || e)); console.error(e); });
