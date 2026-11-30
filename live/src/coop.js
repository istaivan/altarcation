// coop.js: the second hoplite. Lighter than the first. Pure: no three, no DOM.
// Joins on the number pad or a gamepad. Walks, fights with a sling, eats, takes sling-stones.
// Beasts hunt whichever body is nearer. The journey, the rides, the wings and the rites stay with the first.
// A fall of the second does not end the run.

export function beside(x, y, a) {
  return { x: x - Math.cos(a) * 0.85, y: y - Math.sin(a) * 0.85, a };
}

// the body a beast should hunt. A second hoplite who is down does not draw them.
export function quarry(ax, ay, p, q) {
  if (!q || !(q.hp > 0)) return p;
  const dp = (p.x - ax) * (p.x - ax) + (p.y - ay) * (p.y - ay);
  const dq = (q.x - ax) * (q.x - ax) + (q.y - ay) * (q.y - ay);
  return dq < dp ? q : p;
}

// what the second hoplite may pick up. Keys, weapons, sights and the plan stay with the first.
export function mayTake(pickup) {
  if (!pickup) return null;
  if (pickup.heal) return 'eat';
  if (pickup.ammo === 'sling') return 'ammo';
  return null;
}

// the stadium sling duel. Both hoplites in the lane, sling stones only, first to five.
export const DUEL_TO = 5;

export function inLane(x, y, lane) {
  if (!lane) return false;
  return x >= lane.x0 && x <= lane.x1 && y >= lane.y0 && y <= lane.y1;
}
export function duelOn(p, q, lane) {
  return !!(p && q && p.hp > 0 && q.hp > 0 && inLane(p.x, p.y, lane) && inLane(q.x, q.y, lane));
}
export function rayHits(ox, oy, ang, wallD, tx, ty, r = 0.55) {
  const dx = Math.cos(ang), dy = Math.sin(ang);
  const rx = tx - ox, ry = ty - oy, along = rx * dx + ry * dy;
  if (along <= 0.45 || along > wallD) return false;
  return Math.abs(rx * dy - ry * dx) < r;
}
export function scoreHit(scores, who) {
  const s = { a: (scores && scores.a) | 0, b: (scores && scores.b) | 0, over: (scores && scores.over) || null };
  if (s.over || (who !== 'a' && who !== 'b')) return s;
  s[who] = Math.min(DUEL_TO, s[who] + 1);
  if (s[who] >= DUEL_TO) s.over = who;
  return s;
}

export function selfCheck() {
  const f = [];
  const p = { x: 0, y: 0, hp: 100 }, q = { x: 5, y: 0, hp: 100 };
  if (quarry(4, 0, p, q) !== q) f.push('coop: the nearer body');
  if (quarry(1, 0, p, q) !== p) f.push('coop: the farther body stays the first');
  if (quarry(4, 0, p, { x: 5, y: 0, hp: 0 }) !== p) f.push('coop: a fallen second draws nothing');
  if (mayTake({ heal: 10 }) !== 'eat' || mayTake({ ammo: 'sling', n: 12 }) !== 'ammo') f.push('coop: food and stones');
  if (mayTake({ key: 'owl' }) || mayTake({ weapon: 2 }) || mayTake({ sight: 'plan' }) || mayTake({ hook: true })) f.push('coop: the journey stays with the first');
  const b = beside(10, 10, 0);
  if (!(b.x < 10 && Math.abs(b.y - 10) < 1e-6)) f.push('coop: joins a step behind');
  const lane = { x0: 0, y0: 0, x1: 10, y1: 4 };
  if (!duelOn({ x: 2, y: 2, hp: 100 }, { x: 8, y: 2, hp: 100 }, lane)) f.push('duel: both in the lane');
  if (duelOn({ x: 2, y: 2, hp: 100 }, { x: 20, y: 2, hp: 100 }, lane)) f.push('duel: outside the lane is not a duel');
  if (!rayHits(0, 0, 0, 10, 4, 0.2)) f.push('duel: a stone along the line hits');
  if (rayHits(0, 0, 0, 10, 4, 3)) f.push('duel: a wide miss does not');
  let s = scoreHit({ a: 0, b: 0 }, 'a');
  for (let i = 0; i < 4; i++) s = scoreHit(s, 'a');
  if (s.a !== 5 || s.over !== 'a') f.push('duel: first to five');
  if (scoreHit(s, 'b').b !== 0) f.push('duel: a finished duel takes no more');
  return f;
}
