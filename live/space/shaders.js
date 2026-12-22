// Cold Return • live/space/shaders.js
// Custom GLSL shaders for photorealistic Rayleigh limb atmospheres and animated stellar photospheres.

import * as THREE from './vendor/three.module.min.js';

/**
 * Directional atmospheric Fresnel scattering shell.
 * Brightens along the sunlit planetary limb (ISS orbital horizon effect).
 */
export function makeAtmosphereMaterial(colorHex, intensity = 0.95) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uSunPos: { value: new THREE.Vector3(0, 0, 0) },
      uIntensity: { value: intensity },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      varying vec3 vWorldNorm;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNorm = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform vec3 uSunPos;
      uniform float uIntensity;
      varying vec3 vWorldPos;
      varying vec3 vWorldNorm;
      void main() {
        vec3 N = normalize(vWorldNorm);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunPos - vWorldPos);
        float rim = pow(1.0 - max(dot(N, V), 0.0), 2.8);
        float daySide = smoothstep(-0.35, 0.7, dot(N, L));
        float alpha = rim * (0.28 + 0.72 * daySide) * uIntensity;
        gl_FragColor = vec4(uColor * (0.75 + 0.45 * daySide), clamp(alpha, 0.0, 0.95));
      }
    `,
  });
}

/**
 * Animated solar photosphere shader with convective granulation cells & limb darkening.
 */
export function makeStarMaterial(colorHex) {
  const base = new THREE.Color(colorHex);
  const hot = base.clone().lerp(new THREE.Color('#ffffff'), 0.62);
  const cool = base.clone().multiplyScalar(0.55);
  return new THREE.ShaderMaterial({
    uniforms: {
      uBase: { value: base },
      uHot: { value: hot },
      uCool: { value: cool },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vLocal;
      varying vec3 vNorm;
      varying vec3 vViewPos;
      void main() {
        vLocal = normalize(position);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = mv.xyz;
        vNorm = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uBase;
      uniform vec3 uHot;
      uniform vec3 uCool;
      uniform float uTime;
      varying vec3 vLocal;
      varying vec3 vNorm;
      varying vec3 vViewPos;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }
      float noise(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
              mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
              mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
          f.z
        );
      }
      void main() {
        vec3 p = vLocal * 6.5;
        float t = uTime * 0.35;
        float g1 = noise(p + vec3(t, -t * 0.6, t * 0.4));
        float g2 = noise(p * 2.3 - vec3(t * 0.8, t, -t * 0.5));
        float gran = g1 * 0.62 + g2 * 0.38;
        vec3 V = normalize(-vViewPos);
        float ndv = max(dot(normalize(vNorm), V), 0.0);
        float limb = pow(ndv, 0.45);
        vec3 col = mix(uCool, uBase, smoothstep(0.22, 0.65, gran));
        col = mix(col, uHot, smoothstep(0.58, 0.92, gran) * limb + (1.0 - ndv) * 0.22);
        gl_FragColor = vec4(col * (0.85 + 0.35 * limb), 1.0);
      }
    `,
  });
}

/**
 * Custom radial-UV RingGeometry builder so 1D Saturn ring textures map cleanly from inner to outer radius.
 */
export function makePlanetaryRingGeometry(innerR, outerR, segs = 72) {
  const geom = new THREE.RingGeometry(innerR, outerR, segs, 1);
  const pos = geom.attributes.position;
  const uv = geom.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const r = Math.hypot(x, y);
    const u = (r - innerR) / Math.max(0.0001, outerR - innerR);
    uv.setXY(i, u, 0.5);
  }
  geom.rotateX(-Math.PI / 2);
  return geom;
}
