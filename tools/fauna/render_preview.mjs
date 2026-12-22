// tools/fauna/render_preview.mjs — Pure-Node PNG contact sheet renderer for visual QA of live/fauna/
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { buildCreatureMesh } from '../../live/fauna/geometry.js';
import { projectMeshCpu } from '../../live/fauna/render3d.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PW = 540, PH = 390;
const W = PW * 2, H = PH * 2;
const rgba = new Uint8Array(W * H * 4);

function setPixel(x, y, r, g, b) {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const o = (y * W + x) * 4;
  rgba[o] = r; rgba[o + 1] = g; rgba[o + 2] = b; rgba[o + 3] = 255;
}

function blendPixel(x, y, r, g, b, a) {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const o = (y * W + x) * 4;
  rgba[o] = Math.min(255, Math.round(rgba[o] * (1 - a) + r * a));
  rgba[o + 1] = Math.min(255, Math.round(rgba[o + 1] * (1 - a) + g * a));
  rgba[o + 2] = Math.min(255, Math.round(rgba[o + 2] * (1 - a) + b * a));
  rgba[o + 3] = 255;
}

function rasterizeTri(ox, oy, tr) {
  const minX = Math.max(0, Math.floor(Math.min(tr.x0, tr.x1, tr.x2)));
  const maxX = Math.min(PW - 1, Math.ceil(Math.max(tr.x0, tr.x1, tr.x2)));
  const minY = Math.max(0, Math.floor(Math.min(tr.y0, tr.y1, tr.y2)));
  const maxY = Math.min(PH - 1, Math.ceil(Math.max(tr.y0, tr.y1, tr.y2)));
  const area = (tr.x1 - tr.x0) * (tr.y2 - tr.y0) - (tr.y1 - tr.y0) * (tr.x2 - tr.x0);
  if (Math.abs(area) < 1e-4) return;
  const inv = 1 / area;
  for (let y = minY; y <= maxY; y++) {
    const py = y + 0.5;
    for (let x = minX; x <= maxX; x++) {
      const px = x + 0.5;
      const w0 = ((tr.x1 - px) * (tr.y2 - py) - (tr.y1 - py) * (tr.x2 - px)) * inv;
      const w1 = ((tr.x2 - px) * (tr.y0 - py) - (tr.y2 - py) * (tr.x0 - px)) * inv;
      const w2 = 1 - w0 - w1;
      if (w0 >= -0.002 && w1 >= -0.002 && w2 >= -0.002) {
        setPixel(ox + x, oy + y, tr.r, tr.g, tr.b);
      }
    }
  }
}

function renderPanel(colIdx, rowIdx, spec, yaw, pitch) {
  const ox = colIdx * PW, oy = rowIdx * PH;
  const asset = buildCreatureMesh(spec);
  const acc = asset.accent.primary;

  // Midnight #081629 + soft radial halo
  for (let y = 0; y < PH; y++) {
    const ny = (y / PH - 0.5);
    for (let x = 0; x < PW; x++) {
      const nx = (x / PW - 0.5) * 1.38;
      const d = Math.hypot(nx, ny);
      const vig = Math.max(0, Math.min(1, (0.95 - d) / 0.9));
      const halo = Math.exp(-d * d * 7.2) * 0.22;
      const r = Math.min(255, Math.round((8 / 255 * (1 - vig * 0.75) + 0.055 * vig * 0.75 + acc[0] * halo) * 255));
      const g = Math.min(255, Math.round((22 / 255 * (1 - vig * 0.75) + 0.145 * vig * 0.75 + acc[1] * halo) * 255));
      const b = Math.min(255, Math.round((41 / 255 * (1 - vig * 0.75) + 0.265 * vig * 0.75 + acc[2] * halo) * 255));
      setPixel(ox + x, oy + y, r, g, b);
    }
  }

  const { tris, rot, camDist, scaleX, scaleY, halfW, halfH } = projectMeshCpu(asset, PW, PH, yaw, pitch, 1.1);
  for (const tr of tris) rasterizeTri(ox, oy, tr);

  // Foreground motes
  const { particles, accent } = asset;
  for (let i = 0; i < particles.count; i++) {
    const px0 = particles.positions[i * 3], py0 = particles.positions[i * 3 + 1], pz0 = particles.positions[i * 3 + 2];
    const rx = rot[0] * px0 + rot[3] * py0 + rot[6] * pz0;
    const ry = rot[1] * px0 + rot[4] * py0 + rot[7] * pz0;
    const rz = rot[2] * px0 + rot[5] * py0 + rot[8] * pz0 - camDist;
    const invZ = 1 / Math.max(0.4, -rz);
    const sx = Math.round(halfW + rx * scaleX * invZ);
    const sy = Math.round(halfH - ry * scaleY * invZ);
    const rad = Math.max(1, Math.round(particles.phases[i * 3 + 2] * 1.3 * invZ));
    for (let dy = -rad; dy <= rad; dy++) {
      for (let dx = -rad; dx <= rad; dx++) {
        const dd = Math.hypot(dx, dy) / Math.max(1, rad);
        if (dd <= 1 && sx + dx >= 0 && sx + dx < PW && sy + dy >= 0 && sy + dy < PH) {
          blendPixel(ox + sx + dx, oy + sy + dy, accent.secondary[0] * 255, accent.secondary[1] * 255, accent.secondary[2] * 255, (1 - dd) * 0.6);
        }
      }
    }
  }
}

renderPanel(0, 0, { seed: 101, kind: 'ice', mutations: 0, enemy: false }, 0.55, 0.22);
renderPanel(1, 0, { seed: 202, kind: 'ocean', mutations: 3, enemy: false }, 0.45, 0.25);
renderPanel(0, 1, { seed: 303, kind: 'volcanic', mutations: 4, enemy: true }, 0.72, 0.28);
renderPanel(1, 1, { seed: 404, kind: 'cloud', mutations: 6, enemy: true }, 0.62, 0.24);

// Minimal PNG writer
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const b = Buffer.alloc(12 + data.length);
  b.writeUInt32BE(data.length, 0);
  b.write(type, 4, 4, 'ascii');
  data.copy(b, 8);
  b.writeUInt32BE(crc32(b.subarray(4, 8 + data.length)), 8 + data.length);
  return b;
}
const raw = Buffer.alloc(H * (1 + W * 4));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 4)] = 0;
  Buffer.from(rgba.buffer, y * W * 4, W * 4).copy(raw, y * (1 + W * 4) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 6;
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr),
  chunk('IDAT', zlib.deflateSync(raw)),
  chunk('IEND', Buffer.alloc(0)),
]);
const outPath = path.join(HERE, 'preview_grid.png');
fs.writeFileSync(outPath, png);
console.log('Wrote visual QA contact sheet:', outPath, `(${png.length} bytes)`);
