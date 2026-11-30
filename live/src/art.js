// art.js: the three works as textures and cut-out creatures, and the look ladder (V cycles it):
//   0 POP-UP  kids' pop-up book: creatures are paper cut-outs with a white border that fold up off the floor
//   1 VOXEL   the same cut-outs extruded into charming voxel figures; walls sampled chunky
//   2 RELIEF  near-photoreal: the photographs lit as relief, with normal maps derived from their own shading
// Every picture here comes from assets/tex/manifest.json (built by tools/build_art.py from assets_src/pd,
// each with a provenance record). Before that file exists the game still runs on stone drawn from code,
// marked FALLBACK in the trace, never shipped as the look.
import * as THREE from 'three';
import { assetURL, releaseAssetURL } from './asset_bank.js';
window.akMark && window.akMark('art.js');

export const LOOK = { POPUP: 0, VOXEL: 1, RELIEF: 2 };
export const art = { manifest: null, tex: new Map(), sprites: new Map(), look: LOOK.RELIEF, fallback: false, voxels: new Map() };
const loader = new THREE.TextureLoader();
const inflight = new Map(), failedTex = new Set(), images = new Map();

function canvasTex(w, h, paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.userData.canvas = c;
  return t;
}
// fallback stone: honest about being a fallback (trace), tinted per ring so the rings still read
function fallbackStone(ring, v) {
  const base = [[214, 200, 168], [226, 222, 212], [168, 172, 160]][ring];
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, w, h);
    let s = 1234 + v * 77 + ring * 991;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 1400; i++) { const k = 0.82 + r() * 0.3; g.fillStyle = `rgba(${base.map((c) => Math.min(255, c * k) | 0)},0.5)`; g.fillRect(r() * w, r() * h, 1 + r() * 6, 1 + r() * 3); }
    g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2);
  });
}
// These exist from parse. loadArt fills the maps later. An itch click lands on the glass while the slabs are still arriving,
// and buildScene used to call atlasesFor before that assignment.
art.stone = [fallbackStone(0, 1)];
art.atlasesByWork = {}; art.wallsByWork = {}; art.normalsByWork = {}; art.floorsByWork = {};
art.atlasesFor = (wi) => art.atlasesByWork[wi] || [];
art.wallsFor = (wi) => { const w = art.wallsByWork[wi] || art.wallsByWork[0]; return w && w.length ? w : art.stone; };
art.normalsFor = (wi) => art.normalsByWork[wi] || art.normalsByWork[0] || [null];
art.floorsFor = (wi) => { const f = art.floorsByWork[wi] || art.floorsByWork[0]; return f && f.length ? f : art.stone; };
art.walls = [art.stone, art.stone, art.stone];
art.rig3d = {};   // DPS Cortex 2.00 measured bodies (assets/tex/rig3d.json); empty until loadArt, never fatal
window.akMark && window.akMark('atlasesFor ' + typeof art.atlasesFor);

// One stalled file must not hold the title. A late error after the timeout is swallowed on purpose.
// Several slabs load at once. A second ask for the same path waits on the first, and a failure is not retried.
async function loadTex(path, srgb = true) {
  if (art.tex.has(path)) return art.tex.get(path);
  if (failedTex.has(path)) throw new Error('skip');
  if (inflight.has(path)) return inflight.get(path);
  const p = (async () => {
    const source = await assetURL(path);
    const pending = loader.loadAsync(source).finally(() => releaseAssetURL(source));
    pending.catch(() => {});
    let timer;
    try {
      const t = await Promise.race([
        pending,
        new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('timeout')), 20000); }),
      ]);
      clearTimeout(timer);
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
      art.tex.set(path, t);
      return t;
    } catch (e) {
      clearTimeout(timer);
      failedTex.add(path);
      throw e;
    } finally { inflight.delete(path); }
  })();
  inflight.set(path, p);
  return p;
}

function cachedImage(src) {
  if (images.has(src)) {
    const img = images.get(src);
    return img ? Promise.resolve(img) : Promise.reject(new Error('skip'));
  }
  return loadImage(src).then((img) => { images.set(src, img); return img; });
}

// Six at a time: enough to overlap the disk, not enough to decode the whole library in one breath.
async function runPool(jobs, onProgress) {
  if (!jobs.length) { if (onProgress) onProgress(1); return; }
  let cursor = 0, done = 0;
  const limit = Math.min(6, jobs.length);
  async function worker() {
    for (;;) {
      const i = cursor++;
      if (i >= jobs.length) return;
      await jobs[i]();
      done++;
      if (onProgress) onProgress(done / jobs.length);
    }
  }
  await Promise.all(Array.from({ length: limit }, worker));
}

export async function loadArt(onProgress) {
  try {
  try {
    const r = await fetch(new URL('../assets/tex/manifest.json', import.meta.url));
    if (!r.ok) throw new Error('no manifest');
    art.manifest = await r.json();
  } catch (e) {
    art.fallback = true;
    window.akMark && window.akMark('art FALLBACK: assets/tex/manifest.json missing');
    art.manifest = { walls: [[], [], []], floors: [[], [], []], sprites: {}, glyphs: {}, faces: [] };
  }
  const m = art.manifest;
  const base = (p) => new URL('../' + p, import.meta.url).href;
  // v0.80: walls and floors are keyed by WORK id (18 works). A v0.50 manifest (arrays by ring: 0 Olympia,
  // 1 Pergamon, 2 Nineveh) is still read. A work with no art yet gets a tinted code-drawn stone, flagged FALLBACK.
  const byWork = (v) => Array.isArray(v) ? { olympia: v[0] || [], pergamon: v[1] || [], nineveh: v[2] || [] } : (v || {});
  const W = byWork(m.walls), F = byWork(m.floors);
  art.wallsByWork = {}; art.normalsByWork = {}; art.floorsByWork = {};
  const ids = (await import('./world.js')).WORKS.map((w) => w.id);
  const jobs = [], queued = new Set();
  const addTex = (file, srgb = true) => {
    if (!file) return;
    const href = base(file);
    if (queued.has(href)) return;
    queued.add(href);
    jobs.push(() => loadTex(href, srgb).catch(() => null));
  };
  const addImg = (file) => {
    if (!file) return;
    const href = base(file);
    if (queued.has(href)) return;
    queued.add(href);
    jobs.push(() => loadImage(href).then((img) => images.set(href, img)).catch(() => images.set(href, null)));
  };
  for (const id of ids) {
    const atl = (m.atlases || {})[id] || [];
    for (const a of atl) { addTex(a.file); addTex(a.normal, false); }
    if (!atl.length) for (const w of W[id] || []) { if (w.file) { addTex(w.file); addTex(w.normal, false); } }
    for (const f of F[id] || []) addTex(f.file);
  }
  for (const s of Object.values(m.sprites || {})) { addTex(s.file); addTex(s.normal, false); }
  for (const g of Object.values(m.glyphs || {})) addImg(g.file);
  for (const f of m.faces || []) addImg(f.file);
  for (const v of Object.values(m.special || {})) addTex(v.file);
  await runPool(jobs, onProgress);
  // v0.85: slabs ship packed eight to an atlas (manifest.atlases[work]); a per-slab texture is a CLONE that shares the
  // atlas image with an offset into its cell (no extra download). The scene maps wall faces into cells itself.
  art.atlasesByWork = {};
  const G = 8 / 1024;
  const cellTex = (t, c) => { const k = t.clone(); k.repeat.set(0.25 - 2 * G, 0.5 - 2 * G); k.offset.set((c % 4) * 0.25 + G, 1 - ((c >> 2) + 1) * 0.5 + G); k.wrapS = k.wrapT = THREE.ClampToEdgeWrapping; k.needsUpdate = true; return k; };
  // v1.50: the games ground is Olympia's own (the stadium, the hippodrome, the palaestra lay beside the Altis): it shares
  // Olympia's slabs and floors, the same textures, never a second copy on the card
  const ART_ALIAS = { agon: 'olympia' };
  for (const [i, id] of ids.entries()) {
    if (ART_ALIAS[id]) continue;
    const tw = [], tn = [], tf = [];
    const atl = [];
    for (const a of (m.atlases || {})[id] || []) {
      try { const t = await loadTex(base(a.file)), n = await loadTex(base(a.normal), false); atl.push({ tex: t, normal: n, cells: a.cells }); for (let c = 0; c < a.cells; c++) { tw.push(cellTex(t, c)); tn.push(cellTex(n, c)); } } catch (e) { /* skipped */ }
    }
    art.atlasesByWork[i] = atl;
    if (!atl.length) for (const w of W[id] || []) { if (!w.file) continue; try { tw.push(await loadTex(base(w.file))); tn.push(w.normal ? await loadTex(base(w.normal), false) : null); } catch (e) { /* skipped, never fatal */ } }
    for (const f of F[id] || []) { try { tf.push(await loadTex(base(f.file))); } catch (e) { /* skip */ } }
    if (!tw.length) { for (let v = 0; v < 3; v++) { tw.push(fallbackStone(i % 3, v + i * 7)); tn.push(null); } window.akMark && window.akMark('art FALLBACK walls: ' + id); }
    if (!tf.length) tf.push(fallbackStone(i % 3, 90 + i));
    art.wallsByWork[i] = tw; art.normalsByWork[i] = tn; art.floorsByWork[i] = tf;
  }
  for (const [i, id] of ids.entries()) if (ART_ALIAS[id]) { const j = ids.indexOf(ART_ALIAS[id]); art.atlasesByWork[i] = art.atlasesByWork[j]; art.wallsByWork[i] = art.wallsByWork[j]; art.normalsByWork[i] = art.normalsByWork[j]; art.floorsByWork[i] = art.floorsByWork[j]; }
  art.walls = [art.wallsFor(0), art.wallsFor(ids.indexOf('pergamon')), art.wallsFor(ids.indexOf('nineveh'))];   // the HUD's frieze band
  try { const rr = await fetch(new URL('../assets/tex/rig3d.json', import.meta.url)); if (rr.ok) art.rig3d = await rr.json(); } catch (e) { /* bodies fall back to the slab */ }
  for (const [id, s] of Object.entries(m.sprites || {})) {
    try { const t = await loadTex(base(s.file)); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; art.sprites.set(id, { tex: t, w: s.w, h: s.h, normal: s.normal ? await loadTex(base(s.normal), false) : null, rig: s.rig || null, cut: s.cut, rig3d: art.rig3d[id] || null }); } catch (e) { /* skip */ }
  }
  art.glyphs = new Map();
  for (const [id, g] of Object.entries(m.glyphs || {})) { try { const img = await cachedImage(base(g.file)); if (img) art.glyphs.set(id, img); } catch (e) { /* skip */ } }
  art.faces = [];
  for (const f of m.faces || []) { try { const img = await cachedImage(base(f.file)); if (img) art.faces.push(img); } catch (e) { /* skip */ } }
  art.special = {};
  for (const [k, v] of Object.entries(m.special || {})) { try { art.special[k] = await loadTex(base(v.file)); art.special[k].userData.aspect = v.w / v.h; } catch (e) { /* skip */ } }
  window.akMark && window.akMark(`art loaded: walls ${art.walls.map((w) => w.length)} sprites ${art.sprites.size} glyphs ${art.glyphs.size}`);
  } catch (e) {
    art.fallback = true;
    if (!art.walls || art.walls.some((w) => !w || !w.length)) art.walls = [art.stone, art.stone, art.stone];
    window.akMark && window.akMark('art load failed: ' + (e && e.message || e));
  }
}

async function loadImage(src) {
  const source = await assetURL(src);
  try { return await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = source; }); }
  finally { releaseAssetURL(source); }
}

// A creature's card. Without its cut-out (not yet built), a relief chip cut from that ring's own wall art.
export function spriteFor(id, wi) {
  if (art.sprites.has(id)) return art.sprites.get(id);
  const key = 'chip:' + id;
  if (art.sprites.has(key)) return art.sprites.get(key);
  const src = art.wallsFor(wi)[0];
  const img = src && src.image;
  const tex = canvasTex(256, 256, (g, w, h) => {
    g.save();
    g.beginPath();
    g.moveTo(w * 0.5, h * 0.04); g.bezierCurveTo(w * 0.98, h * 0.1, w * 0.98, h * 0.9, w * 0.62, h * 0.98);
    g.lineTo(w * 0.38, h * 0.98); g.bezierCurveTo(w * 0.02, h * 0.9, w * 0.02, h * 0.1, w * 0.5, h * 0.04);
    g.closePath(); g.clip();
    if (img && img.width) {
      let hash = 0; for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
      const sx = (hash % 1000) / 1000 * Math.max(1, img.width - img.width * 0.4), sy = ((hash >>> 10) % 1000) / 1000 * Math.max(1, img.height - img.height * 0.5);
      g.drawImage(img, sx, sy, img.width * 0.4, img.height * 0.5, 0, 0, w, h);
    } else { g.fillStyle = '#bba98a'; g.fillRect(0, 0, w, h); }
    g.restore();
  });
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  const s = { tex, w: 1.6, h: 1.6, normal: null, chip: true };
  art.sprites.set(key, s);
  return s;
}

// Paper border for the pop-up look: dilate the cut-out's alpha and paint it white underneath.
export function popupTexture(sprite) {
  if (sprite.popup) return sprite.popup;
  const img = sprite.tex.image;
  if (!img || !img.width) return (sprite.popup = sprite.tex);
  const pad = 10, w = img.width + pad * 2, h = img.height + pad * 2;
  const t = canvasTex(w, h, (g) => {
    for (let a = 0; a < 16; a++) g.drawImage(img, pad + Math.cos(a / 16 * 6.283) * 7, pad + Math.sin(a / 16 * 6.283) * 7);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fbf7ec'; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over'; g.drawImage(img, pad, pad);
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return (sprite.popup = t);
}

// Voxel figure: sample the cut-out on a coarse grid; depth from brightness (a relief is deepest where lit).
const _box = new THREE.BoxGeometry(1, 1, 1);
export function voxelFigure(sprite, height) {
  const key = sprite.tex.uuid + ':' + height;
  if (art.voxels.has(key)) return art.voxels.get(key).clone();
  const img = sprite.tex.image;
  const cols = 28, rows = Math.max(8, Math.round(cols * (sprite.h / sprite.w)));
  const c = document.createElement('canvas'); c.width = cols; c.height = rows;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (img && img.width) g.drawImage(img, 0, 0, cols, rows);
  const px = g.getImageData(0, 0, cols, rows).data;
  const cells = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = (y * cols + x) * 4;
    if (px[i + 3] < 110) continue;
    const lum = (px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11) / 255;
    cells.push([x, y, 1 + Math.round(lum * 2), new THREE.Color(px[i] / 255, px[i + 1] / 255, px[i + 2] / 255).convertSRGBToLinear()]);
  }
  const vs = height / rows, mat = new THREE.MeshLambertMaterial();
  const total = cells.reduce((n, c) => n + c[2], 0) || 1;
  const mesh = new THREE.InstancedMesh(_box, mat, total);
  const m4 = new THREE.Matrix4();
  let k = 0;
  for (const [x, y, d, col] of cells) for (let z = 0; z < d; z++) {
    m4.makeScale(vs * 0.96, vs * 0.96, vs * 0.96).setPosition((x - cols / 2 + 0.5) * vs, (rows - y - 0.5) * vs, (z - d / 2) * vs);
    mesh.setMatrixAt(k, m4); mesh.setColorAt(k, col); k++;
  }
  mesh.count = k;
  art.voxels.set(key, mesh);
  return mesh.clone();
}

// A rebus glyph for a lock or medallion: the art's own crop when built, else a plain silhouette.
export function drawGlyph(g, id, x, y, s) {
  const img = art.glyphs && art.glyphs.get(id);
  g.save();
  g.fillStyle = '#e9dcbc'; g.strokeStyle = '#3a2c1a'; g.lineWidth = Math.max(1, s * 0.05);
  g.beginPath(); g.arc(x, y, s * 0.5, 0, 6.283); g.fill(); g.stroke();
  if (img) {
    g.beginPath(); g.arc(x, y, s * 0.44, 0, 6.283); g.clip();
    const k = Math.max(s / img.width, s / img.height) * 0.9;
    g.drawImage(img, x - img.width * k / 2, y - img.height * k / 2, img.width * k, img.height * k);
  } else {
    g.fillStyle = '#3a2c1a'; g.font = `${Math.round(s * 0.5)}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    // no letters: a pictogram from the glyph's own shape table
    const P = { lion: '\u{1F981}', chariot: '☸', arrow: '→', eagle: '\u{1F985}', snake: '\u{1F40D}', thunderbolt: '⚡', bull: '\u{1F402}', boar: '\u{1F417}', bird: '\u{1F426}',
      centaur: '\u{1F40E}', owl: '\u{1F989}', amazon: '\u{1F3F9}', lionbull: '\u{1F403}', spouses: '\u{1F491}', sirrush: '\u{1F409}', horseman: '\u{1F3C7}', lamassu: '\u{1F42E}',
      cup: '\u{1F3C6}', knight: '\u{1F5E1}', bull_leap: '\u{1F938}', lyre: '\u{1F3B5}', cairn: '⛰', tower: '\u{1F5FC}', fox: '\u{1F98A}',
      // the three realms' sigils (the journey's map draws all twenty-one): the hound of Hades, the shield of the Ten Thousand, the winged horse
      cerberus: '\u{1F415}', hoplite: '\u{1F6E1}', pegasus: '\u{1F40E}' };
    if (id === 'copper') {   // an oxhide ingot, drawn: the Copper Complaint's pictogram (v1.10)
      const u = s * 0.30;
      const grad = g.createLinearGradient(x - u, y - u, x + u, y + u);
      grad.addColorStop(0, '#e8a05c'); grad.addColorStop(0.5, '#b06a30'); grad.addColorStop(1, '#7c4420');
      g.fillStyle = grad; g.strokeStyle = '#4a2a12'; g.lineWidth = Math.max(1, s * 0.045);
      g.beginPath();
      g.moveTo(x - u, y - u * 0.72); g.lineTo(x - u * 0.55, y - u * 0.72); g.lineTo(x - u * 0.38, y - u * 0.28);
      g.lineTo(x - u * 0.38, y + u * 0.28); g.lineTo(x - u * 0.55, y + u * 0.72); g.lineTo(x - u, y + u * 0.72);
      g.lineTo(x - u * 0.62, y); g.lineTo(x - u, y - u * 0.72);
      g.moveTo(x + u, y - u * 0.72); g.lineTo(x + u * 0.55, y - u * 0.72); g.lineTo(x + u * 0.38, y - u * 0.28);
      g.lineTo(x + u * 0.38, y + u * 0.28); g.lineTo(x + u * 0.55, y + u * 0.72); g.lineTo(x + u, y + u * 0.72);
      g.lineTo(x + u * 0.62, y); g.lineTo(x + u, y - u * 0.72);
      g.fill(); g.stroke();
      g.beginPath(); g.moveTo(x - u * 0.38, y - u * 0.28); g.lineTo(x + u * 0.38, y - u * 0.28); g.lineTo(x + u * 0.38, y + u * 0.28); g.lineTo(x - u * 0.38, y + u * 0.28); g.closePath(); g.fill(); g.stroke();
    } else if (id === 'kotinos') {   // the wild-olive crown of Olympia (v1.50: the games ground's sigil), drawn: a ring of leaves open at the top
      const r = s * 0.27, a0 = -Math.PI / 2 + 0.55, a1 = Math.PI * 1.5 - 0.55;
      g.strokeStyle = '#4a5a22'; g.lineWidth = Math.max(1, s * 0.035); g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke();
      g.fillStyle = '#6f8f3a';
      for (let k = 0; k <= 12; k++) { const a = a0 + (a1 - a0) * k / 12; for (const o of [-1, 1]) { g.beginPath(); g.ellipse(x + Math.cos(a) * (r + o * s * 0.045), y + Math.sin(a) * (r + o * s * 0.045), s * 0.065, s * 0.026, a + Math.PI / 2 + o * 0.5, 0, 6.283); g.fill(); } }
    } else if (id === 'gutans') {   // a round shield: the Goths' sigil. A boss in the middle, no writing.
      const r = s * 0.28;
      g.fillStyle = '#8a7355'; g.strokeStyle = '#3a2c1a'; g.lineWidth = Math.max(1, s * 0.04);
      g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); g.stroke();
      g.fillStyle = '#d8b04a'; g.beginPath(); g.arc(x, y, r * 0.28, 0, 6.283); g.fill();
    } else g.fillText(P[id] || '◆', x, y + s * 0.03);
  }
  g.restore();
}
