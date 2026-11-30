// rig_pose.js: THE PAPER-DOLL RIG, pose half (DPS generic, no imports, no engine): body plans, gaits, the torso's
// own motion and the people's gestures, as plain numbers. live/src/rig.js draws them with three.js; the DPS kit's
// phaser_rig.js draws them with Phaser 3 Containers. Angles are radians, counter-clockwise, y up.
// the body plan of every creature in the bestiary (by id); people default to 'robed', armed humans to 'biped'
export const PLAN_OF = {
  quad: 'centaur cretan_bull boar hind mare lapith_horse apollo_wolf frieze_horse lion quadriga_horse marble_lion bull homa_griffin cerberus panther aurochs sirrush griffin hound lioness mastiff onager great_lion verraco_boar verraco_bull numantine_wolf lamassu horse great_lamassu wolf elephant deer gazelle fox ram irish_elk',
  biped: 'geryon giant porphyrion amazon immortal legionary archer charun apkallu giant_of_carn cairn_wight tower_guardian minotaur monkey',
  bird: 'stymphalian owl eagle chough vulture anzu',
  serpent: 'snake naga',
  swim: 'dolphin seal sea_horse',
  arthropod: 'scorpion',
};
const PLAN_BY_ID = {};
for (const [plan, ids] of Object.entries(PLAN_OF)) for (const id of ids.split(' ')) PLAN_BY_ID[id] = plan;
export function planFor(def) { return def.plan || PLAN_BY_ID[def.id] || (def.friendly ? 'robed' : def.human ? 'biped' : 'quad'); }

// gaits: phase offsets per leg key; swing/knee in radians; stride in leg lengths; bob in heights (bobN bumps a cycle)
export const GAITS = {
  quad: [
    { name: 'walk', upto: 0.45, off: { hind_n: 0, fore_n: 0.25, hind_f: 0.5, fore_f: 0.75 }, swing: 0.3, knee: 0.55, stride: 2.0, bob: 0.018, bobN: 2, pitch: 0.02 },
    { name: 'trot', upto: 0.8, off: { hind_n: 0, fore_f: 0, hind_f: 0.5, fore_n: 0.5 }, swing: 0.45, knee: 0.8, stride: 2.8, bob: 0.03, bobN: 2, pitch: 0.025 },
    { name: 'gallop', upto: 99, off: { hind_n: 0, hind_f: 0.08, fore_n: 0.42, fore_f: 0.5 }, swing: 0.72, knee: 1.0, stride: 4.2, bob: 0.05, bobN: 1, pitch: 0.1, stretch: 0.04 },
  ],
  biped: [
    { name: 'walk', upto: 0.6, off: { l: 0, r: 0.5 }, swing: 0.38, knee: 0.6, stride: 1.5, bob: 0.022, bobN: 2, lean: 0.03, arm: 0.35 },
    { name: 'run', upto: 99, off: { l: 0, r: 0.5 }, swing: 0.75, knee: 1.2, stride: 2.4, bob: 0.045, bobN: 2, lean: 0.12, arm: 0.8 },
  ],
  robed: [{ name: 'walk', upto: 99, off: { l: 0, r: 0.5 }, swing: 0.22, knee: 0.3, stride: 1.3, bob: 0.015, bobN: 2, lean: 0.02, arm: 0.25, hem: 0.07 }],
  arthropod: [{ name: 'skitter', upto: 99, off: { a: 0, b: 0.5 }, swing: 0.35, knee: 0.4, stride: 0.7, bob: 0.01, bobN: 2 }],
  bird: [{ name: 'fly', upto: 99, off: {}, swing: 0, knee: 0, stride: 3, bob: 0.06, bobN: 1, flap: 0.9 }],
  serpent: [{ name: 'slither', upto: 99, off: {}, swing: 0, knee: 0, stride: 1.2, bob: 0, bobN: 1, wave: 0.05 }],
  swim: [{ name: 'swim', upto: 99, off: {}, swing: 0, knee: 0, stride: 1.6, bob: 0.02, bobN: 1, wave: 0.04, pitch: 0.06 }],
};
// where paper limbs hang on a card (u across, fraction of width; legs from the card's own lowest opaque edge)
export const LAYOUT = {
  quad: { lift: 0.22, legs: [['hind_n', 0.27, 1], ['hind_f', 0.35, 0], ['fore_n', 0.65, 1], ['fore_f', 0.73, 0]], legW: 0.085 },
  biped: { lift: 0.34, legs: [['l', 0.42, 1], ['r', 0.58, 0]], legW: 0.12, arms: 0.3 },
  robed: { lift: 0.0, legs: [], arms: 0.3 },
  arthropod: { lift: 0.12, legs: [['a', 0.28, 1], ['b', 0.36, 0], ['a', 0.46, 1], ['b', 0.54, 0], ['a', 0.64, 1], ['b', 0.72, 0]], legW: 0.04 },
  bird: { lift: 0.15, legs: [], wings: 0.38 },
  serpent: { lift: 0, legs: [], strips: 7 },
  swim: { lift: 0.1, legs: [], strips: 6 },
};
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- pure half: the pose of one frame
// input: { speed, speedMax, legLen (one unit for all three: feet stay planted), face (+1 the picture looks right), pain 0..1, strike 0..1,
//          ranged, slip 0..1, gesture: null | { kind: 'wave'|'point'|'talk'|'bow', side: -1|1, rise }, seed }
export function step(st, plan, inp, dt) {
  st.t = (st.t || 0) + dt;
  st.v = (st.v || 0) + ((inp.speed || 0) - (st.v || 0)) * Math.min(1, dt * 8);
  const gaits = GAITS[plan] || GAITS.quad, ratio = st.v / Math.max(0.05, inp.speedMax || 1);
  let g = gaits.find((q) => ratio <= q.upto * (st.gait === q.name ? 1.08 : 1)) || gaits[gaits.length - 1];
  st.gait = g.name;
  const moving = ratio > 0.08 || plan === 'bird';
  st.amp = (st.amp || 0) + ((moving ? 1 : 0) - (st.amp || 0)) * Math.min(1, dt * 5);
  st.phase = ((st.phase || 0) + (st.v * dt) / Math.max(0.05, g.stride * (inp.legLen || 0.25)) + (plan === 'serpent' || plan === 'swim' ? dt * 0.25 : 0)) % 1;
  const F = inp.face || 1, A = st.amp, ph = st.phase, t = st.t, s = inp.seed || 0;
  const pose = { torso: { x: 0, y: 0, rot: 0, sx: 1, sy: 1 }, legs: {}, arms: { n: 0, f: 0, ne: 0, fe: 0 }, head: 0, hem: 0, wings: 0, strips: null };
  for (const [key, off] of Object.entries(g.off)) {
    const c = TAU * (ph + off);
    pose.legs[key] = { a: F * g.swing * Math.sin(c) * A, k: -F * g.knee * Math.max(0, Math.cos(c)) * A };
  }
  const T = pose.torso;
  T.y = g.bob * A * (g.bobN === 2 ? Math.abs(Math.sin(TAU * ph)) : 0.5 + 0.5 * Math.sin(TAU * ph));
  T.rot = F * (g.pitch || 0) * A * Math.sin(TAU * (ph + 0.25)) - F * (g.lean || 0) * A;
  if (g.stretch) { const e = Math.sin(TAU * ph) * A * g.stretch; T.sx += e; T.sy -= e * 0.5; }
  // the torso when nobody is going anywhere: it breathes and shifts its weight (bigger creatures breathe slower)
  const br = Math.sin(t * TAU / (2.4 + (inp.size || 1) * 0.6) + s);
  T.sy *= 1 + 0.013 * br; T.sx *= 1 - 0.006 * br;
  T.x += 0.012 * Math.sin(t * 0.7 + s * 3) * (1 - A);
  T.rot += 0.016 * Math.sin(t * 0.45 + s * 5) * (1 - A);
  pose.head = 0.035 * Math.sin(t * 0.9 + s) * (1 - A) + 0.02 * Math.sin(TAU * ph * 2) * A;
  pose.hem = (g.hem || 0) * Math.sin(TAU * ph) * A + 0.01 * Math.sin(t * 1.3 + s);
  if (g.arm) { pose.arms.n = -F * g.arm * Math.sin(TAU * ph) * A; pose.arms.f = F * g.arm * Math.sin(TAU * ph) * A; pose.arms.ne = pose.arms.fe = -F * 0.25 * A; }
  if (g.flap) { const f = Math.sin(t * TAU * (3 + ratio * 2)); pose.wings = F * (-Math.PI / 2 - g.flap * (0.5 + 0.5 * f)); T.y += g.bob * (0.5 + 0.5 * Math.sin(t * TAU * 3 + 1)); }
  if (g.wave) { pose.strips = []; for (let k = 0; k < 8; k++) pose.strips.push(g.wave * Math.sin(TAU * (ph * 1.5 - k / 7))); }
  // hit, bite, shoot, skid
  const p = inp.pain || 0, k = inp.strike || 0;
  T.rot += F * 0.18 * p; T.sx *= 1 + 0.05 * p; T.sy *= 1 - 0.06 * p;
  if (k > 0) {
    if (plan === 'biped' || plan === 'robed') { pose.arms.n = F * (inp.ranged ? 1.5 : 2.2 * k); pose.arms.ne = inp.ranged ? 0 : -F * 0.6 * k; pose.arms.f = inp.ranged ? -F * 0.7 : pose.arms.f; pose.arms.fe = inp.ranged ? F * 1.4 : pose.arms.fe; T.rot -= F * 0.06 * k; }
    else { T.x += F * 0.08 * k; T.rot -= F * 0.12 * k; pose.head -= F * 0.15 * k; }
  }
  if (inp.slip) T.rot += 0.25 * Math.sin(t * 20) * inp.slip;
  // gestures (people): the near arm and the head do the talking
  const G = inp.gesture;
  st.gw = (st.gw || 0) + ((G ? 1 : 0) - (st.gw || 0)) * Math.min(1, dt * 6);
  if (G || st.gw > 0.01) {
    const w = st.gw, kind = G ? G.kind : st.lastKind;
    st.lastKind = kind;
    let a = 0, e = 0;
    if (kind === 'wave') { a = F * (2.5 + 0.35 * Math.sin(t * 9)); e = F * 0.5 * Math.sin(t * 9 + 1); pose.head += 0.06 * Math.sin(t * 3); }
    else if (kind === 'point') { a = (G ? G.side : 1) * (Math.PI / 2 + (G ? G.rise || 0 : 0)) * 0.94; pose.head += 0.05; }
    else if (kind === 'talk') { a = F * (0.7 + 0.35 * Math.sin(t * 7)); e = F * (0.5 + 0.3 * Math.sin(t * 5)); pose.head += 0.08 * Math.sin(t * 6); T.rot += 0.02 * Math.sin(t * 3.1); }
    else if (kind === 'bow') { T.rot -= F * 0.25; pose.head -= F * 0.2; }
    pose.arms.n = pose.arms.n * (1 - w) + a * w; pose.arms.ne = pose.arms.ne * (1 - w) + e * w;
  }
  return pose;
}

