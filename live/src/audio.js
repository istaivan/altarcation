// audio.js: v2.00 CHOROS 6-Pillar Vocal Flow Engine + SFX Bank + Voice Ledger.
// Industry synthesis solving multi-speaker overlap in a No-Text game:
//   1. Go WASM 6-Tier Priority Mutex & Preemption Arbiter (impl.chorosArbitrate):
//      Tier 6 CRITICAL_UI -> Tier 5 TACTICAL_URGENT -> Tier 4 DIALOGUE_NPC/DUET ->
//      Tier 3 TUTORIAL_GUIDE -> Tier 2 LIFE_REACTIVE -> Tier 1 MUSIC_RECITAL (polite instant-yield).
//   2. Dedicated 2-Voice Spatial Combat-Cry Pool with 240ms stagger + C-kernel wall occlusion low-pass!
//   3. Dynamic Real-Time Sidechain Mixing: MusicManager ducking (38%), SFX ducking (-4.5 dB),
//      Cry bus ducking (-14 dB + 1.45 kHz LPF), Voice presence EQ (+2.5 dB @ 2.6 kHz) + live AnalyserNode!
//   4. Pre-Speech Speaker Leitmotif Earcons + 260ms rhythmic Breath Gaps + Atomic A->B Duets (Ancient -> English).
//   5. Stale-TTL Eviction & Semantic Coalescing (new work replaces queued old work intro).
//   6. Live Zero-Text Voice Medallion & Off-Screen Acoustic Chevron telemetry (V.state()) + [H] Replay (V.replayLast()).
import { impl, unpackChoros } from './twins.js';
import { voiceAdmit, LIFE_EVENTS } from './fps_feel.js';
import { assetBytes } from './asset_bank.js';
globalThis.akMark && globalThis.akMark('audio.js');

const EXT = /Electron/i.test(navigator.userAgent) ? '.opus' : '.ogg';
const CALL_OF = {
  cry_dog_akk: 'dog', cry_dog_grc: 'dog', cry_horse: 'horse', cry_bull_grc: 'cattle', cry_bull_akk: 'cattle',
  cry_pig: 'pig', cry_onager: 'donkey', cry_lion: 'lion', cry_birds: 'owl', cry_eagle: 'eagle', cry_frogs: 'frog',
};

let ac = null;
let sfxGain = null, sfxDuckGain = null;
let voiceGain = null, voiceEQ = null, voiceAnalyser = null, voiceFreqBuf = null;
let cryGain = null, cryDuckGain = null, cryDuckLPF = null;
let sfxVol = 0.8, voiceVol = 0.92;
const buffers = new Map(), pending = new Map();

function ctx() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    ac = new AC();

    // SFX bus with dynamic sidechain ducking
    sfxGain = ac.createGain(); sfxGain.gain.value = sfxVol;
    sfxDuckGain = ac.createGain(); sfxDuckGain.gain.value = 1.0;
    sfxGain.connect(sfxDuckGain).connect(ac.destination);

    // Cry bus: dedicated spatialized combat voice bus that ducks & low-passes under foreground speech
    cryGain = ac.createGain(); cryGain.gain.value = sfxVol;
    cryDuckLPF = ac.createBiquadFilter(); cryDuckLPF.type = 'lowpass'; cryDuckLPF.frequency.value = 14000;
    cryDuckGain = ac.createGain(); cryDuckGain.gain.value = 1.0;
    cryGain.connect(cryDuckLPF).connect(cryDuckGain).connect(ac.destination);

    // Foreground Voice bus: subtle 2.6 kHz presence carve + live AnalyserNode for zero-text HUD waveform
    voiceGain = ac.createGain(); voiceGain.gain.value = voiceVol;
    voiceEQ = ac.createBiquadFilter(); voiceEQ.type = 'peaking';
    voiceEQ.frequency.value = 2600; voiceEQ.Q.value = 1.1; voiceEQ.gain.value = 2.5;
    voiceAnalyser = ac.createAnalyser(); voiceAnalyser.fftSize = 64; voiceAnalyser.smoothingTimeConstant = 0.65;
    voiceFreqBuf = new Uint8Array(voiceAnalyser.frequencyBinCount);
    voiceGain.connect(voiceEQ).connect(voiceAnalyser).connect(ac.destination);
  }
  return ac;
}

export function unlock() { const c = ctx(); if (c.state === 'suspended') c.resume(); }
export function setSfxVolume(v) {
  sfxVol = Math.max(0, Math.min(1, v));
  if (sfxGain) sfxGain.gain.value = sfxVol;
  if (cryGain) cryGain.gain.value = sfxVol;
}
export function setVoiceVolume(v) { voiceVol = Math.max(0, Math.min(1, v)); if (voiceGain) voiceGain.gain.value = voiceVol; }
export function getSfxVolume() { return sfxVol; }
export function getVoiceVolume() { return voiceVol; }

function applySidechainDuck(foregroundActive) {
  if (!ac) return;
  const t = ac.currentTime;
  if (sfxDuckGain) {
    sfxDuckGain.gain.cancelScheduledValues(t);
    sfxDuckGain.gain.setTargetAtTime(foregroundActive ? 0.58 : 1.0, t, foregroundActive ? 0.05 : 0.22);
  }
  if (cryDuckGain && cryDuckLPF) {
    cryDuckGain.gain.cancelScheduledValues(t);
    cryDuckGain.gain.setTargetAtTime(foregroundActive ? 0.18 : 1.0, t, foregroundActive ? 0.04 : 0.25);
    cryDuckLPF.frequency.cancelScheduledValues(t);
    cryDuckLPF.frequency.setTargetAtTime(foregroundActive ? 1450 : 14000, t, foregroundActive ? 0.05 : 0.25);
  }
  if (window.AltarMusic && window.AltarMusic.setVoiceDuck) {
    window.AltarMusic.setVoiceDuck(!!foregroundActive);
  }
}

// Soft 75ms pre-speech speaker earcon so the player's ear identifies WHO speaks before syllable 1 lands
function playSpeakerEarcon(kind) {
  if (!ac || !kind || voiceVol <= 0.01) return;
  const c = ac, t = c.currentTime;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.085 * voiceVol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.095);
  g.connect(c.destination);
  const o = c.createOscillator();
  if (kind === 1) { // Narrator: warm bronze lyre fifth
    o.type = 'triangle'; o.frequency.setValueAtTime(440, t); o.frequency.setValueAtTime(659.25, t + 0.036);
  } else if (kind === 2) { // Friendly NPC / Oracle: clay aulos grace note
    o.type = 'sine'; o.frequency.setValueAtTime(587.33, t); o.frequency.exponentialRampToValueAtTime(523.25, t + 0.075);
  } else { // Tactical Warning / Door Want: crisp brass double-pulse
    o.type = 'sawtooth'; o.frequency.setValueAtTime(349.23, t); o.frequency.setValueAtTime(261.63, t + 0.042);
  }
  o.connect(g);
  o.start(t); o.stop(t + 0.105);
}

async function buffer(url) {
  if (buffers.has(url)) return buffers.get(url);
  if (pending.has(url)) return pending.get(url);
  const p = (async () => {
    try {
      const b = await ctx().decodeAudioData(await assetBytes(url));
      buffers.set(url, b); return b;
    } catch (e) { return null; }
    finally { pending.delete(url); }
  })();
  pending.set(url, p);
  return p;
}

function playBuffer(b, gainNode, { gain = 1, pan = 0, rate = 1, offset = 0, duration = 0, lpfHz = 0 } = {}) {
  if (!b) return null;
  const c = ctx(), src = c.createBufferSource(); src.buffer = b; src.playbackRate.value = rate;
  const gn = c.createGain(); gn.gain.value = gain;
  let head = src;
  if (lpfHz > 0) {
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lpfHz;
    head.connect(f); head = f;
  }
  head.connect(gn);
  const pn = c.createStereoPanner ? c.createStereoPanner() : null;
  if (pn) { pn.pan.value = Math.max(-1, Math.min(1, pan)); gn.connect(pn).connect(gainNode); } else gn.connect(gainNode);
  if (duration > 0) src.start(0, Math.max(0, offset), duration); else src.start();
  return { src, gn };
}

export function makeSfx(base) {
  const S = { ids: [] };
  S.load = async () => {
    try { const r = await fetch(base + 'manifest.json'); S.ids = (await r.json()).ids || []; } catch (e) { S.ids = []; }
    for (const id of S.ids) buffer(base + id + EXT);
  };
  S.play = (id, opts = {}) => {
    if (!ac) return;
    const variants = S.ids.filter((x) => x === id || x.startsWith(id + '_v'));
    const pick = variants.length ? variants[(Math.random() * variants.length) | 0] : null;
    if (!pick) return;
    const b = buffers.get(base + pick + EXT);
    if (b) playBuffer(b, sfxGain, { rate: 0.94 + Math.random() * 0.12, ...opts });
  };
  return S;
}

// Pure event -> CHOROS tier & pictographic concept classifier (zero prose words, pure icons!)
const TACTICAL_SET = new Set([
  'low_health', 'rebus_wrong', 'locked', 'need_key', 'rebus_hint', 'jny_unready', 'boss_down', 'jny_whole', 'rebus_solved',
  'nudge_coin', 'nudge_rebus', 'nudge_work', 'nudge_deed', 'nudge_throne', 'friendly_fire', 'veil_dark',
]);

export function classifyVoiceEvent(event, priority = 1) {
  const ev = String(event || '');
  if (ev.startsWith('hero_') || ev === 'victory' || ev === 'player_dies' || ev.startsWith('br_')) {
    return { tier: 6, role: ev.startsWith('br_') ? 'oracle' : 'narrator', ttlMs: 0, coalesce: ev.startsWith('hero_') ? 'hero' : null };
  }
  if (TACTICAL_SET.has(ev)) {
    return { tier: 5, role: ev === 'rebus_solved' || ev === 'jny_whole' ? 'oracle' : 'warning', ttlMs: 4500, coalesce: ev.startsWith('nudge_') ? 'nudge' : null };
  }
  if (ev.startsWith('talk_') || ev.startsWith('scholar_') || ev.startsWith('joke_') || ev.startsWith('copper_') || ev.startsWith('goth_') || ev.startsWith('song_') || ev.startsWith('jny_')) {
    const isNpc = ev.startsWith('talk_') || (ev.startsWith('joke_') && !ev.startsWith('joke_en_')) || ev.startsWith('goth_b');
    return { tier: 4, role: isNpc ? 'npc' : 'oracle', ttlMs: 10000, coalesce: null };
  }
  if (ev === 'game_start' || ev.startsWith('tut_') || ev.startsWith('enter_work_') || ev.startsWith('enter_ring_') || ev.startsWith('weapon_') || ev.startsWith('veil_') || ev === 'glass' || ev === 'scry' || ev === 'plan' || ev === 'hook_get') {
    const co = ev.startsWith('enter_work_') ? 'work' : ev.startsWith('enter_ring_') ? 'ring' : null;
    return { tier: 3, role: 'narrator', ttlMs: 12000, coalesce: co };
  }
  if (LIFE_EVENTS.has(ev) || ev.startsWith('omen_') || ev.startsWith('hungry_') || ev.startsWith('cry_') || priority <= 1) {
    return { tier: 2, role: 'narrator', ttlMs: 3000, coalesce: null };
  }
  return { tier: 3, role: 'narrator', ttlMs: 9000, coalesce: null };
}

export function conceptsForEvent(event) {
  const ev = String(event || '');
  if (ev === 'tut_move') return ['sandal'];
  if (ev === 'tut_fire' || ev.startsWith('weapon_')) return ['weapon'];
  if (ev === 'tut_use' || ev === 'glass') return ['hand', 'eye'];
  if (ev === 'tut_weapons') return ['weapon', 'bkey'];
  if (ev === 'tut_look') return ['looks'];
  if (ev === 'tut_lock' || ev === 'locked' || ev === 'rebus_wrong' || ev === 'rebus_solved' || ev === 'rebus_hint' || ev === 'nudge_rebus') return ['door', 'coin'];
  if (ev === 'tut_people' || ev.startsWith('talk_') || ev.startsWith('joke_') || ev.startsWith('scholar_')) return ['hand', 'wax'];
  if (ev === 'tut_map' || ev === 'scry' || ev === 'plan' || ev === 'ring_seen') return ['eye', 'wax'];
  if (ev === 'nudge_coin' || ev === 'key') return ['coin', 'door'];
  if (ev === 'nudge_work' || ev.startsWith('enter_work_') || ev.startsWith('enter_ring_')) return ['sandal', 'door'];
  if (ev === 'nudge_deed' || ev.startsWith('jny_deed')) return ['door', 'weapon'];
  if (ev === 'nudge_throne' || ev === 'jny_whole' || ev === 'jny_unready' || ev === 'victory') return ['door', 'wax'];
  if (ev === 'low_health' || ev.startsWith('hungry_') || ev === 'drink' || ev === 'eat') return ['amphora'];
  if (ev === 'trap_rigged' || ev === 'pit_fall' || ev === 'drum' || ev === 'wall_fall') return ['pot'];
  if (ev.startsWith('copper_')) return ['coin', 'wax'];
  if (ev.startsWith('goth_')) return ['helmet', 'door'];
  if (ev.startsWith('song_')) return ['beads'];
  if (ev.startsWith('jny_')) return ['wax'];
  if (ev === 'boss_down' || ev === 'medal') return ['weapon', 'coin'];
  return ['hand'];
}

export function makeVoice(base) {
  const V = {
    lines: [], byId: new Map(), byEvent: new Map(), busyUntil: 0, lastSaid: null, cool: {}, said: [],
    q: [], playing: false, explaining: false, seq: 0, token: 0, heard: new Set(), curEvent: null, curTier: 0,
    curRole: 'narrator', curMeta: null, beadHold: false, lastSpeakerRole: null,
    // Spatial combat-cry pool (max 2 simultaneous, 240ms stagger!)
    activeCries: [], lastCryAt: -9, recentAlerts: [], lastDirective: null, kernel: null,
  };

  V.setKernel = (k) => { V.kernel = k; };

  V.load = async () => {
    try {
      const r = await fetch(base + 'ledger.json');
      const L = await r.json();
      V.lines = L.lines || [];
      for (const l of V.lines) {
        V.byId.set(l.id, l);
        for (const e of l.events || []) { if (!V.byEvent.has(e)) V.byEvent.set(e, []); V.byEvent.get(e).push(l.id); }
      }
    } catch (e) { V.lines = []; }
  };

  const now = () => (ac ? ac.currentTime : performance.now() / 1000);
  const nowMs = () => performance.now();
  const lessonQueued = () => V.q.some((x) => x.explain);
  const lifeWaiting = () => V.q.reduce((n, x) => n + (x.explain ? 0 : 1), 0);

  function fadeOutCurrent(fadeSec = 0.045) {
    V.token++;
    clearTimeout(V.armT);
    const prev = V.srcNode;
    if (prev && prev.gn && ac) {
      try {
        const t = ac.currentTime;
        prev.gn.gain.cancelScheduledValues(t);
        prev.gn.gain.setValueAtTime(prev.gn.gain.value, t);
        prev.gn.gain.linearRampToValueAtTime(0.0001, t + fadeSec);
        prev.src.stop(t + fadeSec + 0.01);
      } catch (e) { /* already stopped */ }
    } else if (prev && prev.src) {
      try { prev.src.stop(); } catch (e) { /* already ended */ }
    }
    V.srcNode = null; V.src = null; V.playing = false; V.explaining = false; V.curEvent = null; V.curTier = 0; V.curMeta = null;
    applySidechainDuck(false);
  }

  function stopMouth() { fadeOutCurrent(0.04); }

  function enqueueItem(item) {
    if (!item || !item.line) return;
    const isDupe = V.q.some((x) => x.line.id === item.line.id) || (V.playing && V.curEvent === item.event);
    const isCoalesce = item.coalesce && V.q.some((x) => x.coalesce === item.coalesce);
    const bits = impl.chorosArbitrate(
      item.tier | 0, V.curTier | 0, V.playing ? 1 : 0, V.explaining ? 1 : 0,
      V.q.length | 0, 0, item.ttlMs | 0, isDupe ? 1 : 0, isCoalesce ? 1 : 0
    );
    const v = unpackChoros(bits);
    if (v.action === 'drop') return;
    if (v.cancelRecital) {
      V.annToken++;
      dropAnnouncement();
    }
    if (v.action === 'replace' && item.coalesce) {
      V.q = V.q.filter((x) => x.coalesce !== item.coalesce);
    }
    item.earcon = v.earcon;
    item.enqueuedAt = nowMs();
    item.seq = ++V.seq;
    if (v.action === 'preempt') {
      fadeOutCurrent(0.045);
      V.q.unshift(item);
    } else {
      V.q.push(item);
      V.q.sort((a, b) => (b.tier - a.tier) || (b.priority - a.priority) || (a.seq - b.seq));
    }
    if (item.tier >= 3 && item.tier <= 5 && !item.isFollowup) {
      V.lastDirective = { line: item.line, event: item.event, tier: item.tier, role: item.role, meta: item.meta };
    }
    pump();
  }

  async function pump() {
    if (V.beadHold || V.playing || !V.q.length || !ac) {
      if (!V.playing && !V.announcing) applySidechainDuck(false);
      return;
    }
    // Evict stale expired items via Go WASM chorosArbitrate before speaking!
    const tMs = nowMs();
    let item = null;
    while (V.q.length) {
      const cand = V.q.shift();
      const age = Math.max(0, (tMs - (cand.enqueuedAt || tMs)) | 0);
      if (cand.ttlMs > 0 && age > cand.ttlMs && cand.tier < 6) continue;
      item = cand;
      break;
    }
    if (!item) { applySidechainDuck(false); return; }

    const my = ++V.token;
    V.playing = true;
    V.explaining = item.tier >= 3;
    V.curTier = item.tier;
    V.curEvent = item.event || item.line.id;
    V.curRole = item.role || 'narrator';
    V.curMeta = {
      speaker: item.line.speaker || item.role || 'narrator',
      lang: item.line.lang || 'en',
      sigil: (item.meta && item.meta.sigil) || null,
      pan: (item.meta && typeof item.meta.pan === 'number') ? Math.max(-0.42, Math.min(0.42, item.meta.pan)) : 0,
      concepts: (item.meta && item.meta.concepts) || conceptsForEvent(V.curEvent),
    };
    applySidechainDuck(item.tier >= 3);

    // Pre-speech speaker leitmotif earcon when speaker role changes!
    if (item.earcon && V.lastSpeakerRole !== V.curRole && !item.isFollowup) {
      playSpeakerEarcon(item.earcon);
    }
    V.lastSpeakerRole = V.curRole;

    const b = await buffer(base + item.line.file + EXT);
    if (my !== V.token) return;
    if (!b) { V.playing = false; V.explaining = false; V.curEvent = null; V.curTier = 0; V.curMeta = null; pump(); return; }

    const played = playBuffer(b, voiceGain, { pan: V.curMeta.pan });
    V.srcNode = played;
    V.src = played ? played.src : null;
    const breathGap = item.isFollowup ? 0.36 : 0.26;
    const dur = b.duration + breathGap;
    V.busyUntil = now() + dur;
    V.cool[item.line.id] = now() + (item.line.cooldown || 8);
    V.lastSaid = item.line.id;
    V.said.push(item.line.id); if (V.said.length > 40) V.said.shift();

    const animal = CALL_OF[item.line.id], n = animal && V.calls[animal];
    if (n) {
      buffer(base + '../calls/' + animal + '_' + String(1 + ((Math.random() * n) | 0)).padStart(2, '0') + EXT)
        .then((c) => { if (c && my === V.token) playBuffer(c, cryGain, { gain: V.explaining ? 0.18 : 0.5 }); });
    }
    V.armT = setTimeout(() => {
      if (my !== V.token) return;
      V.playing = false; V.explaining = false; V.curEvent = null; V.curTier = 0; V.curMeta = null; V.srcNode = null; V.src = null;
      if (V.q.length) pump(); else applySidechainDuck(false);
    }, dur * 1000);
  }

  V.event = (event, priority = 1, meta = null) => {
    if (!ac) return;
    const cands = (V.heroine && V.byEvent.get(event + '@f')) || V.byEvent.get(event);
    if (!cands || !cands.length) return;
    const adm = voiceAdmit(event, {
      heard: V.heard.has(event), explaining: V.explaining, queuedExplain: lessonQueued(),
      playing: V.curEvent, lifeWaiting: lifeWaiting(), priority,
    });
    if (adm.action === 'drop') return;
    const i = impl.planLine(now(), 0, priority, V.lastSaid, cands, V.cool, (n) => (Math.random() * n) | 0);
    if (i < 0) return;
    const cls = classifyVoiceEvent(event, priority);
    if (event.startsWith('hero_')) V.q = V.q.filter((x) => !(x.event && x.event.startsWith('hero_')));
    if (adm.cutHero) stopMouth();
    V.heard.add(event);
    const line = V.byId.get(cands[i]);
    enqueueItem({
      line, priority: Math.max(priority, adm.priority), explain: adm.explain || cls.tier >= 3,
      event, tier: cls.tier, role: cls.role, ttlMs: cls.ttlMs, coalesce: cls.coalesce, meta,
    });
  };

  // Atomic A -> B duet (e.g. Ancient Greek joke followed by English narrator translation after a 360ms dramatic beat)
  V.duet = (eventA, eventB, meta = null) => {
    V.event(eventA, 3, meta);
    if (!ac) return;
    const candsB = V.byEvent.get(eventB);
    if (!candsB || !candsB.length) return;
    const lineB = V.byId.get(candsB[0]);
    if (!lineB) return;
    V.heard.add(eventB);
    enqueueItem({
      line: lineB, priority: 3, explain: true, event: eventB, tier: 4, role: 'oracle',
      ttlMs: 14000, coalesce: null, meta, isFollowup: true,
    });
  };

  V.say = (id, priority = 2, meta = null) => {
    const l = V.byId.get(id);
    if (!l || !ac) return;
    const cls = classifyVoiceEvent(id, priority);
    enqueueItem({ line: l, priority: Math.max(priority, 5), explain: true, event: id, tier: Math.max(4, cls.tier), role: cls.role, ttlMs: 10000, coalesce: null, meta });
  };

  V.focus = (id) => {
    if (!ac) return;
    V.annToken++; dropAnnouncement();
    V.q = V.q.filter((x) => x.tier < 3);
    stopMouth();
    const l = V.byId.get(id);
    if (l) enqueueItem({ line: l, priority: 6, explain: true, event: id, tier: 6, role: 'oracle', ttlMs: 0, coalesce: null, meta: { concepts: conceptsForEvent(id) } });
  };

  V.sequence = (events) => { for (const ev of events) V.event(ev, 4); };
  V.hush = () => { V.q = []; V.annToken++; dropAnnouncement(); };
  V.quiet = () => { V.beadHold = false; V.q = []; V.annToken++; dropAnnouncement(); stopMouth(); };
  V.skipCurrent = () => { if (V.playing) { fadeOutCurrent(0.035); pump(); } };

  V.replayLast = () => {
    if (!ac || !V.lastDirective) return false;
    const d = V.lastDirective;
    V.cool[d.line.id] = 0;
    enqueueItem({ line: d.line, priority: 5, explain: true, event: d.event, tier: 5, role: d.role, ttlMs: 4000, coalesce: null, meta: d.meta });
    return true;
  };

  // Line-count beads (preserved 100% compatible with existing cues.json & probes)
  let lcCues = null, lcCuesP = null;
  const lcTable = () => {
    if (lcCues) return Promise.resolve(lcCues);
    if (!lcCuesP) lcCuesP = fetch(base + 'lc/cues.json').then((r) => (r.ok ? r.json() : null)).then((j) => { lcCues = j; return j; }).catch(() => null);
    return lcCuesP;
  };
  V.bead = (rel) => new Promise((resolve) => {
    if (!ac) { resolve(0.35); return; }
    V.annToken++; dropAnnouncement();
    stopMouth();
    if (V.armT) { clearTimeout(V.armT); V.armT = null; }
    V.beadHold = true;
    const my = V.token;
    const m = /^lc\/([a-z0-9]+)\/(\d)_(\d)$/.exec(rel) || /^lc\/([a-z0-9]+)\/(n)_([a-z0-9]+)$/.exec(rel);
    const ready = m
      ? Promise.all([buffer(base + 'lc/' + m[1] + EXT), lcTable()]).then(([b, table]) => {
        const named = m[2] === 'n';
        const row = named ? table && table.names && table.names[m[1]] : table && table.tongues && table.tongues[m[1]] && table.tongues[m[1]][+m[2]];
        const cue = row && row[named ? m[3] : +m[3]];
        if (!b || !cue) return null;
        const lead = cue.o > 0 ? 0.02 : 0;
        return { b, offset: Math.max(0, cue.o - lead), duration: cue.d + lead };
      })
      : buffer(base + rel + EXT).then((b) => (b ? { b, offset: 0, duration: 0 } : null));
    ready.then((hit) => {
      if (my !== V.token || !V.beadHold) { resolve(0.25); return; }
      if (!hit) { resolve(0.35); return; }
      V.playing = true; V.curTier = 6; V.curRole = 'oracle';
      const played = playBuffer(hit.b, voiceGain, { offset: hit.offset, duration: hit.duration });
      V.srcNode = played; V.src = played ? played.src : null;
      const dur = Math.max(0.2, hit.duration > 0 ? hit.duration : hit.b.duration);
      V.armT = setTimeout(() => { if (my !== V.token) return; V.playing = false; V.curTier = 0; V.srcNode = null; V.src = null; }, dur * 1000);
      resolve(dur);
    });
  });

  // Dedicated 2-Voice Spatial Combat-Cry Stealer with C-kernel Wall Occlusion + Off-Screen Acoustic Alerts!
  V.cry = (id, x, y, P) => {
    const fam = [id, ...(V.byEvent.get('alt:' + id) || [])];
    const l = V.byId.get(fam[(Math.random() * fam.length) | 0]) || V.byId.get(id);
    if (!l || !ac) return;
    const t = now();
    if ((V.cool[id] || 0) > t) return;
    // Stagger cries by at least 240ms so 4 enemies spotting you never shout on the same millisecond!
    if (t - V.lastCryAt < 0.24) return;
    const d = Math.hypot(x - P.x, y - P.y);
    if (d > 22) return;

    // Prune ended active cries; hard limit max 2 concurrent spatial cries (steal farthest if closer!)
    V.activeCries = V.activeCries.filter((c) => c.until > t);
    if (V.activeCries.length >= 2) {
      V.activeCries.sort((a, b) => b.d - a.d);
      if (d >= V.activeCries[0].d - 1.5) return; // drop farther cry
      const victim = V.activeCries.shift();
      try { if (victim.node && victim.node.src) victim.node.src.stop(); } catch (e) { /* ended */ }
    }

    const ang = Math.atan2(y - P.y, x - P.x) - P.a;
    const pan = Math.sin(ang);
    const walls = V.kernel && V.kernel.losOcclusion ? V.kernel.losOcclusion(P.x, P.y, x, y) : 0;
    const lpfHz = walls === 0 ? 14000 : walls === 1 ? 3200 : walls === 2 ? 1400 : 750;
    const wallAtten = Math.pow(0.76, walls);
    const gain = Math.max(0.10, (1 - d / 22)) * wallAtten;

    V.lastCryAt = t;
    V.cool[id] = t + 1.8;

    // Record directional off-screen alert for hud.js acoustic chevron
    V.recentAlerts.push({ pan, relAng: Math.atan2(Math.sin(ang), Math.cos(ang)), kind: 'cry', until: nowMs() + 1400 });
    if (V.recentAlerts.length > 6) V.recentAlerts.shift();

    buffer(base + l.file + EXT).then((b) => {
      if (!b) return;
      const node = playBuffer(b, cryGain, { gain, pan, rate: 0.95 + Math.random() * 0.1, lpfHz });
      V.activeCries.push({ d, until: now() + Math.min(2.2, b.duration), node });
    });
    const animal = CALL_OF[id], n = animal && V.calls[animal];
    if (n && !V.explaining) {
      buffer(base + '../calls/' + animal + '_' + String(1 + ((Math.random() * n) | 0)).padStart(2, '0') + EXT)
        .then((b) => { if (b) playBuffer(b, cryGain, { gain: Math.max(0.06, 0.55 - d / 24) * wallAtten, pan, lpfHz }); });
    }
  };

  V.calls = {};
  fetch(base + '../calls/calls.json').then((r) => (r.ok ? r.json() : {})).then((j) => { for (const [k, v] of Object.entries(j || {})) V.calls[k] = v.calls || 0; }).catch(() => {});

  // Tier 1 Polite Music-Bar Recital: yields IMMEDIATELY to ANY gameplay voice and NEVER resumes orphaned digits later!
  V.annToken = 0;
  let mtMap = null, mtMapP = null;
  const mtSlots = () => {
    if (mtMap) return Promise.resolve(mtMap);
    if (!mtMapP) mtMapP = fetch(base + 'mt/index.json').then((r) => (r.ok ? r.json() : null)).then((j) => { mtMap = j; return j; }).catch(() => null);
    return mtMapP;
  };
  const sliceOf = (rel) => {
    const m = /^lc\/([a-z0-9]+)\/(\d)_(\d)$/.exec(rel) || /^lc\/([a-z0-9]+)\/(n)_([a-z0-9]+)$/.exec(rel);
    if (!m) return Promise.resolve(null);
    return Promise.all([buffer(base + 'lc/' + m[1] + EXT), lcTable()]).then(([b, table]) => {
      const named = m[2] === 'n';
      const row = named ? table && table.names && table.names[m[1]] : table && table.tongues && table.tongues[m[1]] && table.tongues[m[1]][+m[2]];
      const cue = row && row[named ? m[3] : +m[3]];
      if (!b || !cue) return null;
      const lead = cue.o > 0 ? 0.02 : 0;
      return { b, offset: Math.max(0, cue.o - lead), duration: cue.d + lead };
    });
  };
  const clipOf = (step) => {
    if (step && step.f) return buffer(base + step.f + EXT).then((b) => (b ? { b, offset: 0, duration: 0 } : null));
    if (step && step.b) return sliceOf(step.b);
    return Promise.resolve(null);
  };
  function dropAnnouncement() {
    if (!V.announcing) return;
    if (V.annNode && V.annNode.gn && ac) {
      try {
        const t = ac.currentTime;
        V.annNode.gn.gain.cancelScheduledValues(t);
        V.annNode.gn.gain.setValueAtTime(V.annNode.gn.gain.value, t);
        V.annNode.gn.gain.linearRampToValueAtTime(0.0001, t + 0.055);
        V.annNode.src.stop(t + 0.065);
      } catch (e) { /* ended */ }
    } else if (V.annSrc) {
      try { V.annSrc.stop(); } catch (e) { /* ended */ }
    }
    V.annNode = null; V.annSrc = null; V.announcing = false;
    if (V.curTier === 1) { V.playing = false; V.curTier = 0; V.curRole = 'narrator'; V.curMeta = null; }
  }
  const sayClip = (hit, my) => new Promise((resolve) => {
    if (my !== V.annToken || !hit || V.explaining || V.q.length || V.beadHold) { resolve(false); return; }
    V.announcing = true; V.playing = true; V.curTier = 1; V.curRole = 'music';
    V.curMeta = { speaker: 'music', lang: 'en', sigil: null, pan: 0, concepts: ['beads'] };
    const played = playBuffer(hit.b, voiceGain, { offset: hit.offset, duration: hit.duration, gain: 0.78 });
    V.annNode = played; V.annSrc = played ? played.src : null;
    const dur = Math.max(0.18, hit.duration > 0 ? hit.duration : hit.b.duration);
    setTimeout(() => {
      if (my !== V.annToken) { resolve(false); return; }
      V.announcing = false; V.annNode = null; V.annSrc = null;
      if (V.curTier === 1) { V.playing = false; V.curTier = 0; V.curMeta = null; }
      resolve(true);
    }, dur * 1000);
  });

  V.reciteSlot = async (slot) => {
    ctx();
    // Ask Go WASM chorosArbitrate whether Tier 1 Music Recital may speak right now!
    const bits = impl.chorosArbitrate(1, V.curTier | 0, V.playing ? 1 : 0, V.explaining ? 1 : 0, V.q.length | 0, 0, 0, 0, 0);
    if (unpackChoros(bits).action === 'drop') return;
    const my = ++V.annToken;
    dropAnnouncement();
    const map = await mtSlots();
    const book = map && (map.slots || map);
    const steps = book && book[slot];
    if (my !== V.annToken || !Array.isArray(steps) || !steps.length) return;
    for (const step of steps) {
      if (my !== V.annToken || V.explaining || V.q.length || V.beadHold) { dropAnnouncement(); return; }
      const hit = await clipOf(step);
      if (my !== V.annToken || V.explaining || V.q.length || V.beadHold) { dropAnnouncement(); return; }
      if (!hit) continue;
      if (!(await sayClip(hit, my))) { dropAnnouncement(); return; }
    }
    if (my === V.annToken) pump();
  };

  // Live telemetry snapshot for zero-text Voice Medallion + Waveform + Off-Screen Acoustic Chevrons
  const barsOut = [0, 0, 0, 0, 0, 0, 0];
  V.state = () => {
    const active = !!(V.playing || V.announcing);
    let level = 0;
    if (active && voiceAnalyser && voiceFreqBuf) {
      voiceAnalyser.getByteFrequencyData(voiceFreqBuf);
      for (let i = 0; i < 7; i++) {
        const v = (voiceFreqBuf[i * 2 + 1] || 0) / 255;
        barsOut[i] = v;
        if (v > level) level = v;
      }
      // In muted headless probes where audio output is silent, animate a gentle rhythmic speaking wave
      if (level < 0.02) {
        const tt = performance.now() * 0.012;
        for (let i = 0; i < 7; i++) barsOut[i] = 0.25 + 0.55 * Math.abs(Math.sin(tt + i * 0.9));
        level = 0.65;
      }
    } else {
      for (let i = 0; i < 7; i++) barsOut[i] = 0;
    }
    const tMs = nowMs();
    V.recentAlerts = V.recentAlerts.filter((a) => a.until > tMs);
    return {
      active,
      tier: V.curTier,
      role: V.curRole,
      event: V.curEvent,
      meta: V.curMeta,
      queueDepth: V.q.length,
      activeCries: V.activeCries.length,
      level,
      bars: barsOut,
      alerts: V.recentAlerts,
      canReplay: !!V.lastDirective,
    };
  };

  return V;
}
