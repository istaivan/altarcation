// probe_nudge.mjs: v1.62's clarity and casting, in real Chrome (muted, always).
//   node tools/probe_nudge.mjs [--dir live] [--out tools/_perf/nudge]
// THE NUDGE: at the start of a run the next step is this ring's coin; after the quiet minutes ONE line is said and
// the round map pins a gold arrow; reading the coin moves the next step on. THE CASTING: cry families (alt:) and a
// heroine's own lines (@f) are in the loaded ledger, and a heroine is flagged. Prints NUDGE PROBE OK / FAIL.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const DIR = path.resolve(root, arg('--dir', 'live')), OUT = path.resolve(root, arg('--out', 'tools/_perf/nudge'));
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
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--use-gl=angle', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 760 } });
const fail = [], errors = [];
page.on('pageerror', (e) => errors.push('pageerror ' + e.message));
const watchdog = setTimeout(() => { console.log('NUDGE PROBE FAIL watchdog'); process.exit(1); }, 300000);
const waitFor = async (fn, ms, a) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await page.evaluate(fn, a).catch(() => false)) return true; await page.waitForTimeout(150); } return false; };
await page.goto(`http://127.0.0.1:${server.address().port}/index.html?probe=1`);
if (!await waitFor(() => !!(window.ALTARCATION && window.ALTARCATION.S && window.ALTARCATION.S.ready), 90000)) fail.push('never ready');
await waitFor(() => window.ALTARCATION.S.t > 1.5, 20000);
await page.keyboard.press('Space');
if (!await waitFor(() => window.ALTARCATION.S.state === 'PLAY' && window.ALTARCATION.S.game && window.ALTARCATION.S.game.t > 1, 60000)) fail.push('no run');

const r = await page.evaluate(() => {
  const S = window.ALTARCATION.S, G = S.game, V = S.voice, P = G.player;
  const out = {};
  out.first = G.nextStep();
  out.families = ['cry_hoplite', 'akk_halt', 'opr_halt', 'lat_halt', 'aad_lat_attack', 'cry_amazon', 'cry_lion'].map((id) => [id, 1 + ((V.byEvent.get('alt:' + id) || []).length)]);
  out.heroineLines = ['hungry_medea@f', 'gorgon@f', 'kick@f'].map((e) => (V.byEvent.get(e) || []).length);
  out.lessons = ['tut_lock', 'tut_people', 'tut_map', 'nudge_coin', 'nudge_rebus', 'nudge_work', 'nudge_deed', 'nudge_throne',
    ...['keryx', 'athenian', 'priest', 'hellanodikes', 'guide', 'carian', 'arcadian'].flatMap((p) => ['joke_' + p, 'joke_en_' + p])].filter((e) => !V.byEvent.has(e));
  G.setHero(2); out.medea = !!V.heroine; G.setHero(0); out.heracles = !!V.heroine;
  // the quiet minutes, without waiting them: the timer is one step from its threshold
  G.nudgeMark = undefined;
  return out;
});
await waitFor(() => window.ALTARCATION.S.game.nudgeMark !== undefined, 5000);
await page.evaluate(() => { window.ALTARCATION.S.game.nudgeIdle = 149.9; });
const nudged = await waitFor(() => !!window.ALTARCATION.S.game.nudge, 10000);
const said = await page.evaluate(() => { const S = window.ALTARCATION.S, G = S.game; return { nudge: G.nudge && { kind: G.nudge.kind, left: G.nudge.until - G.t }, heard: [...S.voice.heard].filter((e) => e.startsWith('nudge_')) }; });
await page.waitForTimeout(800);
await page.screenshot({ path: path.join(OUT, 'nudge-arrow.png') });
// take the coin: the next step moves on to the picture the lock wants
const after = await page.evaluate(() => {
  const G = window.ALTARCATION.S.game, P = G.player, open = G.world.rebus.filter((q) => (q.progress | 0) < q.glyphs.length).sort((a, b) => b.ring - a.ring)[0];
  if (open && open.key) P.keys.add(open.key);
  return G.nextStep();
});
// v1.65 WHAT THE DOOR WANTS: a shut door shows its pictures in order and its coin, and the arrow points at the next one
const want = await page.evaluate(() => {
  const G = window.ALTARCATION.S.game, open = G.world.rebus.filter((q) => (q.progress | 0) < q.glyphs.length).sort((a, b) => b.ring - a.ring)[0];
  G.showWant(open); return { shown: !!G.want, n: open.glyphs.length, nudge: G.nudge && G.nudge.kind };
});
await page.waitForTimeout(700);
await page.screenshot({ path: path.join(OUT, 'door-wants.png') });
if (!want.shown || want.nudge !== 'rebus') fail.push('door wants: ' + JSON.stringify(want));
clearTimeout(watchdog);
await browser.close(); server.close();

if (!r.first || r.first.kind !== 'coin') fail.push('first step should be the coin: ' + JSON.stringify(r.first));
if (r.families.some(([, n]) => n < 2)) fail.push('a cry family has one voice: ' + JSON.stringify(r.families));
if (r.heroineLines.some((n) => n < 1)) fail.push('heroine lines missing: ' + JSON.stringify(r.heroineLines));
if (r.lessons.length) fail.push('lines missing: ' + r.lessons.join(','));
if (!r.medea || r.heracles) fail.push('heroine flag: ' + JSON.stringify([r.medea, r.heracles]));
if (!nudged || !said.nudge || said.nudge.kind !== 'coin') fail.push('no nudge: ' + JSON.stringify(said));
if (!after || after.kind !== 'rebus') fail.push('after the coin the next step should be the picture: ' + JSON.stringify(after));
const bad = errors.filter((e) => !/AudioContext|autoplay/i.test(e));
if (bad.length) fail.push(bad.slice(0, 4).join(' | '));
console.log(JSON.stringify({ first: r.first && r.first.kind, families: r.families, heroine: r.heroineLines, said, after: after && after.kind }));
console.log(fail.length ? 'NUDGE PROBE FAIL ' + fail.join('; ') : 'NUDGE PROBE OK');
process.exit(fail.length ? 1 : 0);
