// serve.mjs — a tiny static server for live/ with this game's MIME types. node tools/serve.mjs [port]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'live');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.wasm': 'application/wasm', '.opus': 'audio/ogg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.png': 'image/png', '.css': 'text/css', '.txt': 'text/plain; charset=utf-8',
  '.mid': 'audio/midi', '.mod': 'audio/x-mod', '.jhf': 'text/plain; charset=latin1', '.b93': 'text/plain; charset=utf-8', '.taf': 'text/plain',
  '.lsys': 'text/plain', '.xml': 'application/xml', '.grb': 'application/octet-stream', '.md': 'text/markdown', '.svg': 'image/svg+xml' };

export function serve(port = 0, root = ROOT) {
  const srv = http.createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html';
    const file = path.resolve(root, rel);
    if (!file.startsWith(root+path.sep)) { res.writeHead(403); res.end(); return; }
    fs.readFile(file, (err, buf) => {
      if (err) { res.writeHead(404); res.end('404 ' + rel); return; }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(buf);
    });
  });
  return new Promise((resolve) => srv.listen(port, '127.0.0.1', () => resolve(srv)));
}

if (process.argv[1] && process.argv[1].endsWith('serve.mjs')) {
  const s = await serve(+process.argv[2] || 8123);
  console.log('serving live/ at http://127.0.0.1:' + s.address().port + '/');
}
