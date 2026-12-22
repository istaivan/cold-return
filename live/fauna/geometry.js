// Cold Return • live/fauna/geometry.js
// v0.55: body plans (live/fauna/clades.js) choose among 25 archetypes, nine of them new (land animals, insectoids, avians, living stone).
// Procedural 3D exobiology mesh builder for ice, ocean, volcanic, and cloud fauna
// with deterministic seed variation, mutation anatomy stages, and enemy accent themes.

import { CLADES } from './clades.js';

export const ACCENTS = {
  friendly: {
    primary: [0.22, 0.91, 1.0],     // #38e8ff electric cyan
    secondary: [0.55, 0.97, 1.0],   // #8df8ff frost highlight
    rim: [0.24, 0.85, 1.0],
    hex: '#38e8ff',
    glowRgba: 'rgba(56, 232, 255, 0.16)',
  },
  enemy: {
    primary: [1.0, 0.42, 0.42],     // #ff6b6b vivid coral
    secondary: [1.0, 0.68, 0.50],   // #ffad80 warm coral highlight
    rim: [1.0, 0.45, 0.40],
    hex: '#ff6b6b',
    glowRgba: 'rgba(255, 107, 107, 0.17)',
  },
};

export function makeRng(seed) {
  let s = ((Number(seed) || 0) ^ 0x9e3779b9) >>> 0;
  if (s === 0) s = 0x6d2b79f5;
  return function rand() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mix3(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function norm3(x, y, z) {
  const l = Math.hypot(x, y, z);
  return l > 1e-8 ? [x / l, y / l, z / l] : [0, 1, 0];
}

function cross3(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function dot3(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

class MeshBuilder {
  constructor() {
    this.pos = [];
    this.norm = [];
    this.col = [];
    this.emissive = [];
    this.spec = [];
    this.anim = []; // 4 floats per vertex: amp, freq, phase, mode
    this.idx = [];
  }

  vertex(p, n, c, em = 0, sp = 0.45, anim = [0.02, 1.4, 0, 0]) {
    const i = this.pos.length / 3;
    this.pos.push(p[0], p[1], p[2]);
    this.norm.push(n[0], n[1], n[2]);
    this.col.push(c[0], c[1], c[2]);
    this.emissive.push(em);
    this.spec.push(sp);
    this.anim.push(anim[0], anim[1], anim[2], anim[3]);
    return i;
  }

  tri(a, b, c) {
    this.idx.push(a, b, c);
  }

  quad(a, b, c, d) {
    this.idx.push(a, b, c, a, c, d);
  }

  addFlatTri(p0, p1, p2, c, em = 0, sp = 0.5, anim = [0.02, 1.4, 0, 0]) {
    const e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
    const e2 = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
    const n = norm3(...cross3(e1, e2));
    const i0 = this.vertex(p0, n, c, em, sp, anim);
    const i1 = this.vertex(p1, n, c, em, sp, anim);
    const i2 = this.vertex(p2, n, c, em, sp, anim);
    this.tri(i0, i1, i2);
  }

  /**
   * Sculpted lathe body around an axis (default Y), with optional ribs/flutes and twist.
   * profile: Array of { y, r, col, em, sp, anim }
   */
  addLathe(profile, segs = 20, opts = {}) {
    const {
      offset = [0, 0, 0],
      scale = [1, 1, 1],
      ribCount = 0,
      ribAmp = 0,
      twist = 0,
      tiltX = 0,
      tiltZ = 0,
      flat = false,
      ribColor = null,
      ribEmissive = 0,
    } = opts;

    const cx = Math.cos(tiltX), sx = Math.sin(tiltX);
    const cz = Math.cos(tiltZ), sz = Math.sin(tiltZ);
    const xform = (x, y, z) => {
      // Scale then tiltZ then tiltX then translate
      const x0 = x * scale[0], y0 = y * scale[1], z0 = z * scale[2];
      const x1 = x0 * cz - y0 * sz;
      const y1 = x0 * sz + y0 * cz;
      const y2 = y1 * cx - z0 * sx;
      const z2 = y1 * sx + z0 * cx;
      return [x1 + offset[0], y2 + offset[1], z2 + offset[2]];
    };

    const rings = [];
    const rows = profile.length;
    for (let r = 0; r < rows; r++) {
      const pr = profile[r];
      const vFrac = rows > 1 ? r / (rows - 1) : 0;
      const ring = [];
      for (let s = 0; s <= segs; s++) {
        const a = (s / segs) * Math.PI * 2 + vFrac * twist;
        const ribWave = ribCount ? Math.cos(a * ribCount) : 0;
        const rib = ribCount ? 1 + ribAmp * ribWave : 1;
        const rad = Math.max(0.0005, pr.r * rib);
        const lx = Math.cos(a) * rad;
        const lz = Math.sin(a) * rad;
        const ly = pr.y;
        const p = xform(lx, ly, lz);
        const ridgeT = ribCount ? Math.max(0, ribWave) ** 2 : 0;
        const col = ribColor && ridgeT > 0.05 ? mix3(pr.col, ribColor, ridgeT * 0.7) : pr.col;
        const em = (pr.em || 0) + (ribEmissive ? ridgeT * ribEmissive : 0);
        ring.push({ p, col, em, sp: pr.sp ?? 0.5, anim: pr.anim || [0.025, 1.5, vFrac * 2.0, 0] });
      }
      rings.push(ring);
    }

    if (flat) {
      for (let r = 0; r < rows - 1; r++) {
        for (let s = 0; s < segs; s++) {
          const a = rings[r][s], b = rings[r][s + 1];
          const c = rings[r + 1][s + 1], d = rings[r + 1][s];
          this.addFlatTri(a.p, d.p, c.p, mix3(a.col, c.col, 0.5), (a.em + c.em) * 0.5, a.sp, a.anim);
          this.addFlatTri(a.p, c.p, b.p, mix3(a.col, b.col, 0.5), (a.em + b.em) * 0.5, a.sp, a.anim);
        }
      }
      return;
    }

    const baseIdx = [];
    for (let r = 0; r < rows; r++) {
      const rowIdx = [];
      for (let s = 0; s <= segs; s++) {
        const cur = rings[r][s].p;
        const prevR = rings[Math.max(0, r - 1)][s].p;
        const nextR = rings[Math.min(rows - 1, r + 1)][s].p;
        const prevS = rings[r][(s - 1 + segs) % segs].p;
        const nextS = rings[r][(s + 1) % segs].p;
        const dR = [nextR[0] - prevR[0], nextR[1] - prevR[1], nextR[2] - prevR[2]];
        const dS = [nextS[0] - prevS[0], nextS[1] - prevS[1], nextS[2] - prevS[2]];
        const n = norm3(...cross3(dR, dS));
        const item = rings[r][s];
        rowIdx.push(this.vertex(item.p, n, item.col, item.em, item.sp, item.anim));
      }
      baseIdx.push(rowIdx);
    }

    for (let r = 0; r < rows - 1; r++) {
      for (let s = 0; s < segs; s++) {
        this.quad(baseIdx[r][s], baseIdx[r + 1][s], baseIdx[r + 1][s + 1], baseIdx[r][s + 1]);
      }
    }
  }

  /**
   * Smooth 3D tube along an array of 3D points (parallel-transport frame).
   */
  addTube(points, radii, segs = 8, opts = {}) {
    if (points.length < 2) return;
    const {
      colStart = [0.4, 0.7, 0.9],
      colEnd = [0.2, 0.9, 1.0],
      emStart = 0.05,
      emEnd = 0.45,
      sp = 0.55,
      animMode = 1,
      animAmp = 0.08,
      animFreq = 2.0,
      animPhase = 0,
    } = opts;

    const nPts = points.length;
    const tangents = [];
    for (let i = 0; i < nPts; i++) {
      const a = points[Math.max(0, i - 1)];
      const b = points[Math.min(nPts - 1, i + 1)];
      tangents.push(norm3(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
    }

    // Initial perpendicular frame
    let up = Math.abs(tangents[0][1]) < 0.85 ? [0, 1, 0] : [1, 0, 0];
    let normal = norm3(...cross3(tangents[0], up));
    let binormal = norm3(...cross3(tangents[0], normal));

    const rings = [];
    for (let i = 0; i < nPts; i++) {
      const t = i / (nPts - 1);
      const tan = tangents[i];
      if (i > 0) {
        // Project previous normal onto plane perpendicular to new tangent
        const d = dot3(normal, tan);
        normal = norm3(normal[0] - tan[0] * d, normal[1] - tan[1] * d, normal[2] - tan[2] * d);
        binormal = norm3(...cross3(tan, normal));
      }
      const rad = Math.max(0.002, radii[i]);
      const col = mix3(colStart, colEnd, t);
      const em = emStart + (emEnd - emStart) * t;
      const amp = animAmp * (t * t);
      const anim = [amp, animFreq, animPhase + t * 2.6, animMode];
      const p = points[i];
      const row = [];
      for (let s = 0; s <= segs; s++) {
        const a = (s / segs) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        const nx = normal[0] * ca + binormal[0] * sa;
        const ny = normal[1] * ca + binormal[1] * sa;
        const nz = normal[2] * ca + binormal[2] * sa;
        row.push(this.vertex(
          [p[0] + nx * rad, p[1] + ny * rad, p[2] + nz * rad],
          [nx, ny, nz],
          col,
          em,
          sp,
          anim
        ));
      }
      rings.push(row);
    }

    for (let i = 0; i < nPts - 1; i++) {
      for (let s = 0; s < segs; s++) {
        this.quad(rings[i][s], rings[i][s + 1], rings[i + 1][s + 1], rings[i + 1][s]);
      }
    }

    // Cap tip
    const last = points[nPts - 1];
    const tipIdx = this.vertex(last, tangents[nPts - 1], colEnd, emEnd, sp, [animAmp, animFreq, animPhase + 2.6, animMode]);
    const lastRing = rings[nPts - 1];
    for (let s = 0; s < segs; s++) {
      this.tri(lastRing[s], lastRing[s + 1], tipIdx);
    }
  }

  /**
   * Sculpted crystalline/mineral prism spire with crisp facets.
   */
  addCrystal(base, dir, length, radius, sides = 5, opts = {}) {
    const {
      colBase = [0.35, 0.65, 0.85],
      colTip = [0.7, 0.96, 1.0],
      emBase = 0.08,
      emTip = 0.55,
      sp = 0.88,
      anim = [0.02, 1.6, 0, 0],
    } = opts;

    const axis = norm3(dir[0], dir[1], dir[2]);
    const ref = Math.abs(axis[1]) < 0.85 ? [0, 1, 0] : [1, 0, 0];
    const u = norm3(...cross3(axis, ref));
    const v = norm3(...cross3(axis, u));

    const midFrac = 0.66;
    const mid = [
      base[0] + axis[0] * length * midFrac,
      base[1] + axis[1] * length * midFrac,
      base[2] + axis[2] * length * midFrac,
    ];
    const tip = [
      base[0] + axis[0] * length,
      base[1] + axis[1] * length,
      base[2] + axis[2] * length,
    ];

    const ring0 = [];
    const ring1 = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const rx = u[0] * ca + v[0] * sa;
      const ry = u[1] * ca + v[1] * sa;
      const rz = u[2] * ca + v[2] * sa;
      ring0.push([base[0] + rx * radius, base[1] + ry * radius, base[2] + rz * radius]);
      ring1.push([mid[0] + rx * radius * 0.72, mid[1] + ry * radius * 0.72, mid[2] + rz * radius * 0.72]);
    }

    const colMid = mix3(colBase, colTip, 0.55);
    const emMid = (emBase + emTip) * 0.5;
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      this.addFlatTri(ring0[i], ring0[j], ring1[j], colBase, emBase, sp, anim);
      this.addFlatTri(ring0[i], ring1[j], ring1[i], colMid, emMid, sp, anim);
      this.addFlatTri(ring1[i], ring1[j], tip, colTip, emTip, sp, anim);
    }
  }

  /**
   * Sculpted double-sided arched fin / membrane wing / stabilizer sail.
   */
  addFin(root, spanDir, chordDir, length, width, arch = 0.14, opts = {}) {
    const {
      uSteps = 6,
      vSteps = 3,
      colRoot = [0.16, 0.36, 0.55],
      colEdge = [0.22, 0.91, 1.0],
      emRoot = 0.05,
      emEdge = 0.42,
      sp = 0.65,
      animAmp = 0.12,
      animFreq = 1.9,
      animPhase = 0,
      sweep = -0.25,
    } = opts;

    const sDir = norm3(...spanDir);
    const cDir = norm3(...chordDir);
    const up = norm3(...cross3(sDir, cDir));

    const grid = [];
    for (let iu = 0; iu <= uSteps; iu++) {
      const u = iu / uSteps;
      // Smooth aerodynamic chord taper
      const localW = width * Math.sin(Math.pow(u, 0.72) * Math.PI * 0.94 + 0.12);
      const archH = Math.sin(u * Math.PI) * arch;
      const sweepOff = sweep * length * u * u;
      const row = [];
      for (let iv = 0; iv <= vSteps; iv++) {
        const v = iv / vSteps - 0.5; // -0.5 .. 0.5
        const camber = (0.25 - v * v) * 0.16 * width * (1 - u * 0.4);
        const px = root[0] + sDir[0] * (u * length) + cDir[0] * (v * localW + sweepOff) + up[0] * (archH + camber);
        const py = root[1] + sDir[1] * (u * length) + cDir[1] * (v * localW + sweepOff) + up[1] * (archH + camber);
        const pz = root[2] + sDir[2] * (u * length) + cDir[2] * (v * localW + sweepOff) + up[2] * (archH + camber);
        const edgeMix = Math.min(1, u * 0.8 + Math.abs(v) * 0.7);
        const col = mix3(colRoot, colEdge, edgeMix);
        const em = emRoot + (emEdge - emRoot) * (edgeMix * edgeMix);
        const anim = [animAmp * u * u, animFreq, animPhase + u * 1.4, 2];
        row.push({ p: [px, py, pz], col, em, anim });
      }
      grid.push(row);
    }

    // Emit both front and back faces with opposed normals so thin membranes light cleanly from every angle
    for (const flip of [1, -1]) {
      const idxGrid = [];
      for (let iu = 0; iu <= uSteps; iu++) {
        const idxRow = [];
        for (let iv = 0; iv <= vSteps; iv++) {
          const item = grid[iu][iv];
          const pu = grid[Math.min(uSteps, iu + 1)][iv].p;
          const mu = grid[Math.max(0, iu - 1)][iv].p;
          const pv = grid[iu][Math.min(vSteps, iv + 1)].p;
          const mv = grid[iu][Math.max(0, iv - 1)].p;
          const du = [pu[0] - mu[0], pu[1] - mu[1], pu[2] - mu[2]];
          const dv = [pv[0] - mv[0], pv[1] - mv[1], pv[2] - mv[2]];
          const n = norm3(...cross3(du, dv));
          const nf = [n[0] * flip, n[1] * flip, n[2] * flip];
          const off = flip * 0.004;
          const pOff = [item.p[0] + nf[0] * off, item.p[1] + nf[1] * off, item.p[2] + nf[2] * off];
          idxRow.push(this.vertex(pOff, nf, item.col, item.em, sp, item.anim));
        }
        idxGrid.push(idxRow);
      }
      for (let iu = 0; iu < uSteps; iu++) {
        for (let iv = 0; iv < vSteps; iv++) {
          if (flip === 1) {
            this.quad(idxGrid[iu][iv], idxGrid[iu + 1][iv], idxGrid[iu + 1][iv + 1], idxGrid[iu][iv + 1]);
          } else {
            this.quad(idxGrid[iu][iv], idxGrid[iu][iv + 1], idxGrid[iu + 1][iv + 1], idxGrid[iu + 1][iv]);
          }
        }
      }
    }
  }

  /**
   * Luminous sphere / photophore / ocular orb / core lantern.
   */
  addOrb(center, radius, col, em = 0.85, sp = 0.9, stacks = 7, slices = 10, anim = [0.025, 2.2, 0, 0]) {
    const rings = [];
    for (let i = 0; i <= stacks; i++) {
      const phi = (i / stacks) * Math.PI;
      const sphi = Math.sin(phi), cphi = Math.cos(phi);
      const row = [];
      for (let j = 0; j <= slices; j++) {
        const theta = (j / slices) * Math.PI * 2;
        const nx = sphi * Math.cos(theta);
        const ny = cphi;
        const nz = sphi * Math.sin(theta);
        row.push(this.vertex(
          [center[0] + nx * radius, center[1] + ny * radius, center[2] + nz * radius],
          [nx, ny, nz],
          col,
          em,
          sp,
          anim
        ));
      }
      rings.push(row);
    }
    for (let i = 0; i < stacks; i++) {
      for (let j = 0; j < slices; j++) {
        this.quad(rings[i][j], rings[i + 1][j], rings[i + 1][j + 1], rings[i][j + 1]);
      }
    }
  }

  finish() {
    return {
      positions: new Float32Array(this.pos),
      normals: new Float32Array(this.norm),
      colors: new Float32Array(this.col),
      emissive: new Float32Array(this.emissive),
      spec: new Float32Array(this.spec),
      anim: new Float32Array(this.anim),
      indices: new Uint16Array(this.idx),
      vertexCount: this.pos.length / 3,
      triCount: this.idx.length / 3,
    };
  }
}

// ── Species builders ─────────────────────────────────────────────────────────────────────────────

function buildIce(mb, rng, accent) {
  const iceCore = mix3([0.52, 0.78, 0.94], accent.secondary, 0.25);
  const iceDeep = [0.16, 0.34, 0.56];
  const iceRim = mix3([0.74, 0.94, 1.0], accent.primary, 0.35);
  const facets = 6 + Math.floor(rng() * 3); // 6..8-fold radial frost symmetry
  const crownStretch = 0.92 + rng() * 0.24;

  // Sculpted crystalline dorsal carapace crown
  mb.addLathe([
    { y: 0.72 * crownStretch, r: 0.02, col: iceRim, em: 0.45, sp: 0.95 },
    { y: 0.52 * crownStretch, r: 0.34, col: iceCore, em: 0.16, sp: 0.9 },
    { y: 0.28, r: 0.58, col: iceCore, em: 0.12, sp: 0.92 },
    { y: 0.06, r: 0.64, col: iceDeep, em: 0.08, sp: 0.85 },
    { y: -0.14, r: 0.42, col: iceDeep, em: 0.14, sp: 0.8 },
    { y: -0.28, r: 0.16, col: iceCore, em: 0.28, sp: 0.88 },
  ], facets * 2, {
    ribCount: facets,
    ribAmp: 0.14,
    ribColor: accent.primary,
    ribEmissive: 0.32,
    twist: 0.25,
    flat: true,
  });

  // Translucent-look icy collar skirt
  mb.addLathe([
    { y: 0.16, r: 0.56, col: iceCore, em: 0.14, sp: 0.9 },
    { y: -0.02, r: 0.76, col: iceRim, em: 0.22, sp: 0.95 },
    { y: -0.16, r: 0.68, col: iceDeep, em: 0.12, sp: 0.85 },
  ], facets * 3, {
    ribCount: facets,
    ribAmp: 0.12,
    ribColor: accent.secondary,
    ribEmissive: 0.25,
  });

  // Glowing central cryo-nucleus suspended in the ribbed cavity
  mb.addOrb([0, -0.34, 0], 0.22, accent.primary, 0.88, 0.95, 8, 12, [0.045, 2.4, 0, 0]);
  mb.addOrb([0, -0.34, 0], 0.13, accent.secondary, 1.0, 1.0, 6, 8, [0.055, 2.4, 0.6, 0]);

  // Arching frost-silicate ribs cradling the lantern core
  for (let i = 0; i < facets; i++) {
    const a = (i / facets) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const pts = [];
    const rads = [];
    for (let k = 0; k <= 7; k++) {
      const t = k / 7;
      const r = 0.62 * Math.sin(t * Math.PI * 0.78 + 0.35) * (1 - t * 0.32) + 0.18;
      const y = 0.12 - t * 0.76;
      pts.push([ca * r, y, sa * r]);
      rads.push(0.055 * (1 - t * 0.65));
    }
    mb.addTube(pts, rads, 6, {
      colStart: iceCore,
      colEnd: accent.primary,
      emStart: 0.12,
      emEnd: 0.55,
      sp: 0.92,
      animMode: 0,
      animAmp: 0.03,
      animFreq: 1.5,
      animPhase: a,
    });
  }

  // Faceted dorsal ice-prism spires
  for (let i = 0; i < facets; i++) {
    const a = (i / facets) * Math.PI * 2 + 0.25;
    const lean = 0.42 + rng() * 0.25;
    const len = 0.42 + rng() * 0.28;
    mb.addCrystal(
      [Math.cos(a) * 0.38, 0.32, Math.sin(a) * 0.38],
      [Math.cos(a) * lean, 1.0, Math.sin(a) * lean],
      len,
      0.085,
      5,
      { colBase: iceDeep, colTip: accent.secondary, emBase: 0.1, emTip: 0.52, sp: 0.96 }
    );
  }

  // Swaying brine-cilia tendrils underneath
  const tendrilCount = 6 + Math.floor(rng() * 3);
  for (let i = 0; i < tendrilCount; i++) {
    const a = (i / tendrilCount) * Math.PI * 2 + rng() * 0.2;
    const r0 = 0.24 + rng() * 0.18;
    const len = 0.65 + rng() * 0.34;
    const curl = (rng() - 0.5) * 0.32;
    const pts = [];
    const rads = [];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8;
      const sway = Math.sin(t * Math.PI * 1.4) * 0.12;
      const rr = r0 * (1 - t * 0.35) + sway;
      pts.push([Math.cos(a + curl * t) * rr, -0.26 - t * len, Math.sin(a + curl * t) * rr]);
      rads.push(0.036 * (1 - t * 0.78));
    }
    mb.addTube(pts, rads, 5, {
      colStart: iceCore,
      colEnd: accent.primary,
      emStart: 0.15,
      emEnd: 0.72,
      sp: 0.85,
      animMode: 1,
      animAmp: 0.11,
      animFreq: 1.9 + rng() * 0.5,
      animPhase: a * 1.7,
    });
  }
}

function buildOcean(mb, rng, accent) {
  const bellTop = [0.10, 0.26, 0.52];
  const bellMid = [0.16, 0.46, 0.72];
  const bellRim = mix3([0.36, 0.78, 0.94], accent.primary, 0.45);
  const ribs = 8 + Math.floor(rng() * 3);
  const bellWide = 0.72 + rng() * 0.16;

  // Pelagic scalloped medusa/ctenophore dome bell with bioluminescent comb-rows
  mb.addLathe([
    { y: 0.78, r: 0.02, col: bellMid, em: 0.22, sp: 0.88 },
    { y: 0.68, r: bellWide * 0.48, col: bellTop, em: 0.1, sp: 0.86 },
    { y: 0.46, r: bellWide * 0.82, col: bellMid, em: 0.12, sp: 0.88 },
    { y: 0.18, r: bellWide * 1.0, col: bellMid, em: 0.16, sp: 0.9 },
    { y: -0.02, r: bellWide * 0.94, col: bellRim, em: 0.36, sp: 0.92 },
    { y: -0.10, r: bellWide * 0.72, col: bellTop, em: 0.18, sp: 0.8 },
    { y: 0.08, r: bellWide * 0.42, col: bellTop, em: 0.26, sp: 0.8 },
  ], ribs * 3, {
    ribCount: ribs,
    ribAmp: 0.09,
    ribColor: accent.primary,
    ribEmissive: 0.52,
  });

  // Glowing inner mantle column / siphon-lantern
  mb.addLathe([
    { y: 0.32, r: 0.24, col: accent.primary, em: 0.65, sp: 0.9 },
    { y: 0.02, r: 0.30, col: accent.secondary, em: 0.82, sp: 0.92 },
    { y: -0.26, r: 0.18, col: bellRim, em: 0.45, sp: 0.85 },
    { y: -0.52, r: 0.07, col: accent.primary, em: 0.75, sp: 0.9 },
  ], 14, { ribCount: 4, ribAmp: 0.12 });

  // Photophore ring around the bell skirt
  for (let i = 0; i < ribs; i++) {
    const a = (i / ribs) * Math.PI * 2;
    mb.addOrb(
      [Math.cos(a) * bellWide * 0.96, -0.02, Math.sin(a) * bellWide * 0.96],
      0.055,
      accent.secondary,
      0.92,
      0.95,
      5,
      8,
      [0.03, 2.6, a, 0]
    );
  }

  // Paired undulating hydrofoil mantle fins (left & right, plus optional dorsal pair)
  const finPairs = 2;
  for (let p = 0; p < finPairs; p++) {
    const yPos = 0.26 + p * 0.24;
    const zOff = (p - 0.5) * 0.18;
    for (const side of [-1, 1]) {
      mb.addFin(
        [side * bellWide * 0.62, yPos, zOff],
        [side * 0.95, 0.18 - p * 0.08, -0.18],
        [0, 0.12, 1],
        0.58 - p * 0.12,
        0.42 - p * 0.06,
        0.12,
        {
          colRoot: bellMid,
          colEdge: accent.primary,
          emRoot: 0.12,
          emEdge: 0.56,
          sp: 0.82,
          animAmp: 0.16,
          animFreq: 2.1,
          animPhase: p * 1.4,
          sweep: -0.22,
        }
      );
    }
  }

  // Trailing siphonophore oral arms & glowing lure filaments
  const arms = 8 + Math.floor(rng() * 4);
  for (let i = 0; i < arms; i++) {
    const a = (i / arms) * Math.PI * 2 + rng() * 0.18;
    const inner = i % 2 === 0;
    const r0 = inner ? 0.24 : bellWide * 0.66;
    const len = inner ? 0.85 + rng() * 0.26 : 0.72 + rng() * 0.32;
    const pts = [];
    const rads = [];
    for (let k = 0; k <= 9; k++) {
      const t = k / 9;
      const spiral = a + Math.sin(t * Math.PI * 2.0) * 0.28;
      const rr = r0 * (1 - t * 0.25) + Math.sin(t * Math.PI * 1.5 + i) * 0.09;
      pts.push([Math.cos(spiral) * rr, -0.06 - t * len, Math.sin(spiral) * rr]);
      rads.push((inner ? 0.045 : 0.026) * (1 - t * 0.72));
    }
    mb.addTube(pts, rads, 5, {
      colStart: bellMid,
      colEnd: accent.secondary,
      emStart: 0.18,
      emEnd: 0.78,
      sp: 0.85,
      animMode: 1,
      animAmp: 0.14,
      animFreq: 1.7 + (i % 3) * 0.28,
      animPhase: a * 1.3,
    });
    const tip = pts[pts.length - 1];
    mb.addOrb(tip, 0.036, accent.primary, 0.95, 0.95, 5, 6, [0.14, 1.7 + (i % 3) * 0.28, a * 1.3 + 2.6, 1]);
  }
}

function buildVolcanic(mb, rng, accent) {
  const basalt = [0.16, 0.17, 0.22];
  const ironShell = [0.28, 0.25, 0.26];
  const magma = mix3([1.0, 0.48, 0.18], accent.primary, 0.55);
  const ember = mix3([1.0, 0.78, 0.35], accent.secondary, 0.45);
  const segCount = 5;

  // Armored segmented trilobite / scaly-foot carapace body (elongated along Z)
  for (let i = 0; i < segCount; i++) {
    const t = i / (segCount - 1);
    const z = (t - 0.48) * 1.28;
    const archY = Math.sin(t * Math.PI) * 0.22 - 0.04;
    const w = 0.56 * Math.sin(t * Math.PI * 0.84 + 0.28) + 0.18;
    const h = 0.34 * Math.sin(t * Math.PI * 0.88 + 0.22) + 0.12;

    mb.addLathe([
      { y: h, r: 0.03, col: ironShell, em: 0.05, sp: 0.65 },
      { y: h * 0.72, r: w * 0.65, col: ironShell, em: 0.08, sp: 0.7 },
      { y: h * 0.22, r: w * 1.0, col: basalt, em: 0.12, sp: 0.6 },
      { y: -h * 0.22, r: w * 0.88, col: basalt, em: 0.28, sp: 0.55 },
      { y: -h * 0.45, r: w * 0.45, col: magma, em: 0.68, sp: 0.75 },
    ], 14, {
      offset: [0, archY, z],
      scale: [1.0, 0.9, 0.62],
      ribCount: 6,
      ribAmp: 0.12,
      ribColor: magma,
      ribEmissive: 0.45,
      flat: true,
    });
  }

  // Glowing thermal furnace core tucked beneath the armored plates
  mb.addOrb([0, -0.18, 0.02], 0.26, magma, 0.88, 0.8, 7, 10, [0.035, 2.2, 0, 0]);

  // Dorsal hydrothermal chimney vents with incandescent mouths
  const vents = 3 + Math.floor(rng() * 2);
  for (let i = 0; i < vents; i++) {
    const f = vents > 1 ? i / (vents - 1) : 0.5;
    const z = (f - 0.46) * 0.88;
    const x = (i % 2 === 0 ? 1 : -1) * (0.08 + rng() * 0.08);
    const h = 0.34 + (1 - Math.abs(f - 0.45)) * 0.24 + rng() * 0.1;
    mb.addLathe([
      { y: 0.0, r: 0.16, col: basalt, em: 0.08, sp: 0.5 },
      { y: h * 0.55, r: 0.11, col: ironShell, em: 0.18, sp: 0.62 },
      { y: h * 0.92, r: 0.085, col: magma, em: 0.72, sp: 0.8 },
      { y: h, r: 0.05, col: ember, em: 0.96, sp: 0.9 },
    ], 9, {
      offset: [x, 0.24, z],
      tiltZ: (x > 0 ? -1 : 1) * 0.18,
      tiltX: (f - 0.5) * 0.28,
      flat: true,
    });
  }

  // Articulated mineral-claw legs / stabilizing basalt struts
  const legPairs = 4;
  for (let i = 0; i < legPairs; i++) {
    const f = i / (legPairs - 1);
    const z = (f - 0.48) * 1.04;
    for (const side of [-1, 1]) {
      const pts = [
        [side * 0.38, -0.02, z],
        [side * 0.78, 0.08, z + (f - 0.5) * 0.15],
        [side * 0.96, -0.26, z + (f - 0.5) * 0.25],
        [side * 0.76, -0.62, z + (f - 0.5) * 0.3],
      ];
      mb.addTube(pts, [0.068, 0.056, 0.042, 0.018], 6, {
        colStart: ironShell,
        colEnd: magma,
        emStart: 0.06,
        emEnd: 0.62,
        sp: 0.72,
        animMode: 1,
        animAmp: 0.05,
        animFreq: 1.6,
        animPhase: i * 0.9 + (side > 0 ? 0 : Math.PI),
      });
    }
  }

  // Armored head crest & glowing twin mineral-eye lenses
  mb.addCrystal([0, 0.12, 0.66], [0, 0.35, 1], 0.42, 0.12, 5, {
    colBase: basalt, colTip: ember, emBase: 0.1, emTip: 0.68, sp: 0.82,
  });
  for (const side of [-1, 1]) {
    mb.addOrb([side * 0.24, 0.14, 0.58], 0.068, ember, 0.95, 0.95, 6, 8);
  }
}

function buildCloud(mb, rng, accent) {
  const mistBody = [0.22, 0.34, 0.58];
  const mistSilk = [0.46, 0.64, 0.86];
  const podGlow = mix3([0.52, 0.86, 1.0], accent.primary, 0.55);
  const wingSpan = 1.05 + rng() * 0.18;

  // Central buoyant aerostat gas-bladder with tensioned meridian ribs
  mb.addLathe([
    { y: 0.66, r: 0.02, col: podGlow, em: 0.38, sp: 0.78 },
    { y: 0.54, r: 0.36, col: mistSilk, em: 0.18, sp: 0.72 },
    { y: 0.28, r: 0.54, col: mistBody, em: 0.12, sp: 0.7 },
    { y: 0.02, r: 0.48, col: mistBody, em: 0.15, sp: 0.68 },
    { y: -0.22, r: 0.28, col: mistSilk, em: 0.26, sp: 0.75 },
    { y: -0.34, r: 0.06, col: accent.primary, em: 0.55, sp: 0.82 },
  ], 22, {
    scale: [0.95, 1.0, 1.28],
    ribCount: 8,
    ribAmp: 0.075,
    ribColor: accent.primary,
    ribEmissive: 0.34,
  });

  // Flanking secondary buoyancy pods
  for (const side of [-1, 1]) {
    mb.addLathe([
      { y: 0.32, r: 0.02, col: mistSilk, em: 0.22, sp: 0.75 },
      { y: 0.16, r: 0.22, col: mistBody, em: 0.14, sp: 0.72 },
      { y: -0.08, r: 0.18, col: podGlow, em: 0.32, sp: 0.78 },
      { y: -0.24, r: 0.03, col: accent.primary, em: 0.5, sp: 0.8 },
    ], 12, {
      offset: [side * 0.44, 0.06, -0.14],
      scale: [0.85, 0.95, 1.25],
      tiltZ: -side * 0.24,
    });
  }

  // Sweeping stratospheric manta-glider membrane sails (flapping gently in 3D!)
  for (const side of [-1, 1]) {
    mb.addFin(
      [side * 0.34, 0.14, 0.08],
      [side * 1.0, 0.22, -0.18],
      [0, 0.26, 1],
      wingSpan * 1.12,
      0.92,
      0.26,
      {
        uSteps: 7,
        vSteps: 4,
        colRoot: mistBody,
        colEdge: accent.primary,
        emRoot: 0.16,
        emEdge: 0.68,
        sp: 0.82,
        animAmp: 0.22,
        animFreq: 1.55,
        animPhase: 0,
        sweep: -0.28,
      }
    );
    // Secondary trailing stabilizer winglets
    mb.addFin(
      [side * 0.24, -0.06, -0.44],
      [side * 0.88, -0.08, -0.45],
      [0, 0.12, 1],
      0.52,
      0.32,
      0.08,
      {
        colRoot: mistSilk,
        colEdge: accent.secondary,
        emRoot: 0.15,
        emEdge: 0.52,
        sp: 0.76,
        animAmp: 0.16,
        animFreq: 1.85,
        animPhase: 1.1,
        sweep: -0.2,
      }
    );
  }

  // Dorsal electrostatic keel crest with luminous barometer pearls
  mb.addFin(
    [0, 0.46, 0.08],
    [0, 1.0, -0.32],
    [0, 0.25, 1],
    0.42,
    0.72,
    0.04,
    {
      colRoot: mistBody,
      colEdge: accent.secondary,
      emRoot: 0.16,
      emEdge: 0.65,
      sp: 0.85,
      animAmp: 0.06,
      animFreq: 2.0,
      animPhase: 0.5,
      sweep: -0.28,
    }
  );
  for (let k = 0; k < 4; k++) {
    mb.addOrb([0, 0.48 - k * 0.06, 0.44 - k * 0.26], 0.048, accent.secondary, 0.94, 0.95, 5, 8, [0.025, 2.5, k * 0.7, 0]);
  }

  // Suspended gossamer collector filaments with glowing static-charge beads
  const fils = 6 + Math.floor(rng() * 3);
  for (let i = 0; i < fils; i++) {
    const a = (i / fils) * Math.PI * 2;
    const r0 = 0.22 + (i % 2) * 0.14;
    const len = 0.66 + rng() * 0.32;
    const pts = [];
    const rads = [];
    for (let k = 0; k <= 7; k++) {
      const t = k / 7;
      pts.push([
        Math.cos(a) * r0 * (1 - t * 0.2),
        -0.22 - t * len,
        Math.sin(a) * r0 - t * 0.18,
      ]);
      rads.push(0.022 * (1 - t * 0.65));
    }
    mb.addTube(pts, rads, 5, {
      colStart: mistSilk,
      colEnd: accent.primary,
      emStart: 0.16,
      emEnd: 0.72,
      sp: 0.8,
      animMode: 1,
      animAmp: 0.13,
      animFreq: 1.45 + (i % 3) * 0.22,
      animPhase: a,
    });
    mb.addOrb(pts[pts.length - 1], 0.032, accent.secondary, 0.95, 0.95, 5, 6, [0.13, 1.45 + (i % 3) * 0.22, a + 2.6, 1]);
  }
}

// ── Mutation anatomy overlays (0..8+) ────────────────────────────────────────────────────────────

function applyMutations(mb, rng, mutations, accent) {
  const m = Math.max(0, Math.min(10, Math.floor(Number(mutations) || 0)));
  if (m <= 0) return;
  const mutBase = mix3([0.24, 0.34, 0.50], accent.primary, 0.28);

  // Stage 1+: Mirror scales — glossy prismatic dorsal spines
  if (m >= 1) {
    const count = 4 + Math.min(4, m);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + 0.35;
      const len = 0.26 + (i % 2) * 0.12;
      mb.addCrystal(
        [Math.cos(a) * 0.46, 0.34, Math.sin(a) * 0.46],
        [Math.cos(a) * 0.85, 0.72, Math.sin(a) * 0.85],
        len,
        0.055,
        4,
        { colBase: mutBase, colTip: accent.secondary, emBase: 0.2, emTip: 0.78, sp: 0.98 }
      );
    }
  }

  // Stage 2+: Vacuum fins — glowing lateral adaptive vanes
  if (m >= 2) {
    for (const side of [-1, 1]) {
      mb.addFin(
        [side * 0.44, 0.42, -0.08],
        [side * 0.92, 0.55, -0.3],
        [0, 0.28, 1],
        0.58,
        0.30,
        0.1,
        {
          colRoot: mutBase,
          colEdge: accent.secondary,
          emRoot: 0.22,
          emEdge: 0.78,
          sp: 0.92,
          animAmp: 0.16,
          animFreq: 2.3,
          animPhase: 0.8,
          sweep: -0.25,
        }
      );
    }
  }

  // Stage 3+: Snow eyes — radial bioluminescent ocular sensory stalks
  if (m >= 3) {
    const eyes = 4 + Math.min(4, m - 2);
    for (let i = 0; i < eyes; i++) {
      const a = (i / eyes) * Math.PI * 2 + 0.18;
      const ca = Math.cos(a), sa = Math.sin(a);
      const pts = [
        [ca * 0.32, 0.44, sa * 0.32],
        [ca * 0.56, 0.66, sa * 0.56],
        [ca * 0.72, 0.78, sa * 0.72],
      ];
      mb.addTube(pts, [0.032, 0.024, 0.016], 5, {
        colStart: [0.22, 0.38, 0.58],
        colEnd: accent.primary,
        emStart: 0.15,
        emEnd: 0.65,
        sp: 0.88,
        animMode: 1,
        animAmp: 0.06,
        animFreq: 2.4,
        animPhase: a * 2.0,
      });
      mb.addOrb(pts[2], 0.056, accent.secondary, 0.98, 1.0, 6, 8, [0.06, 2.4, a * 2.0 + 2.6, 1]);
    }
  }

  // Stage 4+: Spiral shell / orbital helical ridge crest
  if (m >= 4) {
    const pts = [];
    const rads = [];
    const steps = 22;
    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      const a = t * Math.PI * 2.8;
      const r = 0.84 + Math.sin(t * Math.PI) * 0.16;
      const y = -0.34 + t * 0.96;
      pts.push([Math.cos(a) * r, y, Math.sin(a) * r]);
      rads.push(0.032 * Math.sin(t * Math.PI * 0.88 + 0.12) + 0.01);
    }
    mb.addTube(pts, rads, 6, {
      colStart: accent.primary,
      colEnd: accent.secondary,
      emStart: 0.45,
      emEnd: 0.88,
      sp: 0.95,
      animMode: 3,
      animAmp: 0.05,
      animFreq: 1.4,
      animPhase: 0,
    });
  }

  // Stage 5+: Apex orbiting prismatic crystal corona
  if (m >= 5) {
    const shards = 5 + Math.min(5, m - 4);
    for (let i = 0; i < shards; i++) {
      const a = (i / shards) * Math.PI * 2;
      const r = 1.02 + (i % 2) * 0.1;
      const y = 0.1 + Math.sin(a * 2 + rng()) * 0.28;
      mb.addCrystal(
        [Math.cos(a) * r, y - 0.1, Math.sin(a) * r],
        [Math.cos(a) * 0.3, 1.0, Math.sin(a) * 0.3],
        0.24,
        0.055,
        4,
        {
          colBase: accent.primary,
          colTip: accent.secondary,
          emBase: 0.55,
          emTip: 0.98,
          sp: 1.0,
          anim: [0.08, 1.8, a, 3],
        }
      );
    }
  }
}

function buildParticles(rng, accent) {
  const count = 34;
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count * 3); // speed, phase, size
  for (let i = 0; i < count; i++) {
    const theta = rng() * Math.PI * 2;
    const phi = Math.acos(2 * rng() - 1);
    const r = 1.25 + rng() * 0.85;
    positions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    positions[i * 3 + 1] = Math.cos(phi) * r * 0.82;
    positions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    phases[i * 3] = 0.4 + rng() * 0.9;
    phases[i * 3 + 1] = rng() * Math.PI * 2;
    phases[i * 3 + 2] = 1.8 + rng() * 3.2;
  }
  return { count, positions, phases, color: accent.primary, secondary: accent.secondary };
}

// ── Machine & Cyborg evolutionary builders (v0.53) ───────────────────────────────────────────────

function buildMachine(mb, rng, accent) {
  const alloy = [0.28, 0.33, 0.42];
  const plate = [0.46, 0.52, 0.62];
  const dark = [0.12, 0.16, 0.24];
  const sides = 6 + Math.floor(rng() * 3);

  // Articulated metallic hexagonal core chassis (zero organic tissue)
  mb.addLathe([
    { y: 0.72, r: 0.04, col: plate, em: 0.15, sp: 0.92 },
    { y: 0.54, r: 0.44, col: plate, em: 0.10, sp: 0.90 },
    { y: 0.22, r: 0.58, col: alloy, em: 0.08, sp: 0.88 },
    { y: -0.18, r: 0.52, col: dark, em: 0.12, sp: 0.85 },
    { y: -0.46, r: 0.28, col: alloy, em: 0.22, sp: 0.90 },
    { y: -0.66, r: 0.06, col: accent.primary, em: 0.65, sp: 0.95 },
  ], sides, { flat: true, ribCount: sides, ribAmp: 0.08, ribColor: accent.primary, ribEmissive: 0.32 });

  // Central optic sensor cluster & carrier lens
  mb.addOrb([0, 0.24, 0.46], 0.18, dark, 0.1, 0.95, 6, 8);
  mb.addOrb([0, 0.24, 0.58], 0.11, accent.primary, 0.98, 1.0, 6, 8, [0.03, 3.0, 0, 0]);
  for (const s of [-1, 1]) {
    mb.addOrb([s * 0.28, 0.34, 0.38], 0.06, accent.secondary, 0.92, 0.95, 5, 6);
  }

  // Orbiting metallic gyro-ring & carrier antenna spires
  const ringPts = [], ringRads = [];
  for (let k = 0; k <= 20; k++) {
    const a = (k / 20) * Math.PI * 2;
    ringPts.push([Math.cos(a) * 0.86, Math.sin(a * 2) * 0.06 + 0.05, Math.sin(a) * 0.86]);
    ringRads.push(0.036);
  }
  mb.addTube(ringPts, ringRads, 6, {
    colStart: plate, colEnd: accent.primary, emStart: 0.15, emEnd: 0.55, sp: 0.95,
    animMode: 3, animAmp: 0.03, animFreq: 1.5, animPhase: 0,
  });

  // Articulated manipulator arms / sensor pylons
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.2;
    const ca = Math.cos(a), sa = Math.sin(a);
    mb.addTube([
      [ca * 0.42, -0.05, sa * 0.42],
      [ca * 0.78, -0.22, sa * 0.78],
      [ca * 0.68, -0.68, sa * 0.68],
    ], [0.058, 0.045, 0.025], 5, {
      colStart: alloy, colEnd: accent.secondary, emStart: 0.08, emEnd: 0.65, sp: 0.92,
      animMode: 0, animAmp: 0.025, animFreq: 1.8, animPhase: a,
    });
    mb.addCrystal([ca * 0.36, 0.48, sa * 0.36], [ca * 0.3, 1.0, sa * 0.3], 0.34, 0.042, 4, {
      colBase: dark, colTip: accent.primary, emBase: 0.12, emTip: 0.82, sp: 0.96,
    });
  }
}

function applyCyborgOverlay(mb, rng, accent) {
  const steel = [0.56, 0.62, 0.70];
  const conduit = accent.secondary;
  // Cybernetic visor bridge + twin metallic thruster pylons + neural conduit arcs
  mb.addTube([
    [-0.44, 0.32, 0.38], [0, 0.38, 0.56], [0.44, 0.32, 0.38],
  ], [0.038, 0.048, 0.038], 6, {
    colStart: steel, colEnd: conduit, emStart: 0.25, emEnd: 0.85, sp: 0.98, animMode: 0, animAmp: 0.015,
  });
  for (const side of [-1, 1]) {
    mb.addTube([
      [side * 0.38, 0.42, -0.18],
      [side * 0.76, 0.56, -0.34],
      [side * 0.88, 0.22, -0.42],
    ], [0.048, 0.056, 0.035], 6, {
      colStart: steel, colEnd: accent.primary, emStart: 0.18, emEnd: 0.78, sp: 0.96, animMode: 0, animAmp: 0.02,
    });
    mb.addOrb([side * 0.88, 0.22, -0.42], 0.072, conduit, 0.95, 1.0, 5, 8);
  }
}

// ── Extra 3D species archetypes (v0.54: 19 distinct War-Leader & Species body plans!) ────────────

const ARCHETYPE_NAMES = {
  ice: ['Cryosiphon Nautilus', 'Glacial Mantis-Stalker', 'Shatter-Moth Seraph', 'Permafrost Monolith'],
  ocean: ['Bathycorona Medusa', 'Abyssal Nautiloid Sovereign', 'Pelagic Manta-Regent', 'Hydro-Serpent Hydra'],
  volcanic: ['Pyroclast Trilobite', 'Caldera Goliath', 'Magma Wyrm-Sovereign', 'Basalt Spider-Lich'],
  cloud: ['Aeronaut Manta-Glider', 'Strato-Dirigible Crown', 'Cyclone Valkyrie', 'Baro-Kraken Sky-Jelly'],
  machine: ['Axiom Hex-Monolith', 'Tesseract Archon', 'Chrono-Tripod Sentinel'],
};

function buildIceMantis(mb, rng, accent) {
  const ice = [0.58, 0.84, 0.98], deep = [0.16, 0.34, 0.58];
  // Upright segmented frost-mantis thorax & faceted head crest
  mb.addLathe([
    { y: 0.92, r: 0.03, col: accent.secondary, em: 0.55, sp: 0.96 },
    { y: 0.72, r: 0.28, col: ice, em: 0.22, sp: 0.92 },
    { y: 0.44, r: 0.20, col: deep, em: 0.14, sp: 0.88 },
    { y: 0.05, r: 0.38, col: ice, em: 0.18, sp: 0.92 },
    { y: -0.42, r: 0.30, col: deep, em: 0.15, sp: 0.86 },
    { y: -0.74, r: 0.08, col: accent.primary, em: 0.55, sp: 0.95 },
  ], 10, { flat: true, ribCount: 5, ribAmp: 0.15, ribColor: accent.primary, ribEmissive: 0.35 });
  // Twin glowing faceted optic orbs & crown horns
  for (const s of [-1, 1]) {
    mb.addOrb([s * 0.20, 0.70, 0.22], 0.085, accent.secondary, 0.98, 1.0, 6, 8);
    mb.addCrystal([s * 0.18, 0.78, 0.02], [s * 0.65, 1.0, -0.25], 0.48, 0.07, 4, { colBase: deep, colTip: accent.secondary, emTip: 0.75 });
    // Scythed ice-prism raptorial forelimbs
    mb.addTube([
      [s * 0.28, 0.28, 0.14], [s * 0.68, 0.42, 0.44], [s * 0.54, 0.02, 0.82], [s * 0.24, -0.32, 0.68],
    ], [0.07, 0.06, 0.048, 0.018], 6, { colStart: ice, colEnd: accent.primary, emEnd: 0.72, animMode: 1, animAmp: 0.07, animPhase: s });
    // Twin crystalline walking struts per side
    for (let k = 0; k < 2; k++) {
      const z = -0.15 - k * 0.28;
      mb.addTube([
        [s * 0.28, -0.22, z], [s * 0.76, -0.14, z - 0.12], [s * 0.88, -0.82, z - 0.18],
      ], [0.055, 0.042, 0.018], 5, { colStart: deep, colEnd: ice, emEnd: 0.42, animMode: 0, animAmp: 0.03 });
    }
  }
}

function buildIceSeraph(mb, rng, accent) {
  const ice = [0.64, 0.88, 1.0], deep = [0.18, 0.38, 0.64];
  // Elongated frost-spindle thorax & glowing permafrost heart
  mb.addLathe([
    { y: 0.86, r: 0.02, col: accent.secondary, em: 0.65, sp: 0.98 },
    { y: 0.56, r: 0.26, col: ice, em: 0.24, sp: 0.94 },
    { y: 0.10, r: 0.32, col: deep, em: 0.16, sp: 0.90 },
    { y: -0.48, r: 0.18, col: ice, em: 0.28, sp: 0.92 },
    { y: -0.92, r: 0.03, col: accent.primary, em: 0.78, sp: 0.98 },
  ], 12, { flat: true, twist: 0.5 });
  mb.addOrb([0, 0.26, 0.22], 0.16, accent.primary, 0.95, 1.0, 7, 10);
  // 4 sweeping glacier-crystal wings
  for (const s of [-1, 1]) {
    mb.addFin([s * 0.22, 0.34, 0], [s * 1.0, 0.42, -0.22], [0, 0.3, 1], 1.12, 0.62, 0.18, {
      colRoot: deep, colEdge: accent.secondary, emRoot: 0.18, emEdge: 0.78, animAmp: 0.22, animFreq: 1.8, animPhase: 0,
    });
    mb.addFin([s * 0.18, -0.05, -0.05], [s * 0.92, -0.35, -0.28], [0, 0.25, 1], 0.86, 0.46, 0.12, {
      colRoot: ice, colEdge: accent.primary, emRoot: 0.2, emEdge: 0.72, animAmp: 0.18, animFreq: 2.1, animPhase: 1.1,
    });
    mb.addCrystal([s * 0.12, 0.68, 0.12], [s * 0.45, 1.0, 0.3], 0.42, 0.045, 4, { colBase: ice, colTip: accent.secondary, emTip: 0.85 });
  }
}

function buildIceMonolith(mb, rng, accent) {
  const ice = [0.56, 0.82, 0.96], deep = [0.14, 0.32, 0.55];
  // Stacked floating hexagonal cryo-cathedral spire + triple orbital prism moons
  for (let tier = 0; tier < 3; tier++) {
    const y0 = 0.52 - tier * 0.48;
    const rad = 0.58 - Math.abs(tier - 1) * 0.14;
    mb.addLathe([
      { y: y0 + 0.18, r: rad * 0.45, col: ice, em: 0.22, sp: 0.96 },
      { y: y0, r: rad, col: deep, em: 0.12, sp: 0.92 },
      { y: y0 - 0.18, r: rad * 0.52, col: accent.primary, em: 0.45, sp: 0.96 },
    ], 6, { flat: true, twist: tier * 0.52 });
  }
  mb.addOrb([0, 0.04, 0], 0.28, accent.secondary, 0.96, 1.0, 8, 10);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    mb.addCrystal([Math.cos(a) * 0.72, 0.12 + (i % 2) * 0.24, Math.sin(a) * 0.72], [0, 1, 0], 0.46, 0.09, 5, {
      colBase: deep, colTip: accent.secondary, emBase: 0.18, emTip: 0.88, anim: [0.06, 1.9, a, 3],
    });
  }
}

function buildOceanNautiloid(mb, rng, accent) {
  const shellA = [0.14, 0.36, 0.62], shellB = [0.32, 0.68, 0.88];
  // Coiled chambered spiral shell + armored hood + radial crown of 10 tentacles
  const pts = [], rads = [];
  for (let k = 0; k <= 24; k++) {
    const t = k / 24;
    const ang = t * Math.PI * 3.4;
    const r = 0.08 + t * 0.62;
    pts.push([0, 0.22 + Math.sin(ang) * r, -0.18 + Math.cos(ang) * r]);
    rads.push(0.05 + t * 0.26);
  }
  mb.addTube(pts, rads, 10, { colStart: shellA, colEnd: shellB, emStart: 0.12, emEnd: 0.42, animMode: 0, animAmp: 0.02 });
  for (const s of [-1, 1]) {
    mb.addOrb([s * 0.26, 0.16, 0.52], 0.095, accent.secondary, 0.98, 1.0, 6, 8);
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const tPts = [], tRads = [];
    for (let k = 0; k <= 7; k++) {
      const f = k / 7;
      tPts.push([Math.cos(a) * (0.22 + f * 0.26), -0.05 - f * 0.76 + Math.sin(a) * 0.16, 0.46 + f * 0.32]);
      tRads.push(0.042 * (1 - f * 0.75));
    }
    mb.addTube(tPts, tRads, 5, { colStart: shellB, colEnd: accent.primary, emEnd: 0.82, animMode: 1, animAmp: 0.15, animPhase: a });
  }
}

function buildOceanManta(mb, rng, accent) {
  const deep = [0.08, 0.24, 0.50], mid = [0.18, 0.52, 0.78];
  mb.addLathe([
    { y: 0.24, r: 0.04, col: mid, em: 0.2, sp: 0.9 },
    { y: 0.12, r: 0.46, col: deep, em: 0.14, sp: 0.88 },
    { y: -0.06, r: 0.52, col: mid, em: 0.25, sp: 0.92 },
    { y: -0.18, r: 0.18, col: accent.primary, em: 0.55, sp: 0.95 },
  ], 16, { scale: [1.1, 0.8, 1.65] });
  for (const s of [-1, 1]) {
    mb.addFin([s * 0.34, 0.02, 0.12], [s * 1.0, 0.08, -0.32], [0, 0.15, 1], 1.18, 0.96, 0.16, {
      colRoot: deep, colEdge: accent.primary, emRoot: 0.14, emEdge: 0.72, animAmp: 0.22, animFreq: 1.7,
    });
    mb.addOrb([s * 0.28, 0.12, 0.62], 0.065, accent.secondary, 0.98, 1.0, 5, 8);
  }
  mb.addTube([[0, 0, -0.62], [0, -0.08, -1.12], [0.08, 0.04, -1.58]], [0.08, 0.04, 0.015], 6, {
    colStart: mid, colEnd: accent.secondary, emEnd: 0.88, animMode: 1, animAmp: 0.18,
  });
  mb.addOrb([0.08, 0.04, -1.58], 0.075, accent.secondary, 1.0, 1.0, 6, 8);
}

function buildOceanHydra(mb, rng, accent) {
  const deep = [0.10, 0.30, 0.56], mid = [0.22, 0.58, 0.84];
  // Sinuous S-curve abyssal sea-dragon + ruffled gill-frills + twin crest barbels
  const spine = [], sRads = [];
  for (let k = 0; k <= 14; k++) {
    const t = k / 14;
    spine.push([Math.sin(t * Math.PI * 2.2) * 0.34, 0.72 - t * 1.48, Math.cos(t * Math.PI * 1.6) * 0.32]);
    sRads.push(0.24 * Math.sin(t * Math.PI * 0.85 + 0.18) + 0.04);
  }
  mb.addTube(spine, sRads, 9, { colStart: mid, colEnd: deep, emStart: 0.24, emEnd: 0.52, animMode: 1, animAmp: 0.09 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    mb.addFin([spine[1][0], spine[1][1], spine[1][2]], [Math.cos(a), 0.35, Math.sin(a)], [0, 1, 0], 0.56, 0.34, 0.08, {
      colRoot: mid, colEdge: accent.secondary, emRoot: 0.22, emEdge: 0.82, animAmp: 0.16, animPhase: a,
    });
  }
  for (const s of [-1, 1]) mb.addOrb([spine[1][0] + s * 0.18, spine[1][1] + 0.08, spine[1][2] + 0.18], 0.075, accent.secondary, 0.98, 1.0, 6, 8);
}

function buildVolcanicGoliath(mb, rng, accent) {
  const basalt = [0.16, 0.16, 0.21], iron = [0.32, 0.26, 0.25], magma = mix3([1.0, 0.45, 0.16], accent.primary, 0.5);
  // Broad-shouldered obsidian titan + glowing furnace chest + massive crusher arms + horned slag crown
  mb.addLathe([
    { y: 0.86, r: 0.18, col: iron, em: 0.12, sp: 0.72 },
    { y: 0.62, r: 0.36, col: basalt, em: 0.18, sp: 0.65 },
    { y: 0.26, r: 0.64, col: iron, em: 0.22, sp: 0.72 },
    { y: -0.22, r: 0.46, col: basalt, em: 0.35, sp: 0.65 },
    { y: -0.74, r: 0.34, col: basalt, em: 0.2, sp: 0.6 },
  ], 10, { flat: true, ribCount: 5, ribAmp: 0.14, ribColor: magma, ribEmissive: 0.65 });
  mb.addOrb([0, 0.24, 0.48], 0.22, magma, 0.95, 0.9, 7, 10);
  for (const s of [-1, 1]) {
    mb.addCrystal([s * 0.22, 0.82, 0.05], [s * 0.7, 1.0, 0.1], 0.44, 0.09, 5, { colBase: basalt, colTip: magma, emTip: 0.85 });
    mb.addTube([
      [s * 0.56, 0.34, 0.06], [s * 0.96, 0.04, 0.22], [s * 0.84, -0.44, 0.48],
    ], [0.16, 0.18, 0.14], 6, { colStart: iron, colEnd: magma, emEnd: 0.78, animMode: 0, animAmp: 0.03 });
    mb.addCrystal([s * 0.84, -0.44, 0.48], [s * 0.2, -0.6, 0.8], 0.42, 0.13, 4, { colBase: basalt, colTip: accent.secondary, emTip: 0.82 });
  }
}

function buildVolcanicWyrm(mb, rng, accent) {
  const basalt = [0.16, 0.15, 0.20], magma = mix3([1.0, 0.48, 0.16], accent.primary, 0.55);
  // Rearing cobra-hooded obsidian magma serpent
  const pts = [], rads = [];
  for (let k = 0; k <= 12; k++) {
    const t = k / 12;
    pts.push([Math.sin(t * Math.PI * 1.4) * 0.24, 0.78 - t * 1.48, Math.sin(t * Math.PI * 2.1) * 0.34]);
    rads.push(0.26 * (1 - t * 0.55));
  }
  mb.addTube(pts, rads, 8, { colStart: basalt, colEnd: magma, emStart: 0.16, emEnd: 0.72, animMode: 1, animAmp: 0.06 });
  // Flared incandescent hood plates
  for (const s of [-1, 1]) {
    mb.addFin([s * 0.16, 0.52, pts[2][2]], [s * 1.0, 0.12, -0.25], [0, 1, 0], 0.66, 0.58, 0.1, {
      colRoot: basalt, colEdge: magma, emRoot: 0.22, emEdge: 0.88, animAmp: 0.08,
    });
    mb.addOrb([s * 0.16, 0.68, pts[1][2] + 0.18], 0.075, accent.secondary, 0.98, 1.0, 6, 8);
  }
  mb.addCrystal([0, 0.82, pts[0][2]], [0, 0.6, 0.8], 0.46, 0.12, 5, { colBase: basalt, colTip: accent.secondary, emTip: 0.9 });
}

function buildVolcanicSpider(mb, rng, accent) {
  const basalt = [0.16, 0.16, 0.22], magma = mix3([1.0, 0.44, 0.14], accent.primary, 0.52);
  // Faceted obsidian spider-lich with furnace core & 6 tall arched needle-basalt legs
  mb.addLathe([
    { y: 0.52, r: 0.04, col: magma, em: 0.78, sp: 0.85 },
    { y: 0.22, r: 0.52, col: basalt, em: 0.15, sp: 0.7 },
    { y: -0.18, r: 0.48, col: basalt, em: 0.28, sp: 0.72 },
    { y: -0.44, r: 0.12, col: magma, em: 0.88, sp: 0.9 },
  ], 8, { flat: true, ribCount: 4, ribAmp: 0.16, ribColor: magma, ribEmissive: 0.72 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.25;
    const ca = Math.cos(a), sa = Math.sin(a);
    mb.addTube([
      [ca * 0.42, 0.04, sa * 0.42], [ca * 0.92, 0.42, sa * 0.92], [ca * 1.06, -0.68, sa * 1.06],
    ], [0.068, 0.05, 0.02], 5, { colStart: basalt, colEnd: magma, emEnd: 0.75, animMode: 1, animAmp: 0.06, animPhase: a });
  }
  for (let i = 0; i < 3; i++) {
    const a = -0.5 + i * 0.5;
    mb.addOrb([Math.sin(a) * 0.24, 0.24, 0.46], 0.068, accent.secondary, 0.98, 1.0, 5, 8);
  }
}

function buildCloudDirigible(mb, rng, accent) {
  const mist = [0.28, 0.40, 0.66], silk = [0.56, 0.74, 0.94];
  // Triple-lobed cathedral zeppelin gas-sacs + luminous ventral gondola lantern
  for (const [ox, oy, sc] of [[0, 0.26, 1.0], [-0.46, 0.04, 0.68], [0.46, 0.04, 0.68]]) {
    mb.addLathe([
      { y: 0.56 * sc, r: 0.03, col: silk, em: 0.32, sp: 0.8 },
      { y: 0.28 * sc, r: 0.42 * sc, col: mist, em: 0.16, sp: 0.76 },
      { y: -0.12 * sc, r: 0.36 * sc, col: silk, em: 0.26, sp: 0.8 },
      { y: -0.38 * sc, r: 0.05, col: accent.primary, em: 0.65, sp: 0.9 },
    ], 16, { offset: [ox, oy, 0], scale: [1, 1, 1.48], ribCount: 6, ribAmp: 0.08, ribColor: accent.primary, ribEmissive: 0.35 });
  }
  mb.addOrb([0, -0.44, 0.08], 0.22, accent.secondary, 0.95, 0.95, 7, 10);
  for (const s of [-1, 1]) {
    mb.addFin([s * 0.24, -0.32, -0.42], [s * 0.9, -0.25, -0.5], [0, 0.3, 1], 0.68, 0.36, 0.08, {
      colRoot: mist, colEdge: accent.secondary, emEdge: 0.72, animAmp: 0.16,
    });
  }
}

function buildCloudValkyrie(mb, rng, accent) {
  const mist = [0.30, 0.44, 0.72], silk = [0.64, 0.82, 0.98];
  // Upright aero-seraph with 6 radiating swept storm-vane plumes + pearl halo
  mb.addLathe([
    { y: 0.82, r: 0.04, col: accent.secondary, em: 0.65, sp: 0.9 },
    { y: 0.48, r: 0.30, col: silk, em: 0.24, sp: 0.82 },
    { y: 0.0, r: 0.24, col: mist, em: 0.18, sp: 0.78 },
    { y: -0.68, r: 0.46, col: silk, em: 0.34, sp: 0.85 },
  ], 18, { ribCount: 6, ribAmp: 0.1, ribColor: accent.primary, ribEmissive: 0.42 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    mb.addFin([Math.cos(a) * 0.24, 0.32, Math.sin(a) * 0.24], [Math.cos(a), 0.38, Math.sin(a)], [0, 1, 0], 0.92, 0.42, 0.14, {
      colRoot: mist, colEdge: accent.secondary, emRoot: 0.18, emEdge: 0.82, animAmp: 0.2, animPhase: a,
    });
    mb.addOrb([Math.cos(a) * 0.46, 0.76, Math.sin(a) * 0.46], 0.055, accent.secondary, 0.98, 1.0, 5, 6);
  }
}

function buildCloudKraken(mb, rng, accent) {
  const mist = [0.24, 0.38, 0.64], silk = [0.54, 0.76, 0.96];
  // Tiered twin parachute-canopy domes + electrostatic core + lightning whips
  for (const [y0, r0] of [[0.46, 0.78], [0.06, 0.56]]) {
    mb.addLathe([
      { y: y0 + 0.34, r: 0.04, col: silk, em: 0.38, sp: 0.84 },
      { y: y0 + 0.12, r: r0, col: mist, em: 0.16, sp: 0.78 },
      { y: y0 - 0.06, r: r0 * 0.88, col: accent.primary, em: 0.48, sp: 0.88 },
    ], 18, { ribCount: 8, ribAmp: 0.09, ribColor: accent.secondary, ribEmissive: 0.38 });
  }
  mb.addOrb([0, -0.18, 0], 0.24, accent.secondary, 0.96, 1.0, 7, 10);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    mb.addTube([
      [Math.cos(a) * 0.34, -0.06, Math.sin(a) * 0.34],
      [Math.cos(a + 0.3) * 0.52, -0.52, Math.sin(a + 0.3) * 0.52],
      [Math.cos(a - 0.2) * 0.28, -0.98, Math.sin(a - 0.2) * 0.28],
    ], [0.04, 0.03, 0.015], 5, { colStart: silk, colEnd: accent.secondary, emEnd: 0.9, animMode: 1, animAmp: 0.18, animPhase: a });
  }
}

function buildMachineArchon(mb, rng, accent) {
  const plate = [0.52, 0.58, 0.68], dark = [0.14, 0.18, 0.26];
  // Nested geometric diamond rings + hovering central prism eye + 4 floating shard pylons
  mb.addOrb([0, 0.05, 0], 0.28, accent.primary, 0.98, 1.0, 8, 10, [0.04, 2.8, 0, 0]);
  for (let r = 0; r < 2; r++) {
    const pts = [], rads = [];
    for (let k = 0; k <= 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const rad = r ? 0.84 : 0.62;
      pts.push(r ? [Math.cos(a) * rad, Math.sin(a) * rad, 0] : [Math.cos(a) * rad, 0, Math.sin(a) * rad]);
      rads.push(0.05);
    }
    mb.addTube(pts, rads, 6, { colStart: plate, colEnd: accent.secondary, emStart: 0.22, emEnd: 0.72, animMode: 3, animAmp: 0.04, animPhase: r * 1.5 });
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    mb.addCrystal([Math.cos(a) * 0.78, -0.25, Math.sin(a) * 0.78], [0, 1, 0], 0.62, 0.11, 4, {
      colBase: dark, colTip: accent.secondary, emBase: 0.15, emTip: 0.88, anim: [0.06, 2.0, a, 3],
    });
  }
}

function buildMachineTripod(mb, rng, accent) {
  const alloy = [0.34, 0.40, 0.50], dark = [0.12, 0.16, 0.22];
  // Inverted-pyramid armored command head + twin radar dishes + 3 articulated hydraulic walker legs
  mb.addLathe([
    { y: 0.78, r: 0.58, col: alloy, em: 0.16, sp: 0.92 },
    { y: 0.44, r: 0.44, col: dark, em: 0.22, sp: 0.90 },
    { y: 0.04, r: 0.12, col: accent.primary, em: 0.82, sp: 0.98 },
  ], 4, { flat: true, ribCount: 4, ribAmp: 0.1, ribColor: accent.primary, ribEmissive: 0.45 });
  mb.addOrb([0, 0.52, 0.42], 0.15, accent.secondary, 0.98, 1.0, 6, 8);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    const ca = Math.cos(a), sa = Math.sin(a);
    mb.addTube([
      [ca * 0.34, 0.38, sa * 0.34], [ca * 0.78, 0.14, sa * 0.78], [ca * 0.64, -0.84, sa * 0.64],
    ], [0.075, 0.06, 0.032], 6, { colStart: alloy, colEnd: accent.primary, emEnd: 0.62, animMode: 0, animAmp: 0.02 });
  }
}

// ── v0.55 body plans: land animals, insectoids, avians and living stone (claude) ───────────────
// Built from the same lathe, tube, fin, crystal and orb primitives. +z is forward, +y is up.
const BIOME_SKIN = {
  ice:      { skin: [0.50, 0.74, 0.90], dark: [0.16, 0.30, 0.50], light: [0.82, 0.95, 1.0] },
  ocean:    { skin: [0.20, 0.52, 0.70], dark: [0.08, 0.22, 0.40], light: [0.55, 0.88, 0.95] },
  volcanic: { skin: [0.34, 0.26, 0.24], dark: [0.14, 0.12, 0.14], light: [1.0, 0.56, 0.24] },
  cloud:    { skin: [0.56, 0.66, 0.86], dark: [0.26, 0.34, 0.56], light: [0.90, 0.94, 1.0] },
  desert:   { skin: [0.72, 0.56, 0.34], dark: [0.38, 0.26, 0.14], light: [1.0, 0.86, 0.56] },
  jungle:   { skin: [0.26, 0.52, 0.28], dark: [0.10, 0.24, 0.12], light: [0.70, 1.0, 0.52] },
  crystal:  { skin: [0.56, 0.44, 0.82], dark: [0.22, 0.16, 0.40], light: [0.92, 0.84, 1.0] },
};
const skinFor = (kind) => BIOME_SKIN[kind] || BIOME_SKIN.ice;
function leg(mb, top, knee, foot, r, col, colEnd, phase, claw = null) {
  mb.addTube([top, knee, foot], [r, r * 0.8, r * 0.62], 6, { colStart: col, colEnd, emStart: 0.06, emEnd: 0.2, animMode: 1, animAmp: 0.03, animPhase: phase });
  if (claw) for (const dx of [-0.05, 0, 0.05]) mb.addCrystal([foot[0] + dx, foot[1], foot[2] + 0.02], [dx * 2, -0.25, 1], 0.12, 0.022, 4, { colBase: colEnd, colTip: claw, emTip: 0.5 });
}
function buildUrsine(mb, rng, accent, kind) {
  const k = skinFor(kind), fur = mix3(k.skin, [0.42, 0.32, 0.26], 0.35), mane = mix3(k.dark, accent.primary, 0.15);
  // heavy shouldered quadruped: barrel torso, hump, broad head and blunt snout
  mb.addTube([[0, 0.05, -0.62], [0, 0.16, -0.15], [0, 0.26, 0.32], [0, 0.24, 0.6]], [0.3, 0.4, 0.44, 0.3], 12, { colStart: fur, colEnd: mane, emStart: 0.04, emEnd: 0.08, animMode: 0, animAmp: 0.015 });
  mb.addOrb([0, 0.48, 0.28], 0.26, mane, 0.08, 0.35, 7, 10);
  mb.addOrb([0, 0.36, 0.86], 0.24, fur, 0.06, 0.4, 8, 10);
  mb.addTube([[0, 0.32, 0.98], [0, 0.27, 1.14]], [0.13, 0.09], 8, { colStart: fur, colEnd: k.dark, emStart: 0.05, emEnd: 0.1, animMode: 0, animAmp: 0.01 });
  mb.addOrb([0, 0.28, 1.17], 0.05, [0.05, 0.05, 0.06], 0.1, 0.9, 5, 6);
  for (const s of [-1, 1]) {
    mb.addOrb([s * 0.12, 0.46, 1.04], 0.04, accent.secondary, 0.95, 1.0, 5, 6);
    mb.addCrystal([s * 0.14, 0.56, 0.8], [s * 0.3, 1, -0.2], 0.14, 0.06, 5, { colBase: fur, colTip: mane, emTip: 0.2 });
    leg(mb, [s * 0.26, 0.12, 0.38], [s * 0.3, -0.32, 0.42], [s * 0.28, -0.72, 0.46], 0.13, fur, k.dark, s, k.light);
    leg(mb, [s * 0.24, 0.04, -0.44], [s * 0.28, -0.34, -0.5], [s * 0.26, -0.72, -0.44], 0.13, fur, k.dark, -s, k.light);
  }
  mb.addTube([[0, 0.12, -0.7], [0, 0.18, -0.86], [0, 0.1, -0.98]], [0.07, 0.05, 0.02], 5, { colStart: fur, colEnd: mane, animMode: 1, animAmp: 0.06 });
  for (let i = 0; i < 5; i++) mb.addCrystal([0, 0.62 - i * 0.02, 0.36 - i * 0.16], [0, 1, -0.4], 0.16 - i * 0.015, 0.05, 4, { colBase: mane, colTip: accent.primary, emTip: 0.5 });
}
function buildSaurian(mb, rng, accent, kind) {
  const k = skinFor(kind), scale = mix3(k.skin, [0.36, 0.5, 0.3], 0.3);
  // bipedal stalker: forward-leaning torso balanced by a long tail, long jaw, plates along the spine
  mb.addTube([[0, -0.86 + 0.95, -1.15], [0, 0.04, -0.62], [0, 0.12, -0.1], [0, 0.32, 0.34], [0, 0.56, 0.58]], [0.03, 0.16, 0.3, 0.26, 0.15], 10, { colStart: k.dark, colEnd: scale, emStart: 0.04, emEnd: 0.08, animMode: 1, animAmp: 0.03 });
  mb.addTube([[0, 0.66, 0.62], [0, 0.68, 0.86], [0, 0.6, 1.08]], [0.16, 0.13, 0.05], 9, { colStart: scale, colEnd: k.dark, emStart: 0.06, emEnd: 0.12, animMode: 0, animAmp: 0.01 });
  mb.addTube([[0, 0.55, 0.66], [0, 0.5, 0.92], [0, 0.52, 1.02]], [0.1, 0.07, 0.03], 6, { colStart: k.dark, colEnd: scale, animMode: 1, animAmp: 0.02 });
  for (const s of [-1, 1]) {
    mb.addOrb([s * 0.1, 0.74, 0.86], 0.04, accent.secondary, 0.98, 1.0, 5, 6);
    mb.addTube([[s * 0.2, 0.06, -0.06], [s * 0.26, -0.36, -0.2], [s * 0.22, -0.8, 0.04]], [0.15, 0.1, 0.07], 7, { colStart: scale, colEnd: k.dark, animMode: 1, animAmp: 0.03, animPhase: s });
    for (const dx of [-0.06, 0, 0.06]) mb.addCrystal([s * 0.22 + dx, -0.8, 0.06], [dx * 2, -0.2, 1], 0.16, 0.025, 4, { colBase: k.dark, colTip: k.light, emTip: 0.4 });
    mb.addTube([[s * 0.16, 0.26, 0.4], [s * 0.24, 0.12, 0.56], [s * 0.2, 0.04, 0.66]], [0.05, 0.04, 0.02], 5, { colStart: scale, colEnd: k.dark, animMode: 1, animAmp: 0.05 });
  }
  for (let i = 0; i < 7; i++) { const z = 0.42 - i * 0.2; mb.addFin([0, 0.38 - i * 0.04, z], [0, 1, -0.15], [0, 0, 1], 0.2 - Math.abs(i - 2) * 0.015, 0.14, 0.02, { colRoot: k.dark, colEdge: accent.primary, emRoot: 0.1, emEdge: 0.6, animAmp: 0.02 }); }
}
function buildHexapod(mb, rng, accent, kind) {
  const k = skinFor(kind), hide = mix3(k.skin, [0.62, 0.52, 0.4], 0.25);
  // six-legged grazer-lord: long barrel, raised neck, sweeping horns and a frill
  mb.addTube([[0, 0.08, -0.8], [0, 0.14, -0.3], [0, 0.16, 0.2], [0, 0.18, 0.55]], [0.22, 0.32, 0.32, 0.24], 12, { colStart: hide, colEnd: k.skin, emStart: 0.04, emEnd: 0.08, animMode: 0, animAmp: 0.015 });
  mb.addTube([[0, 0.24, 0.55], [0, 0.5, 0.78], [0, 0.62, 0.92]], [0.16, 0.12, 0.1], 8, { colStart: hide, colEnd: k.skin, animMode: 1, animAmp: 0.02 });
  mb.addOrb([0, 0.64, 1.0], 0.15, hide, 0.06, 0.4, 7, 9);
  mb.addTube([[0, 0.6, 1.06], [0, 0.54, 1.2]], [0.08, 0.05], 6, { colStart: hide, colEnd: k.dark, animMode: 0, animAmp: 0.01 });
  for (const s of [-1, 1]) {
    mb.addOrb([s * 0.1, 0.7, 1.08], 0.035, accent.secondary, 0.98, 1.0, 5, 6);
    mb.addTube([[s * 0.08, 0.74, 0.96], [s * 0.32, 0.92, 0.84], [s * 0.5, 0.9, 0.62], [s * 0.48, 0.74, 0.5]], [0.05, 0.04, 0.03, 0.012], 6, { colStart: k.light, colEnd: accent.primary, emStart: 0.15, emEnd: 0.6, animMode: 0, animAmp: 0.01 });
    mb.addFin([s * 0.06, 0.64, 0.86], [s * 1, 0.6, -0.4], [0, 1, 0], 0.32, 0.26, 0.06, { colRoot: k.dark, colEdge: accent.primary, emRoot: 0.08, emEdge: 0.55, animAmp: 0.05 });
    for (const z of [0.38, -0.12, -0.6]) leg(mb, [s * 0.2, 0.0, z], [s * 0.28, -0.36, z + 0.04], [s * 0.26, -0.74, z + 0.08], 0.08, hide, k.dark, z * 3 + s, null);
  }
  mb.addTube([[0, 0.1, -0.86], [0, 0.0, -1.06], [0, -0.2, -1.12]], [0.06, 0.04, 0.02], 5, { colStart: hide, colEnd: accent.primary, emEnd: 0.4, animMode: 1, animAmp: 0.08 });
}
function buildHiveQueen(mb, rng, accent, kind) {
  const k = skinFor(kind), chitin = mix3(k.dark, [0.2, 0.16, 0.12], 0.3), sheen = mix3(k.skin, accent.primary, 0.3);
  // head, thorax and a vast ribbed brood abdomen, six jointed legs, antennae, mandibles, folded wings, a crown
  mb.addOrb([0, 0.42, 0.62], 0.16, chitin, 0.12, 0.9, 7, 10);
  mb.addLathe([{ y: 0.24, r: 0.04, col: sheen, em: 0.2, sp: 0.9 }, { y: 0.12, r: 0.22, col: chitin, em: 0.1, sp: 0.9 }, { y: -0.14, r: 0.24, col: sheen, em: 0.16, sp: 0.92 }, { y: -0.26, r: 0.06, col: chitin, em: 0.1, sp: 0.9 }], 12, { offset: [0, 0.34, 0.32], tiltX: Math.PI / 2 * 0.9 });
  mb.addLathe([{ y: 0.5, r: 0.05, col: chitin, em: 0.1, sp: 0.9 }, { y: 0.3, r: 0.36, col: sheen, em: 0.18, sp: 0.92 }, { y: -0.1, r: 0.46, col: chitin, em: 0.14, sp: 0.9 }, { y: -0.5, r: 0.34, col: sheen, em: 0.3, sp: 0.92 }, { y: -0.78, r: 0.06, col: accent.primary, em: 0.7, sp: 0.95 }], 14, { offset: [0, 0.14, -0.38], tiltX: Math.PI / 2 * 0.72, ribCount: 7, ribAmp: 0.07, ribColor: accent.primary, ribEmissive: 0.45 });
  for (const s of [-1, 1]) {
    mb.addOrb([s * 0.11, 0.48, 0.74], 0.06, accent.secondary, 0.98, 1.0, 6, 8);
    mb.addCrystal([s * 0.06, 0.34, 0.76], [s * 0.6, -0.3, 1], 0.2, 0.035, 4, { colBase: chitin, colTip: k.light, emTip: 0.5 });
    mb.addTube([[s * 0.05, 0.56, 0.7], [s * 0.22, 0.86, 0.86], [s * 0.36, 0.96, 0.72]], [0.018, 0.014, 0.008], 4, { colStart: chitin, colEnd: accent.primary, emEnd: 0.8, animMode: 1, animAmp: 0.08, animPhase: s });
    for (const [z, a] of [[0.42, 0.5], [0.3, 0], [0.18, -0.5]]) mb.addTube([[s * 0.16, 0.28, z], [s * 0.56, 0.46, z + a * 0.4], [s * 0.72, -0.4, z + a * 0.7]], [0.04, 0.032, 0.015], 5, { colStart: chitin, colEnd: sheen, emEnd: 0.3, animMode: 1, animAmp: 0.05, animPhase: z * 6 + s });
    mb.addFin([s * 0.1, 0.46, 0.22], [s * 0.35, 0.2, -1], [0, 1, 0], 0.9, 0.26, 0.04, { colRoot: [0.6, 0.7, 0.8], colEdge: accent.secondary, emRoot: 0.1, emEdge: 0.5, animAmp: 0.04 });
  }
  for (let i = 0; i < 5; i++) { const a = -0.6 + i * 0.3; mb.addCrystal([Math.sin(a) * 0.12, 0.54, 0.6], [Math.sin(a) * 0.5, 1, -0.2], 0.16, 0.025, 4, { colBase: sheen, colTip: accent.secondary, emTip: 0.9 }); }
}
function buildScarab(mb, rng, accent, kind) {
  const k = skinFor(kind), shell = mix3(k.skin, accent.primary, 0.2), dark = mix3(k.dark, [0.06, 0.06, 0.08], 0.4);
  // armored beetle: domed split elytra, pronotum shield, a great forward horn, six legs, short antennae
  for (const s of [-1, 1]) mb.addLathe([{ y: 0.44, r: 0.03, col: shell, em: 0.2, sp: 0.98 }, { y: 0.3, r: 0.3, col: shell, em: 0.16, sp: 0.98 }, { y: 0.0, r: 0.36, col: dark, em: 0.08, sp: 0.95 }, { y: -0.12, r: 0.06, col: dark, em: 0.06, sp: 0.9 }], 12, { offset: [s * 0.17, 0.1, -0.2], scale: [0.7, 1, 1.6], ribCount: 6, ribAmp: 0.05, ribColor: accent.secondary, ribEmissive: 0.4 });
  mb.addLathe([{ y: 0.2, r: 0.04, col: dark, em: 0.1, sp: 0.95 }, { y: 0.1, r: 0.28, col: shell, em: 0.14, sp: 0.98 }, { y: -0.08, r: 0.3, col: dark, em: 0.08, sp: 0.92 }], 12, { offset: [0, 0.22, 0.42], scale: [1.2, 1, 0.8] });
  mb.addOrb([0, 0.16, 0.66], 0.13, dark, 0.08, 0.9, 6, 8);
  mb.addCrystal([0, 0.22, 0.7], [0, 0.8, 1], 0.6, 0.07, 5, { colBase: dark, colTip: accent.secondary, emBase: 0.1, emTip: 0.85 });
  for (const s of [-1, 1]) {
    mb.addOrb([s * 0.08, 0.2, 0.76], 0.035, accent.secondary, 0.98, 1.0, 5, 6);
    mb.addTube([[s * 0.06, 0.18, 0.76], [s * 0.18, 0.3, 0.9], [s * 0.26, 0.28, 0.98]], [0.014, 0.012, 0.03], 4, { colStart: dark, colEnd: shell, animMode: 1, animAmp: 0.05 });
    for (const z of [0.4, 0.08, -0.24]) mb.addTube([[s * 0.24, 0.02, z], [s * 0.52, 0.12, z + 0.06], [s * 0.66, -0.36, z + 0.12]], [0.04, 0.03, 0.014], 5, { colStart: dark, colEnd: shell, emEnd: 0.2, animMode: 1, animAmp: 0.04, animPhase: z * 7 + s });
  }
}
function buildRaptor(mb, rng, accent, kind) {
  const k = skinFor(kind), plume = mix3(k.skin, [0.5, 0.36, 0.26], 0.4), pale = mix3(k.light, [1, 1, 1], 0.3);
  // upright raptor lord: keel-breasted body, hooked beak, wings spread in feathered tiers, tail fan, talons
  mb.addLathe([{ y: 0.66, r: 0.04, col: plume, em: 0.06, sp: 0.5 }, { y: 0.44, r: 0.2, col: pale, em: 0.06, sp: 0.5 }, { y: 0.1, r: 0.3, col: plume, em: 0.05, sp: 0.45 }, { y: -0.3, r: 0.24, col: plume, em: 0.05, sp: 0.45 }, { y: -0.52, r: 0.06, col: k.dark, em: 0.06, sp: 0.5 }], 14, { tiltX: 0.22 });
  mb.addOrb([0, 0.74, 0.1], 0.16, pale, 0.06, 0.5, 7, 9);
  mb.addCrystal([0, 0.74, 0.22], [0, -0.35, 1], 0.24, 0.06, 4, { colBase: [0.9, 0.74, 0.3], colTip: [0.2, 0.16, 0.1], emBase: 0.15, emTip: 0.05 });
  for (const s of [-1, 1]) {
    mb.addOrb([s * 0.08, 0.8, 0.2], 0.035, [1, 0.8, 0.2], 0.98, 1.0, 5, 6);
    // heraldic spread: span outward and up, chord hanging down, so the wings read face-on
    for (let t = 0; t < 3; t++) mb.addFin([s * 0.18, 0.4 - t * 0.1, -0.04 - t * 0.03], [s * 1, 0.55 - t * 0.25, -0.1], [0, -1, 0.22], 1.2 - t * 0.2, 0.55 - t * 0.08, 0.08, { colRoot: plume, colEdge: t ? accent.secondary : accent.primary, emRoot: 0.05, emEdge: 0.55, animAmp: 0.14, animFreq: 1.4, animPhase: t * 0.5, sweep: -0.25 });
    mb.addTube([[s * 0.1, -0.44, 0.02], [s * 0.14, -0.7, 0.06], [s * 0.12, -0.86, 0.12]], [0.04, 0.03, 0.025], 5, { colStart: [0.85, 0.7, 0.3], colEnd: [0.7, 0.55, 0.2], animMode: 0, animAmp: 0.01 });
    for (const dz of [-0.06, 0.04, 0.12]) mb.addCrystal([s * 0.12, -0.86, 0.12 + dz * 0.3], [s * 0.1, -0.5, dz * 4 || 1], 0.12, 0.02, 4, { colBase: [0.3, 0.26, 0.2], colTip: [0.08, 0.08, 0.08], emTip: 0.05 });
  }
  for (let i = -2; i <= 2; i++) mb.addFin([0, -0.42, -0.18], [i * 0.25, -0.5, -1], [1, 0, 0], 0.5, 0.16, 0.02, { colRoot: plume, colEdge: accent.secondary, emEdge: 0.45, animAmp: 0.05 });
}
function buildHeron(mb, rng, accent, kind) {
  const k = skinFor(kind), feather = mix3(k.light, [0.86, 0.9, 0.95], 0.4), slate = mix3(k.skin, [0.5, 0.55, 0.62], 0.4);
  // long-necked wading sage: slim body, S-curved neck, dagger beak, crest plumes, stilt legs, folded wings
  mb.addLathe([{ y: 0.3, r: 0.04, col: feather, em: 0.05, sp: 0.5 }, { y: 0.16, r: 0.24, col: slate, em: 0.05, sp: 0.5 }, { y: -0.12, r: 0.22, col: feather, em: 0.05, sp: 0.5 }, { y: -0.3, r: 0.05, col: slate, em: 0.05, sp: 0.5 }], 12, { offset: [0, 0.0, 0], scale: [1, 1, 1.5], tiltX: 1.2 });
  const neck = [[0, 0.12, 0.24], [0, 0.4, 0.3], [0, 0.6, 0.16], [0, 0.82, 0.24], [0, 0.94, 0.4]];
  mb.addTube(neck, [0.08, 0.06, 0.055, 0.05, 0.06], 7, { colStart: feather, colEnd: feather, emStart: 0.05, emEnd: 0.08, animMode: 1, animAmp: 0.03 });
  mb.addOrb([0, 0.96, 0.42], 0.08, feather, 0.06, 0.5, 6, 8);
  mb.addCrystal([0, 0.95, 0.48], [0, -0.1, 1], 0.42, 0.03, 4, { colBase: [0.9, 0.7, 0.2], colTip: [0.3, 0.2, 0.1], emTip: 0.05 });
  for (const s of [-1, 1]) {
    mb.addOrb([s * 0.04, 0.99, 0.46], 0.022, accent.secondary, 0.98, 1.0, 4, 6);
    mb.addFin([s * 0.18, 0.12, 0.1], [s * 0.3, -0.1, -1], [0, 1, 0], 0.6, 0.22, 0.05, { colRoot: slate, colEdge: accent.primary, emEdge: 0.4, animAmp: 0.05 });
    mb.addTube([[s * 0.06, -0.2, 0], [s * 0.08, -0.6, 0.04], [s * 0.07, -1.02, 0.06]], [0.022, 0.018, 0.014], 4, { colStart: [0.4, 0.34, 0.2], colEnd: [0.25, 0.2, 0.14], animMode: 0, animAmp: 0.01 });
  }
  for (let i = 0; i < 3; i++) mb.addTube([[0, 1.0, 0.36], [0, 1.08 + i * 0.02, 0.22 - i * 0.03], [0, 1.02, 0.02 - i * 0.04]], [0.012, 0.01, 0.004], 4, { colStart: feather, colEnd: accent.secondary, emEnd: 0.7, animMode: 1, animAmp: 0.06, animPhase: i });
}
function buildStrix(mb, rng, accent, kind) {
  const k = skinFor(kind), down = mix3(k.skin, [0.6, 0.52, 0.42], 0.4), disc = mix3(k.light, [0.95, 0.9, 0.8], 0.4);
  // watching owl: round body, facial disc, enormous eyes, ear tufts, half-raised wings, feathered talons
  mb.addLathe([{ y: 0.5, r: 0.06, col: down, em: 0.05, sp: 0.4 }, { y: 0.3, r: 0.34, col: down, em: 0.05, sp: 0.4 }, { y: -0.1, r: 0.4, col: disc, em: 0.05, sp: 0.4 }, { y: -0.46, r: 0.2, col: down, em: 0.05, sp: 0.4 }, { y: -0.6, r: 0.04, col: down, em: 0.05, sp: 0.4 }], 16, { ribCount: 10, ribAmp: 0.03, ribColor: k.dark });
  mb.addOrb([0, 0.56, 0.12], 0.3, down, 0.05, 0.4, 8, 12);
  mb.addLathe([{ y: 0.02, r: 0.02, col: disc, em: 0.08, sp: 0.4 }, { y: 0.0, r: 0.27, col: disc, em: 0.08, sp: 0.4 }, { y: -0.04, r: 0.05, col: disc, em: 0.08, sp: 0.4 }], 18, { offset: [0, 0.56, 0.36], tiltX: Math.PI / 2 });
  for (const s of [-1, 1]) {
    mb.addOrb([s * 0.11, 0.6, 0.4], 0.085, [1, 0.72, 0.16], 0.98, 1.0, 7, 9);
    mb.addOrb([s * 0.11, 0.6, 0.47], 0.04, [0.02, 0.02, 0.03], 0.1, 1.0, 5, 6);
    mb.addCrystal([s * 0.18, 0.8, 0.14], [s * 0.4, 1, 0], 0.24, 0.05, 4, { colBase: down, colTip: k.dark, emTip: 0.1 });
    mb.addFin([s * 0.34, 0.34, -0.04], [s * 1, 0.5, -0.3], [0, -1, 0.3], 0.95, 0.56, 0.1, { colRoot: down, colEdge: accent.secondary, emRoot: 0.05, emEdge: 0.5, animAmp: 0.12, animFreq: 1.2, sweep: -0.2 });
    mb.addTube([[s * 0.12, -0.5, 0.08], [s * 0.14, -0.72, 0.12]], [0.07, 0.05], 5, { colStart: disc, colEnd: down, animMode: 0, animAmp: 0.01 });
    for (const dx of [-0.05, 0, 0.05]) mb.addCrystal([s * 0.14 + dx, -0.74, 0.14], [dx * 3, -0.6, 1], 0.12, 0.02, 4, { colBase: [0.3, 0.26, 0.2], colTip: [0.06, 0.06, 0.06], emTip: 0.05 });
  }
  mb.addCrystal([0, 0.52, 0.42], [0, -0.6, 0.6], 0.1, 0.035, 4, { colBase: [0.8, 0.7, 0.3], colTip: [0.2, 0.18, 0.1], emTip: 0.05 });
}
function buildGeode(mb, rng, accent, kind) {
  const k = skinFor(kind), rock = mix3(k.dark, [0.3, 0.28, 0.3], 0.4), gem = mix3(k.light, accent.primary, 0.4);
  // living stone sentinel: stacked faceted rock, a split geode chest full of crystal, crystal limbs, a glowing core
  for (let t = 0; t < 3; t++) mb.addLathe([{ y: 0.24, r: 0.3 - t * 0.04, col: rock, em: 0.06, sp: 0.3 }, { y: 0, r: 0.42 - t * 0.06, col: rock, em: 0.05, sp: 0.3 }, { y: -0.22, r: 0.3 - t * 0.04, col: k.dark, em: 0.04, sp: 0.3 }], 7, { flat: true, offset: [0, 0.5 - t * 0.44, 0], twist: t * 0.7 });
  mb.addOrb([0, 0.1, 0.3], 0.2, gem, 0.95, 1.0, 7, 9);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; mb.addCrystal([Math.cos(a) * 0.12, 0.1 + Math.sin(a) * 0.12, 0.3], [Math.cos(a), Math.sin(a), 0.8], 0.22 + (i % 3) * 0.06, 0.04, 5, { colBase: rock, colTip: gem, emBase: 0.2, emTip: 0.95 }); }
  for (const s of [-1, 1]) {
    mb.addCrystal([s * 0.38, 0.38, 0], [s * 0.6, -0.8, 0.2], 0.7, 0.12, 5, { colBase: rock, colTip: gem, emTip: 0.7 });
    mb.addCrystal([s * 0.22, -0.5, 0], [s * 0.1, -1, 0.1], 0.5, 0.14, 6, { colBase: rock, colTip: k.dark, emTip: 0.2 });
    mb.addCrystal([s * 0.2, 0.86, -0.06], [s * 0.4, 1, -0.3], 0.34, 0.06, 5, { colBase: rock, colTip: gem, emTip: 0.9 });
  }
  mb.addOrb([0, 0.62, 0.3], 0.06, accent.secondary, 0.98, 1.0, 5, 6);
}
// a builder used off its native world takes on that world's colours
function tintToBiome(mb, kind, amount = 0.32) {
  const k = BIOME_SKIN[kind]; if (!k) return;
  for (let i = 0; i < mb.col.length; i += 3) {
    if (mb.emissive[i / 3] > 0.6) continue;
    mb.col[i] = mb.col[i] * (1 - amount) + k.skin[0] * amount; mb.col[i + 1] = mb.col[i + 1] * (1 - amount) + k.skin[1] * amount; mb.col[i + 2] = mb.col[i + 2] * (1 - amount) + k.skin[2] * amount;
  }
}
const NATIVE = { buildIce: 'ice', buildIceMantis: 'ice', buildIceSeraph: 'ice', buildIceMonolith: 'ice', buildOcean: 'ocean', buildOceanNautiloid: 'ocean', buildOceanManta: 'ocean', buildOceanHydra: 'ocean', buildVolcanic: 'volcanic', buildVolcanicGoliath: 'volcanic', buildVolcanicWyrm: 'volcanic', buildVolcanicSpider: 'volcanic', buildCloud: 'cloud', buildCloudDirigible: 'cloud', buildCloudValkyrie: 'cloud', buildCloudKraken: 'cloud' };
export const CLADE_BUILDERS = {
  'Bathycorona Medusa': buildOcean, 'Abyssal Nautiloid Sovereign': buildOceanNautiloid, 'Pelagic Manta-Regent': buildOceanManta, 'Hydro-Serpent Hydra': buildOceanHydra, 'Cryosiphon Nautilus': buildIce,
  'Ursine Bulwark': buildUrsine, 'Saurian Stalker': buildSaurian, 'Hexapod Grazer-Lord': buildHexapod, 'Caldera Goliath': buildVolcanicGoliath, 'Magma Wyrm-Sovereign': buildVolcanicWyrm,
  'Chitin Hive-Queen': buildHiveQueen, 'Scarab Phalanx': buildScarab, 'Glacial Mantis-Stalker': buildIceMantis, 'Shatter-Moth Seraph': buildIceSeraph, 'Basalt Spider-Lich': buildVolcanicSpider, 'Pyroclast Trilobite': buildVolcanic,
  'Raptor Aerie-Lord': buildRaptor, 'Heron Sage': buildHeron, 'Strix Watcher': buildStrix, 'Cyclone Valkyrie': buildCloudValkyrie,
  'Aeronaut Manta-Glider': buildCloud, 'Strato-Dirigible Crown': buildCloudDirigible, 'Baro-Kraken Sky-Jelly': buildCloudKraken,
  'Geode Sentinel': buildGeode, 'Permafrost Monolith': buildIceMonolith,
};
function buildByName(mb, name, rng, accent, kind) {
  const fn = CLADE_BUILDERS[name];
  if (!fn) return false;
  fn(mb, rng, accent, kind);
  const native = NATIVE[fn.name];
  if (native && native !== kind) tintToBiome(mb, kind);
  else if (!native) tintToBiome(mb, kind, 0.12);
  return true;
}

/**
 * Ceremonial War-Leader regalia (floating golden/accent command diadem & shoulder plumes)
 * so every War Council speaker looks distinctly sovereign.
 */
function applyLeaderRegalia(mb, accent) {
  const gold = [0.96, 0.82, 0.44];
  const pts = [], rads = [];
  for (let k = 0; k <= 18; k++) {
    const a = (k / 18) * Math.PI * 2;
    pts.push([Math.cos(a) * 0.52, 0.94 + Math.sin(a * 3) * 0.05, Math.sin(a) * 0.52]);
    rads.push(0.028);
  }
  mb.addTube(pts, rads, 6, { colStart: gold, colEnd: accent.secondary, emStart: 0.55, emEnd: 0.92, animMode: 3, animAmp: 0.03 });
  for (const s of [-1, 1]) {
    mb.addCrystal([s * 0.58, 0.54, -0.12], [s * 0.5, 0.9, -0.25], 0.42, 0.06, 4, { colBase: gold, colTip: accent.secondary, emBase: 0.45, emTip: 0.95 });
  }
}

/**
 * Visible Bio-Phage ('Bloom' comet) somatic mutation overlay (v0.54)!
 * Physically mutates the struck planet's life forms with emerald-violet glowing spore-fronds,
 * asymmetric chitin-phage cysts, pulsing fruiting spore-pods, and a bio-phage color tint shift.
 */
function applyBioPhageMutation(mb, rng, phage) {
  const p = Math.max(0, Math.min(8, Math.floor(Number(phage) || 0)));
  if (p <= 0) return;
  const emerald = [0.18, 1.0, 0.54];
  const violet = [0.86, 0.28, 1.0];
  const darkSpore = [0.10, 0.42, 0.28];

  // 1. Shift existing organism tissue colors noticeably toward bioluminescent phage emerald-violet!
  const tintStrength = Math.min(0.48, 0.18 + p * 0.09);
  for (let i = 0; i < mb.col.length; i += 3) {
    const phase = (i / 3) % 5;
    const tgt = phase < 3 ? emerald : violet;
    mb.col[i] = mb.col[i] * (1 - tintStrength) + tgt[0] * tintStrength;
    mb.col[i + 1] = mb.col[i + 1] * (1 - tintStrength) + tgt[1] * tintStrength;
    mb.col[i + 2] = mb.col[i + 2] * (1 - tintStrength) + tgt[2] * tintStrength;
    if (phase === 0) mb.emissive[i / 3] = Math.min(1, mb.emissive[i / 3] + 0.22 * Math.min(2, p));
  }

  // 2. Stage 1+: Asymmetric writhing bio-phage spore-fronds & luminous fruiting spore-pods!
  const fronds = 4 + Math.min(6, p * 2);
  for (let i = 0; i < fronds; i++) {
    const a = (i / fronds) * Math.PI * 2 + rng() * 0.45;
    const ca = Math.cos(a), sa = Math.sin(a);
    const y0 = 0.08 + (rng() - 0.3) * 0.56;
    const reach = 0.72 + rng() * 0.36;
    const pts = [
      [ca * 0.32, y0, sa * 0.32],
      [ca * (0.58 + rng() * 0.14), y0 + 0.26, sa * (0.58 + rng() * 0.14)],
      [ca * reach, y0 + 0.44 + (i % 2) * 0.18, sa * reach],
    ];
    mb.addTube(pts, [0.048, 0.036, 0.020], 5, {
      colStart: darkSpore, colEnd: i % 2 ? emerald : violet, emStart: 0.35, emEnd: 0.96, sp: 0.92,
      animMode: 1, animAmp: 0.14, animFreq: 2.3 + (i % 3) * 0.3, animPhase: a * 2,
    });
    // Glowing spore-bulb fruiting pod at each mutated tendril tip
    mb.addOrb(pts[2], 0.075 + (i % 2) * 0.025, i % 2 ? violet : emerald, 1.0, 1.0, 6, 8, [0.14, 2.3, a * 2 + 2.4, 1]);
  }

  // 3. Stage 2+: Jagged mutagenic violet-emerald chitin cysts erupting across the carapace!
  if (p >= 2) {
    const cysts = 4 + Math.min(5, p);
    for (let i = 0; i < cysts; i++) {
      const a = (i / cysts) * Math.PI * 2 + 0.7;
      const y = -0.12 + (i % 3) * 0.28;
      mb.addCrystal(
        [Math.cos(a) * 0.42, y, Math.sin(a) * 0.42],
        [Math.cos(a) * 0.9, 0.55 + (i % 2) * 0.4, Math.sin(a) * 0.9],
        0.38 + (i % 2) * 0.14,
        0.078,
        5,
        { colBase: violet, colTip: emerald, emBase: 0.45, emTip: 0.98, sp: 0.98 }
      );
    }
  }

  // 4. Stage 3+: Coiled parasitic mycelial bio-ring & orbiting spore halo
  if (p >= 3) {
    const hPts = [], hRads = [];
    for (let k = 0; k <= 20; k++) {
      const t = k / 20;
      const a = t * Math.PI * 2.5;
      hPts.push([Math.cos(a) * 0.94, -0.35 + t * 0.85, Math.sin(a) * 0.94]);
      hRads.push(0.036);
    }
    mb.addTube(hPts, hRads, 6, {
      colStart: emerald, colEnd: violet, emStart: 0.65, emEnd: 0.98, animMode: 3, animAmp: 0.07,
    });
  }
}

/**
 * Generates a normalized, centered, deterministic 3D creature mesh + ambient motes.
 * Supports v0.54 flags: 19 distinct species archetypes, spec.machine, spec.cyborg, spec.leader, and spec.phage!
 */
export function buildCreatureMesh(rawSpec = {}) {
  const seed = Number.isFinite(Number(rawSpec.seed)) ? (Number(rawSpec.seed) | 0) : 101;
  const rawKind = String(rawSpec.kind || 'ice');
  const kind = ['ice', 'ocean', 'volcanic', 'cloud'].includes(rawKind) ? rawKind : 'ice';
  const world = BIOME_SKIN[rawKind] ? rawKind : kind;
  const clade = rawSpec.clade && CLADES[rawSpec.clade] ? rawSpec.clade : null;
  const mutations = Math.max(0, Math.min(10, Math.floor(Number(rawSpec.mutations) || 0)));
  const phage = Math.max(0, Math.min(8, Math.floor(Number(rawSpec.phage) || 0)));
  const enemy = Boolean(rawSpec.enemy);
  const machine = Boolean(rawSpec.machine);
  const cyborg = !machine && Boolean(rawSpec.cyborg);
  const leader = Boolean(rawSpec.leader);
  const accent = enemy ? ACCENTS.enemy : ACCENTS.friendly;
  const baseRng = makeRng(seed ^ (kind.charCodeAt(0) * 2654435761) ^ (enemy ? 0x51f15e : 0) ^ (machine ? 0x3ac1 : 0));
  const mutRng = makeRng(seed ^ (kind.charCodeAt(0) * 2246822519) ^ 0x7f4a7c15);
  const phageRng = makeRng(seed ^ 0x4b10f4a6 ^ (enemy ? 0x2211 : 0));

  const cladeArch = !machine && clade ? CLADES[clade].arch : null;
  const archPool = machine ? 3 : cladeArch ? cladeArch.length : 4;
  const archIdx = Number.isInteger(rawSpec.archetype)
    ? ((rawSpec.archetype % archPool) + archPool) % archPool
    : Math.floor(baseRng() * archPool);
  const archetypeName = machine ? ARCHETYPE_NAMES.machine[archIdx] : cladeArch ? cladeArch[archIdx] : ARCHETYPE_NAMES[kind][archIdx];

  const mb = new MeshBuilder();
  if (cladeArch && buildByName(mb, archetypeName, baseRng, accent, world)) {
    // v0.55 body plan
  } else if (machine) {
    if (archIdx === 0) buildMachine(mb, baseRng, accent);
    else if (archIdx === 1) buildMachineArchon(mb, baseRng, accent);
    else buildMachineTripod(mb, baseRng, accent);
  } else if (kind === 'ice') {
    if (archIdx === 0) buildIce(mb, baseRng, accent);
    else if (archIdx === 1) buildIceMantis(mb, baseRng, accent);
    else if (archIdx === 2) buildIceSeraph(mb, baseRng, accent);
    else buildIceMonolith(mb, baseRng, accent);
  } else if (kind === 'ocean') {
    if (archIdx === 0) buildOcean(mb, baseRng, accent);
    else if (archIdx === 1) buildOceanNautiloid(mb, baseRng, accent);
    else if (archIdx === 2) buildOceanManta(mb, baseRng, accent);
    else buildOceanHydra(mb, baseRng, accent);
  } else if (kind === 'volcanic') {
    if (archIdx === 0) buildVolcanic(mb, baseRng, accent);
    else if (archIdx === 1) buildVolcanicGoliath(mb, baseRng, accent);
    else if (archIdx === 2) buildVolcanicWyrm(mb, baseRng, accent);
    else buildVolcanicSpider(mb, baseRng, accent);
  } else {
    if (archIdx === 0) buildCloud(mb, baseRng, accent);
    else if (archIdx === 1) buildCloudDirigible(mb, baseRng, accent);
    else if (archIdx === 2) buildCloudValkyrie(mb, baseRng, accent);
    else buildCloudKraken(mb, baseRng, accent);
  }

  if (cyborg) applyCyborgOverlay(mb, mutRng, accent);
  if (leader) applyLeaderRegalia(mb, accent);
  applyMutations(mb, mutRng, mutations, accent);
  if (phage > 0) applyBioPhageMutation(mb, phageRng, phage);
  const mesh = mb.finish();

  // Center and normalize bounding sphere so every organism frames consistently at 540x390
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  const p = mesh.positions;
  for (let i = 0; i < p.length; i += 3) {
    if (p[i] < minX) minX = p[i]; if (p[i] > maxX) maxX = p[i];
    if (p[i + 1] < minY) minY = p[i + 1]; if (p[i + 1] > maxY) maxY = p[i + 1];
    if (p[i + 2] < minZ) minZ = p[i + 2]; if (p[i + 2] > maxZ) maxZ = p[i + 2];
  }
  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;
  const cz = (minZ + maxZ) * 0.5;
  let maxR = 0.001;
  for (let i = 0; i < p.length; i += 3) {
    p[i] -= cx; p[i + 1] -= cy; p[i + 2] -= cz;
    const r = Math.hypot(p[i], p[i + 1], p[i + 2]);
    if (r > maxR) maxR = r;
  }
  const normScale = 1.16 / maxR;
  for (let i = 0; i < p.length; i++) p[i] *= normScale;

  const particles = buildParticles(baseRng, phage > 0 ? { primary: [0.18, 1.0, 0.54], secondary: [0.86, 0.28, 1.0] } : accent);
  return { mesh, particles, accent, archetypeName, archIdx, spec: { seed, kind: world, clade, mutations, phage, enemy, machine, cyborg, leader } };
}
