// Cold Return • live/space/view.js
// Hard sci-fi 3D WebGL orbital command map (Three.js r178) with transparent DOM overlay.
// Contract:
//   export function mount(container) -> { render(s, now, tilt), dispose(), selfCheck() }
// Read-only consumer of live/src/sim.js state; 900x500 left viewport, pointer drag + wheel zoom.

import * as THREE from './vendor/three.module.min.js';
import { makePlanetTextures, makeRingTexture, makeGlowTexture } from './textures.js';
import { makeAtmosphereMaterial, makeStarMaterial, makePlanetaryRingGeometry } from './shaders.js';
import { designFleet } from '../fleet/ships.js';
import { buildModularShip3D } from '../fleet/battle3d.js';
import { buildStyledStarbase } from '../fleet/styles.js';
import { CLADES } from '../fauna/clades.js';
import { byId as cometClass } from '../comet/catalog.js';

const TAU = Math.PI * 2;
const DEFAULT_W = 900;
const DEFAULT_H = 500;
const CYAN = '#5df4ff';
const ORANGE = '#ff9848';

function seededRand(seed) {
  let x = (seed ^ 0x9e3779b9) >>> 0;
  return () => {
    x = (Math.imul(1664525, x) + 1013904223) >>> 0;
    return x / 4294967296;
  };
}

/**
 * Logarithmic radial compression so inner worlds, asteroid ore belt, Kuiper belt,
 * and a 1x..12x Pluto rogue dwarf all read cleanly inside the 3D orbital stage.
 */
function radialDist(a, outer) {
  const denom = Math.log(1 + Math.max(2, outer) * 1.5);
  return 3.2 + 19.6 * (Math.log(1 + Math.max(0.05, a) * 1.5) / denom);
}

/**
 * True 3D inclined orbital position for radius R, orbital angle theta,
 * inclination tiltDeg, and ascending node omega.
 */
function orbitPos3(R, theta, tiltDeg, omega, out) {
  const inc = (tiltDeg || 0) * (Math.PI / 180);   // v0.52 (claude, handoff from AGY's lane, Douglas): true inclination, was x0.62, so polar systems stand vertical
  const x0 = Math.cos(theta) * R;
  const z0 = Math.sin(theta) * R;
  const y1 = z0 * Math.sin(inc);
  const z1 = z0 * Math.cos(inc);
  const co = Math.cos(omega), so = Math.sin(omega);
  out.set(x0 * co - z1 * so, y1, x0 * so + z1 * co);
  return out;
}

function planetVisualKind(body, civs) {
  if (body.side === 0) return 'Ice';
  if (body.side === 1 && civs && civs[1]) {
    const k = civs[1].kind;
    if (k === 'ocean') return 'Ocean';
    if (k === 'volcanic') return 'Volcanic';
    if (k === 'cloud') return 'Cloud';
    if (k === 'desert') return 'Desert';
    if (k === 'jungle') return 'Swamp';
    if (k === 'crystal') return 'Crystal';
    return 'Ice';
  }
  return body.kind || 'Basalt';
}

function atmoColorFor(body, civs) {
  if (body.side === 0) return '#4ef2ff';
  if (body.side === 1) return '#ff8b3d';
  const map = {
    Terran: '#58b8ff',
    Ocean: '#48a4ff',
    Tundra: '#88dcff',
    Ice: '#68cfff',
    Swamp: '#52e096',
    Desert: '#e8a864',
    Volcanic: '#ff6633',
    Inferno: '#ff5222',
    Toxic: '#d8e048',
    Radiated: '#a896ff',
    Barren: '#9aa8ba',
    Gas: '#f2c188',
    IceGiant: '#64c8ff',
    Ringed: '#f0be82',
    Cloud: '#9ecbff',
    Iron: '#cc8866',
    Basalt: '#9a84b8',
    SuperEarth: '#6cc4ff', Hycean: '#9fe6ff', Carbon: '#8a8a90', Eyeball: '#7ad8ff', Chthonian: '#ff9a5c', HotJupiter: '#ff8a4c', IceDwarf: '#c8ecff', Crystal: '#d6b8ff',
  };
  return map[planetVisualKind(body, civs)] || '#78b8e8';
}

function buildStarbase3D(side, disposables) {
  const grp = new THREE.Group();
  const hex = side === 0 ? 0x5df4ff : 0xff9848;
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x30445a, roughness: 0.36, metalness: 0.78 });
  const glowMat = new THREE.MeshBasicMaterial({ color: hex });
  disposables.push(hullMat, glowMat);
  const mk = (g, m) => { disposables.push(g); return new THREE.Mesh(g, m); };
  const core = mk(new THREE.OctahedronGeometry(0.32, 0), hullMat);
  grp.add(core);
  const ring = mk(new THREE.TorusGeometry(0.56, 0.06, 6, 18), hullMat);
  ring.rotation.x = Math.PI * 0.5;
  grp.add(ring);
  const halo = mk(new THREE.TorusGeometry(0.62, 0.025, 5, 18), glowMat);
  halo.rotation.x = Math.PI * 0.5;
  grp.add(halo);
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * TAU;
    const spoke = mk(new THREE.BoxGeometry(0.52, 0.05, 0.06), hullMat);
    spoke.position.set(Math.cos(a) * 0.28, 0, Math.sin(a) * 0.28);
    spoke.rotation.y = -a;
    grp.add(spoke);
  }
  const spire = mk(new THREE.CylinderGeometry(0.04, 0.08, 0.72, 6), glowMat);
  grp.add(spire);
  return grp;
}

function buildShipGeometry() {
  // Sleek hard-sci-fi dart/delta hull chevron
  const g = new THREE.ConeGeometry(0.18, 0.68, 4);
  g.rotateX(Math.PI / 2);
  g.scale(1.25, 0.42, 1.0);
  return g;
}

function buildStationGeometry() {
  // Geometric orbital mining outpost diamond/octahedron
  return new THREE.OctahedronGeometry(0.24, 0);
}

/**
 * Mounts the 3D orbital command map inside `container`.
 * Returns { render(s, now, tilt), dispose(), selfCheck() }.
 */
export function mount(container) {
  if (!container || typeof container.appendChild !== 'function') {
    throw new Error('live/space/view.js mount() requires a valid DOM container');
  }
  const doc = container.ownerDocument || (typeof document !== 'undefined' ? document : null);
  if (!doc || typeof doc.createElement !== 'function') {
    throw new Error('live/space/view.js mount() requires a DOM document');
  }

  // Root wrapper (transparent background so stage/starfield shines through)
  const root = doc.createElement('div');
  root.style.position = 'relative';
  root.style.width = container.clientWidth > 0 ? '100%' : `${DEFAULT_W}px`;
  root.style.height = container.clientHeight > 0 ? '100%' : `${DEFAULT_H}px`;
  root.style.overflow = 'hidden';
  root.style.background = 'transparent';
  root.style.userSelect = 'none';
  root.style.touchAction = 'none';
  root.style.cursor = 'grab';

  const glCanvas = doc.createElement('canvas');
  glCanvas.style.position = 'absolute';
  glCanvas.style.left = '0';
  glCanvas.style.top = '0';
  glCanvas.style.width = '100%';
  glCanvas.style.height = '100%';
  glCanvas.style.display = 'block';
  glCanvas.style.background = 'transparent';

  // Crisp 2D HUD overlay strictly for projected labels, callout lines, and comet ETA readouts
  const hudCanvas = doc.createElement('canvas');
  hudCanvas.style.position = 'absolute';
  hudCanvas.style.left = '0';
  hudCanvas.style.top = '0';
  hudCanvas.style.width = '100%';
  hudCanvas.style.height = '100%';
  hudCanvas.style.display = 'block';
  hudCanvas.style.pointerEvents = 'none';

  root.appendChild(glCanvas);
  root.appendChild(hudCanvas);
  container.appendChild(root);

  const hudCtx = hudCanvas.getContext ? hudCanvas.getContext('2d') : null;

  // Attempt Three.js WebGLRenderer with transparent alpha; keep clean fallback if WebGL unavailable
  let renderer = null;
  let webglOk = false;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: glCanvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    webglOk = true;
  } catch (_) {
    renderer = null;
    webglOk = false;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, DEFAULT_W / DEFAULT_H, 0.2, 400);

  // Lights: central stellar PointLight (tuned for r178 PBR decay across 3..23 unit orbital span) + ambient fill
  const sunLight = new THREE.PointLight(0xfff3dc, 5.8, 220, 0.22);
  sunLight.position.set(0, 0, 0);
  scene.add(sunLight);
  const hemiLight = new THREE.HemisphereLight(0x6c96cc, 0x10203a, 0.72);
  scene.add(hemiLight);
  const rimDir = new THREE.DirectionalLight(0x7ac4ff, 0.42);
  rimDir.position.set(-18, 22, -24);
  scene.add(rimDir);

  // Shared geometries & sprite textures
  const sphereHi = new THREE.SphereGeometry(1, 36, 24);
  const sphereLo = new THREE.SphereGeometry(1, 14, 10);
  const shipGeo = buildShipGeometry();
  const stationGeo = buildStationGeometry();
  const ringHaloGeo = new THREE.RingGeometry(1.38, 1.56, 48);
  ringHaloGeo.rotateX(-Math.PI / 2);
  const glowTex = makeGlowTexture(128, false);
  const flareTex = makeGlowTexture(128, true);

  const matCyanShip = new THREE.MeshStandardMaterial({
    color: 0x62f4ff, emissive: 0x1ca8c8, emissiveIntensity: 0.7, roughness: 0.28, metalness: 0.65,
  });
  const matOrangeShip = new THREE.MeshStandardMaterial({
    color: 0xff9a4a, emissive: 0xc84d18, emissiveIntensity: 0.7, roughness: 0.28, metalness: 0.65,
  });
  const matCyanMine = new THREE.MeshStandardMaterial({
    color: 0x7ef8ff, emissive: 0x22c6e0, emissiveIntensity: 0.85, roughness: 0.3, metalness: 0.75,
  });
  const matOrangeMine = new THREE.MeshStandardMaterial({
    color: 0xffa858, emissive: 0xd95e1a, emissiveIntensity: 0.85, roughness: 0.3, metalness: 0.75,
  });

  // Subtle 3D background starfield parallax layer
  const bgStarsGroup = new THREE.Group();
  {
    const r = seededRand(7741);
    const n = 520;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const th = r() * TAU;
      const ph = Math.acos(2 * r() - 1);
      const rad = 85 + r() * 75;
      pos[i * 3] = Math.sin(ph) * Math.cos(th) * rad;
      pos[i * 3 + 1] = Math.cos(ph) * rad;
      pos[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * rad;
      const warm = r() > 0.78;
      col[i * 3] = warm ? 1.0 : 0.72;
      col[i * 3 + 1] = warm ? 0.85 : 0.88;
      col[i * 3 + 2] = warm ? 0.68 : 1.0;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.PointsMaterial({
      size: 0.55,
      vertexColors: true,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
    bgStarsGroup.add(new THREE.Points(g, m));
  }
  scene.add(bgStarsGroup);

  // Dynamic system container (rebuilt whenever s.seed changes)
  const sysGroup = new THREE.Group();
  scene.add(sysGroup);

  // Dynamic per-frame fleets, stations, and comets container
  const dynGroup = new THREE.Group();
  scene.add(dynGroup);

  // Reusable dynamic object pools
  const mineMeshes = [
    Array.from({ length: 8 }, () => { const m = new THREE.Mesh(stationGeo, matCyanMine); m.visible = false; dynGroup.add(m); return m; }),
    Array.from({ length: 8 }, () => { const m = new THREE.Mesh(stationGeo, matOrangeMine); m.visible = false; dynGroup.add(m); return m; }),
  ];
  const pdGeo = new THREE.TorusGeometry(0.18, 0.045, 5, 10);
  const pdMeshes = [
    Array.from({ length: 6 }, () => { const m = new THREE.Mesh(pdGeo, matCyanMine); m.visible = false; dynGroup.add(m); return m; }),
    Array.from({ length: 6 }, () => { const m = new THREE.Mesh(pdGeo, matOrangeMine); m.visible = false; dynGroup.add(m); return m; }),
  ];
  const sbDisposables = [];
  const starbases = [
    buildStarbase3D(0, sbDisposables),
    buildStarbase3D(1, sbDisposables),
  ];
  starbases.forEach((sb) => { sb.visible = false; dynGroup.add(sb); });
  const ftlBeacons = Array.from({ length: 3 }, () => {
    const g = new THREE.Group();
    const tGeo = new THREE.TorusGeometry(0.72, 0.07, 8, 20);
    const tMat = new THREE.MeshBasicMaterial({ color: 0xc89eff, transparent: true, opacity: 0.88 });
    const coreG = new THREE.OctahedronGeometry(0.32, 0);
    const coreM = new THREE.MeshBasicMaterial({ color: 0x76f4ff, transparent: true, opacity: 0.85 });
    sbDisposables.push(tGeo, tMat, coreG, coreM);
    g.add(new THREE.Mesh(tGeo, tMat), new THREE.Mesh(coreG, coreM));
    g.visible = false;
    dynGroup.add(g);
    return g;
  });
  let shipMeshes = [[], []];
  let shipDisposables = [];
  let fleetBuildKey = '';
  function rebuildOrbitFleets(s) {
    for (const side of [0, 1]) {
      for (const m of shipMeshes[side]) dynGroup.remove(m);
      shipMeshes[side] = [];
    }
    for (const d of shipDisposables) d?.dispose?.();
    shipDisposables = [];
    for (let side = 0; side < 2; side++) {
      const fl = designFleet(s, side);
      for (let j = 0; j < 8; j++) {
        const bp = fl.classes[j % fl.classes.length];
        const m = buildModularShip3D(bp, shipDisposables);
        m.scale.multiplyScalar(0.55);
        m.visible = false;
        dynGroup.add(m);
        shipMeshes[side].push(m);
      }
    }
  }

  const MAX_COMETS = 12;
  const COMET_ARC_SEGS = 64;
  const COMET_TAIL_PTS = 24;
  const cometPool = Array.from({ length: MAX_COMETS }, () => {
    const arcGeo = new THREE.BufferGeometry();
    arcGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((COMET_ARC_SEGS + 1) * 3), 3));
    const arcMat = new THREE.LineBasicMaterial({ color: 0x62f4ff, transparent: true, opacity: 0.74 });
    const arcLine = new THREE.Line(arcGeo, arcMat);
    arcLine.frustumCulled = false;
    arcLine.visible = false;
    dynGroup.add(arcLine);

    // Pre-intercept tug vector line + tug chevron + anti-solar 3D outgassing ion tail!
    const legGeo = new THREE.BufferGeometry();
    legGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    const legMat = new THREE.LineBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.72 });
    const legLine = new THREE.Line(legGeo, legMat);
    legLine.frustumCulled = false;
    legLine.visible = false;
    dynGroup.add(legLine);

    const tugShip = new THREE.Mesh(shipGeo, matCyanShip);
    tugShip.scale.setScalar(1.35);
    tugShip.visible = false;
    dynGroup.add(tugShip);

    const ionGeo = new THREE.BufferGeometry();
    ionGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    const ionMat = new THREE.LineBasicMaterial({ color: 0x7ef6ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending });
    const ionLine = new THREE.Line(ionGeo, ionMat);
    ionLine.frustumCulled = false;
    ionLine.visible = false;
    dynGroup.add(ionLine);

    const tailGeo = new THREE.BufferGeometry();
    tailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(COMET_TAIL_PTS * 3), 3));
    const tailCol = new Float32Array(COMET_TAIL_PTS * 3);
    tailGeo.setAttribute('color', new THREE.BufferAttribute(tailCol, 3));
    const tailMat = new THREE.PointsMaterial({
      size: 1.05,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const tailPts = new THREE.Points(tailGeo, tailMat);
    tailPts.frustumCulled = false;
    tailPts.visible = false;
    dynGroup.add(tailPts);

    const headMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const head = new THREE.Mesh(sphereLo, headMat);
    head.scale.setScalar(0.24);
    head.visible = false;
    dynGroup.add(head);

    const comaMat = new THREE.SpriteMaterial({
      map: glowTex, color: 0x62f4ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const coma = new THREE.Sprite(comaMat);
    coma.scale.set(1.65, 1.65, 1);
    coma.visible = false;
    dynGroup.add(coma);

    return { arcGeo, arcMat, arcLine, legGeo, legMat, legLine, tugShip, ionGeo, ionMat, ionLine, tailGeo, tailCol, tailMat, tailPts, head, headMat, coma, comaMat };
  });

  // Tracked system records
  let builtSeed = null;
  let sysDisposables = [];
  let starEntries = [];
  let planetEntries = [];
  let beltMeshes = [];
  let extraSpin = [];   // v0.52: scattered disk and Oort cloud drift
  let wanderers = [];   // v0.52: long-period comets on inclined and retrograde Kepler orbits
  const strayTags = [];   // v0.58: inbound strays, tagged on the HUD
  // v0.58: a wanderer's look. Plain: the v0.52 white head and blue tail. Classed: the same art controls a thrown comet
  // carries (live/comet/catalog.js): tint, ion tint, dust and sodium tails, fragments, a binary companion, a dark nucleus.
  function styleWanderer(w, e, id) {
    w.wid = id;
    const look = e && !e.plain ? cometClass(e.cls).look : null;
    w.look = look;
    const dark = !!(look && look.dark && look.gain < 0.1);
    w.head.material.color.set(look ? (dark ? '#6d625a' : look.tint || '#e6f7ff') : '#e6f7ff');
    w.head.material.blending = dark ? THREE.NormalBlending : THREE.AdditiveBlending;
    w.head.material.needsUpdate = true;
    w.head.scale.setScalar(0.95 * (look ? look.nucleus || 1 : 1) * (dark ? 0.6 : 1));
    w.tail.material.color.set(look && look.ionTint ? look.ionTint : '#9fd4ff');
    w.tail.visible = !look || (look.ion > 0.05 && look.gain > 0.05 && !dark);
    w.dust.visible = !!(look && look.dust > 0.5 && look.gain > 0.05 && !dark);
    w.sodium.visible = !!(look && look.sodium);
    const nf = look ? (look.fragments ? Math.min(3, look.fragments) : look.binary ? 1 : 0) : 0;
    w.frags.forEach((f, i) => { f.visible = i < nf; f.material.color.set(look && look.tint ? look.tint : '#e6f7ff'); });
  }
  // the dust tail curves behind the ion tail; the sodium tail sits between them; fragments trail the head
  function tailExtras(w, px, py, pz, r, len, tSec) {
    const ux = px / r, uy = py / r, uz = pz / r, sx = -uz, sz = ux;
    const set = (l, bend, k) => { if (!l.visible) return; const a = l.geometry.attributes.position.array; a[0] = px; a[1] = py; a[2] = pz; a[3] = px + (ux + sx * bend) * len * k; a[4] = py + uy * len * k; a[5] = pz + (uz + sz * bend) * len * k; l.geometry.attributes.position.needsUpdate = true; };
    set(w.dust, 0.38, 0.8 * (w.look ? w.look.dust : 1)); set(w.sodium, 0.17, 0.9);
    w.frags.forEach((f, i) => { if (!f.visible) return; const off = (i + 1) * 0.42; f.position.set(px - ux * off + (w.look && w.look.binary ? Math.cos(tSec * 3) * 0.3 : 0), py - uy * off, pz - uz * off + (w.look && w.look.binary ? Math.sin(tSec * 3) * 0.3 : 0)); });
  }

  function clearSystem() {
    while (sysGroup.children.length) sysGroup.remove(sysGroup.children[0]);
    for (const d of sysDisposables) {
      if (d && typeof d.dispose === 'function') d.dispose();
    }
    sysDisposables = [];
    starEntries = [];
    planetEntries = [];
    beltMeshes = [];
    extraSpin = [];
    wanderers = [];
  }

  function buildSystem(s) {
    clearSystem();
    builtSeed = s.seed;
    const rng = seededRand((s.seed | 0) ^ 0x41a7);

    // 1. Stars (1..5)
    const stars = Array.isArray(s.stars) && s.stars.length ? s.stars : [{ type: 'Yellow star', m: 1, color: '#ffe09d', tilt: 0 }];
    sunLight.color.set(stars[0].color || '#ffe09d');
    for (let i = 0; i < stars.length; i++) {
      const st = stars[i];
      const mat = makeStarMaterial(st.color || '#ffe09d');
      sysDisposables.push(mat);
      const rad = stars.length > 1 ? (0.72 + Math.min(0.45, (st.m || 1) * 0.2)) : (1.28 + Math.min(0.45, (st.m || 1) * 0.16));
      const mesh = new THREE.Mesh(sphereHi, mat);
      mesh.scale.setScalar(rad);
      sysGroup.add(mesh);

      const coronaMat = new THREE.SpriteMaterial({
        map: glowTex,
        color: new THREE.Color(st.color || '#ffe09d'),
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      sysDisposables.push(coronaMat);
      const corona = new THREE.Sprite(coronaMat);
      corona.scale.setScalar(rad * 5.6);
      sysGroup.add(corona);

      const flareMat = new THREE.SpriteMaterial({
        map: flareTex,
        color: new THREE.Color(st.color || '#ffe09d'),
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      sysDisposables.push(flareMat);
      const flare = new THREE.Sprite(flareMat);
      flare.scale.set(rad * 11.5, rad * 3.8, 1);
      sysGroup.add(flare);

      starEntries.push({ data: st, mesh, mat, corona, flare, orbitR: stars.length > 1 ? 1.55 + (i % 2) * 0.55 : 0 });
    }

    // 2. Asteroid Ore Belt & Kuiper Ice Belt (3D particle clouds)
    const buildBelt = (au, count, spreadFrac, incSpread, colorA, colorB, size, tag) => {
      const baseR = radialDist(au, s.outer);
      const pos = new Float32Array(count * 3);
      const col = new Float32Array(count * 3);
      const cA = new THREE.Color(colorA);
      const cB = new THREE.Color(colorB);
      const tmp = new THREE.Color();
      for (let i = 0; i < count; i++) {
        const ang = rng() * TAU;
        const r = baseR * (1 + (rng() - 0.5) * spreadFrac);
        const y = (rng() - 0.5) * incSpread * (0.4 + rng() * 0.9);
        pos[i * 3] = Math.cos(ang) * r;
        pos[i * 3 + 1] = y;
        pos[i * 3 + 2] = Math.sin(ang) * r;
        tmp.copy(cA).lerp(cB, rng());
        col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const mat = new THREE.PointsMaterial({
        size,
        map: glowTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      });
      const pts = new THREE.Points(geo, mat);
      sysGroup.add(pts);
      sysDisposables.push(geo, mat);
      beltMeshes.push({ pts, baseR, tag, speed: tag === 'ORE BELT' ? 0.018 : 0.006 });
    };

    buildBelt(s.dust || 3, 720, 0.24, 0.9, '#c89b6e', '#e7c698', 0.28, 'ORE BELT');
    buildBelt(s.belt || 40, 1150, 0.26, 2.2, '#629cc8', '#b8e8ff', 0.32, 'KUIPER BELT');

    // v0.52 (claude, handoff, Douglas): out-of-plane structure worth a full 3D rotation.
    const pointCloud = (n, place, colA, colB, size, opacity, speed, crisp = false) => {
      const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), c = new THREE.Color(), cb = new THREE.Color(colB), v = new THREE.Vector3();
      for (let i = 0; i < n; i++) {
        place(v); pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z;
        c.set(colA).lerp(cb, rng()); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      // crisp = unmapped additive points, like the background stars: the soft glow map fades to nothing at a distance
      const mat = crisp ? new THREE.PointsMaterial({ size: crisp === 'px' ? 1.7 : size, sizeAttenuation: crisp !== 'px', vertexColors: true, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending })
        : new THREE.PointsMaterial({ size, map: glowTex, vertexColors: true, transparent: true, opacity, depthWrite: false });
      const pts = new THREE.Points(geo, mat); sysGroup.add(pts); sysDisposables.push(geo, mat); extraSpin.push({ obj: pts, speed });
    };
    // Scattered disk: Kuiper objects on orbits inclined up to about +-35 degrees, random nodes.
    const kR = radialDist(s.belt || 40, s.outer);
    pointCloud(560, (v) => {
      const inc = (rng() - 0.5) * 1.22, node = rng() * TAU, th = rng() * TAU, r = kR * (1.05 + rng() * 0.55);
      const x0 = Math.cos(th) * r, z0 = Math.sin(th) * r, y1 = z0 * Math.sin(inc), z1 = z0 * Math.cos(inc);
      v.set(x0 * Math.cos(node) - z1 * Math.sin(node), y1, x0 * Math.sin(node) + z1 * Math.cos(node));
    }, '#86b8dc', '#e3f4ff', 0.34, 0.75, 0.004, true);
    // Oort cloud: an isotropic shell at the system's real cloud distance (log scale), comets' far reservoir.
    const oR = radialDist(Math.max(s.cloud || 4000, (s.outer || 40) * 1.6), s.outer);
    pointCloud(1700, (v) => {
      const u = rng() * 2 - 1, ph = rng() * TAU, rr = oR * (0.9 + rng() * 0.32), q = Math.sqrt(1 - u * u);
      v.set(q * Math.cos(ph) * rr, u * rr, q * Math.sin(ph) * rr);
    }, '#8fb0d8', '#eef5ff', 0.42, 0.8, 0.0015, 'px');   // constant pixel size: an even haze from inside the cloud or outside it
    // Wandering long-period comets: eccentric orbits, steep or retrograde inclinations, Kepler-timed (fast at perihelion).
    // v0.58: they are the sim's wanderers (s.wild, live/src/strays.js): six in a quiet system, up to 36 in a young one.
    // Most stay plain white; a few wear a real class. One may turn inward and strike (drawn in the inbound pass below).
    const nW = Math.max(6, Math.min(36, (s.wild && s.wild.length) || 6));
    for (let k = 0; k < nW; k++) {
      const wr = k < 6 ? rng : seededRand(((s.seed | 0) ^ 0x77aa) + k * 7919);   // the first six keep their v0.52 orbits
      const q = 1.4 + wr() * 3.2, apo = kR * (1.1 + wr() * 0.9), a = (q + apo) / 2, e = (apo - q) / (apo + q);
      const inc = (wr() < 0.3 ? Math.PI - (0.2 + wr() * 0.9) : 0.35 + wr() * 1.15) * (wr() < 0.5 ? 1 : -1);
      const headMat = new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color('#e6f7ff'), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
      const head = new THREE.Sprite(headMat); head.scale.setScalar(0.95); sysGroup.add(head);
      const line = (hex, op) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)); const m = new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }); const l = new THREE.Line(g, m); sysGroup.add(l); sysDisposables.push(g, m); return l; };
      const tail = line(0x9fd4ff, 0.75), dust = line(0xffd9a0, 0.55), sodium = line(0xffd84a, 0.6);
      dust.visible = false; sodium.visible = false;
      const frags = [0, 1, 2].map(() => { const m = new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color('#e6f7ff'), transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }); const sp = new THREE.Sprite(m); sp.scale.setScalar(0.4); sp.visible = false; sysGroup.add(sp); sysDisposables.push(m); return sp; });
      sysDisposables.push(headMat);
      wanderers.push({ a, e, inc, node: wr() * TAU, argp: wr() * TAU, phase: wr(), period: 50 + wr() * 90, head, tail, dust, sodium, frags, wid: null, look: null, inbound: null });
    }

    // 3. Planets, inclined orbital rings, atmospheres, Saturn rings, moons
    const planets = Array.isArray(s.planets) ? s.planets : [];
    const tmpV = new THREE.Vector3();
    for (let i = 0; i < planets.length; i++) {
      const b = planets[i];
      const R = radialDist(b.a, s.outer);
      const omega = rng() * TAU;
      const vKind = planetVisualKind(b, s.civs);

      // Inclined 3D orbital line
      const segs = 128;
      const linePts = new Float32Array(segs * 3);
      for (let k = 0; k < segs; k++) {
        orbitPos3(R, (k / segs) * TAU, b.tilt, omega, tmpV);
        linePts[k * 3] = tmpV.x;
        linePts[k * 3 + 1] = tmpV.y;
        linePts[k * 3 + 2] = tmpV.z;
      }
      const lineGeo = new THREE.BufferGeometry();
      lineGeo.setAttribute('position', new THREE.BufferAttribute(linePts, 3));
      const lineCol = b.side === 0 ? 0x52f2ff : b.side === 1 ? 0xff9244 : 0x5b7ea2;
      const lineMat = new THREE.LineBasicMaterial({
        color: lineCol,
        transparent: true,
        opacity: b.side >= 0 ? 0.68 : 0.26,
      });
      const orbitLine = new THREE.LineLoop(lineGeo, lineMat);
      sysGroup.add(orbitLine);
      sysDisposables.push(lineGeo, lineMat);

      // Planet group
      const pGroup = new THREE.Group();
      const rad = b.side >= 0 ? 0.96 : (b.kind === 'Gas' || b.kind === 'Ringed' ? 0.78 : 0.48);

      const { map, emissiveMap } = makePlanetTextures(vKind, ((s.seed | 0) * 31 + i * 17) | 0, b.side);
      sysDisposables.push(map);
      if (emissiveMap) sysDisposables.push(emissiveMap);

      const pMat = new THREE.MeshStandardMaterial({
        map,
        emissive: emissiveMap ? new THREE.Color(0xffffff) : new THREE.Color(0x000000),
        emissiveMap: emissiveMap || null,
        emissiveIntensity: emissiveMap ? 1.15 : 0,
        roughness: vKind === 'Ice' || vKind === 'Ocean' ? 0.36 : 0.72,
        metalness: vKind === 'Iron' ? 0.55 : 0.08,
      });
      sysDisposables.push(pMat);

      const pMesh = new THREE.Mesh(sphereHi, pMat);
      pMesh.scale.setScalar(rad);
      pMesh.rotation.z = (rng() - 0.5) * 0.48;
      pGroup.add(pMesh);

      // Photorealistic Rayleigh Fresnel atmosphere shell
      const atmoMat = makeAtmosphereMaterial(atmoColorFor(b, s.civs), b.side >= 0 ? 1.12 : 0.72);
      sysDisposables.push(atmoMat);
      const atmoMesh = new THREE.Mesh(sphereHi, atmoMat);
      atmoMesh.scale.setScalar(rad * 1.16);
      pGroup.add(atmoMesh);

      // Rings for 'Ringed' planets (or inhabited giant moon host!)
      const hasRings = b.kind === 'Ringed' || (b.side === 1 && /Giant/.test(b.kind || ''));
      if (hasRings) {
        const ringGeo = makePlanetaryRingGeometry(rad * 1.38, rad * 2.45, 72);
        const ringTex = makeRingTexture(i * 13 + s.seed, b.side === 1 ? [255, 178, 118] : [232, 202, 160]);
        const ringMat = new THREE.MeshStandardMaterial({
          map: ringTex,
          transparent: true,
          side: THREE.DoubleSide,
          roughness: 0.75,
          metalness: 0.05,
          depthWrite: false,
        });
        sysDisposables.push(ringGeo, ringTex, ringMat);
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.rotation.x = 0.32;
        ringMesh.rotation.z = -0.22;
        pGroup.add(ringMesh);
      }

      // Target reticle halo for HOME (cyan) and RIVAL (orange)
      let reticle = null;
      if (b.side >= 0) {
        const retMat = new THREE.MeshBasicMaterial({
          color: b.side === 0 ? 0x5df4ff : 0xff9848,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        sysDisposables.push(retMat);
        reticle = new THREE.Mesh(ringHaloGeo, retMat);
        reticle.scale.setScalar(rad * 1.05);
        pGroup.add(reticle);
      }

      // Orbiting 3D moons — every moon gets its own FreeOrion-inspired procedural surface texture!
      const moonCount = Math.min(4, Math.max(0, b.moons | 0));
      const moonBiomes = ['Barren', 'Tundra', 'Volcanic', 'Ocean', 'Toxic', 'Desert', 'Radiated', 'Swamp', 'Terran', 'Iron'];
      const moons = [];
      for (let m = 0; m < moonCount; m++) {
        // v0.55 (claude): a typed moon wears its type (live/src/strategy.js MOON_TYPES)
        const MOON_TEX = { icy: 'Ice', captured: 'Barren', geyser: 'Tundra', subocean: 'Ice', tidalfire: 'Volcanic', hazy: 'Toxic', retrograde: 'Tundra', shepherd: 'Barren', trojan: 'Iron', binary: 'Barren', rubble: 'Barren', submoon: 'Radiated' };
        const typed = Array.isArray(b.moonTypes) ? MOON_TEX[b.moonTypes[m]] : null;
        const pickR = rng();
        const mKind = (m === 0 && b.side === 1 && /moon/i.test(b.kind || ''))
          ? (s.civs?.[1]?.kind === 'cloud' ? 'Toxic' : s.civs?.[1]?.kind === 'jungle' ? 'Swamp' : s.civs?.[1]?.kind || 'Terran')
          : typed || moonBiomes[Math.floor(pickR * moonBiomes.length)];
        const mTex = makePlanetTextures(mKind, ((s.seed | 0) * 53 + i * 29 + m * 13) | 0, -1);
        sysDisposables.push(mTex.map);
        if (mTex.emissiveMap) sysDisposables.push(mTex.emissiveMap);
        const mMat = new THREE.MeshStandardMaterial({
          map: mTex.map,
          emissive: mTex.emissiveMap ? new THREE.Color(0xffffff) : new THREE.Color(0x000000),
          emissiveMap: mTex.emissiveMap || null,
          emissiveIntensity: mTex.emissiveMap ? 1.05 : 0,
          roughness: mKind === 'Ocean' || mKind === 'Tundra' ? 0.42 : 0.82,
          metalness: mKind === 'Iron' ? 0.5 : 0.08,
        });
        sysDisposables.push(mMat);
        const mMesh = new THREE.Mesh(sphereLo, mMat);
        const mr = 0.13 + rng() * 0.09;
        mMesh.scale.setScalar(mr);
        pGroup.add(mMesh);
        moons.push({
          mesh: mMesh,
          dist: rad * (1.75 + m * 0.48),
          speed: 0.0005 + m * 0.00022,
          phase: rng() * TAU,
          inc: (rng() - 0.5) * 0.38,
        });
      }

      sysGroup.add(pGroup);
      planetEntries.push({ body: b, R, omega, group: pGroup, mesh: pMesh, rad, reticle, moons, pos: new THREE.Vector3() });
    }
  }

  // Camera orbit interaction (pointer drag + wheel zoom, layered cleanly over `tilt` parameter)
  let userYaw = 0.42;
  let userPitchOffset = 0;
  // v0.52 (claude, handoff, Douglas): left-drag is a full 3D trackball (any yaw or pitch, over the poles, from below).
  // The turntable below stays the default view and returns when main.js changes `tilt` (Tilt button).
  let orient = null, lastTiltSeen = null, lastPitch = 0.55;
  const tbQ = new THREE.Quaternion(), tbAxis = new THREE.Vector3(), tbM = new THREE.Matrix4(), tbPos = new THREE.Vector3();
  const ORIGIN = new THREE.Vector3(0, 0, 0), WORLD_UP = new THREE.Vector3(0, 1, 0);
  let zoom = 1.0;
  let targetZoom = 1.0;
  let dragging = false;
  let activePointer = null;
  let lastX = 0;
  let lastY = 0;
  let disposed = false;
  let cssW = DEFAULT_W;
  let cssH = DEFAULT_H;
  let dpr = 1;
  let lastRenderOk = false;

  const syncSize = () => {
    const win = doc.defaultView || (typeof window !== 'undefined' ? window : null);
    dpr = Math.min(2, Math.max(1, (win && win.devicePixelRatio) || 1));
    cssW = Math.max(1, Math.round(root.clientWidth || container.clientWidth || DEFAULT_W));
    cssH = Math.max(1, Math.round(root.clientHeight || container.clientHeight || DEFAULT_H));
    if (renderer) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(cssW, cssH, false);
    } else {
      const nw = Math.round(cssW * dpr), nh = Math.round(cssH * dpr);
      if (glCanvas.width !== nw || glCanvas.height !== nh) {
        glCanvas.width = nw; glCanvas.height = nh;
      }
    }
    const hw = Math.round(cssW * dpr), hh = Math.round(cssH * dpr);
    if (hudCanvas.width !== hw || hudCanvas.height !== hh) {
      hudCanvas.width = hw; hudCanvas.height = hh;
    }
    camera.aspect = cssW / Math.max(1, cssH);
    camera.updateProjectionMatrix();
  };
  syncSize();

  const onPointerDown = (ev) => {
    if (ev.button !== undefined && ev.button !== 0) return;
    dragging = true;
    activePointer = ev.pointerId ?? null;
    lastX = ev.clientX;
    lastY = ev.clientY;
    root.style.cursor = 'grabbing';
    if (activePointer !== null && typeof root.setPointerCapture === 'function') {
      try { root.setPointerCapture(activePointer); } catch (_) {}
    }
  };
  const onPointerMove = (ev) => {
    if (!dragging) return;
    if (activePointer !== null && ev.pointerId !== undefined && ev.pointerId !== activePointer) return;
    const dx = ev.clientX - lastX;
    const dy = ev.clientY - lastY;
    lastX = ev.clientX;
    lastY = ev.clientY;
    if (!orient) {   // seed the trackball from the current turntable view
      tbPos.set(Math.cos(userYaw) * Math.cos(lastPitch), Math.sin(lastPitch), Math.sin(userYaw) * Math.cos(lastPitch));
      tbM.lookAt(tbPos, ORIGIN, WORLD_UP); orient = new THREE.Quaternion().setFromRotationMatrix(tbM);
    }
    tbAxis.set(0, 1, 0).applyQuaternion(orient); orient.premultiply(tbQ.setFromAxisAngle(tbAxis, -dx * 0.0068));
    tbAxis.set(1, 0, 0).applyQuaternion(orient); orient.premultiply(tbQ.setFromAxisAngle(tbAxis, -dy * 0.0068));
    orient.normalize();
  };
  const onPointerUp = (ev) => {
    if (!dragging) return;
    if (activePointer !== null && ev.pointerId !== undefined && ev.pointerId !== activePointer) return;
    dragging = false;
    root.style.cursor = 'grab';
    if (activePointer !== null && typeof root.releasePointerCapture === 'function') {
      try { root.releasePointerCapture(activePointer); } catch (_) {}
    }
    activePointer = null;
  };
  const onWheel = (ev) => {
    if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
    const delta = Math.sign(ev.deltaY || 0);
    targetZoom = Math.max(0.55, Math.min(2.1, targetZoom * (1 + delta * 0.1)));
  };

  root.addEventListener('pointerdown', onPointerDown);
  root.addEventListener('pointermove', onPointerMove);
  root.addEventListener('pointerup', onPointerUp);
  root.addEventListener('pointercancel', onPointerUp);
  root.addEventListener('wheel', onWheel, { passive: false });

  let ro = null;
  if (typeof ResizeObserver === 'function') {
    ro = new ResizeObserver(() => syncSize());
    ro.observe(root);
  }

  // Scratch vectors to keep hot render() GC-free
  const projV = new THREE.Vector3();
  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vCtrl = new THREE.Vector3();
  const vTmp = new THREE.Vector3();
  const vAhead = new THREE.Vector3();
  const vShip = new THREE.Vector3();
  const cometLabelSlots = Array.from({ length: MAX_COMETS }, () => ({ pos: new THREE.Vector3(), eta: 0, color: CYAN }));

  function projectToScreen(vec3) {
    projV.copy(vec3).project(camera);
    if (projV.z > 1 || projV.z < -1) return null;
    return [
      (projV.x * 0.5 + 0.5) * cssW,
      (-projV.y * 0.5 + 0.5) * cssH,
    ];
  }

  function evalCometCurve(a, b, tiltDeg, side, t, out) {
    const omt = 1 - t;
    const midX = (a.x + b.x) * 0.5;
    const midY = (a.y + b.y) * 0.5 + (side ? -1 : 1) * (4.4 + Math.abs(tiltDeg || 0) * 0.08);
    const midZ = (a.z + b.z) * 0.5 + Math.sin((tiltDeg || 0) * 0.05) * 3.8;
    out.set(
      omt * omt * a.x + 2 * omt * t * midX + t * t * b.x,
      omt * omt * a.y + 2 * omt * t * midY + t * t * b.y,
      omt * omt * a.z + 2 * omt * t * midZ + t * t * b.z
    );
    return out;
  }

  function drawHudOverlay(s, ends3, cometLabels) {
    if (!hudCtx) return;
    hudCtx.save();
    hudCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    hudCtx.clearRect(0, 0, cssW, cssH);

    // Belt labels + claimed off-world colony/outpost badges (v0.54 4X named-body beacons!)
    hudCtx.font = '600 10px Consolas, monospace';
    hudCtx.fillStyle = 'rgba(164, 198, 226, 0.78)';
    for (const bm of beltMeshes) {
      const ang = bm.tag === 'KUIPER BELT' ? 1.05 : -1.25;
      vTmp.set(Math.cos(ang) * bm.baseR, 0.3, Math.sin(ang) * bm.baseR);
      const sp = projectToScreen(vTmp);
      if (sp && sp[0] > 12 && sp[0] < cssW - 84 && sp[1] > 16 && sp[1] < cssH - 12) {
        hudCtx.fillText(bm.tag, sp[0], sp[1]);
      }
    }
    for (const pe of planetEntries) {
      if (pe.body.side !== -1) continue;
      if (pe.body.colony !== undefined || pe.body.outpost !== undefined) {
        const sp = projectToScreen(pe.pos);
        if (!sp || (sp[0] > cssW - 252 && sp[1] > cssH - 172)) continue;
        const owner = pe.body.colony !== undefined ? pe.body.colony : pe.body.outpost;
        const tag = pe.body.colony !== undefined ? 'COL' : 'OUTPOST';
        hudCtx.fillStyle = owner === 0 ? CYAN : ORANGE;
        hudCtx.fillText(`${tag} ${String(pe.body.name || '').toUpperCase()}`, Math.max(8, Math.min(cssW - 110, sp[0] + 8)), Math.max(14, sp[1] - 6));
      }
    }

    // Late-game FTL multi-star warp-gate labels along system rim
    if (s.ftlUnlocked && Array.isArray(s.neighbors)) {
      hudCtx.font = 'bold 10px Consolas, monospace';
      for (let k = 0; k < Math.min(3, s.neighbors.length); k++) {
        const nb = s.neighbors[k];
        const bg = ftlBeacons[k];
        if (!bg || !bg.visible) continue;
        const sp = projectToScreen(bg.position);
        if (!sp || (sp[0] > cssW - 252 && sp[1] > cssH - 172)) continue;
        hudCtx.fillStyle = '#d4b2ff';
        hudCtx.fillText(`FTL → ${nb.name.toUpperCase()} (${nb.ly} LY)`, Math.max(8, Math.min(cssW - 145, sp[0] + 10)), Math.max(14, sp[1] - 6));
      }
    }

    // v0.58: stray tags (amber: a comet that belongs to no one)
    hudCtx.font = 'bold 11px Consolas, monospace';
    for (const tg of strayTags) {
      const sp = projectToScreen(tg.pos);
      if (!sp) continue;
      hudCtx.fillStyle = '#ffcf6a';
      const tx = Math.min(cssW - 84, Math.max(8, sp[0] + 10));
      let ty = Math.min(cssH - 8, Math.max(14, sp[1] - 8));
      if (tx + 70 > cssW - 252 && ty > cssH - 172) ty = cssH - 178;   // clear of the tactical inset, as the badges are
      hudCtx.fillText(tg.text, tx, ty);
    }
    // Comet ETA tags
    hudCtx.font = 'bold 11px Consolas, monospace';
    for (const cl of cometLabels) {
      const sp = projectToScreen(cl.pos);
      if (!sp) continue;
      hudCtx.fillStyle = cl.color;
      hudCtx.fillText(`${cl.eta} y`, Math.min(cssW - 58, Math.max(8, sp[0] + 10)), Math.min(cssH - 8, Math.max(14, sp[1] - 8)));
    }

    // HOME (cyan) and RIVAL (orange) callout badges with anti-overlap protection
    const placed = [];
    for (let i = 0; i < 2; i++) {
      const p3 = ends3[i];
      const civ = s.civs && s.civs[i];
      if (!p3 || !civ) continue;
      const sp = projectToScreen(p3);
      if (!sp) continue;

      const color = i === 0 ? CYAN : ORANGE;
      const tag = i === 0 ? 'HOME' : 'RIVAL';
      const boxW = 128;
      const boxH = 42;
      const onRight = sp[0] < cssW - 190;
      const bx = Math.max(12, Math.min(cssW - boxW - 12, onRight ? sp[0] + 30 : sp[0] - boxW - 30));
      let by = Math.max(12, Math.min(cssH - boxH - 12, sp[1] + (i === 1 ? 18 : -52)));
      // v0.54 deferral fix: keep HOME / RIVAL badges clear of the bottom-right #tac tactical inset!
      if (bx + boxW > cssW - 252 && by + boxH > cssH - 172) {
        by = Math.max(12, cssH - 172 - boxH - 10);
      }
      for (const prev of placed) {
        if (Math.abs(bx - prev.bx) < boxW + 8 && Math.abs(by - prev.by) < boxH + 6) {
          by = by >= prev.by ? Math.min(cssH - boxH - 12, prev.by + boxH + 10) : Math.max(12, prev.by - boxH - 10);
        }
      }
      placed.push({ bx, by });
      const anchorX = onRight ? bx : bx + boxW;
      const anchorY = by + boxH * 0.5;

      // Crisp leader line
      hudCtx.strokeStyle = i === 0 ? 'rgba(93, 244, 255, 0.72)' : 'rgba(255, 152, 72, 0.72)';
      hudCtx.lineWidth = 1.25;
      hudCtx.beginPath();
      hudCtx.moveTo(sp[0], sp[1]);
      hudCtx.lineTo(anchorX, anchorY);
      hudCtx.stroke();

      // Target pip
      hudCtx.fillStyle = color;
      hudCtx.beginPath();
      hudCtx.arc(sp[0], sp[1], 3.2, 0, TAU);
      hudCtx.fill();

      // Badge backdrop + accent border
      hudCtx.fillStyle = 'rgba(6, 18, 34, 0.88)';
      hudCtx.fillRect(bx, by, boxW, boxH);
      hudCtx.strokeStyle = i === 0 ? 'rgba(93, 244, 255, 0.65)' : 'rgba(255, 152, 72, 0.65)';
      hudCtx.lineWidth = 1;
      hudCtx.strokeRect(bx + 0.5, by + 0.5, boxW - 1, boxH - 1);
      hudCtx.fillStyle = color;
      hudCtx.fillRect(bx, by, 3, boxH);

      hudCtx.font = 'bold 11px Consolas, monospace';
      hudCtx.fillStyle = color;
      hudCtx.fillText(`${tag} / ${Math.round(civ.hp)}`, bx + 9, by + 16);
      hudCtx.font = 'bold 14px Consolas, monospace';
      hudCtx.fillStyle = '#f4f7fb';
      hudCtx.fillText(String(civ.name || tag).toUpperCase().slice(0, 12), bx + 9, by + 34);
    }

    hudCtx.restore();
  }

  function render(s, now = 0, tilt = 0.45) {
    if (disposed || !s) return;
    if (root.clientWidth > 0 && (root.clientWidth !== cssW || root.clientHeight !== cssH)) {
      syncSize();
    }
    if (builtSeed !== s.seed) buildSystem(s);

    // Smooth wheel zoom + camera positioning driven by tilt (0.2..0.75 rad) + user pointer drag
    zoom += (targetZoom - zoom) * 0.16;
    const tSec = (Number(now) || 0) * 0.001;
    const baseTilt = Math.max(0.18, Math.min(0.85, Number.isFinite(Number(tilt)) ? Number(tilt) : 0.45));
    const pitch = Math.max(0.12, Math.min(1.38, baseTilt * 1.15 + userPitchOffset));
    const dist = 48.5 * zoom;
    lastPitch = pitch;
    if (lastTiltSeen !== null && Math.abs(baseTilt - lastTiltSeen) > 1e-6) orient = null;   // Tilt returns to the turntable
    lastTiltSeen = baseTilt;
    if (orient) {
      camera.position.set(0, 0, dist).applyQuaternion(orient);
      camera.up.set(0, 1, 0).applyQuaternion(orient);
    } else {
      camera.up.set(0, 1, 0);
      camera.position.set(
        Math.cos(userYaw) * Math.cos(pitch) * dist,
        Math.sin(pitch) * dist,
        Math.sin(userYaw) * Math.cos(pitch) * dist
      );
    }
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();

    // Update stars (multi-star barycentric orbit + photosphere animation)
    for (let i = 0; i < starEntries.length; i++) {
      const se = starEntries[i];
      se.mat.uniforms.uTime.value = tSec;
      const ang = (i * TAU) / starEntries.length + tSec * 0.22;
      const sx = Math.cos(ang) * se.orbitR;
      const sInc = ((se.data.tilt || 0) * Math.PI) / 180;   // v0.52: a true inclined stellar orbit (was a 0.45 squash)
      const sy = Math.sin(ang) * se.orbitR * Math.sin(sInc);
      const sz = Math.sin(ang) * se.orbitR * Math.cos(sInc);
      se.mesh.position.set(sx, sy, sz);
      se.mesh.rotation.y = tSec * 0.18;
      se.corona.position.set(sx, sy, sz);
      se.flare.position.set(sx, sy, sz);
    }

    // Slow belt drift
    for (const bm of beltMeshes) {
      bm.pts.rotation.y = tSec * bm.speed;
    }
    for (const xs of extraSpin) xs.obj.rotation.y = tSec * xs.speed;
    // v0.52: wandering comets. Mean anomaly to eccentric anomaly by Newton steps; the tail points away from the star, longer when closer.
    // v0.58: each wears the look of its wanderer in s.wild (a plain white Halley-type, or rarely a real class).
    for (let wk = 0; wk < wanderers.length; wk++) {
      const w = wanderers[wk], we = s.wild && s.wild[wk];
      const st = (s.strays || []).find((x) => x.slot === wk && x.target && x.target.kind !== 'garrison' && x.target.kind !== 'system');
      const want = st ? 'st' + st.n : we ? we.id : -1;
      if (w.wid !== want) styleWanderer(w, st ? { cls: st.cls, plain: st.plain } : we, want);
      if (!st) w.inbound = null;
      const M = TAU * ((tSec / w.period + w.phase) % 1);
      let E = M; for (let it = 0; it < 6; it++) E -= (E - w.e * Math.sin(E) - M) / (1 - w.e * Math.cos(E));
      const xo = w.a * (Math.cos(E) - w.e), yo = w.a * Math.sqrt(1 - w.e * w.e) * Math.sin(E);
      const cw = Math.cos(w.argp), sw = Math.sin(w.argp), x1 = xo * cw - yo * sw, z1 = xo * sw + yo * cw;
      const y2 = z1 * Math.sin(w.inc), z2 = z1 * Math.cos(w.inc), cn = Math.cos(w.node), sn = Math.sin(w.node);
      const px = x1 * cn - z2 * sn, pz = x1 * sn + z2 * cn, r = Math.hypot(px, y2, pz) || 1, len = Math.min(5.5, 14 / r);
      w.head.position.set(px, y2, pz);
      const arr = w.tail.geometry.attributes.position.array;
      arr[0] = px; arr[1] = y2; arr[2] = pz; arr[3] = px + (px / r) * len; arr[4] = y2 + (y2 / r) * len; arr[5] = pz + (pz / r) * len;
      w.tail.geometry.attributes.position.needsUpdate = true;
      tailExtras(w, px, y2, pz, r, len, tSec);
    }

    // Update planets, moons, and track HOME / RIVAL 3D coordinates
    const ends3 = [null, null];
    for (let i = 0; i < planetEntries.length; i++) {
      const pe = planetEntries[i];
      const period = Math.max(0.01, pe.body.period || 1);
      const theta = (pe.body.phase || 0) + TAU * (((s.t || 0) % period) / period);
      orbitPos3(pe.R, theta, pe.body.tilt, pe.omega, pe.pos);
      pe.group.position.copy(pe.pos);
      pe.mesh.rotation.y = tSec * (0.28 + (i % 3) * 0.08);
      if (pe.reticle) {
        const pulse = pe.rad * (1.05 + Math.sin(tSec * 3.0 + pe.body.side) * 0.09);
        pe.reticle.scale.setScalar(pulse);
      }
      for (const mn of pe.moons) {
        const ma = mn.phase + (Number(now) || 0) * mn.speed;
        mn.mesh.position.set(
          Math.cos(ma) * mn.dist,
          Math.sin(ma) * mn.dist * mn.inc,
          Math.sin(ma) * mn.dist
        );
      }
      if (pe.body.side === 0 || pe.body.side === 1) {
        ends3[pe.body.side] = pe.pos;
      }
    }

    // Rebuild actual 3D modular alien fleet meshes when seed or tech tier updates
    const fKey = `${s.seed}:${s.civs?.[0]?.tech || 0}:${s.civs?.[1]?.tech || 0}`;
    if (fKey !== fleetBuildKey && s.civs?.length >= 2) {
      fleetBuildKey = fKey;
      rebuildOrbitFleets(s);
    }

    // Update FTL Warp-Gate jump beacons at system perimeter once full FTL unlocks
    for (let k = 0; k < ftlBeacons.length; k++) {
      const nb = s.ftlUnlocked && Array.isArray(s.neighbors) ? s.neighbors[k] : null;
      const bg = ftlBeacons[k];
      if (nb) {
        const gr = 24.5;
        bg.position.set(Math.cos(nb.angle) * gr, Math.sin(tSec * 1.1 + k) * 0.65, Math.sin(nb.angle) * gr);
        bg.rotation.y = tSec * 0.9 + k;
        bg.rotation.x = Math.sin(tSec * 0.6 + k) * 0.4;
        bg.visible = true;
      } else {
        bg.visible = false;
      }
    }

    // Update mining outposts along the Ore Belt, 3D Orbital Starbases & modular alien fleets around HOME / RIVAL
    const dustR = radialDist(s.dust || 3, s.outer);
    const civs = Array.isArray(s.civs) ? s.civs : [];
    for (let side = 0; side < 2; side++) {
      const c = civs[side];
      const mines = c ? Math.min(mineMeshes[side].length, Math.max(0, c.mines | 0)) : 0;
      for (let j = 0; j < mineMeshes[side].length; j++) {
        const m = mineMeshes[side][j];
        if (j < mines) {
          const ang = j * 2.4 + side * Math.PI + tSec * 0.04;
          m.position.set(Math.cos(ang) * dustR, Math.sin(ang * 2) * 0.28, Math.sin(ang) * dustR);
          m.rotation.y = tSec * 1.1 + j;
          m.rotation.x = tSec * 0.6;
          m.visible = true;
        } else {
          m.visible = false;
        }
      }

      // 3D Orbital Starbase Hub (rotates in close orbit whenever faction builds PD or fleets!)
      // v0.55 (claude): the hub takes the body plan's architecture (hive cells, aerie spire, coral shell...)
      if (c) {
        const want = c.machine ? 'machine' : (CLADES[c.clade]?.base.style || 'orbital');
        if (starbases[side].userData.style !== want) {
          const old = starbases[side];
          const nb = buildStyledStarbase(THREE, want, side, sbDisposables);
          nb.scale.setScalar(0.62); nb.visible = old.visible; nb.userData.style = want;
          dynGroup.remove(old); dynGroup.add(nb); starbases[side] = nb;
        }
      }
      const sb = starbases[side];
      if (sb && c && ends3[side] && ((c.pd || 0) > 0 || (c.ships || 0) >= 2)) {
        const a = tSec * 0.45 + side * Math.PI;
        sb.position.set(ends3[side].x + Math.cos(a) * 1.72, ends3[side].y + 0.48, ends3[side].z + Math.sin(a) * 1.72);
        sb.rotation.y = tSec * 0.85;
        sb.visible = true;
      } else if (sb) {
        sb.visible = false;
      }

      // Close-orbit Point-Defense satellite ring (v0.53 Serendipity continuum)
      const pdCount = c && ends3[side] ? Math.min(pdMeshes[side].length, Math.max(0, c.pd | 0)) : 0;
      for (let j = 0; j < pdMeshes[side].length; j++) {
        const pm = pdMeshes[side][j];
        if (j < pdCount) {
          const a = -tSec * 1.15 + j * (TAU / Math.max(1, pdCount));
          pm.position.set(ends3[side].x + Math.cos(a) * 1.48, ends3[side].y + Math.sin(a * 2) * 0.24, ends3[side].z + Math.sin(a) * 1.48);
          pm.rotation.y = a;
          pm.visible = true;
        } else {
          pm.visible = false;
        }
      }

      const ships = c && ends3[side] ? Math.min(shipMeshes[side].length, Math.max(0, c.ships | 0)) : 0;
      for (let j = 0; j < shipMeshes[side].length; j++) {
        const sh = shipMeshes[side][j];
        if (j < ships) {
          const orbR = 2.35 + (j % 3) * 0.55;
          const a = tSec * 0.58 * (side ? -1 : 1) + j * (TAU / Math.max(1, ships));
          const yOff = Math.sin(a * 2 + j) * 0.48;
          vShip.set(
            ends3[side].x + Math.cos(a) * orbR,
            ends3[side].y + yOff,
            ends3[side].z + Math.sin(a) * orbR
          );
          sh.position.copy(vShip);
          vAhead.set(
            ends3[side].x + Math.cos(a + (side ? -0.14 : 0.14)) * orbR,
            ends3[side].y + Math.sin((a + 0.14) * 2 + j) * 0.48,
            ends3[side].z + Math.sin(a + (side ? -0.14 : 0.14)) * orbR
          );
          sh.lookAt(vAhead);
          sh.rotateY(-Math.PI * 0.5);
          sh.visible = true;
        } else {
          sh.visible = false;
        }
      }
    }

    // v0.58: inbound strays. The wanderer leaves its orbit from wherever it is and falls toward what it will strike.
    strayTags.length = 0;
    for (let wk = 0; wk < wanderers.length; wk++) {
      const w = wanderers[wk];
      const st = (s.strays || []).find((x) => x.slot === wk && x.target && x.target.kind !== 'garrison' && x.target.kind !== 'system');
      if (!st) continue;
      if (!w.inbound || w.inbound.n !== st.n) w.inbound = { n: st.n, start: w.head.position.clone() };
      const tg = st.target, to = new THREE.Vector3();
      if (tg.kind === 'base' || tg.kind === 'pd' || tg.kind === 'fleet') { if (ends3[tg.side]) to.copy(ends3[tg.side]); }
      else if (tg.kind === 'mines') { const ang = tg.side * Math.PI + tSec * 0.04; to.set(Math.cos(ang) * dustR, 0.2, Math.sin(ang) * dustR); }
      else if (planetEntries[tg.planet]) to.copy(planetEntries[tg.planet].pos);
      const p = Math.max(0, Math.min(1, (s.t - st.spotted) / Math.max(1, st.end - st.spotted))), q = p ** 1.7;
      const at = w.inbound.start.clone().lerp(to, q); at.y += Math.sin(q * Math.PI) * 2.2;
      w.head.position.copy(at);
      const r = Math.max(1, at.length()), len = Math.min(5.5, 14 / r);
      const arr = w.tail.geometry.attributes.position.array;
      arr[0] = at.x; arr[1] = at.y; arr[2] = at.z; arr[3] = at.x + (at.x / r) * len; arr[4] = at.y + (at.y / r) * len; arr[5] = at.z + (at.z / r) * len;
      w.tail.geometry.attributes.position.needsUpdate = true;
      tailExtras(w, at.x, at.y, at.z, r, len, tSec);
      w.head.scale.setScalar(1.25 + Math.sin(tSec * 6) * 0.2);
      strayTags.push({ pos: at, text: 'STRAY ' + Math.max(0, Math.round(st.end - s.t)) + ' y' });
    }

    // Update in-flight 3D snowball/comet trajectories (with spaceship intercept dogleg & anti-solar outgassing) + nuclear missiles!
    const flights = Array.isArray(s.flight) ? s.flight : [];
    const cometLabels = [];
    for (let idx = 0; idx < MAX_COMETS; idx++) {
      const slot = cometPool[idx];
      const f = flights[idx];
      if (!f || !ends3[f.side] || !ends3[1 - f.side]) {
        slot.arcLine.visible = false;
        slot.legLine.visible = false;
        slot.tugShip.visible = false;
        slot.ionLine.visible = false;
        slot.tailPts.visible = false;
        slot.head.visible = false;
        slot.coma.visible = false;
        continue;
      }

      const isMissile = f.kind === 'missile';
      vA.copy(ends3[f.side]);
      vB.copy(ends3[1 - f.side]);
      // Multi-target nuclear missiles aim at actual enemy asteroid mines or off-world colonies!
      if (isMissile && f.targetKind === 'mines') {
        const ang = (1 - f.side) * Math.PI + tSec * 0.04;
        vB.set(Math.cos(ang) * dustR, 0.2, Math.sin(ang) * dustR);
      } else if (isMissile && f.targetKind === 'colony') {
        const colBody = planetEntries.find((pe) => pe.body.colony === 1 - f.side);
        if (colBody) vB.copy(colBody.pos);
      }

      // Comet origin variation: spaceship intercepts wandering comet at a sharp 3D vectoring elbow (vKnee)!
      let hasDogleg = !isMissile && f.intercept;
      if (hasDogleg) {
        const kr = radialDist(f.intercept.r, s.outer);
        const srcAng = Math.atan2(vA.z, vA.x);
        orbitPos3(kr, srcAng + f.intercept.angOff, f.intercept.tilt, 0.4, vShip);
        // vShip now holds the sharp intercept elbow vKnee!
        const legArr = slot.legGeo.attributes.position.array;
        legArr[0] = vA.x; legArr[1] = vA.y; legArr[2] = vA.z;
        legArr[3] = vShip.x; legArr[4] = vShip.y; legArr[5] = vShip.z;
        slot.legGeo.attributes.position.needsUpdate = true;
        slot.legMat.color.setHex(f.side ? 0xffb36b : 0x8ef6ff);
        slot.legLine.visible = true;
        slot.tugShip.material = f.side ? matOrangeShip : matCyanShip;
        slot.tugShip.position.copy(vShip);
        slot.tugShip.lookAt(vB);
        slot.tugShip.visible = true;
        vA.copy(vShip); // Main comet trajectory starts sharply from the intercept elbow!
      } else {
        slot.legLine.visible = false;
        slot.tugShip.visible = false;
      }

      const p = Math.max(0, Math.min(1, (s.t - f.start) / Math.max(1, f.end - f.start)));
      const hex = isMissile ? 0xffd258 : (f.side ? 0xff9848 : 0x5df4ff);
      slot.arcMat.color.setHex(hex);
      slot.comaMat.color.setHex(hex);

      const arcArr = slot.arcGeo.attributes.position.array;
      for (let k = 0; k <= COMET_ARC_SEGS; k++) {
        evalCometCurve(vA, vB, isMissile ? (f.tilt || 0) * 0.35 : f.tilt, f.side, k / COMET_ARC_SEGS, vCtrl);
        arcArr[k * 3] = vCtrl.x;
        arcArr[k * 3 + 1] = vCtrl.y;
        arcArr[k * 3 + 2] = vCtrl.z;
      }
      slot.arcGeo.attributes.position.needsUpdate = true;

      // Head position
      evalCometCurve(vA, vB, isMissile ? (f.tilt || 0) * 0.35 : f.tilt, f.side, p, vCtrl);
      slot.head.position.copy(vCtrl);
      slot.head.scale.setScalar(isMissile ? 0.19 : 0.25);
      slot.coma.position.copy(vCtrl);
      const starDist = Math.max(1.2, vCtrl.length());
      const outgas = isMissile ? 0.7 : Math.min(2.6, 12.5 / starDist);
      const pulse = (isMissile ? 1.1 : 1.2 + outgas * 0.55) + Math.sin(tSec * 8 + idx) * 0.2;
      slot.coma.scale.set(pulse, pulse, 1);

      // 3D anti-solar ion outgassing tail for comets (pointing directly away from the star, growing dramatically near perihelion!)
      if (!isMissile && outgas > 0.55) {
        const iArr = slot.ionGeo.attributes.position.array;
        const len = Math.min(6.2, outgas * 2.2);
        iArr[0] = vCtrl.x; iArr[1] = vCtrl.y; iArr[2] = vCtrl.z;
        iArr[3] = vCtrl.x + (vCtrl.x / starDist) * len;
        iArr[4] = vCtrl.y + (vCtrl.y / starDist) * len;
        iArr[5] = vCtrl.z + (vCtrl.z / starDist) * len;
        slot.ionGeo.attributes.position.needsUpdate = true;
        slot.ionLine.visible = true;
      } else {
        slot.ionLine.visible = false;
      }

      // Tapered glowing dust / exhaust trail along path
      const tArr = slot.tailGeo.attributes.position.array;
      const baseR = isMissile ? 1.0 : (f.side ? 1.0 : 0.36);
      const baseG = isMissile ? 0.82 : (f.side ? 0.60 : 0.96);
      const baseB = isMissile ? 0.32 : (f.side ? 0.28 : 1.0);
      for (let k = 0; k < COMET_TAIL_PTS; k++) {
        const frac = k / (COMET_TAIL_PTS - 1);
        const tp = Math.max(0, p - frac * (isMissile ? 0.12 : 0.18));
        evalCometCurve(vA, vB, isMissile ? (f.tilt || 0) * 0.35 : f.tilt, f.side, tp, vTmp);
        tArr[k * 3] = vTmp.x;
        tArr[k * 3 + 1] = vTmp.y;
        tArr[k * 3 + 2] = vTmp.z;
        const fade = (1 - frac) * (1 - frac);
        slot.tailCol[k * 3] = baseR * fade;
        slot.tailCol[k * 3 + 1] = baseG * fade;
        slot.tailCol[k * 3 + 2] = baseB * fade;
      }
      slot.tailGeo.attributes.position.needsUpdate = true;
      slot.tailGeo.attributes.color.needsUpdate = true;

      slot.arcLine.visible = true;
      slot.tailPts.visible = true;
      slot.head.visible = true;
      slot.coma.visible = true;

      const cl = cometLabelSlots[cometLabels.length];
      cl.pos.copy(vCtrl);
      cl.eta = (isMissile ? 'NUK ' : hasDogleg ? 'VEC ' : '') + Math.max(0, Math.round(f.end - s.t));
      cl.color = isMissile ? '#ffd258' : (f.side ? ORANGE : CYAN);
      cometLabels.push(cl);
    }

    if (renderer) {
      renderer.render(scene, camera);
    }
    drawHudOverlay(s, ends3, cometLabels);
    lastRenderOk = true;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    if (ro) { ro.disconnect(); ro = null; }
    root.removeEventListener('pointerdown', onPointerDown);
    root.removeEventListener('pointermove', onPointerMove);
    root.removeEventListener('pointerup', onPointerUp);
    root.removeEventListener('pointercancel', onPointerUp);
    root.removeEventListener('wheel', onWheel);

    clearSystem();
    sphereHi.dispose();
    sphereLo.dispose();
    shipGeo.dispose();
    stationGeo.dispose();
    pdGeo.dispose();
    ringHaloGeo.dispose();
    glowTex.dispose();
    flareTex.dispose();
    matCyanShip.dispose();
    matOrangeShip.dispose();
    matCyanMine.dispose();
    matOrangeMine.dispose();
    for (const d of sbDisposables) d?.dispose?.();
    for (const d of shipDisposables) d?.dispose?.();
    for (const slot of cometPool) {
      slot.arcGeo.dispose(); slot.arcMat.dispose();
      slot.legGeo.dispose(); slot.legMat.dispose();
      slot.ionGeo.dispose(); slot.ionMat.dispose();
      slot.tailGeo.dispose(); slot.tailMat.dispose();
      slot.headMat.dispose(); slot.comaMat.dispose();
    }
    bgStarsGroup.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
    if (renderer) {
      renderer.dispose();
      renderer = null;
    }
    if (root.parentNode === container) {
      container.removeChild(root);
    }
  }

  function selfCheck() {
    if (disposed) return false;
    if (!root.parentNode) return false;
    if (!glCanvas || !hudCanvas) return false;
    if (builtSeed !== null && (starEntries.length < 1 || planetEntries.length < 2)) return false;
    // In a real browser/Electron DOM, verify WebGL initialized cleanly (Node mock DOM has no WebGL)
    const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined' && !window.__SPACE_MOCK_DOM__;
    if (isBrowser && !webglOk) return false;
    return true;
  }

  // v0.52 test hook (read-only inspection by tools and probes), like window.cold
  if (typeof window !== 'undefined') window.__coldSpace = { sysGroup, camera, stats: () => ({ extra: extraSpin.length, wanderers: wanderers.length }) };
  return { render, dispose, selfCheck };
}
