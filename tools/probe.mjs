// probe.mjs: boot the real page in real Chrome (muted, always), drive it, and photograph it.
//   node tools/probe.mjs [--dir live] [--out docs/shots]
// Needs playwright-core (scratchpad or global) and system Chrome (TOOLCHAIN_REGISTRY). Prints PROBE OK / PROBE FAIL.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const DIR = path.resolve(root, arg('--dir', 'live')), OUT = path.resolve(root, arg('--out', 'docs/shots'));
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
const [VW, VH] = arg('--size', '1280x760').split('x').map(Number);   // --size 1920x1080 for the itch page's screenshots
const page = await browser.newPage({ viewport: { width: VW, height: VH } });
const errors = [], missing = [], fail = [];
page.on('pageerror', (e) => errors.push('pageerror ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console ' + m.text()); });
page.on('response', (r) => { if (r.status() >= 400) missing.push(r.status() + ' ' + r.url().replace(/^http:\/\/[^/]+/, '')); });
await page.goto(`http://127.0.0.1:${port}/index.html?probe=1`);
// the v1.00 itch bug (scene.js:63 in the shipped zip): a player's first click lands while the slabs are still
// arriving. Click NOW, before S.ready; the title must swallow it without a console error (errors[] catches it).
await page.mouse.click(VW / 2, VH / 2);
await page.waitForTimeout(300);
const earlyClick = await page.evaluate(() => ({ ready: !!(window.ALTARCATION && window.ALTARCATION.S && window.ALTARCATION.S.ready), state: window.ALTARCATION && window.ALTARCATION.S && window.ALTARCATION.S.state })).catch((e) => ({ error: e.message }));
const t0 = Date.now();
while (Date.now() - t0 < 60000) { if (await page.evaluate(() => !!(window.ALTARCATION && window.ALTARCATION.S && window.ALTARCATION.S.ready))) break; await page.waitForTimeout(250); }
const shot = async (name) => { await page.waitForTimeout(700); await page.screenshot({ path: path.join(OUT, name + '.png') }); };
await page.waitForTimeout(1500);
await shot('01-title');
const report = await page.evaluate(() => ({ trace: window.__AK_TRACE.slice(-30), self: window.ALTARCATION.runSelfCheck(), pg: window.ALTARCATION.pg.loaded }));
// THE SPLASH DECK (Douglas's standing scheme, as in Rider of the Nine Planes): X forward, Z back, round through the title;
// a click on a dot goes to its page (frames 01b, 01c)
const deckNow = () => page.evaluate(() => window.ALTARCATION.deck());
const deck = { start: await deckNow() };
await page.keyboard.press('KeyX'); await page.waitForTimeout(300); deck.x1 = await deckNow(); await shot('01b-deck-next');
await page.keyboard.press('KeyZ'); await page.waitForTimeout(200); deck.z1 = await deckNow();
await page.keyboard.press('KeyZ'); await page.waitForTimeout(200); deck.z2 = await deckNow(); await shot('01c-deck-wrapped-back');
await page.keyboard.press('KeyX'); await page.waitForTimeout(200); deck.x2 = await deckNow();
if (deck.x2.dots.length > 2) { await page.mouse.click(deck.x2.dots[2][0], deck.x2.dots[2][1]); await page.waitForTimeout(250); deck.click2 = await deckNow(); await page.mouse.click(deck.click2.dots[0][0], deck.click2.dots[0][1]); await page.waitForTimeout(250); deck.click0 = await deckNow(); }
const dk = (o) => o ? o.i + ':' + o.state : 'none';
if (dk(deck.start) !== '0:TITLE' || deck.x1.i !== 1 || dk(deck.z1) !== '0:TITLE' || deck.z2.i !== deck.start.n - 1 || dk(deck.x2) !== '0:TITLE' || (deck.click2 && deck.click2.i !== 2) || (deck.click0 && dk(deck.click0) !== '0:TITLE')) fail.push('splash deck: ' + JSON.stringify([deck.start, deck.x1, deck.z1, deck.z2, deck.x2, deck.click2, deck.click0].map(dk)));
await page.keyboard.press('Space');
await page.waitForTimeout(1200);
const st = await page.evaluate(() => window.ALTARCATION.S.state);
await shot('02-nineveh-start');
// visit every work (v0.80): stand at its rebus medallion and face the ring centre (the monuments stand inward)
const visit = async (name, x, y, a) => { await page.evaluate(([x, y, a]) => { const P = window.ALTARCATION.S.game.player; P.x = x; P.y = y; P.a = a; P.hp = 100; }, [x, y, a]); await shot(name); };
const WORKSIGILS = [['gobekli', 'fox'], ['jericho', 'tower'], ['cashtal', 'cairn'], ['ur', 'lyre'], ['knossos', 'bull_leap'], ['chysauster', 'cup'], ['kizil', 'knight'],
  ['khorsabad', 'lamassu'], ['nineveh', 'lion'], ['numantia', 'horseman'], ['pergamon', 'snake'], ['babylon', 'sirrush'], ['persepolis', 'lionbull'], ['cerveteri', 'spouses'],
  ['mausoleum', 'amazon'], ['parthenon', 'owl'], ['bassae', 'centaur']];
const spots = await page.evaluate((pairs) => {
  const w = window.ALTARCATION.S.world, C = w.C, out = {};
  for (const [work, sig] of pairs) {
    const m = w.entities.filter((e) => e.type === 'medallion' && e.id === sig).sort((a, b) => Math.max(Math.abs(b.x - C), Math.abs(b.y - C)) - Math.max(Math.abs(a.x - C), Math.abs(a.y - C)))[0];
    if (m) out[work] = [m.x, m.y, Math.atan2(C - m.y, C - m.x)];
  }
  return out;
}, WORKSIGILS);
let n = 3;
for (const [work] of WORKSIGILS) if (spots[work]) await visit(String(n++).padStart(2, '0') + '-' + work, ...spots[work]);
const CC = await page.evaluate(() => window.ALTARCATION.S.world.C);   // v1.50: the rings sit in the middle of the Oikoumene
await visit('30-olympia-temple', CC + 16.5, CC + 0.5, Math.PI);
await visit('31-olympia-altis', CC - 12.5, CC - 10.5, -2.2);
// v0.85 THE PAPER-DOLL RIG: one creature of each body plan at a time, close, walking ON THE SPOT across the view
// (a treadmill puppet: the rig reads the pace and heading, the creature stays in frame), two frames each; then a
// friendly person brought into the same court: beckoning, pointing the way, talking with their hands.
const PARADE = [['lion:nineveh', 0.95], ['lion:babylon', 0.45], ['sirrush:babylon', 0.7], ['aurochs:babylon', 0.95], ['onager:ur', 0.8], ['sea_horse:cerveteri', 0.95], ['lamassu:khorsabad', 0.5], ['verraco_boar:numantia', 0.6], ['amazon:bassae', 0.9], ['vulture:gobekli', 0.6], ['snake:gobekli', 0.8], ['scorpion:gobekli', 0.9], ['dolphin:knossos', 0.7]];
const court = await page.evaluate(() => {
  const w = window.ALTARCATION.S.world, open = (x, y) => w.kind[w.at(x, y)] === 0;
  for (let r = 6; r < 80; r += 2) for (let t = 0; t < 32; t++) {
    const x0 = Math.round(w.C + r * Math.cos(t / 32 * 6.283)), y0 = Math.round(w.C + r * Math.sin(t / 32 * 6.283));
    let ok = true; for (let y = y0; y < y0 + 9 && ok; y++) for (let x = x0; x < x0 + 14 && ok; x++) ok = x > 0 && y > 0 && x < w.N && y < w.N && open(x, y);
    if (ok) return [x0, y0];
  }
  return null;
});
const stage = (id, pace) => page.evaluate(([[x0, y0], id, pace]) => {
  const G = window.ALTARCATION.S.game, P = G.player;
  G.omen = null; G.nextOmen = G.t + 999;
  // off stage = beyond the 90-cell visibility radius (inside 90 a creature that stops updating keeps its last mesh)
  const C0 = window.ALTARCATION.S.world.C, away = (q) => { q.puppet = null; q.x = x0 + 7 > C0 ? x0 + 7 - 95 : x0 + 7 + 95; };
  for (const q of G.actors) if (q.puppet || Math.hypot(q.x - x0 - 7, q.y - y0 - 4) < 14) away(q);   // clear the stage
  const [cid, work] = id.split(':'), a = G.actors.find((q) => q.def.id === cid && q.def.work === work && !q.dead);
  if (!a) return null;
  a.x = x0 + 7; a.y = y0 + 3.5; a.puppet = [a.def.speed * pace, 0, 1]; a.fearT = 0; a.painT = 0;
  P.x = x0 + 7; P.y = y0 + 1.6; P.a = Math.PI / 2; P.hp = 100;
  return a.def.id + ':' + a.body.plan + ':' + (a.body.rig && a.body.rig.legs.length) + ' legs';
}, [court, id, pace]);
const cast = [];
const paradeShots = async (tag, list) => {
  for (const [id, pace] of list) {
    const got = await stage(id, pace); if (!got) continue; if (tag === 'relief') cast.push(got);
    for (const k of [0, 1]) { await page.waitForTimeout(k ? 170 : 600); await page.screenshot({ path: path.join(OUT, `40-rig-${tag}-${id.replace(':', '-')}-${k}.png`), clip: { x: Math.round(VW * 0.266), y: Math.round(VH * 0.158), width: Math.round(VW * 0.469), height: Math.round(VH * 0.553) } }); }
  }
};
if (court) await paradeShots('relief', PARADE);
const npc = court && await page.evaluate(([x0, y0]) => {
  const G = window.ALTARCATION.S.game, a = G.actors.find((q) => q.friendly && !q.dead && q.def.id === 'priestess') || G.actors.find((q) => q.friendly && !q.dead);
  for (const q of G.actors) if (q.puppet) { q.puppet = null; q.x = x0 + 7 > G.world.C ? x0 + 7 - 95 : x0 + 7 + 95; }
  if (!a) return null;
  a.x = x0 + 7; a.y = y0 + 3.4; a.greeted = false; a.waveT = 0;
  const P = G.player; P.x = x0 + 7; P.y = y0 + 1.4; P.a = Math.PI / 2; P.hp = 100;
  return a.def.id + ':' + a.body.plan;
}, court);
if (npc) {
  await shot('44-npc-wave');
  await page.evaluate(() => { for (const q of window.ALTARCATION.S.game.actors) if (q.friendly && q.waveT > 0) q.greeted = true; });
  await page.waitForTimeout(500); await shot('45-npc-point');
  await page.evaluate(() => { for (const q of window.ALTARCATION.S.game.actors) if (q.friendly && q.greeted) q.talkT = 3; });
  await shot('46-npc-talk');
}
// v0.95 THE ARCADE LAYER: each feature driven by its real key, checked, and photographed (docs/shots/5x-*)
const arc = {};
arc.entry = await page.evaluate(() => { const A = window.ALTARCATION, P = A.S.game.player, G0 = A.S.game; window.__k = []; const k0 = G0.key, u0 = G0.use; G0.key = (c) => { const r = k0(c); window.__k.push([c, r, P.gorgon, Math.round(P.hp), A.S.state]); return r; }; G0.use = () => { window.__k.push(['use', A.S.state, Math.round(P.hp), !!P.chariot]); return u0(); }; window.addEventListener('keydown', (e) => window.__k.push(['down', e.code, A.S.state, document.activeElement && document.activeElement.id]));  return { state: A.S.state, hp: Math.round(P.hp), lives: P.lives, over: A.S.game.over, pig: P.pig > A.S.game.t, chariot: !!P.chariot }; });
const at = (x, y, a) => page.evaluate(([x, y, a]) => { const G = window.ALTARCATION.S.game, P = G.player; P.x = x; P.y = y; P.a = a; P.hp = 100; P.pig = 0; P.flying = false; G.omen = null; G.nextOmen = G.t + 999; }, [x, y, a]);
const arcadeShot = async (name, wait = 700) => { await page.waitForTimeout(wait); await page.screenshot({ path: path.join(OUT, name + '.png') }); };
{ // the realms, at their gates and inside
  const R = await page.evaluate(() => { const w = window.ALTARCATION.S.world, X = window.ALTARCATION.S.game.arcade;
    const find = (what) => { for (let y = 2; y < w.N - 2; y++) for (let x = 2; x < w.N - 2; x++) if (w.ring[y * w.N + x] === what && w.kind[y * w.N + x] === 0 && w.floorH[y * w.N + x] > -5) return [x + 0.5, y + 0.5]; return null; };
    return { hades: find(6), march: X.chariots.length ? [X.chariots[X.chariots.length - 1].x + 2, X.chariots[X.chariots.length - 1].y + 3] : null, olympus: (() => { for (let y = w.C - 96; y > 2; y--) for (let x = w.C - 6; x < w.C + 6; x++) if (w.ring[y * w.N + x] === 8 && w.kind[y * w.N + x] === 0 && w.floorH[y * w.N + x] >= 15) return [x + 0.5, y + 0.5]; return null; })() }; });
  if (R.hades) { await at(R.hades[0] + 2, R.hades[1], 0); await arcadeShot('50-realm-hades'); }
  if (R.march) { await at(R.march[0], R.march[1], -Math.PI / 2); await arcadeShot('51-realm-march'); }
  if (R.olympus) { await at(R.olympus[0], R.olympus[1], Math.PI / 2); await arcadeShot('52-realm-olympus'); }
  arc.realms = R;
}
// the probe carries moly from here on: a Circe roams the Olympus plateau, and her cup (rightly) turned the probe into a pig
await page.evaluate(() => { const P = window.ALTARCATION.S.game.player; P.pig = 0; P.moly = 99; });
{ // the Gorgon's head (Q): every creature in sight within reach turns to stone. Stage it in the open at the
  // start: by now the parade has swept hunting creatures to a stack inside the world-edge wall belt (x=4),
  // where the head's line-of-sight rule rightly saves them - a probe staging artifact, measured 2026-11-04.
  const r0 = await page.evaluate(() => { const G = window.ALTARCATION.S.game, P = G.player, a = G.actors.filter((q) => !q.dead && !q.friendly && !q.def.boss && !q.def.immune)[0];
    P.x = G.world.start.x; P.y = G.world.start.y; P.a = 0; P.gorgon = 2; P.hp = 100;
    for (const q of G.actors) if (q !== a && Math.hypot(q.x - P.x, q.y - P.y) < 20) q.x += 40;
    a.x = P.x + 3; a.y = P.y; a.st = 2; a.dead = false; a.hp = a.def.hp; a.gorgonProbe = true;
    return { chosen: a.def.id + ':' + a.def.work, hp: a.hp }; });
  await page.keyboard.press('KeyQ'); await arcadeShot('53-gorgon', 150);
  const r1 = await page.evaluate(() => { const G = window.ALTARCATION.S.game, P = G.player, a = G.actors.find((q) => q.gorgonProbe);
    return { gorgon: P.gorgon, dead: !!(a && a.dead), hp: a && a.hp }; });
  arc.gorgon = { chosen: r0.chosen, hpBefore: r0.hp, dead: r1.dead, left: r1.gorgon };
  if (r1.gorgon !== 1 || !r1.dead) fail.push('gorgon: ' + JSON.stringify(arc.gorgon));
}
{ // the Copper Complaint (v1.10): walked end to end by teleport, every stage measured, points booked
  const cuAt = (get) => page.evaluate((src) => { const G = window.ALTARCATION.S.game, P = G.player, C = G.arcade.copper; const o = eval(src); P.x = o[0]; P.y = o[1]; P.hp = 100; return true; }, get);
  const cuState = () => page.evaluate(() => { const G = window.ALTARCATION.S.game, P = G.player, C = G.arcade.copper; return { stage: C.stage, good: C.good, carrying: C.carrying, score: P.score, apple: P.appleOn, gold: !!(C.spin && C.spin.gold), ready: C.ready }; });
  const s0 = await cuState();
  await cuAt('[C.ea.x - 1.2, C.ea.y]'); await page.keyboard.press('KeyE'); await page.waitForTimeout(250);
  await page.keyboard.press('KeyE'); await page.waitForTimeout(250);
  await cuAt('[C.tablet.x, C.tablet.y]'); await page.waitForTimeout(450);
  await cuAt('[C.na.x - 1.2, C.na.y]'); await page.keyboard.press('KeyE'); await page.waitForTimeout(250);
  await cuAt('[C.bag.x, C.bag.y]'); await page.waitForTimeout(450);
  const mid = await cuState();
  await cuAt('[C.na.x - 1.2, C.na.y]'); await page.keyboard.press('KeyE'); await page.waitForTimeout(250);
  const goods = await page.evaluate(() => { const C = window.ALTARCATION.S.game.arcade.copper; return C.ingots.map((q, i) => [i, q.good]); });
  const badIx = goods.find(([, g]) => !g)[0];
  await page.evaluate((i) => { const G = window.ALTARCATION.S.game, P = G.player, q = G.arcade.copper.ingots[i]; P.x = q.x; P.y = q.y; P.hp = 100; }, badIx);
  await page.keyboard.press('KeyE'); await page.waitForTimeout(200);
  for (const [i, g] of goods) { if (!g) continue; await page.evaluate((j) => { const G = window.ALTARCATION.S.game, P = G.player, q = G.arcade.copper.ingots[j]; P.x = q.x; P.y = q.y; P.hp = 100; }, i); await page.keyboard.press('KeyE'); await page.waitForTimeout(200); }
  await cuAt('[C.na.x - 1.2, C.na.y]'); await page.keyboard.press('KeyE'); await page.waitForTimeout(300);
  const s1 = await cuState();
  arc.copper = { before: s0, mid, after: s1, gained: s1.score - s0.score };
  if (!s0.ready || mid.stage !== 5 || mid.carrying !== 'bag' || s1.stage !== 8 || !s1.gold || arc.copper.gained < 14000) fail.push('copper quest: ' + JSON.stringify(arc.copper));
  await page.evaluate(() => { const G = window.ALTARCATION.S.game, P = G.player, C = G.arcade.copper; P.x = C.spin.x - 3; P.y = C.spin.y; P.a = 0; P.hp = 100; });
  await arcadeShot('71-copper-pedestal', 300);
}
{ // a chariot: E takes the reins, W drives
  const c = await page.evaluate(() => { const G = window.ALTARCATION.S.game, X = G.arcade, ch = X.chariots[0], P = G.player; P.x = ch.x + 0.8; P.y = ch.y; P.a = ch.h; P.hp = 100; return [ch.x, ch.y]; });
  await page.keyboard.press('KeyE'); await page.keyboard.down('KeyW'); await page.waitForTimeout(1200); await arcadeShot('54-chariot', 0); await page.keyboard.up('KeyW');
  const c1 = await page.evaluate(() => { const P = window.ALTARCATION.S.game.player; return { on: !!P.chariot, x: P.x, y: P.y }; });
  arc.chariot = { moved: +Math.hypot(c1.x - c[0], c1.y - c[1]).toFixed(2), on: c1.on };
  if (!c1.on || arc.chariot.moved < 1) fail.push('chariot: ' + JSON.stringify(arc.chariot));
  await page.keyboard.press('KeyE');
}
{ // Daedalus' wings: X, and up over the walls
  await page.evaluate(() => { const P = window.ALTARCATION.S.game.player; P.wings = true; P.wax = 100; P.hp = 100; });
  await page.keyboard.press('KeyX'); await page.keyboard.down('KeyW'); await page.waitForTimeout(2200); await page.keyboard.up('KeyW');
  const f = await page.evaluate(() => { const G = window.ALTARCATION.S.game, P = G.player; return { flying: P.flying, over: +(P.alt - G.floorAt(P.x, P.y)).toFixed(1), wax: Math.round(P.wax) }; });
  await arcadeShot('55-flight', 100); arc.flight = f;
  if (!f.flying || f.over < 5) fail.push('flight: ' + JSON.stringify(f));
  await page.keyboard.press('KeyX'); await page.evaluate(() => { const P = window.ALTARCATION.S.game.player; P.flying = false; });
}
{ // a stall: owl coins buy; a strongbox: a bronze key opens; a captive: E frees, and he follows
  const s0 = await page.evaluate(() => { const G = window.ALTARCATION.S.game, X = G.arcade, st = X.stalls[0], P = G.player; P.x = st.x + 0.9; P.y = st.y; P.a = Math.PI; P.coins = 20; P.hp = 100; return st.good.price; });
  await page.keyboard.press('KeyE'); await arcadeShot('56-stall', 200);
  const coins = await page.evaluate(() => window.ALTARCATION.S.game.player.coins);
  arc.stall = { price: s0, left: coins }; if (coins !== 20 - s0) fail.push('stall: ' + JSON.stringify(arc.stall));
  await page.evaluate(() => { const G = window.ALTARCATION.S.game, X = G.arcade, b = X.boxes.find((q) => q.piece) || X.boxes[0], P = G.player; P.x = b.x + 0.8; P.y = b.y; P.a = Math.PI; P.bkeys = 1; });
  await page.keyboard.press('KeyE'); await arcadeShot('57-strongbox', 300);
  arc.box = await page.evaluate(() => { const G = window.ALTARCATION.S.game; return { keys: G.player.bkeys, pieces: G.player.pieces.length, open: G.arcade.boxes.filter((b) => b.open).length }; });
  if (arc.box.open < 1 || arc.box.keys !== 0) fail.push('strongbox: ' + JSON.stringify(arc.box));
  await page.evaluate(() => { const G = window.ALTARCATION.S.game, c = G.arcade.captives[0], P = G.player; P.x = c.x + 0.9; P.y = c.y; P.a = Math.PI; });
  await page.keyboard.press('KeyE'); await page.waitForTimeout(900);
  arc.allies = await page.evaluate(() => window.ALTARCATION.S.game.arcade.allies.length);
  await arcadeShot('58-comrade', 300);
  if (arc.allies < 1) fail.push('captive not freed');
}
{ // Circe's swine, and a field of dragon's teeth at work
  await page.evaluate(() => { const G = window.ALTARCATION.S.game, l = G.arcade.lairs[0], P = G.player; P.pig = G.t + 5; P.x = l.x - 4; P.y = l.y; P.a = 0; P.hp = 100; });
  await arcadeShot('59-pig-and-lair', 2500);
  arc.lair = await page.evaluate(() => window.ALTARCATION.S.game.arcade.lairs[0].kids.length);
  await page.evaluate(() => { window.ALTARCATION.S.game.player.pig = 0; window.ALTARCATION.S.game.player.flying = false; });
}
{ // v1.00: Eris' apple draws a dormant creature; the klepsydra starts; the thread lays beads;
  // the spring heals; Pegasus climbs; Apollo's arrows fire once, then as a fan; a trap wall lands; an idol joins the gallery
  arc.apple = await page.evaluate(() => {
    const G = window.ALTARCATION.S.game, P = G.player, a = G.actors.find((q) => !q.dead && !q.friendly && !q.def.boss && !q.def.immune);
    P.x = G.world.start.x + 4; P.y = G.world.start.y; P.a = 0; P.hp = 100; P.pig = 0; P.flying = false; P.pegasus = null; P.chariot = null;
    a.x = P.x + 5; a.y = P.y; a.st = 0; a.fearT = 3; a.dead = false; a.appleProbe = true; a.puppet = null;
    P.appleUntil = G.t + 30; P.appleOn = true;
    return { d0: Math.hypot(a.x - P.x, a.y - P.y), id: a.def.id };
  });
  await page.waitForTimeout(1500);
  arc.apple.after = await page.evaluate(() => {
    const G = window.ALTARCATION.S.game, P = G.player, a = G.actors.find((q) => q.appleProbe);
    P.appleUntil = 0; P.appleOn = false;
    const d1 = a ? +Math.hypot(a.x - P.x, a.y - P.y).toFixed(2) : null;
    if (a) { P.x = a.x - 3.2; P.y = a.y; P.a = 0; P.pitch = -0.05; }
    return a ? { d1, fear: a.fearT || 0, st: a.st, dead: !!a.dead } : null;
  });
  if (!arc.apple.after || arc.apple.after.d1 > arc.apple.d0 - 0.4 || arc.apple.after.fear > 0.05) fail.push('apple: ' + JSON.stringify(arc.apple));
  await arcadeShot('60-apple', 100);
  arc.clock = await page.evaluate(() => {
    const G = window.ALTARCATION.S.game, P = G.player;
    let c = G.arcade.clocks.find((q) => !q.running && !q.spent);
    if (!c) c = G.arcade.clocks[0];
    c.running = false; c.spent = false; c.t0 = 0; c.coins = [];
    G.contest = false; P.x = c.x; P.y = c.y; P.hp = 100; P.flying = false; P.pegasus = null; P.chariot = null;
    c.probe = true;
    return { coins: P.coins, n: G.arcade.clocks.length };
  });
  await page.waitForTimeout(900);
  arc.clock.after = await page.evaluate(() => {
    const G = window.ALTARCATION.S.game, c = G.arcade.clocks.find((q) => q.probe);
    const left = !c || !c.running ? null : Math.max(0, 1 - (G.t - c.t0) / c.dur);
    const P = G.player;
    if (c) { P.x = c.x - 2.4; P.y = c.y; P.a = 0; P.pitch = -0.12; }
    return c ? { running: c.running, spent: c.spent, left: left === null ? null : +left.toFixed(2), dropped: (c.coins || []).length } : null;
  });
  if (!arc.clock.after || !arc.clock.after.running || arc.clock.after.dropped < 8 || arc.clock.after.left > 0.97) fail.push('klepsydra: ' + JSON.stringify(arc.clock));
  await arcadeShot('61-klepsydra', 100);
  arc.thread = await page.evaluate(() => {
    const G = window.ALTARCATION.S.game, P = G.player;
    P.x = G.world.start.x + 8; P.y = G.world.start.y; P.a = Math.PI; P.pitch = -0.2; P.thread = true; P.pathT = 0; return true;
  });
  await page.waitForTimeout(800);
  arc.thread = await page.evaluate(() => window.ALTARCATION.S.game.arcade.beads.filter((b) => b.visible).length);
  if (arc.thread < 3) fail.push('thread beads ' + arc.thread);
  await arcadeShot('62-thread', 100);
  arc.spring = await page.evaluate(() => {
    const G = window.ALTARCATION.S.game, s = G.arcade.springs[0], P = G.player;
    if (!s) return null;
    P.x = s.x; P.y = s.y; P.hp = 40; P.flying = false; P.pegasus = null; P.pig = 0; return 40;
  });
  // the spring adds 16 a second of the game's clock, and that clock is frame-capped
  await page.waitForFunction(() => window.ALTARCATION.S.game.player.hp >= 50, null, { timeout: 20000 }).catch(() => {});
  arc.springAfter = await page.evaluate(() => {
    const G = window.ALTARCATION.S.game, s = G.arcade.springs[0], P = G.player;
    if (s) { P.x = s.x - 2.6; P.y = s.y; P.a = 0; P.pitch = -0.1; }
    return Math.round(P.hp);
  });
  if (arc.spring == null || arc.springAfter < 50) fail.push('spring: ' + arc.spring + ' -> ' + arc.springAfter);
  await arcadeShot('63-spring', 100);
  const peg0 = await page.evaluate(() => {
    const G = window.ALTARCATION.S.game, g = G.arcade.pegasi[0], P = G.player;
    P.x = g.x + 0.7; P.y = g.y; P.a = 0; P.hp = 100; P.pitch = 0.4; P.chariot = null; P.flying = false; P.frozen = 0;
    return { x: g.x, y: g.y };
  });
  await page.keyboard.press('KeyE');
  await page.keyboard.down('KeyW'); await page.waitForTimeout(1400); await page.keyboard.up('KeyW');
  arc.pegasus = await page.evaluate(() => {
    const G = window.ALTARCATION.S.game, P = G.player;
    P.pitch = -0.55;
    return { on: !!P.pegasus, over: +((P.alt || 0) - G.floorAt(P.x, P.y)).toFixed(1) };
  });
  await arcadeShot('64-pegasus', 100);
  if (!arc.pegasus.on || arc.pegasus.over < 3) fail.push('pegasus: ' + JSON.stringify({ peg0, ...arc.pegasus }));
  await page.keyboard.press('KeyE');
  await page.evaluate(() => { const P = window.ALTARCATION.S.game.player; P.pegasus = null; P.flying = false; P.pitch = 0; });
  arc.apollo = await page.evaluate(() => {
    const G = window.ALTARCATION.S.game, P = G.player;
    P.owned[6] = true; P.weapon = 6; P.ammo.light = 10; P.bless = 'straight'; P.cool = 0; P.hp = 100; P.pig = 0;
    const n0 = G.shots.length; G.fire();
    const one = { ammo: P.ammo.light, shots: G.shots.length - n0 };
    P.bless = 'spread'; P.cool = 0; const n1 = G.shots.length; G.fire();
    return { one, fan: { ammo: P.ammo.light, shots: G.shots.length - n1 } };
  });
  await arcadeShot('65-apollo', 150);
  if (arc.apollo.one.ammo !== 9 || arc.apollo.one.shots < 1 || arc.apollo.fan.ammo !== 8 || arc.apollo.fan.shots < 3) fail.push('apollo: ' + JSON.stringify(arc.apollo));
  arc.wall = await page.evaluate(() => {
    const G = window.ALTARCATION.S.game, w = G.arcade.walls.find((q) => q.armed), P = G.player;
    if (!w) return null;
    P.x = w.x + 1.5; P.y = w.y; P.hp = 100; P.flying = false; P.pegasus = null; P.alt = G.floorAt(P.x, P.y);
    return { x: Math.floor(w.x), y: Math.floor(w.y) };
  });
  await page.waitForTimeout(1400);
  arc.wallAfter = await page.evaluate((cell) => {
    const G = window.ALTARCATION.S.game, P = G.player;
    if (!cell) return null;
    const w = G.arcade.walls.find((q) => Math.floor(q.x) === cell.x && Math.floor(q.y) === cell.y);
    if (w) { P.x = w.x + 2.4; P.y = w.y; P.a = Math.PI; P.pitch = -0.15; }
    return { down: !!(w && w.down), kind: G.world.kind[cell.y * G.world.N + cell.x] };
  }, arc.wall);
  if (!arc.wall || !arc.wallAfter || !arc.wallAfter.down || arc.wallAfter.kind !== 1) fail.push('wall: ' + JSON.stringify({ arc: arc.wall, after: arc.wallAfter }));
  await arcadeShot('66-wall', 100);
  arc.idol = await page.evaluate(() => {
    const G = window.ALTARCATION.S.game, id = G.arcade.idols.find((q) => !q.got), P = G.player;
    if (!id) return 0;
    P.x = id.x; P.y = id.y; P.hp = 100; return G.arcade.idols.length;
  });
  await page.waitForTimeout(600);
  arc.gallery = await page.evaluate(() => {
    const G = window.ALTARCATION.S.game, P = G.player, id = [...P.gallery][0];
    const idol = G.arcade.idols.find((q) => q.got && q.work === id) || G.arcade.idols.find((q) => q.got);
    if (idol) { P.x = idol.x - 2.2; P.y = idol.y; P.a = 0; P.pitch = -0.12; }
    return P.gallery.size;
  });
  if (arc.gallery < 1) fail.push('gallery ' + arc.gallery + ' of ' + arc.idol);
  await arcadeShot('67-gallery', 100);
  await page.evaluate(() => { const P = window.ALTARCATION.S.game.player; P.frozen = 0; P.thread = false; P.pitch = 0; P.hp = 100; });
}
{ // v1.50 THE OIKOUMENE: the shield of Achilles and M, the four new weapons by their keys, the javelin, the club, a
  // herm's warp, the ladders of the climb out, Olympus from the summit, the stadium race (docs/shots/72..79-*)
  const v = {}, clear = () => page.evaluate(() => { const G = window.ALTARCATION.S.game, P = G.player; P.hp = 100; P.flying = false; P.pegasus = null; P.chariot = null; P.pig = 0; P.launch = null; P.ride = null; P.frozen = 0; G.omen = null; G.nextOmen = G.t + 999; });
  await clear();
  v.aspis = await page.evaluate(() => { const G = window.ALTARCATION.S.game, P = G.player, it = G.items.find((q) => q.id === 'aspis' && !q.taken); if (!it) return null; P.x = it.x; P.y = it.y; P.a = Math.PI / 2; return [+it.x.toFixed(1), +it.y.toFixed(1)]; });
  await page.waitForTimeout(700);
  v.got = await page.evaluate(() => { const P = window.ALTARCATION.S.game.player; return { aspis: !!P.aspis, view3d: !!P.view3d, map: !!P.map }; });
  if (!v.got.aspis || !v.got.view3d) fail.push('aspis not taken: ' + JSON.stringify(v));
  await arcadeShot('72-aspis-summit', 300);
  const mstate = () => page.evaluate(() => { const P = window.ALTARCATION.S.game.player; return (P.map ? 'T' : '') + (P.view3d ? 'S' : '') || '-'; });
  v.mCycle = [];
  for (let i = 0; i < 3; i++) { await page.keyboard.press('KeyM'); v.mCycle.push(await mstate()); }
  if (v.mCycle.join(',') !== '-,T,S') fail.push('M cycle with the shield: ' + v.mCycle.join(','));
  // the shield over Hades' deep hall and over the stadium: the plumb line and the marker must move with the hoplite
  await page.evaluate(() => { const G = window.ALTARCATION.S.game, P = G.player, F = G.world.furniture; P.x = F.tantalus.x - 4; P.y = F.tantalus.y; P.a = 0; });
  await arcadeShot('73-aspis-hades', 500);
  await page.evaluate(() => { const G = window.ALTARCATION.S.game, P = G.player, r = G.world.furniture.race; P.x = r.start.x + 1; P.y = r.start.y; P.a = 0; });
  await arcadeShot('74-aspis-stadium', 500);
  await page.keyboard.press('KeyM');   // off again for the rest
  // the weapons by their keys: 9 0 - =
  await page.evaluate(() => { const G = window.ALTARCATION.S.game, P = G.player; P.x = G.world.start.x; P.y = G.world.start.y; P.a = 0; for (let i = 8; i < 12; i++) P.owned[i] = true; P.ammo.javelin = 3; });
  v.keys = [];
  for (const [k, i] of [['Digit9', 8], ['Digit0', 9], ['Minus', 10], ['Equal', 11]]) {
    await page.keyboard.press(k);
    const w = await page.evaluate(() => window.ALTARCATION.S.game.player.weapon); v.keys.push(w);
    if (w !== i) fail.push(`weapon key ${k} chose ${w}, not ${i}`);
    await arcadeShot(`75-weapon-${i}`, 250);
  }
  v.javelin = await page.evaluate(() => { const G = window.ALTARCATION.S.game, P = G.player; P.weapon = 11; P.cool = 0; const n = P.ammo.javelin; G.fire(); return { before: n, after: P.ammo.javelin }; });
  if (v.javelin.after !== v.javelin.before - 1) fail.push('javelin: ' + JSON.stringify(v.javelin));
  v.club = await page.evaluate(() => {
    const G = window.ALTARCATION.S.game, P = G.player, a = G.actors.find((q) => !q.dead && !q.friendly && !q.def.boss && !q.def.immune && q.def.hp > 45);
    if (!a) return null;
    P.x = G.world.start.x; P.y = G.world.start.y; P.a = 0; P.weapon = 8; P.cool = 0;
    for (const q of G.actors) if (q !== a && Math.hypot(q.x - P.x, q.y - P.y) < 12) q.x += 30;
    a.x = P.x + 1.2; a.y = P.y; a.hp = a.def.hp; a.st = 2; a.puppet = null; const hp0 = a.hp;
    G.fire(); return { id: a.def.id, hp0, hp1: a.hp };
  });
  if (!v.club || !(v.club.hp1 < v.club.hp0)) fail.push('club: ' + JSON.stringify(v.club));
  // a herm's warp: stepped onto, the hoplite stands at its pair and the vortex shows
  v.herm = await page.evaluate(() => { const G = window.ALTARCATION.S.game, P = G.player, h = G.arcade.herms.find((q) => q.to); if (!h) return null; P.hermT = 0; P.x = h.x; P.y = h.y; return { from: [h.x, h.y], to: [h.to.x, h.to.y] }; });
  await page.waitForTimeout(250); await arcadeShot('76-warp', 0);
  v.hermAfter = await page.evaluate(() => { const G = window.ALTARCATION.S.game, P = G.player; return { x: +P.x.toFixed(1), y: +P.y.toFixed(1), warp: G.warpT > G.t }; });
  if (!v.herm || Math.hypot(v.hermAfter.x - v.herm.to[0], v.hermAfter.y - v.herm.to[1]) > 2.5) fail.push('herm warp: ' + JSON.stringify(v));
  // the climb out of Hades: a ladder up a riser
  await page.evaluate(() => { const G = window.ALTARCATION.S.game, P = G.player, l = G.world.furniture.ladders[3]; P.x = l.x; P.y = l.y + 2.2; P.a = -Math.PI / 2; P.pitch = 0.25; });
  await arcadeShot('77-ladder', 500);
  // Olympus from the summit, looking down the islands to the rings
  await page.evaluate(() => { const G = window.ALTARCATION.S.game, P = G.player, s = G.world.furniture.summit; P.x = (s.x0 + s.x1) / 2; P.y = s.y1 - 0.5; P.a = Math.PI / 2; P.pitch = -0.12; });
  await arcadeShot('78-olympus-summit', 600);
  // the race in armour: start at the near line, touch the far post, come back
  await clear();
  v.race = await page.evaluate(() => { const G = window.ALTARCATION.S.game, P = G.player, r = G.world.furniture.race; P.x = r.start.x; P.y = r.start.y; P.a = 0; return { x0: r.x0, x1: r.x1 }; });
  await page.waitForTimeout(400);
  v.race.running = await page.evaluate(() => !!(window.ALTARCATION.S.game.arcade.vert.race || {}).running);
  await arcadeShot('79-race', 0);
  await page.evaluate(() => { const G = window.ALTARCATION.S.game, P = G.player, r = G.world.furniture.race; P.x = r.x1 + 0.2; });
  await page.waitForTimeout(400);
  await page.evaluate(() => { const G = window.ALTARCATION.S.game, P = G.player, r = G.world.furniture.race; P.x = r.x0 - 0.3; });
  await page.waitForTimeout(500);
  v.race.deed = await page.evaluate(() => window.ALTARCATION.S.game.deeds.has('agon'));
  if (!v.race.running || !v.race.deed) fail.push('race: ' + JSON.stringify(v.race));
  arc.v150 = v;
}
// V cycles RELIEF -> POPUP -> VOXEL -> RELIEF
await page.keyboard.press('KeyV'); await visit('32-look-popup', ...spots.nineveh);
if (court) await paradeShots('popup', [['lion:nineveh', 0.95], ['amazon:bassae', 0.9]]);
await page.keyboard.press('KeyV'); await visit('33-look-voxel', ...spots.nineveh);
if (court) await paradeShots('voxel', [['lion:nineveh', 0.95], ['amazon:bassae', 0.9]]);
// the gallop, MEASURED (v>1.00, Cortex bodies): restage the lion (the parade's last puppet is the amazon),
// heading east at gallop pace; its spine must yaw east (no billboard constant turn), pitch about the
// pelvis, and swing its legs. Sample the real objects.
if (court) await stage('lion:nineveh', 0.95);
arc.gallop = court ? await page.evaluate(() => new Promise((res) => {
  const G = window.ALTARCATION.S.game, a = G.actors.find((q) => q.puppet && q.body.body3 && q.def.id === 'lion');
  if (!a) return res({ found: false });
  const B = a.body.body3, leg = B.legs[0];
  let pMin = 9, pMax = -9, lMin = 9, lMax = -9, n = 0;
  const iv = setInterval(() => {
    const p = B.spine.rotation.z, l = leg ? leg.top.rotation.z : 0;
    pMin = Math.min(pMin, p); pMax = Math.max(pMax, p); lMin = Math.min(lMin, l); lMax = Math.max(lMax, l);
    if (++n >= 24) { clearInterval(iv); res({ found: true, cls: B.cls, yaw: +a.body.grp.rotation.y.toFixed(3), pitchAmp: +(pMax - pMin).toFixed(3), legAmp: +(lMax - lMin).toFixed(3), gait: a.body.st.gait }); }
  }, 50);
})) : null;
if (arc.gallop && (!arc.gallop.found || Math.abs(arc.gallop.yaw) > 0.25 || arc.gallop.pitchAmp < 0.04 || arc.gallop.legAmp < 0.3)) fail.push('gallop measured: ' + JSON.stringify(arc.gallop));
await page.keyboard.press('KeyV');
const fps = await page.evaluate(() => new Promise((res) => { let n = 0; const t = performance.now(); const f = () => { n++; if (performance.now() - t < 2000) requestAnimationFrame(f); else res(n / 2); }; requestAnimationFrame(f); }));
const after = await page.evaluate(() => ({ errors: window.__AK_ERRORS, self: window.ALTARCATION.runSelfCheck(), actors: window.ALTARCATION.S.game.actors.length }));
arc.log = await page.evaluate(() => (window.__k || []).slice(0, 30)).catch(() => null);
await browser.close(); server.close();
fail.push(...report.self, ...after.self, ...errors);
if (st !== 'PLAY') fail.push('Space did not start play: ' + st);
console.log(JSON.stringify({ state: st, earlyClick, deck: [deck.start, deck.x1, deck.z1, deck.z2, deck.x2, deck.click2, deck.click0].map((o) => o && { i: o.i, n: o.n, page: o.page }), fps, arcade: arc, rig: { court, cast, npc }, polyglot: report.pg, actors: after.actors, missing: [...new Set(missing)].slice(0, 20), trace: report.trace }, null, 1));
if (fail.length) { console.log('PROBE FAIL'); for (const f of fail.slice(0, 20)) console.log('  ' + f); process.exit(1); }
console.log('PROBE OK');
process.exit(0);
