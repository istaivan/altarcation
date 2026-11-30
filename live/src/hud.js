// hud.js: the glass. NO TEXT (Jamference restriction): the only letters drawn are the title, the copyright
// line, key-cap labels (SPACE, W A S D, E, V, 1-4, ESC) and the version. Everything else is a picture.
//  - Title: ALTARCATION and its subtitle, and the copyright line riding the Lyre-String Pluck (twins.makeLyre,
//    hand-written WAT when live): pulses run along a string, reflect inverted at its fixed ends, and cross.
//  - Status bar in the early-90s id manner: ring map, Salamis abacus (score), laurels (lives), the face,
//    the amphora (health), weapon + ammo pips, keys.
import { art, drawGlyph } from './art.js';
import { WORKS } from './world.js';
import { impl } from './twins.js';
import { VERSION, TITLE, SUBTITLE, COPYRIGHT } from '../version.js';
import { BRIEF } from './fps_feel.js';
import { LINECOUNT } from '../linecount.js';
import { TONGUES, countRows } from './linecount_say.js';
import { K, N, LOCK_SIDE } from './world.js';
import { DOT, cellShown, showFriendDot, seamVisible, radarReach } from './veil.js';
import { SIGILS } from './journey.js';
import { aspisRect, deedSpots } from './aspis.js';
import { CHRONICLE_ACTS } from './chronicle.js';
window.akMark && window.akMark('hud.js');

const SERIF = '"Palatino Linotype","Book Antiqua",Palatino,Georgia,serif';
export { SIGILS };
// a shelf row (journey.js rowOf) as the same shape G.progress() gives, so one painter draws both
const rowProgress = (row) => ({
  entered: WORKS.map((w) => row.visited.includes(w.id)),
  works: WORKS.map((w) => row.visited.includes(w.id) && (w.ring <= 5 || (row.deeds || []).includes(w.id))), locks: row.locks || [], lockRings: row.lockRings || [],
  errands: { gallery: row.errands.gallery | 0, galleryOf: WORKS.length, copper: !!row.errands.copper, plan: !!row.errands.plan },
  met: !!(row.goal && row.goal.met), crown: !!(row.goal && row.goal.crown), won: !!row.won,
});

export function makeHud(canvas, lyre) {
  const g = canvas.getContext('2d');
  const H = { lyreT: 0, nextPluck: 0.4, sigil: [], cursor: 0, flash: 0 };
  let W = 0, Hh = 0, dpr = 1;
  H.resize = () => {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = canvas.clientWidth; Hh = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(Hh * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  H.resize();
  H.barH = () => Math.max(64, Math.round(Hh * 0.14));

  // ── the Lyre-String Pluck ──
  H.stepLyre = (dt, live) => {
    H.lyreT += dt;
    if (H.lyreT > H.nextPluck) {
      const n = lyre.n;
      lyre.pluck(2 + Math.floor(Math.random() * (n - 4)), (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 7), 3 + Math.random() * 6);
      H.nextPluck = H.lyreT + 1.1 + Math.random() * 1.9;
      H.onPluck && H.onPluck();
    }
    const sub = Math.min(6, Math.ceil(dt * 120));
    for (let i = 0; i < sub; i++) lyre.step(0.25, 0.9965);
  };
  function drawCopyright(cx, y, size) {
    g.save();
    g.font = `${size}px ${SERIF}`;
    const text = COPYRIGHT, widths = [...text].map((ch) => g.measureText(ch).width);
    const total = widths.reduce((s, w) => s + w, 0), x0 = cx - total / 2, n = lyre.n, u = lyre.u;
    const sx = (x) => Math.max(0, Math.min(n - 1, ((x - (x0 - size)) / (total + size * 2)) * (n - 1)));
    const disp = (x) => { const k = sx(x), i = Math.floor(k), f = k - i; return (u[i] * (1 - f) + u[Math.min(n - 1, i + 1)] * f) * (size / 14); };
    // the string itself, faint gold, through the baseline
    g.strokeStyle = 'rgba(216,180,90,0.45)'; g.lineWidth = 1;
    g.beginPath();
    for (let k = 0; k <= 80; k++) { const x = x0 - size + (total + size * 2) * k / 80; const yy = y + size * 0.18 + disp(x); k ? g.lineTo(x, yy) : g.moveTo(x, yy); }
    g.stroke();
    // its two pegs
    g.fillStyle = '#d8b45a';
    for (const x of [x0 - size, x0 + total + size]) { g.beginPath(); g.arc(x, y + size * 0.18, size * 0.16, 0, 6.283); g.fill(); }
    let x = x0;
    [...text].forEach((ch, i) => {
      const mid = x + widths[i] / 2, d = disp(mid), slope = disp(mid + 2) - disp(mid - 2);
      g.save();
      g.translate(mid, y + d);
      g.rotate(Math.atan(slope / 4) * 0.8);
      const lum = Math.min(1, Math.abs(d) / (size * 0.5));
      g.fillStyle = `rgb(${232 + 23 * lum | 0},${220 + 10 * lum | 0},${190 - 90 * lum | 0})`;
      g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.fillText(ch, 0, 0);
      g.restore();
      x += widths[i];
    });
    g.restore();
  }

  function carvedTitle(text, cx, y, size, fill) {
    g.save();
    g.font = `bold ${size}px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    if ('letterSpacing' in g) g.letterSpacing = `${Math.round(size * 0.08)}px`;
    g.shadowColor = 'rgba(0,0,0,0.75)'; g.shadowBlur = size * 0.18; g.shadowOffsetY = size * 0.06;
    const grd = g.createLinearGradient(0, y - size, 0, y);
    grd.addColorStop(0, '#fffaf0'); grd.addColorStop(0.55, fill); grd.addColorStop(1, '#a8957a');
    g.fillStyle = grd; g.fillText(text, cx, y);
    g.shadowColor = 'transparent';
    g.lineWidth = Math.max(1, size * 0.025); g.strokeStyle = 'rgba(60,44,26,0.8)'; g.strokeText(text, cx, y);
    g.restore();
  }
  function keycap(label, x, y, s = 26) {
    g.save();
    g.font = `bold ${Math.round(s * 0.5)}px ${SERIF}`;
    const w = Math.max(s, g.measureText(label).width + s * 0.6);
    g.fillStyle = '#efe3c6'; g.strokeStyle = '#3b2c1a'; g.lineWidth = 2;
    roundRect(x - w / 2, y - s / 2, w, s, 5); g.fill(); g.stroke();
    g.fillStyle = '#2a1f12'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, x, y + 1);
    g.restore();
    return w;
  }
  function roundRect(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  // pictograms (drawn, never written)
  const pict = {
    sandal(x, y, s) { g.save(); g.strokeStyle = '#efe3c6'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, s * 0.22, s * 0.45, 0.3, 0, 6.283); g.stroke(); for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(x - s * 0.2, y + i * s * 0.18); g.lineTo(x + s * 0.2, y + i * s * 0.18 - s * 0.08); g.stroke(); } g.restore(); },
    eye(x, y, s) { g.save(); g.strokeStyle = '#efe3c6'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, s * 0.45, s * 0.25, 0, 0, 6.283); g.stroke(); g.fillStyle = '#efe3c6'; g.beginPath(); g.arc(x, y, s * 0.12, 0, 6.283); g.fill(); g.restore(); },
    hand(x, y, s) { g.save(); g.fillStyle = '#efe3c6'; for (let i = 0; i < 4; i++) g.fillRect(x - s * 0.25 + i * s * 0.13, y - s * 0.4 + Math.abs(1.5 - i) * s * 0.06, s * 0.1, s * 0.4); g.fillRect(x - s * 0.27, y - s * 0.02, s * 0.52, s * 0.35); g.restore(); },
    looks(x, y, s) { g.save(); const c = ['#fbf7ec', '#c8a060', '#9a8f80']; c.forEach((col, i) => { g.fillStyle = col; g.fillRect(x - s * 0.5 + i * s * 0.36, y - s * 0.2, s * 0.3, s * 0.4); }); g.restore(); },
    pause(x, y, s) { g.save(); g.fillStyle = '#efe3c6'; g.fillRect(x - s * 0.3, y - s * 0.4, s * 0.2, s * 0.8); g.fillRect(x + s * 0.1, y - s * 0.4, s * 0.2, s * 0.8); g.restore(); },
    weapon(i, x, y, s, col = '#efe3c6') {
      g.save(); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = Math.max(1.5, s * 0.07); g.translate(x, y);
      if (i === 0) { g.rotate(-0.8); g.beginPath(); g.moveTo(0, -s * 0.5); g.lineTo(s * 0.08, s * 0.15); g.lineTo(-s * 0.08, s * 0.15); g.closePath(); g.fill(); g.fillRect(-s * 0.18, s * 0.15, s * 0.36, s * 0.06); g.fillRect(-s * 0.04, s * 0.2, s * 0.08, s * 0.25); }
      if (i === 1) { g.beginPath(); g.moveTo(-s * 0.45, -s * 0.3); g.quadraticCurveTo(0, s * 0.45, s * 0.45, -s * 0.3); g.stroke(); g.beginPath(); g.arc(0, s * 0.12, s * 0.1, 0, 6.283); g.fill(); }
      if (i === 2) { g.fillRect(-s * 0.06, -s * 0.45, s * 0.12, s * 0.9); g.beginPath(); g.moveTo(-s * 0.45, -s * 0.25); g.quadraticCurveTo(0, -s * 0.55, s * 0.45, -s * 0.25); g.stroke(); }
      if (i === 3) { g.beginPath(); g.moveTo(-s * 0.1, -s * 0.5); g.lineTo(s * 0.15, -s * 0.05); g.lineTo(-s * 0.02, -s * 0.02); g.lineTo(s * 0.1, s * 0.5); g.lineTo(-s * 0.15, s * 0.05); g.lineTo(s * 0.02, s * 0.02); g.closePath(); g.fill(); }
      if (i === 4) { g.fillRect(-s * 0.45, -s * 0.07, s * 0.6, s * 0.14); g.fillStyle = '#ff8a2a'; g.beginPath(); g.moveTo(s * 0.15, 0); g.quadraticCurveTo(s * 0.4, -s * 0.3, s * 0.5, 0); g.quadraticCurveTo(s * 0.4, s * 0.3, s * 0.15, 0); g.fill(); }
      if (i === 5) { for (const dx of [-0.22, 0, 0.22]) { g.save(); g.translate(dx * s, 0); g.scale(0.6, 1); g.beginPath(); g.moveTo(-s * 0.1, -s * 0.5); g.lineTo(s * 0.15, -s * 0.05); g.lineTo(-s * 0.02, -s * 0.02); g.lineTo(s * 0.1, s * 0.5); g.lineTo(-s * 0.15, s * 0.05); g.lineTo(s * 0.02, s * 0.02); g.closePath(); g.fill(); g.restore(); } }
      if (i === 6) { g.fillStyle = '#ffd76a'; g.strokeStyle = '#ffd76a'; g.beginPath(); g.moveTo(0, -s * 0.5); g.lineTo(s * 0.16, -s * 0.12); g.lineTo(s * 0.05, -s * 0.12); g.lineTo(s * 0.05, s * 0.48); g.lineTo(-s * 0.05, s * 0.48); g.lineTo(-s * 0.05, -s * 0.12); g.lineTo(-s * 0.16, -s * 0.12); g.closePath(); g.fill(); }
      if (i === 7) { g.beginPath(); g.arc(0, 0, s * 0.28, 0, 6.283); g.stroke(); g.beginPath(); g.arc(0, 0, s * 0.08, 0, 6.283); g.fill(); }
      // v1.50: Heracles' club (knotted, widening), the boxers' straps (a wrapped fist), Hermes' staff (two snakes,
      // two wings), the javelin with its throwing loop
      if (i === 8) { g.rotate(-0.7); g.beginPath(); g.moveTo(-s * 0.05, s * 0.5); g.lineTo(s * 0.05, s * 0.5); g.lineTo(s * 0.13, -s * 0.38); g.quadraticCurveTo(0, -s * 0.56, -s * 0.13, -s * 0.38); g.closePath(); g.fill(); g.fillStyle = 'rgba(40,28,16,0.55)'; for (const k of [-0.25, -0.05, 0.15]) { g.beginPath(); g.arc(s * (k > 0 ? 0.04 : -0.05), s * k, s * 0.035, 0, 6.283); g.fill(); } }
      if (i === 9) { g.beginPath(); g.ellipse(0, 0, s * 0.3, s * 0.26, 0, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(60,40,20,0.8)'; g.lineWidth = Math.max(1, s * 0.05); for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(-s * 0.3, k * s * 0.09 - s * 0.06); g.lineTo(s * 0.3, k * s * 0.09 + s * 0.06); g.stroke(); } g.strokeStyle = col; g.beginPath(); g.moveTo(-s * 0.1, s * 0.25); g.lineTo(-s * 0.18, s * 0.5); g.moveTo(s * 0.1, s * 0.25); g.lineTo(s * 0.18, s * 0.5); g.stroke(); }
      if (i === 10) { g.fillRect(-s * 0.03, -s * 0.42, s * 0.06, s * 0.92); g.beginPath(); for (const sd of [-1, 1]) { g.moveTo(0, s * 0.4); for (let k = 0; k <= 12; k++) { const yy = s * 0.4 - k * s * 0.06; g.lineTo(sd * Math.sin(k * 0.8) * s * 0.14, yy); } } g.stroke(); for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * s * 0.17, -s * 0.42, s * 0.16, s * 0.06, sd * -0.4, 0, 6.283); g.fill(); } }
      if (i === 11) { g.rotate(-0.75); g.fillRect(-s * 0.025, -s * 0.36, s * 0.05, s * 0.86); g.beginPath(); g.moveTo(0, -s * 0.52); g.lineTo(s * 0.07, -s * 0.34); g.lineTo(-s * 0.07, -s * 0.34); g.closePath(); g.fill(); g.beginPath(); g.ellipse(s * 0.07, s * 0.08, s * 0.07, s * 0.1, 0, 0, 6.283); g.stroke(); }
      g.restore();
    },
    // v0.95 the arcade layer (arcade.js): each a picture, never a word
    gorgon(x, y, s) { g.save(); g.fillStyle = '#d2b45a'; g.beginPath(); g.arc(x, y, s * 0.42, 0, 6.283); g.fill(); g.strokeStyle = '#3c6a2e'; g.lineWidth = Math.max(1, s * 0.07); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; g.beginPath(); g.moveTo(x + Math.cos(a) * s * 0.4, y + Math.sin(a) * s * 0.4); g.quadraticCurveTo(x + Math.cos(a + 0.4) * s * 0.62, y + Math.sin(a + 0.4) * s * 0.62, x + Math.cos(a) * s * 0.7, y + Math.sin(a) * s * 0.7); g.stroke(); } g.fillStyle = '#2a1f12'; g.beginPath(); g.arc(x - s * 0.14, y - s * 0.06, s * 0.06, 0, 6.283); g.arc(x + s * 0.14, y - s * 0.06, s * 0.06, 0, 6.283); g.fill(); g.fillRect(x - s * 0.15, y + s * 0.15, s * 0.3, s * 0.06); g.restore(); },
    pot(x, y, s) { g.save(); g.fillStyle = '#a4552a'; g.beginPath(); g.arc(x, y + s * 0.08, s * 0.3, 0, 6.283); g.fill(); g.fillRect(x - s * 0.08, y - s * 0.35, s * 0.16, s * 0.2); g.fillStyle = '#ff8a2a'; g.beginPath(); g.ellipse(x, y - s * 0.42, s * 0.08, s * 0.14, 0, 0, 6.283); g.fill(); g.restore(); },
    bkey(x, y, s) { g.save(); g.strokeStyle = '#c99040'; g.lineWidth = Math.max(1.5, s * 0.1); g.beginPath(); g.arc(x - s * 0.22, y, s * 0.16, 0, 6.283); g.moveTo(x - s * 0.06, y); g.lineTo(x + s * 0.42, y); g.moveTo(x + s * 0.3, y); g.lineTo(x + s * 0.3, y + s * 0.16); g.moveTo(x + s * 0.4, y); g.lineTo(x + s * 0.4, y + s * 0.12); g.stroke(); g.restore(); },
    piece(x, y, s, has) { g.save(); g.globalAlpha = has ? 1 : 0.22; g.fillStyle = '#ffd75a'; g.beginPath(); g.moveTo(x - s * 0.08, y - s * 0.4); g.lineTo(x + s * 0.12, y - s * 0.04); g.lineTo(x - s * 0.02, y); g.lineTo(x + s * 0.08, y + s * 0.4); g.lineTo(x - s * 0.12, y + s * 0.04); g.lineTo(x + s * 0.02, y); g.closePath(); g.fill(); g.restore(); },
    coin(x, y, s) { g.save(); g.fillStyle = '#d9b44a'; g.beginPath(); g.arc(x, y, s * 0.36, 0, 6.283); g.fill(); g.strokeStyle = '#7a5a20'; g.lineWidth = 1.2; g.stroke(); g.fillStyle = '#7a5a20'; g.beginPath(); g.ellipse(x, y + s * 0.02, s * 0.12, s * 0.16, 0, 0, 6.283); g.fill(); g.beginPath(); g.arc(x - s * 0.06, y - s * 0.08, s * 0.035, 0, 6.283); g.arc(x + s * 0.06, y - s * 0.08, s * 0.035, 0, 6.283); g.fillStyle = '#f2dc8a'; g.fill(); g.restore(); },
    amulet(id, x, y, s) { g.save(); g.lineWidth = Math.max(1.5, s * 0.1);
      if (id === 'gyges') { g.strokeStyle = '#ffd75a'; g.beginPath(); g.arc(x, y, s * 0.3, 0, 6.283); g.stroke(); g.setLineDash([2, 3]); g.strokeStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(x, y, s * 0.48, 0, 6.283); g.stroke(); }
      else if (id === 'lion') { g.fillStyle = '#c69a4a'; g.beginPath(); g.arc(x, y, s * 0.36, 0, 6.283); g.fill(); g.fillStyle = '#8a5a2a'; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; g.beginPath(); g.arc(x + Math.cos(a) * s * 0.38, y + Math.sin(a) * s * 0.38, s * 0.09, 0, 6.283); g.fill(); } }
      else if (id === 'mirror') { g.fillStyle = '#dfe8ee'; g.beginPath(); g.arc(x, y, s * 0.4, 0, 6.283); g.fill(); g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.ellipse(x - s * 0.12, y - s * 0.12, s * 0.08, s * 0.18, 0.7, 0, 6.283); g.fill(); }
      else { g.fillStyle = '#8fb04a'; g.beginPath(); g.moveTo(x - s * 0.4, y - s * 0.3); g.quadraticCurveTo(x, y + s * 0.6, x + s * 0.4, y - s * 0.3); g.closePath(); g.fill(); pict.gorgon(x, y - s * 0.02, s * 0.36); }
      g.restore(); },
    wing(x, y, s, frac = 1) { g.save(); for (let i = 0; i < 6; i++) { g.globalAlpha = i / 6 < frac ? 1 : 0.15; g.fillStyle = '#f0ead8'; g.beginPath(); g.ellipse(x - s * 0.3 + i * s * 0.12, y - i * s * 0.05, s * 0.07, s * 0.3, -0.5, 0, 6.283); g.fill(); } g.restore(); },
    horse(x, y, s) { g.save(); g.fillStyle = '#c8a070'; g.beginPath(); g.moveTo(x - s * 0.3, y + s * 0.35); g.quadraticCurveTo(x - s * 0.2, y - s * 0.3, x + s * 0.1, y - s * 0.4); g.lineTo(x + s * 0.38, y - s * 0.15); g.lineTo(x + s * 0.3, y - s * 0.02); g.lineTo(x + s * 0.05, y - s * 0.12); g.quadraticCurveTo(x + s * 0.05, y + s * 0.2, x + s * 0.15, y + s * 0.35); g.closePath(); g.fill(); g.restore(); },
    pig(x, y, s) { g.save(); g.fillStyle = '#e8a0a8'; g.beginPath(); g.ellipse(x, y, s * 0.42, s * 0.3, 0, 0, 6.283); g.fill(); g.fillStyle = '#b0606a'; g.beginPath(); g.ellipse(x - s * 0.12, y, s * 0.06, s * 0.1, 0, 0, 6.283); g.ellipse(x + s * 0.12, y, s * 0.06, s * 0.1, 0, 0, 6.283); g.fill(); g.restore(); },
    helmet(x, y, s) { g.save(); g.fillStyle = '#b5803a'; g.beginPath(); g.arc(x, y, s * 0.32, Math.PI, 0); g.lineTo(x + s * 0.32, y + s * 0.3); g.lineTo(x + s * 0.1, y + s * 0.3); g.lineTo(x + s * 0.1, y + s * 0.05); g.lineTo(x - s * 0.1, y + s * 0.05); g.lineTo(x - s * 0.1, y + s * 0.3); g.lineTo(x - s * 0.32, y + s * 0.3); g.closePath(); g.fill(); g.fillStyle = '#d24a2a'; g.fillRect(x - s * 0.04, y - s * 0.55, s * 0.08, s * 0.25); g.restore(); },
    foot(x, y, s) { g.save(); g.fillStyle = '#efe3c6'; g.beginPath(); g.ellipse(x, y, s * 0.18, s * 0.42, 0.9, 0, 6.283); g.fill(); g.restore(); },
    vessel(x, y, s, frac = 1) {
      g.save(); g.strokeStyle = '#efe3c6'; g.lineWidth = Math.max(1.5, s * 0.06);
      g.beginPath(); g.moveTo(x - s * 0.32, y - s * 0.42); g.lineTo(x - s * 0.16, y + s * 0.42); g.lineTo(x + s * 0.16, y + s * 0.42); g.lineTo(x + s * 0.32, y - s * 0.42); g.closePath(); g.stroke();
      g.save(); g.clip(); g.fillStyle = '#3a78c8'; const top = y + s * 0.4 - Math.max(0, Math.min(1, frac)) * s * 0.78; g.fillRect(x - s * 0.4, top, s * 0.8, s); g.restore();
      g.restore();
    },
    apple(x, y, s) { g.save(); g.fillStyle = '#e6b423'; g.beginPath(); g.arc(x, y + s * 0.04, s * 0.32, 0, 6.283); g.fill(); g.strokeStyle = '#6a8a32'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - s * 0.22); g.quadraticCurveTo(x + s * 0.16, y - s * 0.48, x + s * 0.06, y - s * 0.18); g.stroke(); g.restore(); },
    beads(x, y, s) { g.save(); g.fillStyle = '#f2e27a'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x - s * 0.4 + i * s * 0.2, y + Math.sin(i) * s * 0.12, s * 0.07, 0, 6.283); g.fill(); } g.restore(); },
    cone(x, y, s, on) { g.save(); g.globalAlpha = on ? 1 : 0.2; g.fillStyle = '#e6c56a'; g.beginPath(); g.moveTo(x, y - s * 0.4); g.lineTo(x + s * 0.16, y + s * 0.28); g.lineTo(x - s * 0.16, y + s * 0.28); g.closePath(); g.fill(); g.restore(); },
    // the journey's pictures: a small wax tablet (a kept journey), and a crack (a tablet about to be broken)
    wax(x, y, s, kept = true) { g.save(); g.globalAlpha *= kept ? 1 : 0.4; roundRect(x - s * 0.36, y - s * 0.46, s * 0.72, s * 0.92, s * 0.08); g.fillStyle = '#6a4a28'; g.fill(); roundRect(x - s * 0.28, y - s * 0.38, s * 0.56, s * 0.76, s * 0.05); g.fillStyle = '#c4a36a'; g.fill(); g.strokeStyle = '#6a4a28'; g.lineWidth = Math.max(1, s * 0.04); for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(x - s * 0.18, y + i * s * 0.18); g.lineTo(x + s * 0.18, y + i * s * 0.18); g.stroke(); } g.restore(); },
    crack(x, y, s) { g.save(); g.strokeStyle = '#3a1410'; g.lineWidth = Math.max(2, s * 0.09); g.lineJoin = 'miter'; g.beginPath(); g.moveTo(x - s * 0.1, y - s * 0.48); g.lineTo(x + s * 0.12, y - s * 0.2); g.lineTo(x - s * 0.14, y + s * 0.02); g.lineTo(x + s * 0.1, y + s * 0.24); g.lineTo(x - s * 0.06, y + s * 0.48); g.stroke(); g.restore(); },
    door(x, y, s, open) { g.save(); g.fillStyle = open ? '#ffd76a' : '#4a3520'; g.strokeStyle = '#2a1c10'; g.lineWidth = 1; g.beginPath(); g.rect(x - s * 0.32, y - s * 0.45, s * 0.64, s * 0.9); g.fill(); g.stroke(); g.fillStyle = open ? '#7a5a20' : '#c4a36a'; g.beginPath(); g.arc(x, y, s * 0.11, 0, 6.283); g.fill(); g.restore(); },
  };
  H.pict = pict;

  // ── THE JOURNEY ON THE GLASS (journey.js; docs/JOURNEY_SCHEME.md). Pictures only: no count, no word. ──
  // A wax tablet in its wooden frame. A crowned journey (the gate and all three errands) has a gold frame.
  function tablet(x, y, w, h, gold) {
    g.save();
    roundRect(x, y, w, h, 10); g.fillStyle = gold ? '#c9a03c' : '#6a4a28'; g.fill();
    roundRect(x + 6, y + 6, w - 12, h - 12, 6); g.fillStyle = '#c4a36a'; g.fill();
    g.restore();
  }
  // a people's sigil: gold behind it once that work is done, faint until then. half = a realm that has
  // been stood in and whose deed is still owed: a gold ring round it, not yet the gold ground.
  function sigil(id, x, y, s, on, pulse, half) {
    g.save();
    if (on) { g.fillStyle = '#ffd76a'; g.beginPath(); g.arc(x, y, s * 0.63, 0, 6.283); g.fill(); }
    g.globalAlpha *= on ? 1 : half ? 0.7 : 0.42;
    drawGlyph(g, id, x, y, s);
    g.restore();
    if (half && !on) { g.save(); g.strokeStyle = '#ffd76a'; g.lineWidth = Math.max(1.5, s * 0.09); g.setLineDash([s * 0.22, s * 0.16]); g.beginPath(); g.arc(x, y, s * 0.6, 0, 6.283); g.stroke(); g.restore(); }
    if (pulse) { g.save(); g.strokeStyle = '#fff6d8'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, s * (0.78 + 0.16 * Math.sin(performance.now() / 110)), 0, 6.283); g.stroke(); g.restore(); }
  }
  // the three errands the god does not wait on: the gallery (a cone, its ring filling), the copper, the plan
  function errands(pr, x, y, s, gap) {
    const e = pr.errands, frac = e.galleryOf ? Math.min(1, e.gallery / e.galleryOf) : 0;
    pict.cone(x, y, s * 1.5, frac >= 1);
    if (frac > 0) { g.save(); g.strokeStyle = '#ffd76a'; g.lineWidth = Math.max(1.5, s * 0.1); g.beginPath(); g.arc(x, y, s * 0.62, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2); g.stroke(); g.restore(); }
    sigil('copper', x + gap, y, s, e.copper);
    g.save(); g.globalAlpha *= e.plan ? 1 : 0.3; if (e.plan) { g.fillStyle = '#ffd76a'; g.beginPath(); g.arc(x + gap * 2, y, s * 0.6, 0, 6.283); g.fill(); } pict.eye(x + gap * 2, y, s * 0.95); g.restore();
  }
  // THE MAP OF THE GOAL: the six strata as nested squares, each work's sigil on its own side of its ring,
  // the four realms outside the wall where they lie in the Oikoumene (v1.50: Olympus north, Hades west, the march east,
  // the games ground south), a door on
  // each ring's inner edge (gold once its rebus reads true), the god at the centre.
  function journeyMap(pr, cx, cy, s, stampId) {
    const half = (r) => s * (0.17 + 0.166 * r), gl = s * 0.15;
    cx += s * 0.27; cy += s * 0.27;   // (callers name the old corner; the strata now sit in the middle of the wax)
    tablet(cx - s * 1.43, cy - s * 1.43, s * 2.86, s * 2.86, pr.crown);
    const solved = (ring) => { const i = pr.lockRings.indexOf(ring); return i >= 0 && !!pr.locks[i]; };
    g.save();
    for (let r = 5; r >= 0; r--) {
      const h = half(r);
      g.strokeStyle = r < 5 && solved(r + 1) ? '#ffd76a' : 'rgba(74,53,32,0.75)'; g.lineWidth = r < 5 && solved(r + 1) ? 3 : 1.5;
      g.strokeRect(cx - h, cy - h, h * 2, h * 2);
    }
    g.restore();
    // the lock out of ring r stands on the edge it opens, on its own side, away from that side's sigil
    for (let r = 1; r <= 5; r++) {
      const h = half(r - 1), side = LOCK_SIDE[r], off = h * 0.62;
      const [lx, ly] = side === 0 ? [cx + off, cy - h] : side === 1 ? [cx + h, cy + off] : side === 2 ? [cx - off, cy + h] : [cx - h, cy - off];
      pict.door(lx, ly, gl * 0.75, solved(r));
    }
    if (pr.met) { g.save(); g.fillStyle = 'rgba(255,215,106,0.55)'; g.beginPath(); g.arc(cx, cy, half(0) * 0.98, 0, 6.283); g.fill(); g.restore(); }
    WORKS.forEach((w, i) => {
      let x = cx, y = cy;
      if (w.ring >= 1 && w.ring <= 5) {
        const m = (half(w.ring - 1) + half(w.ring)) / 2;
        if (w.side === 0) y = cy - m; else if (w.side === 1) x = cx + m; else if (w.side === 2) y = cy + m; else x = cx - m;
      } else if (w.id === 'hades') { x = cx - s * 1.22; }
      else if (w.id === 'anabasis') { x = cx + s * 1.22; }
      else if (w.id === 'olympus') { y = cy - s * 1.22; }
      else if (w.id === 'agon') { y = cy + s * 1.22; }
      else if (w.id === 'gutthiuda') { x = cx - s * 0.86; y = cy - s * 0.86; }
      sigil(w.sigil, x, y, w.ring === 0 ? gl * 1.25 : w.ring > 5 ? gl * 1.2 : gl, !!pr.works[i], stampId === w.id, !!(pr.entered && pr.entered[i]));
    });
    pict.door(cx + half(0) * 0.72, cy + half(0) * 0.62, gl * 0.7, solved(0));
    errands(pr, cx + s * 0.8, cy + s * 1.24, gl * 0.9, gl * 1.05);
    if (pr.won) laurel(cx, cy - s * 0.02, half(0) * 1.5);
  }
  // the same journey as one row, for a shelf tablet and for the stamp in play: the works from the deep past
  // inward, a door after each ring, the realms, the errands
  function journeyOrder(pr) {
    const order = [], item = (wk, i) => ({ sig: wk.sigil, on: !!pr.works[i], half: !!(pr.entered && pr.entered[i]), id: wk.id });
    for (let r = 5; r >= 0; r--) {
      WORKS.forEach((wk, i) => { if (wk.ring === r) order.push(item(wk, i)); });
      const li = pr.lockRings.indexOf(r);
      order.push({ door: true, on: li >= 0 && !!pr.locks[li], ring: r });
    }
    WORKS.forEach((wk, i) => { if (wk.ring > 5) order.push(item(wk, i)); });
    return order;
  }
  function journeyRow(pr, x, y, w, stampId) {
    const order = journeyOrder(pr), n = order.length + 4.2, d = w / n;
    order.forEach((o, k) => {
      const px = x + (k + 0.5) * d;
      if (o.door) pict.door(px, y, d * 0.72, o.on); else sigil(o.sig, px, y, d * 0.86, o.on, stampId && stampId === o.id, o.half);
    });
    errands(pr, x + (order.length + 1.1) * d, y, d * 0.78, d * 1.05);
  }
  // the same journey in two rows, for a shelf tablet (one row there is too small to read): the three outer
  // strata above; the three inner ones, the realms and the errands below
  function journeyBlock(pr, x, y, w, h) {
    const order = journeyOrder(pr), cut = order.findIndex((o) => o.door && o.ring === 3) + 1;
    const top = order.slice(0, cut), low = order.slice(cut);
    const d = Math.min(w / (Math.max(top.length, low.length + 3.6)), h * 0.46);
    const line = (list, yy) => list.forEach((o, k) => { const px = x + (k + 0.5) * d; if (o.door) pict.door(px, yy, d * 0.7, o.on); else sigil(o.sig, px, yy, d * 0.84, o.on, false, o.half); });
    line(top, y - h * 0.24); line(low, y + h * 0.24);
    errands(pr, x + (low.length + 0.9) * d, y + h * 0.24, d * 0.76, d * 0.98);
  }
  // HOW FAR (journey.js farthest): the six strata as nested squares, gold from the outer wall in to the deepest
  // one the run stood in, and beside them the sigil of the work it was standing in when it was written down.
  // A score table of 1986 wrote this as a world and a level. This is the same thing with no digit in it.
  function farMark(far, x, y, s) {
    if (!far) return;
    g.save();
    // a dark ground, so the mark reads the same on the wax of a tablet and on the dark of the table
    g.fillStyle = '#2a1c10'; g.fillRect(x - s * 0.58, y - s * 0.58, s * 1.16, s * 1.16);
    for (let r = 5; r >= 0; r--) {
      const h = s * (0.07 + 0.088 * r), reached = r >= far.ring;
      g.strokeStyle = reached ? '#ffd76a' : 'rgba(239,227,198,0.3)'; g.lineWidth = reached ? Math.max(1.6, s * 0.06) : 1;
      g.strokeRect(x - h, y - h, h * 2, h * 2);
    }
    // the god's own square, lit only when the run stood in Olympia
    if (far.ring === 0) { g.fillStyle = '#ffd76a'; g.fillRect(x - s * 0.07, y - s * 0.07, s * 0.14, s * 0.14); }
    g.restore();
    const wk = far.work && WORKS.find((q) => q.id === far.work);
    if (wk) drawGlyph(g, wk.sigil, x + s * 1.18, y, s * 1.0);
  }
  // the hero of a journey, as a small figure. Once the god has received the journey the hero holds a sword
  // overhead (the way an old cartridge marked a quest already won on its file screen); a crowned one wears the laurel too.
  // It is a drawn hoplite, incised in the wax: head, tunic, legs, and on the left arm a round shield that
  // carries the hero's own picture (so the four heroes still differ). The right arm hangs with the sword
  // until the journey is won; then it is straight up, the sword gold above the head.
  function heroFigure(heroId, x, y, h, won, crown) {
    const ids = ['heracles', 'penthesilea', 'medea', 'atalanta'], k = Math.max(0, ids.indexOf(heroId));
    const sp = art.sprites && art.sprites.get('hero_' + ids[k]), img = sp && sp.tex.image;
    const ink = '#3a2c1a', u = h / 10, top = y - h * 0.3;
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    if (won) laurel(x, top + u * 0.4, u * 2.6);
    g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = Math.max(2, u * 0.7);
    g.beginPath(); g.arc(x, top + u * 0.9, u * 0.95, 0, 6.283); g.fill();
    g.beginPath(); g.moveTo(x - u * 1.1, top + u * 2.2); g.lineTo(x + u * 1.1, top + u * 2.2); g.lineTo(x + u * 1.5, top + u * 5.6); g.lineTo(x - u * 1.5, top + u * 5.6); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(x - u * 0.7, top + u * 5.6); g.lineTo(x - u * 0.9, top + u * 7.9); g.moveTo(x + u * 0.7, top + u * 5.6); g.lineTo(x + u * 0.9, top + u * 7.9); g.stroke();
    // the sword arm (the viewer's right): down at the side, or straight up
    g.beginPath(); g.moveTo(x + u * 1.2, top + u * 2.5);
    if (won) g.lineTo(x + u * 2.0, top - u * 0.2); else g.lineTo(x + u * 2.2, top + u * 4.6);
    g.stroke();
    g.strokeStyle = won ? '#ffd76a' : ink; g.lineWidth = Math.max(2.5, u * 0.75);
    g.beginPath();
    if (won) { g.moveTo(x + u * 2.0, top - u * 0.2); g.lineTo(x + u * 2.0, top - u * 3.3); g.moveTo(x + u * 1.35, top - u * 0.5); g.lineTo(x + u * 2.65, top - u * 0.5); }
    else { g.moveTo(x + u * 2.2, top + u * 4.6); g.lineTo(x + u * 3.3, top + u * 6.8); }
    g.stroke();
    g.restore();
    // the shield: the hero's own picture
    if (img && img.width) { g.save(); g.beginPath(); g.arc(x - u * 1.5, top + u * 3.7, u * 1.7, 0, 6.283); g.fillStyle = '#e9dcbc'; g.fill(); g.clip(); const q = Math.max(u * 3.4 / img.width, u * 3.4 / img.height); g.drawImage(img, x - u * 1.5 - img.width * q / 2, top + u * 3.7 - img.height * q / 2, img.width * q, img.height * q); g.restore(); }
    else drawGlyph(g, ['eagle', 'amazon', 'snake', 'centaur'][k], x - u * 1.5, top + u * 3.7, u * 3.5);
    if (crown) { g.save(); g.fillStyle = '#ffd76a'; for (let i = -1; i <= 1; i++) { g.beginPath(); g.arc(x - u * 1.6 + i * u * 1.0, top + u * 8.9, u * 0.36, 0, 6.283); g.fill(); } g.restore(); }
  }
  // the same three-picture name the hi-score uses: nine to choose from, three chosen
  function picker(y0, y1, s) {
    SIGILS.forEach((id, i) => { const x = W / 2 + (i - 4) * (s + 12); drawGlyph(g, id, x, y0, s); if (i === H.cursor) { g.strokeStyle = '#ffd76a'; g.lineWidth = 4; g.beginPath(); g.arc(x, y0, s * 0.58, 0, 6.283); g.stroke(); } });
    for (let i = 0; i < 3; i++) { const x = W / 2 + (i - 1) * (s + 20); g.strokeStyle = '#efe3c6'; g.lineWidth = 2; g.beginPath(); g.arc(x, y1, s * 0.5, 0, 6.283); g.stroke(); if (H.sigil[i]) drawGlyph(g, H.sigil[i], x, y1, s); }
  }
  // THE SHELF: three wax tablets and a sandal (the way back). A gold ring is the cursor. A kept tablet
  // shows its three sigils, its journey, and a laurel once the god has received it. A blank one is blank.
  // fromPause: the shelf was full and the run wants a place, so the only act here is to break a tablet.
  // On a kept tablet, left to right: the journey's hero (sword raised once the god has received it), its
  // three sigils (its name), how far it has got (the strata and the work it stands in), then the whole
  // journey in two rows of pictures.
  H.drawShelf = (rows, idx, armed, fromPause) => {
    if (!fromPause) g.clearRect(0, 0, W, Hh);
    g.fillStyle = fromPause ? 'rgba(8,6,3,0.86)' : 'rgba(8,6,3,0.72)'; g.fillRect(0, 0, W, Hh);
    const tw = Math.min(W * 0.9, 980), th = Math.min(Hh * 0.18, 124), gap = th * 0.2, x0 = W / 2 - tw / 2, y0 = Hh * 0.07;
    rows.forEach((row, i) => {
      const y = y0 + i * (th + gap), on = i === idx, cy = y + th / 2;
      const pr = row ? rowProgress(row) : null;
      tablet(x0, y, tw, th, !!(pr && pr.crown && pr.won));
      if (row) {
        heroFigure(row.hero, x0 + th * 0.52, cy + th * 0.08, th * 0.7, pr.won, pr.crown && pr.won);
        row.sigil.forEach((id, k) => drawGlyph(g, id, x0 + th * 1.22 + k * th * 0.48, cy, th * 0.42));
        farMark(row.far, x0 + th * 2.8, cy, th * 0.34);
        journeyBlock(pr, x0 + th * 3.75, cy, tw - th * 3.95, th * 0.84);
        if (on && armed) pict.crack(x0 + tw / 2, cy, th * 0.95);
      }
      if (on) { g.save(); g.strokeStyle = armed ? '#d24a2a' : '#ffd76a'; g.lineWidth = 4; g.globalAlpha = armed ? 0.6 + 0.4 * Math.sin(performance.now() / 120) : 1; roundRect(x0 - 5, y - 5, tw + 10, th + 10, 13); g.stroke(); g.restore(); }
    });
    const sy = y0 + rows.length * (th + gap) + th * 0.36;
    pict.sandal(W / 2, sy, th * 0.62);
    if (idx === rows.length) { g.strokeStyle = '#ffd76a'; g.lineWidth = 4; g.beginPath(); g.arc(W / 2, sy, th * 0.42, 0, 6.283); g.stroke(); }
    const ky = Hh - 30; let x = W / 2 - 250;
    keycap('↑', x, ky, 26); keycap('↓', x + 30, ky, 26); x += 110;
    if (!fromPause || armed) { keycap('E', x, ky, 26); if (armed) pict.crack(x + 30, ky, 26); else pict.hand(x + 30, ky, 26); } x += 120;
    keycap('X', x, ky, 26); pict.crack(x + 30, ky, 26); x += 120;
    keycap('ESC', x, ky, 26); pict.sandal(x + 40, ky, 24);
  };
  // NAMING: the run you are in gets its three pictures. A blank tablet waits above them.
  H.drawNaming = () => {
    g.fillStyle = 'rgba(12,9,6,0.88)'; g.fillRect(0, 0, W, Hh);
    const s = Math.min(90, W / 12);
    pict.wax(W / 2, Hh * 0.2, Math.min(150, Hh * 0.24));
    picker(Hh * 0.5, Hh * 0.75, s);
    keycap('SPACE', W / 2 - 150, Hh * 0.92, 28); keycap('←', W / 2 - 30, Hh * 0.92, 28); keycap('→', W / 2 + 10, Hh * 0.92, 28); keycap('⌫', W / 2 + 80, Hh * 0.92, 28); keycap('ESC', W / 2 + 150, Hh * 0.92, 28);
  };

  // ── title ──
  H.drawTitle = (best) => {
    g.clearRect(0, 0, W, Hh);
    const grd = g.createLinearGradient(0, 0, 0, Hh);
    grd.addColorStop(0, 'rgba(10,7,4,0.55)'); grd.addColorStop(0.5, 'rgba(10,7,4,0.05)'); grd.addColorStop(1, 'rgba(10,7,4,0.7)');
    g.fillStyle = grd; g.fillRect(0, 0, W, Hh);
    const s = Math.min(W / 9, Hh / 6.2);
    carvedTitle(TITLE, W / 2, Hh * 0.27, s, '#ece2cb');
    carvedTitle(SUBTITLE, W / 2, Hh * 0.27 + s * 0.62, s * 0.3, '#d8b45a');
    drawCopyright(W / 2, Hh * 0.27 + s * 1.25, Math.max(14, s * 0.26));
    // start: SPACE + sandal, pulsing
    const pulse = 0.75 + 0.25 * Math.sin(performance.now() / 260);
    g.globalAlpha = pulse;
    const ky = Hh * 0.66;
    const w = keycap('SPACE', W / 2 - 22, ky, 34); pict.sandal(W / 2 + w / 2 + 6, ky, 40);
    keycap('T', W / 2 + w / 2 + 58, ky, 34);
    // J: the shelf of kept journeys. It does not start a run.
    keycap('J', W / 2 + w / 2 + 106, ky, 34); pict.wax(W / 2 + w / 2 + 142, ky, 36);
    g.globalAlpha = 1;
    // controls, as pictures: WASD feet, mouse/eye look, E hand, V looks, 1-4 weapons, ESC pause
    const cy = Hh * 0.79, step = Math.min(150, W / 7);
    let x = W / 2 - step * 2.5;
    ['W', 'A', 'S', 'D'].forEach((k, i) => keycap(k, x - 39 + i * 26, cy, 24)); pict.sandal(x + 22, cy + 30, 22); x += step;
    pict.eye(x, cy, 34); x += step;
    keycap('E', x - 14, cy, 26); pict.hand(x + 16, cy, 28); x += step;
    keycap('V', x - 18, cy, 26); pict.looks(x + 16, cy, 30); x += step;
    ['1', '2', '3', '4'].forEach((k, i) => { keycap(k, x - 39 + i * 26, cy, 24); pict.weapon(i, x - 39 + i * 26, cy + 30, 20); }); x += step;
    keycap('ESC', x - 14, cy, 26); pict.pause(x + 22, cy, 24);
    // v0.95 the four heroes: cards of the works' own figures, the chosen one lit; left/right or 1-4 chooses
    { const HERO = ['hero_heracles', 'hero_penthesilea', 'hero_medea', 'hero_atalanta'], cw = Math.min(120, W / 10), chh = cw * 1.3, hy = Hh * 0.43;
      HERO.forEach((id, i) => { const x = W / 2 + (i - 1.5) * (cw + 18), on = (H.heroIdx || 0) === i;
        g.save(); roundRect(x - cw / 2, hy, cw, chh, 8); g.fillStyle = on ? 'rgba(216,180,90,0.35)' : 'rgba(20,14,8,0.55)'; g.fill(); g.lineWidth = on ? 3 : 1; g.strokeStyle = on ? '#ffd76a' : 'rgba(239,227,198,0.4)'; g.stroke(); g.clip();
        const sp = art.sprites && art.sprites.get(id), img = sp && sp.tex.image;
        if (img && img.width) { const k = Math.min((cw - 8) / img.width, (chh - 8) / img.height); g.drawImage(img, x - img.width * k / 2, hy + chh - 4 - img.height * k, img.width * k, img.height * k); }
        else drawGlyph(g, ['eagle', 'amazon', 'snake', 'centaur'][i], x, hy + chh / 2, cw * 0.7);
        g.restore(); });
      keycap('←', W / 2 - 2 * (cw + 18) - 10, hy + chh / 2, 26); keycap('→', W / 2 + 2 * (cw + 18) + 10, hy + chh / 2, 26); }
    // the arcade layer's keys: Q the Gorgon's head, F a fire-pot, C a kick, X the wings, 5-6 the new weapons
    { const ay = Hh * 0.875, st2 = Math.min(110, W / 9); let ax = W / 2 - st2 * 2;
      keycap('Q', ax - 14, ay, 24); pict.gorgon(ax + 16, ay, 26); ax += st2;
      keycap('F', ax - 14, ay, 24); pict.pot(ax + 14, ay, 26); ax += st2;
      keycap('C', ax - 14, ay, 24); pict.foot(ax + 14, ay, 26); ax += st2;
      keycap('X', ax - 14, ay, 24); pict.wing(ax + 18, ay, 28); ax += st2;
      ['5', '6'].forEach((k, i) => { keycap(k, ax - 20 + i * 28, ay, 24); pict.weapon(4 + i, ax - 20 + i * 28, ay + 28, 18); });
      pict.weapon(6, ax + 48, ay + 28, 18, '#ffd76a');
      // v1.50: 9 0 - = the club, the straps, the staff, the javelin
      ['9', '0', '-', '='].forEach((k, i) => { keycap(k, ax + 96 + i * 26, ay, 22); pict.weapon(8 + i, ax + 96 + i * 26, ay + 28, 18); }); }
    // the klepsydra contest: up or down fills the jar; a full jar means the run ends when the water does
    { const vx = 52, vy = Hh * 0.46; keycap('↑', vx, vy - 30, 22); keycap('↓', vx, vy + 30, 22); pict.vessel(vx + 36, vy, 40, H.contest ? 1 : 0.12);
      if (H.contest) { g.strokeStyle = '#ffd76a'; g.lineWidth = 2; g.beginPath(); g.arc(vx + 36, vy, 30, 0, 6.283); g.stroke(); } }
    // best run: its sigils and its abacus
    if (best) { drawSigils(best.sigil, W * 0.08, Hh * 0.9, 30); drawAbacus(best.score, W * 0.08 + 110, Hh * 0.9 - 18, 150, 36); }
    g.font = `13px ${SERIF}`; g.fillStyle = 'rgba(239,227,198,0.75)'; g.textAlign = 'right'; g.fillText('v' + VERSION, W - 12, Hh - 12);
  };

  function drawSigils(list, x, y, s) { (list || []).forEach((id, i) => drawGlyph(g, id, x + i * (s + 6), y, s)); }
  function drawAbacus(score, x, y, w, h, hot) {
    const rods = 7, beads = impl.abacusRods(score, rods);
    g.save();
    g.fillStyle = '#5a4126'; g.fillRect(x, y, w, h);
    g.fillStyle = '#d9c9a0'; g.fillRect(x + 2, y + 2, w - 4, h - 4);
    g.fillStyle = '#5a4126'; g.fillRect(x + 2, y + h * 0.32, w - 4, 2);   // the bar
    for (let r = 0; r < rods; r++) {
      const rx = x + w - (r + 0.5) * (w / rods), d = beads[r], lit = hot === r;
      const rw = w / rods;
      if (lit) {
        const a = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(performance.now() / 120));
        g.fillStyle = `rgba(255,215,106,${a})`;
        g.fillRect(rx - rw * 0.46, y + 1, rw * 0.92, h - 2);
      }
      g.strokeStyle = lit ? '#ffd76a' : '#6b5230'; g.lineWidth = lit ? 2 : 1; g.beginPath(); g.moveTo(rx, y + 3); g.lineTo(rx, y + h - 3); g.stroke();
      const br = Math.min(rw * 0.36, h * 0.09);
      g.fillStyle = lit ? '#ffd76a' : '#2a2018';
      if (d >= 5) { g.beginPath(); g.arc(rx, y + h * 0.32 - br * 1.3, br, 0, 6.283); g.fill(); }
      for (let i = 0; i < d % 5; i++) { g.beginPath(); g.arc(rx, y + h * 0.32 + br * 1.4 + i * br * 2.1, br, 0, 6.283); g.fill(); }
    }
    g.restore();
  }
  H.drawAbacus = drawAbacus;

  // ── the status bar ──
  // v1.65 WHAT THE DOOR WANTS: the shut door's pictures in its order, then its coin. Gold ring = read; the next one
  // pulses; the coin is bright when held. Drawn high in the middle of the glass for a few seconds. No text.
  function drawWant(G) {
    const w = G.want; if (!w || G.t > w.until) return;
    const r = w.r, n = r.glyphs.length, s = 46, gap = 12, coin = r.key ? 1 : 0;
    const total = (n + coin) * s + (n + coin - 1) * gap + (coin ? 18 : 0), x0 = W / 2 - total / 2 + s / 2, y = 92;
    const fade = Math.min(1, (w.until - G.t) / 0.6), pulse = 0.5 + 0.5 * Math.sin(performance.now() / 140);
    g.save(); g.globalAlpha = fade;
    g.fillStyle = 'rgba(10,7,4,0.62)'; g.fillRect(x0 - s / 2 - 12, y - s / 2 - 10, total + 24, s + 20);
    r.glyphs.forEach((id, i) => {
      const x = x0 + i * (s + gap), done = i < (r.progress | 0), next = i === (r.progress | 0);
      g.globalAlpha = fade * (done || next ? 1 : 0.45);
      drawGlyph(g, id, x, y, s);
      if (done || next) { g.strokeStyle = done ? '#ffd76a' : `rgba(255,226,122,${0.4 + 0.6 * pulse})`; g.lineWidth = next ? 4 : 3; g.beginPath(); g.arc(x, y, s * 0.56 + (next ? pulse * 3 : 0), 0, 6.283); g.stroke(); }
    });
    if (coin) {
      const held = G.player.keys.has(r.key), x = x0 + n * (s + gap) + 18;
      g.globalAlpha = fade; g.fillStyle = '#efe3c6'; g.fillRect(x - 15, y - 1, 8, 2);
      g.globalAlpha = fade * (held ? 1 : 0.4); drawGlyph(g, r.key, x + s * 0.2, y, s);
      g.strokeStyle = held ? '#ffd76a' : `rgba(255,226,122,${0.4 + 0.6 * pulse})`; g.lineWidth = 3; g.beginPath(); g.arc(x + s * 0.2, y, s * 0.56, 0, 6.283); g.stroke();
    }
    g.restore();
  }
  H.drawPlay = (G, dt) => {
    g.clearRect(0, 0, W, Hh);
    const P = G.player, bh = H.barH(), by = Hh - bh;
    // hurt / pickup washes
    if (P.hurtT > 0) { g.fillStyle = `rgba(160,20,10,${P.hurtT * 0.9})`; g.fillRect(0, 0, W, by); }
    if (G.p2) {
      g.save();
      g.strokeStyle = 'rgba(233,220,188,0.45)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, by); g.stroke();
      const hp = Math.max(0, Math.min(1, G.p2.hp / 100)), cx = W * 0.75, cy = 40;
      g.fillStyle = '#3a2218'; g.beginPath(); g.arc(cx, cy, 16, 0, 6.283); g.fill();
      g.fillStyle = G.p2.hp > 0 ? '#d8b45a' : '#6a3030';
      g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 16, -Math.PI / 2, -Math.PI / 2 + hp * Math.PI * 2); g.closePath(); g.fill();
      g.restore();
    }
    if (G.versus && G.duel) {
      const pips = (n, x, fill) => { for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x + i * 16, 22, 5, 0, 6.283); g.fillStyle = i < n ? fill : 'rgba(40,28,16,0.55)'; g.fill(); g.strokeStyle = '#e9dcbc'; g.stroke(); } };
      pips(G.duel.a | 0, W * 0.5 - 88, '#d8b45a');
      pips(G.duel.b | 0, W * 0.5 + 16, '#efe3c6');
    }
    // omens: Zeus's thunder flashes white; the truce shows an olive branch with its time running out as a ring
    if (G.flash > 0) { g.fillStyle = `rgba(255,252,235,${Math.min(0.85, G.flash)})`; g.fillRect(0, 0, W, by); }
    // v1.50 the warp: a vortex that turns in and clears (every herm, mouth, gate of horn or ivory, time gate)
    if (G.warpT > G.t) {
      const k = (G.warpT - G.t) / 0.9, cxw = W / 2, cyw = by / 2, Rm = Math.hypot(W, by) * 0.5;
      g.save(); g.globalAlpha = Math.min(1, k * 1.6);
      const tint = { ivory: '244,239,226', horn: '216,154,74', elysium: '200,255,210' }[G.warpKind] || '159,216,255';
      const grd = g.createRadialGradient(cxw, cyw, 0, cxw, cyw, Rm); grd.addColorStop(0, 'rgba(255,250,230,0.9)'); grd.addColorStop(0.35, `rgba(${tint},0.35)`); grd.addColorStop(1, 'rgba(10,8,20,0.7)');
      g.fillStyle = grd; g.fillRect(0, 0, W, by);
      g.strokeStyle = `rgba(${tint},0.85)`; g.lineWidth = 3;
      for (let arm = 0; arm < 6; arm++) { g.beginPath(); for (let s = 0; s < 40; s++) { const r = Rm * (s / 40) * (0.3 + k), a = arm * Math.PI / 3 + s * 0.16 + (1 - k) * 7; const px = cxw + Math.cos(a) * r, py = cyw + Math.sin(a) * r; s ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); }
      g.restore();
    }
    if (G.omen && G.omen.kind === 'truce') {
      const k = Math.max(0, (G.omen.until - G.t) / (G.omen.until - G.omen.t0)), ox = W / 2, oy = 54;
      g.save(); g.strokeStyle = '#d8b45a'; g.lineWidth = 4; g.beginPath(); g.arc(ox, oy, 30, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); g.stroke();
      g.strokeStyle = '#6f8f3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(ox - 20, oy + 14); g.quadraticCurveTo(ox, oy - 4, ox + 20, oy - 16); g.stroke();
      g.fillStyle = '#9fbf5a'; for (let i = 0; i < 6; i++) { const t = i / 5, lx = ox - 20 + 40 * t, ly = oy + 14 - 30 * t; g.beginPath(); g.ellipse(lx + (i % 2 ? 6 : -6), ly - 4, 7, 3, i % 2 ? 0.6 : -0.6, 0, 6.283); g.fill(); }
      g.restore();
    }
    // the kill feed: the creatures' own cut-outs, fading (no names)
    (G.feed || []).forEach((f, i) => { const age = G.t - f.t; if (age > 4 || !f.img) return; g.globalAlpha = Math.max(0, 1 - age / 4); const s = 54, x = W - s - 14, y = 14 + i * (s + 6); g.fillStyle = 'rgba(20,14,8,0.55)'; g.fillRect(x - 3, y - 3, s + 6, s + 6); const k = Math.min(s / f.img.width, s / f.img.height); g.drawImage(f.img, x + (s - f.img.width * k) / 2, y + (s - f.img.height * k) / 2, f.img.width * k, f.img.height * k); g.globalAlpha = 1; });
    // v0.95 the arcade strip (top left, under the medals): hero, Gorgon heads, pots, bronze keys, the six pieces, coins
    { const P2 = G.player, y0 = 70, sz = 22; let x = 18;
      const hs = art.sprites && P2.hero && art.sprites.get(P2.hero.art), himg = hs && hs.tex.image;
      g.fillStyle = 'rgba(20,14,8,0.5)'; g.fillRect(8, y0 - 18, 46, 56);
      if (himg && himg.width) { const k = Math.min(42 / himg.width, 52 / himg.height); g.drawImage(himg, 31 - himg.width * k / 2, y0 + 36 - himg.height * k, himg.width * k, himg.height * k); }
      x = 66;
      const row = (n, drawOne, cap = 9) => { for (let i = 0; i < Math.min(cap, n); i++) drawOne(x + i * (sz * 0.7), y0); if (n > 0) x += Math.min(cap, n) * sz * 0.7 + 10; };
      row(P2.gorgon || 0, (a, b) => pict.gorgon(a, b, sz));
      row(P2.pots || 0, (a, b) => pict.pot(a, b, sz));
      row(P2.bkeys || 0, (a, b) => pict.bkey(a, b, sz));
      if ((P2.pieces || []).length || P2.cyclT) { for (let i = 1; i <= 6; i++) pict.piece(x + (i - 1) * 11, y0, sz, (P2.pieces || []).includes(i) || P2.cyclT > G.t); x += 76; }
      // coins: a small abacus of owl coins (one coin per unit, a gold bar per five)
      if (P2.coins) { pict.coin(x, y0, sz); const fives = Math.floor(P2.coins / 5), ones = P2.coins % 5; for (let i = 0; i < fives; i++) { g.fillStyle = '#d9b44a'; g.fillRect(x + 14 + i * 7, y0 - 9, 5, 18); } for (let i = 0; i < ones; i++) { g.fillStyle = '#f2dc8a'; g.beginPath(); g.arc(x + 18 + fives * 7 + i * 7, y0, 2.6, 0, 6.283); g.fill(); } x += 30 + fives * 7 + ones * 7; }
      // second row: amulet with its time as a ring, wax of the wings, the horses' wind, the comrades
      const y1 = y0 + 34; let x2 = 66;
      if (P2.amulet && P2.amulet.until > G.t) { pict.amulet(P2.amulet.id, x2, y1, sz); const k = (P2.amulet.until - G.t) / 22; g.strokeStyle = '#ffd76a'; g.lineWidth = 2.5; g.beginPath(); g.arc(x2, y1, sz * 0.62, -1.57, -1.57 + k * 6.283); g.stroke(); x2 += 34; }
      if (P2.wings) { pict.wing(x2 + 10, y1, sz * 1.2, (P2.wax || 0) / 100); x2 += 42; }
      if (P2.chariot) { pict.horse(x2, y1, sz); g.fillStyle = 'rgba(239,227,198,0.25)'; g.fillRect(x2 + 14, y1 - 3, 40, 6); g.fillStyle = P2.chariot.stam > 0.25 ? '#9fd86a' : '#d24a2a'; g.fillRect(x2 + 14, y1 - 3, 40 * P2.chariot.stam, 6); x2 += 64; }
      if (P2.pegasus) { pict.horse(x2, y1, sz); pict.wing(x2 + 8, y1 - 8, sz * 0.7, P2.pegasus.stam); x2 += 40; }
      if (P2.appleUntil > G.t) { pict.apple(x2, y1, sz); const k = (P2.appleUntil - G.t) / 22; g.strokeStyle = '#ffd76a'; g.lineWidth = 2; g.beginPath(); g.arc(x2, y1, sz * 0.55, -1.57, -1.57 + Math.max(0, k) * 6.283); g.stroke(); x2 += 32; }
      if (P2.thread) { pict.beads(x2 + 16, y1, sz); x2 += 48; }
      if (P2.wagerUntil > G.t) { g.fillStyle = '#ff8a2a'; g.beginPath(); g.moveTo(x2, y1 - 10); g.lineTo(x2 + 6, y1 + 8); g.lineTo(x2 - 6, y1 + 8); g.closePath(); g.fill(); const k = (P2.wagerUntil - G.t) / 40; g.strokeStyle = '#ffd76a'; g.lineWidth = 2; g.beginPath(); g.arc(x2, y1, 14, -1.57, -1.57 + Math.max(0, k) * 6.283); g.stroke(); x2 += 28; }
      const frac = G.arcade && G.arcade.clockFrac ? G.arcade.clockFrac() : null;
      if (G.contest || frac !== null) { pict.vessel(x2 + 8, y1, sz * 1.3, frac === null ? 1 : frac); x2 += 36; }
      const gal = P2.gallery ? P2.gallery.size : 0;
      for (let i = 0; i < Math.min(gal, 21); i++) pict.cone(x2 + i * 8, y1, 16, true);
      const allies = G.arcade ? G.arcade.allies.filter((a) => !a.dead).length : 0; for (let i = 0; i < allies; i++) pict.helmet(x2 + gal * 8 + 12 + i * 18, y1, sz * 0.9);
    }
    // Circe's swine: the world through a pig's pink haze, a snout in the corner; Medusa's gaze greys the edges
    if (G.player.pig > G.t) { g.fillStyle = 'rgba(232,150,170,0.22)'; g.fillRect(0, 0, W, H.barH ? Hh - H.barH() : Hh); pict.pig(W / 2, 70, 60); }
    if (G.player.stoneT > 0) { g.fillStyle = `rgba(150,150,150,${Math.min(0.6, G.player.stoneT * 0.5)})`; g.fillRect(0, 0, W, Hh); }
    if (G.gorgonT > G.t) { g.globalAlpha = Math.min(1, (G.gorgonT - G.t) * 2); pict.gorgon(W / 2, Hh * 0.38, Math.min(W, Hh) * 0.35); g.globalAlpha = 1; }
    // medals: one gold sigil per work cleared
    [...(G.medals || [])].forEach((wid, i) => { const w = WORKS.find((q) => q.id === wid); if (!w) return; g.save(); g.beginPath(); g.arc(30 + i * 34, 30, 15, 0, 6.283); g.fillStyle = '#d8b04a'; g.fill(); g.restore(); drawGlyph(g, w.sigil, 30 + i * 34, 30, 24); });
    // crosshair, and the gold corners when a body sits in the line of the stone
    const cxh = W / 2, cyh = by / 2;
    g.strokeStyle = 'rgba(255,240,200,0.8)'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(cxh - 7, cyh); g.lineTo(cxh + 7, cyh); g.moveTo(cxh, cyh - 7); g.lineTo(cxh, cyh + 7); g.stroke();
    if (G.lock) {
      g.strokeStyle = '#ffd76a'; g.lineWidth = 2;
      const s = 16;
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
        g.beginPath(); g.moveTo(cxh + sx * s, cyh + sy * (s - 7)); g.lineTo(cxh + sx * s, cyh + sy * s); g.lineTo(cxh + sx * (s - 7), cyh + sy * s); g.stroke();
      });
    }
    if (P.charge > 0.04) {
      g.strokeStyle = '#f2d48a'; g.lineWidth = 3;
      g.beginPath(); g.arc(cxh, cyh, 22, -Math.PI / 2, -Math.PI / 2 + P.charge * Math.PI * 2); g.stroke();
    }
    // wax tablet
    if (P.map && P.seen) drawTablet(G, cxh, 118);
    // the shield of Achilles: main.js draws the bronze world into this round; the HUD gives it a rim of gold
    else if (P.aspis && P.view3d) drawShieldFrame();
    // round shield of gossip: beasts and doors near you
    drawRadar(G, W - 78, 78);
    drawBless(P.bless);
    // the journey's stamp: when a work is first stood in, a ring's door reads true, or the god refuses, the
    // whole journey shows for a few seconds as one row on a strip of wax, the new one ringed
    // (not under the pause, the shelf or the fallen screen: dt is 0 there, or the run is over)
    if (dt > 0 && G.stampT > G.t && G.progress && !G.over && !G.won) {
      const rw = Math.min(W * 0.72, 760), rh = Math.max(26, rw / 26);
      g.save(); g.globalAlpha = Math.min(1, (G.stampT - G.t) / 0.7);
      roundRect(W / 2 - rw / 2 - 10, by - rh - 22, rw + 20, rh + 12, 8); g.fillStyle = 'rgba(196,163,106,0.92)'; g.fill(); g.strokeStyle = '#6a4a28'; g.lineWidth = 2; g.stroke();
      journeyRow(G.progress(), W / 2 - rw / 2, by - rh / 2 - 16, rw, G.stampId);
      g.restore();
    }
    // lamp oil, a flame that shrinks
    if (G.sight && G.sight.drain) {
      const o = Math.max(0, Math.min(1, (P.oil || 0) / 100));
      g.save(); g.translate(56, by - 36); g.fillStyle = '#e6c56a'; g.globalAlpha = 0.35 + 0.65 * o;
      g.beginPath(); g.ellipse(0, 8, 7, 10 * o + 2, 0, 0, 6.283); g.fill(); g.restore();
    }
    // bar ground: a band of the Gigantomachy, darkened
    const band = art.walls && art.walls[1] && art.walls[1][0] && art.walls[1][0].image;
    if (band && band.width) { g.drawImage(band, 0, band.height * 0.35, band.width, band.height * 0.3, 0, by, W, bh); g.fillStyle = 'rgba(25,18,10,0.72)'; g.fillRect(0, by, W, bh); }
    else { g.fillStyle = '#2a2016'; g.fillRect(0, by, W, bh); }
    g.fillStyle = '#d8b45a'; g.fillRect(0, by, W, 2);
    const pad = bh * 0.1, cell = (W - pad * 2) / 9;
    const cx = (i) => pad + cell * (i + 0.5), cy = by + bh / 2;
    // 0 ring map: six nested squares (the strata), the current ring lit, the rings already opened gold-edged
    const ring = G.lastRing ?? 5;
    for (let r = 5; r >= 0; r--) { const s = bh * (0.16 + r * 0.13); g.strokeStyle = r === ring ? '#ffd76a' : 'rgba(239,227,198,0.4)'; g.lineWidth = r === ring ? 2.5 : 1; g.strokeRect(cx(0) - s / 2, cy - s / 2, s, s); }
    // 1-2 abacus (score)
    drawAbacus(P.score, cx(1) - cell * 0.45, by + pad, cell * 1.9, bh - pad * 2);
    // 3 laurels (lives)
    for (let i = 0; i < Math.max(0, P.lives); i++) laurel(cx(3) - cell * 0.3 + i * cell * 0.3, cy, bh * 0.22);
    // 4 the face
    drawFace(cx(4), cy, bh * 0.86, P, G.t);
    // 5 amphora (health)
    amphora(cx(5), cy, bh * 0.8, Math.min(1, Math.max(0, P.hp) / 100));
    if (P.hp > 100) { g.fillStyle = 'rgba(255,215,106,0.85)'; for (let i = 0; i < Math.min(5, Math.ceil((P.hp - 100) / 10)); i++) { g.beginPath(); g.arc(cx(5) + bh * 0.3, cy + bh * 0.3 - i * bh * 0.12, bh * 0.045, 0, 6.283); g.fill(); } }   // overfed: drops above the brim
    // 6-7 weapon and pips
    const wi = P.weapon;
    pict.weapon(wi, cx(6) - cell * 0.25, cy, bh * 0.55, '#ffe9b0');
    const ammoName = { 1: 'sling', 2: 'bow', 3: 'bolt', 4: 'pitch', 6: 'light', 7: 'diskos', 11: 'javelin' }[wi];
    if (ammoName && P.ammo[ammoName] != null) {
      const n = P.ammo[ammoName], per = 15, ps = Math.min(cell / per * 0.9, bh * 0.1);
      for (let i = 0; i < Math.min(n, 60); i++) { g.fillStyle = i < 15 ? '#f0e2b8' : i < 30 ? '#e2c27a' : '#d89a4a'; g.beginPath(); g.arc(cx(6) + cell * 0.2 + (i % per) * ps * 1.25, by + pad * 1.6 + Math.floor(i / per) * ps * 1.6, ps * 0.5, 0, 6.283); g.fill(); }
    }
    // weapons owned, small
    { const nw = P.owned.length, sp = cell * 0.96 / nw;
      for (let i = 0; i < nw; i++) pict.weapon(i, cx(7) + (i - (nw - 1) / 2) * sp, by + bh - pad * 2.2, Math.min(bh * 0.16, sp * 1.3), P.owned[i] ? (i === wi ? '#ffd76a' : '#efe3c6') : 'rgba(239,227,198,0.2)'); }
    // 8 keys: one coin per ring lock, outermost first (each is that ring's own picture)
    ['tower', 'bull_leap', 'horseman', 'lionbull', 'owl'].forEach((k, i) => { g.globalAlpha = P.keys.has(k) ? 1 : 0.16; drawGlyph(g, k, cx(8) - cell * 0.4 + (i % 3) * cell * 0.4, cy + (i < 3 ? -bh * 0.18 : bh * 0.2), bh * 0.32); });
    g.globalAlpha = 1;
  };
  function laurel(x, y, s) {
    g.save(); g.fillStyle = '#9fbf5a'; g.strokeStyle = '#d8b45a'; g.lineWidth = 1.5;
    for (let i = 0; i < 7; i++) { const a = -2.6 + i * 0.36; for (const side of [-1, 1]) { g.beginPath(); g.ellipse(x + side * Math.cos(a) * s * 0.7, y + Math.sin(a) * s * 0.7, s * 0.22, s * 0.1, a * side, 0, 6.283); g.fill(); } }
    g.restore();
  }
  function amphora(x, y, s, fill) {
    g.save();
    const path = () => { g.beginPath(); g.moveTo(x - s * 0.12, y - s * 0.46); g.lineTo(x + s * 0.12, y - s * 0.46); g.quadraticCurveTo(x + s * 0.1, y - s * 0.3, x + s * 0.3, y - s * 0.12); g.quadraticCurveTo(x + s * 0.32, y + s * 0.25, x, y + s * 0.48); g.quadraticCurveTo(x - s * 0.32, y + s * 0.25, x - s * 0.3, y - s * 0.12); g.quadraticCurveTo(x - s * 0.1, y - s * 0.3, x - s * 0.12, y - s * 0.46); g.closePath(); };
    path(); g.fillStyle = '#3a2416'; g.fill();
    g.save(); path(); g.clip();
    const top = y + s * 0.48 - fill * s * 0.94;
    g.fillStyle = fill > 0.25 ? '#e8b448' : '#d24a2a'; g.fillRect(x - s * 0.4, top, s * 0.8, s);
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x - s * 0.4, top, s * 0.8, 2);
    g.restore();
    path(); g.lineWidth = 2; g.strokeStyle = '#c56b34'; g.stroke();
    g.strokeStyle = '#c56b34'; g.beginPath(); g.arc(x - s * 0.2, y - s * 0.32, s * 0.12, 1.2, 4.4); g.stroke(); g.beginPath(); g.arc(x + s * 0.2, y - s * 0.32, s * 0.12, -1.3, 1.9); g.stroke();
    g.restore();
  }
  // the face: a marble head from the art that looks about, chips as health falls, greys at death
  function drawFace(x, y, s, P, t) {
    g.save();
    roundRect(x - s * 0.42, y - s * 0.5, s * 0.84, s, 8); g.fillStyle = '#1a130c'; g.fill(); g.clip();
    const img = art.faces && art.faces.length ? art.faces[Math.min(art.faces.length - 1, Math.floor((1 - Math.max(0, P.hp) / 100) * art.faces.length))] : null;
    const look = Math.sin(t * 0.7) > 0.6 ? 1 : Math.sin(t * 0.7) < -0.6 ? -1 : 0;
    if (img) {
      const k = Math.max(s * 0.84 / img.width, s / img.height);
      g.drawImage(img, x - img.width * k / 2 + look * s * 0.05, y - img.height * k / 2, img.width * k, img.height * k);
    } else {
      // a Corinthian helmet in silhouette (until the art's head is built)
      g.fillStyle = '#c9a65a'; g.beginPath(); g.ellipse(x + look * s * 0.04, y - s * 0.05, s * 0.3, s * 0.4, 0, 0, 6.283); g.fill();
      g.fillStyle = '#1a130c'; g.fillRect(x - s * 0.2 + look * s * 0.04, y - s * 0.1, s * 0.4, s * 0.07); g.fillRect(x - s * 0.04 + look * s * 0.04, y - s * 0.1, s * 0.08, s * 0.4);
      g.fillStyle = '#b8402a'; g.beginPath(); g.ellipse(x, y - s * 0.42, s * 0.32, s * 0.08, 0, Math.PI, 0); g.fill();
    }
    const dmg = 1 - Math.max(0, P.hp) / 100;
    g.strokeStyle = `rgba(30,20,10,${0.3 + dmg * 0.6})`; g.lineWidth = 1.5;
    for (let i = 0; i < Math.floor(dmg * 8); i++) { const a = i * 2.39; g.beginPath(); g.moveTo(x + Math.cos(a) * s * 0.1, y + Math.sin(a) * s * 0.15); g.lineTo(x + Math.cos(a) * s * 0.35, y + Math.sin(a * 1.3) * s * 0.45); g.stroke(); }
    if (P.hurtT > 0) { g.fillStyle = 'rgba(200,30,20,0.35)'; g.fillRect(x - s, y - s, s * 2, s * 2); }
    if (P.hp <= 0) { g.fillStyle = 'rgba(120,120,120,0.6)'; g.fillRect(x - s, y - s, s * 2, s * 2); }
    g.restore();
  }

  function senseOf(G) {
    const P = G.player;
    return { glass: !!P.glass, scry: !!P.scry, plan: !!P.plan, knownRings: P.knownRings, metWork: G.metWork };
  }
  function ink(px, py, color, r) {
    g.fillStyle = color; g.beginPath(); g.arc(px, py, r, 0, 6.283); g.fill();
  }
  function drawShieldFrame() {
    const r = aspisRect(W, Hh, H.barH());
    g.save();
    g.strokeStyle = '#6a4a20'; g.lineWidth = 9; g.beginPath(); g.arc(r.cx, r.cy, r.r - 2, 0, 6.283); g.stroke();
    g.strokeStyle = '#e2bb5a'; g.lineWidth = 3; g.beginPath(); g.arc(r.cx, r.cy, r.r - 2, 0, 6.283); g.stroke();
    // the rim's studs, and the five folds of the shield (Iliad 18.481) as thin rings
    g.fillStyle = '#f2d48a'; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; g.beginPath(); g.arc(r.cx + Math.cos(a) * (r.r - 2), r.cy + Math.sin(a) * (r.r - 2), 2.2, 0, 6.283); g.fill(); }
    g.strokeStyle = 'rgba(226,187,90,0.28)'; g.lineWidth = 1; for (let k = 1; k <= 4; k++) { g.beginPath(); g.arc(r.cx, r.cy, r.r + 2 + k * 2.5, 0, 6.283); g.stroke(); }
    g.restore();
  }
  // wax tablet: walked ground, plus whatever a sight has opened. No words.
  function drawTablet(G, x, y) {
    const P = G.player, world = G.world;
    if (!world || !P.seen) return;
    const Nw = world.N, kind = world.kind, seen = P.seen, sense = senseOf(G);
    const span = 21, cell = 4.2, w = span * cell, h = span * cell;
    g.save();
    g.translate(x - w / 2, y);
    roundRect(0, 0, w, h, 6); g.fillStyle = '#c4a36a'; g.fill(); g.strokeStyle = '#6a4a28'; g.lineWidth = 2; g.stroke();
    const sx = Math.floor(P.x) - (span >> 1), sy = Math.floor(P.y) - (span >> 1);
    const shown = (gx, gy) => gx >= 0 && gy >= 0 && gx < Nw && gy < Nw && cellShown(seen, Nw, gx, gy, P.x, P.y, world.work[gy * Nw + gx], world.ring[gy * Nw + gx], sense);
    for (let iy = 0; iy < span; iy++) for (let ix = 0; ix < span; ix++) {
      const gx = sx + ix, gy = sy + iy;
      if (!shown(gx, gy)) continue;
      const k = kind[gy * Nw + gx];
      g.fillStyle = (k === K.WALL || k === K.PUSH || k === K.VOID || k === K.COLUMN) ? '#5c4630' : (k === K.DOOR || k === K.LOCK) ? '#f3e6c4' : '#e6d2a4';
      g.fillRect(ix * cell + 0.4, iy * cell + 0.4, cell - 0.8, cell - 0.8);
    }
    const at = (wx, wy) => [(wx - sx) * cell, (wy - sy) * cell];
    const onPage = (wx, wy) => wx >= sx && wy >= sy && wx < sx + span && wy < sy + span;
    const veil = world.veil;
    if (veil) {
      for (const s of veil.seams) {
        if (!seamVisible(s.tool, sense) || !shown(s.x, s.y) || !onPage(s.x, s.y)) continue;
        const [dx, dy] = at(s.x + 0.5, s.y + 0.5); ink(dx, dy, DOT.seam, 1.5);
      }
      if (sense.scry || sense.plan) {
        for (const r of veil.rings) if (shown(r.x, r.y) && onPage(r.x, r.y)) { const [dx, dy] = at(r.x + 0.5, r.y + 0.5); ink(dx, dy, DOT.ring, 1.5); }
        for (const m of veil.mouths) for (const [mx, my] of [[m.ax, m.ay], [m.bx, m.by]]) if (shown(mx, my) && onPage(mx, my)) { const [dx, dy] = at(mx + 0.5, my + 0.5); ink(dx, dy, DOT.mouth, 1.6); }
      }
    }
    const finds = sense.glass || sense.scry || sense.plan;
    if (finds && showFriendDot(sense, true)) {
      for (const a of G.actors || []) {
        if (!a || a.dead || !a.friendly) continue;
        const gx = Math.floor(a.x), gy = Math.floor(a.y);
        if (!shown(gx, gy) || !onPage(gx, gy)) continue;
        const [dx, dy] = at(a.x, a.y); ink(dx, dy, DOT.friend, 1.7);
      }
      for (const it of G.items || []) {
        if (!it || it.taken || !it.P) continue;
        const gx = Math.floor(it.x), gy = Math.floor(it.y);
        if (!shown(gx, gy) || !onPage(gx, gy)) continue;
        const [dx, dy] = at(it.x, it.y);
        if (it.P.key) ink(dx, dy, DOT.key, 1.5);
        else if ((sense.scry || sense.plan) && (it.P.score || it.id === 'plan_eye')) ink(dx, dy, DOT.cache, 1.5);
      }
      for (const m of G.medallions || []) {
        const gx = Math.floor(m.x), gy = Math.floor(m.y);
        if (!shown(gx, gy) || !onPage(gx, gy)) continue;
        const [dx, dy] = at(m.x, m.y); ink(dx, dy, DOT.key, 1.4);
      }
    }
    g.fillStyle = '#2a1c10'; g.beginPath(); g.arc((P.x - sx) * cell, (P.y - sy) * cell, 2.2, 0, 6.283); g.fill();
    g.restore();
  }
  // a round gossip: green people always, red beasts, pale doors, and the colours a sight has earned
  function drawRadar(G, x, y) {
    const P = G.player, world = G.world;
    if (!world) return;
    const R = 58, reach = radarReach(P), Nw = world.N, kind = world.kind, sense = senseOf(G);
    const veil = world.veil;
    const seamAt = (ix, iy) => veil && veil.seams.find((s) => s.x === ix && s.y === iy);
    g.save();
    g.beginPath(); g.arc(x, y, R, 0, 6.283); g.clip();
    g.fillStyle = 'rgba(28,22,16,0.55)'; g.fillRect(x - R, y - R, R * 2, R * 2);
    const px = Math.floor(P.x), py = Math.floor(P.y);
    for (let oy = -reach; oy <= reach; oy++) for (let ox = -reach; ox <= reach; ox++) {
      if (ox * ox + oy * oy > reach * reach) continue;
      const ix = px + ox, iy = py + oy;
      if (ix < 1 || iy < 1 || ix >= Nw - 1 || iy >= Nw - 1) continue;
      const k = kind[iy * Nw + ix];
      if (k !== K.DOOR && k !== K.LOCK) continue;
      const seam = seamAt(ix, iy);
      if (seam && !seamVisible(seam.tool, sense)) continue;
      g.fillStyle = seam ? DOT.seam : DOT.door;
      g.fillRect(x + (ox / reach) * (R - 4) - 1.4, y + (oy / reach) * (R - 4) - 1.4, 2.8, 2.8);
    }
    const place = (wx, wy, color, rad) => {
      const dx = wx - P.x, dy = wy - P.y;
      if (dx * dx + dy * dy > reach * reach) return;
      ink(x + (dx / reach) * (R - 6), y + (dy / reach) * (R - 6), color, rad);
    };
    for (const a of G.actors || []) {
      if (!a || a.dead) continue;
      if (a.friendly) { if (showFriendDot(sense, false)) place(a.x, a.y, DOT.friend, 2.4); }
      else place(a.x, a.y, DOT.foe, 2.3);
    }
    if (sense.glass || sense.scry || sense.plan) {
      for (const it of G.items || []) if (it && !it.taken && it.P && it.P.key) place(it.x, it.y, DOT.key, 2.1);
      for (const m of G.medallions || []) place(m.x, m.y, DOT.key, 2.0);
    }
    if (veil && (sense.scry || sense.plan)) {
      for (const r of veil.rings) place(r.x + 0.5, r.y + 0.5, DOT.ring, 2.1);
      for (const m of veil.mouths) { place(m.ax + 0.5, m.ay + 0.5, DOT.mouth, 2.2); place(m.bx + 0.5, m.by + 0.5, DOT.mouth, 2.2); }
      for (const it of G.items || []) if (it && !it.taken && it.P && (it.P.score || it.id === 'plan_eye' || it.id === 'hook')) place(it.x, it.y, it.id === 'hook' ? DOT.ring : DOT.cache, 2.0);
    }
    marks(G, x, y, R, reach, sense);
    ink(x, y, DOT.key, 2.4);
    g.restore();
    g.beginPath(); g.arc(x, y, R, 0, 6.283); g.strokeStyle = 'rgba(239,227,198,0.55)'; g.lineWidth = 2; g.stroke();
  }

  // v1.50 THE MARKS (Douglas: every new thing on the round gossip as a picture, coloured, and pulsing or cycling by how
  // much it matters to the journey). Three tiers:
  //   the goal  - a gold star that throbs: a realm's deed still owed. Once the realm has been stood in, it is pinned to
  //               the rim as an arrowhead when it is out of reach. A violet diamond that throbs: a Ker (they raise the dead).
  //   the ways  - a ring that turns and shifts its colour: the time gates, Hermes' herms, the gates of horn and ivory.
  //   the helps - still shapes in their own colours: ladders (tan), Aeolus' whirls (pale blue chevrons), the clouds that
  //               carry (white), Charon's boat (dark wood), the bronze shield on its post (the javelin's mark), a pithos
  //               not yet opened (amber, with a sight), the shield of Achilles where it lies (gold and blue).
  function marks(G, x, y, R, reach, sense) {
    const P = G.player, world = G.world, F = world.furniture || {}, t = G.t, A = G.arcade, V = A && A.vert;
    const put = (wx, wy, draw, pin) => {
      const dx = wx - P.x, dy = wy - P.y, d = Math.hypot(dx, dy);
      if (d <= reach) { draw(x + (dx / reach) * (R - 6), y + (dy / reach) * (R - 6)); return; }
      if (!pin) return;
      const ux = dx / d, uy = dy / d, px = x + ux * (R - 5), py = y + uy * (R - 5);
      g.fillStyle = pin; g.beginPath(); g.moveTo(px + ux * 4, py + uy * 4); g.lineTo(px - ux * 3 - uy * 4, py - uy * 3 + ux * 4); g.lineTo(px - ux * 3 + uy * 4, py - uy * 3 - ux * 4); g.closePath(); g.fill();
    };
    const star = (s, col) => (px, py) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * 0.45 : s; i ? g.lineTo(px + Math.cos(a) * r, py + Math.sin(a) * r) : g.moveTo(px + Math.cos(a) * r, py + Math.sin(a) * r); } g.closePath(); g.fill(); };
    const ring = (s, hue) => (px, py) => { const col = `hsl(${(hue + t * 90) % 360},85%,72%)`; g.strokeStyle = col; g.lineWidth = 1.6; g.beginPath(); g.arc(px, py, s, t * 3, t * 3 + 4.4); g.stroke(); ink(px, py, col, s * 0.35); };
    const still = (fn) => (px, py) => { g.save(); g.translate(px, py); fn(); g.restore(); };
    // the goal
    const pulse = 1 + 0.35 * Math.sin(t * 6);
    // v1.62 THE NUDGE: where the narrator just sent you, a bright star, pinned to the rim as an arrow while out of reach
    if (G.nudge && t < G.nudge.until) {
      const nx = G.nudge.x - P.x, ny = G.nudge.y - P.y, nd = Math.hypot(nx, ny);
      if (nd <= reach) put(G.nudge.x, G.nudge.y, star(6 * pulse, '#fff2b0'), null);
      else {   // a big outlined arrowhead on the rim, so the narrator's "follow the gold arrow" has one to follow
        const ux = nx / nd, uy = ny / nd, s = 9 * pulse, px = x + ux * (R - s - 2), py = y + uy * (R - s - 2);
        g.save(); g.fillStyle = '#ffe27a'; g.strokeStyle = '#3a2c1a'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(px + ux * s, py + uy * s); g.lineTo(px - ux * s * 0.7 - uy * s * 0.8, py - uy * s * 0.7 + ux * s * 0.8);
        g.lineTo(px - ux * s * 0.7 + uy * s * 0.8, py - uy * s * 0.7 - ux * s * 0.8); g.closePath(); g.fill(); g.stroke(); g.restore();
      }
    }
    if (!world._deedSpots) world._deedSpots = deedSpots(world);
    for (const d of world._deedSpots) if (!(G.deeds && G.deeds.has(d.id))) put(d.x, d.y, star(4.2 * pulse, '#ffd76a'), G.visited && G.visited.has(d.id) ? '#ffd76a' : null);
    for (const a of G.actors || []) if (!a.dead && a.def && a.def.id === 'ker') put(a.x, a.y, still(() => { const s = 3.4 * pulse; g.fillStyle = '#b05ad8'; g.beginPath(); g.moveTo(0, -s); g.lineTo(s * 0.7, 0); g.lineTo(0, s); g.lineTo(-s * 0.7, 0); g.closePath(); g.fill(); }), null);
    // the ways
    for (const gt of Object.values(world.gates || {})) put(gt[0], gt[1], ring(3.6, 200), null);
    for (const h of (A && A.herms) || []) put(h.x, h.y, ring(3.0, 180), null);
    for (const dg of (V && V.gates) || []) put(dg.x, dg.y, ring(3.4, dg.kind === 'ivory' ? 40 : dg.kind === 'horn' ? 25 : 120), null);
    // the helps
    for (const l of F.ladders || []) put(l.x, l.y, still(() => { g.strokeStyle = '#c8a46a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-2, -3.5); g.lineTo(-2, 3.5); g.moveTo(2, -3.5); g.lineTo(2, 3.5); for (const k of [-2, 0, 2]) { g.moveTo(-2, k); g.lineTo(2, k); } g.stroke(); }), null);
    for (const d of (V && V.drafts) || []) put(d.x, d.y, still(() => { g.strokeStyle = '#bfe2f6'; g.lineWidth = 1.5; const o = (t * 6) % 3; g.beginPath(); for (const k of [0, 3]) { g.moveTo(-3, 2 + k - o); g.lineTo(0, -1 + k - o); g.lineTo(3, 2 + k - o); } g.stroke(); }), null);
    for (const c of (V && V.clouds) || []) put(c.x, c.y, still(() => { g.fillStyle = 'rgba(250,248,240,0.9)'; g.beginPath(); g.ellipse(0, 0, 4, 2.2, 0, 0, 6.283); g.fill(); }), null);
    if (F.ferry) put(F.ferry.a.x, F.ferry.a.y, still(() => { g.fillStyle = '#5a3e26'; g.beginPath(); g.moveTo(-4.5, -1); g.lineTo(4.5, -1); g.quadraticCurveTo(0, 4, -4.5, -1); g.fill(); g.strokeStyle = '#c8a46a'; g.lineWidth = 1; g.beginPath(); g.moveTo(-2, -1); g.lineTo(1, -5); g.stroke(); }), null);
    for (const b of (world.veil && world.veil.bridges) || []) if (!b.down) put(b.tx, b.ty, still(() => { g.fillStyle = '#c9902a'; g.beginPath(); g.arc(0, 0, 3.2, 0, 6.283); g.fill(); g.strokeStyle = '#f2d48a'; g.lineWidth = 1; g.stroke(); }), null);
    if (sense.glass || sense.scry || sense.plan) for (const j of (A && A.jars) || []) if (!j.opened) put(j.x, j.y, still(() => { g.fillStyle = '#d8902a'; g.beginPath(); g.ellipse(0, 0.6, 2.6, 3.2, 0, 0, 6.283); g.fill(); g.fillRect(-1.4, -3.8, 2.8, 1.6); }), null);
    if (!P.aspis) for (const it of G.items || []) if (it && !it.taken && it.id === 'aspis') put(it.x, it.y, still(() => { const s = 3.6 * pulse; g.fillStyle = '#e2bb5a'; g.beginPath(); g.arc(0, 0, s, 0, 6.283); g.fill(); g.strokeStyle = '#4a7ab0'; g.lineWidth = 1.4; g.stroke(); }), null);
  }

  // PAUSE: the map of the goal (what the god requires, and how much of it is done), then the keys. J keeps
  // the run; once it is kept, its three sigils sit on a small tablet under the J. info = { pr, sigil, volatile }
  H.drawPause = (info) => {
    g.fillStyle = 'rgba(10,7,4,0.7)'; g.fillRect(0, 0, W, Hh);
    // everything sits above the status bar: the map, then the keys under it
    const pr = info && info.pr, by = Hh - H.barH(), s = Math.min(W * 0.2, (by - 104) / 2.86), top = 44;
    const ky = pr ? top + s * 2.86 + 30 : Hh / 2 + 60;
    if (pr) { pict.pause(W / 2, 22, 30); journeyMap(pr, W / 2 - s * 0.27, top + s * 1.16, s, null); }
    else pict.pause(W / 2, Hh / 2 - 20, 90);
    // Escape resumes. T is the title (a pediment, not a bare letter). X opens the briefing deck T used to
    // open from here; Z opens its last page. J is the journey.
    keycap('ESC', W / 2 - 230, ky, 28); pict.pause(W / 2 - 196, ky, 20);
    keycap('T', W / 2 - 150, ky, 28);
    g.save();
    g.strokeStyle = '#ffd76a'; g.lineWidth = 1.6;
    g.beginPath(); g.arc(W / 2 - 116, ky, 11, 0, 6.283); g.stroke();
    g.beginPath(); g.moveTo(W / 2 - 124, ky + 4); g.lineTo(W / 2 - 116, ky - 8); g.lineTo(W / 2 - 108, ky + 4); g.stroke();
    g.restore();
    keycap('Z', W / 2 - 70, ky, 28); keycap('X', W / 2 - 28, ky, 28);
    g.fillStyle = 'rgba(239,227,198,0.8)';
    for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(W / 2 + 8 + k * 8, ky, k === 1 ? 3.2 : 2, 0, 6.283); g.fill(); }
    keycap('J', W / 2 + 70, ky, 28);
    const kept = info && info.sigil;
    pict.wax(W / 2 + 108, ky, 32, !!kept && !info.volatile);
    if (kept) info.sigil.forEach((id, k) => drawGlyph(g, id, W / 2 + 142 + k * 28, ky, 24));
    const box = (x, y, s) => ({ x: x - s * 0.6, y: y - s * 0.55, w: s * 1.2, h: s * 1.1 });
    H.pauseHits = { t: box(W / 2 - 150, ky, 28), x: box(W / 2 - 28, ky, 28), z: box(W / 2 - 70, ky, 28) };
  };
  H.pauseHit = (px, py) => {
    const h = H.pauseHits;
    if (!h) return null;
    for (const k of ['t', 'x', 'z']) {
      const b = h[k];
      if (b && px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return k;
    }
    return null;
  };
  function drawBless(kind) {
    if (!kind || kind === 'straight') return;
    const x = W - 78, y = 78 + 58 + 22;
    g.save();
    if (kind === 'spread') { pict.weapon(6, x - 16, y, 14, '#ffd76a'); pict.weapon(6, x, y, 14, '#ffd76a'); pict.weapon(6, x + 16, y, 14, '#ffd76a'); }
    else if (kind === 'homing') { pict.weapon(6, x - 8, y, 16, '#9fd8ff'); pict.eye(x + 14, y, 14); }
    else if (kind === 'heavy') pict.weapon(6, x, y, 30, '#ffd76a');
    else if (kind === 'orbit') {
      g.strokeStyle = '#ffe08a'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 14, 0, 6.283); g.stroke();
      g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(x - 10, y, 3.5, 0, 6.283); g.arc(x + 10, y, 3.5, 0, 6.283); g.fill();
    }
    g.restore();
  }
  function drawBriefPage(id, x, y, s) {
    g.save();
    if (id === 'feet') { pict.sandal(x, y, s); ['W', 'A', 'S', 'D'].forEach((k, i) => keycap(k, x - 48 + i * 32, y + s * 0.7, 26)); }
    else if (id === 'eye') { pict.eye(x, y, s); keycap('↑', x - 36, y + s * 0.55, 26); keycap('↓', x, y + s * 0.55, 26); keycap('←', x + 28, y + s * 0.55, 26); keycap('→', x + 64, y + s * 0.55, 26); }
    else if (id === 'hand') { pict.hand(x, y, s); keycap('E', x, y + s * 0.7, 32); }
    else if (id === 'sling') pict.weapon(1, x, y, s, '#efe3c6');
    else if (id === 'shield') { g.strokeStyle = '#c8b48a'; g.lineWidth = 6; g.beginPath(); g.arc(x, y, s * 0.45, 0, 6.283); g.stroke(); keycap('B', x, y + s * 0.7, 28); }
    else if (id === 'lamp') { pict.cone(x, y, s, true); keycap('L', x, y + s * 0.7, 28); }
    else if (id === 'map') { g.strokeStyle = '#efe3c6'; g.lineWidth = 3; g.strokeRect(x - s * 0.4, y - s * 0.5, s * 0.8, s); keycap('M', x, y + s * 0.7, 28); }
    else if (id === 'rebus') { ['lion', 'eagle', 'owl'].forEach((gid, i) => drawGlyph(g, gid, x + (i - 1) * s * 0.55, y, s * 0.7)); keycap('E', x, y + s * 0.7, 28); }
    else if (id === 'sun') { pict.sandal(x - s * 0.55, y, s * 0.7); for (let i = 0; i < 3; i++) { g.globalAlpha = 0.45 + i * 0.2; pict.sandal(x + (i - 0.5) * s * 0.4, y, s * 0.55); } g.globalAlpha = 1; }
    else if (id === 'mask') { pict.gorgon(x, y - s * 0.1, s); g.strokeStyle = '#b5803a'; g.lineWidth = 4; g.beginPath(); g.arc(x, y + s * 0.55, s * 0.28, 0, 6.283); g.stroke(); }
    else if (id === 'tiles') { for (let i = 0; i < 4; i++) { g.fillStyle = ['#d8b45a', '#efe3c6', '#8a7048', '#d8b45a'][i]; g.save(); g.translate(x + (i - 1.5) * s * 0.4, y); g.rotate(0.8); g.fillRect(-s * 0.12, -s * 0.12, s * 0.24, s * 0.24); g.restore(); } }
    else if (id === 'mirror') { g.strokeStyle = '#dfe8ee'; g.lineWidth = 4; g.beginPath(); g.arc(x - s * 0.3, y, s * 0.22, 0, 6.283); g.stroke(); g.beginPath(); g.arc(x + s * 0.3, y, s * 0.22, 0, 6.283); g.stroke(); g.fillStyle = '#efe3c6'; g.fillRect(x + s * 0.22, y - s * 0.4, 3, s * 0.16); keycap('E', x, y + s * 0.6, 28); }
    else if (id === 'hold') { g.strokeStyle = '#c8b48a'; g.lineWidth = 6; g.beginPath(); g.arc(x - s * 0.3, y, s * 0.35, 0, 6.283); g.stroke(); keycap('T', x + s * 0.4, y, 32); keycap('ESC', x + s * 0.4, y + s * 0.45, 28); }
    else { g.strokeStyle = '#efe3c6'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, s * 0.28, s * 0.18, 0, 0, 6.283); g.stroke(); for (let i = 1; i <= 3; i++) { g.beginPath(); g.arc(x, y, s * (0.2 + i * 0.16), -0.6, 0.6); g.stroke(); } }
    g.restore();
  }
  function drawCountSlider(tongue) {
    const n = TONGUES.length, y = Hh * 0.67, w = Math.min(520, W * 0.62), x = W / 2 - w / 2, h = 18;
    const t = ((tongue % n) + n) % n;
    g.save();
    g.fillStyle = 'rgba(90,65,38,0.9)'; g.fillRect(x, y - 3, w, 6);
    for (let i = 0; i < n; i++) {
      g.fillStyle = i === t ? '#ffd76a' : 'rgba(239,227,198,0.45)';
      g.beginPath(); g.arc(x + (i + 0.5) * (w / n), y, i === t ? 3.2 : 1.8, 0, 6.283); g.fill();
    }
    drawGlyph(g, TONGUES[t].glyph, x + (t + 0.5) * (w / n), y - 16, 22);
    g.restore();
    keycap(',', x - 16, y, 22); keycap('.', x + w + 16, y, 22);
    H.countSlider = { x, y, w, h, n };
  }
  // sound arcs: "this is said aloud" (the same three arcs the deck's voice page uses)
  function soundArcs(x, y, s, col) {
    g.save(); g.strokeStyle = col; g.lineWidth = Math.max(1.5, s * 0.09); g.lineCap = 'round';
    for (let i = 1; i <= 3; i++) { g.beginPath(); g.arc(x - s * 0.5, y, s * (0.18 + i * 0.2), -0.62, 0.62); g.stroke(); }
    g.restore();
  }
  // THE NAME SWITCH: which tongue names each row's programming language before its digits.
  // Left end, the lyre: English. Right end: the count's own tongue (its glyph). The gold knob sits on the
  // one that speaks, and glows while a name is being said. N flips it; so does a click anywhere on it.
  function drawCountSwitch(tongue, mode, naming) {
    const s = H.countSlider, n = TONGUES.length, t = ((tongue % n) + n) % n;
    const sw = 168, sh = 40, cx = W / 2, cy = s.y + sh / 2 + 10, x0 = cx - sw / 2, r = sh / 2;
    const english = mode === 'en', same = t === 0;
    g.save();
    if (same) g.globalAlpha = 0.55;   // the count is already English: both ends are the lyre
    g.fillStyle = '#2a1f12'; g.strokeStyle = '#c8a46a'; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(x0 + r, cy - r); g.lineTo(x0 + sw - r, cy - r); g.arc(x0 + sw - r, cy, r, -Math.PI / 2, Math.PI / 2);
    g.lineTo(x0 + r, cy + r); g.arc(x0 + r, cy, r, Math.PI / 2, Math.PI * 1.5); g.closePath(); g.fill(); g.stroke();
    // the two ends, faint; the knob carries the one that speaks
    const lx = x0 + r, rx = x0 + sw - r;
    g.globalAlpha *= 0.45; drawGlyph(g, TONGUES[0].glyph, lx, cy, sh - 10); drawGlyph(g, TONGUES[t].glyph, rx, cy, sh - 10);
    g.globalAlpha = same ? 0.55 : 1;
    const kx = english ? lx : rx;
    if (naming) {
      const a = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(performance.now() / 110));
      g.fillStyle = `rgba(255,215,106,${a})`; g.beginPath(); g.arc(kx, cy, r + 7, 0, 6.283); g.fill();
    }
    g.fillStyle = '#ffd76a'; g.strokeStyle = '#5a4126'; g.lineWidth = 2;
    g.beginPath(); g.arc(kx, cy, r + 2, 0, 6.283); g.fill(); g.stroke();
    drawGlyph(g, english ? TONGUES[0].glyph : TONGUES[t].glyph, kx, cy, sh - 4);
    g.restore();
    soundArcs(x0 - 24, cy, 30, naming ? '#ffd76a' : 'rgba(239,227,198,0.8)');
    keycap('N', x0 + sw + 28, cy, 26);
    H.countNameSwitch = { x: x0 - 44, y: cy - r - 4, w: sw + 88, h: sh + 8 };
  }
  H.countNameHit = (px, py) => {
    const b = H.countNameSwitch;
    return !!b && px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h;
  };
  function drawCountPage(lit) {
    const rows = countRows(LINECOUNT);
    const top = 12, bottom = Hh * 0.60;
    const rh = rows.length ? (bottom - top) / rows.length : 20;
    const aw = Math.min(420, W * 0.7), ax = (W - aw) / 2;
    const tongue = lit && lit.tongue != null ? lit.tongue : 0;
    H.countRowBoxes = rows.map((row, i) => ({ i, x: ax - 22, y: top + i * rh, w: aw + 44, h: rh }));
    rows.forEach((row, i) => {
      const y = top + i * rh, h = Math.max(8, rh - 2);
      const on = lit && lit.row === i;
      if (on) {
        g.save(); g.strokeStyle = '#ffd76a'; g.lineWidth = lit.naming ? 3 : 1.5; g.strokeRect(ax - 4, y - 1, aw + 8, h + 2); g.restore();
        // its name is being said: sound arcs beside the row, no word
        if (lit.naming) soundArcs(ax - 18, y + h / 2, Math.max(10, h * 0.9), '#ffd76a');
      }
      drawAbacus(row.n, ax, y, aw, h, on ? lit.place : -1);
    });
    drawCountSlider(tongue);
    drawCountSwitch(tongue, lit && lit.names, !!(lit && lit.naming));
  }
  H.countHit = (px, py) => {
    const s = H.countSlider;
    if (!s) return null;
    if (py < s.y - 28 || py > s.y + s.h || px < s.x || px > s.x + s.w) return null;
    return Math.max(0, Math.min(s.n - 1, Math.floor((px - s.x) / s.w * s.n)));
  };
  // the row under the pointer is the one whose vertical span contains the click
  H.countRowHit = (px, py) => {
    const boxes = H.countRowBoxes;
    if (!boxes) return null;
    for (const b of boxes) if (py >= b.y && py < b.y + b.h && px >= b.x && px <= b.x + b.w) return b.i;
    return null;
  };
  H.drawBrief = (i, lit) => {
    const page = BRIEF[Math.max(0, Math.min(BRIEF.length - 1, i | 0))] || BRIEF[0];
    g.fillStyle = 'rgba(8,6,3,0.78)'; g.fillRect(0, 0, W, Hh);
    H.countSlider = null; H.countNameSwitch = null; H.countRowBoxes = null;
    if (page.id === 'count') drawCountPage(lit || { tongue: 0, row: -1, place: -1 });
    else drawBriefPage(page.id, W / 2, Hh * 0.4, Math.min(W, Hh) * 0.28);
    const cx = W / 2;
    // these dots are which lesson this page is. The splash row under them is a different row.
    const deckY = Hh - 42, ty = Math.min(Hh * 0.88, deckY - 34), ay = ty - 40, dotY = Math.min(Hh * 0.76, ay - 26);
    for (let k = 0; k < BRIEF.length; k++) {
      g.fillStyle = k === (i | 0) ? '#ffd76a' : 'rgba(239,227,198,0.35)';
      g.beginPath(); g.arc(cx + (k - (BRIEF.length - 1) / 2) * 16, dotY, k === (i | 0) ? 4.5 : 2.6, 0, 6.283); g.fill();
    }
    keycap('←', cx - 70, ay, 28); keycap('→', cx + 70, ay, 28); keycap('T', cx, ty, 28);
  };
  // OVER. One screen, two endings (the scheme: one win path, no second ending screen).
  //   THE WIN: Nike, and beside her the journey whole: every sigil gold, every door gold, the laurel on the
  //   god. The three errands sit in the corner, gold or faint: what there still is to do in this world. A
  //   crowned journey (all three done) wins three laurels and a gold frame. SPACE goes on.
  //   THE FALL: the toppled column. If the journey is kept, its tablet and a J: rise where it was kept.
  // info = { pr, sigil, canRise }
  H.drawOver = (won, t, info) => {
    const pr = info && info.pr, name = info && info.sigil;
    g.fillStyle = won ? `rgba(70,50,10,${Math.min(0.72, t)})` : `rgba(30,30,30,${Math.min(0.7, t)})`; g.fillRect(0, 0, W, Hh);
    // everything sits above the status bar (the bar is still the run's own: its abacus is the score that was won)
    const by = Hh - H.barH();
    if (won) {
      // Nike and her laurels on the left; the map on the right, the journey's name under it; SPACE under Nike
      const nike = art.special && art.special.nike && art.special.nike.image, s = Math.min(W * 0.16, (by - 96) / 2.86), top = 14, mx = W * 0.66;
      g.save(); g.globalAlpha = Math.min(1, t);
      if (nike) { const h = by * 0.7, w = h * nike.width / nike.height; g.drawImage(nike, W * (pr ? 0.25 : 0.5) - w / 2, by * 0.03, w, h); }
      if (pr) journeyMap({ ...pr, won: true }, mx - s * 0.27, top + s * 1.16, s, null);
      g.restore();
      const n = pr && pr.crown ? 3 : 1;
      for (let i = 0; i < n; i++) laurel(W * (pr ? 0.25 : 0.5) + (i - (n - 1) / 2) * 96, by * 0.82, 34);
      if (name) name.forEach((id, k) => drawGlyph(g, id, mx + (k - 1) * 44, top + s * 2.86 + 34, 38));
      if (t > 2.5) { g.globalAlpha = 0.75 + 0.25 * Math.sin(performance.now() / 260); const w = keycap('SPACE', W * (pr ? 0.25 : 0.5) - 14, by - 28, 28); pict.sandal(W * (pr ? 0.25 : 0.5) + w / 2 + 2, by - 28, 30); g.globalAlpha = 1; }
    } else {
      g.save(); g.translate(W / 2, by * 0.46); g.rotate(Math.min(1, t) * 1.45); g.fillStyle = '#d8ccb2'; g.fillRect(-18, -140, 36, 220); g.fillRect(-34, -150, 68, 16); g.restore();
      if (info && info.canRise && t > 0.6) {
        // J, the tablet and the journey's name: steady, with a gold ring that breathes round the key
        const y = by - 86, x = W / 2 - 96;
        keycap('J', x, y, 40); pict.wax(x + 52, y, 54);
        if (name) name.forEach((id, k) => drawGlyph(g, id, x + 112 + k * 44, y, 38));
        g.save(); g.strokeStyle = '#ffd76a'; g.lineWidth = 3; g.globalAlpha = 0.45 + 0.45 * Math.sin(performance.now() / 240); roundRect(x - 27, y - 27, 54, 54, 9); g.stroke(); g.restore();
        const w = keycap('SPACE', W / 2 - 14, by - 30, 24); pict.sandal(W / 2 + w / 2 + 2, by - 30, 26);
      }
    }
  };
  // hi-score entry: three pictures instead of initials. arrows move, SPACE/E chooses, BACKSPACE takes back.
  H.drawEntry = (score) => {
    g.fillStyle = 'rgba(12,9,6,0.86)'; g.fillRect(0, 0, W, Hh);
    drawAbacus(score, W / 2 - 160, Hh * 0.12, 320, 70);
    picker(Hh * 0.5, Hh * 0.75, Math.min(90, W / 12));
    keycap('SPACE', W / 2 - 120, Hh * 0.92, 28); keycap('←', W / 2, Hh * 0.92, 28); keycap('→', W / 2 + 40, Hh * 0.92, 28); keycap('⌫', W / 2 + 110, Hh * 0.92, 28);
  };
  // THE SPLASH DECK's row (main.js deckGo). Where you are among the splashes: an open circle per page,
  // the one you are on filled. The first keeps its ring, because that page is the title. Z and X sit at
  // the ends. The row is the deck's own, above the music bar, and it is not the briefing's lesson dots.
  let deckDots = [];
  H.drawDeck = (i, n) => {
    const y = Hh - 42, maxW = Math.min(W - 120, 520);
    let sp = 16;
    if (n > 1 && (n - 1) * sp > maxW) sp = maxW / (n - 1);
    const x0 = W / 2 - ((n - 1) / 2) * sp;
    deckDots = [];
    g.save();
    g.globalAlpha = 0.85; keycap('Z', x0 - 26, y, 20); keycap('X', x0 + (n - 1) * sp + 26, y, 20); g.globalAlpha = 1;
    for (let k = 0; k < n; k++) {
      const x = x0 + k * sp, on = k === i;
      g.strokeStyle = on ? '#ffd76a' : 'rgba(239,227,198,0.72)'; g.lineWidth = 1.6;
      g.beginPath(); g.arc(x, y, 4.4, 0, 6.283); g.stroke();
      if (on) { g.fillStyle = '#ffd76a'; g.beginPath(); g.arc(x, y, 2.5, 0, 6.283); g.fill(); }
      if (k === 0) { g.strokeStyle = on ? '#ffd76a' : 'rgba(239,227,198,0.5)'; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, 7.4, 0, 6.283); g.stroke(); }
      deckDots.push({ x, y });
    }
    g.restore();
  };
  H.deckDotsAt = () => deckDots.map((d) => ({ ...d }));
  H.deckHit = (x, y) => { const k = deckDots.findIndex((d) => Math.hypot(d.x - x, d.y - y) < 12); return k < 0 ? null : k; };
  H.drawTable = (scores) => {
    g.fillStyle = 'rgba(12,9,6,0.8)'; g.fillRect(0, 0, W, Hh);
    laurel(W / 2, Hh * 0.1, 40);
    // each run: its three pictures, its abacus, HOW FAR it got (the strata and the work it ended in: the
    // world-and-level of an old score table, with no digit), and a laurel if the god received it
    scores.slice(0, 8).forEach((r, i) => {
      const y = Hh * 0.22 + i * Hh * 0.085, u = Hh * 0.06;
      drawSigils(r.sigil, W / 2 - 300, y, u); drawAbacus(r.score, W / 2 - 100, y - Hh * 0.03, 240, u);
      farMark(r.far, W / 2 + 196, y, u * 0.74);
      if (r.won) laurel(W / 2 + 316, y, u * 0.46);
    });
  };
  // v2.00 CHOROS Zero-Text Voice Medallion + Live AnalyserNode Waveform + Pictographic Concept Strip + Off-Screen Acoustic Chevrons
  function drawVoiceMedallion(G) {
    const vs = G && G.voiceRef && G.voiceRef.state ? G.voiceRef.state() : null;
    if (!vs) return;
    const by = Hh - H.barH();

    // Off-screen directional acoustic chevrons for spatial cries (never overlaps center!)
    if (vs.alerts && vs.alerts.length) {
      g.save();
      for (const al of vs.alerts) {
        if (Math.abs(al.pan) < 0.32) continue;
        const right = al.pan > 0;
        const ax = right ? W - 26 : 26;
        const ay = by * 0.48;
        g.strokeStyle = 'rgba(240,120,70,0.82)';
        g.lineWidth = 2.6; g.lineCap = 'round';
        for (let k = 1; k <= 3; k++) {
          const r = 7 + k * 6;
          g.beginPath();
          if (right) g.arc(ax, ay, r, Math.PI - 0.65, Math.PI + 0.65);
          else g.arc(ax, ay, r, -0.65, 0.65);
          g.stroke();
        }
      }
      g.restore();
    }

    // Compact [H] Echo & [K] Chronicle key-cap prompts tucked under radar (strictly key-caps + icon, zero prose!)
    {
      const rx = W - 78, ry = 78 + 58 + 52;
      g.save(); g.globalAlpha = 0.78;
      keycap('H', rx - 22, ry, 20);
      soundArcs(rx + 2, ry, 14, vs.active ? '#ffd76a' : '#efe3c6');
      keycap('K', rx + 26, ry, 20);
      g.restore();
    }

    if (!vs.active) return;
    const roleColors = {
      narrator: '#ffd76a',
      npc: '#5ad898',
      oracle: '#b88cff',
      warning: '#ff6444',
      music: '#a8d0ee',
    };
    const accent = roleColors[vs.role] || '#ffd76a';
    const mw = 256, mh = 42, mx = W / 2 - mw / 2, my = 12;
    g.save();
    roundRect(mx, my, mw, mh, 21);
    g.fillStyle = 'rgba(20,14,9,0.84)'; g.fill();
    g.strokeStyle = accent; g.lineWidth = 2.2; g.stroke();

    // Left speaker emblem circle (people sigil for NPC, or universal icon per role)
    const sx = mx + 23, sy = my + mh / 2;
    g.fillStyle = 'rgba(42,30,18,0.95)'; g.beginPath(); g.arc(sx, sy, 15, 0, 6.283); g.fill();
    g.strokeStyle = accent; g.lineWidth = 1.6; g.stroke();
    if (vs.meta && vs.meta.sigil) drawGlyph(g, vs.meta.sigil, sx, sy, 22);
    else if (vs.role === 'warning') pict.pot(sx, sy, 20);
    else if (vs.role === 'oracle') pict.eye(sx, sy, 22);
    else if (vs.role === 'music') pict.beads(sx, sy, 22);
    else soundArcs(sx + 2, sy, 18, accent);

    // Center live 7-bar audio waveform from AnalyserNode
    const wx = mx + 52, wy = my + mh / 2;
    const bars = vs.bars || [0.3, 0.5, 0.7, 0.6, 0.5, 0.4, 0.3];
    g.fillStyle = accent;
    for (let i = 0; i < 7; i++) {
      const bh2 = Math.max(4, Math.min(24, 4 + bars[i] * 22));
      g.fillRect(wx + i * 9, wy - bh2 / 2, 5, bh2);
    }

    // Right pictographic concept icons (what the active speaker is talking about — Machinarium / Tunic style!)
    const concepts = (vs.meta && vs.meta.concepts) || ['hand'];
    const cx0 = mx + 132;
    for (let i = 0; i < Math.min(3, concepts.length); i++) {
      const cid = concepts[i];
      const ix = cx0 + i * 28, iy = sy;
      if (cid === 'amphora') amphora(ix, iy, 22, 0.65);
      else if (cid === 'weapon') pict.weapon(1, ix, iy, 22, '#efe3c6');
      else if (cid === 'door') pict.door(ix, iy, 20, true);
      else if (cid === 'wax') pict.wax(ix, iy, 22, true);
      else if (pict[cid]) pict[cid](ix, iy, 20);
      else drawGlyph(g, cid, ix, iy, 22);
    }

    // Queue depth pips on far right edge (1..3 waiting beats)
    const qn = Math.min(3, vs.queueDepth | 0);
    for (let i = 0; i < qn; i++) {
      g.fillStyle = 'rgba(239,227,198,0.85)';
      g.beginPath(); g.arc(mx + mw - 14, sy - 9 + i * 9, 2.4, 0, 6.283); g.fill();
    }
    g.restore();
  }

  // v2.00 Zero-Text Eightfold Chronicle Wheel ([K] overlay): 8 Mythic Acts x 8 Seals = 64 Plot Milestones
  H.drawChronicle = (G) => {
    const ch = G && G.chronicle ? G.chronicle() : null;
    if (!ch) return;
    const by = Hh - H.barH();
    g.save();
    g.fillStyle = 'rgba(10,7,4,0.84)'; g.fillRect(0, 0, W, by);
    const cx = W / 2, cy = by * 0.48, R = Math.min(W * 0.34, by * 0.38);

    // Outer bronze astrolabe rings
    g.strokeStyle = '#c8a048'; g.lineWidth = 4;
    g.beginPath(); g.arc(cx, cy, R + 16, 0, 6.283); g.stroke();
    g.strokeStyle = 'rgba(239,227,198,0.35)'; g.lineWidth = 1.5;
    g.beginPath(); g.arc(cx, cy, R * 0.44, 0, 6.283); g.stroke();

    // 8 Act spokes + 8 Seal pips along each sector arc (64 seals total)
    ch.acts.forEach((act, ai) => {
      const a0 = -Math.PI / 2 + (ai / 8) * Math.PI * 2;
      const aMid = a0 + Math.PI / 8;
      g.strokeStyle = 'rgba(200,160,72,0.45)'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(cx + Math.cos(a0) * R * 0.44, cy + Math.sin(a0) * R * 0.44);
      g.lineTo(cx + Math.cos(a0) * (R + 14), cy + Math.sin(a0) * (R + 14)); g.stroke();

      // Act emblem medallion in inner ring
      const ax = cx + Math.cos(aMid) * R * 0.64, ay = cy + Math.sin(aMid) * R * 0.64;
      g.fillStyle = act.complete ? act.color : 'rgba(34,24,14,0.9)';
      g.beginPath(); g.arc(ax, ay, 20, 0, 6.283); g.fill();
      g.strokeStyle = act.color; g.lineWidth = act.complete ? 3 : 1.5; g.stroke();
      drawGlyph(g, act.sigil, ax, ay, 28);

      // 8 Milestone seals fanning along the outer rim of this Act's 45-degree wedge
      act.seals.forEach((seal, si) => {
        const sa = a0 + ((si + 0.7) / 8.4) * (Math.PI / 4);
        const sx = cx + Math.cos(sa) * (R * 0.94), sy = cy + Math.sin(sa) * (R * 0.94);
        g.fillStyle = seal.done ? '#ffd76a' : 'rgba(60,44,26,0.75)';
        g.strokeStyle = seal.done ? '#fff4cc' : act.color;
        g.lineWidth = seal.done ? 2 : 1;
        g.beginPath(); g.arc(sx, sy, seal.done ? 6.5 : 4.5, 0, 6.283); g.fill(); g.stroke();
      });
    });

    // Center hub: Zeus eagle + golden progress arc (done / 64)
    g.fillStyle = '#20160d'; g.beginPath(); g.arc(cx, cy, R * 0.40, 0, 6.283); g.fill();
    g.strokeStyle = '#ffd76a'; g.lineWidth = 5;
    g.beginPath(); g.arc(cx, cy, R * 0.36, -Math.PI / 2, -Math.PI / 2 + (ch.done / Math.max(1, ch.total)) * Math.PI * 2); g.stroke();
    drawGlyph(g, 'eagle', cx, cy, R * 0.44);
    if (ch.completeActs >= 8) laurel(cx, cy, R * 0.35);

    // Strictly key-cap labels only (zero prose words!)
    keycap('K', cx - 42, by - 26, 26);
    keycap('ESC', cx + 42, by - 26, 26);
    g.restore();
  };

  // v1.65: the door's wants + v2.00 CHOROS Voice Medallion ride on top of the play HUD
  { const base = H.drawPlay; H.drawPlay = (G, dt) => { base(G, dt); drawWant(G); drawVoiceMedallion(G); }; }
  return H;
}
