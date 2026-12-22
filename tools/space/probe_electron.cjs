// tools/space/probe_electron.cjs — Muted hidden Electron WebGL probe for live/space/view.js + live/fauna/view.js
const { app, BrowserWindow } = require('electron');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

app.commandLine.appendSwitch('mute-audio');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.on('window-all-closed', (e) => e.preventDefault());

const HERE = __dirname;
const ROOT = path.resolve(HERE, '..', '..', 'live');
const OUT_SPACE = path.join(HERE, 'preview_space.png');
const OUT_FAUNA = path.join(HERE, 'preview_fauna_webgl.png');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css',
  '.png': 'image/png',
};

const SPACE_HTML = `<!doctype html>
<html><head><meta charset="utf-8"><style>
html,body{margin:0;padding:0;width:900px;height:500px;overflow:hidden;background:#040d1b;}
#box{position:absolute;left:0;top:0;width:900px;height:500px;background:radial-gradient(circle at 46% 52%, #102744 0%, #061224 55%, #040d1b 100%);}
</style></head>
<body><div id="box"></div>
<script type="module">
import { create, order, advance } from '/src/sim.js';
import { mount } from '/space/view.js';
const s = create(171);
order(s, 'launch', 0, 0);
order(s, 'mine', 0, 0);
advance(s, Math.floor(s.first * 0.45), true);
s.civs[0].ships = 7;
s.civs[1].ships = 6;
s.civs[1].mines = 3;
if (s.flight.length < 2) {
  s.flight.push({ side: 1, type: 2, start: s.t - 40, end: s.t + 160, tilt: -26, force: 4 });
}
const view = mount(document.getElementById('box'));
view.render(s, 3600, 0.46);
window.__RESULT__ = { ok: view.selfCheck(), planets: s.planets.length, stars: s.stars.length, flights: s.flight.length };
</script></body></html>`;

const FAUNA_HTML = `<!doctype html>
<html><head><meta charset="utf-8"><style>
html,body{margin:0;padding:0;width:540px;height:390px;overflow:hidden;background:#081629;}
#box{width:540px;height:390px;}
</style></head>
<body><div id="box"></div>
<script type="module">
import { mount, selfCheck, lore } from '/fauna/view.js';
const stop = mount(document.getElementById('box'), { seed: 202, kind: 'ocean', mutations: 4, enemy: false });
const backend = document.querySelector('[data-fauna-backend]')?.getAttribute('data-fauna-backend');
window.__RESULT__ = { ok: selfCheck(), backend, lore: lore('ocean') };
window.__STOP__ = stop;
</script></body></html>`;

app.whenReady().then(async () => {
  const srv = http.createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (rel === '/probe_space.html') { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(SPACE_HTML); return; }
    if (rel === '/probe_fauna.html') { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(FAUNA_HTML); return; }
    const file = path.resolve(ROOT, rel.replace(/^\/+/, ''));
    if (!file.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
    fs.readFile(file, (err, buf) => {
      if (err) { res.writeHead(404); res.end('404 ' + rel); return; }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
      res.end(buf);
    });
  });

  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port;

  let rc = 0;
  const report = { space: null, fauna: null, errs1: [], errs2: [], exception: null };
  try {
    // 1. Space WebGL probe
    const win1 = new BrowserWindow({
      width: 900, height: 500, useContentSize: true, show: false,
      webPreferences: { contextIsolation: true, backgroundThrottling: false },
    });
    win1.webContents.setAudioMuted(true);
    const errs1 = [];
    win1.webContents.on('console-message', (_e, lvl, msg) => { if (lvl >= 2 && !msg.includes('Electron Security Warning')) errs1.push(msg); });
    await win1.loadURL(`http://127.0.0.1:${port}/probe_space.html`);
    await new Promise((r) => setTimeout(r, 600));
    const r1 = await win1.webContents.executeJavaScript('window.__RESULT__');
    const img1 = await win1.webContents.capturePage();
    fs.writeFileSync(OUT_SPACE, img1.toPNG());
    win1.destroy();
    report.space = r1; report.errs1 = errs1;
    if (!r1 || !r1.ok || errs1.length) rc = 1;

    // 2. Fauna WebGL probe
    const win2 = new BrowserWindow({
      width: 540, height: 390, useContentSize: true, show: false,
      webPreferences: { contextIsolation: true, backgroundThrottling: false },
    });
    win2.webContents.setAudioMuted(true);
    const errs2 = [];
    win2.webContents.on('console-message', (_e, lvl, msg) => { if (lvl >= 2 && !msg.includes('Electron Security Warning')) errs2.push(msg); });
    await win2.loadURL(`http://127.0.0.1:${port}/probe_fauna.html`);
    await new Promise((r) => setTimeout(r, 600));
    const r2 = await win2.webContents.executeJavaScript('window.__RESULT__');
    const img2 = await win2.webContents.capturePage();
    fs.writeFileSync(OUT_FAUNA, img2.toPNG());
    win2.destroy();
    report.fauna = r2; report.errs2 = errs2;
    if (!r2 || !r2.ok || errs2.length) rc = 1;
  } catch (e) {
    report.exception = String(e && e.stack || e);
    rc = 1;
  } finally {
    fs.writeFileSync(path.join(HERE, 'probe_result.json'), JSON.stringify(report, null, 2));
    srv.close();
    app.exit(rc);
  }
});
