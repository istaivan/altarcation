// probe_journey.mjs: the JOURNEY in real Chrome (muted, always), end to end, by the scheme's own checklist
// (docs/JOURNEY_SCHEME.md "Checks"). It presses the real keys, kills the page and comes back, dies with and
// without a kept journey, and tries the throne the wrong ways before the right one.
//   node tools/probe_journey.mjs [--out docs/shots]      -> JOURNEY PROBE OK / JOURNEY PROBE FAIL
// Needs PW_HOME = a playwright-core folder, and system Chrome (the same as tools/probe.mjs).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const DIR = path.resolve(root, 'live'), OUT = path.resolve(root, arg('--out', 'docs/shots'));
fs.mkdirSync(OUT, { recursive: true });
const require = createRequire(process.env.PW_HOME ? path.join(process.env.PW_HOME, 'x.js') : import.meta.url);
const { chromium } = require('playwright-core');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.gif': 'image/gif', '.ogg': 'audio/ogg', '.opus': 'audio/ogg' };
const server = http.createServer((req, res) => {
  const p = path.join(DIR, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(DIR) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const port = server.address().port;
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--use-gl=angle', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const [VW, VH] = arg('--size', '1280x760').split('x').map(Number);
const page = await browser.newPage({ viewport: { width: VW, height: VH } });
const errors = [], fail = [], seen = {};
// a step log (so a stall names its step) and a watchdog (so a stall ends)
const STEPS = path.join(process.env.TEMP || OUT, 'ak_journey_steps.log'); fs.writeFileSync(STEPS, '');
let cur = 'boot'; const T0 = Date.now();
const step = (name) => { cur = name; fs.appendFileSync(STEPS, ((Date.now() - T0) / 1000).toFixed(1) + 's ' + name + '\n'); };
setTimeout(() => { console.log(JSON.stringify(seen, null, 1)); console.log('JOURNEY PROBE FAIL'); console.log('  watchdog: stalled in step ' + cur); process.exit(2); }, 14 * 60 * 1000).unref();
// If the page stops answering, pause its JavaScript and say where it is (an endless loop names itself).
const cdp = await page.context().newCDPSession(page); await cdp.send('Debugger.enable');
let stack = null;
cdp.on('Debugger.paused', (e) => { stack = e.callFrames.slice(0, 10).map((f) => (f.functionName || '(anon)') + ' ' + f.url.split('/').pop() + ':' + (f.location.lineNumber + 1)); cdp.send('Debugger.resume').catch(() => {}); });
const rawEval = page.evaluate.bind(page);
page.evaluate = (fn, a) => Promise.race([rawEval(fn, a), new Promise((_, rej) => setTimeout(() => rej(new Error('STALL')), 70000))]).catch(async (e) => {
  if (e.message !== 'STALL') throw e;
  await Promise.race([cdp.send('Debugger.pause'), new Promise((r) => setTimeout(r, 4000))]).catch(() => {});
  await new Promise((r) => setTimeout(r, 2000));
  console.log(JSON.stringify(seen, null, 1)); console.log('JOURNEY PROBE FAIL'); console.log('  the page stopped answering in step ' + cur); console.log('  it was in: ' + JSON.stringify(stack));
  process.exit(4);
});
page.on('crash', () => { console.log('JOURNEY PROBE FAIL'); console.log('  the page crashed in step ' + cur); process.exit(3); });
page.on('pageerror', (e) => errors.push('pageerror ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console ' + m.text()); });
page.on('response', (r) => { if (r.status() >= 400) errors.push('http ' + r.status() + ' ' + r.url()); });
const need = (ok, what, detail) => { if (!ok) fail.push(what + (detail === undefined ? '' : ': ' + JSON.stringify(detail))); return ok; };
const ready = async () => { const t0 = Date.now(); while (Date.now() - t0 < 90000) { if (await page.evaluate(() => !!(window.ALTARCATION && window.ALTARCATION.S && window.ALTARCATION.S.ready)).catch(() => false)) return true; await page.waitForTimeout(250); } return false; };
const state = () => page.evaluate(() => window.ALTARCATION.S.state);
const until = async (st, ms = 60000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await state() === st) return true; await page.waitForTimeout(150); } return false; };
// a world is being raised (toTitle, a new run, a journey taken up): keys are ignored until it stands
const settle = async () => { await page.waitForFunction(() => !window.ALTARCATION.S.rebuilding, null, { timeout: 90000 }); await page.waitForTimeout(450); };
// The game's clock is frame-capped (dt <= 0.05), so under a slow software renderer a second of S.t can be
// several seconds of wall time. A key the game gates on S.t waits on S.t, never on a fixed sleep.
const clock = (x) => page.waitForFunction((x) => window.ALTARCATION.S.t > x, x, { timeout: 90000 });
const shot = async (name) => { await page.waitForTimeout(500); await page.screenshot({ path: path.join(OUT, name + '.png') }); };
const key = async (k, wait = 120) => { await page.keyboard.press(k); await page.waitForTimeout(wait); };
// the hoplite starves on the spot: the game's own death path (arcade.js hunger), not a poked flag
const starve = (lives) => page.evaluate((lives) => { const P = window.ALTARCATION.S.game.player; P.lives = lives; P.hp = 1; P.hungerT = 99; }, lives);
const fileOf = (id) => page.evaluate((id) => { const s = window.ALTARCATION.journey.shelf.read(id); return s ? { hp: s.player.hp, lives: s.player.lives, x: s.player.x, y: s.player.y, savedAt: s.savedAt, done: s.goal.done, met: s.goal.met, won: s.won, visited: s.visited.length } : null; }, id);

await page.goto(`http://127.0.0.1:${port}/index.html?probe=1`);
need(await ready(), 'boot');
await page.waitForTimeout(800);
seen.self0 = await page.evaluate(() => window.ALTARCATION.runSelfCheck());
need(seen.self0.length === 0, 'self-check at the title', seen.self0);

step('1 title J');
// ── 1. Title J opens the shelf and never starts a run. Space on the shelf does not start one either. ──
await key('KeyJ');
need(await state() === 'FILES', 'title J opens the shelf', await state());
seen.musicOnShelf = await page.evaluate(() => window.ALTARCATION.getState());
need(seen.musicOnShelf === 'SPLASH', 'the shelf from the title is the splash to the music', seen.musicOnShelf);
await shot('70-journey-shelf-blank');
await key('Space');
need(await state() === 'FILES', 'Space on a blank tablet does nothing', await state());
await key('ArrowDown'); await key('KeyX');
need(!(await page.evaluate(() => window.ALTARCATION.S.filesArm)), 'X on a blank tablet arms nothing');
await key('Escape');
need(await state() === 'TITLE', 'Escape returns to the title', await state());

step('2 unbound start');
// ── 2. Title Space starts unbound. The first work is stood in at once, and the glass stamps it. ──
await key('Space', 1500);
need(await state() === 'PLAY', 'Space starts a run', await state());
seen.start = await page.evaluate(() => { const A = window.ALTARCATION, G = A.S.game; return { slot: A.S.slot, visited: [...G.visited], stamp: G.stampT > G.t, total: G.progress(true).total, done: G.progress(true).done }; });
need(seen.start.slot === null, 'a new run is bound to nothing', seen.start.slot);
need(seen.start.visited.includes('gobekli') && seen.start.stamp && seen.start.done === 1, 'the first work is stood in and stamped', seen.start);
await shot('71-journey-stamp');

step('3 play');
// ── 3. Play a little, by the real paths: read ring 5's rebus with E, take the belly-bow, petrify a beast. ──
seen.played = await page.evaluate(async () => {
  const A = window.ALTARCATION, G = A.S.game, P = G.player, wait = (ms) => new Promise((r) => { const t0 = performance.now(); let n = 0; const f = () => (++n >= 4 && performance.now() - t0 >= ms ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); });
  G.nextOmen = G.t + 9999;
  const lock = G.world.rebus.find((r) => r.ring === 5);
  for (const glyph of lock.glyphs) {
    const m = G.medallions.find((q) => q.lock === lock && q.id === glyph);
    P.x = m.x + 0.6; P.y = m.y; P.hp = 100; A.press('KeyE'); await wait(60);
  }
  const bow = G.items.find((it) => it.id === 'gastraphetes');
  P.x = bow.x; P.y = bow.y; await wait(250);
  const foe = G.actors.find((a) => !a.friendly && !a.dead && !a.def.boss && a.key && !a.def.immune);
  P.x = G.world.start.x; P.y = G.world.start.y; P.a = 0; P.gorgon = 1;
  foe.x = P.x + 2; foe.y = P.y; await wait(120);
  A.press('KeyQ'); await wait(250);
  P.x = G.world.start.x + 3; P.y = G.world.start.y; P.hp = 88; await wait(200);
  return { rebus: lock.progress, of: lock.glyphs.length, bow: bow.taken, bowKey: bow.key, foe: foe.dead, foeKey: foe.key, score: P.score, done: G.progress(true).done, x: P.x, y: P.y };
});
need(seen.played.rebus === seen.played.of && seen.played.bow && seen.played.foe, 'the played run: a rebus read, an item taken, a beast petrified', seen.played);

step('4 pause J');
// ── 4. Pause shows the map of the goal. Pause J names the run (three sigils) and returns to the pause. ──
await key('Escape');
need(await state() === 'PAUSE', 'Escape pauses', await state());
await shot('72-journey-pause-map');
await key('KeyJ');
need(await state() === 'NAMING', 'pause J with no slot opens the three sigils', await state());
need(await page.evaluate(() => window.ALTARCATION.getState()) === 'PAUSED', 'naming from the pause is PAUSED to the music');
await key('Space'); await key('ArrowRight'); await key('Space');
await shot('73-journey-naming');
await key('Escape');
need(await state() === 'PAUSE' && (await page.evaluate(() => window.ALTARCATION.S.slot)) === null, 'Escape from naming returns to the pause, nothing kept');
await key('KeyJ'); await key('Space'); await key('ArrowRight'); await key('Space'); await key('ArrowRight'); await key('Space', 300);
seen.kept = await page.evaluate(() => { const A = window.ALTARCATION, P = A.S.game.player; return { state: A.S.state, slot: A.S.slot, x: P.x, y: P.y, rows: A.journey.shelf.rows().length }; });
need(seen.kept.state === 'PAUSE' && seen.kept.slot === 'lion.eagle.bull' && seen.kept.rows === 1, 'the third sigil keeps the journey and returns to the pause', seen.kept);
need(Math.abs(seen.kept.x - seen.played.x) < 1e-6 && Math.abs(seen.kept.y - seen.played.y) < 1e-6, 'keeping does not move the player', seen.kept);
seen.file1 = await fileOf('lion.eagle.bull');
need(seen.file1 && seen.file1.hp >= 86 && seen.file1.hp <= 88 && seen.file1.done === seen.played.done, 'the tablet holds the living run', seen.file1);
await shot('74-journey-pause-kept');
await page.waitForTimeout(20);
await key('KeyJ', 300);
seen.again = await page.evaluate(() => { const A = window.ALTARCATION, P = A.S.game.player; return { state: A.S.state, x: P.x, y: P.y, bak: !!A.journey.kv.get('ak.journey.bak.lion.eagle.bull') }; });
seen.file2 = await fileOf('lion.eagle.bull');
need(seen.again.state === 'PAUSE' && seen.again.bak && seen.file2.savedAt > seen.file1.savedAt && seen.again.x === seen.kept.x, 'pause J on a bound run writes again, in place', { ...seen.again, a: seen.file1.savedAt, b: seen.file2.savedAt });

step('5 reload and resume');
// ── 5. Kill the page. Come back: title J, E. The run is where it was kept, and stays read, taken and stone. ──
await page.reload();
need(await ready(), 'boot after the page was killed');
await page.waitForTimeout(600);
await key('KeyJ');
need(await state() === 'FILES', 'title J after a reload', await state());
seen.rowAfterReload = await page.evaluate(() => { const r = window.ALTARCATION.S.shelfRows[0]; return r ? { id: r.id, visited: r.visited.length, locks: r.locks.filter(Boolean).length } : null; });
need(seen.rowAfterReload && seen.rowAfterReload.id === 'lion.eagle.bull' && seen.rowAfterReload.locks === 1, 'the tablet is on the shelf after a reload', seen.rowAfterReload);
await shot('75-journey-shelf-kept');
await key('KeyE');
need(await until('PLAY'), 'E takes the journey up', await state());
await page.waitForTimeout(700);
seen.resumed = await page.evaluate(([bowKey, foeKey]) => {
  const A = window.ALTARCATION, G = A.S.game, P = G.player;
  const lock = G.world.rebus.find((r) => r.ring === 5), bow = G.items.find((it) => it.key === bowKey), foe = G.actors.find((a) => a.key === foeKey);
  return { slot: A.S.slot, x: P.x, y: P.y, hp: P.hp, score: P.score, rebus: lock.progress, bow: bow && bow.taken, bowShown: bow && bow.mesh.visible, owned2: P.owned[2], foe: foe && foe.dead, lockOpen: lock.door ? lock.door.want : null, visited: G.visited.size, lives: P.lives };
}, [seen.played.bowKey, seen.played.foeKey]);
need(seen.resumed.slot === 'lion.eagle.bull' && Math.abs(seen.resumed.x - seen.played.x) < 0.011 && Math.abs(seen.resumed.y - seen.played.y) < 0.011, 'the player is at the saved cell', seen.resumed);
need(seen.resumed.rebus === seen.played.of && seen.resumed.bow && !seen.resumed.bowShown && seen.resumed.owned2 && seen.resumed.foe && seen.resumed.hp === seen.file2.hp && seen.resumed.score === seen.played.score, 'the read rebus stays read, the taken item taken, the stone beast stone', seen.resumed);
await shot('76-journey-resumed');

step('6 death with lives');
// ── 6. Die with lives left: the checkpoint, and the tablet is not rolled back or overwritten by the death. ──
await starve(3);
await page.waitForFunction(() => { const P = window.ALTARCATION.S.game.player; return P.lives === 2 && P.hp === 100; }, null, { timeout: 90000 }).catch(() => {});
seen.respawn = await page.evaluate(() => { const A = window.ALTARCATION, P = A.S.game.player; return { state: A.S.state, hp: P.hp, lives: P.lives }; });
seen.file3 = await fileOf('lion.eagle.bull');
need(seen.respawn.state === 'PLAY' && seen.respawn.lives === 2 && seen.respawn.hp === 100, 'a death with lives left respawns at the checkpoint', seen.respawn);
need(seen.file3 && seen.file3.hp > 0 && seen.file3.done === seen.played.done, 'that death did not roll the tablet back', seen.file3);

step('7 fall, kept');
// ── 7. Die with no lives, slot bound: the tablet still holds a living hoplite. J rises. Space leaves it in place. ──
await starve(1);
need(await until('OVER'), 'the last life ends the run', await state());
seen.file4 = await fileOf('lion.eagle.bull');
seen.fallen = await page.evaluate(() => ({ canRise: window.ALTARCATION.S.canRise, music: window.ALTARCATION.getState() }));
need(seen.file4 && seen.file4.hp > 0 && seen.file4.lives > 0, 'after the last death the tablet is the last LIVING snapshot', seen.file4);
need(seen.fallen.canRise, 'the fallen screen offers J', seen.fallen);
await page.waitForTimeout(900);
await shot('77-journey-fallen-kept');
await page.waitForTimeout(5200);
seen.saidFallen = await page.evaluate(() => window.ALTARCATION.S.voice.said.slice(-6));
need(seen.saidFallen.includes('nar_jny_fallen'), 'the voice says the journey remains', seen.saidFallen);
await key('KeyJ');
need(await until('PLAY'), 'J on the fallen screen rises', await state());
await page.waitForTimeout(600);
seen.risen = await page.evaluate(() => { const A = window.ALTARCATION, P = A.S.game.player; return { hp: P.hp, lives: P.lives, slot: A.S.slot, x: P.x, y: P.y, over: A.S.game.over }; });
need(seen.risen.hp >= 35 && seen.risen.lives === 3 && !seen.risen.over && seen.risen.slot === 'lion.eagle.bull', 'risen alive with three laurels, in the kept journey', seen.risen);
await starve(1);
need(await until('OVER'), 'the last life again', await state());
await clock(1.05);
await key('Space');
need(await until('TITLE'), 'Space on the fallen screen returns to the title', await state());
await settle();
await page.waitForTimeout(500);
need(!!(await fileOf('lion.eagle.bull')), 'Space left the tablet in place');
need((await page.evaluate(() => window.ALTARCATION.S.slot)) === null, 'the title holds no run');

step('8 fall, unkept');
// ── 8. Die with no lives and nothing kept: no J, the voice says so, Space goes to the title. ──
await page.waitForTimeout(300);
await key('Space', 1800);
need(await until('PLAY'), 'a second unbound run', await state());
await starve(1);
need(await until('OVER'), 'the unbound run ends', await state());
seen.unkept = await page.evaluate(() => window.ALTARCATION.S.canRise);
need(seen.unkept === false, 'no J when nothing was kept', seen.unkept);
await page.waitForTimeout(900);
await shot('78-journey-fallen-unkept');
await key('KeyJ');
need(await state() === 'OVER', 'J does nothing when nothing was kept', await state());
// nothing is bound, so the fallen screen moves on by itself as it always did; the voice has said its line by then
need(await until('ENTRY'), 'an unbound fall goes on to the three pictures by itself', await state());
await page.waitForTimeout(2500);
seen.saidUnkept = await page.evaluate(() => window.ALTARCATION.S.voice.said.slice(-4));
need(seen.saidUnkept.includes('nar_jny_unkept'), 'the voice says nothing was kept', seen.saidUnkept);
need(!seen.saidUnkept.slice(seen.saidUnkept.indexOf('nar_jny_unkept')).some((id) => id.startsWith('tut_')), 'a dead run does not go on teaching', seen.saidUnkept);
await key('Space'); await key('Space'); await key('Space', 400);
need(await until('TABLE'), 'the three pictures of an unbound fall', await state());
await clock(1.05);
await key('Space');
need(await until('TITLE'), 'Space goes to the title', await state());
await settle();

step('9 throne');
// ── 9. The throne. Through the back wall: nothing. Cella door unread: the old hint. Door read, journey not
//       whole: refused, and the tablet shows. Whole: the one win, and the win writes the laurel. ──
await key('KeyJ'); await key('KeyE');
step('9a taking the journey up');
need(await until('PLAY'), 'the kept journey again, for the throne', await state());
step('9b at the throne, the wrong ways');
await page.waitForTimeout(500);
seen.throne = await page.evaluate(async () => {
  const A = window.ALTARCATION, G = A.S.game, P = G.player, wait = (ms) => new Promise((r) => { const t0 = performance.now(); let n = 0; const f = () => (++n >= 4 && performance.now() - t0 >= ms ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); });
  const fin = G.world.rebus[G.world.rebus.length - 1], T = G.throne, out = {};
  G.nextOmen = G.t + 9999;
  const far = (x, y) => G.actors.forEach((a) => { if (!a.friendly && Math.hypot(a.x - x, a.y - y) < 14) { a.x += 60; } });
  far(T.x, T.y);
  // (a) from the peristyle, behind the cella's back wall, with the cella door read: the god must not answer
  fin.progress = fin.glyphs.length;
  P.x = T.x - 3.0; P.y = T.y; P.a = 0; P.hp = 100; await wait(80);
  out.wallDist = +Math.hypot(P.x - T.x, P.y - T.y).toFixed(2);
  const sA = G.stampT; A.press('KeyE'); await wait(80);
  out.throughWall = { won: G.won, refused: G.stampT !== sA };
  // (b) inside, at the footstool, cella door unread
  fin.progress = 0; P.x = T.x + 1.4; P.y = T.y; P.a = Math.PI; await wait(80);
  A.press('KeyE'); await wait(80);
  out.unread = { won: G.won };
  // (c) cella door read, journey not whole
  fin.progress = fin.glyphs.length; const sC = G.stampT; A.press('KeyE'); await wait(80);
  out.notWhole = { won: G.won, met: G.progress(true).met, tabletShown: G.stampT > G.t && G.stampT !== sC };
  // the three errands alone must not open it
  for (const w of G.progress(true).workIds) P.gallery.add(w);
  G.arcade.copper.stage = 8; P.plan = true; A.press('KeyE'); await wait(80);
  out.errandsOnly = { won: G.won, met: G.progress(true).met };
  P.gallery.clear(); G.arcade.copper.stage = 0; P.plan = false; G.arcade.copper.kept = 0;
  return out;
});
need(seen.throne.wallDist < 3.2 && !seen.throne.throughWall.won && !seen.throne.throughWall.refused, 'the throne does not answer through the back wall', seen.throne);
need(!seen.throne.unread.won && !seen.throne.notWhole.won && !seen.throne.notWhole.met && seen.throne.notWhole.tabletShown, 'the god refuses an unfinished journey, and shows why', seen.throne);
need(!seen.throne.errandsOnly.won && !seen.throne.errandsOnly.met, 'gallery, copper and plan do not open the gate', seen.throne.errandsOnly);
await shot('79-journey-refused');
step('9c every work by the feet, then the deeds');
// stand in every work for real: the feet go there, the game counts it
seen.walk = await page.evaluate(async () => {
  const A = window.ALTARCATION, G = A.S.game, P = G.player, w = G.world, wait = (ms) => new Promise((r) => { const t0 = performance.now(); let n = 0; const f = () => (++n >= 4 && performance.now() - t0 >= ms ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); });
  const ids = G.progress(true).workIds, C = w.C;
  // the quarters, in the Oikoumene. A gate corridor can carry a realm's work id; the rect keeps the feet inside it.
  const R = {
    hades: [8, 70, C - 94, 282], anabasis: [C + 94, C - 75, C + 162, C + 75],
    olympus: [C - 86, 8, C + 86, C - 94], agon: [C - 86, C + 94, C + 86, C + 164], gutthiuda: [16, 16, 74, 56],
  };
  const sm0 = w.summit, hound = G.houndPost, cairn0 = G.arcade.cairns[0];
  const spots = {};
  for (let y = 2; y < w.N - 2; y++) for (let x = 2; x < w.N - 2; x++) {
    const i = y * w.N + x; if (w.kind[i] !== 0 || !w.reach[i] || (w.water && w.water[i])) continue;
    const id = ids[w.work[i]], r = R[id];
    if (r && (x < r[0] || x > r[2] || y < r[1] || y > r[3])) continue;
    if (id === 'olympus' && sm0 && x >= sm0.x0 && x <= sm0.x1 + 1 && y >= sm0.y0 && y <= sm0.y1 + 1) continue;
    if (id === 'hades' && hound && Math.max(Math.abs(x - hound.x), Math.abs(y - hound.y)) <= 6) continue;
    if (id === 'anabasis' && cairn0 && Math.hypot(x - cairn0.x, y - cairn0.y) < 8) continue;
    const rc0 = w.furniture && w.furniture.race;
    if (id === 'agon' && rc0 && x + 0.5 >= rc0.x0 - 1 && x + 0.5 <= rc0.x1 + 1 && y + 0.5 >= rc0.y0 && y + 0.5 <= rc0.y1) continue;
    if (!spots[id]) spots[id] = [x + 0.5, y + 0.5];
  }
  const missing = ids.filter((id) => !spots[id]);
  for (const id of ids) { if (!spots[id]) continue; P.x = spots[id][0]; P.y = spots[id][1]; P.hp = 100; P.flying = false; P.pegasus = null; await wait(70); }
  // a footstep in a quarter is not its deed: the five are entered and still owed
  const pr0 = G.progress(true), realm = (id) => ids.indexOf(id);
  const quarters = ['hades', 'anabasis', 'olympus', 'agon', 'gutthiuda'];
  const footstep = quarters.map((id) => ({ id, entered: pr0.entered[realm(id)], done: pr0.works[realm(id)] }));
  // the deeds, by the feet: the hound's hall, the cairn, the summit, the race, the sixteenth beat
  P.x = G.houndPost.x + 1.5; P.y = G.houndPost.y; P.hp = 100; P.flying = false; await wait(120);
  const cairn = G.arcade.cairns[0]; P.x = cairn.x - 2; P.y = cairn.y; P.hp = 100; await wait(160);
  const sm = w.summit; P.x = (sm.x0 + sm.x1) / 2; P.y = (sm.y0 + sm.y1) / 2; P.hp = 100; await wait(120);
  const rc = w.furniture.race, ry = (rc.y0 + rc.y1) / 2;
  P.chariot = null; P.ride = null; P.launch = null; P.flying = false; P.pegasus = null;
  P.x = rc.x0; P.y = ry; await wait(200);
  P.x = rc.x1; P.y = ry; await wait(160);
  P.x = rc.x0; P.y = ry; await wait(200);
  P.coins = 5;
  if ((G.arcade.gothic.stage | 0) === 0) { P.x = 40.5; P.y = 36.5; await wait(160); }
  for (let guard = 0; guard < 20 && !G.deeds.has('gutthiuda'); guard++) {
    const st = G.arcade.gothic.stage | 0;
    const m = (G.arcade.gothic.posts || []).find((p) => p.beats && p.beats.includes(st));
    if (!m) break;
    P.x = m.x; P.y = m.y; P.hp = 100;
    if ((P.coins | 0) < 1) P.coins = 2;
    await wait(90); A.press('KeyE'); await wait(90);
  }
  const deeds = [...G.deeds].sort();
  const mid = { visited: G.visited.size, of: ids.length, met: G.progress(true).met, whole: G.wholeSaid, footstep, deeds };
  for (const r of w.rebus) r.progress = r.glyphs.length;
  // the last door read by the real key: one medallion press on a lock set one short
  const lock = w.rebus[0]; lock.progress = lock.glyphs.length - 1;
  const m = G.medallions.find((q) => q.lock === lock && q.id === lock.glyphs[lock.progress]);
  P.x = m.x + 0.6; P.y = m.y; await wait(80); A.press('KeyE'); await wait(120);
  return { missing, mid, met: G.progress(true).met, whole: G.wholeSaid, done: G.progress(true).done, total: G.progress(true).total };
});
need(seen.walk.missing.length === 0 && seen.walk.mid.visited === seen.walk.mid.of && !seen.walk.mid.met && !seen.walk.mid.whole, 'every work can be stood in on foot, and the works alone are not the journey', seen.walk);
need(seen.walk.mid.footstep.every((r) => r.entered && !r.done), 'a footstep in a realm is not its deed', seen.walk.mid.footstep);
need(seen.walk.mid.deeds.join() === 'agon,anabasis,gutthiuda,hades,olympus', 'the five deeds are done by the feet: the hall, the cairn, the summit, the race, the sixteenth beat', seen.walk.mid.deeds);
need(seen.walk.met && seen.walk.whole && seen.walk.done === seen.walk.total, 'the last door read makes the journey whole, and it is said once', seen.walk);
await shot('80-journey-whole-stamp');
step('9d the win');
seen.win = await page.evaluate(async () => {
  const A = window.ALTARCATION, G = A.S.game, P = G.player, T = G.throne, wait = (ms) => new Promise((r) => { const t0 = performance.now(); let n = 0; const f = () => (++n >= 4 && performance.now() - t0 >= ms ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); });
  G.actors.forEach((a) => { if (!a.friendly && Math.hypot(a.x - T.x, a.y - T.y) < 14) a.x += 60; });
  P.x = T.x + 1.4; P.y = T.y; P.a = Math.PI; P.hp = 100; await wait(120);
  A.press('KeyE'); await wait(400);
  const s = A.journey.shelf.read('lion.eagle.bull'), row = A.journey.shelf.rows().find((r) => r.id === 'lion.eagle.bull');
  return { won: G.won, state: A.S.state, fileWon: s && s.won, fileMet: s && s.goal.met, fileHp: s && s.player.hp, rowWon: row && row.won };
});
need(seen.win.won && seen.win.state === 'OVER' && seen.win.fileWon && seen.win.fileMet && seen.win.fileHp > 0 && seen.win.rowWon, 'the whole journey wins at the footstool, and the tablet earns its laurel', seen.win);
await clock(2.6);
await page.waitForTimeout(600);
await shot('81-journey-win');
await key('Space');
need(await state() === 'ENTRY', 'Space on the win goes on to the three pictures', await state());
await key('Space'); await key('Space'); await key('Space', 400);
need(await state() === 'TABLE', 'the hi-score entry still works', await state());
// the table says how far each run got: the win reached the innermost stratum and ended in Olympia, with a laurel
seen.table = await page.evaluate(() => window.ALTARCATION.S.table.map((r) => ({ won: !!r.won, far: r.far })));
need(seen.table.some((r) => r.won && r.far && r.far.ring === 0 && r.far.work === 'olympia') && seen.table.some((r) => !r.won && r.far && r.far.ring === 5), 'the hi-score rows carry how far the run got', seen.table);
await shot('84-journey-table-far');
await clock(1.05);
await key('Space');
need(await until('TITLE'), 'back to the title', await state());
await settle();

step('10 full shelf');
// ── 10. A full shelf. Pause J opens it to break one (it cannot load there); the freed place is named at once. ──
await page.waitForTimeout(400);
await page.evaluate(() => { const sh = window.ALTARCATION.journey.shelf, s = sh.read('lion.eagle.bull'); sh.write({ ...s, sigil: ['boar', 'boar', 'boar'], won: false }, true); sh.write({ ...s, sigil: ['snake', 'bird', 'arrow'], won: false }, true); });
await key('KeyJ');
await shot('82-journey-shelf-full');
seen.shelf3 = await page.evaluate(() => window.ALTARCATION.S.shelfRows.filter(Boolean).length);
need(seen.shelf3 === 3, 'three tablets on the shelf', seen.shelf3);
await key('Escape');
await key('Space', 1800);
need(await until('PLAY'), 'a run to keep against a full shelf', await state());
await key('Escape'); await key('KeyJ');
seen.full = await page.evaluate(() => ({ state: window.ALTARCATION.S.state, back: window.ALTARCATION.S.filesBack, music: window.ALTARCATION.getState() }));
need(seen.full.state === 'FILES' && seen.full.back === 'PAUSE' && seen.full.music === 'PAUSED', 'pause J with a full shelf opens it, still PAUSED', seen.full);
await key('KeyE');
need(await state() === 'FILES', 'a tablet cannot be taken up from the pause (it would throw the run away)', await state());
await key('ArrowDown'); await key('KeyX');
await shot('83-journey-break-armed');
await key('ArrowUp');
need(!(await page.evaluate(() => window.ALTARCATION.S.filesArm)) && (await page.evaluate(() => window.ALTARCATION.journey.shelf.rows().length)) === 3, 'any other key disarms');
await key('KeyX'); await key('KeyE', 300);
seen.broke = await page.evaluate(() => ({ state: window.ALTARCATION.S.state, rows: window.ALTARCATION.journey.shelf.rows().map((r) => r.id) }));
need(seen.broke.state === 'NAMING' && seen.broke.rows.length === 2 && !seen.broke.rows.includes('boar.boar.boar'), 'X then E breaks the tablet, and the run is named at once', seen.broke);
// a name already on the shelf is refused
await key('Space'); await key('ArrowRight'); await key('Space'); await key('ArrowRight'); await key('Space', 300);
need(await state() === 'NAMING' && (await page.evaluate(() => window.ALTARCATION.S.slot)) === null, 'the same three sigils are refused', await state());
await key('ArrowRight'); await key('Space'); await key('Space'); await key('Space', 300);
seen.second = await page.evaluate(() => ({ state: window.ALTARCATION.S.state, slot: window.ALTARCATION.S.slot, rows: window.ALTARCATION.journey.shelf.rows().length }));
need(seen.second.state === 'PAUSE' && seen.second.slot === 'boar.boar.boar' && seen.second.rows === 3, 'a new name is kept', seen.second);

step('11 broken tablet');
// ── 11. A tablet cut short opens its .bak; one with no .bak will not open, and the title is still the title. ──
seen.bak = await page.evaluate(() => {
  const A = window.ALTARCATION, kv = A.journey.kv, id = 'snake.bird.arrow';
  const main = kv.get('ak.journey.' + id); kv.set('ak.journey.' + id, main.slice(0, 60));
  const viaBak = !!A.journey.shelf.read(id);
  kv.set('ak.journey.bak.' + id, '{"schema":1'); const gone = A.journey.shelf.read(id) === null;
  return { viaBak, gone };
});
need(seen.bak.viaBak && seen.bak.gone, 'a cut-short tablet opens its .bak, and only then will not open', seen.bak);
await key('Escape'); await page.waitForTimeout(200);
await page.evaluate(() => { const P = window.ALTARCATION.S.game.player; P.lives = 1; P.hp = 1; P.hungerT = 99; });
need(await until('OVER'), 'ending the third run', await state());
await clock(1.05); await key('Space');
need(await until('TITLE'), 'title', await state());
await settle();
await page.waitForTimeout(400);
await key('KeyJ'); await key('ArrowDown');
const idx = await page.evaluate(() => window.ALTARCATION.S.shelfRows.findIndex((r) => r && r.id === 'snake.bird.arrow'));
need(idx >= 0 && (await state()) === 'FILES', 'the cut-short tablet is still listed', idx);
for (let i = await page.evaluate(() => window.ALTARCATION.S.filesI), k = 0; idx >= 0 && i !== idx && k < 5; i = (i + 1) % 4, k++) await key('ArrowDown');
await key('KeyE', 600);
seen.broken = await page.evaluate(() => ({ state: window.ALTARCATION.S.state, slot: window.ALTARCATION.S.slot }));
need(seen.broken.state === 'FILES' && seen.broken.slot === null, 'a tablet that will not open does not start a world', seen.broken);
await page.waitForTimeout(7000);
seen.saidBroken = await page.evaluate(() => window.ALTARCATION.S.voice.said.slice(-6));
need(seen.saidBroken.includes('nar_jny_broken'), 'the voice says the tablet will not open', seen.saidBroken);
await key('Escape');
seen.selfEnd = await page.evaluate(() => window.ALTARCATION.runSelfCheck());
need(seen.selfEnd.length === 0, 'self-check at the end', seen.selfEnd);
seen.said = await page.evaluate(() => [...new Set(window.ALTARCATION.S.voice.said)].filter((id) => id.startsWith('nar_jny_')));

await browser.close(); server.close();
fail.push(...errors);
console.log(JSON.stringify(seen, null, 1));
if (fail.length) { console.log('JOURNEY PROBE FAIL'); for (const f of fail.slice(0, 30)) console.log('  ' + f); process.exit(1); }
console.log('JOURNEY PROBE OK');
process.exit(0);
