// Cold Return • live/space/textures.js
// Procedural NASA/hard-sci-fi equirectangular planetary textures, ring bands, and optical flare sprites.
// Zero network dependencies; gracefully works in Browser/Electron and returns lightweight data in Node.

import * as THREE from './vendor/three.module.min.js';

function hash2(x, y, seed) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function smoothNoise(x, y, periodX, seed) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const x0 = ((xi % periodX) + periodX) % periodX;
  const x1 = (x0 + 1) % periodX;
  const a = hash2(x0, yi, seed);
  const b = hash2(x1, yi, seed);
  const c = hash2(x0, yi + 1, seed);
  const d = hash2(x1, yi + 1, seed);
  return (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v;
}

function fbm(u, v, scaleX, scaleY, octaves, seed) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let sx = scaleX;
  let sy = scaleY;
  for (let i = 0; i < octaves; i++) {
    sum += smoothNoise(u * sx, v * sy, Math.max(2, Math.round(sx)), seed + i * 97) * amp;
    norm += amp;
    sx *= 2;
    sy *= 2;
    amp *= 0.5;
  }
  return sum / norm;
}

function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(x, lo, hi) { return x < lo ? lo : x > hi ? hi : x; }
function mixRgb(a, b, t) {
  const k = clamp(t, 0, 1);
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
}

/**
 * Generates a photoreal FreeOrion-inspired equirectangular DataTexture (12 distinct planetary & moon biomes!).
 * Works identically in WebGL & headless Node; 100% original procedural noise/tectonics (zero license risk).
 * Supported kinds: Terran, Ocean, Tundra, Ice, Swamp, Desert, Volcanic, Inferno, Toxic, Radiated, Barren, Basalt, Iron, Gas, IceGiant, Ringed, Cloud.
 * Returns { map: THREE.DataTexture, emissiveMap: THREE.DataTexture | null }
 */
export function makePlanetTextures(kind, seed = 1, side = -1) {
  const W = 256;
  const H = 128;
  const data = new Uint8Array(W * H * 4);
  const k = String(kind || 'Ice').toLowerCase();
  const needEmissive = k === 'volcanic' || k === 'inferno' || k === 'swamp' || k === 'toxic' || k === 'radiated' || k === 'crystal' || k === 'chthonian' || k === 'hotjupiter' || k === 'carbon' || side >= 0;
  const emData = needEmissive ? new Uint8Array(W * H * 4) : null;

  // Pre-roll multi-scale impact craters for rocky/icy/barren/radiated worlds & moons
  const craters = [];
  const isGas = k === 'gas' || k === 'ringed' || k === 'cloud' || k === 'icegiant' || k === 'hotjupiter';
  const craterCount = (k === 'barren' || k === 'radiated') ? 26
    : (k === 'ice' || k === 'tundra' || k === 'basalt' || k === 'iron' || k === 'desert') ? 16 : 5;
  for (let i = 0; i < craterCount; i++) {
    craters.push({
      u: hash2(i, 11, seed),
      v: 0.14 + hash2(i, 29, seed) * 0.72,
      r: 0.02 + hash2(i, 47, seed) * (k === 'barren' ? 0.085 : 0.062),
      ray: hash2(i, 71, seed) > 0.68,
    });
  }

  const isIce = k === 'ice' || k === 'tundra' || k === 'icedwarf' || side === 0;
  const isOcean = k === 'ocean';
  const isTerran = k === 'terran' || k === 'superearth';
  // v0.55 exoplanet classes (claude)
  const isCrystal = k === 'crystal', isCarbon = k === 'carbon', isEyeball = k === 'eyeball', isChthonian = k === 'chthonian', isHycean = k === 'hycean';
  const isSwamp = k === 'swamp';
  const isDesert = k === 'desert';
  const isVolcanic = k === 'volcanic' || k === 'inferno';
  const isToxic = k === 'toxic';
  const isRadiated = k === 'radiated';
  const isBarren = k === 'barren';
  const isIron = k === 'iron';

  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    const lat = Math.abs(v - 0.5) * 2; // 0 equator .. 1 poles
    for (let x = 0; x < W; x++) {
      const u = x / W;
      const idx = (y * W + x) * 4;

      let rgb = [120, 150, 190];
      let em = [0, 0, 0];

      if (isGas) {
        const warp = fbm(u, v, 6, 4, 4, seed + 13) * 0.14;
        const shear = fbm(u * 2, v + warp, 12, 8, 3, seed + 41);
        const band = Math.sin((v + warp * 0.8) * Math.PI * (k === 'cloud' ? 7 : k === 'icegiant' ? 9 : 13)) * 0.5 + 0.5;
        const storm = Math.exp(-((u - 0.36) ** 2 * 38 + (v - 0.58) ** 2 * 140));
        if (k === 'hotjupiter') {
          // a giant skimming its star: dark ember bands, a glowing night side
          rgb = mixRgb([70, 30, 26], [214, 120, 70], band * 0.6 + shear * 0.4);
          rgb = mixRgb(rgb, [255, 200, 120], storm * 0.6);
          const night = clamp((u - 0.55) * 3, 0, 1);
          em = [180 * night * band, 60 * night * band, 20 * night];
        } else if (k === 'icegiant') {
          // Neptune / Uranus deep cerulean-azure methane atmosphere with bright cirrus streaks
          rgb = mixRgb([34, 82, 168], [122, 206, 245], band * 0.65 + shear * 0.35);
          rgb = mixRgb(rgb, [215, 244, 255], storm * 0.82);
        } else if (k === 'ringed') {
          rgb = mixRgb([152, 116, 82], [238, 206, 156], band * 0.72 + shear * 0.28);
          rgb = mixRgb(rgb, [110, 92, 82], lat * lat * 0.45);
        } else if (k === 'cloud') {
          rgb = mixRgb([76, 108, 146], [224, 184, 134], band * 0.6 + shear * 0.4);
          rgb = mixRgb(rgb, [175, 224, 245], storm * 0.65);
          if (side === 1) {
            rgb = mixRgb(rgb, [238, 144, 86], 0.32);
            if (storm > 0.25) em = [255 * storm * 0.45, 140 * storm * 0.45, 68 * storm * 0.45];
          }
        } else {
          rgb = mixRgb([138, 92, 68], [236, 196, 148], band * 0.65 + shear * 0.35);
          rgb = mixRgb(rgb, [215, 112, 74], storm * 0.85);
          rgb = mixRgb(rgb, [94, 88, 106], lat * lat * 0.5);
        }
      } else if (isCrystal) {
        // silicate glass plains, bright facet veins, violet and white
        const n = fbm(u, v, 7, 5, 5, seed + 151);
        const facet = Math.abs(fbm(u, v, 14, 9, 3, seed + 167) - 0.5) * 2;
        const vein = clamp(1 - facet * 7, 0, 1);
        rgb = mixRgb([62, 46, 104], [196, 170, 238], n);
        rgb = mixRgb(rgb, [244, 236, 255], vein * 0.8);
        if (vein > 0.35) em = [150 * vein, 110 * vein, 255 * vein];
      } else if (isCarbon) {
        // graphite plains, black tar seas and diamond glints
        const n = fbm(u, v, 6, 4, 5, seed + 173);
        rgb = n < 0.42 ? mixRgb([8, 8, 10], [26, 22, 20], n / 0.42) : mixRgb([46, 44, 46], [98, 92, 88], (n - 0.42) / 0.58);
        const glint = fbm(u, v, 40, 24, 2, seed + 181);
        if (glint > 0.78) { rgb = mixRgb(rgb, [230, 240, 255], (glint - 0.78) * 3); em = [120 * (glint - 0.78) * 4, 140 * (glint - 0.78) * 4, 160 * (glint - 0.78) * 4]; }
      } else if (isEyeball) {
        // tidally locked: a sunward ocean ringed by ice, then the frozen night
        let du = Math.abs(u - 0.5); const d = Math.hypot(du * 2, (v - 0.5) * 2);
        const n = fbm(u, v, 6, 4, 4, seed + 191) * 0.18;
        if (d + n < 0.42) rgb = mixRgb([16, 70, 130], [40, 140, 190], 1 - d / 0.42);
        else if (d + n < 0.62) rgb = mixRgb([120, 160, 150], [230, 244, 250], (d + n - 0.42) / 0.2);
        else rgb = mixRgb([150, 176, 200], [40, 50, 70], clamp((d - 0.62) / 0.5, 0, 1));
      } else if (isChthonian) {
        // the bare iron core of a giant: scorched metal, molten seams
        const n = fbm(u, v, 6, 4, 5, seed + 199);
        const seam = Math.abs(fbm(u, v, 11, 7, 4, seed + 211) - 0.5) * 2;
        const hot = clamp(1 - seam * 9, 0, 1);
        rgb = mixRgb([60, 52, 50], [150, 128, 116], n);
        if (hot > 0.1) { rgb = mixRgb(rgb, [255, 150, 60], hot * 0.8); em = [255 * hot, 120 * hot, 40 * hot]; }
      } else if (isHycean) {
        // a hot ocean under a hydrogen sky: deep teal sea with pale banded haze
        const sea = fbm(u, v, 5, 4, 5, seed + 223);
        const haze = Math.sin((v + fbm(u, v, 6, 4, 3, seed + 229) * 0.1) * Math.PI * 9) * 0.5 + 0.5;
        rgb = mixRgb([10, 60, 86], [36, 140, 160], sea);
        rgb = mixRgb(rgb, [200, 226, 236], haze * 0.42);
      } else if (isTerran) {
        // FreeOrion Terran: deep oceans, emerald/forest continents, mountain snow, swirling cloud deck, polar caps
        const cont = fbm(u, v, 5, 4, 5, seed + 19 + (k === 'superearth' ? 400 : 0));
        const humid = fbm(u + 0.31, v, 7, 5, 4, seed + 67) * (k === 'superearth' ? 0.7 : 1);
        const clouds = fbm(u + 0.14, v, 9, 6, 4, seed + 131);
        if (cont > 0.50) {
          const elev = (cont - 0.50) / 0.50;
          const biome = mixRgb([162, 138, 86], [42, 128, 66], humid);
          rgb = elev > 0.72 ? mixRgb([118, 106, 98], [232, 240, 246], (elev - 0.72) / 0.28) : biome;
        } else {
          rgb = mixRgb([12, 42, 108], [32, 118, 188], cont / 0.50);
        }
        if (lat > 0.76) rgb = mixRgb(rgb, [234, 246, 255], (lat - 0.76) / 0.24);
        if (clouds > 0.58) rgb = mixRgb(rgb, [242, 248, 255], clamp((clouds - 0.58) * 2.6, 0, 0.8));
      } else if (isOcean) {
        const cont = fbm(u, v, 5, 4, 5, seed + 5);
        const clouds = fbm(u + 0.19, v, 8, 5, 4, seed + 88);
        if (cont > 0.60) {
          const elev = (cont - 0.60) / 0.40;
          rgb = mixRgb([46, 122, 98], [156, 146, 120], elev);
        } else {
          const depth = cont / 0.60;
          rgb = mixRgb([8, 36, 88], [30, 126, 186], depth * depth);
        }
        if (lat > 0.78) rgb = mixRgb(rgb, [218, 240, 252], (lat - 0.78) / 0.22);
        if (clouds > 0.56) rgb = mixRgb(rgb, [235, 246, 255], clamp((clouds - 0.56) * 2.4, 0, 0.78));
        if (side === 1 && cont > 0.56 && cont < 0.67 && clouds < 0.52) em = [255 * 0.42, 142 * 0.42, 65 * 0.42];
      } else if (isSwamp) {
        // FreeOrion Swamp: dense emerald-moss jungle canopy, murky teal wetlands, bioluminescent spore marshes
        const bog = fbm(u, v, 6, 4, 5, seed + 53);
        const vein = Math.abs(fbm(u, v, 11, 7, 4, seed + 91) - 0.5) * 2;
        const marsh = clamp(1 - vein * 9, 0, 1);
        rgb = mixRgb([26, 62, 46], [96, 134, 62], bog);
        rgb = mixRgb(rgb, [46, 184, 132], marsh * 0.75);
        if (marsh > 0.45) em = [40 * marsh, 215 * marsh, 140 * marsh];
      } else if (isDesert) {
        // FreeOrion Desert / Mars-Arrakis: ochre dune seas, rust canyon scarps, pale salt basins
        const dune = fbm(u, v, 6, 4, 5, seed + 47);
        const scarp = Math.abs(fbm(u, v, 12, 8, 4, seed + 113) - 0.5) * 2;
        rgb = mixRgb([138, 68, 38], [232, 178, 108], dune);
        rgb = mixRgb(rgb, [92, 42, 28], clamp(1 - scarp * 6, 0, 0.55));
        if (lat > 0.86) rgb = mixRgb(rgb, [232, 224, 212], (lat - 0.86) / 0.14);
      } else if (isToxic) {
        // FreeOrion Toxic (Venus / Io sulfur haze): swirled acid-chartreuse, sulfur yellow & burnt-amber clouds
        const warp = fbm(u, v, 5, 4, 4, seed + 37) * 0.16;
        const swirl = fbm(u + warp, v - warp * 0.5, 9, 6, 4, seed + 83);
        rgb = mixRgb([126, 98, 28], [218, 224, 64], swirl);
        rgb = mixRgb(rgb, [176, 86, 30], clamp(Math.sin((v + warp) * 14) * 0.5 + 0.5, 0, 1) * 0.45);
        if (swirl > 0.72) em = [145 * (swirl - 0.72) * 3, 210 * (swirl - 0.72) * 3, 40 * (swirl - 0.72) * 3];
      } else if (isRadiated) {
        // FreeOrion Radiated: scorched dark lead-violet crust with Cherenkov-cyan & amber ionized veins
        const crust = fbm(u, v, 7, 5, 5, seed + 61);
        const vein = Math.abs(fbm(u, v, 12, 8, 4, seed + 127) - 0.5) * 2;
        const glow = clamp(1 - vein * 11, 0, 1);
        rgb = mixRgb([44, 38, 56], [112, 98, 132], crust);
        if (glow > 0.2) {
          rgb = mixRgb(rgb, [120, 232, 255], glow * 0.75);
          em = [90 * glow, 220 * glow, 255 * glow];
        }
      } else if (isVolcanic) {
        const crust = fbm(u, v, 6, 4, 5, seed + 17);
        const ridge = Math.abs(fbm(u, v, 10, 6, 4, seed + 73) - 0.5) * 2;
        const fissure = clamp(1 - ridge * (k === 'inferno' ? 6.5 : 8.5), 0, 1);
        rgb = mixRgb([34, 28, 34], [98, 66, 54], crust);
        if (fissure > 0.08) {
          const hot = mixRgb([236, 74, 22], [255, 220, 96], fissure);
          rgb = mixRgb(rgb, hot, fissure * 0.92);
          em = [hot[0] * fissure * 0.98, hot[1] * fissure * 0.88, hot[2] * fissure * 0.72];
        }
      } else if (isIce) {
        // Tundra / Pluto / Europa cryogenic plains + reddish/cyan tectonic lineae + frost sheen
        const base = fbm(u, v, 5, 3, 5, seed + 23);
        const crack = Math.abs(fbm(u, v, 10, 6, 4, seed + 109) - 0.5) * 2;
        const lineae = clamp(1 - crack * 10.5, 0, 1);
        rgb = k === 'tundra'
          ? mixRgb([86, 114, 122], [214, 234, 244], base)
          : mixRgb([84, 134, 176], [218, 244, 255], base);
        rgb = mixRgb(rgb, k === 'tundra' ? [136, 94, 78] : [34, 96, 148], lineae * 0.72);
        if (lat > 0.72) rgb = mixRgb(rgb, [235, 250, 255], (lat - 0.72) / 0.28);
        if (side === 0 && lineae > 0.22) em = [56 * lineae * 0.85, 232 * lineae * 0.85, 255 * lineae * 0.85];
      } else if (isBarren) {
        // High-contrast lunar mare & highland regolith
        const n = fbm(u, v, 6, 4, 5, seed + 39);
        rgb = mixRgb([68, 72, 82], [186, 188, 196], n);
      } else {
        // Basalt or Iron world
        const n = fbm(u, v, 6, 4, 5, seed + 31);
        rgb = isIron
          ? mixRgb([88, 62, 58], [208, 138, 102], n)
          : mixRgb([56, 54, 66], [148, 136, 152], n);
      }

      // Apply multi-scale craters + ejecta rays to solid worlds
      if (!isGas && !isOcean && !isTerran && !isToxic && !isHycean && !isEyeball) {
        for (let ci = 0; ci < craters.length; ci++) {
          const cr = craters[ci];
          let du = Math.abs(u - cr.u);
          if (du > 0.5) du = 1 - du;
          const dv = v - cr.v;
          const dist = Math.hypot(du * 1.8, dv) / cr.r;
          if (dist < 1.45) {
            if (dist < 0.82) {
              rgb = mixRgb(rgb, [rgb[0] * 0.56, rgb[1] * 0.60, rgb[2] * 0.66], (1 - dist / 0.82) * 0.68);
            } else {
              const rim = 1 - Math.abs(dist - 1.02) / 0.36;
              rgb = mixRgb(rgb, [234, 242, 252], clamp(rim, 0, 1) * (cr.ray ? 0.58 : 0.42));
            }
          }
        }
      }

      data[idx] = clamp(Math.round(rgb[0]), 0, 255);
      data[idx + 1] = clamp(Math.round(rgb[1]), 0, 255);
      data[idx + 2] = clamp(Math.round(rgb[2]), 0, 255);
      data[idx + 3] = 255;

      if (emData) {
        emData[idx] = clamp(Math.round(em[0]), 0, 255);
        emData[idx + 1] = clamp(Math.round(em[1]), 0, 255);
        emData[idx + 2] = clamp(Math.round(em[2]), 0, 255);
        emData[idx + 3] = 255;
      }
    }
  }

  const map = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;

  let emissiveMap = null;
  if (emData) {
    emissiveMap = new THREE.DataTexture(emData, W, H, THREE.RGBAFormat);
    emissiveMap.wrapS = THREE.RepeatWrapping;
    emissiveMap.wrapT = THREE.ClampToEdgeWrapping;
    emissiveMap.magFilter = THREE.LinearFilter;
    emissiveMap.minFilter = THREE.LinearFilter;
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.needsUpdate = true;
  }

  return { map, emissiveMap };
}

/**
 * Generates a 1D radial Saturn-style multi-band ring texture with Cassini division.
 */
export function makeRingTexture(seed = 1, tint = [235, 202, 158]) {
  const W = 256;
  const H = 2;
  const data = new Uint8Array(W * H * 4);
  for (let x = 0; x < W; x++) {
    const t = x / (W - 1); // 0 inner edge .. 1 outer edge
    const edgeFade = Math.sin(clamp(t, 0, 1) * Math.PI);
    const fine = Math.sin(t * 74 + seed) * 0.25 + Math.sin(t * 190) * 0.15 + 0.6;
    // Cassini division around t = 0.62..0.70 and Encke gap around 0.86
    const cassini = Math.abs(t - 0.66) < 0.045 ? 0.08 : 1.0;
    const encke = Math.abs(t - 0.87) < 0.014 ? 0.2 : 1.0;
    const density = clamp(edgeFade * fine * cassini * encke * 0.92, 0, 1);
    const bright = 0.68 + 0.32 * Math.sin(t * 28 + seed * 0.5);
    for (let y = 0; y < H; y++) {
      const idx = (y * W + x) * 4;
      data[idx] = clamp(Math.round(tint[0] * bright), 0, 255);
      data[idx + 1] = clamp(Math.round(tint[1] * bright), 0, 255);
      data[idx + 2] = clamp(Math.round(tint[2] * bright), 0, 255);
      data[idx + 3] = clamp(Math.round(density * 235), 0, 255);
    }
  }
  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a soft radial corona / optical glow sprite texture (DataTexture).
 */
export function makeGlowTexture(size = 128, anamorphic = false) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const ny = (y / (size - 1)) * 2 - 1;
    for (let x = 0; x < size; x++) {
      const nx = (x / (size - 1)) * 2 - 1;
      const d = Math.hypot(nx, ny);
      let a = Math.exp(-d * d * 5.2) * 0.88 + Math.exp(-d * 3.8) * 0.32;
      if (anamorphic) {
        const streak = Math.exp(-Math.abs(ny) * 26) * Math.exp(-Math.abs(nx) * 2.2) * 0.85;
        a = Math.min(1, a + streak);
      }
      if (d > 1) a *= Math.max(0, 1 - (d - 1) * 4);
      const val = clamp(Math.round(a * 255), 0, 255);
      const idx = (y * size + x) * 4;
      data[idx] = 255;
      data[idx + 1] = 255;
      data[idx + 2] = 255;
      data[idx + 3] = val;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
