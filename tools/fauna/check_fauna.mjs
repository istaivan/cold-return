// tools/fauna/check_fauna.mjs — Headless ES-module contract & geometry verification for live/fauna/view.js
import assert from 'node:assert/strict';
import { mount, selfCheck, lore } from '../../live/fauna/view.js';
import { buildCreatureMesh } from '../../live/fauna/geometry.js';
import { projectMeshCpu } from '../../live/fauna/render3d.js';

const KINDS = ['ice', 'ocean', 'volcanic', 'cloud'];

console.log('1) Checking ES exports...');
assert.equal(typeof mount, 'function', 'mount must be a function');
assert.equal(typeof selfCheck, 'function', 'selfCheck must be a function');
assert.equal(typeof lore, 'function', 'lore must be a function');

console.log('2) Running view.selfCheck()...');
assert.equal(selfCheck(), true, 'view.selfCheck() must return true');

console.log('3) Verifying lore(kind) <= 160 chars & uniqueness...');
const names = new Set();
for (const k of KINDS) {
  const entry = lore(k);
  assert.equal(typeof entry.name, 'string');
  assert.equal(typeof entry.description, 'string');
  assert.ok(entry.name.trim().length > 0, `${k} name non-empty`);
  assert.ok(entry.description.trim().length > 0, `${k} description non-empty`);
  assert.ok(entry.description.length <= 160, `${k} description <= 160 chars (got ${entry.description.length})`);
  names.add(entry.name);
  console.log(`   [${k}] ${entry.name} (${entry.description.length}/160): ${entry.description}`);
}
assert.equal(names.size, 4, 'all 4 kinds must have distinct names');

console.log('4) Verifying 3D meshes, determinism, Uint16 index headroom, and CPU projection...');
for (const k of KINDS) {
  for (const enemy of [false, true]) {
    let prevTris = 0;
    for (const mutations of [0, 3, 6, 10]) {
      const a = buildCreatureMesh({ seed: 1337, kind: k, mutations, enemy });
      const b = buildCreatureMesh({ seed: 1337, kind: k, mutations, enemy });
      assert.equal(a.mesh.vertexCount, b.mesh.vertexCount, 'deterministic vertexCount');
      assert.equal(a.mesh.triCount, b.mesh.triCount, 'deterministic triCount');
      assert.ok(a.mesh.vertexCount < 65535, `${k} m=${mutations} vertexCount (${a.mesh.vertexCount}) must fit Uint16`);
      assert.ok(a.mesh.triCount >= 200, `${k} m=${mutations} detailed mesh (${a.mesh.triCount} tris)`);
      if (mutations > 0) {
        assert.ok(a.mesh.triCount >= prevTris, 'mutations should not shrink mesh');
      }
      prevTris = a.mesh.triCount;
      const proj = projectMeshCpu(a, 540, 390, 0.7, 0.28, 1.2);
      assert.ok(proj.tris.length >= 60, `${k} m=${mutations} visible lit tris (${proj.tris.length})`);
    }
  }
  const s = buildCreatureMesh({ seed: 1337, kind: k, mutations: 6, enemy: false });
  console.log(`   [${k} m=6] verts=${s.mesh.vertexCount}, tris=${s.mesh.triCount}`);
}

console.log('5) Verifying mount() DOM lifecycle, pointer drag, zero text over art, and cleanup...');
let drawOps = 0;
let rafCbs = [];
const listeners = new Map();

function makeMockEl(tag) {
  const el = {
    tagName: tag.toUpperCase(),
    style: {},
    attrs: {},
    childNodes: [],
    parentNode: null,
    clientWidth: tag === 'div' ? 540 : 0,
    clientHeight: tag === 'div' ? 390 : 0,
    width: 0,
    height: 0,
    textContent: '',
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return this.attrs[k]; },
    appendChild(child) { child.parentNode = this; this.childNodes.push(child); return child; },
    removeChild(child) {
      const i = this.childNodes.indexOf(child);
      if (i >= 0) { this.childNodes.splice(i, 1); child.parentNode = null; }
      return child;
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      if (listeners.has(type)) listeners.get(type).delete(fn);
    },
    getContext(kind) {
      if (kind !== '2d') return null;
      return {
        fillStyle: '',
        strokeStyle: '',
        lineWidth: 1,
        lineJoin: 'round',
        fillRect() { drawOps++; },
        createRadialGradient() { return { addColorStop() {} }; },
        beginPath() {},
        moveTo() {},
        lineTo() {},
        arc() {},
        closePath() {},
        fill() { drawOps++; },
        stroke() {},
      };
    },
  };
  return el;
}

const mockWin = {
  devicePixelRatio: 1,
  requestAnimationFrame(cb) { rafCbs.push(cb); return rafCbs.length; },
  cancelAnimationFrame() {},
};
const mockDoc = {
  defaultView: mockWin,
  createElement(tag) { return makeMockEl(tag); },
};
const container = makeMockEl('div');
container.ownerDocument = mockDoc;

const cleanup = mount(container, { seed: 42, kind: 'ocean', mutations: 4, enemy: true });
assert.equal(typeof cleanup, 'function');
assert.equal(container.childNodes.length, 1, 'host mounted');
assert.equal(container.childNodes[0].textContent, '', 'no text over art');
assert.equal(container.childNodes[0].childNodes[0].width, 540);
assert.equal(container.childNodes[0].childNodes[0].height, 390);
assert.ok(drawOps > 50, `initial frame drew (${drawOps} ops)`);

// Simulate pointer drag + animation step
for (const fn of listeners.get('pointerdown') || []) fn({ button: 0, pointerId: 1, clientX: 100, clientY: 100 });
for (const fn of listeners.get('pointermove') || []) fn({ pointerId: 1, clientX: 180, clientY: 130 });
for (const fn of listeners.get('pointerup') || []) fn({ pointerId: 1 });
const beforeRaf = drawOps;
if (rafCbs.length) rafCbs[0](16.7);
assert.ok(drawOps > beforeRaf, 'RAF frame rendered');

cleanup();
cleanup(); // idempotent
assert.equal(container.childNodes.length, 0, 'container cleaned up');
for (const [type, set] of listeners.entries()) {
  assert.equal(set.size, 0, `listener ${type} removed on cleanup`);
}

console.log('FAUNA CHECK OK: all contract, geometry, lore, and lifecycle assertions passed.');
