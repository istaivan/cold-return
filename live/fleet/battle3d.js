// Cold Return • live/fleet/battle3d.js
// Three.js r178 GalCiv 2/3-style procedural 3D modular ship assembler & auto-fought space battle arena.
// All ship geometry, component silhouettes, and effects are 100% original procedural 3D meshes.

import * as THREE from '../space/vendor/three.module.min.js';
import { designFleet } from './ships.js';
import { makePlanetTextures, makeRingTexture } from '../space/textures.js';
import { makeAtmosphereMaterial } from '../space/shaders.js';
import { selfCheck as quotesCheck } from './quotes.js';
import { dressShip, buildStyledStarbase } from './styles.js';
import { fx as lookFx } from '../src/looks.js';

const TAU = Math.PI * 2;

/**
 * Procedurally constructs a unique multi-component 3D starship from a blueprint in live/fleet/ships.js.
 * Every hull, drive, weapon, defense, utility module, and species genetic accent adds distinct 3D geometry.
 */
export function buildModularShip3D(bp, disposables = []) {
  const v = bp.visual || {};
  const pal = v.palette || { hull: '#386284', trim: '#7cf4ff', glow: '#54e8ff', accent: '#d8fbff' };
  const grp = new THREE.Group();

  const hullMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(pal.hull),
    roughness: v.species === 'ice' || v.species === 'ocean' ? 0.34 : 0.62,
    metalness: v.machine ? 0.82 : v.cyborg ? 0.65 : 0.38,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(pal.trim),
    emissive: new THREE.Color(pal.trim),
    emissiveIntensity: 0.28,
    roughness: 0.3,
    metalness: 0.55,
  });
  const glowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(pal.glow) });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1a2636, roughness: 0.72, metalness: 0.5 });
  disposables.push(hullMat, trimMat, glowMat, darkMat);

  const track = (geo, mat) => {
    disposables.push(geo);
    return new THREE.Mesh(geo, mat);
  };

  const elong = v.elongation || 1.1;

  // 1. Core Hull Chassis (7 original silhouettes)
  if (v.hullId === 'saucer') {
    const disc = track(new THREE.CylinderGeometry(0.68, 0.74, 0.18, 20), hullMat);
    disc.position.set(0.32, 0.05, 0);
    grp.add(disc);
    const dome = track(new THREE.SphereGeometry(0.26, 14, 10), trimMat);
    dome.scale.set(1.2, 0.55, 1.2);
    dome.position.set(0.34, 0.14, 0);
    grp.add(dome);
    const neck = track(new THREE.BoxGeometry(0.62, 0.14, 0.24), hullMat);
    neck.position.set(-0.28, -0.05, 0);
    grp.add(neck);
    const engHull = track(new THREE.CylinderGeometry(0.18, 0.14, 0.85, 12), hullMat);
    engHull.rotation.z = Math.PI / 2;
    engHull.position.set(-0.55, -0.14, 0);
    grp.add(engHull);
  } else if (v.hullId === 'ring') {
    const torus = track(new THREE.TorusGeometry(0.54, 0.11, 10, 22), hullMat);
    torus.rotation.y = Math.PI / 2;
    grp.add(torus);
    const spine = track(new THREE.CylinderGeometry(0.12, 0.18, 1.45 * elong, 8), trimMat);
    spine.rotation.z = -Math.PI / 2;
    grp.add(spine);
    const core = track(new THREE.OctahedronGeometry(0.22, 0), glowMat);
    grp.add(core);
  } else if (v.hullId === 'nautilus') {
    const body = track(new THREE.SphereGeometry(0.42, 16, 12), hullMat);
    body.scale.set(1.85 * elong, 0.78, 0.92);
    grp.add(body);
    for (let k = -1; k <= 1; k++) {
      const rib = track(new THREE.TorusGeometry(0.34 - Math.abs(k) * 0.06, 0.045, 6, 14), trimMat);
      rib.rotation.y = Math.PI / 2;
      rib.position.x = k * 0.34;
      grp.add(rib);
    }
  } else if (v.hullId === 'monolith') {
    const block = track(new THREE.BoxGeometry(1.55 * elong, 0.42, 0.58), hullMat);
    grp.add(block);
    const prow = track(new THREE.BoxGeometry(0.45, 0.32, 0.44), darkMat);
    prow.position.x = 0.82 * elong;
    grp.add(prow);
    const ridge = track(new THREE.BoxGeometry(1.2 * elong, 0.14, 0.24), trimMat);
    ridge.position.y = 0.24;
    grp.add(ridge);
  } else if (v.hullId === 'carrier') {
    for (const z of [-0.34, 0.34]) {
      const pod = track(new THREE.BoxGeometry(1.45 * elong, 0.26, 0.24), hullMat);
      pod.position.z = z;
      grp.add(pod);
    }
    const bridge = track(new THREE.BoxGeometry(0.55, 0.22, 0.88), darkMat);
    bridge.position.x = -0.25;
    grp.add(bridge);
    const deckGlow = track(new THREE.BoxGeometry(0.95, 0.06, 0.16), glowMat);
    deckGlow.position.set(0.25, 0, 0);
    grp.add(deckGlow);
  } else if (v.hullId === 'cathedral') {
    const spire = track(new THREE.ConeGeometry(0.38, 1.85 * elong, 6), hullMat);
    spire.rotation.z = -Math.PI / 2;
    grp.add(spire);
    const crown = track(new THREE.BoxGeometry(0.65, 0.38, 0.24), trimMat);
    crown.position.set(-0.22, 0.2, 0);
    grp.add(crown);
  } else {
    // 'dart' spear wedge
    const cone = track(new THREE.ConeGeometry(0.34, 1.75 * elong, 4), hullMat);
    cone.rotation.z = -Math.PI / 2;
    cone.scale.set(1, 1, 1.3);
    grp.add(cone);
  }

  // 2. Drive Modules (Chemical -> Ion 3000 AD -> Fusion Torch -> Warp Nacelles)
  const driveX = -0.78 * elong;
  const nacCount = v.nacelles || 2;
  if (v.driveId === 'warp') {
    for (const s of [-1, 1]) {
      const strut = track(new THREE.BoxGeometry(0.14, 0.42, 0.08), darkMat);
      strut.position.set(driveX + 0.18, 0.18, s * 0.38);
      strut.rotation.x = s * 0.55;
      grp.add(strut);
      const nac = track(new THREE.CylinderGeometry(0.085, 0.085, 1.15, 10), hullMat);
      nac.rotation.z = Math.PI / 2;
      nac.position.set(driveX + 0.05, 0.34, s * 0.58);
      grp.add(nac);
      const strip = track(new THREE.BoxGeometry(0.88, 0.05, 0.19), glowMat);
      strip.position.set(driveX + 0.05, 0.34, s * 0.58);
      grp.add(strip);
    }
  } else if (v.driveId === 'ion' || v.driveId === 'vasimr') {
    for (let k = 0; k < nacCount; k++) {
      const z = (k - (nacCount - 1) * 0.5) * 0.32;
      const grid = track(new THREE.CylinderGeometry(0.11, 0.13, 0.26, 8), darkMat);
      grid.rotation.z = Math.PI / 2;
      grid.position.set(driveX, 0, z);
      grp.add(grid);
      const plume = track(new THREE.ConeGeometry(0.09, 0.52, 8), glowMat);
      plume.rotation.z = Math.PI / 2;
      plume.position.set(driveX - 0.32, 0, z);
      grp.add(plume);
    }
  } else {
    for (let k = 0; k < Math.min(2, nacCount); k++) {
      const z = nacCount > 1 ? (k ? 0.24 : -0.24) : 0;
      const bell = track(new THREE.ConeGeometry(0.16, 0.32, 10), darkMat);
      bell.rotation.z = -Math.PI / 2;
      bell.position.set(driveX, 0, z);
      grp.add(bell);
      const flare = track(new THREE.SphereGeometry(0.11, 8, 6), glowMat);
      flare.scale.set(1.8, 0.9, 0.9);
      flare.position.set(driveX - 0.18, 0, z);
      grp.add(flare);
    }
  }

  // 3. Wings / Utility Modules (Radiators, Radar Dish, Pylons, Drone Bays, Spore Pods, Crown)
  const wingSpan = v.species === 'cloud' ? 1.15 : v.species === 'ice' ? 0.88 : 0.72;
  if (v.moduleId === 'radiator' || v.species === 'cloud') {
    for (const s of [-1, 1]) {
      const vane = track(new THREE.BoxGeometry(0.55, 0.035, wingSpan), trimMat);
      vane.position.set(-0.15, 0.04, s * (wingSpan * 0.52 + 0.18));
      vane.rotation.y = s * (v.finSweep || 0.25);
      grp.add(vane);
    }
  } else if (v.moduleId === 'dish') {
    const dish = track(new THREE.ConeGeometry(0.28, 0.12, 14, 1, true), trimMat);
    dish.rotation.z = -Math.PI / 2;
    dish.position.set(0.15, 0.32, 0);
    grp.add(dish);
  } else if (v.moduleId === 'pylons') {
    for (const s of [-1, 1]) {
      const py = track(new THREE.BoxGeometry(0.75, 0.12, 0.22), darkMat);
      py.position.set(0.05, -0.05, s * 0.48);
      grp.add(py);
    }
  } else if (v.moduleId === 'spores') {
    for (const s of [-1, 1]) {
      const pod = track(new THREE.SphereGeometry(0.16, 10, 8), glowMat);
      pod.position.set(0.1, 0.18, s * 0.36);
      grp.add(pod);
    }
  } else if (v.moduleId === 'crown') {
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * TAU;
      const sp = track(new THREE.ConeGeometry(0.05, 0.36, 4), trimMat);
      sp.position.set(0.1, Math.cos(a) * 0.36, Math.sin(a) * 0.36);
      sp.rotation.x = a;
      grp.add(sp);
    }
  } else {
    // Drone bays
    for (const s of [-1, 1]) {
      const bay = track(new THREE.BoxGeometry(0.52, 0.16, 0.28), hullMat);
      bay.position.set(-0.08, 0.16, s * 0.38);
      grp.add(bay);
    }
  }

  // 4. Weapon Hardpoints
  const turrets = Math.min(3, v.turrets || 2);
  for (let i = 0; i < turrets; i++) {
    const x = 0.25 + i * 0.24;
    const barrel = track(new THREE.CylinderGeometry(0.032, 0.04, 0.44, 6), trimMat);
    barrel.rotation.z = -Math.PI / 2;
    barrel.position.set(x, i % 2 ? -0.18 : 0.22, (i - 1) * 0.14);
    grp.add(barrel);
  }

  // 5. Cyborg / Machine Genetic Accents & Deflector Shield Halo
  if (v.cyborg || v.machine) {
    const ring = track(new THREE.TorusGeometry(0.32, 0.025, 6, 16), glowMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.x = 0.35;
    grp.add(ring);
  }
  if (v.defenseId === 'emshield' || v.defenseId === 'phase' || v.defenseId === 'mirror') {
    const shMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(pal.glow),
      transparent: true,
      opacity: 0.14,
      wireframe: true,
    });
    disposables.push(shMat);
    const sh = track(new THREE.IcosahedronGeometry(0.88, 1), shMat);
    sh.scale.set(1.25, 0.72, 0.85);
    grp.add(sh);
  }

  // 6. v0.55 body-plan dressing (fins, horns, chitin segments, wings, gas sacs, crystals)
  dressShip(THREE, grp, v, { hullMat, trimMat, glowMat, darkMat, disposables }, track);

  grp.scale.setScalar((v.scale || 1) * 0.78);
  return grp;
}

/**
 * Builds a monumental multi-tiered 3D Orbital Starbase fortress for Starbase Siege cutscenes.
 */
function buildBattleStarbase(side, disposables, style = null) {
  if (style && style !== 'orbital') {
    // v0.55: the defender's body plan shapes its fortress
    const grp = new THREE.Group();
    const core = buildStyledStarbase(THREE, style, side, disposables);
    core.scale.setScalar(2.6);
    grp.add(core);
    const shieldMat = new THREE.MeshBasicMaterial({ color: side === 0 ? 0x5df4ff : 0xff9848, transparent: true, opacity: 0.12, wireframe: true });
    disposables.push(shieldMat);
    const dg = new THREE.IcosahedronGeometry(3.9, 1); disposables.push(dg);
    grp.add(new THREE.Mesh(dg, shieldMat));
    return grp;
  }
  const grp = new THREE.Group();
  const hex = side === 0 ? 0x5df4ff : 0xff9848;
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x2c4054, roughness: 0.42, metalness: 0.78 });
  const trimMat = new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.55, roughness: 0.3, metalness: 0.65 });
  const shieldMat = new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.14, wireframe: true });
  disposables.push(hullMat, trimMat, shieldMat);
  const mk = (g, m) => { disposables.push(g); return new THREE.Mesh(g, m); };

  grp.add(mk(new THREE.CylinderGeometry(1.1, 1.45, 3.8, 8), hullMat));
  const ringA = mk(new THREE.TorusGeometry(3.2, 0.28, 8, 28), hullMat);
  ringA.rotation.x = Math.PI * 0.5;
  grp.add(ringA);
  const ringB = mk(new THREE.TorusGeometry(2.1, 0.16, 8, 24), trimMat);
  ringB.rotation.x = Math.PI * 0.5;
  ringB.position.y = 1.25;
  grp.add(ringB);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU;
    const arm = mk(new THREE.BoxGeometry(3.2, 0.22, 0.34), hullMat);
    arm.position.set(Math.cos(a) * 1.6, 0, Math.sin(a) * 1.6);
    arm.rotation.y = -a;
    grp.add(arm);
    const turret = mk(new THREE.OctahedronGeometry(0.38, 0), trimMat);
    turret.position.set(Math.cos(a) * 3.25, 0.35, Math.sin(a) * 3.25);
    grp.add(turret);
  }
  const spire = mk(new THREE.ConeGeometry(0.42, 2.2, 6), trimMat);
  spire.position.y = 2.8;
  grp.add(spire);
  const dome = mk(new THREE.IcosahedronGeometry(3.9, 1), shieldMat);
  grp.add(dome);
  return grp;
}

/**
 * Mounts an interactive, auto-rotating 3D Modular Shipyard preview inside `container` (e.g. 220×130 px).
 */
export function mountShipPreview(container, bp) {
  const doc = container.ownerDocument || document;
  const W = container.clientWidth || 220;
  const H = container.clientHeight || 126;
  const canvas = doc.createElement('canvas');
  canvas.style.cssText = 'display:block;width:100%;height:100%;border-radius:4px';
  container.appendChild(canvas);
  let renderer = null;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(W, H, false);
    renderer.setClearColor(0x061322, 1);
  } catch (_) {
    renderer = null;
  }
  const disposables = [];
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, W / Math.max(1, H), 0.1, 40);
  camera.position.set(0, 0.85, 3.6);
  camera.lookAt(0, 0, 0);
  scene.add(new THREE.HemisphereLight(0x96d4ff, 0x162436, 1.1));
  const key = new THREE.DirectionalLight(0xfff4df, 2.4);
  key.position.set(4, 5, 5);
  scene.add(key);
  const ship = buildModularShip3D(bp, disposables);
  ship.scale.multiplyScalar(1.25);
  scene.add(ship);

  let disposed = false, raf = 0;
  const t0 = performance.now();
  function tick(now) {
    if (disposed) return;
    const t = (now - t0) * 0.001;
    ship.rotation.y = t * 0.85;
    ship.rotation.x = Math.sin(t * 0.6) * 0.18;
    if (renderer) renderer.render(scene, camera);
    raf = requestAnimationFrame(tick);
  }
  if (renderer) renderer.render(scene, camera);
  if (typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(tick);
  return function cleanup() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    for (const d of disposables) d?.dispose?.();
    if (renderer) { renderer.dispose(); renderer = null; }
    if (canvas.parentNode === container) container.removeChild(canvas);
  };
}

/**
 * Mounts an auto-fought 3D GalCiv-style space battle arena / cutscene in `container` (1280×657).
 * Supports 3 distinct 3D battle venues ('starbase' | 'orbit' | 'deep_space') and post-decision replay explosions!
 */
export function mountBattle(container, s, opts = null) {
  const report = opts?.report || (opts && Array.isArray(opts.survivors) ? opts : null);
  const venue = opts?.venue || s?.event?.venue || 'orbit';
  const arenaPlanet = opts?.arenaPlanet || s?.event?.arenaPlanet || s?.planets?.[2] || { kind: 'Ocean', name: 'Outer World' };
  const ftlSystem = opts?.ftlSystem || s?.event?.ftlSystem || null;
  const isReplay = Boolean(opts?.replay && report);
  // v0.56: one of eight cutscene styles (live/src/looks.js): camera mode, time scale, wireframe, grade and overlay
  const style = opts?.style || { id: 'cinematic', cam: 'orbit', fx: {} };
  const escaped = isReplay && report?.outcome?.escaped ? report.outcome.escaped : [0, 0];

  const doc = container.ownerDocument || document;
  const W = container.clientWidth || 1280;
  const H = container.clientHeight || 657;

  const canvas = doc.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none';
  container.appendChild(canvas);

  let renderer = null;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(W, H, false);
    renderer.setClearColor(venue === 'deep_space' ? 0x050817 : 0x040b18, 1);
  } catch (_) {
    renderer = null;
  }

  const disposables = [];
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(44, W / Math.max(1, H), 0.2, 260);
  camera.position.set(0, 6.5, 22);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.HemisphereLight(0x8ec8ff, 0x162438, 1.05));
  const key = new THREE.DirectionalLight(ftlSystem ? new THREE.Color(ftlSystem.starColor || '#fff2dc') : 0xfff2dc, 2.4);
  key.position.set(-14, 16, 18);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xff8e58, 1.15);
  rim.position.set(16, -6, -12);
  scene.add(rim);

  // Starfield backdrop
  {
    const n = 480;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = Math.sin(i * 12.9898 + (s.seed || 1)) * 43758.5453;
      const b = Math.sin(i * 78.233 + (s.seed || 1)) * 43758.5453;
      const th = (a - Math.floor(a)) * TAU;
      const ph = Math.acos(2 * (b - Math.floor(b)) - 1);
      const r = 68 + (i % 45);
      pos[i * 3] = Math.sin(ph) * Math.cos(th) * r;
      pos[i * 3 + 1] = Math.cos(ph) * r;
      pos[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * r;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ color: 0xcbe8ff, size: 0.45, transparent: true, opacity: 0.85 });
    disposables.push(g, m);
    scene.add(new THREE.Points(g, m));
  }

  // Venue-specific 3D setpiece: 'starbase' (Orbital Starbase Siege) | 'orbit' (Photoreal Planet Low Orbit) | 'deep_space' (Nebula + Asteroids + FTL Warp Conduit)
  let centralStarbase = null;
  const asteroids = [];
  if (venue === 'starbase') {
    const defSide = (s.civs?.[1]?.pd || 0) >= (s.civs?.[0]?.pd || 0) ? 1 : 0;
    centralStarbase = buildBattleStarbase(defSide, disposables, designFleet(s, defSide).baseStyle);
    centralStarbase.position.set(defSide ? 3.2 : -3.2, -0.4, -3.5);
    scene.add(centralStarbase);
    // Curved planet limb in far background
    const tex = makePlanetTextures(arenaPlanet.kind || 'Volcanic', (s.seed || 171) + 7, defSide);
    disposables.push(tex.map); if (tex.emissiveMap) disposables.push(tex.emissiveMap);
    const pGeo = new THREE.SphereGeometry(9.5, 36, 24);
    const pMat = new THREE.MeshStandardMaterial({ map: tex.map, emissive: tex.emissiveMap ? 0xffffff : 0x000000, emissiveMap: tex.emissiveMap || null, roughness: 0.65 });
    disposables.push(pGeo, pMat);
    const limb = new THREE.Mesh(pGeo, pMat);
    limb.position.set(-14, -9.5, -24);
    scene.add(limb);
  } else if (venue === 'deep_space') {
    // Deep space nebula clouds, drifting asteroid field & FTL warp-lane filament!
    const nebCol = ftlSystem ? ftlSystem.starColor : '#8858ff';
    for (let k = 0; k < 5; k++) {
      const nGeo = new THREE.SphereGeometry(8 + k * 2.5, 14, 10);
      const nMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(k % 2 ? nebCol : '#2898d8'), transparent: true, opacity: 0.08, depthWrite: false, blending: THREE.AdditiveBlending });
      disposables.push(nGeo, nMat);
      const neb = new THREE.Mesh(nGeo, nMat);
      neb.position.set((k - 2) * 9, (k % 2 ? 4 : -4), -26 - k * 4);
      scene.add(neb);
    }
    const rMat = new THREE.MeshStandardMaterial({ color: 0x5c5862, roughness: 0.9, metalness: 0.15 });
    disposables.push(rMat);
    for (let i = 0; i < 14; i++) {
      const rg = new THREE.DodecahedronGeometry(0.45 + (i % 4) * 0.25, 0);
      disposables.push(rg);
      const rock = new THREE.Mesh(rg, rMat);
      rock.position.set(((i * 31) % 24) - 12, ((i * 19) % 10) - 5, -12 + (i % 5) * 3);
      scene.add(rock);
      asteroids.push(rock);
    }
  } else {
    // 'orbit': Massive photoreal FreeOrion-textured planet + atmosphere limb + textured moon!
    const tex = makePlanetTextures(arenaPlanet.kind || 'Terran', (s.seed || 171) * 19, -1);
    disposables.push(tex.map); if (tex.emissiveMap) disposables.push(tex.emissiveMap);
    const pGeo = new THREE.SphereGeometry(8.2, 42, 28);
    const pMat = new THREE.MeshStandardMaterial({ map: tex.map, emissive: tex.emissiveMap ? 0xffffff : 0x000000, emissiveMap: tex.emissiveMap || null, roughness: 0.48, metalness: 0.1 });
    const planet = new THREE.Mesh(pGeo, pMat);
    planet.position.set(8.5, -7.2, -16);
    scene.add(planet);
    const aGeo = new THREE.SphereGeometry(8.7, 32, 22);
    const aMat = makeAtmosphereMaterial('#66ccff', 1.0);
    const atmo = new THREE.Mesh(aGeo, aMat);
    atmo.position.copy(planet.position);
    scene.add(atmo);
    const rGeo = new THREE.RingGeometry(10.0, 13.8, 56);
    rGeo.rotateX(-Math.PI * 0.42);
    const rTex = makeRingTexture(s.seed || 171);
    const rMat = new THREE.MeshBasicMaterial({ map: rTex, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
    const ring = new THREE.Mesh(rGeo, rMat);
    ring.position.copy(planet.position);
    ring.rotation.z = -0.26;
    scene.add(ring);
    disposables.push(pGeo, pMat, aGeo, aMat, rGeo, rTex, rMat);
  }

  const fleets = report?.fleets || [designFleet(s, 0), designFleet(s, 1)];
  const actors = [[], []];

  for (let side = 0; side < 2; side++) {
    const fl = fleets[side];
    const count = Math.min(9, Math.max(3, s.civs[side]?.ships || 4));
    for (let i = 0; i < count; i++) {
      const bp = fl.classes[i % fl.classes.length];
      const mesh = buildModularShip3D(bp, disposables);
      const col = Math.floor(i / 3);
      const row = (i % 3) - 1;
      const baseX = (side ? 1 : -1) * (6.2 + col * 2.5);
      const baseY = row * 2.35 + (col % 2 ? 0.6 : -0.4);
      const baseZ = (i % 2 ? 1.8 : -1.8) + (col - 1) * 1.1;
      mesh.position.set(baseX, baseY, baseZ);
      mesh.rotation.y = side ? Math.PI : 0;
      scene.add(mesh);
      actors[side].push({ mesh, bp, baseX, baseY, baseZ, phase: i * 1.13 + side * 2.7 });
    }
    // Close-orbit defense bastion if civ has PD batteries
    if (fl.station) {
      const stGeo = new THREE.OctahedronGeometry(0.95, 0);
      const stMat = new THREE.MeshStandardMaterial({
        color: side ? 0xff9848 : 0x5df4ff,
        emissive: side ? 0x993810 : 0x106880,
        emissiveIntensity: 0.7,
        roughness: 0.35,
        metalness: 0.75,
      });
      disposables.push(stGeo, stMat);
      const st = new THREE.Mesh(stGeo, stMat);
      st.position.set(side ? 12.2 : -12.2, 0.5, -1.5);
      scene.add(st);
      actors[side].push({ mesh: st, bp: fl.classes[0], baseX: st.position.x, baseY: 0.5, baseZ: -1.5, phase: side, isStation: true });
    }
  }

  // Laser beams, rail slugs & torpedo streaks pool
  const MAX_BEAMS = 18;
  const beams = [];
  for (let i = 0; i < MAX_BEAMS; i++) {
    const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(1, 0, 0)]);
    const m = new THREE.LineBasicMaterial({ color: i % 2 ? 0xff8a4c : 0x5df4ff, transparent: true, opacity: 0.9 });
    disposables.push(g, m);
    const line = new THREE.Line(g, m);
    line.frustumCulled = false;
    scene.add(line);

    const fGeo = new THREE.SphereGeometry(0.32, 8, 6);
    const fMat = new THREE.MeshBasicMaterial({ color: 0xffe4a0, transparent: true, opacity: 0.85 });
    disposables.push(fGeo, fMat);
    const flash = new THREE.Mesh(fGeo, fMat);
    scene.add(flash);
    beams.push({ line, g, m, flash, fMat, phase: (i / MAX_BEAMS), side: i % 2 });
  }

  let disposed = false;
  let raf = 0;
  const start = performance.now();
  if (style.wire) scene.traverse((o) => { if (o.isMesh && o.material && 'wireframe' in o.material) o.material.wireframe = true; });
  const lfx = lookFx(container, style, { w: W, h: H, z: 1, label: (style.name || '').toUpperCase() });
  lfx.grade(canvas);
  const flag = () => actors[0].find((a) => !a.isStation) || actors[0][0];

  function tick(now) {
    if (disposed) return;
    const t = (now - start) * 0.001 * (style.slow || 1);
    const fl = flag();
    if (style.cam === 'top') {
      camera.position.set(Math.sin(t * 0.1) * 1.5, 26, 0.01); camera.lookAt(0, 0, 0);
    } else if (style.cam === 'chase' && fl) {
      const p = fl.mesh.position; camera.position.set(p.x - 4.5, p.y + 1.6, p.z + 3.2 + Math.sin(t * 0.4)); camera.lookAt(p.x + 6, p.y, p.z - 1);
    } else if (style.cam === 'gun' && fl) {
      const p = fl.mesh.position, tgt = (actors[1].find((a) => !a.isStation) || actors[1][0])?.mesh.position || new THREE.Vector3();
      camera.position.set(p.x + 0.6, p.y + 0.35, p.z); camera.lookAt(tgt.x, tgt.y, tgt.z);
    } else if (style.cam === 'drift') {
      camera.position.set(Math.sin(t * 0.12) * 9, 3 + Math.sin(t * 0.2), 15 - Math.sin(t * 0.15) * 3); camera.lookAt(0, 0.2, 0);
    } else {
      // Dynamic sweeping cutscene camera (closer & more dramatic during battle resolution replay!)
      camera.position.x = Math.sin(t * (isReplay ? 0.45 : 0.22)) * (isReplay ? 7.2 : 4.5);
      camera.position.y = (isReplay ? 4.2 : 5.4) + Math.cos(t * 0.35) * 1.6;
      camera.position.z = isReplay ? 18.5 + Math.sin(t * 0.3) * 2.5 : 22;
      camera.lookAt(0, 0.2, 0);
    }
    lfx.draw(t);

    if (centralStarbase) centralStarbase.rotation.y = t * 0.32;
    for (const rock of asteroids) { rock.rotation.x = t * 0.3; rock.rotation.y = t * 0.42; }

    for (let side = 0; side < 2; side++) {
      const aliveTarget = isReplay && report?.survivors ? Math.max(1, report.survivors[side]) : actors[side].length;
      const ships = actors[side].filter((x) => !x.isStation);
      const fleeing = new Set(escaped[side] ? ships.slice(-Math.min(ships.length - 1, Math.max(1, Math.round(escaped[side] / 2)))) : []);
      for (let idx = 0; idx < actors[side].length; idx++) {
        const a = actors[side][idx];
        if (a.isStation) {
          a.mesh.rotation.y = t * 0.7;
          a.mesh.rotation.x = Math.sin(t * 0.5) * 0.2;
          continue;
        }
        // v0.56: ships that escape break formation and burn away out of the frame, to regroup later
        if (fleeing.has(a) && t > 1.4) {
          const dt = t - 1.4, away = side ? 1 : -1;
          a.mesh.position.x = a.baseX + away * dt * dt * 4.5;
          a.mesh.position.y = a.baseY + dt * 0.8;
          a.mesh.position.z = a.baseZ - dt * dt * 2.5;
          a.mesh.rotation.y = away > 0 ? -0.6 : 0.6;
          continue;
        }
        // During replay cutscene, defeated ships spin out & fade after their kill beat!
        if (isReplay && idx >= aliveTarget && t > 1.2 + (idx - aliveTarget) * 0.65) {
          const dtKill = t - (1.2 + (idx - aliveTarget) * 0.65);
          a.mesh.rotation.z += 0.14;
          a.mesh.scale.setScalar(Math.max(0.01, (a.bp.visual?.scale || 1) * 0.78 * (1 - dtKill * 0.9)));
          a.mesh.visible = dtKill < 1.1;
          continue;
        }
        a.mesh.position.x = a.baseX + Math.sin(t * 0.8 + a.phase) * 1.1;
        a.mesh.position.y = a.baseY + Math.cos(t * 1.1 + a.phase) * 0.55;
        a.mesh.position.z = a.baseZ + Math.sin(t * 0.65 + a.phase * 1.7) * 0.85;
        a.mesh.rotation.x = Math.sin(t * 1.3 + a.phase) * 0.14;
        a.mesh.rotation.z = Math.cos(t * 0.9 + a.phase) * 0.1;
      }
    }

    // Animate crisscrossing weapon fire & shield impact flashes
    for (let i = 0; i < beams.length; i++) {
      const b = beams[i];
      const srcList = actors[b.side];
      const dstList = actors[1 - b.side];
      const src = srcList[i % srcList.length];
      const dst = dstList[(i * 3 + 1) % dstList.length];
      const cycle = (t * 0.95 + b.phase) % 1;
      const pos = b.g.attributes.position.array;
      const sx = src.mesh.position.x, sy = src.mesh.position.y, sz = src.mesh.position.z;
      const dx = dst.mesh.position.x, dy = dst.mesh.position.y, dz = dst.mesh.position.z;

      const isBeam = src.bp.weaponKind === 'beam';
      b.m.color.set(src.bp.weaponColor || (b.side ? '#ff8a4c' : '#5df4ff'));
      if (isBeam) {
        const on = cycle < 0.38;
        b.line.visible = on;
        pos[0] = sx; pos[1] = sy; pos[2] = sz;
        pos[3] = dx; pos[4] = dy; pos[5] = dz;
        b.g.attributes.position.needsUpdate = true;
        b.flash.visible = on;
        b.flash.position.set(dx, dy, dz);
        b.flash.scale.setScalar(0.5 + Math.sin(cycle * Math.PI * 2.6) * 0.7);
      } else {
        // Kinetic rail slug / torpedo volley traveling smoothly from ship to target
        const p0 = Math.max(0, cycle - 0.14);
        const p1 = Math.min(1, cycle);
        b.line.visible = cycle < 0.92;
        pos[0] = sx + (dx - sx) * p0; pos[1] = sy + (dy - sy) * p0; pos[2] = sz + (dz - sz) * p0;
        pos[3] = sx + (dx - sx) * p1; pos[4] = sy + (dy - sy) * p1; pos[5] = sz + (dz - sz) * p1;
        b.g.attributes.position.needsUpdate = true;
        const hit = cycle > 0.84;
        b.flash.visible = hit;
        b.flash.position.set(dx, dy, dz);
        b.flash.scale.setScalar(hit ? (1 - (cycle - 0.84) / 0.16) * 1.8 : 0.1);
      }
    }

    if (renderer) renderer.render(scene, camera);
    raf = requestAnimationFrame(tick);
  }

  if (renderer) renderer.render(scene, camera);
  if (typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(tick);

  return function cleanup() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    for (const d of disposables) {
      if (d && typeof d.dispose === 'function') d.dispose();
    }
    if (renderer) { renderer.dispose(); renderer = null; }
    lfx.dispose();
    if (canvas.parentNode === container) container.removeChild(canvas);
  };
}

export function selfCheck() {
  const disp = [];
  const fl = designFleet({ seed: 171, serendipity: 0.88, civs: [{ name: 'A', kind: 'ice', tech: 7, ships: 5, pd: 2, deck: [0, 4] }, { name: 'B', kind: 'volcanic', tech: 6, ships: 5, pd: 1, deck: [1] }] }, 0);
  const ship = buildModularShip3D(fl.classes[fl.classes.length - 1], disp);
  const ok = ship.children.length >= 4 && quotesCheck();
  for (const d of disp) d.dispose?.();
  return ok;
}
