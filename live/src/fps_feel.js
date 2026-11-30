// fps_feel.js — corridor feel and the conduct of the voice.
// Pure functions. No Three.js. selfCheck() is the gate.
//
// The voice has one mouth. A first explanation waits its turn and is not
// talked over, and the room ducks while it is waiting or speaking. A cry, a
// blow, a death, an omen — the hard knocks — may sit under that mouth once
// the lesson is done, and they may sit under each other. They never start a
// second narrator, and they never cut a lesson off mid-syllable.
// The formulas live in twins.js. A module replaces impl.* only after its gate.
import { impl, unpackAdmit } from './twins.js';

export const WATER_PAL = [0x2a6a78, 0x3c8ea6, 0x1e5566, 0x4aa0b4, 0x245e70];

// Narrator lines that are the noise of a life in the corridor, not a lesson.
// Anything else spoken through voice.event is an explanation and queues gently.
export const LIFE_EVENTS = new Set([
  'low_health', 'player_dies', 'stone_gaze', 'boss_down', 'chimera_fire',
  'thanatos_down', 'thanatos_leaves', 'fall', 'too_high', 'net', 'chains', 'chains_break',
  'pig', 'pig_gone', 'horses_tired', 'pegasus_tired', 'klepsydra_out', 'wall_fall', 'lair_down',
  'petrified', 'thalatta', 'eris', 'eris_gone', 'cyclopes', 'cyclopes_gone', 'upgrade',
  'ambient_frogs', 'hurt', 'death', 'medal', 'secret', 'drink', 'eat', 'sour_wine', 'spring',
  'pit_fall', 'drum', 'wrestle', 'kick', 'gorgon', 'thief', 'chariot_wreck', 'wax_melts',
  'medusa_reflect', 'wager_done', 'herm', 'moly_saves',
]);

// Said once as a lesson. Every later hearing is just the corridor talking.
export const FIRST_THEN_LIFE = new Set([
  'friendly_fire', 'locked', 'rebus_wrong', 'need_key', 'no_coin', 'trap_rigged',
]);

export function lineClass(event, heard = false) {
  if (!event) return 'explain';
  if (event.startsWith('cry_') || event.startsWith('omen_') || event.startsWith('hungry_')) return 'life';
  if (event === 'copper_good' || event === 'copper_reject') return 'life';
  if (FIRST_THEN_LIFE.has(event)) return heard ? 'life' : 'explain';
  if (LIFE_EVENTS.has(event)) return 'life';
  return 'explain';
}

// How a new event may enter the mouth. Never cuts a lesson. A repeat lesson
// is dropped while a lesson is already speaking or waiting, so hints do not
// pile up. Combat lines wait behind a lesson and are capped once several
// knocks are already waiting; a death (priority 3 or more) still keeps a place.
export function voiceAdmit(event, { heard = false, explaining = false, queuedExplain = false, playing = null, lifeWaiting = 0, priority = 1 } = {}) {
  const hero = !!(event && event.startsWith('hero_'));
  const kind = hero ? 2 : (lineClass(event, heard) === 'explain' ? 0 : 1);
  const bits = impl.mouthAdmit(kind, heard ? 1 : 0, explaining ? 1 : 0, queuedExplain ? 1 : 0,
    hero && playing === event ? 1 : 0, hero && playing && playing.startsWith('hero_') && playing !== event ? 1 : 0,
    lifeWaiting | 0, priority | 0);
  return unpackAdmit(bits);
}

// Hoplitodromos: armour keeps its speed and a turn scrubs it (the weight the
// Amiga corridor games were praised for, told as the race in armour).
export function hopliteSlide(vx, vy, wx, wy, dt, sprint) { return impl.hopliteSlide(vx, vy, wx, wy, dt, sprint); }

// A discus off marble: v' = v - 2 (v·n) n. One wall axis at a time.
export function diskosBounce(vx, vy, nx, ny) { return impl.diskosBounce(vx, vy, nx, ny); }

export function shearRoll(hurtT, t) {
  if (hurtT <= 0) return 0;
  return Math.sin(t * 48) * hurtT * 0.045;
}

// A tap is the old sling. A held whirl hits harder. Below a twitch, full base.
export function chargeScale(power) { return impl.chargeScale(power); }

// Indoors the lamp is the sky (oil burns). Outdoors the day is unchanged.
export function lampSight(indoors, oil, raised) {
  if (!indoors) return { intensity: 0, near: 40, far: 230, sun: 1, hemi: 1, drain: 0 };
  const lit = !!raised && oil > 1;
  if (lit) return { intensity: 18, near: 10, far: 78, sun: 0.55, hemi: 0.45, drain: 0.35 };
  return { intensity: 0.35, near: 2.2, far: 14, sun: 0.12, hemi: 0.1, drain: 0 };
}

export function cycleIndex(t, period, n) { return impl.cycleIndex(t, period, n); }

export function heliosHit(yaw, pitch, targetYaw, easy) { return impl.heliosHit(yaw, pitch, targetYaw, easy); }

export function gazeHits(px, py, wx, wy, face, distMax, halfArc) { return impl.gazeHits(px, py, wx, wy, face, distMax, halfArc); }

// Easy floor: only the tile under the foot. Hard floor: that tile and the next.
// The next tile is along the row, not back around onto the first.
export function tileStep(state, i, hard) {
  const n = state.length;
  if (n > 4) {
    const s = state.slice();
    if (i < 0 || i >= n) return s;
    s[i] = (s[i] + 1) % 3;
    if (hard && i + 1 < n) s[i + 1] = (s[i + 1] + 1) % 3;
    return s;
  }
  const t = [0, 0, 0, 0];
  for (let k = 0; k < n; k++) t[k] = state[k] | 0;
  const o = impl.tileRow(t[0], t[1], t[2], t[3], n, i, hard ? 1 : 0);
  const s = state.slice();
  for (let k = 0; k < n; k++) s[k] = o[k];
  return s;
}

export function tileSolved(state, goal) {
  return state.length === goal.length && state.every((v, i) => v === goal[i]);
}

// The briefing deck. Each page is a diagram (hud.js) and one voice id.
// The last page is the line count, spoken, never written.
export function briefTurn(i, dir, n) {
  const next = Math.max(0, Math.min((n | 0) - 1, (i | 0) + (dir | 0)));
  return { i: next, speak: next !== (i | 0) };
}

export const BRIEF = [
  { id: 'feet', voice: 'br_feet' },
  { id: 'eye', voice: 'br_eye' },
  { id: 'hand', voice: 'br_hand' },
  { id: 'sling', voice: 'br_sling' },
  { id: 'shield', voice: 'br_shield' },
  { id: 'lamp', voice: 'br_lamp' },
  { id: 'map', voice: 'br_map' },
  { id: 'rebus', voice: 'br_rebus' },
  { id: 'sun', voice: 'br_sun' },
  { id: 'mask', voice: 'br_mask' },
  { id: 'tiles', voice: 'br_tiles' },
  { id: 'mirror', voice: 'br_mirror' },
  { id: 'hold', voice: 'br_hold' },
  { id: 'count', voice: 'br_count' },
];

export function selfCheck() {
  const f = [];
  const a = hopliteSlide(0, 0, 3.6, 0, 0.05, false);
  if (!(a.vx > 1.5 && a.vx < 3.6)) f.push('slide from rest should be partial, got ' + a.vx);
  let v = { vx: 0, vy: 0 };
  for (let i = 0; i < 40; i++) v = hopliteSlide(v.vx, v.vy, 3.6, 0, 0.05, false);
  if (Math.abs(v.vx - 3.6) > 0.05) f.push('slide should reach the wish');
  const stopped = hopliteSlide(3.6, 0, 0, 0, 0.05, true);
  if (!(stopped.vx > 2.5 && stopped.vx < 3.6)) f.push('sprint should coast');
  const b = diskosBounce(4, 1, -1, 0);
  if (Math.abs(b.vx + 4) > 1e-6 || Math.abs(b.vy - 1) > 1e-6) f.push('bounce');
  if (shearRoll(0, 1) !== 0) f.push('no shear when unhurt');
  if (chargeScale(0) !== 1 || chargeScale(1) < 1.8) f.push('charge scale');
  const day = lampSight(false, 0, false), dark = lampSight(true, 0, true), lit = lampSight(true, 40, true);
  if (day.near !== 40 || dark.far > 20 || lit.intensity < 10 || lit.drain <= 0) f.push('lamp');
  if (cycleIndex(0, 1, 5) !== 0 || cycleIndex(0.99, 1, 5) !== 4) f.push('cycle');
  if (!heliosHit(0, 0, 0, true) || heliosHit(1, 0, 0, false) || !heliosHit(0, 0.2, 0, false)) f.push('helios');
  if (!gazeHits(2, 0, 0, 0, 0, 6, 0.4) || gazeHits(2, 2, 0, 0, 0, 6, 0.2)) f.push('gaze');
  const easy = tileStep([0, 0], 0, false);
  if (easy[0] !== 1 || easy[1] !== 0) f.push('easy tile');
  const hard = tileStep([0, 0, 0], 0, true);
  if (hard[0] !== 1 || hard[1] !== 1 || hard[2] !== 0) f.push('hard tile');
  const two = tileStep(hard, 2, true);
  if (!tileSolved(two, [1, 1, 1])) f.push('hard tile solves by first then last');
  if (lineClass('tut_move') !== 'explain' || lineClass('stone_gaze') !== 'life' || lineClass('omen_thunder') !== 'life') f.push('voice class');
  if (lineClass('enter_work_nineveh') !== 'explain' || lineClass('talk_phidias') !== 'explain' || lineClass('copper_pitch') !== 'explain') f.push('lesson class');
  if (lineClass('hungry_heracles') !== 'life' || lineClass('copper_reject') !== 'life' || lineClass('cry_lion') !== 'life') f.push('knock class');
  if (lineClass('friendly_fire') !== 'explain' || lineClass('friendly_fire', true) !== 'life') f.push('first then life');
  if (lineClass('locked', true) !== 'life') f.push('repeat hint is a knock');
  const first = voiceAdmit('tut_move', {});
  if (first.action !== 'queue' || !first.explain || first.cutHero) f.push('first lesson queues');
  const piled = voiceAdmit('tut_fire', { heard: true, explaining: true });
  if (piled.action !== 'drop') f.push('repeat lesson must not pile');
  const knock = voiceAdmit('chimera_fire', { explaining: true, priority: 1 });
  if (knock.action !== 'queue' || knock.explain || knock.cutHero) f.push('a knock waits, it does not cut');
  const room = voiceAdmit('chimera_fire', { priority: 1 });
  if (room.action !== 'queue' || room.explain) f.push('a knock may speak when nobody is teaching');
  const dead = voiceAdmit('player_dies', { lifeWaiting: 4, priority: 3 });
  if (dead.action !== 'queue') f.push('a death keeps its place');
  const stale = voiceAdmit('kick', { lifeWaiting: 4, priority: 0 });
  if (stale.action !== 'drop') f.push('stale knocks drop');
  const swap = voiceAdmit('hero_medea', { playing: 'hero_heracles' });
  if (!swap.cutHero) f.push('a new hero replaces the one speaking');
  const same = voiceAdmit('hero_heracles', { playing: 'hero_heracles', heard: true });
  if (same.action !== 'drop') f.push('the same hero does not restart');
  if (BRIEF[BRIEF.length - 1].id !== 'count' || BRIEF.some((p) => !p.voice)) f.push('brief deck');
  const stay = briefTurn(0, -1, BRIEF.length);
  if (stay.i !== 0 || stay.speak) f.push('brief stays on the first page');
  const mid = briefTurn(1, 1, BRIEF.length);
  if (mid.i !== 2 || !mid.speak) f.push('brief turns the page');
  const end = briefTurn(BRIEF.length - 1, 1, BRIEF.length);
  if (end.i !== BRIEF.length - 1 || end.speak) f.push('brief stops on the count');
  return f;
}
