// tools/space/probe_webgl.mjs — Muted headless Chromium WebGL visual verification of live/space/view.js
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', 'live');
const OUT = path.join(HERE, 'preview_space.png');
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css',
  '.png': 'image/png',
};

const PROBE_HTML = `<!doctype html>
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
window.__SPACE_OK__ = view.selfCheck();
</script></body></html>`;

const srv = http.createServer((req, res) => {
  const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (rel === '/probe.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(PROBE_HTML);
    return;
  }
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
const url = `http://127.0.0.1:${port}/probe.html`;

try {
  const res = spawnSync(CHROME, [
    '--headless=new',
    '--mute-audio',
    '--no-first-run',
    '--disable-gpu-sandbox',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--window-size=900,500',
    '--virtual-time-budget=2500',
    `--screenshot=${OUT}`,
    url,
  ], { encoding: 'utf8', timeout: 25000 });
  if (res.status !== 0 || !fs.existsSync(OUT)) {
    console.error('Chrome probe failed:', res.status, res.stderr);
    process.exitCode = 1;
  } else {
    console.log('WEBGL SPACE PROBE OK:', OUT, fs.statSync(OUT).size, 'bytes');
  }
} finally {
  srv.close();
}
