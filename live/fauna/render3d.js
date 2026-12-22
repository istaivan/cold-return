// Cold Return • live/fauna/render3d.js
// Dual 3D renderer: WebGL1 (per-pixel Blinn-Phong + Fresnel rim + emissive + depth)
// with automatic high-detail CPU Canvas 2D software rasterizer fallback.
// Midnight dark blue #081629 backdrop, zero text over art.

const BG_RGB = [8 / 255, 22 / 255, 41 / 255]; // #081629

// ── Shared 3D math & animation (identical between WebGL and CPU fallback) ────────────────────────

function makeRotationMatrix(yaw, pitch) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  // R = Rx(pitch) * Ry(yaw), column-major 3x3
  return [
    cy,       sp * sy,  -cp * sy,
    0,        cp,        sp,
    sy,      -sp * cy,   cp * cy,
  ];
}

function makePerspective(fovRad, aspect, near, far) {
  const f = 1 / Math.tan(fovRad * 0.5);
  const nf = 1 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, (2 * far * near) * nf, 0,
  ]);
}

function makeModelView(rot3, camDist) {
  return new Float32Array([
    rot3[0], rot3[1], rot3[2], 0,
    rot3[3], rot3[4], rot3[5], 0,
    rot3[6], rot3[7], rot3[8], 0,
    0,       0,      -camDist, 1,
  ]);
}

export function animateVertexCpu(x, y, z, amp, freq, phase, mode, t) {
  if (mode === 0) {
    const s = 1 + Math.sin(t * freq + phase) * amp;
    return [x * s, y * s, z * s];
  }
  if (mode === 1) {
    const w = Math.sin(t * freq + phase);
    const w2 = Math.cos(t * freq * 0.77 + phase * 1.3);
    return [x + w * amp, y + Math.abs(w2) * amp * 0.25, z + w2 * amp];
  }
  if (mode === 2) {
    const flap = Math.sin(t * freq + phase) * amp;
    return [x, y + flap, z + flap * 0.28];
  }
  // mode 3: slow orbital shimmer around Y
  const ang = t * 0.45 * freq;
  const ca = Math.cos(ang), sa = Math.sin(ang);
  return [x * ca - z * sa, y + Math.sin(t * 2.1 + phase) * amp, x * sa + z * ca];
}

// ── WebGL1 Renderer ──────────────────────────────────────────────────────────────────────────────

const BG_VS = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.999, 1.0);
}`;

const BG_FS = `
precision mediump float;
varying vec2 vUv;
uniform vec3 uAccent;
uniform float uTime;
void main() {
  vec2 p = vUv - vec2(0.5, 0.5);
  p.x *= 1.38;
  float d = length(p);
  vec3 edgeCol = vec3(0.0314, 0.0863, 0.1608); // #081629
  vec3 midCol  = vec3(0.055,  0.145,  0.265);
  float vig = smoothstep(0.95, 0.05, d);
  vec3 col = mix(edgeCol, midCol, vig * 0.75);
  float pulse = 0.9 + 0.1 * sin(uTime * 1.4);
  float halo = exp(-d * d * 7.2) * 0.22 * pulse;
  col += uAccent * halo;
  gl_FragColor = vec4(col, 1.0);
}`;

const MESH_VS = `
precision mediump float;
attribute vec3 aPos;
attribute vec3 aNorm;
attribute vec3 aCol;
attribute float aEm;
attribute float aSpec;
attribute vec4 aAnim;

uniform mat4 uMV;
uniform mat4 uProj;
uniform mat3 uNormMat;
uniform float uTime;

varying vec3 vNorm;
varying vec3 vViewPos;
varying vec3 vCol;
varying float vEm;
varying float vSpec;

void main() {
  vec3 p = aPos;
  vec3 n = aNorm;
  float amp = aAnim.x;
  float freq = aAnim.y;
  float phase = aAnim.z;
  float mode = aAnim.w;

  if (mode < 0.5) {
    float s = 1.0 + sin(uTime * freq + phase) * amp;
    p *= s;
  } else if (mode < 1.5) {
    float w = sin(uTime * freq + phase);
    float w2 = cos(uTime * freq * 0.77 + phase * 1.3);
    p += vec3(w * amp, abs(w2) * amp * 0.25, w2 * amp);
  } else if (mode < 2.5) {
    float flap = sin(uTime * freq + phase) * amp;
    p.y += flap;
    p.z += flap * 0.28;
  } else {
    float ang = uTime * 0.45 * freq;
    float ca = cos(ang);
    float sa = sin(ang);
    p = vec3(p.x * ca - p.z * sa, p.y + sin(uTime * 2.1 + phase) * amp, p.x * sa + p.z * ca);
    n = vec3(n.x * ca - n.z * sa, n.y, n.x * sa + n.z * ca);
  }

  vec4 vp = uMV * vec4(p, 1.0);
  vViewPos = vp.xyz;
  vNorm = normalize(uNormMat * n);
  vCol = aCol;
  vEm = aEm;
  vSpec = aSpec;
  gl_Position = uProj * vp;
}`;

const MESH_FS = `
precision mediump float;
varying vec3 vNorm;
varying vec3 vViewPos;
varying vec3 vCol;
varying float vEm;
varying float vSpec;

uniform vec3 uRimCol;
uniform float uTime;

void main() {
  vec3 N = normalize(vNorm);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(-vViewPos);

  vec3 L1 = normalize(vec3(-0.55, 0.78, 0.62));
  vec3 L2 = normalize(vec3(0.75, -0.45, 0.35));
  vec3 L3 = normalize(vec3(0.15, 0.35, -0.92));

  float diff1 = max(dot(N, L1), 0.0);
  float diff2 = max(dot(N, L2), 0.0);
  float wrap = max(0.0, (dot(N, L1) + 0.35) / 1.35);

  vec3 H1 = normalize(L1 + V);
  float spec1 = pow(max(dot(N, H1), 0.0), 28.0) * vSpec * 0.85;

  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.6);
  float backLight = max(dot(N, L3), 0.0) * 0.35;

  vec3 ambient = vCol * vec3(0.16, 0.24, 0.36);
  vec3 keyLight = vCol * (diff1 * 0.85 + wrap * 0.22) * vec3(0.95, 0.98, 1.0);
  vec3 fillLight = vCol * diff2 * vec3(0.24, 0.40, 0.62);
  vec3 rim = uRimCol * (fresnel * 0.72 + backLight * 0.45);
  float emPulse = 0.82 + 0.18 * sin(uTime * 2.4 + vViewPos.y * 2.2);
  vec3 glow = mix(vCol, uRimCol, 0.5) * vEm * 0.95 * emPulse;

  vec3 col = ambient + keyLight + fillLight + rim + glow + vec3(spec1);

  // Subtle depth haze toward #081629
  float depth = clamp((-vViewPos.z - 2.3) * 0.26, 0.0, 0.42);
  col = mix(col, vec3(0.0314, 0.0863, 0.1608), depth);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

const PT_VS = `
precision mediump float;
attribute vec3 aPos;
attribute vec3 aPhase;
uniform mat4 uMV;
uniform mat4 uProj;
uniform float uTime;
uniform float uDpr;
varying float vAlpha;
void main() {
  float ang = uTime * 0.18 * aPhase.x + aPhase.y;
  float ca = cos(ang);
  float sa = sin(ang);
  vec3 p = vec3(
    aPos.x * ca - aPos.z * sa,
    aPos.y + sin(uTime * aPhase.x + aPhase.y) * 0.08,
    aPos.x * sa + aPos.z * ca
  );
  vec4 vp = uMV * vec4(p, 1.0);
  gl_Position = uProj * vp;
  gl_PointSize = clamp((aPhase.z * 3.4 * uDpr) / max(1.0, -vp.z), 1.5, 11.0);
  vAlpha = (0.35 + 0.45 * sin(uTime * 1.9 * aPhase.x + aPhase.y)) * clamp(1.2 - (-vp.z) * 0.16, 0.15, 0.95);
}`;

const PT_FS = `
precision mediump float;
uniform vec3 uColor;
varying float vAlpha;
void main() {
  vec2 c = gl_PointCoord - vec2(0.5);
  float r = length(c);
  if (r > 0.5) discard;
  float soft = smoothstep(0.5, 0.0, r);
  gl_FragColor = vec4(uColor, soft * soft * vAlpha);
}`;

function compileProgram(gl, vsSrc, fsSrc) {
  const vs = gl.createShader(gl.VERTEX_SHADER);
  gl.shaderSource(vs, vsSrc);
  gl.compileShader(vs);
  if (!gl.getShaderParameter(vs, gl.COMPILE_STATUS)) {
    gl.deleteShader(vs);
    return null;
  }
  const fs = gl.createShader(gl.FRAGMENT_SHADER);
  gl.shaderSource(fs, fsSrc);
  gl.compileShader(fs);
  if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

export function createWebGLRenderer(canvas, asset) {
  let gl = null;
  try {
    gl = canvas.getContext('webgl', { alpha: false, antialias: true, preserveDrawingBuffer: false })
      || canvas.getContext('experimental-webgl', { alpha: false, antialias: true });
  } catch (_) {
    gl = null;
  }
  if (!gl) return null;

  const bgProg = compileProgram(gl, BG_VS, BG_FS);
  const meshProg = compileProgram(gl, MESH_VS, MESH_FS);
  const ptProg = compileProgram(gl, PT_VS, PT_FS);
  if (!bgProg || !meshProg || !ptProg) {
    if (bgProg) gl.deleteProgram(bgProg);
    if (meshProg) gl.deleteProgram(meshProg);
    if (ptProg) gl.deleteProgram(ptProg);
    return null;
  }

  const bufs = [];
  const makeBuf = (target, data) => {
    const b = gl.createBuffer();
    gl.bindBuffer(target, b);
    gl.bufferData(target, data, gl.STATIC_DRAW);
    bufs.push(b);
    return b;
  };

  const bgBuf = makeBuf(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
  const { mesh, particles, accent } = asset;
  const posBuf = makeBuf(gl.ARRAY_BUFFER, mesh.positions);
  const normBuf = makeBuf(gl.ARRAY_BUFFER, mesh.normals);
  const colBuf = makeBuf(gl.ARRAY_BUFFER, mesh.colors);
  const emBuf = makeBuf(gl.ARRAY_BUFFER, mesh.emissive);
  const specBuf = makeBuf(gl.ARRAY_BUFFER, mesh.spec);
  const animBuf = makeBuf(gl.ARRAY_BUFFER, mesh.anim);
  const idxBuf = makeBuf(gl.ELEMENT_ARRAY_BUFFER, mesh.indices);
  const ptPosBuf = makeBuf(gl.ARRAY_BUFFER, particles.positions);
  const ptPhaseBuf = makeBuf(gl.ARRAY_BUFFER, particles.phases);

  const bgLoc = {
    aPos: gl.getAttribLocation(bgProg, 'aPos'),
    uAccent: gl.getUniformLocation(bgProg, 'uAccent'),
    uTime: gl.getUniformLocation(bgProg, 'uTime'),
  };
  const mLoc = {
    aPos: gl.getAttribLocation(meshProg, 'aPos'),
    aNorm: gl.getAttribLocation(meshProg, 'aNorm'),
    aCol: gl.getAttribLocation(meshProg, 'aCol'),
    aEm: gl.getAttribLocation(meshProg, 'aEm'),
    aSpec: gl.getAttribLocation(meshProg, 'aSpec'),
    aAnim: gl.getAttribLocation(meshProg, 'aAnim'),
    uMV: gl.getUniformLocation(meshProg, 'uMV'),
    uProj: gl.getUniformLocation(meshProg, 'uProj'),
    uNormMat: gl.getUniformLocation(meshProg, 'uNormMat'),
    uTime: gl.getUniformLocation(meshProg, 'uTime'),
    uRimCol: gl.getUniformLocation(meshProg, 'uRimCol'),
  };
  const pLoc = {
    aPos: gl.getAttribLocation(ptProg, 'aPos'),
    aPhase: gl.getAttribLocation(ptProg, 'aPhase'),
    uMV: gl.getUniformLocation(ptProg, 'uMV'),
    uProj: gl.getUniformLocation(ptProg, 'uProj'),
    uTime: gl.getUniformLocation(ptProg, 'uTime'),
    uDpr: gl.getUniformLocation(ptProg, 'uDpr'),
    uColor: gl.getUniformLocation(ptProg, 'uColor'),
  };

  const bindAttr = (loc, buf, size) => {
    if (loc < 0) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
  };

  return {
    backend: 'webgl',
    render(w, h, dpr, yaw, pitch, time) {
      gl.viewport(0, 0, w, h);
      gl.clearColor(BG_RGB[0], BG_RGB[1], BG_RGB[2], 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      // 1. Midnight #081629 radial aura backdrop
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.useProgram(bgProg);
      bindAttr(bgLoc.aPos, bgBuf, 2);
      gl.uniform3fv(bgLoc.uAccent, accent.primary);
      gl.uniform1f(bgLoc.uTime, time);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // 2. 3D organism with depth test & Blinn-Phong + Fresnel lighting
      const rot3 = makeRotationMatrix(yaw, pitch);
      const mv = makeModelView(rot3, 3.45);
      const proj = makePerspective(0.74, w / Math.max(1, h), 0.2, 20.0);

      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.useProgram(meshProg);
      bindAttr(mLoc.aPos, posBuf, 3);
      bindAttr(mLoc.aNorm, normBuf, 3);
      bindAttr(mLoc.aCol, colBuf, 3);
      bindAttr(mLoc.aEm, emBuf, 1);
      bindAttr(mLoc.aSpec, specBuf, 1);
      bindAttr(mLoc.aAnim, animBuf, 4);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
      gl.uniformMatrix4fv(mLoc.uMV, false, mv);
      gl.uniformMatrix4fv(mLoc.uProj, false, proj);
      gl.uniformMatrix3fv(mLoc.uNormMat, false, new Float32Array(rot3));
      gl.uniform1f(mLoc.uTime, time);
      gl.uniform3fv(mLoc.uRimCol, accent.rim);
      gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_SHORT, 0);

      // 3. Ambient 3D bioluminescent depth motes
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.depthMask(false);
      gl.useProgram(ptProg);
      bindAttr(pLoc.aPos, ptPosBuf, 3);
      bindAttr(pLoc.aPhase, ptPhaseBuf, 3);
      gl.uniformMatrix4fv(pLoc.uMV, false, mv);
      gl.uniformMatrix4fv(pLoc.uProj, false, proj);
      gl.uniform1f(pLoc.uTime, time);
      gl.uniform1f(pLoc.uDpr, dpr);
      gl.uniform3fv(pLoc.uColor, accent.secondary);
      gl.drawArrays(gl.POINTS, 0, particles.count);
      gl.depthMask(true);
    },
    destroy() {
      for (const b of bufs) gl.deleteBuffer(b);
      gl.deleteProgram(bgProg);
      gl.deleteProgram(meshProg);
      gl.deleteProgram(ptProg);
    },
  };
}

// ── Pure CPU 3D Projection & Shading Engine (used by Canvas 2D fallback & selfCheck) ─────────────

const L1 = [-0.478, 0.678, 0.539];
const L2 = [0.802, -0.481, 0.374];

export function projectMeshCpu(asset, w, h, yaw, pitch, time) {
  const { mesh, accent } = asset;
  const rot = makeRotationMatrix(yaw, pitch);
  const camDist = 3.45;
  const f = 1 / Math.tan(0.74 * 0.5);
  const halfW = w * 0.5, halfH = h * 0.5;
  const scaleY = halfH * f;
  const scaleX = scaleY;

  const vCount = mesh.vertexCount;
  const vx = new Float32Array(vCount);
  const vy = new Float32Array(vCount);
  const vz = new Float32Array(vCount);
  const sx = new Float32Array(vCount);
  const sy = new Float32Array(vCount);

  const pos = mesh.positions;
  const anim = mesh.anim;

  for (let i = 0; i < vCount; i++) {
    const i3 = i * 3, i4 = i * 4;
    const ap = animateVertexCpu(
      pos[i3], pos[i3 + 1], pos[i3 + 2],
      anim[i4], anim[i4 + 1], anim[i4 + 2], anim[i4 + 3], time
    );
    const rx = rot[0] * ap[0] + rot[3] * ap[1] + rot[6] * ap[2];
    const ry = rot[1] * ap[0] + rot[4] * ap[1] + rot[7] * ap[2];
    const rz = rot[2] * ap[0] + rot[5] * ap[1] + rot[8] * ap[2] - camDist;
    vx[i] = rx; vy[i] = ry; vz[i] = rz;
    const invZ = 1 / Math.max(0.2, -rz);
    sx[i] = halfW + rx * scaleX * invZ;
    sy[i] = halfH - ry * scaleY * invZ;
  }

  const idx = mesh.indices;
  const col = mesh.colors;
  const em = mesh.emissive;
  const spec = mesh.spec;
  const rim = accent.rim;
  const tris = [];

  for (let t = 0; t < idx.length; t += 3) {
    const i0 = idx[t], i1 = idx[t + 1], i2 = idx[t + 2];
    const ax = vx[i0], ay = vy[i0], az = vz[i0];
    const bx = vx[i1], by = vy[i1], bz = vz[i1];
    const cx = vx[i2], cy = vy[i2], cz = vz[i2];

    const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
    const e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
    let nx = e1y * e2z - e1z * e2y;
    let ny = e1z * e2x - e1x * e2z;
    let nz = e1x * e2y - e1y * e2x;
    const nLen = Math.hypot(nx, ny, nz);
    if (nLen < 1e-8) continue;
    nx /= nLen; ny /= nLen; nz /= nLen;

    const mx = (ax + bx + cx) / 3;
    const my = (ay + by + cy) / 3;
    const mz = (az + bz + cz) / 3;
    const vLen = Math.hypot(mx, my, mz) || 1;
    const vdx = -mx / vLen, vdy = -my / vLen, vdz = -mz / vLen;

    const ndv = nx * vdx + ny * vdy + nz * vdz;
    if (ndv <= 0) continue; // backface cull

    const diff1 = Math.max(0, nx * L1[0] + ny * L1[1] + nz * L1[2]);
    const wrap = Math.max(0, (nx * L1[0] + ny * L1[1] + nz * L1[2] + 0.35) / 1.35);
    const diff2 = Math.max(0, nx * L2[0] + ny * L2[1] + nz * L2[2]);

    const hx = L1[0] + vdx, hy = L1[1] + vdy, hz = L1[2] + vdz;
    const hLen = Math.hypot(hx, hy, hz) || 1;
    const ndh = Math.max(0, (nx * hx + ny * hy + nz * hz) / hLen);
    const spv = (spec[i0] + spec[i1] + spec[i2]) / 3;
    const specTerm = Math.pow(ndh, 24) * spv * 0.85;
    const fresnel = Math.pow(1 - Math.min(1, ndv), 2.5) * 0.7;

    const cr = (col[i0 * 3] + col[i1 * 3] + col[i2 * 3]) / 3;
    const cg = (col[i0 * 3 + 1] + col[i1 * 3 + 1] + col[i2 * 3 + 1]) / 3;
    const cb = (col[i0 * 3 + 2] + col[i1 * 3 + 2] + col[i2 * 3 + 2]) / 3;
    const emv = ((em[i0] + em[i1] + em[i2]) / 3) * (0.82 + 0.18 * Math.sin(time * 2.4 + my * 2.2));

    const kLit = diff1 * 0.85 + wrap * 0.22;
    let r = cr * (0.16 + kLit * 0.95 + diff2 * 0.24) + rim[0] * fresnel + ((cr + rim[0]) * 0.5) * emv * 0.95 + specTerm;
    let g = cg * (0.24 + kLit * 0.98 + diff2 * 0.40) + rim[1] * fresnel + ((cg + rim[1]) * 0.5) * emv * 0.95 + specTerm;
    let b = cb * (0.36 + kLit * 1.00 + diff2 * 0.62) + rim[2] * fresnel + ((cb + rim[2]) * 0.5) * emv * 0.95 + specTerm;

    const haze = Math.max(0, Math.min(0.4, (-mz - 2.3) * 0.26));
    r = r * (1 - haze) + BG_RGB[0] * haze;
    g = g * (1 - haze) + BG_RGB[1] * haze;
    b = b * (1 - haze) + BG_RGB[2] * haze;

    tris.push({
      z: mz,
      x0: sx[i0], y0: sy[i0],
      x1: sx[i1], y1: sy[i1],
      x2: sx[i2], y2: sy[i2],
      r: Math.max(0, Math.min(255, Math.round(r * 255))),
      g: Math.max(0, Math.min(255, Math.round(g * 255))),
      b: Math.max(0, Math.min(255, Math.round(b * 255))),
    });
  }

  tris.sort((a, b) => a.z - b.z);
  return { tris, rot, camDist, scaleX, scaleY, halfW, halfH };
}

export function createCpu2DRenderer(canvas, asset) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const { particles, accent } = asset;

  return {
    backend: 'cpu2d',
    render(w, h, dpr, yaw, pitch, time) {
      // Midnight dark blue #081629 backdrop + soft atmospheric halo
      ctx.fillStyle = '#081629';
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5, cy = h * 0.5;
      const rad = Math.max(w, h) * 0.55;
      const grad = ctx.createRadialGradient(cx, cy, rad * 0.04, cx, cy, rad);
      grad.addColorStop(0, accent.glowRgba);
      grad.addColorStop(0.55, 'rgba(13, 36, 66, 0.35)');
      grad.addColorStop(1, 'rgba(8, 22, 41, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const { tris, rot, camDist, scaleX, scaleY, halfW, halfH } = projectMeshCpu(asset, w, h, yaw, pitch, time);

      // Draw far particles behind creature
      const drawParticles = (behind) => {
        const pos = particles.positions;
        const ph = particles.phases;
        for (let i = 0; i < particles.count; i++) {
          const speed = ph[i * 3], phase = ph[i * 3 + 1], sz = ph[i * 3 + 2];
          const ang = time * 0.18 * speed + phase;
          const ca = Math.cos(ang), sa = Math.sin(ang);
          const px0 = pos[i * 3], py0 = pos[i * 3 + 1], pz0 = pos[i * 3 + 2];
          const ax = px0 * ca - pz0 * sa;
          const ay = py0 + Math.sin(time * speed + phase) * 0.08;
          const az = px0 * sa + pz0 * ca;
          const rx = rot[0] * ax + rot[3] * ay + rot[6] * az;
          const ry = rot[1] * ax + rot[4] * ay + rot[7] * az;
          const rz = rot[2] * ax + rot[5] * ay + rot[8] * az - camDist;
          if (behind ? rz > -camDist : rz <= -camDist) continue;
          const invZ = 1 / Math.max(0.4, -rz);
          const x = halfW + rx * scaleX * invZ;
          const y = halfH - ry * scaleY * invZ;
          const pr = Math.max(1, (sz * 1.45 * dpr) * invZ);
          const alpha = Math.max(0.08, Math.min(0.75, (0.35 + 0.4 * Math.sin(time * 1.9 * speed + phase)) * invZ * 2.2));
          ctx.fillStyle = `rgba(${Math.round(accent.secondary[0] * 255)},${Math.round(accent.secondary[1] * 255)},${Math.round(accent.secondary[2] * 255)},${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, pr, 0, Math.PI * 2);
          ctx.fill();
        }
      };

      drawParticles(true);

      ctx.lineWidth = 0.7;
      ctx.lineJoin = 'round';
      for (let i = 0; i < tris.length; i++) {
        const tr = tris[i];
        const css = `rgb(${tr.r},${tr.g},${tr.b})`;
        ctx.fillStyle = css;
        ctx.strokeStyle = css;
        ctx.beginPath();
        ctx.moveTo(tr.x0, tr.y0);
        ctx.lineTo(tr.x1, tr.y1);
        ctx.lineTo(tr.x2, tr.y2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      drawParticles(false);
    },
    destroy() {},
  };
}
