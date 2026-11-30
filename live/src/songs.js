// songs.js: where the ancient pieces are heard, and how much of each one the errands have restored.
// Pure. The scores that exist play (music-ancient.js). Limenios, the Hurrian hymn and Mesomedes have no
// public-domain MIDI in hand, so they are not given a tune here. The Gothic drone is composed, and labelled.
import { REALM as GOTHIC } from './gothic.js';
export const STONES = 4;
export const SLIPS = 4;
const STELE_R = 3.4;
const CHOIR_R = 4.2;

function nearest(marks, x, y, id, r) {
  let best = null;
  for (const m of marks || []) {
    if (m.id !== id) continue;
    const d = Math.hypot(m.x - x, m.y - y);
    if (d <= r && (!best || d < best.d)) best = d;
  }
  return best != null;
}

// stones: how many hymn fragments are carried. base: the stele's base has been found.
// The three later counts are the slips of Limenios, the Sun, and the Nikkal guess.
// slot null means stand here and listen to the voice only (the piece is still in pieces).
function stretch(n) {
  n = Math.max(0, n | 0);
  if (n <= 0) return null;
  if (n >= SLIPS) return { span: 1, full: true };
  return { span: n / SLIPS, full: false };
}

export function cueOf(marks, x, y, stones, base, limenios, sun, nikkal) {
  const n = Math.max(0, stones | 0);
  if (nearest(marks, x, y, 'stele', STELE_R)) {
    return { slot: 'anc_seikilos', span: 1, voice: base ? 'song_seikilos_last' : 'song_seikilos' };
  }
  if (nearest(marks, x, y, 'choir', CHOIR_R)) {
    if (n <= 0) return { slot: null, span: 0, voice: 'song_pythais_wait' };
    if (n >= STONES) return { slot: 'anc_delphic1b', span: 1, voice: 'song_pythais' };
    return { slot: 'anc_delphic1', span: n / STONES, voice: 'song_pythais' };
  }
  if (x >= GOTHIC.x0 && x <= GOTHIC.x1 && y >= GOTHIC.y0 && y <= GOTHIC.y1) {
    return { slot: 'anc_gutthiuda', span: 1, voice: 'song_gutthiuda' };
  }
  const hymn = (id, count, slot, part, full) => {
    if (!nearest(marks, x, y, id, CHOIR_R)) return null;
    const t = stretch(count);
    if (!t) return { slot: null, span: 0, voice: part + '_wait' };
    return { slot, span: t.span, voice: t.full ? full : part };
  };
  return hymn('limenios', limenios, 'anc_limenios', 'song_limenios', 'song_limenios_full')
    || hymn('sun', sun, 'anc_sun', 'song_sun', 'song_sun_full')
    || hymn('nikkal', nikkal, 'anc_nikkal', 'song_nikkal', 'song_nikkal_full')
    || null;
}

export function selfCheck() {
  const f = [];
  const marks = [{ id: 'stele', x: 10, y: 10 }, { id: 'choir', x: 40, y: 40 }];
  const a = cueOf(marks, 10.2, 10.2, 0, false);
  if (!a || a.slot !== 'anc_seikilos' || a.voice !== 'song_seikilos') f.push('songs: the stele plays Seikilos');
  const b = cueOf(marks, 10.2, 10.2, 4, true);
  if (!b || b.voice !== 'song_seikilos_last') f.push('songs: the base restores the last line');
  const w = cueOf(marks, 40, 40, 0, false);
  if (!w || w.slot || w.voice !== 'song_pythais_wait') f.push('songs: no stone, no paean yet');
  const h = cueOf(marks, 40, 41, 2, false);
  if (!h || h.slot !== 'anc_delphic1' || Math.abs(h.span - 0.5) > 1e-9) f.push('songs: two stones restore half');
  const full = cueOf(marks, 40, 40, 4, false);
  if (!full || full.slot !== 'anc_delphic1b' || full.span !== 1) f.push('songs: four stones restore the hydraulis');
  if (cueOf(marks, 0, 0, 4, true)) f.push('songs: far from both marks is silence');
  const g = cueOf(marks, 30, 30, 0, false);
  if (!g || g.slot !== 'anc_gutthiuda' || g.voice !== 'song_gutthiuda') f.push('songs: the Gothic quarter has the drone');
  const marks2 = marks.concat([{ id: 'limenios', x: 80, y: 80 }, { id: 'sun', x: 90, y: 90 }, { id: 'nikkal', x: 100, y: 20 }]);
  const lw = cueOf(marks2, 80, 80, 0, false, 0, 0, 0);
  if (!lw || lw.slot || lw.voice !== 'song_limenios_wait') f.push('songs: Limenios waits for a piece');
  const lp = cueOf(marks2, 80, 80, 0, false, 2, 0, 0);
  if (!lp || lp.slot !== 'anc_limenios' || Math.abs(lp.span - 0.5) > 1e-9 || lp.voice !== 'song_limenios') f.push('songs: two slips restore half of Limenios');
  const lf = cueOf(marks2, 80, 80, 0, false, 4, 0, 0);
  if (!lf || lf.span !== 1 || lf.voice !== 'song_limenios_full') f.push('songs: four slips restore Limenios');
  const sw = cueOf(marks2, 90, 90, 0, false, 0, 0, 0);
  if (!sw || sw.voice !== 'song_sun_wait') f.push('songs: the Sun hymn waits');
  const nk = cueOf(marks2, 100, 20, 0, false, 0, 0, 1);
  if (!nk || nk.slot !== 'anc_nikkal' || nk.voice !== 'song_nikkal') f.push('songs: one slip starts the Nikkal guess');
  return f;
}
