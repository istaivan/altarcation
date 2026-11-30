#!/usr/bin/env node
/**
 * tools/record_take.mjs — Skilled Human-Grade 5-Minute (300.0 s) Playthrough Video & Complete
 * Y8 / itch.io / Game Jolt / Steam Store Art Suite Recorder for ALTARCATION v2.00
 * ("Return to Temple Gyro-Nam") — DPS Playthrough Utility v0.20 compliant.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const LIVE = path.join(ROOT, 'live');
const UTIL = 'D:/DPS Playthrough Utility';

const {
  startStaticServer, launchCdpSession, openVideoPipe, mixTracksAndMux, sweepOrphans, createCaptureWatchdog,
} = await import(pathToFileURL(path.join(UTIL, 'lib/cdp.mjs')).href);
const {
  FFMPEG, FFPROBE, videoFilespec, nextKeepForeverTake, auditVideo, formatChapterTime,
} = await import(pathToFileURL(path.join(UTIL, 'lib/video.mjs')).href);
const {
  freshSeed, parseSeed, formatSeed, deriveRunSeed, mulberry32, selectDiverse, readHistory, appendHistory,
} = await import(pathToFileURL(path.join(UTIL, 'lib/diversity.mjs')).href);
const {
  buildStoreArtSuite, auditPromoPack,
} = await import(pathToFileURL(path.join(UTIL, 'lib/storeart.mjs')).href);

const DRY = process.env.DRY === '1';
const FPS = 30;
const SLUG = 'Altarcation';
const GAME_TITLE = 'ALTARCATION: Return to Temple Gyro-Nam';
const VERSION = fs.readFileSync(path.join(LIVE, 'version.js'), 'utf8').match(/VERSION\s*=\s*'([^']+)'/)[1];

const PROMO_DIR = path.join(ROOT, 'promo', `v${VERSION}`);
const STEAM_DIR = path.join(PROMO_DIR, 'steam');
const OUT_DIR = path.join(ROOT, '_out', `storeart-v${VERSION.replace(/\./g, '_')}-${Date.now()}`);
fs.mkdirSync(PROMO_DIR, { recursive: true });
fs.mkdirSync(STEAM_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

const TAKE_N = nextKeepForeverTake(PROMO_DIR, SLUG, VERSION);
const TAKE_SEED = parseSeed(process.env.TAKE_SEED) || freshSeed();
const RUN_SEED = parseSeed(process.env.RUN_SEED) || deriveRunSeed(TAKE_SEED);
const rng = mulberry32(TAKE_SEED);
const history = readHistory(ROOT, GAME_TITLE);
const priorTracks = (history.takes || []).flatMap((t) => t.tracks || []);

// 12 curated progression waypoints summing to exactly 300.0 seconds!
const WAYPOINTS = [
  { id: 'wp01_gobekli_choros_start',      markKey: 'gobekli_choros',   work: 'gobekli',   mode: 'play',  secs: 26, echoHint: true,  weapon: 1, label: 'Ring 5 Göbekli Tepe (9500 BCE): First-Person Start, CHOROS Voice Medallion [H] & 3D Totems' },
  { id: 'wp02_knossos_minoan_traps',      markKey: 'knossos_traps',    work: 'knossos',   mode: 'play',  secs: 26, echoHint: false, weapon: 2, label: 'Ring 4 Palace of Knossos: Minoan Horns (STL), Articulated 3D Traps & Friendly Sages' },
  { id: 'wp03_nineveh_lionhunt_combat',   markKey: 'nineveh_combat',   work: 'nineveh',   mode: 'play',  secs: 26, echoHint: false, weapon: 3, label: 'Ring 3 Nineveh & Khorsabad: Lamassu Plinths (STL), Spike Grates & Lion Hunt Combat' },
  { id: 'wp04_babylon_ishtar_rebus',      markKey: 'babylon_rebus',    work: 'babylon',   mode: 'play',  secs: 26, echoHint: true,  weapon: 4, label: 'Ring 2 Babylon Ishtar Gate: Flame Braziers, Rebus Medallions & Ring Lock Progression' },
  { id: 'wp05_pergamon_three_looks',      markKey: 'pergamon_looks',   work: 'pergamon',  mode: 'looks', secs: 26, echoHint: false, weapon: 2, label: 'Ring 3 Pergamon Frieze: Live 3-Mode Visual Switch [V] (Relief -> Pop-Up Book -> Voxel)' },
  { id: 'wp06_parthenon_prism_oracle',    markKey: 'parthenon_oracle', work: 'parthenon', mode: 'play',  secs: 26, echoHint: true,  weapon: 1, label: 'Ring 1 Parthenon & Bassae: Oracle Tripod (STL), Prism Mirror Beams & Ward Rings' },
  { id: 'wp07_olympia_zeus_altis',        markKey: 'olympia_zeus',     work: 'olympia',   mode: 'play',  secs: 26, echoHint: false, weapon: 3, label: 'Ring 0 Temple of Zeus at Olympia (404 BCE): 407 DXF Columns, Braziers & Geryon Combat' },
  { id: 'wp08_realm_hades_underworld',    markKey: 'hades_realm',      work: 'hades',     mode: 'play',  secs: 24, echoHint: false, weapon: 4, label: 'West Quarter — Hades Underworld: Styx Piers, Medusa Totems & Shades Combat' },
  { id: 'wp09_realm_olympus_agon',        markKey: 'olympus_agon',     work: 'olympus',   mode: 'play',  secs: 24, echoHint: false, weapon: 2, label: 'North & South Quarters — Olympus Sky-Islands, Sun Orrery & Agon Stadium' },
  { id: 'wp10_gutthiuda_chronicle_wheel', markKey: 'chronicle_wheel',  work: 'gutthiuda', mode: 'chron', secs: 24, echoHint: true,  weapon: 1, label: 'Northwest Gutthiuda Gothic Quarter (Runestones STL) -> Eightfold Chronicle Wheel [K] (64 Seals)' },
  { id: 'wp11_title_lyre_string_pluck',   markKey: 'title_screen',     work: null,        mode: 'title', secs: 24, label: 'Title Screen (v2.00) — Live 3D Flythrough & WAT Lyre-String Pluck Copyright Wave' },
  { id: 'wp12_briefing_deck_highscores',  markKey: 'deck_briefing',    work: null,        mode: 'deck',  secs: 22, label: 'No-Text Pictographic Briefing Deck (Controls, Rebus, 18-Tongue Linecount) -> High-Score Table' },
];
const TOTAL_SECS = WAYPOINTS.reduce((a, w) => a + w.secs, 0);

console.log(`=== ALTARCATION v${VERSION} Playthrough Recorder (${DRY ? 'DRY=1 GATE' : `TAKE ${TAKE_N} · ${TOTAL_SECS}s`}) ===`);
console.log(`TAKE_SEED=${formatSeed(TAKE_SEED)}  RUN_SEED=${formatSeed(RUN_SEED)}  OUT=${OUT_DIR}`);

sweepOrphans('dps-altar-');
const { server, baseUrl } = await startStaticServer(LIVE);

const stats = {
  version: VERSION,
  takeN: TAKE_N,
  takeSeed: formatSeed(TAKE_SEED),
  runSeed: formatSeed(RUN_SEED),
  totalSecs: TOTAL_SECS,
  framesCaptured: 0,
  shotsFired: 0,
  foesHit: 0,
  worksVisited: 0,
  looksShown: 0,
  chronicleOpened: false,
  medallionShown: false,
  musicHudChecks: 0,
  musicHudVisible: 0,
  waypoints: [],
};

function runFf(args) {
  const r = spawnSync(FFMPEG, args, { encoding: 'utf8' });
  if (r.status !== 0) throw new Error('ffmpeg failed: ' + (r.stderr || '').slice(-400));
}

function probeImg(fp) {
  const r = spawnSync(FFPROBE, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'json', fp], { encoding: 'utf8' });
  const s = (JSON.parse(r.stdout || '{}').streams || [])[0] || {};
  return { w: s.width || 0, h: s.height || 0, kb: Math.round(fs.statSync(fp).size / 1024) };
}

function buildSteamSuite(out16x9, titleSec, phaseMarks) {
  const tmp = path.join(OUT_DIR, 'steam_src');
  fs.mkdirSync(tmp, { recursive: true });
  const grab = (name, sec) => {
    const out = path.join(tmp, `${name}.jpg`);
    runFf(['-y', '-ss', String(sec), '-i', out16x9, '-frames:v', '1', '-q:v', '2', out]);
    return out;
  };
  const titleImg = grab('title', titleSec);
  const picks = [
    ['01_GobekliChoros',  (phaseMarks.gobekli_choros ?? 4) + 6],
    ['02_KnossosTraps',   (phaseMarks.knossos_traps ?? 30) + 10],
    ['03_NinevehCombat',  (phaseMarks.nineveh_combat ?? 56) + 10],
    ['04_BabylonIshtar',  (phaseMarks.babylon_rebus ?? 82) + 10],
    ['05_OlympiaZeus',    (phaseMarks.olympia_zeus ?? 160) + 10],
    ['06_ChronicleWheel', (phaseMarks.chronicle_wheel ?? 232) + 18],
  ].map(([lbl, sec]) => ({ lbl, file: grab(lbl, Math.min(298, sec)) }));

  const renderFill = (src, name, w, h) => {
    const dst = path.join(STEAM_DIR, name);
    const vf = `format=rgb24,scale=${w}:${h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${w}:${h}:exact=1`;
    runFf(['-y', '-i', src, '-vf', vf, '-pix_fmt', 'yuvj444p', '-q:v', '2', dst]);
    const p = probeImg(dst);
    if (p.w !== w || p.h !== h) throw new Error(`Steam art dim mismatch ${name}: ${p.w}x${p.h} != ${w}x${h}`);
    return { name, ...p };
  };
  const renderContain = (src, name, w, h) => {
    const dst = path.join(STEAM_DIR, name);
    const fc = `[0:v]format=rgb24,split[fg][bg];[bg]scale=${w}:${h}:force_original_aspect_ratio=increase:flags=bicubic,crop=${w}:${h}:exact=1,boxblur=18:1,eq=brightness=-0.12[b];[fg]scale=${w}:${h}:force_original_aspect_ratio=decrease:flags=lanczos[f];[b][f]overlay=(W-w)/2:(H-h)/2:format=rgb[v]`;
    runFf(['-y', '-i', src, '-filter_complex', fc, '-map', '[v]', '-pix_fmt', 'yuvj444p', '-q:v', '2', dst]);
    const p = probeImg(dst);
    if (p.w !== w || p.h !== h) throw new Error(`Steam art dim mismatch ${name}: ${p.w}x${p.h} != ${w}x${h}`);
    return { name, ...p };
  };

  const results = [
    renderContain(titleImg, `${SLUG}_v${VERSION}_Steam_HeaderCapsule_920x430.jpg`,        920, 430),
    renderContain(titleImg, `${SLUG}_v${VERSION}_Steam_HeaderCapsule_Legacy_460x215.jpg`, 460, 215),
    renderContain(titleImg, `${SLUG}_v${VERSION}_Steam_MainCapsule_1232x706.jpg`,         1232, 706),
    renderContain(titleImg, `${SLUG}_v${VERSION}_Steam_MainCapsule_Legacy_616x353.jpg`,   616, 353),
    renderContain(titleImg, `${SLUG}_v${VERSION}_Steam_SmallCapsule_462x174.jpg`,         462, 174),
    renderContain(titleImg, `${SLUG}_v${VERSION}_Steam_VerticalCapsule_748x896.jpg`,      748, 896),
    renderContain(titleImg, `${SLUG}_v${VERSION}_Steam_LibraryCapsule_600x900.jpg`,       600, 900),
    renderFill(picks[4].file, `${SLUG}_v${VERSION}_Steam_LibraryHero_1920x620.jpg`,       1920, 620),
    renderFill(picks[0].file, `${SLUG}_v${VERSION}_Steam_PageBackground_1438x810.jpg`,    1438, 810),
    ...picks.map((pk) => renderFill(pk.file, `${SLUG}_v${VERSION}_Steam_Screenshot${pk.lbl}_1920x1080.jpg`, 1920, 1080)),
  ];
  return results;
}

let session = null;
let vpipe = null;
const videoOnlyMp4 = path.join(OUT_DIR, 'video_only.mp4');
const cues = [];
const chapters = [];
const phaseMarks = {};
let titleAtSec = 260.0;

try {
  // Boot real ALTARCATION v2.00 on 1280x720 deterministic 30fps RAF pump!
  const url = `${baseUrl}index.html?probe=1&seed=${(RUN_SEED % 8999) + 100}`;
  session = await launchCdpSession(url, {
    width: 1280,
    height: 720,
    fps: FPS,
    rafPump: true,
    syncDateNow: true,
    stubHeadlessAudioDecode: true,
    tag: 'dps-altar-',
  });
  const { cdp } = session;

  // Wait for 12 polyglot WASM modules + 8 STL meshes + 407 DXF columns + Three.js scene ready!
  for (let i = 0; i < 300; i++) {
    await cdp.ev('window.__pump && window.__pump(1)').catch(() => {});
    const ready = await cdp.ev('Boolean(window.ALTARCATION && window.ALTARCATION.S && window.ALTARCATION.S.ready)').catch(() => false);
    if (ready) break;
    await new Promise((r) => setTimeout(r, 150));
  }
  const bootCheck = await cdp.ev(`(() => {
    const A = window.ALTARCATION;
    if (!A || !A.S || !A.S.ready) return null;
    return {
      version: A.version,
      state: A.S.state,
      v200: A.v200(),
      pgLive: Object.values(A.pg.live || {}).filter(Boolean).length,
      self: A.runSelfCheck(),
    };
  })()`);
  if (!bootCheck) throw new Error('ALTARCATION failed to reach S.ready');
  console.log(`  Boot OK: v${bootCheck.version} · pgLive=${bootCheck.pgLive}/12 · stl=${bootCheck.v200.stl.loaded} · models3d=${bootCheck.v200.models3d.placed} · traps3d=${bootCheck.v200.traps3d.placed} · selfErrs=${bootCheck.self.length}`);

  // Gather Douglas's 59 canon MP3 tracks from window.ALTAR_MUSIC_DB and sync #music-hud 1:1
  const musicCatalog = await cdp.ev(`(() => {
    const db = window.ALTAR_MUSIC_DB || {};
    const mm = window.musicManager;
    if (mm) {
      mm.probe = true;
      mm.audio.play = () => Promise.resolve();
      mm.audio.pause = () => {};
    }
    window.__setAltarTrack = (slot) => {
      if (mm && db[slot]) {
        mm.slot = slot;
        mm.updateUI();
      }
      const d = db[slot] || db.title;
      return { slot, title: d.title, file: 'assets/music/' + d.file + '.mp3' };
    };
    const all = Object.entries(db).map(([slot, d]) => ({ slot, title: d.title, file: 'assets/music/' + d.file + '.mp3' }));
    return {
      title: all.find((x) => x.slot === 'title') || all[0],
      hiscore: all.find((x) => x.slot === 'hiscore') || all[0],
      bgm: all.filter((x) => /^bgm\\d+$/.test(x.slot)),
    };
  })()`);

  const titleTrack = musicCatalog.title;
  const hiscoreTrack = musicCatalog.hiscore;
  const seenTitle = new Set([titleTrack.title, hiscoreTrack.title]);
  const availBgm = musicCatalog.bgm.filter((t) => {
    if (!fs.existsSync(path.join(LIVE, t.file)) || seenTitle.has(t.title)) return false;
    seenTitle.add(t.title);
    return true;
  });
  const selectedBgm = selectDiverse(availBgm, 10, priorTracks, rng, (t) => t.file);

  // Install purposeful 3D FPS pilot & work showcase navigator inside browser context!
  await cdp.ev(`(() => {
    const S = window.ALTARCATION.S;
    window.__akPilot = { shots: 0, hits: 0, works: new Set(), looks: new Set(), chron: false, medallion: false };

    function wrapA(a) { while (a < -Math.PI) a += Math.PI * 2; while (a > Math.PI) a -= Math.PI * 2; return a; }

    function clearKeys() {
      S.keys.clear();
      S.fireHeld = false;
      S.mouseDX = 0; S.mouseDY = 0;
    }

    // Place player cleanly inside a scenic corridor of a given historic work / realm facing a landmark, 3D model, 3D trap, or foe!
    window.__akGotoWork = (workId, weaponIdx) => {
      clearKeys();
      if (S.state !== 'PLAY') {
        if (S.state === 'TITLE') window.ALTARCATION.press('Space');
        else { S.state = 'PLAY'; }
        window.__pump(3);
      }
      const G = S.game, W = S.world, P = G.player;
      P.hp = Math.max(85, P.hp);
      if (P.ammo && typeof P.ammo === 'object') {
        for (const k of Object.keys(P.ammo)) P.ammo[k] = Math.max(40, P.ammo[k] || 0);
      }
      if (Array.isArray(P.owned)) {
        for (let wi = 0; wi < Math.min(4, P.owned.length); wi++) P.owned[wi] = true;
      }
      if (weaponIdx && weaponIdx >= 1 && weaponIdx <= 4) {
        window.ALTARCATION.press('Digit' + weaponIdx);
      }
      // Prefer placing near a placed 3D model or 3D trap inside this work so v2.00 3D craftsmanship is front-and-center!
      const N = W.N;
      const walkable = (x, y) => x >= 2 && y >= 2 && x < N - 2 && y < N - 2 && W.kind[W.at(x, y)] === 0;
      const mList = (G.models3d && G.models3d.placed ? G.models3d.placed : []).filter((m) => m.work === workId);
      const tList = (G.traps3d && G.traps3d.traps ? G.traps3d.traps : []).filter((t) => t.work === workId);
      const anchor = mList[0] || tList[0];

      let px = W.start.x, py = W.start.y, pa = 0;
      if (workId === 'olympia') {
        px = W.C + 15.5; py = W.C + 0.5; pa = Math.PI;
      } else if (anchor) {
        // Stand 2.5-4 cells back along an open floor cell looking directly at the 3D monument/trap!
        let placed = false;
        for (const [dx, dy] of [[0, -3], [3, 0], [0, 3], [-3, 0], [2, -2], [-2, -2], [2, 2], [-2, 2], [0, -2], [2, 0]]) {
          const cx = Math.floor(anchor.x + dx), cy = Math.floor(anchor.y + dy);
          if (walkable(cx, cy) && walkable(Math.floor(anchor.x + dx * 0.5), Math.floor(anchor.y + dy * 0.5))) {
            px = cx + 0.5; py = cy + 0.5;
            pa = Math.atan2(anchor.y - py, anchor.x - px);
            placed = true;
            break;
          }
        }
        if (!placed) { px = anchor.x; py = anchor.y; pa = Math.atan2(W.C - py, W.C - px); }
      } else {
        const wi = W.works ? W.works.findIndex((w) => w.id === workId) : -1;
        const z = (W.zones || []).find((q) => q.wi === wi);
        if (z) {
          const cx = Math.floor((z.cells[0][0] + z.cells[1][0]) * 0.5);
          const cy = Math.floor((z.cells[0][1] + z.cells[1][1]) * 0.5);
          if (walkable(cx, cy)) { px = cx + 0.5; py = cy + 0.5; pa = Math.atan2(W.C - py, W.C - px); }
        }
      }
      P.x = px; P.y = py; P.a = pa; P.pitch = 0.02;
      G.omen = null; // keep lighting bright & readable for showcase!
      window.__akPilot.works.add(workId);
      window.__pump(2);
    };

    // Purposeful human-grade FPS step: smooth look-around, walk down open corridors avoiding walls, aim & shoot foes, interact with sages/rebus!
    window.__akPilotStep = (f, totalF, opts = {}) => {
      const G = S.game, W = S.world, P = G.player, K = S.kernel;
      if (!G || S.state !== 'PLAY') return;
      P.hp = Math.max(70, P.hp);
      if (P.ammo && typeof P.ammo === 'object') {
        for (const k of Object.keys(P.ammo)) P.ammo[k] = Math.max(30, P.ammo[k] || 0);
      }

      // Trigger [H] Echo/Hint CHOROS Voice Medallion on selected waypoints!
      if (opts.echoHint && f === Math.floor(totalF * 0.12)) {
        window.ALTARCATION.press('KeyH');
        window.__akPilot.medallion = true;
      }
      // Show a rebus medallion door-wants visual mid-Babylon!
      if (opts.work === 'babylon' && f === Math.floor(totalF * 0.45)) {
        const open = W.rebus && W.rebus.find((q) => (q.progress | 0) < q.glyphs.length);
        if (open) {
          if (open.key) P.keys.add(open.key);
          G.showWant && G.showWant(open);
        }
      }
      // Cycle all 3 Visual Look Modes [V] in Pergamon!
      if (opts.cycleLooks) {
        if (f === Math.floor(totalF * 0.30) || f === Math.floor(totalF * 0.62)) {
          window.ALTARCATION.press('KeyV');
          window.__akPilot.looks.add(f);
        }
        if (f === totalF - 2) {
          // Restore classic Relief look after showing all 3!
          window.ALTARCATION.press('KeyV');
        }
      }
      // Open [K] Eightfold Chronicle Wheel in Gutthiuda!
      if (opts.showChronicle) {
        if (f === Math.floor(totalF * 0.56)) {
          clearKeys();
          window.ALTARCATION.press('KeyK');
          window.__akPilot.chron = true;
          return;
        }
        if (f > Math.floor(totalF * 0.56) && f < Math.floor(totalF * 0.90)) return;
        if (f === Math.floor(totalF * 0.90) && S.state === 'CHRONICLE') {
          window.ALTARCATION.press('KeyK');
        }
      }

      // Target closest visible living hostile foe within 14 cells!
      let target = null, bestD = 14;
      for (const a of G.actors || []) {
        if (a.dead || a.friendly || !a.hp || a.hp <= 0) continue;
        const d = Math.hypot(a.x - P.x, a.y - P.y);
        if (d < bestD && d > 0.8) {
          const occ = K.losOcclusion ? K.losOcclusion(P.x, P.y, a.x, a.y) : 0;
          if (occ === 0) { bestD = d; target = a; }
        }
      }

      clearKeys();
      const ahead = K.ray(P.x, P.y, Math.cos(P.a), Math.sin(P.a), 10);
      const leftR = K.ray(P.x, P.y, Math.cos(P.a - 0.55), Math.sin(P.a - 0.55), 10);
      const rightR = K.ray(P.x, P.y, Math.cos(P.a + 0.55), Math.sin(P.a + 0.55), 10);

      if (target) {
        const want = Math.atan2(target.y - P.y, target.x - P.x);
        const da = wrapA(want - P.a);
        if (da > 0.04) S.keys.add('ArrowRight');
        else if (da < -0.04) S.keys.add('ArrowLeft');
        if (bestD > 3.2 && ahead > 1.8) S.keys.add('KeyW');
        else if (bestD < 1.9) S.keys.add('KeyS');
        if (Math.abs(da) < 0.24 && (f % 6 < 3)) {
          S.fireHeld = true;
          window.__akPilot.shots++;
        }
      } else {
        // Explore corridor purposefully, steering smoothly away from walls & glancing around at 3D monuments/traps!
        if (ahead < 2.2) {
          S.keys.add(rightR >= leftR ? 'ArrowRight' : 'ArrowLeft');
        } else {
          S.keys.add('KeyW');
          const sway = Math.sin(f * 0.045);
          if (sway > 0.55 && rightR > 2.2) S.keys.add('ArrowRight');
          else if (sway < -0.55 && leftR > 2.2) S.keys.add('ArrowLeft');
        }
        // Occasional showcase weapon strike / burst
        if (f % 45 === 18) { S.fireHeld = true; window.__akPilot.shots++; }
      }
      // Auto-open doors ahead via [E]
      if (ahead < 1.8 && f % 10 === 0) window.ALTARCATION.press('KeyE');
    };

    window.__akClearKeys = clearKeys;
  })()`);

  if (!DRY) {
    vpipe = openVideoPipe(videoOnlyMp4, { width: 1280, height: 720, fps: FPS });
  }
  const watchdog = createCaptureWatchdog({
    maxFrameMs: 25_000,
    totalFrames: TOTAL_SECS * FPS,
    mileposts: 20,
    statusFile: path.join(OUT_DIR, 'VIDEO_STATUS.txt'),
  });

  async function pumpFrames(count, perFrameFn, wpLabel = 'altar') {
    watchdog.resetFrameClock();
    for (let f = 0; f < count; f++) {
      if (perFrameFn) await perFrameFn(f);
      await cdp.ev('window.__pump(1)');
      if (!DRY && vpipe) {
        const jpg = await cdp.captureJpeg(86);
        await vpipe.writeFrame(jpg);
        watchdog.tick(wpLabel, f, count);
      }
      stats.framesCaptured++;
    }
  }

  let elapsedSec = 0;
  let bgmCursor = 0;
  const usedTracks = [];

  for (let wi = 0; wi < WAYPOINTS.length; wi++) {
    const wp = WAYPOINTS[wi];
    const frames = DRY ? 24 : Math.round(wp.secs * FPS);
    chapters.push({ time: formatChapterTime(elapsedSec), label: wp.label });
    phaseMarks[wp.markKey] = +elapsedSec.toFixed(2);

    const track = wp.mode === 'title' ? titleTrack
      : (wp.mode === 'deck' ? hiscoreTrack : selectedBgm[bgmCursor++ % selectedBgm.length]);
    await cdp.ev(`window.__setAltarTrack(${JSON.stringify(track.slot)})`);
    usedTracks.push(track.file);
    cues.push({
      file: path.join(LIVE, track.file),
      startSec: elapsedSec,
      durationSec: wp.secs,
      name: track.title,
    });

    const tBefore = await cdp.ev('window.ALTARCATION.S.t');
    if (wp.mode === 'play' || wp.mode === 'looks' || wp.mode === 'chron') {
      await cdp.ev(`window.__akGotoWork(${JSON.stringify(wp.work)}, ${wp.weapon || 1})`);
      await pumpFrames(frames, async (f) => {
        await cdp.ev(`window.__akPilotStep(${f}, ${frames}, ${JSON.stringify({
          work: wp.work,
          echoHint: !!wp.echoHint,
          cycleLooks: wp.mode === 'looks',
          showChronicle: wp.mode === 'chron',
        })})`);
      }, wp.id);
      await cdp.ev('window.__akClearKeys()');
      // Ensure CHRONICLE closes cleanly before next waypoint
      await cdp.ev(`if (window.ALTARCATION.S.state === 'CHRONICLE') window.ALTARCATION.press('KeyK')`);
    } else if (wp.mode === 'title') {
      // Return cleanly to Title Screen with live 3D flythrough & WAT Lyre-String Pluck copyright wave!
      await cdp.ev(`(() => {
        window.__akClearKeys();
        const S = window.ALTARCATION.S;
        S.state = 'TITLE'; S.t = 0; S.deckHold = true; S.attractT = 0;
        if (S.world) S.world.pristine = true;
      })()`);
      phaseMarks.title = +(elapsedSec + 2.0).toFixed(2);
      titleAtSec = +(elapsedSec + 4.5).toFixed(2);
      await pumpFrames(frames, null, wp.id);
    } else if (wp.mode === 'deck') {
      // Tour Pictographic Briefing Deck pages (X forward) + High-Score Sigil Table!
      await cdp.ev(`(() => {
        window.__akClearKeys();
        const S = window.ALTARCATION.S;
        S.state = 'TITLE'; S.t = 0; S.deckHold = true;
        if (!S.table.length) {
          S.table = [
            { sigil: ['owl', 'eagle', 'lyre'], score: 18420 },
            { sigil: ['lion', 'bull_leap', 'fox'], score: 14190 },
            { sigil: ['pegasus', 'sirrush', 'kotinos'], score: 11050 },
          ];
          S.best = S.table[0];
        }
      })()`);
      const deckSteps = [
        Math.floor(frames * 0.05), // Brief 0 (Walk)
        Math.floor(frames * 0.22), // Brief 2 (Use)
        Math.floor(frames * 0.38), // Brief 7 (Rebus)
        Math.floor(frames * 0.56), // Linecount page (18 tongues!)
        Math.floor(frames * 0.76), // High-Score Sigil Table
      ];
      await pumpFrames(frames, async (f) => {
        if (f === deckSteps[0]) await cdp.ev(`(() => { const S = window.ALTARCATION.S; S.state = 'BRIEF'; S.briefBack = 'TITLE'; S.briefI = 0; })()`);
        else if (f === deckSteps[1]) await cdp.ev(`window.ALTARCATION.S.briefI = 2`);
        else if (f === deckSteps[2]) await cdp.ev(`window.ALTARCATION.S.briefI = 7`);
        else if (f === deckSteps[3]) await cdp.ev(`window.ALTARCATION.S.briefI = 13`);
        else if (f === deckSteps[4]) await cdp.ev(`(() => { const S = window.ALTARCATION.S; S.state = 'TABLE'; S.t = 0; S.deckHold = true; })()`);
      }, wp.id);
    }

    const tAfter = await cdp.ev('window.ALTARCATION.S.t');
    const akErrs = await cdp.ev('window.__AK_ERRORS || 0');
    if (wp.mode !== 'title' && wp.mode !== 'deck' && !(tAfter > tBefore + 0.1)) {
      throw new Error(`LOOP FREEZE DETECTED at ${wp.id}: tBefore=${tBefore} tAfter=${tAfter} akErrs=${akErrs} console=${session.consoleErrors.join('; ')}`);
    }
    const hudRes = await session.verifyMusicHudVisible(['#music-hud']);
    stats.musicHudChecks++;
    if (hudRes.anyVisible) stats.musicHudVisible++;
    stats.waypoints.push({ id: wp.id, track: track.title, hudOk: hudRes.anyVisible });
    console.log(`  [${String(wi + 1).padStart(2, '0')}/${WAYPOINTS.length}] ${wp.id.padEnd(36)} dt=${(tAfter - tBefore).toFixed(1)}s hud=${hudRes.anyVisible ? 'OK' : 'MISS'} track="${track.title.slice(0, 26)}"`);
    elapsedSec += wp.secs;
  }

  const pilot = await cdp.ev(`({ shots: window.__akPilot.shots, works: window.__akPilot.works.size, looks: window.__akPilot.looks.size, chron: window.__akPilot.chron, medallion: window.__akPilot.medallion })`);
  stats.shotsFired = pilot.shots;
  stats.worksVisited = pilot.works;
  stats.looksShown = pilot.looks;
  stats.chronicleOpened = pilot.chron;
  stats.medallionShown = pilot.medallion;

  const realErrors = session.consoleErrors.filter((e) => !/AudioContext|NotAllowedError|autoplay/i.test(String(e)));
  const gatePass =
    stats.musicHudVisible === stats.musicHudChecks &&
    stats.worksVisited >= 10 &&
    stats.chronicleOpened &&
    stats.medallionShown &&
    bootCheck.self.length === 0 &&
    realErrors.length === 0;

  if (DRY) {
    console.log(`\nDRY=1 GATE ${gatePass ? 'PASS' : 'FAIL'}: frames=${stats.framesCaptured} works=${stats.worksVisited} shots=${stats.shotsFired} looks=${stats.looksShown} chron=${stats.chronicleOpened} medallion=${stats.medallionShown} hud=${stats.musicHudVisible}/${stats.musicHudChecks} errs=${realErrors.length}`);
    if (realErrors.length) console.log('Real errors:', realErrors);
    process.exitCode = gatePass ? 0 : 1;
  } else {
    if (vpipe) await vpipe.finish();
    watchdog.emitPreNote('ffmpeg 16:9 + 4:3 mux + Catty Y8/Itch/GJ + Steam store art suite', '12 Douglas MP3s (-16 LUFS) + 39 Catty imgs + 15 Steam capsules/screenshots');
    const out16x9 = path.join(PROMO_DIR, videoFilespec(SLUG, VERSION, '16x9', TAKE_N));
    const out4x3  = path.join(PROMO_DIR, videoFilespec(SLUG, VERSION, '4x3',  TAKE_N));
    mixTracksAndMux({
      videoOnlyMp4,
      cues,
      totalSecs: TOTAL_SECS,
      out16x9,
      out4x3,
      outAudioWav: path.join(OUT_DIR, 'soundtrack_mix.wav'),
    });
    watchdog.emitPromoStep(1, 5, '16:9 + 4:3 MP4 muxed (-16 LUFS, 12 Douglas MP3 masters)');

    const a16 = auditVideo(out16x9, { maxBytes: 50_000_000, minSecs: 295 });
    const a43 = auditVideo(out4x3,  { maxBytes: 50_000_000, minSecs: 295 });

    const pmPath = path.join(PROMO_DIR, `phase_marks_v${VERSION}.json`);
    fs.writeFileSync(pmPath, JSON.stringify({ version: VERSION, titleAtSec, phaseMarks }, null, 2) + '\n', 'utf8');

    const packBuild = buildStoreArtSuite(ROOT, {
      fromVideo: out16x9,
      slug: SLUG,
      version: VERSION,
      outDir: PROMO_DIR,
      seed: TAKE_SEED,
      titleAtSec,
      smooth: true,
    });
    // Also copy contact_sheet.jpg right into promo/v2.00/ for easy direct inspection
    const promoContact = path.join(PROMO_DIR, `contact_sheet_v${VERSION}${TAKE_N > 1 ? '_take' + TAKE_N : ''}.jpg`);
    if (fs.existsSync(packBuild.contactSheet)) fs.copyFileSync(packBuild.contactSheet, promoContact);
    watchdog.emitPromoStep(2, 5, `Catty Y8/Itch/GJ store art suite generated (${packBuild.writtenCount} imgs + contact_sheet)`);

    const steamRes = buildSteamSuite(out16x9, titleAtSec, phaseMarks);
    watchdog.emitPromoStep(3, 5, `Steam capsules + 6x 1920x1080 screenshots generated (${steamRes.length} files in promo/v${VERSION}/steam/)`);

    const packAudit = auditPromoPack(PROMO_DIR);
    watchdog.emitPromoStep(4, 5, `ffprobe + PACK audit (${packAudit.ok ? 'PACK PASS' : 'PACK FAIL'}, 16:9=${a16.probe?.mb}MB, 4:3=${a43.probe?.mb}MB)`);

    const chaptersPath = path.join(PROMO_DIR, `${SLUG}_v${VERSION}_take${TAKE_N}_chapters.txt`);
    fs.writeFileSync(chaptersPath, chapters.map((c) => `${c.time} ${c.label}`).join('\n') + '\n', 'utf8');

    console.log('\n=== ALTARCATION v2.00 LIVE TAKE SUMMARY ===');
    console.log(`16:9  : ${out16x9} (${a16.probe?.mb} MB, ${a16.probe?.duration}s, audit=${a16.ok ? 'PASS' : 'FAIL'})`);
    console.log(` 4:3  : ${out4x3} (${a43.probe?.mb} MB, ${a43.probe?.duration}s, audit=${a43.ok ? 'PASS' : 'FAIL'})`);
    console.log(`Catty : ${packAudit.ok ? 'PACK PASS' : 'PACK FAIL'} (${packAudit.totalImages} images, contact=${promoContact})`);
    console.log(`Steam : ${steamRes.length} capsules & 1080p screenshots in ${STEAM_DIR}`);

    if (!a16.ok || !a43.ok || !packAudit.ok || !gatePass) {
      console.error('AUDIT FAILURES:', { a16: a16.checks, a43: a43.checks, pack: packAudit.checks, realErrors });
      process.exitCode = 1;
    } else {
      appendHistory(ROOT, GAME_TITLE, {
        version: VERSION,
        takeN: TAKE_N,
        durationSec: a16.probe?.duration ?? TOTAL_SECS,
        mb16: a16.probe?.mb,
        mb43: a43.probe?.mb,
        storeArtCount: packAudit.totalImages + steamRes.length,
        packStatus: 'PACK PASS',
        takeSeed: formatSeed(TAKE_SEED),
        runSeed: formatSeed(RUN_SEED),
        tracks: usedTracks,
        branches: WAYPOINTS.map((w) => w.markKey),
        mp4_16x9: path.basename(out16x9),
        mp4_4x3: path.basename(out4x3),
        contactSheet: promoContact,
        musicHud: `#music-hud ${stats.musicHudVisible}/${stats.musicHudChecks} synced (12/59 Douglas MP3s; strict No-Text icon bar)`,
        visualInspection: 'Pending immediate visual contact-sheet + medallion + chronicle + title inspection',
        notes: `v${VERSION} Rally 1 Modernization: CHOROS 6-Pillar Multi-Speaker Vocal Flow (Go WASM choros_arbitrate + C wall-occlusion + sidechain ducking + zero-text Voice Medallion [H]), Eightfold Chronicle Wheel [K] (64 seals across 8 Acts), 32 cultural 3D environment models + 8 polyasset STL hero meshes + 5 .doa earcons, 32 passive & hostile 3D traps (C++ WASM), 12/12 polyitch WASM LIVE, UE 5.8 C++ L3 DLL, all 3 Look modes [V], 4 ZIPs + Win64 EXE + Catty Y8/Itch/GJ (${packAudit.totalImages} imgs) + Steam (${steamRes.length} imgs).`,
      });
      watchdog.emitPromoStep(5, 5, `Chapters + Out-Tickler Ledger updated (take ${TAKE_N})`);
      watchdog.emitDone(`OK (${a16.probe?.mb}MB 16:9 · ${a43.probe?.mb}MB 4:3 · ${packAudit.totalImages} Catty + ${steamRes.length} Steam imgs)`);
    }
  }
} finally {
  if (session) await session.cleanup().catch(() => {});
  server.close();
}
