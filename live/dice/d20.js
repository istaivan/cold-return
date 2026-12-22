// Cold Return • live/dice/d20.js
// Photorealistic procedural Three.js 3D Icosahedron D20 Serendipity Roller.
// 8 material families × 12 colorways × 8 surface textures × 6 ink finishes × 4 edge styles = 18,432+ original styles
// (including a rare ~6% "Bland Matte Utility Plastic" D20). Zero external textures, zero infringement.

import * as THREE from '../space/vendor/three.module.min.js';
import { pickCustomFont, drawCustomText, FONT_STYLE_SPACE, selfCheck as fontSelfCheck } from './fonts.js';
export { pickCustomFont, drawCustomText, FONT_STYLE_SPACE };

const MATERIALS = [
  { id: 'tungsten',  label: 'Brushed Tungsten Steel', metal: 0.94, rough: 0.24, clear: 0.2, trans: 0.0 },
  { id: 'brass',     label: 'Antique Forged Brass',   metal: 0.90, rough: 0.32, clear: 0.1, trans: 0.0 },
  { id: 'copper',    label: 'Hammered Copper-Bronze', metal: 0.88, rough: 0.36, clear: 0.15, trans: 0.0 },
  { id: 'titanium',  label: 'Anodized Titanium',      metal: 0.92, rough: 0.18, clear: 0.6, trans: 0.0 },
  { id: 'galaxy',    label: 'Liquid-Core Nebula Resin', metal: 0.12, rough: 0.12, clear: 0.95, trans: 0.18 },
  { id: 'seaglass',  label: 'Frosted Sea-Glass Acrylic', metal: 0.06, rough: 0.38, clear: 0.4, trans: 0.24 },
  { id: 'borealis',  label: 'Borealis Pearl Swirl',   metal: 0.24, rough: 0.16, clear: 0.9, trans: 0.10 },
  { id: 'crackle',   label: 'Ember-Vein Resin',       metal: 0.15, rough: 0.18, clear: 0.85, trans: 0.08 },
];

const COLORWAYS = [
  { name: 'Abyssal Cobalt',  a: '#102b52', b: '#3296d8' },
  { name: 'Void Obsidian',   a: '#151822', b: '#4c5870' },
  { name: 'Glacier Quartz',  a: '#386e96', b: '#b4f4ff' },
  { name: 'Caldera Ember',   a: '#3c1614', b: '#e8682c' },
  { name: 'Sovereign Gold',  a: '#6b4d16', b: '#f2c85c' },
  { name: 'Nebula Violet',   a: '#2c184c', b: '#8e54e8' },
  { name: 'Verdigris Patina',a: '#1b4744', b: '#52c8b0' },
  { name: 'Crimson Garnet',  a: '#4e1022', b: '#d8425e' },
  { name: 'Gunmetal Slate',  a: '#242b36', b: '#78889e' },
  { name: 'Starlight Ivory', a: '#7a8899', b: '#e8f0fa' },
  { name: 'Tarnished Bronze',a: '#4a301c', b: '#b87a42' },
  { name: 'Aurora Teal',     a: '#0c3a4a', b: '#40f0d8' },
];

const PATTERNS = ['swirl', 'hammered', 'speckle', 'vein', 'brushed', 'layered', 'fleck', 'marble'];
const INKS = [
  { name: 'Gilded Gold Ink',    hex: '#ffe078' },
  { name: 'Cryo Cyan Ink',      hex: '#7cf6ff' },
  { name: 'Molten Copper Ink',  hex: '#ff904c' },
  { name: 'Mirror Silver Ink',  hex: '#f2f7ff' },
  { name: 'Bone Ivory Ink',     hex: '#fff4d8' },
  { name: 'Crimson Enamel Ink', hex: '#ff5268' },
];
const EDGES = ['Sharp Precision', 'Beveled Artisan', 'Tumbled Vintage', 'Fluted Chamfer'];

export const D20_STYLE_SPACE = MATERIALS.length * COLORWAYS.length * PATTERNS.length * INKS.length * EDGES.length;

function rngFor(seed) {
  let x = ((seed | 0) ^ 0x51a7f9) >>> 0;
  return () => { x = (Math.imul(1664525, x) + 1013904223) >>> 0; return x / 4294967296; };
}

/**
 * Deterministically picks one of 18,432+ procedural D20 styles (with ~6% chance of a rare Bland Utility Plastic D20!).
 */
export function pickStyle(seed) {
  const r = rngFor(seed);
  if (r() < 0.06) {
    const blandColors = [
      { name: 'Beige', a: '#bfb49b', b: '#b5aa91', ink: '#262626' },
      { name: 'Plain Gray', a: '#8c929a', b: '#828890', ink: '#181a1f' },
      { name: 'Basic Red', a: '#a82a2a', b: '#9e2424', ink: '#f2f2f2' },
      { name: 'Standard Blue', a: '#264d8c', b: '#224480', ink: '#f2f2f2' },
    ];
    const bc = blandColors[Math.floor(r() * blandColors.length)];
    return {
      bland: true,
      title: `Bland ${bc.name} Utility Plastic D20`,
      subtitle: 'Rare Bargain-Bin Opaque Poly • Basic Painted Numerals',
      metal: 0.02,
      rough: 0.72,
      a: bc.a,
      b: bc.b,
      ink: bc.ink,
      pattern: 'solid',
      edge: 'Molded Utility',
      font: pickCustomFont(seed ^ 0x319),
    };
  }
  const mat = MATERIALS[Math.floor(r() * MATERIALS.length)];
  const col = COLORWAYS[Math.floor(r() * COLORWAYS.length)];
  const pattern = PATTERNS[Math.floor(r() * PATTERNS.length)];
  const ink = INKS[Math.floor(r() * INKS.length)];
  const edge = EDGES[Math.floor(r() * EDGES.length)];
  const font = pickCustomFont(seed ^ 0x91e7);
  return {
    bland: false,
    title: `${col.name} ${mat.label}`,
    subtitle: `${edge} • ${pattern} finish • ${ink.name}`,
    metal: mat.metal,
    rough: mat.rough,
    a: col.a,
    b: col.b,
    ink: ink.hex,
    pattern,
    edge,
    font,
  };
}

/**
 * Converts a rolled D20 face (1..20) to Technological Serendipity (0.00..1.00).
 * Natural 1 = 0.00 (pure comet purists), Natural 20 = 1.00 (Warp Continuum).
 */
export function d20ToSerendipity(roll) {
  const n = Math.max(1, Math.min(20, Math.round(roll)));
  if (n === 1) return 0.00;
  if (n === 20) return 1.00;
  return Math.round(((n - 1) / 19) * 100) / 100;
}

export function serendipityToD20(seren) {
  const pct = Math.max(0, Math.min(100, Math.round((Number(seren) || 0) * 100)));
  if (pct === 0) return 1;
  if (pct >= 100) return 20;
  return Math.max(1, Math.min(20, Math.floor(pct / 5) + (pct % 5 === 0 ? 0 : 1)));
}

/**
 * Decomposes a session serendipity (0.00..1.00) into { pct, d20Face, d4Face, basePct }.
 * Clean multiples of 5% use D20 only (d4Face = 0); all other percentages add a D4 (1..4).
 */
export function decomposeRoll(seren) {
  const pct = Math.max(0, Math.min(100, Math.round((Number(seren) || 0) * 100)));
  if (pct === 0) return { pct: 0, d20Face: 1, d4Face: 0, basePct: 0 };
  if (pct >= 100) return { pct: 100, d20Face: 20, d4Face: 0, basePct: 100 };
  const rem = pct % 5;
  if (rem === 0) return { pct, d20Face: Math.min(20, pct / 5), d4Face: 0, basePct: pct };
  const basePct = pct - rem;
  return { pct, d20Face: Math.max(1, Math.min(19, Math.floor(basePct / 5) + 1)), d4Face: rem, basePct };
}

function makeFaceTexture(doc, num, style, faceSeed) {
  const cv = doc.createElement('canvas');
  cv.width = 256;
  cv.height = 256;
  const ctx = cv.getContext('2d');
  if (!ctx) return null;
  const r = rngFor(faceSeed + num * 73);

  // Base gradient + pattern
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, style.a);
  grad.addColorStop(1, style.b);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  if (!style.bland) {
    if (style.pattern === 'swirl' || style.pattern === 'marble') {
      for (let i = 0; i < 16; i++) {
        ctx.strokeStyle = i % 2 ? style.b + '55' : style.ink + '28';
        ctx.lineWidth = 4 + r() * 14;
        ctx.beginPath();
        ctx.arc(r() * 256, r() * 256, 30 + r() * 110, r() * 6, r() * 6 + 2.2);
        ctx.stroke();
      }
    } else if (style.pattern === 'brushed') {
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1.5;
      for (let y = 0; y < 256; y += 3) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y + (r() - 0.5) * 6); ctx.stroke();
      }
    } else if (style.pattern === 'vein') {
      ctx.strokeStyle = style.ink + '55';
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        let x = r() * 256, y = 0;
        ctx.moveTo(x, y);
        for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 55; y += 45; ctx.lineTo(x, y); }
        ctx.stroke();
      }
    } else {
      // speckle / hammered / fleck / layered glitter
      for (let i = 0; i < 70; i++) {
        ctx.fillStyle = i % 3 === 0 ? style.ink + '66' : 'rgba(255,255,255,0.14)';
        ctx.beginPath();
        ctx.arc(r() * 256, r() * 256, 1.5 + r() * 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Subtle recessed metallic/beveled triangle frame & crisp custom-font engraved numeral
  ctx.strokeStyle = style.bland ? 'rgba(0,0,0,0.12)' : style.ink + '44';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(128, 22); ctx.lineTo(234, 212); ctx.lineTo(22, 212); ctx.closePath();
  ctx.stroke();

  const font = style.font || pickCustomFont(faceSeed);
  const sz = num >= 10 ? 58 : 70;
  drawCustomText(ctx, String(num), 130, 149, sz, font, 'rgba(0,0,0,0.45)', style.a);
  drawCustomText(ctx, String(num), 128, 146, sz, font, style.ink, style.a);

  if (num === 6 || num === 9) {
    ctx.fillStyle = style.ink;
    ctx.fillRect(108, 188, 40, 5);
  }
  if (num === 20 && !style.bland) {
    ctx.strokeStyle = style.ink;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(128, 146, 56, 0, Math.PI * 2); ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Mounts an interactive photorealistic 3D tumbling D20 icosahedron die (plus optional independently styled 3D D4 tetrahedron)
 * inside `container`. Returns { rollTo(faceNum, newSeed, d4Num), style, d4Style, dispose(), selfCheck() }.
 */
export function mountD20(container, { seed = 171, targetRoll = 12, d4Roll = 0 } = {}) {
  const doc = container.ownerDocument || document;
  const W = container.clientWidth || 340;
  const H = container.clientHeight || 260;

  const canvas = doc.createElement('canvas');
  canvas.style.cssText = 'display:block;width:100%;height:100%;cursor:grab';
  container.appendChild(canvas);

  let renderer = null;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(W, H, false);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
  } catch (_) {
    renderer = null;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, W / Math.max(1, H), 0.1, 60);
  camera.position.set(0, 0.3, d4Roll ? 5.6 : 4.6);
  camera.lookAt(0, 0, 0);

  // Studio 3-point specular rim lighting for photoreal metal & glossy resin sheen
  scene.add(new THREE.HemisphereLight(0xd8eeff, 0x162438, 1.1));
  const k1 = new THREE.DirectionalLight(0xfff6e8, 2.8);
  k1.position.set(-4, 6, 7);
  scene.add(k1);
  const k2 = new THREE.DirectionalLight(0x66e6ff, 1.8);
  k2.position.set(5, -3, 4);
  scene.add(k2);
  const k3 = new THREE.PointLight(0xffb878, 2.2, 20);
  k3.position.set(0, 4, -5);
  scene.add(k3);

  const disposables = [];
  let dieGroup = null;
  let d4Group = null;
  let faceNormals = [];
  let currentStyle = pickStyle(seed);
  let currentD4Style = d4Roll ? pickStyle(seed ^ 0x77d4) : null;
  let targetQuat = new THREE.Quaternion();
  let targetD4Quat = new THREE.Quaternion();
  let rollStart = performance.now();

  function buildPolyDie(geo, faceNums, style, sSeed) {
    const pos = geo.attributes.position;
    const uvArr = new Float32Array(pos.count * 2);
    const normals = [];
    const mats = [];
    const v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
    const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3();

    for (let f = 0; f < faceNums.length; f++) {
      const i = f * 3;
      uvArr[i * 2] = 0.5; uvArr[i * 2 + 1] = 0.914;
      uvArr[(i + 1) * 2] = 0.086; uvArr[(i + 1) * 2 + 1] = 0.172;
      uvArr[(i + 2) * 2] = 0.914; uvArr[(i + 2) * 2 + 1] = 0.172;

      v0.fromBufferAttribute(pos, i);
      v1.fromBufferAttribute(pos, i + 1);
      v2.fromBufferAttribute(pos, i + 2);
      e1.subVectors(v1, v0);
      e2.subVectors(v2, v0);
      n.crossVectors(e1, e2).normalize();
      normals.push({ num: faceNums[f], normal: n.clone() });

      geo.addGroup(i, 3, f);
      const tex = makeFaceTexture(doc, faceNums[f], style, sSeed);
      if (tex) disposables.push(tex);
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        color: tex ? 0xffffff : new THREE.Color(style.a),
        metalness: style.metal,
        roughness: style.rough,
      });
      disposables.push(mat);
      mats.push(mat);
    }

    geo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    geo.computeVertexNormals();
    disposables.push(geo);

    const g = new THREE.Group();
    g.add(new THREE.Mesh(geo, mats));
    const edgeGeo = new THREE.EdgesGeometry(geo, 15);
    const edgeMat = new THREE.LineBasicMaterial({
      color: new THREE.Color(style.bland ? '#222222' : style.ink),
      transparent: true,
      opacity: style.bland ? 0.18 : 0.48,
    });
    disposables.push(edgeGeo, edgeMat);
    g.add(new THREE.LineSegments(edgeGeo, edgeMat));
    return { group: g, normals };
  }

  function buildDie(sSeed, rollFace, d4Face = 0) {
    if (dieGroup) scene.remove(dieGroup);
    if (d4Group) { scene.remove(d4Group); d4Group = null; }
    while (disposables.length) disposables.pop()?.dispose?.();

    currentStyle = pickStyle(sSeed);
    currentD4Style = d4Face > 0 ? pickStyle(sSeed ^ 0x77d4) : null;
    camera.position.z = d4Face > 0 ? 5.6 : 4.6;

    const d20Faces = [20, 2, 8, 14, 12, 18, 4, 10, 16, 6, 1, 19, 13, 7, 9, 3, 17, 11, 5, 15];
    const built20 = buildPolyDie(new THREE.IcosahedronGeometry(1.32, 0).toNonIndexed(), d20Faces, currentStyle, sSeed);
    dieGroup = built20.group;
    faceNormals = built20.normals;
    dieGroup.position.x = d4Face > 0 ? -1.05 : 0;
    scene.add(dieGroup);

    const entry = faceNormals.find((x) => x.num === rollFace) || faceNormals[0];
    targetQuat.setFromUnitVectors(entry.normal, new THREE.Vector3(0, 0.06, 1).normalize());

    if (d4Face > 0) {
      const built4 = buildPolyDie(new THREE.TetrahedronGeometry(1.06, 0).toNonIndexed(), [1, 2, 3, 4], currentD4Style, sSeed ^ 0x77d4);
      d4Group = built4.group;
      d4Group.position.x = 1.25;
      scene.add(d4Group);
      const e4 = built4.normals.find((x) => x.num === d4Face) || built4.normals[0];
      targetD4Quat.setFromUnitVectors(e4.normal, new THREE.Vector3(0, 0.1, 1).normalize());
    }

    rollStart = performance.now();
  }

  buildDie(seed, targetRoll, d4Roll);

  let disposed = false;
  let raf = 0;

  function tick(now) {
    if (disposed) return;
    const elapsed = (now - rollStart) * 0.001;
    if (dieGroup) {
      if (elapsed < 1.35) {
        const p = elapsed / 1.35;
        const ease = 1 - Math.pow(1 - p, 3);
        const spin = (1 - ease) * Math.PI * 5.2;
        const qSpin = new THREE.Quaternion().setFromEuler(new THREE.Euler(spin * 0.9, spin * 1.15, spin * 0.55));
        dieGroup.quaternion.copy(targetQuat).multiply(qSpin);
        dieGroup.position.y = Math.abs(Math.sin(p * Math.PI * 3.0)) * (1 - p) * 0.95;
        if (d4Group) {
          const q4 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-spin * 1.1, spin * 0.85, spin * 0.95));
          d4Group.quaternion.copy(targetD4Quat).multiply(q4);
          d4Group.position.y = Math.abs(Math.sin(p * Math.PI * 3.4 + 0.5)) * (1 - p) * 0.85;
        }
      } else {
        const idle = elapsed - 1.35;
        const qWobble = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(idle * 1.4) * 0.06, Math.cos(idle * 1.1) * 0.08, 0));
        dieGroup.quaternion.copy(targetQuat).premultiply(qWobble);
        dieGroup.position.y = Math.sin(idle * 2.0) * 0.04;
        if (d4Group) {
          const qW4 = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.cos(idle * 1.6) * 0.07, Math.sin(idle * 1.2) * 0.09, 0));
          d4Group.quaternion.copy(targetD4Quat).premultiply(qW4);
          d4Group.position.y = Math.cos(idle * 2.2) * 0.04;
        }
      }
    }
    if (renderer) renderer.render(scene, camera);
    raf = requestAnimationFrame(tick);
  }

  if (renderer) renderer.render(scene, camera);
  if (typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(tick);

  return {
    get style() { return currentStyle; },
    get d4Style() { return currentD4Style; },
    rollTo(faceNum, newSeed, d4Num = 0) { buildDie(newSeed, faceNum, d4Num); },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(raf);
      while (disposables.length) disposables.pop()?.dispose?.();
      if (renderer) { renderer.dispose(); renderer = null; }
      if (canvas.parentNode === container) container.removeChild(canvas);
    },
    selfCheck() { return !disposed && D20_STYLE_SPACE > 18000 && faceNormals.length === 20; },
  };
}

export function selfCheck() {
  const s1 = pickStyle(101), s2 = pickStyle(202), dec = decomposeRoll(0.63), clean = decomposeRoll(0.45);
  return D20_STYLE_SPACE > 18000 && fontSelfCheck() && s1.title !== s2.title && dec.d4Face === 3 && clean.d4Face === 0 && d20ToSerendipity(1) === 0 && d20ToSerendipity(20) === 1;
}
