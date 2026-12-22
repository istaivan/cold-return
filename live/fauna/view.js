// Cold Return • live/fauna/view.js
// Interactive 3D exobiology species viewer.
// Exports:
//   mount(container, spec) -> cleanup function
//   selfCheck()            -> boolean
//   lore(kind)             -> { name: string, description: string }

import { lore, KINDS } from './lore.js';
import { buildCreatureMesh } from './geometry.js';
import { createWebGLRenderer, createCpu2DRenderer, projectMeshCpu } from './render3d.js';

export { lore };

const DEFAULT_W = 540;
const DEFAULT_H = 390;

/**
 * Mounts an interactive, auto-rotating, pointer-draggable 3D organism viewer
 * inside `container` (default 540x390 CSS px, #081629 midnight backdrop, no text over art).
 * Returns an idempotent cleanup() function.
 */
export function mount(container, spec = {}) {
  if (!container || typeof container.appendChild !== 'function') {
    throw new Error('fauna/view.js mount() requires a valid DOM container element');
  }

  const asset = buildCreatureMesh(spec);
  const doc = container.ownerDocument || (typeof document !== 'undefined' ? document : null);
  if (!doc || typeof doc.createElement !== 'function') {
    throw new Error('fauna/view.js mount() requires a DOM document');
  }

  const host = doc.createElement('div');
  host.style.position = 'relative';
  host.style.width = container.clientWidth > 0 ? '100%' : `${DEFAULT_W}px`;
  host.style.height = container.clientHeight > 0 ? '100%' : `${DEFAULT_H}px`;
  host.style.maxWidth = '100%';
  host.style.background = '#081629';
  host.style.overflow = 'hidden';
  host.style.userSelect = 'none';
  host.style.touchAction = 'none';
  host.style.cursor = 'grab';
  host.setAttribute('data-fauna-kind', asset.spec.kind);
  host.setAttribute('data-fauna-enemy', asset.spec.enemy ? '1' : '0');

  const canvas = doc.createElement('canvas');
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.background = '#081629';
  host.appendChild(canvas);
  container.appendChild(host);

  let dpr = 1;
  let pxW = DEFAULT_W;
  let pxH = DEFAULT_H;

  function syncSize() {
    const win = doc.defaultView || (typeof window !== 'undefined' ? window : null);
    dpr = Math.min(2, Math.max(1, (win && win.devicePixelRatio) || 1));
    const cssW = Math.max(1, Math.round(host.clientWidth || container.clientWidth || DEFAULT_W));
    const cssH = Math.max(1, Math.round(host.clientHeight || container.clientHeight || DEFAULT_H));
    const nw = Math.round(cssW * dpr);
    const nh = Math.round(cssH * dpr);
    if (canvas.width !== nw || canvas.height !== nh) {
      canvas.width = nw;
      canvas.height = nh;
    }
    pxW = nw;
    pxH = nh;
  }
  syncSize();

  const renderer = spec && spec.forceCpu
    ? createCpu2DRenderer(canvas, asset)
    : (createWebGLRenderer(canvas, asset) || createCpu2DRenderer(canvas, asset));

  host.setAttribute('data-fauna-backend', renderer ? renderer.backend : 'none');

  // Camera & interaction state
  let yaw = ((asset.spec.seed % 360) * Math.PI) / 180;
  let pitch = 0.24;
  let velYaw = 0;
  let velPitch = 0;
  let dragging = false;
  let activePointer = null;
  let lastX = 0;
  let lastY = 0;
  let disposed = false;
  let rafId = 0;
  let startMs = 0;
  let prevMs = 0;

  const clampPitch = (p) => Math.max(-1.15, Math.min(1.15, p));

  const onPointerDown = (ev) => {
    if (ev.button !== undefined && ev.button !== 0) return;
    dragging = true;
    activePointer = ev.pointerId ?? null;
    lastX = ev.clientX;
    lastY = ev.clientY;
    velYaw = 0;
    velPitch = 0;
    host.style.cursor = 'grabbing';
    if (activePointer !== null && typeof canvas.setPointerCapture === 'function') {
      try { canvas.setPointerCapture(activePointer); } catch (_) {}
    }
  };

  const onPointerMove = (ev) => {
    if (!dragging) return;
    if (activePointer !== null && ev.pointerId !== undefined && ev.pointerId !== activePointer) return;
    const dx = ev.clientX - lastX;
    const dy = ev.clientY - lastY;
    lastX = ev.clientX;
    lastY = ev.clientY;
    const dyaw = dx * 0.0085;
    const dpitch = dy * 0.0075;
    yaw += dyaw;
    pitch = clampPitch(pitch + dpitch);
    velYaw = dyaw * 0.65;
    velPitch = dpitch * 0.65;
  };

  const onPointerUp = (ev) => {
    if (!dragging) return;
    if (activePointer !== null && ev.pointerId !== undefined && ev.pointerId !== activePointer) return;
    dragging = false;
    host.style.cursor = 'grab';
    if (activePointer !== null && typeof canvas.releasePointerCapture === 'function') {
      try { canvas.releasePointerCapture(activePointer); } catch (_) {}
    }
    activePointer = null;
  };

  const onContextLost = (ev) => {
    if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('webglcontextlost', onContextLost);

  const win = doc.defaultView || (typeof window !== 'undefined' ? window : null);
  let ro = null;
  if (typeof ResizeObserver === 'function') {
    ro = new ResizeObserver(() => syncSize());
    ro.observe(host);
  }

  function frame(now) {
    if (disposed) return;
    if (!startMs) { startMs = now; prevMs = now; }
    const dt = Math.min(0.05, Math.max(0, (now - prevMs) * 0.001));
    prevMs = now;
    const elapsed = (now - startMs) * 0.001;

    if (!dragging) {
      yaw += 0.36 * dt + velYaw;
      pitch = clampPitch(pitch + velPitch + Math.sin(elapsed * 0.65) * 0.04 * dt);
      velYaw *= 0.92;
      velPitch *= 0.92;
    }

    if (renderer) {
      renderer.render(pxW, pxH, dpr, yaw, pitch, elapsed);
    }

    if (win && typeof win.requestAnimationFrame === 'function') {
      rafId = win.requestAnimationFrame(frame);
    }
  }

  // Render initial frame synchronously so probes/screenshots never catch a blank canvas
  if (renderer) {
    renderer.render(pxW, pxH, dpr, yaw, pitch, 0);
  }
  if (win && typeof win.requestAnimationFrame === 'function') {
    rafId = win.requestAnimationFrame(frame);
  }

  return function cleanup() {
    if (disposed) return;
    disposed = true;
    if (rafId && win && typeof win.cancelAnimationFrame === 'function') {
      win.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (ro) {
      ro.disconnect();
      ro = null;
    }
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('pointercancel', onPointerUp);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    if (renderer && typeof renderer.destroy === 'function') {
      renderer.destroy();
    }
    if (host.parentNode === container) {
      container.removeChild(host);
    }
  };
}

/**
 * Self-contained verification of lore, procedural 3D meshes, determinism,
 * mutation scaling, CPU 3D projection/lighting, and DOM mount/cleanup.
 * Returns true iff all checks pass.
 */
export function selfCheck() {
  try {
    // 1. Lore contract: all 4 kinds distinct, non-empty, <= 160 chars
    const seenNames = new Set();
    for (const k of KINDS) {
      const info = lore(k);
      if (!info || typeof info.name !== 'string' || !info.name.trim()) return false;
      if (typeof info.description !== 'string' || !info.description.trim()) return false;
      if (info.description.length > 160) return false;
      seenNames.add(info.name);
    }
    if (seenNames.size !== KINDS.length) return false;
    const fb = lore('unknown-kind');
    if (!fb || !fb.name || !fb.description || fb.description.length > 160) return false;

    // 2. Geometry & determinism & mutation growth across all 4 kinds
    for (const k of KINDS) {
      const a = buildCreatureMesh({ seed: 77, kind: k, mutations: 0, enemy: false });
      const b = buildCreatureMesh({ seed: 77, kind: k, mutations: 0, enemy: false });
      const m = buildCreatureMesh({ seed: 77, kind: k, mutations: 5, enemy: true });
      if (a.mesh.triCount < 150) return false;
      if (a.mesh.vertexCount !== b.mesh.vertexCount) return false;
      if (a.mesh.positions[0] !== b.mesh.positions[0]) return false;
      if (m.mesh.triCount <= a.mesh.triCount) return false;
      for (let i = 0; i < a.mesh.positions.length; i++) {
        if (!Number.isFinite(a.mesh.positions[i])) return false;
      }
      // 3. CPU 3D projection & shading produces lit visible triangles
      const proj = projectMeshCpu(m, DEFAULT_W, DEFAULT_H, 0.5, 0.25, 1.0);
      if (!proj.tris || proj.tris.length < 40) return false;
      const lit = proj.tris.some((tr) => tr.r > 30 || tr.g > 50 || tr.b > 70);
      if (!lit) return false;
    }

    // 4. Live DOM mount + cleanup test when running in a browser/Electron context
    if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
      const box = document.createElement('div');
      const stop = mount(box, { seed: 42, kind: 'ice', mutations: 3, enemy: false });
      if (typeof stop !== 'function') return false;
      const canvas = box.querySelector('canvas');
      if (!canvas || canvas.width < DEFAULT_W || canvas.height < DEFAULT_H) {
        stop();
        return false;
      }
      if (box.textContent && box.textContent.trim().length > 0) {
        stop();
        return false; // no text over art
      }
      stop();
      stop(); // idempotent cleanup
      if (box.childNodes.length !== 0) return false;
    }

    return true;
  } catch (_) {
    return false;
  }
}
