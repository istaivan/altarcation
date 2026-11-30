// choros_voice_check.mjs: Headless verification of v2.00 CHOROS 6-pillar vocal flow engine.
// Verifies Go WASM twin parity, 6-tier priority arbitration, music recital instant-yield,
// stale-TTL eviction, semantic work coalescing, pictographic concepts, and C-kernel acoustic occlusion.
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const tw = await import(pathToFileURL(path.join(root, 'live/src/twins.js')).href);
const audio = await import(pathToFileURL(path.join(root, 'live/src/audio.js')).href);

const fail = [];
let checks = 0;
const assert = (cond, msg) => { checks++; if (!cond) fail.push(msg); };

// 1. Music Recital (Tier 1) NEVER interrupts or queues when foreground voice is active or queued
{
  const vBusy = tw.unpackChoros(tw.chorosArbitrate(1, 3, 1, 1, 0, 0, 0, 0, 0));
  assert(vBusy.action === 'drop', 'Tier 1 recital must drop while Tier 3 speaks');
  const vQueued = tw.unpackChoros(tw.chorosArbitrate(1, 0, 0, 0, 2, 0, 0, 0, 0));
  assert(vQueued.action === 'drop', 'Tier 1 recital must drop while queue non-empty');
  const vQuiet = tw.unpackChoros(tw.chorosArbitrate(1, 0, 0, 0, 0, 0, 0, 0, 0));
  assert(vQuiet.action === 'queue' && !vQuiet.duckRoom, 'Tier 1 recital plays when completely quiet');
}

// 2. Any gameplay speech (Tier 2..6) cancels an active Tier 1 Music Recital immediately!
for (const tier of [2, 3, 4, 5, 6]) {
  const v = tw.unpackChoros(tw.chorosArbitrate(tier, 1, 1, 0, 0, 0, 5000, 0, 0));
  assert(v.action === 'preempt' && v.cancelRecital, `Tier ${tier} must preempt & cancel active Tier 1 music recital`);
}

// 3. Tactical urgent (Tier 5) preempts minor reactive bark (Tier 2) but queues politely behind NPC (Tier 4)
{
  const overLife = tw.unpackChoros(tw.chorosArbitrate(5, 2, 1, 0, 0, 0, 4500, 0, 0));
  assert(overLife.action === 'preempt' && overLife.earcon === 3, 'Tier 5 must preempt Tier 2 reactive bark with warning earcon');
  const behindNpc = tw.unpackChoros(tw.chorosArbitrate(5, 4, 1, 1, 0, 0, 4500, 0, 0));
  assert(behindNpc.action === 'queue' && behindNpc.duckRoom, 'Tier 5 must wait politely behind active Tier 4 NPC');
}

// 4. Stale TTL eviction drops expired lines
{
  const stale = tw.unpackChoros(tw.chorosArbitrate(3, 0, 0, 0, 0, 15000, 12000, 0, 0));
  assert(stale.action === 'drop', 'Expired TTL line must drop');
}

// 5. Semantic coalescing replaces unplayed queued work/ring intro
{
  const coal = tw.unpackChoros(tw.chorosArbitrate(3, 3, 1, 1, 1, 0, 12000, 0, 1));
  assert(coal.action === 'replace', 'Coalescing Tier 3 work intro must replace queued older work intro');
}

// 6. Event classifier & zero-text pictographic concept icons
{
  assert(audio.classifyVoiceEvent('low_health').tier === 5, 'low_health -> Tier 5');
  assert(audio.classifyVoiceEvent('talk_phidias').tier === 4 && audio.classifyVoiceEvent('talk_phidias').role === 'npc', 'talk_phidias -> Tier 4 npc');
  assert(audio.classifyVoiceEvent('enter_work_knossos').coalesce === 'work', 'enter_work -> work coalesce');
  assert(audio.classifyVoiceEvent('hero_medea').tier === 6, 'hero_medea -> Tier 6');
  for (const ev of ['tut_move', 'tut_lock', 'locked', 'talk_phidias', 'low_health', 'trap_rigged', 'nudge_coin', 'goth_b01']) {
    const c = audio.conceptsForEvent(ev);
    assert(Array.isArray(c) && c.length >= 1, `conceptsForEvent(${ev}) empty`);
  }
}

// 7. C-kernel acoustic wall occlusion
{
  const k = tw.makeKernel();
  k.setSize(16, 16);
  for (let y = 0; y < 16; y++) k.cells[y * tw.GRID_MAX + 8] = 1; // vertical wall at x=8
  assert(k.losOcclusion(2.5, 5.5, 6.5, 5.5) === 0, 'open room should have 0 wall occlusion');
  assert(k.losOcclusion(2.5, 5.5, 12.5, 5.5) >= 1, 'across wall should have >= 1 wall occlusion');
  assert(k.trapZone(4.0, 4.0, 4.5, 4.2, 0.8) === 1, 'inside trap zone');
  assert(k.trapZone(4.0, 4.0, 6.5, 4.2, 0.8) === 0, 'outside trap zone');
}

if (fail.length) {
  console.log('CHOROS FAIL: ' + fail.join(' | '));
  process.exit(1);
}
console.log(`CHOROS VOICE PASS: ${checks} assertions · 6-tier mutex · recital yield · TTL · coalescing · wall occlusion (v2.00)`);
