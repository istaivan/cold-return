// Cold Return • live/impact/view.js
// Photorealistic 3D Three.js planetary comet impact animation tailored by WMD payload (Rime, Bloom, Ember, Veil)
// and struck world's biome & biosphere, displayed immediately above the mutation trait selection cards.

import * as THREE from '../space/vendor/three.module.min.js';
import { makePlanetTextures, makeGlowTexture } from '../space/textures.js';
import { makeAtmosphereMaterial } from '../space/shaders.js';
import { fx as lookFx } from '../src/looks.js';

const PAYLOAD_FX = [
  {
    id: 'rime',
    label: 'Cryo-Glacial Shockfront',
    bolide: '#b8fbff',
    wave: '#70f2ff',
    scar: '#d4fcff',
    atmo: '#5ce8ff',
    aftermath: {
      ice:      'Flash-freeze pressure rings fracture the outer crust; Cryosiphon brine colonies seal deeper vaults and evolve.',
      ocean:    'Kilometer-scale sea-ice sheets surge across the pelagic basins; Bathycorona shoals dive toward thermal vents.',
      volcanic: 'Superheated steam geysers erupt where glacier meets basalt; Pyroclast carapaces temper in the sudden quench.',
      cloud:    'Hailstorms shred the upper deck; Aeronaut floaters ride violent downdrafts into denser warm strata.',
      desert:   'Frost-cracked dunes fuse into glass; the burrow-towns seal their doors.',
      jungle:   'Canopy rivers freeze in their beds; whole forests shatter like crystal.',
      crystal:  'The glass plains ring for days; facets fracture into razor fields.',
    },
  },
  {
    id: 'bloom',
    label: 'Bioluminescent Spore Canopy',
    bolide: '#76ffbe',
    wave: '#40f0a8',
    scar: '#52ffb8',
    atmo: '#4ce8b0',
    aftermath: {
      ice:      'Luminous dream-spores frost every cryo-fissure; dormant Cryosiphon genes wake with uncanny traits.',
      ocean:    'Iridescent algal blooms sweep the abyssal currents; Bathycorona photophores pulse in new harmonic patterns.',
      volcanic: 'Extremophile symbionts colonize warm ash beds; Pyroclast iron scales sprout fluorescent crystalline filaments.',
      cloud:    'Floating spore-veils paint the jet streams emerald; Aeronaut sacs absorb exotic airborne catalysts.',
      desert:   'Dream-spores drift over the dunes; the sand-dwellers wake with new eyes.',
      jungle:   'The jungle drinks the spores and blooms in colours no one has named.',
      crystal:  'Spores lodge in every facet; the crystal sings a new and stranger note.',
    },
  },
  {
    id: 'ember',
    label: 'Pyroclastic Magma Cascade',
    bolide: '#ffaa44',
    wave: '#ff5e28',
    scar: '#ff7b30',
    atmo: '#ff6e36',
    aftermath: {
      ice:      'Molten basalt punches through kilometers of nitrogen ice; geyser plumes rain glassy slag across Cryosiphon cities.',
      ocean:    'Boiling shock-boils vaporize surface seas; Bathycorona abyssal reefs shelter beneath scalding thermoclines.',
      volcanic: 'Fresh caldera rifts split the basalt crust wide open; even hardened Pyroclast shells crack and re-forge.',
      cloud:    'Incandescent thermal updrafts ignite super-cyclones; Aeronaut flocks scatter to high polar eddies.',
      desert:   'Molten rain glazes the dunes; mesa cities burn behind their walls.',
      jungle:   'The canopy burns from the crown down; rivers boil beneath the smoke.',
      crystal:  'Magma floods the glass plains; spires melt and re-grow crooked.',
    },
  },
  {
    id: 'veil',
    label: 'Ionized Aurora Envelope',
    bolide: '#c488ff',
    wave: '#8c6eff',
    scar: '#7cf4ff',
    atmo: '#a478ff',
    aftermath: {
      ice:      'Global aurora arcs sweep pole-to-pole through the cryo-vaults, scrubbing shields and leaking sensor telemetry.',
      ocean:    'Electromagnetic storm curtains light the deep ocean violet; Bathycorona navigation pulses scramble and adapt.',
      volcanic: 'Ionized plasma dances across iron-rich caldera ridges; Pyroclast magnetic senses re-tune under the glare.',
      cloud:    'Upper-atmosphere lightning sheets bridge entire storm bands; Aeronaut electrostatic filaments supercharge.',
      desert:   'Aurora sheets dance over the salt flats; every compass in the dunes spins.',
      jungle:   'The canopy glows violet; the forest signals scramble and re-tune.',
      crystal:  'Ion storms light every facet; the lattice hums with stolen telemetry.',
    },
  },
];

/**
 * Computes exact impact latitude/longitude from the comet's real orbital inclination & planetary rotation at impact year,
 * then inspects the actual rendered equirectangular texture pixel neighborhood at (u, v) to classify the struck locale
 * (continent, coastal shelf, island, deep ocean, polar ice cap, caldera rift, cryo-basin, or storm band).
 */
export function computeImpactLocale(s, f, struckSide) {
  const struck = s.civs[struckSide];
  const body = s.planets.find((p) => p.side === struckSide) || { phase: 0, period: 1, tilt: 0 };
  const polar = s.polar || 0;
  const effInc = polar ? Math.min(86, Math.max(58, polar - 4 + (f.tilt || 0) * 0.25)) : Math.max(-72, Math.min(72, (f.tilt || 0) * 1.15 + (body.tilt || 0) * 0.4));
  const latDeg = Math.max(-86, Math.min(86, effInc));
  const rotTurns = ((s.t || 0) * 365.25 / Math.max(0.4, body.period || 1)) + (body.phase || 0) * 57.3;
  const lonDeg = ((((rotTurns * 17.3 + (f.start || 0) * 3.1) % 360) + 540) % 360) - 180;

  const u = ((lonDeg + 180) / 360) % 1;
  const v = Math.max(0.01, Math.min(0.99, 0.5 - latDeg / 180));
  const texSeed = ((s.seed | 0) * 31 + (struckSide ? 7 : 0)) | 0;
  const texKind = { desert: 'Desert', jungle: 'Swamp', crystal: 'Crystal' }[struck.kind] || struck.kind;
  const { map, emissiveMap } = makePlanetTextures(texKind, texSeed, struckSide);
  const W = map.image.width, H = map.image.height, d = map.image.data;
  const px = Math.floor(u * W) % W, py = Math.floor(v * H) % H;
  const idx = (py * W + px) * 4;
  const r = d[idx], g = d[idx + 1], b = d[idx + 2];
  const em = emissiveMap ? emissiveMap.image.data[idx] + emissiveMap.image.data[idx + 1] : 0;

  // Check immediate neighborhood for coastline / island transition
  let waterNb = 0, landNb = 0;
  for (let dy = -3; dy <= 3; dy += 3) for (let dx = -4; dx <= 4; dx += 4) {
    const nx = (px + dx + W) % W, ny = Math.max(0, Math.min(H - 1, py + dy));
    const ni = (ny * W + nx) * 4;
    if (d[ni + 2] > d[ni] + 22 && d[ni + 2] > d[ni + 1]) waterNb++; else landNb++;
  }

  let locale = 'Equatorial Plains';
  const k = struck.kind;
  if (Math.abs(latDeg) > 64) {
    locale = k === 'cloud' ? 'Polar Vortex Deck' : k === 'volcanic' ? 'Polar Basalt Crown' : 'Polar Ice Cap';
  } else if (k === 'ocean') {
    if (b > r + 24 && b > g + 6) locale = landNb >= 2 ? 'Coastal Archipelago & Island Arc' : 'Deep Abyssal Ocean';
    else if (r > 195 && g > 205 && b > 215) locale = 'Cyclonic Cloud Deck Over Pelagic Basin';
    else locale = waterNb >= 2 ? 'Coastal Continental Shelf' : 'Interior Continental Highlands';
  } else if (k === 'volcanic') {
    locale = em > 110 || (r > 150 && r > b + 50) ? 'Active Magma Caldera Rift' : r > 70 ? 'Fractured Basalt Highlands' : 'Dark Obsidian Shield Plain';
  } else if (k === 'desert') {
    locale = r > 200 && g > 180 ? 'Salt Flat Basin' : r > 150 ? 'Endless Dune Sea' : 'Red Mesa Badlands';
  } else if (k === 'jungle') {
    locale = waterNb >= 2 ? 'River Delta Mangroves' : em > 60 ? 'Bioluminescent Spore Marsh' : g > r + 30 ? 'Canopy Basin' : 'Highland Cloud Forest';
  } else if (k === 'crystal') {
    locale = em > 120 ? 'Singing Spire Field' : b > 200 ? 'Glass Plains' : 'Geode Badlands';
  } else if (k === 'cloud') {
    locale = Math.abs(latDeg) < 22 ? 'Equatorial Super-Cyclone Belt' : r > 170 ? 'High-Altitude Amber Cloud Deck' : 'Mid-Latitude Jet Stream Trough';
  } else {
    locale = em > 90 ? 'Cryo-Thermal Rift Colony' : b > 180 && r > 160 ? 'Nitrogen Ice Basin' : 'Cratered Frost Highlands';
  }

  const latStr = `${Math.abs(latDeg).toFixed(1)}° ${latDeg >= 0 ? 'N' : 'S'}`;
  const lonStr = `${Math.abs(lonDeg).toFixed(1)}° ${lonDeg >= 0 ? 'E' : 'W'}`;
  return { latDeg, lonDeg, u, v, locale, coordLabel: `${latStr}, ${lonStr}`, texSeed, map, emissiveMap };
}

export function aftermathText(payloadType, kind, machine = false, loc = null, phageMutated = null) {
  const fx = PAYLOAD_FX[Math.min(3, Math.max(0, payloadType | 0))];
  const where = loc ? `Strike at ${loc.coordLabel} (${loc.locale}) — ` : '';
  const mutNote = phageMutated
    ? ` BIO-PHAGE MUTATION ×${phageMutated.count} (${phageMutated.name}): ${phageMutated.desc}!`
    : '';
  if (machine) {
    return `${where}${fx.label}: orbital shockwaves scorch relay towers; machine arrays reroute around the scar and recompile chassis.${mutNote}`;
  }
  return `${where}${fx.label}: ${fx.aftermath[kind] || fx.aftermath.ice}${mutNote}`;
}

/**
 * Mounts a photorealistic 3D planetary comet impact cinematic inside `container` (960×185 CSS px),
 * rotating the 3D globe so the exact physics-computed (lat, lon) impact locale sits directly under the strike point!
 * Returns an idempotent cleanup() function.
 */
export function mountImpact(container, { seed = 171, payloadType = 0, targetKind = 'ice', targetSide = 1, localeInfo = null, hit = 18, clade = null, style = null, shock = null, natural = null } = {}) {
  // v0.56: one of eight framings (style) and eight shockwaves (shock), from live/src/looks.js
  const look = style || { id: 'ground', cam: [0, 3.1, 10.5], fov: 36, look: 2.2, time: 'day', grade: '' };
  const wave = (shock && shock.id) || 'dust';
  const doc = container.ownerDocument || document;
  const W = container.clientWidth || 960;
  const H = container.clientHeight || 200;
  // v0.58: natural = a stray comet that no one sent ({ tint, label }): a plain icy bolide in its class's colour
  const fx = natural ? { ...PAYLOAD_FX[0], label: natural.label || 'Stray comet', bolide: natural.tint || '#e6f7ff', wave: '#e4eeff', scar: '#3b2a20', atmo: '#9fd4ff' } : PAYLOAD_FX[Math.min(3, Math.max(0, payloadType | 0))];

  const canvas = doc.createElement('canvas');
  canvas.style.cssText = 'display:block;width:100%;height:100%;border-radius:5px';
  container.appendChild(canvas);

  let renderer = null;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(W, H, false);
    renderer.setClearColor(0x040b17, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
  } catch (_) {
    renderer = null;
  }

  const disposables = [];
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, W / Math.max(1, H), 0.1, 120);
  camera.position.set(0, 1.4, 8.2);
  camera.lookAt(0, 0.2, 0);

  scene.add(new THREE.HemisphereLight(0x88c0ff, 0x101c30, 0.75));
  const sun = new THREE.DirectionalLight(0xfff4df, 2.8);
  sun.position.set(-10, 7, 8);
  scene.add(sun);

  // Starfield backdrop
  {
    const n = 220;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = Math.sin(i * 19.1 + seed) * 43758.5453;
      const b = Math.sin(i * 41.7 + seed) * 43758.5453;
      pos[i * 3] = ((a - Math.floor(a)) - 0.5) * 42;
      pos[i * 3 + 1] = ((b - Math.floor(b)) - 0.5) * 14;
      pos[i * 3 + 2] = -14 - (i % 15);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ color: 0xd8eeff, size: 0.18, transparent: true, opacity: 0.78 });
    disposables.push(g, m);
    scene.add(new THREE.Points(g, m));
  }

  // Huge curved struck planet filling lower horizon, rotated to place the exact (latDeg, lonDeg) locale at the impact site!
  const planetR = 5.4;
  const planetCenter = new THREE.Vector3(0, -4.65, -0.8);
  const texPair = localeInfo?.map
    ? { map: localeInfo.map, emissiveMap: localeInfo.emissiveMap }
    : makePlanetTextures({ desert: 'Desert', jungle: 'Swamp', crystal: 'Crystal' }[targetKind] || targetKind, seed + 17, targetSide);
  const { map, emissiveMap } = texPair;
  disposables.push(map);
  if (emissiveMap) disposables.push(emissiveMap);

  const pGeo = new THREE.SphereGeometry(planetR, 44, 30);
  const pMat = new THREE.MeshStandardMaterial({
    map,
    emissive: emissiveMap ? new THREE.Color(0xffffff) : new THREE.Color(0x000000),
    emissiveMap: emissiveMap || null,
    emissiveIntensity: 0.9,
    roughness: targetKind === 'ice' || targetKind === 'ocean' ? 0.36 : 0.72,
    metalness: 0.08,
  });
  disposables.push(pGeo, pMat);
  const planet = new THREE.Mesh(pGeo, pMat);
  planet.position.copy(planetCenter);
  // Orient exact (latDeg, lonDeg) onto the upper-front impact point on the globe
  const baseLonRad = localeInfo ? -((localeInfo.lonDeg + 90) * Math.PI) / 180 : 0;
  const baseLatRad = localeInfo ? ((90 - localeInfo.latDeg) * Math.PI) / 180 - 0.16 : 0.4;
  planet.rotation.set(baseLatRad, baseLonRad, 0);
  scene.add(planet);

  // Atmospheric limb shell
  const aGeo = new THREE.SphereGeometry(planetR * 1.045, 36, 24);
  const aMat = makeAtmosphereMaterial(fx.atmo, 1.15);
  aMat.uniforms.uSunPos.value.set(-10, 7, 8);
  disposables.push(aGeo, aMat);
  const atmo = new THREE.Mesh(aGeo, aMat);
  atmo.position.copy(planetCenter);
  scene.add(atmo);

  // Exact impact point on upper curved horizon
  const impactPt = new THREE.Vector3(0.15, planetCenter.y + planetR * 0.985, planetCenter.z + planetR * 0.16);
  const entryStart = new THREE.Vector3(-4.6, 3.2, 1.4);

  // Incoming blazing bolide + fiery tail
  const glowTex = makeGlowTexture(128, false);
  disposables.push(glowTex);
  const bolideMat = new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(fx.bolide), blending: THREE.AdditiveBlending, depthWrite: false });
  disposables.push(bolideMat);
  const bolide = new THREE.Sprite(bolideMat);
  bolide.scale.set(1.2, 1.2, 1);
  scene.add(bolide);

  const trailGeo = new THREE.BufferGeometry().setFromPoints([entryStart.clone(), entryStart.clone()]);
  const trailMat = new THREE.LineBasicMaterial({ color: new THREE.Color(fx.bolide), transparent: true, opacity: 0.9 });
  disposables.push(trailGeo, trailMat);
  const trail = new THREE.Line(trailGeo, trailMat);
  scene.add(trail);

  // Expanding concentric seismic P-wave, S-wave, atmospheric blast & megatsunami rings hugging the planet surface!
  const isWater = targetKind === 'ocean' || /Ocean|Archipelago|Coastal/.test(localeInfo?.locale || '');
  const rings = [];
  for (let i = 0; i < 4; i++) {
    const isTsunami = isWater && i === 1;
    const rg = isTsunami
      ? new THREE.TorusGeometry(0.28, 0.11, 10, 48)
      : new THREE.RingGeometry(0.12, i === 2 ? 0.28 : 0.22, 48);
    rg.rotateX(-Math.PI / 2);
    const colHex = isTsunami ? '#40d8ff' : i === 0 ? fx.bolide : i === 3 ? '#ffd88a' : fx.wave;
    const rm = new THREE.MeshBasicMaterial({
      color: new THREE.Color(colHex),
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    disposables.push(rg, rm);
    const rMesh = new THREE.Mesh(rg, rm);
    rMesh.position.copy(impactPt);
    scene.add(rMesh);
    rings.push({ mesh: rMesh, mat: rm, delay: i * 0.16, isTsunami, speed: i === 0 ? 1.35 : i === 3 ? 1.65 : 1.0 });
  }

  // Translucent hemispherical atmospheric overpressure / shockwave dome
  const domeGeo = new THREE.SphereGeometry(0.45, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const domeMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(isWater ? '#78eeff' : fx.bolide),
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  disposables.push(domeGeo, domeMat);
  const blastDome = new THREE.Mesh(domeGeo, domeMat);
  blastDome.position.copy(impactPt);
  scene.add(blastDome);

  // Spreading biosphere alteration patch (frost sheet / spore bloom / molten caldera / aurora halo)
  const scarGeo = new THREE.SphereGeometry(0.95, 22, 16);
  const scarMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(fx.scar),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  disposables.push(scarGeo, scarMat);
  const scar = new THREE.Mesh(scarGeo, scarMat);
  scar.position.copy(impactPt);
  scar.scale.set(1, 0.22, 1);
  scene.add(scar);

  // Rising vacuum ejecta / spore / cinder particle plume
  const PCOUNT = 96;
  const pPos = new Float32Array(PCOUNT * 3);
  const pVel = [];
  for (let i = 0; i < PCOUNT; i++) {
    const a = (i / PCOUNT) * Math.PI * 2 + (i % 7) * 0.3;
    const sp = 0.6 + ((i * 37) % 100) / 100 * 2.2;
    pVel.push([Math.cos(a) * sp * 0.85, 0.9 + ((i * 53) % 100) / 100 * 2.1, Math.sin(a) * sp * 0.65]);
  }
  const ejGeo = new THREE.BufferGeometry();
  ejGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const ejMat = new THREE.PointsMaterial({
    size: 0.28,
    map: glowTex,
    color: new THREE.Color(fx.wave),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  disposables.push(ejGeo, ejMat);
  const ejecta = new THREE.Points(ejGeo, ejMat);
  scene.add(ejecta);

  // Flash light at crater
  const impactLight = new THREE.PointLight(new THREE.Color(fx.wave), 0, 22);
  impactLight.position.copy(impactPt).add(new THREE.Vector3(0, 0.6, 0.5));
  scene.add(impactLight);

  // ── ACT 1 SCENE (v0.55, claude): ground level at the exact struck spot. The ground is the planet's own surface,
  // sampled from its texture around (lat, lon) and raised into relief; the comet lands at ground zero on the horizon;
  // a flash, fireball and mushroom column rise; the shockwave and its dust wall roll across the terrain toward us.
  // Harder hits carry the wave farther: stragglers it overtakes are flung, tumble and break apart. Weak hits die out.
  const evacScene = new THREE.Scene();
  const skyHex = targetKind === 'volcanic' ? 0x1a0b09 : targetKind === 'cloud' ? 0x101d32 : targetKind === 'desert' ? 0x2a1a0c : targetKind === 'jungle' ? 0x0b1c12 : targetKind === 'crystal' ? 0x140c24 : 0x071324;
  const timeTint = { day: null, dusk: 0x3a1c12, night: 0x020409, storm: 0x161c24 }[look.time];
  const skyCol = new THREE.Color(skyHex); if (timeTint !== null && timeTint !== undefined) skyCol.lerp(new THREE.Color(timeTint), look.time === 'dusk' ? 0.6 : 0.8);
  evacScene.background = skyCol;
  evacScene.fog = new THREE.FogExp2(skyCol.getHex(), look.time === 'storm' ? 0.03 : 0.018);
  const hemi = new THREE.HemisphereLight(0xaad4ff, 0x182232, 0.95);
  evacScene.add(hemi);
  if (look.time === 'night') hemi.intensity = 0.25; else if (look.time === 'storm') hemi.intensity = 0.55; else if (look.time === 'dusk') hemi.color.set(0xffb48a);
  const evacSun = new THREE.DirectionalLight(look.time === 'dusk' ? 0xff9a5a : 0xfff0dc, look.time === 'night' ? 0.15 : look.time === 'storm' ? 0.45 : 1.1);
  evacSun.position.set(-12, 18, 10);
  evacScene.add(evacSun);
  const evacLight = new THREE.PointLight(new THREE.Color(fx.bolide), 4.5, 90);
  evacLight.position.set(-4, 7, -14);
  evacScene.add(evacLight);

  const GZ = new THREE.Vector3(0, 0, -26);            // ground zero, on the horizon
  const strength = Math.max(6, Math.min(60, hit || 18));
  const reach = 8 + strength * 0.55;                  // how far the shockwave carries before it dies out (hit 20: 19 units; hit 40: 30)
  const waveSpeed = 11;

  // Terrain patch: about ±7° of longitude and ±5° of latitude around the struck point, bilinear from the planet map
  const TN = 112, span = 84;
  const pmap = (localeInfo && localeInfo.map) || map;
  const pem = (localeInfo && localeInfo.emissiveMap) || emissiveMap;
  const PW = pmap.image.width, PH = pmap.image.height, pd = pmap.image.data, ped = pem ? pem.image.data : null;
  const u0 = localeInfo ? localeInfo.u : 0.5, v0 = localeInfo ? localeInfo.v : 0.45;
  const sampleAt = (data, u, v, ch) => {
    const x = (((u % 1) + 1) % 1) * PW - 0.5, y = Math.max(0, Math.min(PH - 1.001, v * PH - 0.5));
    const x0 = Math.floor(x), y0 = Math.floor(y), fx_ = x - x0, fy = y - y0;
    const ix = (xx, yy) => ((Math.max(0, Math.min(PH - 1, yy)) * PW + ((xx % PW) + PW) % PW) * 4 + ch);
    return (data[ix(x0, y0)] * (1 - fx_) + data[ix(x0 + 1, y0)] * fx_) * (1 - fy) + (data[ix(x0, y0 + 1)] * (1 - fx_) + data[ix(x0 + 1, y0 + 1)] * fx_) * fy;
  };
  const patchRGB = new Uint8Array(TN * TN * 4), patchEm = new Uint8Array(TN * TN * 4);
  const heights = new Float32Array((TN + 1) * (TN + 1));
  const water = new Uint8Array((TN + 1) * (TN + 1));
  const locale = (localeInfo && localeInfo.locale) || '';
  const isCloudDeck = targetKind === 'cloud';
  const reliefAmp = /Highlands|Crown|Basalt|Cratered|Shield/.test(locale) ? 3.4 : /Caldera|Rift/.test(locale) ? 2.6 : /Ice Cap|Basin/.test(locale) ? 1.6 : isCloudDeck ? 1.4 : 2.2;
  const nz = (x, z) => Math.sin(x * 0.37 + seed) * Math.cos(z * 0.29 - seed * 0.7) * 0.5 + Math.sin(x * 1.13 - z * 0.71 + seed * 0.3) * 0.22 + Math.sin(x * 2.9 + z * 3.1) * 0.06;
  const uvAt = (gx, gz) => [u0 + (gx / span) * (14 / 360), v0 + (gz / span) * (10 / 180)];
  for (let j = 0; j <= TN; j++) for (let i = 0; i <= TN; i++) {
    const gx = (i / TN - 0.5) * span, gz = (j / TN - 0.5) * span;
    const [u, v] = uvAt(gx, gz);
    const r = sampleAt(pd, u, v, 0), g = sampleAt(pd, u, v, 1), b = sampleAt(pd, u, v, 2);
    const lum = (r + g + b) / 765;
    const wet = !isCloudDeck && b > r + 18 && b > g - 4 && (targetKind === 'ocean' || targetKind === 'jungle' || /Ocean|Archipelago|Coastal|Shelf/.test(locale));
    water[j * (TN + 1) + i] = wet ? 1 : 0;
    heights[j * (TN + 1) + i] = wet ? -0.6 - lum * 0.4 : (lum - 0.35) * reliefAmp * 2 + nz(gx, gz) * reliefAmp * 0.6;
    if (i < TN && j < TN) {
      const k = (j * TN + i) * 4;
      patchRGB[k] = r; patchRGB[k + 1] = g; patchRGB[k + 2] = b; patchRGB[k + 3] = 255;
      if (ped) { patchEm[k] = sampleAt(ped, u, v, 0); patchEm[k + 1] = sampleAt(ped, u, v, 1); patchEm[k + 2] = sampleAt(ped, u, v, 2); patchEm[k + 3] = 255; }
    }
  }
  // the crater and its raised rim form where the comet lands
  const gzI = Math.round((GZ.x / span + 0.5) * TN), gzJ = Math.round((GZ.z / span + 0.5) * TN);
  const groundTex = new THREE.DataTexture(patchRGB, TN, TN, THREE.RGBAFormat);
  groundTex.colorSpace = THREE.SRGBColorSpace; groundTex.magFilter = THREE.LinearFilter; groundTex.minFilter = THREE.LinearFilter; groundTex.needsUpdate = true;
  const groundEm = ped ? new THREE.DataTexture(patchEm, TN, TN, THREE.RGBAFormat) : null;
  if (groundEm) { groundEm.needsUpdate = true; groundEm.magFilter = THREE.LinearFilter; }
  const gGeo = new THREE.PlaneGeometry(span, span, TN, TN);
  gGeo.rotateX(-Math.PI / 2);
  const gPos = gGeo.attributes.position;
  const baseY = new Float32Array(gPos.count);
  for (let k = 0; k < gPos.count; k++) {
    const x = gPos.getX(k), z = gPos.getZ(k);
    const i = Math.round((x / span + 0.5) * TN), j = Math.round((z / span + 0.5) * TN);
    baseY[k] = heights[Math.max(0, Math.min(TN, j)) * (TN + 1) + Math.max(0, Math.min(TN, i))];
    gPos.setY(k, baseY[k]);
  }
  gGeo.computeVertexNormals();
  const gMat = new THREE.MeshStandardMaterial({ map: groundTex, emissiveMap: groundEm, emissive: groundEm ? new THREE.Color(0xffffff) : new THREE.Color(0), emissiveIntensity: groundEm ? 0.8 : 0, roughness: targetKind === 'ice' ? 0.42 : 0.86, metalness: 0.04, flatShading: false });
  disposables.push(gGeo, gMat, groundTex);
  if (groundEm) disposables.push(groundEm);
  const ground = new THREE.Mesh(gGeo, gMat);
  evacScene.add(ground);
  // standing water where the map shows sea
  const anyWater = water.some((w) => w);
  let waterMesh = null;
  if (anyWater || targetKind === 'ocean') {
    const wGeo = new THREE.PlaneGeometry(span, span, 48, 48); wGeo.rotateX(-Math.PI / 2);
    const wMat = new THREE.MeshStandardMaterial({ color: 0x1d5f8c, roughness: 0.18, metalness: 0.3, transparent: true, opacity: 0.82 });
    disposables.push(wGeo, wMat);
    waterMesh = new THREE.Mesh(wGeo, wMat); waterMesh.position.y = -0.25; evacScene.add(waterMesh);
  }
  // cloud worlds: billows drifting over the deck
  const billows = [];
  if (isCloudDeck) {
    const bg = new THREE.SphereGeometry(1, 10, 8), bm = new THREE.MeshStandardMaterial({ color: 0xe8d8c4, roughness: 1, transparent: true, opacity: 0.55 });
    disposables.push(bg, bm);
    for (let k = 0; k < 26; k++) { const m = new THREE.Mesh(bg, bm); const a = k * 2.39; m.position.set(Math.cos(a) * (6 + k), 1.6 + (k % 4) * 0.6, -6 - (k % 9) * 4); m.scale.set(3 + (k % 3), 1.1, 2.4); evacScene.add(m); billows.push(m); }
  }
  // ground-zero label (DOM, over the canvas)
  const label = doc.createElement('div');
  label.style.cssText = 'position:absolute;left:12px;top:8px;font:600 11px/1.35 system-ui,sans-serif;letter-spacing:.06em;color:#dff6ff;text-shadow:0 1px 3px #000;pointer-events:none;opacity:.92';
  label.innerHTML = 'GROUND ZERO • ' + (localeInfo ? localeInfo.coordLabel + ' • ' + localeInfo.locale.toUpperCase() : 'IMPACT SITE');
  if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
  container.appendChild(label);

  const sceneRngPre = (k) => { const a = Math.sin((seed + k * 61.7) * 78.233) * 43758.5453; return a - Math.floor(a); };
  // The comet, its glare, the fireball and the mushroom column
  const skyBolide = new THREE.Sprite(bolideMat);
  skyBolide.scale.set(2.4, 2.4, 1);
  evacScene.add(skyBolide);
  const skyTailGeo = new THREE.ConeGeometry(0.95, 9.0, 10, 1, true);
  skyTailGeo.rotateZ(-Math.PI * 0.34);
  const skyTailMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(fx.wave), transparent: true, opacity: 0.42, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
  disposables.push(skyTailGeo, skyTailMat);
  const skyTail = new THREE.Mesh(skyTailGeo, skyTailMat);
  evacScene.add(skyTail);
  const flashMat = new THREE.SpriteMaterial({ map: glowTex, color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 });
  disposables.push(flashMat);
  const flash = new THREE.Sprite(flashMat); flash.position.copy(GZ).add(new THREE.Vector3(0, 2, 0)); evacScene.add(flash);
  const fireGeo = new THREE.SphereGeometry(1, 20, 14);
  const fireMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(fx.bolide), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  disposables.push(fireGeo, fireMat);
  const fireball = new THREE.Mesh(fireGeo, fireMat); fireball.position.copy(GZ); evacScene.add(fireball);
  // the column and its cap: soft smoke puffs that rise, spread and cool from fire to soot
  const smokeTex = (() => {
    const c = doc.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    for (let k = 0; k < 7; k++) { const x = 20 + Math.sin(k * 2.1 + seed) * 10 + 12, y = 20 + Math.cos(k * 1.7 + seed) * 10 + 12, r = 14 + (k % 3) * 5; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  disposables.push(smokeTex);
  const PUFFS = 70, puffs = [];
  const hot = new THREE.Color(fx.bolide), soot = new THREE.Color(targetKind === 'ice' ? 0x9aa8b8 : targetKind === 'desert' ? 0x8a6a48 : 0x4a3e3a);
  for (let k = 0; k < PUFFS; k++) {
    const m = new THREE.SpriteMaterial({ map: smokeTex, color: hot.clone(), transparent: true, opacity: 0, depthWrite: false });
    disposables.push(m);
    const sp = new THREE.Sprite(m); evacScene.add(sp);
    const capPuff = k >= PUFFS * 0.45;
    puffs.push({ sp, m, capPuff, a: sceneRngPre(k) * Math.PI * 2, r: sceneRngPre(k + 40), d: sceneRngPre(k + 80) * 0.6, s: 2 + sceneRngPre(k + 120) * 2.5 });
  }
  // The shockwave: a translucent dome front, a dust wall (a water wall at sea) that fades upward, and a ripple in the ground
  const isSea = anyWater && /Ocean|Archipelago|Coastal|Shelf/.test(locale) || targetKind === 'ocean';
  const waveDomeGeo = new THREE.SphereGeometry(1, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  const waveDomeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(isSea ? '#9fe8ff' : '#ffe6c2'), transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
  const wallTex = (() => {
    const c = doc.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 64, 0, 0); grad.addColorStop(0, 'rgba(255,255,255,0.95)'); grad.addColorStop(0.35, 'rgba(255,255,255,0.55)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 256, 64);
    g.globalCompositeOperation = 'destination-out';
    for (let k = 0; k < 90; k++) { const x = (k * 37.7) % 256, h = 20 + ((k * 13) % 40); g.fillStyle = 'rgba(0,0,0,' + (0.15 + (k % 5) * 0.08) + ')'; g.fillRect(x, 0, 2 + (k % 3), 64 - h); }
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.repeat.set(6, 1); return t;
  })();
  const dustGeo = new THREE.CylinderGeometry(1, 1, 1, 96, 1, true);
  dustGeo.translate(0, 0.5, 0);
  const dustMat = new THREE.MeshBasicMaterial({ map: wallTex, color: isSea ? 0xd8f4ff : targetKind === 'ice' ? 0xeef6ff : targetKind === 'desert' ? 0xd0a878 : targetKind === 'crystal' ? 0xd8c8ff : 0xa08a78, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  disposables.push(waveDomeGeo, waveDomeMat, dustGeo, dustMat, wallTex);
  const WAVE_COL = { condensation: 0xffffff, pyroclastic: 0x3a3230, fire: 0xff7a2a, water: 0xcff2ff, plasma: 0xb07aff, spores: 0x6dffb0, glass: 0xe8f4ff };
  if (WAVE_COL[wave] !== undefined) dustMat.color.setHex(WAVE_COL[wave]);
  if (wave === 'fire' || wave === 'plasma' || wave === 'spores') { dustMat.blending = THREE.AdditiveBlending; }
  if (wave === 'condensation') waveDomeMat.color.set('#ffffff');
  if (wave === 'plasma') waveDomeMat.color.set('#c9a0ff');
  // billows riding the front (pyroclastic surge, fire, spores), lightning arcs (plasma), flying shards (glass)
  const frontPuffs = [];
  if (wave === 'pyroclastic' || wave === 'fire' || wave === 'spores' || wave === 'condensation') {
    for (let k = 0; k < 48; k++) {
      const m = new THREE.SpriteMaterial({ map: smokeTex, color: new THREE.Color(wave === 'fire' ? 0xff8a3a : wave === 'spores' ? 0x7dffb6 : wave === 'condensation' ? 0xffffff : 0x4a403c), transparent: true, opacity: 0, depthWrite: false, blending: wave === 'pyroclastic' ? THREE.NormalBlending : THREE.AdditiveBlending });
      disposables.push(m); const sp = new THREE.Sprite(m); evacScene.add(sp); frontPuffs.push({ sp, m, a: (k / 48) * Math.PI * 2 + sceneRngPre(k + 300) * .2, h: sceneRngPre(k + 340) });
    }
  }
  let arcs = null;
  if (wave === 'plasma') {
    const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.BufferAttribute(new Float32Array(16 * 2 * 3), 3));
    const am = new THREE.LineBasicMaterial({ color: 0xe0c8ff, transparent: true, opacity: 0 }); disposables.push(ag, am);
    arcs = new THREE.LineSegments(ag, am); evacScene.add(arcs);
  }
  const shards = [];
  if (wave === 'glass') {
    const sg = new THREE.TetrahedronGeometry(0.22, 0), sm = new THREE.MeshStandardMaterial({ color: 0xe8f4ff, emissive: 0x8ab8ff, emissiveIntensity: 0.4, roughness: 0.1, metalness: 0.6, transparent: true, opacity: 0.9 });
    disposables.push(sg, sm);
    for (let k = 0; k < 60; k++) { const m = new THREE.Mesh(sg, sm); m.visible = false; evacScene.add(m); shards.push({ m, a: sceneRngPre(k + 400) * Math.PI * 2, v: 4 + sceneRngPre(k + 460) * 6, up: 1 + sceneRngPre(k + 520) * 3 }); }
  }
  const waveDome = new THREE.Mesh(waveDomeGeo, waveDomeMat); waveDome.position.copy(GZ); evacScene.add(waveDome);
  const dustWall = new THREE.Mesh(dustGeo, dustMat); dustWall.position.copy(GZ); evacScene.add(dustWall);

  // Species-accurate fleeing beings and vehicles. Some scenes, the wave catches the stragglers.
  const beingGeo = clade === 'avian' ? new THREE.ConeGeometry(0.12, 0.5, 4) : clade === 'insectoid' ? new THREE.CapsuleGeometry(0.1, 0.32, 3, 6) : clade === 'terrestrial' ? new THREE.BoxGeometry(0.22, 0.24, 0.46)
    : targetKind === 'ocean' ? new THREE.SphereGeometry(0.18, 8, 6) : targetKind === 'volcanic' ? new THREE.DodecahedronGeometry(0.19, 0) : targetKind === 'cloud' ? new THREE.BoxGeometry(0.42, 0.08, 0.16) : new THREE.ConeGeometry(0.14, 0.42, 5);
  const beingMat = new THREE.MeshStandardMaterial({ color: targetSide ? 0xff9a64 : 0x70f2ff, emissive: targetSide ? 0x802810 : 0x105870, emissiveIntensity: 0.35, roughness: 0.45 });
  const vehGeo = new THREE.BoxGeometry(0.55, 0.24, 1.05);
  const vehMat = new THREE.MeshStandardMaterial({ color: 0x3b4d62, emissive: new THREE.Color(fx.bolide), emissiveIntensity: 0.22, roughness: 0.4, metalness: 0.65 });
  disposables.push(beingGeo, beingMat, vehGeo, vehMat);
  const flies = isCloudDeck || clade === 'avian';
  const heightAt = (x, z) => {
    const i = Math.round((x / span + 0.5) * TN), j = Math.round((z / span + 0.5) * TN);
    if (i < 0 || j < 0 || i > TN || j > TN) return 0;
    const h = heights[j * (TN + 1) + i];
    return water[j * (TN + 1) + i] ? -0.2 : h;
  };
  // deterministic per scene: whether, and how many, are caught
  const sceneRng = (k) => { const a = Math.sin((seed + k * 97.13) * 12.9898) * 43758.5453; return a - Math.floor(a); };
  const fleeBeings = [];
  const isBloom = payloadType === 1;
  const sporeBulbGeo = isBloom ? new THREE.SphereGeometry(0.11, 7, 6) : null;
  const sporeHornGeo = isBloom ? new THREE.ConeGeometry(0.055, 0.34, 4) : null;
  const sporeMutMat = isBloom ? new THREE.MeshBasicMaterial({ color: 0x3eff9e, transparent: true, opacity: 0.92 }) : null;
  const sporeVioMat = isBloom ? new THREE.MeshBasicMaterial({ color: 0xd946ff, transparent: true, opacity: 0.88 }) : null;
  if (isBloom) disposables.push(sporeBulbGeo, sporeHornGeo, sporeMutMat, sporeVioMat);
  const mkEntity = (mesh, sx, sz, spd, vehicle) => {
    const d0 = Math.hypot(sx - GZ.x, sz - GZ.z);
    return { m: mesh, sx, sz, spd, vehicle, d0, dir: [(sx - GZ.x) / Math.max(0.1, d0), (sz - GZ.z) / Math.max(0.1, d0)], caught: -1, vel: null, spin: null, gone: false, phase: sx * 3.1 + sz };
  };
  for (let i = 0; i < 34; i++) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(beingGeo, beingMat));
    let mutGroup = null;
    if (isBloom) {
      mutGroup = new THREE.Group();
      const b1 = new THREE.Mesh(sporeBulbGeo, i % 2 ? sporeMutMat : sporeVioMat); b1.position.set(0.11, 0.24, 0.06);
      const b2 = new THREE.Mesh(sporeHornGeo, i % 2 ? sporeVioMat : sporeMutMat); b2.position.set(-0.08, 0.34, -0.04); b2.rotation.z = 0.42;
      const b3 = new THREE.Mesh(sporeHornGeo, sporeMutMat); b3.position.set(0.12, 0.32, -0.06); b3.rotation.z = -0.38;
      mutGroup.add(b1, b2, b3); mutGroup.scale.setScalar(0.001); g.add(mutGroup);
    }
    const sx = (sceneRng(i) - 0.5) * 22, sz = -18 + sceneRng(i + 50) * 16;
    evacScene.add(g);
    const e = mkEntity(g, sx, sz, 2.2 + (i % 5) * 0.55, false); e.mutGroup = mutGroup;
    fleeBeings.push(e);
  }
  const fleeVehicles = [];
  for (let i = 0; i < 10; i++) {
    const m = new THREE.Mesh(vehGeo, vehMat);
    const sx = (sceneRng(i + 200) - 0.5) * 18, sz = -16 + sceneRng(i + 300) * 12;
    evacScene.add(m);
    fleeVehicles.push(mkEntity(m, sx, sz, 4.6 + (i % 3) * 0.9, true));
  }
  // debris from whatever the wave destroys
  const DN = 260, dPos = new Float32Array(DN * 3), dVel = new Float32Array(DN * 3), dLife = new Float32Array(DN);
  const debGeo = new THREE.BufferGeometry(); debGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  const debMat = new THREE.PointsMaterial({ size: 0.26, color: new THREE.Color(fx.scar).lerp(new THREE.Color(0xffffff), 0.3), transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending });
  disposables.push(debGeo, debMat);
  const debris = new THREE.Points(debGeo, debMat); evacScene.add(debris);
  let dNext = 0;
  const burst = (p, n, speed) => { for (let k = 0; k < n; k++) { const q = dNext++ % DN; dPos[q * 3] = p.x; dPos[q * 3 + 1] = p.y + 0.2; dPos[q * 3 + 2] = p.z; const a = sceneRng(q + 900) * Math.PI * 2, up = 1.5 + sceneRng(q + 950) * 3; dVel[q * 3] = Math.cos(a) * speed; dVel[q * 3 + 1] = up; dVel[q * 3 + 2] = Math.sin(a) * speed; dLife[q] = 1.4 } };
  // ground-zero ejecta at the moment of impact
  const ejected = { done: false };
  let caughtCount = 0;
  // v0.56: modest and tasteful: only a few are caught, the rest shelter as the front passes over them
  const capBeings = Math.max(1, Math.min(4, Math.round(strength / 12) + (sceneRngPre(77) < 0.4 ? 1 : 0)));
  const capGear = Math.max(1, Math.min(3, Math.round(strength / 18) + (sceneRngPre(78) < 0.3 ? 1 : 0)));
  let caughtBeings = 0, caughtGear = 0;
  // equipment the wave can topple: masts, dishes, domes and cranes between ground zero and us
  const props = [];
  {
    const gm = new THREE.MeshStandardMaterial({ color: 0x8a96a8, roughness: 0.5, metalness: 0.6 }), lm = new THREE.MeshBasicMaterial({ color: new THREE.Color(fx.bolide) });
    disposables.push(gm, lm);
    const kinds = ['mast', 'dish', 'dome', 'crane', 'mast', 'dish'];
    for (let k = 0; k < 6; k++) {
      const g = new THREE.Group(), kind = kinds[k];
      if (kind === 'mast') { const a = new THREE.CylinderGeometry(0.05, 0.09, 3.2, 6); a.translate(0, 1.6, 0); const b = new THREE.SphereGeometry(0.1, 6, 4); b.translate(0, 3.25, 0); disposables.push(a, b); g.add(new THREE.Mesh(a, gm), new THREE.Mesh(b, lm)); }
      else if (kind === 'dish') { const a = new THREE.CylinderGeometry(0.06, 0.1, 1.2, 6); a.translate(0, 0.6, 0); const b = new THREE.ConeGeometry(0.7, 0.3, 14, 1, true); b.rotateX(-0.9); b.translate(0, 1.35, 0.1); disposables.push(a, b); g.add(new THREE.Mesh(a, gm), new THREE.Mesh(b, gm)); }
      else if (kind === 'dome') { const a = new THREE.SphereGeometry(0.9, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2); disposables.push(a); g.add(new THREE.Mesh(a, gm)); }
      else { const a = new THREE.BoxGeometry(0.16, 3.4, 0.16); a.translate(0, 1.7, 0); const b = new THREE.BoxGeometry(2.6, 0.14, 0.14); b.translate(0.9, 3.3, 0); disposables.push(a, b); g.add(new THREE.Mesh(a, gm), new THREE.Mesh(b, gm)); }
      const x = (sceneRngPre(k + 600) - 0.5) * 26, z = -20 + sceneRngPre(k + 640) * 20;
      g.position.set(x, 0, z); evacScene.add(g);
      const d = Math.hypot(x - GZ.x, z - GZ.z);
      props.push({ g, d, dir: [(x - GZ.x) / Math.max(.1, d), (z - GZ.z) / Math.max(.1, d)], fall: -1, gone: false });
    }
  }
  const ACT1 = 5.4, IMPACT_T = 2.1;
  const camBase = new THREE.Vector3(look.cam[0], look.cam[1], look.cam[2]);
  const lookY = look.look ?? 2.2;
  const lfx = lookFx(container, { fx: { ...(look.hud ? { hud: 1 } : {}), ...(look.weather === 'rain' ? { rain: 1 } : {}), ...(look.time === 'storm' ? { lightning: 1 } : {}), vignette: look.time === 'night' ? .6 : .25 } , grade: look.grade }, { w: W, h: H, z: 1, label: (localeInfo ? localeInfo.coordLabel : '') });
  lfx.grade(canvas);
  const resetEntity = (e) => { e.caught = -1; e.vel = null; e.gone = false; e.m.visible = true; e.m.rotation.set(0, 0, 0); e.m.scale.set(1, 1, 1); e.ducked = 0; };
  let lastCycle = -1;

  let disposed = false;
  let raf = 0;
  const start = performance.now();

  function tick(now) {
    if (disposed) return;
    // Two-act looping sequence (v0.55): Act 1 (0..5.4 s) ground zero at the struck spot: approach, impact, shockwave;
    // Act 2 (5.4..9.4 s) the high-orbit globe at the exact (lat, lon) with the WMD shockwave and biosphere aftermath.
    const cycle = ((now - start) * 0.001) % 9.4;
    planet.rotation.y = baseLonRad + (now - start) * 0.00003;
    if (cycle < lastCycle) { caughtBeings = 0; caughtGear = 0; for (const pr of props) { pr.fall = -1; pr.gone = false; pr.g.visible = true; pr.g.rotation.set(0, 0, 0); } for (const e of fleeBeings) resetEntity(e); for (const e of fleeVehicles) resetEntity(e); ejected.done = false; dLife.fill(0); caughtCount = 0; for (let k = 0; k < gPos.count; k++) gPos.setY(k, baseY[k]); gPos.needsUpdate = true; }
    lastCycle = cycle;
    label.style.display = cycle < ACT1 ? 'block' : 'none';

    if (cycle < ACT1) {
      const dt = 1 / 60;
      const pre = Math.min(1, cycle / IMPACT_T);
      const after = cycle - IMPACT_T;
      const R = after > 0 ? Math.min(reach, after * waveSpeed) : 0;
      const waveLife = after > 0 ? Math.max(0, 1 - Math.max(0, after * waveSpeed - reach) / 6) : 0;
      // camera: low over the terrain, looking toward ground zero; it shakes as the wave reaches it
      const camDist = Math.hypot(camBase.x - GZ.x, camBase.z - GZ.z);
      const atCam = after > 0 && R >= camDist - 4 && waveLife > 0;
      const shake = after > 0 ? Math.exp(-Math.max(0, after - 0.05) * 2.2) * 0.22 + (atCam ? 0.35 : 0) : 0;
      camera.position.set(camBase.x + Math.sin(cycle * 41) * shake, camBase.y + heightAt(0, 9) * 0.3 + Math.cos(cycle * 47) * shake, camBase.z - pre * 0.8);
      camera.lookAt(0, lookY + (after > 0 ? Math.min(3.5, after * 2) : 0), GZ.z);
      if (camera.fov !== look.fov) { camera.fov = look.fov; camera.updateProjectionMatrix(); }
      lfx.draw(cycle);
      // the comet comes down onto ground zero
      if (after <= 0) {
        const e = pre * pre;
        skyBolide.visible = skyTail.visible = true;
        skyBolide.position.set(-9 + e * 9, 22 - e * 22, GZ.z - 18 + e * 18);
        skyBolide.scale.setScalar(1.8 + pre * 4.2);
        skyTail.position.copy(skyBolide.position).add(new THREE.Vector3(-2.6, 2.2, -1.5));
        evacLight.position.copy(skyBolide.position);
        evacLight.intensity = 3.5 + pre * 9.0;
        flashMat.opacity = 0; fireMat.opacity = 0; waveDomeMat.opacity = 0; dustMat.opacity = 0; for (const q of puffs) q.m.opacity = 0;
      } else {
        skyBolide.visible = skyTail.visible = false;
        if (!ejected.done) { ejected.done = true; burst(GZ, 120, 4.5); }
        // flash, fireball, column and cap
        flashMat.opacity = Math.max(0, 1 - after * 1.6); flash.scale.setScalar(8 + after * 60);
        evacLight.position.copy(GZ).add(new THREE.Vector3(0, 4, 0)); evacLight.intensity = 30 * Math.exp(-after * 1.3) + 3;
        const fb = Math.min(1, after / 0.7);
        fireball.scale.setScalar(1 + fb * (3 + strength * 0.08)); fireball.position.y = GZ.y + fb * 2 + Math.max(0, after - 0.7) * 2.4;
        fireMat.opacity = Math.max(0, 0.95 - after * 0.32);
        const colH = Math.min(1, after / 2.4) * (9 + strength * 0.2);
        for (const q of puffs) {
          const rise = q.capPuff ? colH : colH * q.d / 0.6 * 0.85;
          const spread = q.capPuff ? (1.5 + after * 1.3) * (0.4 + q.r) : 0.6 + after * 0.18 + q.r * 0.6;
          q.sp.position.set(GZ.x + Math.cos(q.a) * spread, GZ.y + rise + (q.capPuff ? Math.sin(q.a * 3) * 0.6 : 0), GZ.z + Math.sin(q.a) * spread * 0.7);
          const sz = q.s * (0.6 + Math.min(1.6, after * 0.7)) * (q.capPuff ? 1.25 : 0.85);
          q.sp.scale.set(sz, sz, 1);
          q.m.color.copy(hot).lerp(soot, Math.min(1, after * 0.55 + (q.capPuff ? 0.1 : 0)));
          q.m.opacity = Math.min(0.85, after * 1.8) * (q.capPuff || q.d > 0.08 ? 1 : 0.6);
        }
        // the wave front
        waveDome.scale.set(Math.max(0.01, R), Math.max(0.01, R * 0.32), Math.max(0.01, R));
        waveDomeMat.opacity = 0.32 * waveLife * (1 - Math.min(1, R / (reach * 1.4)));
        dustWall.scale.set(Math.max(0.01, R), (isSea ? 3.2 : 2.4) * (0.4 + strength / 40) * waveLife + 0.01, Math.max(0.01, R));
        dustWall.position.y = GZ.y - 0.3;
        wallTex.offset.x = after * 0.15;
        dustMat.opacity = 0.9 * waveLife * (wave === 'condensation' ? 0.7 : 1);
        if (wave === 'water') dustWall.scale.y *= 2.2;
        if (wave === 'condensation') waveDomeMat.opacity = Math.min(0.75, waveDomeMat.opacity * 2.6);
        for (const q of frontPuffs) {
          const rr = Math.max(0.01, R) * (0.96 + 0.06 * Math.sin(q.a * 5 + after * 3));
          q.sp.position.set(GZ.x + Math.cos(q.a) * rr, GZ.y + 0.6 + q.h * (wave === 'pyroclastic' ? 3.2 : 1.6) * (0.5 + strength / 50), GZ.z + Math.sin(q.a) * rr);
          const sz = (wave === 'pyroclastic' ? 3.6 : 2.2) * (0.6 + q.h) * (0.5 + strength / 50); q.sp.scale.set(sz, sz, 1);
          q.m.opacity = Math.min(0.85, waveLife * (wave === 'pyroclastic' ? 0.9 : 0.6));
        }
        if (arcs) {
          const ap = arcs.geometry.attributes.position.array;
          for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2 + after * 0.6, r0 = Math.max(0.01, R), j = Math.sin(after * 40 + k * 7) * 1.2; ap.set([GZ.x + Math.cos(a) * r0, GZ.y + 0.2, GZ.z + Math.sin(a) * r0, GZ.x + Math.cos(a + 0.12) * (r0 + j), GZ.y + 1.6 + Math.abs(j), GZ.z + Math.sin(a + 0.12) * (r0 + j)], k * 6); }
          arcs.geometry.attributes.position.needsUpdate = true; arcs.material.opacity = waveLife * (0.6 + 0.4 * Math.sin(after * 30));
        }
        for (const sh of shards) {
          if (after > 0.05 && waveLife > 0) { const rr = Math.min(R, after * sh.v); sh.m.visible = true; sh.m.position.set(GZ.x + Math.cos(sh.a) * rr, Math.max(0.1, sh.up * after * 2 - 2.2 * after * after), GZ.z + Math.sin(sh.a) * rr); sh.m.rotation.set(after * 6 + sh.a, after * 4, 0); }
          else sh.m.visible = false;
        }
        // equipment: the front topples a few masts, dishes, domes and cranes, and shakes the rest
        for (const pr of props) {
          if (pr.gone) continue;
          if (pr.fall < 0 && R >= pr.d && waveLife > 0.05) { if (caughtGear < capGear && sceneRngPre(pr.d * 13) < 0.75) { pr.fall = after; caughtGear++; caughtCount++; } else pr.fall = -2; }
          if (pr.fall >= 0) {
            const ft = after - pr.fall, ang = Math.min(Math.PI / 2, ft * ft * 5);
            pr.g.rotation.set(pr.dir[1] * ang, 0, -pr.dir[0] * ang);
            if (ft > 0.7) { pr.gone = true; pr.g.visible = false; burst(pr.g.position.clone().add(new THREE.Vector3(pr.dir[0] * 1.5, 0.5, pr.dir[1] * 1.5)), 12, 2.5); }
          } else if (pr.fall === -2) { const sh = Math.max(0, 1 - (after - pr.d / waveSpeed) * 2); pr.g.rotation.set(Math.sin(after * 40) * 0.05 * sh, 0, Math.cos(after * 37) * 0.05 * sh); }
        }
        // the ground lifts as the front passes
        if (waveLife > 0) {
          for (let k = 0; k < gPos.count; k++) {
            const x = gPos.getX(k), z = gPos.getZ(k), d = Math.hypot(x - GZ.x, z - GZ.z) - R;
            gPos.setY(k, baseY[k] + (d < 2.2 && d > -3.5 ? Math.exp(-d * d * 0.6) * 0.9 * waveLife : 0) + (Math.hypot(x - GZ.x, z - GZ.z) < 3 ? -Math.min(2.4, after * 3) : 0));
          }
          gPos.needsUpdate = true;
        }
        if (waterMesh) waterMesh.position.y = -0.25 + Math.sin(after * 6) * 0.05 * waveLife;
      }
      for (const b of billows) b.position.x += Math.sin(cycle + b.position.z) * 0.004 + (after > 0 ? 0.04 * waveLife : 0);
      // beings and vehicles run from ground zero; those the wave reaches are flung and broken
      const step = (e, isVeh) => {
        if (e.gone) return;
        if (e.caught < 0) {
          const run = Math.max(0, cycle - 0.25) * e.spd * (after > 0 ? 1.35 : 1);
          const x = e.sx + e.dir[0] * run, z = e.sz + e.dir[1] * run;
          const d = Math.hypot(x - GZ.x, z - GZ.z);
          if (after > 0 && R >= d && waveLife > 0.05 && !e.ducked) {
            const room = isVeh ? caughtGear < capGear : caughtBeings < capBeings
            if (room && sceneRng(e.phase + 3) < 0.6) { e.caught = cycle; caughtCount++; if (isVeh) caughtGear++; else caughtBeings++; e.vel = [e.dir[0] * (5 + strength * 0.12), 2.5 + (isVeh ? 1.5 : 3) * sceneRng(e.phase), e.dir[1] * (5 + strength * 0.12)]; e.spin = [sceneRng(e.phase + 1) * 8 - 4, sceneRng(e.phase + 2) * 8 - 4]; }
            else e.ducked = cycle;   // sheltered: it flattens itself as the front passes, then runs on
          }
          const y = flies ? 1.4 + Math.sin(cycle * 9 + e.phase) * 0.25 : heightAt(x, z) + (isVeh ? 0.18 : 0.22) + (isVeh ? Math.sin(cycle * 9 + e.sx) * 0.04 : Math.abs(Math.sin(cycle * 14 + e.phase)) * 0.2);
          e.m.position.set(x, y, z);
          e.m.rotation.y = Math.atan2(e.dir[0], e.dir[1]);
          if (e.ducked) { const dk = cycle - e.ducked; e.m.scale.y = dk < 0.6 ? 0.55 : 1; }
        } else {
          const t = cycle - e.caught;
          e.m.position.x += e.vel[0] * dt; e.m.position.z += e.vel[2] * dt; e.m.position.y += (e.vel[1] - 9.8 * t) * dt;
          e.m.rotation.x += e.spin[0] * dt; e.m.rotation.z += e.spin[1] * dt;
          if (t > 0.45) { e.gone = true; e.m.visible = false; burst(e.m.position, isVeh ? 14 : 6, 2.2); }   // it dissolves into dust
        }
      };
      for (const b of fleeBeings) {
        step(b, false);
        if (isBloom && b.mutGroup && !b.gone) {
          const mutP = Math.max(0, Math.min(1, (pre - 0.28) / 0.58));
          b.mutGroup.scale.setScalar(0.01 + mutP * 1.45); b.mutGroup.rotation.y = cycle * 3.5 + b.phase;
        }
      }
      if (isBloom) {
        const mutP = Math.max(0, Math.min(1, (pre - 0.28) / 0.58));
        beingMat.color.setHex(targetSide ? 0xff9a64 : 0x70f2ff).lerp(new THREE.Color(0x3eff9e), mutP * 0.78);
        beingMat.emissive.setHex(targetSide ? 0x802810 : 0x105870).lerp(new THREE.Color(0xb824ff), mutP * 0.85);
        beingMat.emissiveIntensity = 0.35 + mutP * 0.95;
      }
      for (const v of fleeVehicles) step(v, true);
      for (let q = 0; q < DN; q++) {
        if (dLife[q] <= 0) { dPos[q * 3 + 1] = -50; continue; }
        dLife[q] -= dt; dVel[q * 3 + 1] -= 9.8 * dt * 0.6;
        dPos[q * 3] += dVel[q * 3] * dt; dPos[q * 3 + 1] = Math.max(heightAt(dPos[q * 3], dPos[q * 3 + 2]), dPos[q * 3 + 1] + dVel[q * 3 + 1] * dt); dPos[q * 3 + 2] += dVel[q * 3 + 2] * dt;
      }
      debGeo.attributes.position.needsUpdate = true;
      debMat.opacity = 0.9;
      // white-out as a full-strength wave reaches the camera
      const white = atCam ? Math.min(1, (R - (camDist - 4)) / 4) * waveLife : 0;
      if (renderer) { renderer.toneMappingExposure = 1.2 + white * 2.4 + (after > 0 ? Math.max(0, 1.2 - after) * 1.4 : 0); renderer.render(evacScene, camera); }
      container.dataset.caught = String(caughtCount);
      container.dataset.look = look.id; container.dataset.shock = wave;
      container.dataset.wave = String(Math.round(R * 10) / 10);
      raf = requestAnimationFrame(tick);
      return;
    }
    if (renderer) renderer.toneMappingExposure = 1.2;

    const act2 = cycle - ACT1;
    if (act2 < 0.75) {
      const p = act2 / 0.75;
      const e = p * p;
      bolide.visible = true;
      trail.visible = true;
      bolide.position.lerpVectors(entryStart, impactPt, e);
      bolide.scale.setScalar(0.9 + p * 1.4);
      const tArr = trailGeo.attributes.position.array;
      const tailP = Math.max(0, e - 0.32);
      tArr[0] = entryStart.x + (impactPt.x - entryStart.x) * tailP;
      tArr[1] = entryStart.y + (impactPt.y - entryStart.y) * tailP;
      tArr[2] = entryStart.z + (impactPt.z - entryStart.z) * tailP;
      tArr[3] = bolide.position.x; tArr[4] = bolide.position.y; tArr[5] = bolide.position.z;
      trailGeo.attributes.position.needsUpdate = true;
      impactLight.intensity = p * 2.5;
      scarMat.opacity = 0;
      domeMat.opacity = 0;
      ejMat.opacity = 0;
      for (const r of rings) r.mat.opacity = 0;
      camera.position.set(0, 1.4, 8.2);
    } else {
      const after = act2 - 0.75;
      bolide.visible = after < 0.35;
      trail.visible = false;
      bolide.position.copy(impactPt);
      bolide.scale.setScalar(4.8 * Math.max(0, 1 - after / 0.35));

      const shake = Math.exp(-after * 4.5) * 0.20;
      camera.position.set(Math.sin(after * 48) * shake, 1.4 + Math.cos(after * 54) * shake, 8.2);

      impactLight.intensity = 10.5 * Math.exp(-after * 1.8);
      const spread = Math.min(1, after / 2.2);
      scar.scale.set(0.6 + spread * (fx.id === 'veil' ? 4.8 : 2.6), 0.18 + spread * 0.35, 0.6 + spread * 2.4);
      scarMat.opacity = Math.min(0.62, after * 0.8) * Math.max(0.25, 1 - Math.max(0, after - 2.4) * 0.5);

      // Atmospheric blast overpressure shock dome
      const dp = Math.min(1, after / 1.15);
      blastDome.scale.setScalar(0.5 + dp * 6.4);
      domeMat.opacity = Math.max(0, (1 - dp) * 0.45);

      for (const r of rings) {
        const rt = after - r.delay;
        if (rt > 0 && rt < 2.5) {
          const rp = rt / 2.5;
          const sc = 1 + rp * (fx.id === 'veil' ? 24 : 16) * r.speed;
          r.mesh.scale.set(sc, r.isTsunami ? (1.2 + Math.sin(rp * Math.PI) * 3.4) : 1, sc);
          r.mat.opacity = (1 - rp) * (r.isTsunami ? 0.92 : 0.82);
        } else {
          r.mat.opacity = 0;
        }
      }

      ejMat.opacity = Math.max(0, 0.92 * (1 - after / 3.2));
      for (let i = 0; i < PCOUNT; i++) {
        const v = pVel[i];
        const grav = fx.id === 'bloom' || fx.id === 'veil' ? 0.12 : 0.45;
        pPos[i * 3] = impactPt.x + v[0] * after * 0.9;
        pPos[i * 3 + 1] = impactPt.y + v[1] * after - grav * after * after;
        pPos[i * 3 + 2] = impactPt.z + v[2] * after * 0.9;
      }
      ejGeo.attributes.position.needsUpdate = true;
    }

    camera.lookAt(0, 0.15, 0);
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
    if (label.parentNode === container) container.removeChild(label);
    lfx.dispose();
  };
}

export function selfCheck() {
  return PAYLOAD_FX.length === 4 && aftermathText(0, 'ice').length > 30 && aftermathText(2, 'volcanic').length > 30;
}
