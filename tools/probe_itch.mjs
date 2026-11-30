// probe_itch.mjs: the itch page's square pictures and the cover's source, shot by the harness (muted, always).
//   node tools/probe_itch.mjs [--dir live] [--out docs/itch-page/_harvest-deck]
// PLATFORM_PRESENTATION_PLAYBOOK: the cover is 630 x 500 ("ItchSize"); misc screenshots any size, at least ten.
// Douglas (2026-11-06) asked for 2160 x 2160 frames of the splash explanations: a 1080 x 1080 page at 2x
// (?shots=1 lets the 3D render at 2x as well), so keycaps and pictograms keep the size a player sees.
// Frames: the title, every briefing page in deck order, the count page in a second tongue with the name
// switch both ways. Then the title at 1260 x 1000 for the cover (tools/itch_page.py makes the 630 x 500).
// Prints ITCH SHOTS OK / ITCH SHOTS FAIL.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const DIR = path.resolve(root, arg('--dir', 'live')), OUT = path.resolve(root, arg('--out', 'docs/itch-page/_harvest-deck'));
fs.mkdirSync(OUT, { recursive: true });
const require = createRequire(process.env.PW_HOME ? path.join(process.env.PW_HOME, 'x.js') : import.meta.url);
const { chromium } = require('playwright-core');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.ogg': 'audio/ogg', '.opus': 'audio/ogg' };
const server = http.createServer((req, res) => {
  const p = path.join(DIR, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(DIR) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const port = server.address().port;
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--use-gl=angle', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const fail = [], errors = [], log = (...a) => console.log('[itch]', ...a);
const watchdog = setTimeout(() => { console.log('ITCH SHOTS FAIL watchdog'); process.exit(1); }, 600000);

async function open(w, h, scale) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
  page.on('pageerror', (e) => errors.push('pageerror ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console ' + m.text()); });
  await page.goto(`http://127.0.0.1:${port}/index.html?probe=1&shots=1`);
  const t0 = Date.now();
  while (Date.now() - t0 < 90000) { if (await page.evaluate(() => !!(window.ALTARCATION && window.ALTARCATION.S && window.ALTARCATION.S.ready))) break; await page.waitForTimeout(250); }
  // the game's clock is frame-capped: wait on S.t, not on the wall (probe Rule: a probe that sleeps flakes)
  await waitFor(page, () => window.ALTARCATION.S.t > 2.5, 30000);
  return page;
}
async function waitFor(page, fn, ms, arg) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { if (await page.evaluate(fn, arg).catch(() => false)) return true; await page.waitForTimeout(120); }
  return false;
}
const snap = (page, name) => page.screenshot({ path: path.join(OUT, name + '.png') });
const deck = (page) => page.evaluate(() => window.ALTARCATION.deck());

// ── the square deck: 1080 x 1080 at 2x = 2160 x 2160 ──
{
  const page = await open(1080, 1080, 2);
  await page.keyboard.press('Shift');   // a key wakes the audio (the count speaks only once the page can hear)
  await page.waitForTimeout(400);
  await snap(page, 'deck-00-title');
  const d0 = await deck(page);
  log('deck', d0.n, 'pages');
  for (let k = 1; k < d0.n; k++) {
    await page.keyboard.press('KeyX');
    await waitFor(page, (k) => window.ALTARCATION.deck().i === k, 5000, k);
    const d = await deck(page);
    const id = String(d.page || '').replace(/[^A-Za-z0-9]+/g, '-').toLowerCase();
    const isCount = await page.evaluate(() => { const S = window.ALTARCATION.S; return S.state === 'BRIEF' && S.briefI === 13; });
    if (!isCount) { await page.waitForTimeout(900); await snap(page, `deck-${String(k).padStart(2, '0')}-${id}`); continue; }
    // the count page in English: wait for the third row's name, then for a lit rod
    let ok = await waitFor(page, () => { const L = window.ALTARCATION.S.countLit; return L && L.row === 2 && L.naming; }, 40000);
    if (!ok) fail.push('count en: no row named');
    await snap(page, `deck-${String(k).padStart(2, '0')}-count-en-naming`);
    // Greek, names said in Greek (the switch on the right end): wait for a row being named, then a lit rod
    await page.keyboard.press('Period');
    ok = await waitFor(page, () => { const S = window.ALTARCATION.S, L = S.countLit; return S.countTongue === 1 && L && L.row === 1 && L.naming && S.countNames === 'same'; }, 40000);
    if (!ok) fail.push('count grc: no Greek name');
    await snap(page, `deck-${String(k).padStart(2, '0')}b-count-greek-named-in-greek`);
    ok = await waitFor(page, () => { const L = window.ALTARCATION.S.countLit; return L && L.row === 1 && !L.naming && L.place >= 2; }, 30000);
    await snap(page, `deck-${String(k).padStart(2, '0')}c-count-greek-rods`);
    // the switch: N flips it to the lyre (English names over Greek digits)
    await page.keyboard.press('KeyN');
    ok = await waitFor(page, () => { const S = window.ALTARCATION.S, L = S.countLit; return S.countNames === 'en' && L && L.row === 0 && L.naming; }, 20000);
    if (!ok) fail.push('count switch: N did not flip to English names');
    await snap(page, `deck-${String(k).padStart(2, '0')}d-count-greek-named-in-english`);
    // the switch is clickable: a click on it flips it back
    const box = await page.evaluate(() => window.ALTARCATION.S.hud.countNameSwitch);
    if (box) {
      await page.mouse.click(box.x + box.w / 2, box.y + box.h / 2);
      ok = await waitFor(page, () => window.ALTARCATION.S.countNames === 'same', 5000);
      if (!ok) fail.push('count switch: a click did not flip it');
    } else fail.push('count switch: no hit box');
    // the name actually came off the strip: a named bead lasts longer than the 0.35 s miss.
    // Leave the page first (Escape stops the count), so its own beads do not cut these short.
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    const heard = await page.evaluate(async () => {
      const V = window.ALTARCATION.S.voice; if (!V || !V.bead) return null;
      return [await V.bead('lc/grc/n_python'), await V.bead('lc/en/n_python'), await V.bead('lc/sux/n_grandtotal')];
    });
    if (!heard || heard.some((d) => !(d > 0.4))) fail.push('name beads: ' + JSON.stringify(heard));
    log('name beads (s)', JSON.stringify(heard));
    // STILLS for the itch page. A 2x frame takes about a second to read back under software GL, so a live
    // naming moment is gone before the picture is. The checks above were live; here the voice is held
    // (a bead that never ends) and the page is posed in states it really shows: a row being named, a rod lit.
    // hold the voice FIRST: the count's first name then never ends, so nothing moves the pose (v1.60: a pending
    // name finished just after the first pose and advanced it)
    await page.evaluate(() => { const S = window.ALTARCATION.S; S.voice.bead = () => new Promise(() => {}); });
    await page.keyboard.press('KeyZ');   // from the title, Z goes round to the last page: the count
    await waitFor(page, () => window.ALTARCATION.S.state === 'BRIEF' && window.ALTARCATION.S.briefI === 13, 5000);
    await page.waitForTimeout(600);
    const pose = (o) => page.evaluate((o) => { const S = window.ALTARCATION.S; S.countTongue = o.tongue; S.countNames = o.names; S.countLit = { tongue: o.tongue, row: o.row, place: o.place, naming: o.naming }; }, o);
    const stills = [
      ['count-greek-named-in-greek', { tongue: 1, names: 'same', row: 14, place: -1, naming: true }],
      ['count-greek-tens-rod', { tongue: 1, names: 'same', row: 14, place: 1, naming: false }],
      ['count-greek-named-in-english', { tongue: 1, names: 'en', row: 14, place: -1, naming: true }],
      ['count-akkadian-named-in-akkadian', { tongue: 4, names: 'same', row: 22, place: -1, naming: true }],
      ['count-sumerian-thousands-rod', { tongue: 16, names: 'same', row: 22, place: 3, naming: false }],
    ];
    let j = 0;
    for (const [name, o] of stills) { await pose(o); await page.waitForTimeout(500); await snap(page, `deck-${String(k).padStart(2, '0')}${'bcdef'[j++]}-${name}`); }
  }
  await page.close();
}

// ── the cover's source: the title at 1260 x 1000 (2 x 630 x 500) ──
{
  const page = await open(1260, 1000, 1);
  // the copyright line at rest: no next pluck, and about five seconds of the game's clock for the string to damp
  const t0 = await page.evaluate(() => { const H = window.ALTARCATION.S.hud; H.nextPluck = 1e9; return H.lyreT; });
  await waitFor(page, (t0) => window.ALTARCATION.S.hud.lyreT > t0 + 5, 30000, t0);
  await snap(page, 'cover-src-title-1260x1000');
  await page.close();
}
clearTimeout(watchdog);
await browser.close(); server.close();
const bad = errors.filter((e) => !/favicon|AudioContext|autoplay/i.test(e));
if (bad.length) fail.push('errors: ' + bad.slice(0, 6).join(' | '));
console.log(fail.length ? 'ITCH SHOTS FAIL ' + fail.join('; ') : 'ITCH SHOTS OK');
process.exit(fail.length ? 1 : 0);
