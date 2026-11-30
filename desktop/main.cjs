// The Windows wrap of live/ (ELECTRON_DESKTOP_PLAYBOOK; Damnatio Memoriae's wrap, carried over). No second game tree.
// live/ is served on the privileged ak:// scheme, never file:// (fetch() refuses file://, and the Wasm modules,
// the ledger and the art manifest all arrive by fetch). The exe plays the Opus twins; itch plays the Ogg ones.
// --ak-smoke: muted, throwaway profile, boots the packaged game, starts a run, exits 0 or 1.
const { app, BrowserWindow, Menu, protocol, session, shell, ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');

const smoke = process.argv.includes('--ak-smoke');
if (smoke) {
  const profile = fs.mkdtempSync(path.join(app.getPath('temp'), 'ak-desktop-smoke-'));
  app.setPath('userData', profile);
  app.setPath('appData', profile);
  app.commandLine.appendSwitch('mute-audio');
  app.commandLine.appendSwitch('disable-audio-output');
}
const LIVE = path.join(__dirname, '..', 'live');
const SCHEME = 'ak', ORIGIN = `${SCHEME}://app`;
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
protocol.registerSchemesAsPrivileged([{ scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);
if (!app.requestSingleInstanceLock()) app.quit();

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ogg': 'audio/ogg',
  '.opus': 'audio/ogg', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.dxf': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.stl': 'text/plain; charset=utf-8', '.doa': 'application/octet-stream', '.pax': 'application/octet-stream', '.doi': 'application/octet-stream', '.tld': 'application/octet-stream', '.gld': 'application/octet-stream',
};
const LISTEN = /^https:\/\/(open\.spotify\.com|soundcloud\.com|(www\.)?tidal\.com|music\.amazon\.com|www\.amazon\.com|(geo\.)?music\.apple\.com)\/|^http:\/\/www\.tidal\.com\//;

// ── the kept journeys as files (docs/JOURNEY_SCHEME.md; CONFORMING_TO_VALVE "Saves = files"): a cloud syncs
// files, not a browser's localStorage. %APPDATA%\ALTARCATION\saves\journeys.json and journey-<id>.json,
// and scores.json (the hi-score table: the one other thing the page used to keep only in localStorage).
// A write is .tmp, fsync, the previous good file to .bak, then the rename: a crash mid-write leaves the last
// good journey. The smoke keeps its files in its own throwaway profile, never beside a player's. ──
const SAVES = path.join(smoke ? app.getPath('userData') : path.join(app.getPath('appData'), 'ALTARCATION'), 'saves');
const saveFile = (name) => {
  const safe = String(name).replace(/[^a-z0-9._-]/gi, '_');
  return /^(journeys|scores|journey-[a-z0-9._-]{1,60})\.json$/.test(safe) && safe === String(name) ? path.join(SAVES, safe) : null;
};
const readText = (p) => { try { return fs.readFileSync(p, 'utf8'); } catch { return null; } };
ipcMain.handle('ak-save-get', (_e, name) => { const p = saveFile(name); return p ? { main: readText(p), bak: readText(p + '.bak') } : null; });
ipcMain.handle('ak-save-put', (_e, name, text) => {
  const p = saveFile(name);
  if (!p || typeof text !== 'string' || text.length > 4e6) return false;
  try {
    fs.mkdirSync(SAVES, { recursive: true });
    const tmp = p + '.tmp', fd = fs.openSync(tmp, 'w');
    try { fs.writeSync(fd, text, 0, 'utf8'); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    if (fs.existsSync(p)) fs.copyFileSync(p, p + '.bak');
    fs.renameSync(tmp, p);
    return true;
  } catch { return false; }
});
ipcMain.handle('ak-save-del', (_e, name) => {
  const p = saveFile(name);
  if (!p) return false;
  for (const f of [p, p + '.bak', p + '.tmp']) { try { fs.unlinkSync(f); } catch { /* it was not there */ } }
  return true;
});

function handleScheme(request) {
  let url;
  try { url = new URL(request.url); } catch { return new Response('', { status: 400 }); }
  if (url.host !== 'app') return new Response('', { status: 403 });
  const wanted = decodeURIComponent(url.pathname || '/');
  const file = path.normalize(path.join(LIVE, wanted === '/' ? 'index.html' : wanted.replace(/^\/+/, '')));
  const rel = path.relative(LIVE, file);
  if (rel.startsWith('..') || path.isAbsolute(rel)) return new Response('', { status: 403 });
  try { return new Response(fs.readFileSync(file), { status: 200, headers: { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' } }); }
  catch { return new Response('', { status: 404 }); }
}

function createWindow() {
  const ses = session.fromPartition('persist:altarcation');
  ses.protocol.handle(SCHEME, handleScheme);
  const win = new BrowserWindow({
    width: 1600, height: 900, minWidth: 960, minHeight: 540, backgroundColor: '#0d0a07', autoHideMenuBar: true, show: false, title: 'ALTARCATION',
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), nodeIntegration: false, contextIsolation: true, sandbox: true, session: ses, backgroundThrottling: false },
  });
  Menu.setApplicationMenu(null);
  win.once('ready-to-show', () => { if (!smoke) win.show(); });
  win.webContents.setWindowOpenHandler(({ url }) => { if (!smoke && LISTEN.test(String(url))) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!String(url).startsWith(ORIGIN)) e.preventDefault(); });
  win.webContents.on('before-input-event', (_e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') win.setFullScreen(!win.isFullScreen());
    if (input.key === 'F12' && !app.isPackaged) win.webContents.toggleDevTools();
  });
  // Quit flush: the page keeps a bound run and waits for its files before the window goes (a file write is
  // not finished when it is asked for). A page that does not answer in a second and a half is closed anyway.
  let flushed = smoke;
  win.on('close', (e) => {
    if (flushed) return;
    e.preventDefault(); flushed = true;
    const go = () => { if (!win.isDestroyed()) win.close(); };
    ipcMain.once('ak-flushed', go);
    setTimeout(go, 1500);
    try { win.webContents.send('ak-flush'); } catch { go(); }
  });
  win.loadURL(`${ORIGIN}/` + (smoke ? '?probe=1' : ''));
  if (smoke) {
    const deadline = Date.now() + 60000;
    const finish = (data) => { console.log('AK-SMOKE ' + JSON.stringify(data)); app.exit(data.failed.length ? 1 : 0); };
    const probe = async () => {
      try {
        if (Date.now() > deadline) return finish({ failed: ['desktop boot deadline'] });
        const ready = await win.webContents.executeJavaScript('!!(window.ALTARCATION && window.ALTARCATION.S && window.ALTARCATION.S.ready)');
        if (!ready) return setTimeout(probe, 250);
        const data = await win.webContents.executeJavaScript(`(async () => {
          const A = window.ALTARCATION, failed = A.runSelfCheck();
          // title J opens the shelf and never starts a run; Escape goes back
          A.press('KeyJ'); if (A.S.state !== 'FILES') failed.push('title J did not open the shelf: ' + A.S.state);
          A.press('Escape'); if (A.S.state !== 'TITLE') failed.push('the shelf did not return to the title: ' + A.S.state);
          A.press('Space'); await new Promise((r) => setTimeout(r, 800));
          if (A.S.state !== 'PLAY') failed.push('Space did not start a run: ' + A.S.state);
          const ext = /Electron/i.test(navigator.userAgent) ? 'opus' : 'ogg';
          // the journey as files: keep this run from the pause (three sigils), then ask the main process for the file
          let journey = 'no desktop bridge';
          if (A.journey.desk) {
            A.press('Escape'); A.press('KeyJ');
            for (let i = 0; i < 3; i++) A.press('Space');
            await new Promise((r) => setTimeout(r, 400));
            const f = await window.dpsDesktop.save.get('journey-lion.lion.lion.json'), idx = await window.dpsDesktop.save.get('journeys.json');
            journey = (f && f.main ? 'file ' + f.main.length : 'NO FILE') + (idx && idx.main ? ', index' : ', NO INDEX') + ', slot ' + A.S.slot + ', ' + A.S.state;
            if (!f || !f.main || !idx || !idx.main || A.S.slot !== 'lion.lion.lion' || A.S.state !== 'PAUSE') failed.push('the journey was not kept as a file: ' + journey);
            await window.dpsDesktop.save.put('journey-lion.lion.lion.json', f && f.main || '{}');
            const again = await window.dpsDesktop.save.get('journey-lion.lion.lion.json');
            if (!again || !again.bak) failed.push('a second write left no .bak');
            if (await window.dpsDesktop.save.put('../evil.json', 'x')) failed.push('the save bridge took a path');
          } else failed.push('the exe has no save bridge');
          return { failed, version: A.version, polyglot: A.pg.loaded, audio: ext, journey };
        })()`);
        finish(data);
      } catch (e) { finish({ failed: ['smoke threw ' + e.message] }); }
    };
    win.webContents.once('did-finish-load', () => setTimeout(probe, 500));
  }
}
app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
