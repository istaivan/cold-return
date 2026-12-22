// tools/space/test.mjs — Contract, simulation integration, and lifecycle verification for live/space/view.js
import assert from 'node:assert/strict';
import { create, order, advance } from '../../live/src/sim.js';
import { mount } from '../../live/space/view.js';
import { makePlanetTextures, makeRingTexture, makeGlowTexture } from '../../live/space/textures.js';

console.log('1) Verifying procedural texture generators...');
for (const kind of ['Ice', 'Ocean', 'Volcanic', 'Cloud', 'Gas', 'Ringed', 'Basalt', 'Iron']) {
  const { map, emissiveMap } = makePlanetTextures(kind, 42, kind === 'Ice' ? 0 : kind === 'Volcanic' ? 1 : -1);
  assert.ok(map && map.image && map.image.width === 256 && map.image.height === 128, `${kind} texture 256x128`);
  if (kind === 'Volcanic' || kind === 'Ice') assert.ok(emissiveMap, `${kind} emissive map generated`);
}
const ringTex = makeRingTexture(7);
assert.ok(ringTex && ringTex.image.width === 256, 'ring texture generated');
const glowTex = makeGlowTexture(128, true);
assert.ok(glowTex && glowTex.image.width === 128, 'flare texture generated');

console.log('2) Building live/src/sim.js campaign states (including comets, mines, fleets)...');
const s1 = create(171);
order(s1, 'launch', 0, 0);
order(s1, 'mine', 0, 0);
advance(s1, Math.floor(s1.first * 0.45), true);
s1.civs[0].ships = 6;
s1.civs[1].ships = 5;
s1.civs[1].mines = 3;
assert.ok(s1.flight.length >= 1, 'at least one comet in flight');

const s2 = create(9021); // second seed for system-switch rebuild test
order(s2, 'launch', 2, 0);
advance(s2, Math.floor(s2.first * 0.3), true);

console.log('3) Verifying mount(container) -> { render, dispose, selfCheck } lifecycle & HUD labels...');
const textsDrawn = [];
let strokeOps = 0;

function makeMockEl(tag) {
  const listeners = new Map();
  return {
    tagName: tag.toUpperCase(),
    style: {},
    listeners,
    childNodes: [],
    parentNode: null,
    clientWidth: 900,
    clientHeight: 500,
    width: 0,
    height: 0,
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
        font: '',
        save() {},
        restore() {},
        setTransform() {},
        clearRect() {},
        fillRect() {},
        strokeRect() { strokeOps++; },
        beginPath() {},
        moveTo() {},
        lineTo() {},
        arc() {},
        fill() {},
        stroke() { strokeOps++; },
        fillText(txt, x, y) { textsDrawn.push({ txt: String(txt), x, y }); },
      };
    },
  };
}

const mockDoc = {
  defaultView: { devicePixelRatio: 1, __SPACE_MOCK_DOM__: true },
  createElement(tag) { return makeMockEl(tag); },
};
const container = makeMockEl('div');
container.ownerDocument = mockDoc;

const view = mount(container);
const mountedRoot = container.childNodes[0];
assert.equal(typeof view.render, 'function', 'render() exported');
assert.equal(typeof view.dispose, 'function', 'dispose() exported');
assert.equal(typeof view.selfCheck, 'function', 'selfCheck() exported');
assert.equal(view.selfCheck(), true, 'selfCheck() green before render');

// Render across tilt range 0.2..0.75 + pointer drag + wheel zoom
view.render(s1, 1000, 0.25);
for (const fn of mountedRoot.listeners.get('pointerdown') || []) fn({ button: 0, pointerId: 1, clientX: 400, clientY: 250 });
for (const fn of mountedRoot.listeners.get('pointermove') || []) fn({ pointerId: 1, clientX: 460, clientY: 280 });
for (const fn of mountedRoot.listeners.get('pointerup') || []) fn({ pointerId: 1 });
for (const fn of mountedRoot.listeners.get('wheel') || []) fn({ deltaY: -120, preventDefault() {} });
view.render(s1, 2500, 0.65);

assert.equal(view.selfCheck(), true, 'selfCheck() green after render');
assert.ok(textsDrawn.some((t) => t.txt.startsWith('HOME /')), 'HOME cyan label drawn');
assert.ok(textsDrawn.some((t) => t.txt.startsWith('RIVAL /')), 'RIVAL orange label drawn');
assert.ok(textsDrawn.some((t) => t.txt.endsWith(' y')), 'comet ETA label drawn');
assert.ok(textsDrawn.some((t) => t.txt === 'KUIPER BELT' || t.txt === 'ORE BELT'), 'belt label drawn');
assert.ok(strokeOps > 0, 'leader lines and callout frames drawn');

// Switch to a brand new seed synchronously
view.render(s2, 3200, 0.45);
assert.equal(view.selfCheck(), true, 'selfCheck() green after system seed switch');

// Dispose idempotently and verify clean teardown
view.dispose();
view.dispose();
assert.equal(view.selfCheck(), false, 'selfCheck() false after dispose');
assert.equal(container.childNodes.length, 0, 'DOM cleaned up');
for (const [type, set] of mountedRoot.listeners.entries()) {
  assert.equal(set.size, 0, `listener ${type} removed on dispose`);
}

console.log(`SPACE CHECK OK: ${textsDrawn.length} HUD telemetry draws, multi-seed rebuild, drag/zoom, and cleanup verified.`);
