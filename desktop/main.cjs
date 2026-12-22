// Cold Return uses the same live/ files in the browser and inside app.asar.
const { app, BrowserWindow, Menu, net, protocol, session, shell, dialog } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { origin, assetPath, musicLink, allPassed } = require('./policy.cjs');

const probe = process.argv.includes('--probe');
let win, finished = false, blockedNetCount = 0;
if (probe) {
  const scratch = fs.mkdtempSync(path.join(app.getPath('temp'), 'cold-return-probe-'));
  app.setPath('userData', scratch);
  app.setPath('sessionData', scratch);
  app.commandLine.appendSwitch('mute-audio');
}
for (const flag of ['disable-background-networking', 'disable-component-update', 'disable-sync',
  'disable-default-apps', 'no-pings', 'disable-domain-reliability', 'metrics-recording-only']) {
  app.commandLine.appendSwitch(flag);
}
protocol.registerSchemesAsPrivileged([{ scheme: 'cold', privileges: {
  standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true,
} }]);

const types = {
  '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.html': 'text/html; charset=utf-8', '.wasm': 'application/wasm',
  '.opus': 'audio/ogg', '.wav': 'audio/wav', '.mid': 'audio/midi', '.json': 'application/json',
};
const csp = "default-src 'self' data: blob:; script-src 'self' 'wasm-unsafe-eval'; " +
  "style-src 'self' 'unsafe-inline'; object-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'";

async function serve(request) {
  try {
    const file = assetPath(request.url);
    const range = request.headers.get('range');
    const result = await net.fetch(pathToFileURL(file).href, { headers: range ? { range } : {} });
    const ext = path.extname(file).toLowerCase();
    const headers = new Headers(result.headers);
    if (types[ext]) headers.set('Content-Type', types[ext]);
    if (ext === '.html') headers.set('Content-Security-Policy', csp);
    return new Response(result.body, { status: result.status, headers });
  } catch { return new Response('Not found', { status: 404 }); }
}

function report(checks, error) {
  if (finished) return;
  finished = true;
  const ok = !error && allPassed(checks) && blockedNetCount === 0;
  const json = JSON.stringify({
    ok, checks, blockedNetCount, appVersion: app.getVersion(), packaged: app.isPackaged,
    marker: ok ? 'COLD_PROBE_SUCCESS' : 'COLD_PROBE_FAILED', error: error && String(error),
  }, null, 2);
  console.log(json);
  try {
    if (process.env.COLD_PROBE) {
      const file = path.resolve(process.env.COLD_PROBE);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, json + '\n');
    }
  } catch (err) { console.error(err); app.exit(1); return; }
  app.exit(ok ? 0 : 1);
}

async function boot() {
  Menu.setApplicationMenu(null);
  protocol.handle('cold', serve);
  session.defaultSession.webRequest.onBeforeRequest({
    urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*', 'ftp://*/*'],
  }, (_details, done) => { blockedNetCount++; done({ cancel: true }); });
  win = new BrowserWindow({
    width: 1280, height: 720, useContentSize: true, minWidth: 800, minHeight: 450,
    title: 'Cold Return', show: !probe, backgroundColor: '#081629',
    webPreferences: { sandbox: true, nodeIntegration: false, contextIsolation: true, backgroundThrottling: false },
  });
  win.setAspectRatio(16 / 9);
  const web = win.webContents;
  web.setWindowOpenHandler(({ url }) => {
    const link = musicLink(url);
    if (link && !probe) shell.openExternal(link).catch(console.error);
    return { action: 'deny' };
  });
  for (const event of ['will-navigate', 'will-redirect']) {
    web.on(event, (e, url) => { if (!url.startsWith(origin)) e.preventDefault(); });
  }
  web.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown' || input.isAutoRepeat) return;
    if (input.key === 'F11' || (input.alt && input.key === 'Enter')) {
      e.preventDefault();
      win.setFullScreen(!win.isFullScreen());
    } else if (input.key === 'F12' && !app.isPackaged && !probe) web.toggleDevTools();
  });
  if (probe) {
    web.setAudioMuted(true);
    web.once('render-process-gone', (_e, detail) => report({}, 'Renderer exited: ' + detail.reason));
  } else win.setProgressBar(0.1);
  await win.loadURL(origin + 'index.html' + (probe ? '?probe=1' : ''));
  if (!probe) { win.setProgressBar(-1); return; }
  const checks = await web.executeJavaScript(`(async () => {
    const deadline = Date.now() + 30000;
    while (typeof window.cold?.selfCheck !== 'function') {
      if (Date.now() >= deadline) throw new Error('window.cold.selfCheck unavailable after 30 seconds');
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    return await window.cold.selfCheck();
  })()`);
  report(checks);
}

if (probe) setTimeout(() => report({}, 'Probe timed out after 90 seconds'), 90000);
app.whenReady().then(boot).catch(error => {
  if (probe) return report({}, error);
  dialog.showErrorBox('Cold Return could not start', String(error));
  app.quit();
});
app.on('window-all-closed', () => {
  if (probe) report({}, 'Window closed before probe completed');
  else app.quit();
});
