// Cold Return • live/space/sector.js (v0.55, claude)
// The war between stars: a cluster chart (2D canvas) of our system and its FTL neighbours, and a 3D view inside any
// neighbouring system: its star, its worlds and their moons, and the garrisons of both sides in orbit, built from the
// same modular ship designer and planet textures as the main chart. Drag to turn it. Read-only on the state.
import * as THREE from './vendor/three.module.min.js';
import { makePlanetTextures, makeGlowTexture } from './textures.js';
import { designFleet } from '../fleet/ships.js';
import { buildModularShip3D } from '../fleet/battle3d.js';

const TAU = Math.PI * 2;
const CYAN = '#5df4ff', ORANGE = '#ff9848';

export function drawCluster(cv, s, sel = 0) {
  const ctx = cv.getContext('2d'), W = cv.width, H = cv.height, cx = W / 2, cy = H / 2 + 6;
  ctx.fillStyle = '#040b16'; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 160; i++) { const a = Math.sin(i * 91.7 + s.seed) * 43758.5, b = Math.sin(i * 17.3 + s.seed) * 9134.1; ctx.fillStyle = 'rgba(200,225,255,' + (0.15 + (i % 5) * 0.08) + ')'; ctx.fillRect((a - Math.floor(a)) * W, (b - Math.floor(b)) * H, 1, 1); }
  const maxLy = Math.max(6, ...s.neighbors.map((n) => n.ly));
  const at = (nb) => { const r = 34 + (nb.ly / maxLy) * (Math.min(W, H) / 2 - 46); return [cx + Math.cos(nb.angle) * r, cy + Math.sin(nb.angle) * r * 0.78]; };
  // lanes: home to every neighbour, and between neighbours adjacent in bearing
  const sorted = [...s.neighbors].sort((a, b) => a.angle - b.angle);
  ctx.lineWidth = 1;
  for (const nb of s.neighbors) { const [x, y] = at(nb); ctx.strokeStyle = nb.garrison[0] && nb.garrison[1] ? '#ff6a5a' : '#2a5674'; ctx.setLineDash(nb.ly > 9 ? [4, 4] : []); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke(); }
  ctx.setLineDash([2, 5]); ctx.strokeStyle = '#1c3448';
  for (let k = 0; k < sorted.length; k++) { const [x1, y1] = at(sorted[k]), [x2, y2] = at(sorted[(k + 1) % sorted.length]); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
  ctx.setLineDash([]);
  // home
  ctx.fillStyle = s.stars[0]?.color || '#ffe09d'; ctx.beginPath(); ctx.arc(cx, cy, 7, 0, TAU); ctx.fill();
  ctx.font = '11px system-ui, sans-serif'; ctx.fillStyle = '#cfe8f6'; ctx.textAlign = 'center'; ctx.fillText(s.name, cx, cy + 20);
  s.neighbors.forEach((nb, k) => {
    const [x, y] = at(nb), col = nb.control === 0 ? CYAN : nb.control === 1 ? ORANGE : '#8aa4b8';
    ctx.fillStyle = nb.starColor; ctx.beginPath(); ctx.arc(x, y, 5.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = k === sel ? 2.5 : 1.2; ctx.beginPath(); ctx.arc(x, y, k === sel ? 13 : 10, 0, TAU); ctx.stroke();
    if (nb.garrison[0] && nb.garrison[1]) { ctx.strokeStyle = '#ff5a4a'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(x, y, 17, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
    ctx.fillStyle = '#dbeefa'; ctx.fillText(nb.name, x, y - 17);
    ctx.font = '10px system-ui, sans-serif';
    ctx.fillStyle = CYAN; ctx.fillText(nb.garrison[0] ? '▲' + nb.garrison[0] : '', x - 14, y + 24);
    ctx.fillStyle = ORANGE; ctx.fillText(nb.garrison[1] ? '▲' + nb.garrison[1] : '', x + 14, y + 24);
    ctx.fillStyle = '#7f9db2'; ctx.fillText(nb.ly + ' ly', x, y + 36); ctx.font = '11px system-ui, sans-serif';
  });
  ctx.textAlign = 'left'; ctx.fillStyle = '#7fa6bd'; ctx.font = '10px system-ui, sans-serif';
  ctx.fillText('CLUSTER • ' + (s.neighbors.length + 1) + ' SYSTEMS • dashed lanes need 2 cycles without a gate', 10, H - 10);
}

export function mount(container, s, k = 0) {
  const nb = s.neighbors[k];
  const W = container.clientWidth || 440, H = container.clientHeight || 300;
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'display:block;width:100%;height:100%;border-radius:5px;cursor:grab';
  container.appendChild(canvas);
  let renderer = null;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.setSize(W, H, false); renderer.setClearColor(0x030912, 1); } catch { renderer = null; }
  const disposables = [];
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, W / H, 0.1, 400);
  scene.add(new THREE.HemisphereLight(0x9cc4ff, 0x0a1220, 0.5));
  const starCol = new THREE.Color(nb.starColor || '#ffe09d');
  const light = new THREE.PointLight(starCol, 3.2, 200, 0.6); scene.add(light);
  const glow = makeGlowTexture(128, false); disposables.push(glow);
  const sMat = new THREE.SpriteMaterial({ map: glow, color: starCol, blending: THREE.AdditiveBlending, depthWrite: false }); disposables.push(sMat);
  const star = new THREE.Sprite(sMat); star.scale.setScalar(nb.starType === 'Blue giant' ? 11 : nb.starType === 'Red dwarf' ? 5 : 7.5); scene.add(star);
  const coreG = new THREE.SphereGeometry(1.1, 20, 14), coreM = new THREE.MeshBasicMaterial({ color: starCol }); disposables.push(coreG, coreM); scene.add(new THREE.Mesh(coreG, coreM));
  // starfield
  { const n = 500, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = Math.sin(i * 12.9 + k) * 43758.5, b = Math.sin(i * 78.2 + k) * 43758.5, th = (a - Math.floor(a)) * TAU, ph = Math.acos(2 * (b - Math.floor(b)) - 1); pos.set([Math.sin(ph) * Math.cos(th) * 150, Math.cos(ph) * 150, Math.sin(ph) * Math.sin(th) * 150], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const m = new THREE.PointsMaterial({ color: 0xcfe0ff, size: 1.2, sizeAttenuation: false }); disposables.push(g, m); scene.add(new THREE.Points(g, m)); }
  const worlds = [];
  nb.planets.forEach((p, j) => {
    const R = 6 + j * 4.2, tex = makePlanetTextures(p.kind, (s.seed ^ (k * 977 + j * 31)) >>> 0, -1); disposables.push(tex.map); if (tex.emissiveMap) disposables.push(tex.emissiveMap);
    const size = /Gas|Giant|Ringed|Jupiter/.test(p.kind) ? 1.35 : 0.7;
    const g = new THREE.SphereGeometry(size, 28, 18), m = new THREE.MeshStandardMaterial({ map: tex.map, emissiveMap: tex.emissiveMap, emissive: tex.emissiveMap ? new THREE.Color(0xffffff) : new THREE.Color(0), emissiveIntensity: 0.7, roughness: 0.8 });
    disposables.push(g, m);
    const mesh = new THREE.Mesh(g, m); scene.add(mesh);
    const ring = new THREE.RingGeometry(R - 0.03, R + 0.03, 96); ring.rotateX(-Math.PI / 2); const rm = new THREE.MeshBasicMaterial({ color: p.colony === 0 ? 0x2e9fb8 : p.colony === 1 ? 0xb8643a : 0x1e3448, side: THREE.DoubleSide, transparent: true, opacity: 0.7 }); disposables.push(ring, rm); scene.add(new THREE.Mesh(ring, rm));
    const moons = [];
    for (let q = 0; q < Math.min(4, p.moons || 0); q++) { const mg = new THREE.SphereGeometry(0.16 + (q % 2) * 0.06, 10, 8), mm = new THREE.MeshStandardMaterial({ color: 0xa8b4c4, roughness: 0.9 }); disposables.push(mg, mm); const mo = new THREE.Mesh(mg, mm); scene.add(mo); moons.push(mo); }
    worlds.push({ mesh, R, ph: j * 2.1 + k, moons, size, speed: 0.22 / Math.sqrt(R) });
  });
  // garrisons: each side's ships in a loose orbit near the outermost world it holds (or the gate point)
  const fleets = [];
  for (const side of [0, 1]) {
    const n = Math.min(8, nb.garrison[side] || 0);
    if (!n) continue;
    const fl = designFleet(s, side);
    for (let q = 0; q < n; q++) {
      const ship = buildModularShip3D(fl.classes[q % fl.classes.length], disposables);
      ship.scale.multiplyScalar(0.55);
      scene.add(ship);
      fleets.push({ ship, side, q, n });
    }
  }
  // a Warp Gate where its holder has built one: the lane home opens here
  let gate = null;
  if (nb.control >= 0 && (s.civs[nb.control].bases || []).includes('gate')) {
    const gg = new THREE.TorusGeometry(1.6, 0.12, 10, 40), gm = new THREE.MeshBasicMaterial({ color: nb.control ? 0xff9848 : 0x5df4ff });
    const cg = new THREE.CircleGeometry(1.45, 40), cm = new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.28, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    disposables.push(gg, gm, cg, cm);
    gate = new THREE.Group(); gate.add(new THREE.Mesh(gg, gm), new THREE.Mesh(cg, cm));
    const R = 6 + nb.planets.length * 4.2 + 2; gate.position.set(-R * 0.7, 1.2, R * 0.7); gate.lookAt(0, 0, 0); scene.add(gate);
  }
  // drag to turn
  let yaw = 0.6, pitch = 0.42, drag = null;
  const down = (e) => { drag = [e.clientX, e.clientY, yaw, pitch]; canvas.style.cursor = 'grabbing'; };
  const move = (e) => { if (!drag) return; yaw = drag[2] + (e.clientX - drag[0]) * 0.008; pitch = Math.max(-1.3, Math.min(1.3, drag[3] + (e.clientY - drag[1]) * 0.006)); };
  const up = () => { drag = null; canvas.style.cursor = 'grab'; };
  canvas.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up);
  const label = document.createElement('div');
  label.style.cssText = 'position:absolute;left:10px;top:8px;font:600 11px system-ui,sans-serif;color:#dff4ff;text-shadow:0 1px 2px #000;pointer-events:none';
  label.textContent = nb.name.toUpperCase() + ' • ' + nb.starType.toUpperCase() + ' • ' + nb.ly + ' LY';
  if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
  container.appendChild(label);
  let raf = 0, disposed = false; const t0 = performance.now();
  function tick(now) {
    if (disposed) return;
    const t = (now - t0) / 1000, dist = 6 + nb.planets.length * 4.2 + 10;
    if (!drag) yaw += 0.0016;
    camera.position.set(Math.cos(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, Math.sin(yaw) * Math.cos(pitch) * dist);
    camera.lookAt(0, 0, 0);
    for (const w of worlds) {
      const a = w.ph + t * w.speed; w.mesh.position.set(Math.cos(a) * w.R, 0, Math.sin(a) * w.R); w.mesh.rotation.y = t * 0.3;
      w.moons.forEach((m, q) => { const b = t * (1.2 + q * 0.4) + q * 1.7, r = w.size + 0.5 + q * 0.32; m.position.set(w.mesh.position.x + Math.cos(b) * r, Math.sin(b * 0.7) * 0.2, w.mesh.position.z + Math.sin(b) * r); });
    }
    const outer = worlds[worlds.length - 1];
    for (const f of fleets) {
      const host = nb.control === f.side && outer ? outer.mesh.position : new THREE.Vector3(f.side ? 9 : -9, 1.5, f.side ? -8 : 8);
      const a = t * (f.side ? -0.5 : 0.5) + (f.q / f.n) * TAU, r = 2.2 + (f.q % 3) * 0.5;
      f.ship.position.set(host.x + Math.cos(a) * r, host.y + Math.sin(a * 2) * 0.4 + (f.side ? 0.6 : -0.6), host.z + Math.sin(a) * r);
      f.ship.rotation.y = -a + (f.side ? Math.PI : 0);
    }
    if (gate) gate.children[1].material.opacity = 0.2 + Math.sin(t * 3) * 0.1;
    if (renderer) renderer.render(scene, camera);
    raf = requestAnimationFrame(tick);
  }
  raf = requestAnimationFrame(tick);
  return function cleanup() {
    if (disposed) return; disposed = true; cancelAnimationFrame(raf);
    canvas.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up);
    for (const d of disposables) d?.dispose?.();
    renderer?.dispose();
    canvas.remove(); label.remove();
  };
}

export function selfCheck() {
  return typeof mount === 'function' && typeof drawCluster === 'function';
}
