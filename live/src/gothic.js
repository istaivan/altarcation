// gothic.js: the Gutthiuda, four times the sketch. One Goth came through the storm first and guards
// the gods' house. The band behind him wants Olympia's gold. Four acts, four beats: the scout, the
// horses, the gold, the gate. The sixteenth beat shuts the storm and is the deed. Every Goth speaks
// in one timbre (Wyrmsun's Proto-Germanic when those samples are in; until then one shared voice).
// Nothing here is drawn as words. Pure: no three, no DOM.

export const DONE = 16;
export const REALM = { x0: 16, y0: 16, x1: 74, y1: 56 };

// A small court south of the camp, carved later and only into wall. Two cousins, not part of the sixteen beats.
// The Visigoth answers the medieval name "Gothic song." The Vandal took the sea. Neither holds the deed.
export const COURT = { x0: 32, y0: 60, x1: 52, y1: 68, hx0: 38, hx1: 40, hy0: 57, hy1: 60 };
export const COUSINS = [
  { id: 'visigoth', x: 36.5, y: 64.5 },
  { id: 'vandal', x: 48.5, y: 64.5 },
];

// need: what the player just did. voice: the Goth (one speaker). nar: the announcer, after him.
export const BEATS = [
  { need: 'stand', voice: 'goth_b01', nar: 'goth_n01' },
  { need: 'scout', voice: 'goth_b02', nar: 'goth_n02' },
  { need: 'light', voice: 'goth_b03', nar: 'goth_n03' },
  { need: 'name', voice: 'goth_b04', nar: 'goth_n04' },
  { need: 'tether', voice: 'goth_b05', nar: 'goth_n05' },
  { need: 'tether', voice: 'goth_b06', nar: 'goth_n06' },
  { need: 'tether', voice: 'goth_b07', nar: 'goth_n07' },
  { need: 'herder', voice: 'goth_b08', nar: 'goth_n08' },
  { need: 'gold', voice: 'goth_b09', nar: 'goth_n09' },
  { need: 'gold', voice: 'goth_b10', nar: 'goth_n10' },
  { need: 'gold', voice: 'goth_b11', nar: 'goth_n11' },
  { need: 'gold', voice: 'goth_b12', nar: 'goth_n12' },
  { need: 'priest', voice: 'goth_b13', nar: 'goth_n13' },
  { need: 'guard', voice: 'goth_b14', nar: 'goth_n14' },
  { need: 'king', voice: 'goth_b15', nar: 'goth_n15' },
  { need: 'shut', voice: 'goth_b16', nar: 'goth_n16' },
];

// posts in the quarter. A beat with no post (the first) happens by standing in the ground.
export const MARKS = [
  { id: 'scout', x: 28.5, y: 32.5, beats: [1, 2, 3] },
  { id: 'tether', x: 42.5, y: 24.5, beats: [4] },
  { id: 'tether', x: 48.5, y: 24.5, beats: [5] },
  { id: 'tether', x: 54.5, y: 24.5, beats: [6] },
  { id: 'herder', x: 60.5, y: 28.5, beats: [7] },
  { id: 'gold', x: 36.5, y: 44.5, beats: [8] },
  { id: 'gold', x: 44.5, y: 48.5, beats: [9] },
  { id: 'gold', x: 52.5, y: 44.5, beats: [10] },
  { id: 'gold', x: 60.5, y: 48.5, beats: [11] },
  { id: 'priest', x: 40.5, y: 36.5, beats: [12] },
  { id: 'guard', x: 58.5, y: 36.5, beats: [13] },
  { id: 'king', x: 66.5, y: 42.5, beats: [14] },
  { id: 'gate', x: 72.5, y: 40.5, beats: [15] },
];

export function markFor(stage) {
  return MARKS.find((m) => m.beats.includes(stage | 0)) || null;
}
export function apply(stage, action) {
  const b = BEATS[stage | 0];
  if (!b || b.need !== action) return stage | 0;
  return (stage | 0) + 1;
}
export function deedReady(stage) { return (stage | 0) >= DONE; }

export function selfCheck() {
  const f = [];
  if (BEATS.length !== DONE) f.push('gothic: sixteen beats');
  const acts = ['stand,scout,light,name', 'tether,tether,tether,herder', 'gold,gold,gold,gold', 'priest,guard,king,shut'];
  const got = [0, 1, 2, 3].map((a) => BEATS.slice(a * 4, a * 4 + 4).map((b) => b.need).join(','));
  if (got.join('|') !== acts.join('|')) f.push('gothic: the four acts drifted');
  const voices = new Set(BEATS.map((b) => b.voice));
  if (voices.size !== DONE) f.push('gothic: each beat its own line');
  let s = 0;
  if (apply(s, 'gold') !== 0) f.push('gothic: a wrong act must not advance');
  for (const b of BEATS) s = apply(s, b.need);
  if (s !== DONE || !deedReady(s)) f.push('gothic: the gate is the deed');
  for (let i = 1; i < DONE; i++) if (!markFor(i)) f.push('gothic: beat ' + i + ' has no post');
  if (markFor(0)) f.push('gothic: arriving is the ground, not a post');
  if (COUSINS.length !== 2) f.push('gothic: two cousins');
  for (const c of COUSINS) {
    const inside = c.x >= REALM.x0 && c.x <= REALM.x1 && c.y >= REALM.y0 && c.y <= REALM.y1;
    if (inside) f.push('gothic: ' + c.id + ' stands in the deed ground');
    const room = c.x >= COURT.x0 && c.x <= COURT.x1 && c.y >= COURT.y0 && c.y <= COURT.y1;
    if (!room) f.push('gothic: ' + c.id + ' is outside the court');
  }
  return f;
}
