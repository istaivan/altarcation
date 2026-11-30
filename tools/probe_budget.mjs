// Cold-start and complete native-asset verification. All browsers are muted.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
const require = createRequire(path.join(process.env.PW_HOME || 'C:/Users/exede/node_modules', 'probe.cjs'));
const { chromium } = require('playwright-core');
const arg = (k, d) => process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d;
const root = path.resolve(arg('--dir', 'live')), out = arg('--out', 'tools/_perf/budget-before.json');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.ogg': 'audio/ogg', '.png': 'image/png', '.jpg': 'image/jpeg' };
let requests = 0, bytes = 0;
const server = http.createServer((req, res) => {
  const file = path.resolve(root, '.' + new URL(req.url, 'http://local').pathname);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
  const size = fs.statSync(file).size; requests++; bytes += size;
  res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Content-Length': size });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 760 } });
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  await page.addInitScript(() => { window.__budgetFrames=[]; const tick=t=>{ if(window.ALTARCATION?.S.ready) window.__budgetFrames.push(t); if(window.__budgetFrames.length<120) requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  await page.goto(`http://127.0.0.1:${server.address().port}/?probe=1`.replace('/?','/index.html?'));
  await page.waitForFunction(() => window.ALTARCATION?.S.ready, { }, { timeout: 120000 });
  const boot = await page.evaluate(() => ({ trace: window.__AK_TRACE, self: window.ALTARCATION.runSelfCheck(), readyMs: performance.now(), polyglot: window.ALTARCATION.pg.loaded }));
  boot.requests = requests; boot.bytes = bytes;
  await page.waitForFunction(() => window.__budgetFrames.length >= 60, {}, { timeout: 90000 });
  boot.frame = await page.evaluate(() => { const f=window.__budgetFrames.slice(10), d=f.slice(1).map((t,i)=>t-f[i]).sort((a,b)=>a-b); return { median:d[d.length>>1], p95:d[Math.floor(d.length*.95)] }; });
  if (process.argv.includes('--assets')) boot.assets = await page.evaluate(async () => {
    const b = await import('./src/asset_bank.js'); return b.verifyAssets();
  });
  boot.errors = errors;
  fs.writeFileSync(out, JSON.stringify(boot, null, 2));
  await page.screenshot({ path: out.replace(/\.json$/, '.png') });
  console.log(JSON.stringify(boot));
  if (errors.length || boot.self.length || boot.assets?.length) throw new Error('budget probe failed');
  console.log('BUDGET PROBE OK');
} finally { await browser?.close(); await new Promise(r => server.close(r)); }
