// Cold Return • live/stray/view.js • the stray-comet cutscene (v0.58, claude, Douglas 2026-12-21)
// A comet that belonged to no one, seen from space as it strikes: a moon (cratered, or shattered into a new ring), a
// planet (a crater basin; on a gas giant, dark scars like Shoemaker-Levy 9 left on Jupiter), a starbase or the
// close-orbit defences (broken apart), the ore mines (an asteroid shattered), a fleet or garrison (debris sweeping
// through the ships), and the two extinctions: a world split in half with its molten core between the halves, or the
// dinosaur-killer, where a fireball, a curtain of ejecta re-entering around the whole world, a global firestorm and the
// impact winter that follows take the planet from day to night.
// The comet wears its real class (live/comet/catalog.js): tint, ion and dust tails, the sodium tail, a fragment train
// (a string of impacts), a binary companion, a dark nucleus. Homeworld and colony strikes that are not extinctions use
// the ground-zero scene in live/impact/view.js (mountImpact with natural), so this view handles everything else.
import * as THREE from '../space/vendor/three.module.min.js'
import { makePlanetTextures, makeGlowTexture, makeRingTexture } from '../space/textures.js'
import { makeAtmosphereMaterial, makePlanetaryRingGeometry } from '../space/shaders.js'
import { buildStyledStarbase } from '../fleet/styles.js'
import { byId } from '../comet/catalog.js'

const TAU = Math.PI * 2
const HOME_TEX = { ocean: 'Ocean', volcanic: 'Volcanic', cloud: 'Cloud', desert: 'Desert', jungle: 'Swamp', crystal: 'Crystal', ice: 'Ice' }
const MOON_TEX = { icy: 'Ice', captured: 'Barren', geyser: 'Tundra', subocean: 'Ice', tidalfire: 'Volcanic', hazy: 'Toxic', retrograde: 'Tundra', shepherd: 'Barren', trojan: 'Iron', binary: 'Barren', rubble: 'Barren', submoon: 'Radiated' }

/** What the scene shows, from the sim's stray event and state. */
export function sceneFor(s, e) {
  const t = e.target, r = e.res, p = s.planets[t.planet]
  const cls = byId(e.cls), look = cls.look
  let mode = t.kind, tex = 'Barren', side = t.side
  if (t.kind === 'home') { mode = r.ending ? r.ending : 'planet'; tex = HOME_TEX[s.civs[t.side].kind] || 'Ice' }
  else if (t.kind === 'colony') { mode = r.ext ? 'split' : 'planet'; tex = p?.kind || 'Terran' }
  else if (t.kind === 'planet') { mode = r.ext ? (r.giant ? 'scar' : 'split') : r.giant ? 'scar' : 'planet'; tex = p?.kind || 'Basalt' }
  else if (t.kind === 'moon') { mode = r.shattered ? 'shatter' : 'moon'; tex = MOON_TEX[(p?.moonTypes || [])[0]] || 'Barren' }
  else if (t.kind === 'system' || t.kind === 'garrison') tex = ['Terran', 'Barren', 'Ocean', 'Desert', 'Tundra'][(s.seed + (t.sys || 0)) % 5]
  if (t.kind === 'base' || t.kind === 'pd') mode = 'base'
  if (t.kind === 'mines') mode = 'mines'
  if (t.kind === 'fleet' || t.kind === 'garrison') mode = 'fleet'
  const gas = t.kind === 'planet' && !!r.giant   // the sim's own verdict (strays.js isGiant), so the words and the scene agree
  const civ = side === 0 || side === 1 ? s.civs[side] : null
  return { mode, tex, side, gas, look, cls, ext: !!r.ext, ships: r.ships || (r.garrison ? r.garrison[0] + r.garrison[1] : 0),
    baseStyle: civ ? (civ.machine ? 'machine' : 'orbital') : 'orbital', parentTex: p?.kind || 'Gas', seed: (s.seed + e.st.n * 977) | 0,
    star: t.kind === 'system' || t.kind === 'garrison' ? (s.neighbors[t.sys]?.starColor || '#ffe09d') : (s.stars?.[0]?.color || '#ffe09d') }
}

export const MODES = ['planet', 'moon', 'shatter', 'scar', 'split', 'chicxulub', 'base', 'mines', 'fleet', 'flyby']

/** v0.59: a near miss: the comet skims past a homeworld and flies on (live/src/fortune.js). */
export function sceneForGraze(s, g) {
  const c = s.civs[g.side]
  return { mode: 'flyby', tex: HOME_TEX[c.kind] || 'Ice', side: g.side, gas: false, look: byId(g.plain ? 'halley' : g.cls).look, cls: byId(g.cls), ext: false, ships: 0,
    baseStyle: 'orbital', parentTex: 'Gas', seed: (s.seed + g.n * 613) | 0, star: s.stars?.[0]?.color || '#ffe09d', km: g.km }
}

export function mountStray(container, sc, opts = {}) {
  const doc = container.ownerDocument || document
  const W = container.clientWidth || 860, H = container.clientHeight || 250
  const canvas = doc.createElement('canvas')
  canvas.style.cssText = 'display:block;width:100%;height:100%;border-radius:5px'
  container.appendChild(canvas)
  container.dataset.mode = sc.mode
  let renderer = null
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
    renderer.setPixelRatio(Math.min(2, globalThis.devicePixelRatio || 1)); renderer.setSize(W, H, false)
    renderer.setClearColor(0x02060d, 1); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15
  } catch { renderer = null }
  const D = [], scene = new THREE.Scene(), keep = (...x) => { D.push(...x); return x[0] }
  const camera = new THREE.PerspectiveCamera(38, W / Math.max(1, H), 0.05, 400)
  let rs = sc.seed >>> 0
  const rnd = () => { rs = (Math.imul(1664525, rs) + 1013904223) >>> 0; return rs / 4294967296 }
  const look = sc.look, tint = new THREE.Color(look.tint || '#dff4ff'), ionTint = new THREE.Color(look.ionTint || '#9fd4ff')

  // light from the system's star, off to the left
  scene.add(new THREE.AmbientLight(0x223344, 0.55))
  const sunDir = new THREE.Vector3(-1, 0.35, 0.55).normalize()
  const sun = new THREE.DirectionalLight(new THREE.Color(sc.star), 3.1); sun.position.copy(sunDir).multiplyScalar(40); scene.add(sun)
  const glow = keep(makeGlowTexture(128, false))
  // stars
  {
    const n = 600, pos = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) { const u = rnd() * 2 - 1, a = rnd() * TAU, q = Math.sqrt(1 - u * u); pos.set([q * Math.cos(a) * 160, u * 160, q * Math.sin(a) * 160], i * 3) }
    const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    scene.add(new THREE.Points(g, keep(new THREE.PointsMaterial({ color: 0xcfe4ff, size: 0.35, sizeAttenuation: true, transparent: true, opacity: 0.8 }))))
  }
  const sunSprite = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glow, color: new THREE.Color(sc.star), blending: THREE.AdditiveBlending, depthWrite: false })))
  sunSprite.position.copy(sunDir).multiplyScalar(120); sunSprite.scale.setScalar(26); scene.add(sunSprite)

  // ── the target ────────────────────────────────────────────────────────────────────────────────────────────
  const R = sc.mode === 'moon' || sc.mode === 'shatter' ? 1.25 : sc.mode === 'mines' ? 0.5 : 2.2
  const center = new THREE.Vector3(0, 0, 0)
  const tex = makePlanetTextures(sc.tex, sc.seed, sc.side ?? -1); keep(tex.map); if (tex.emissiveMap) keep(tex.emissiveMap)
  const bodyMat = keep(new THREE.MeshStandardMaterial({ map: tex.map, emissiveMap: tex.emissiveMap || null, emissive: tex.emissiveMap ? 0xffffff : 0x000000, emissiveIntensity: 0.7, roughness: 0.8, metalness: 0.05 }))
  const parts = []   // things the strike can break (each: mesh, velocity, spin)
  let body = null, halves = null, core = null, rocks = null, station = null, ships = [], parent = null
  const sphere = (r, seg = 64) => keep(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.66)))

  if (sc.mode === 'split') {
    // two hemispheres that will part along the impact axis, with the molten core between them
    halves = [0, 1].map((k) => {
      const g = keep(new THREE.SphereGeometry(R, 64, 40, 0, TAU, k ? Math.PI / 2 : 0, Math.PI / 2))
      const m = new THREE.Mesh(g, bodyMat); scene.add(m)
      const cap = new THREE.Mesh(keep(new THREE.CircleGeometry(R * 0.995, 48)), keep(new THREE.MeshBasicMaterial({ color: 0xff6a1a, side: THREE.DoubleSide })))
      cap.rotation.x = Math.PI / 2; m.add(cap)
      return m
    })
    core = new THREE.Mesh(sphere(R * 0.55, 32), keep(new THREE.MeshBasicMaterial({ color: 0xffb040 }))); scene.add(core); core.visible = false
  } else if (sc.mode === 'mines') {
    rocks = []
    for (let i = 0; i < 7; i++) {
      const g = keep(new THREE.IcosahedronGeometry(0.22 + rnd() * 0.3, 1)), pa = g.attributes.position
      for (let v = 0; v < pa.count; v++) pa.setXYZ(v, pa.getX(v) * (0.75 + rnd() * 0.5), pa.getY(v) * (0.7 + rnd() * 0.5), pa.getZ(v) * (0.75 + rnd() * 0.5))
      g.computeVertexNormals()
      const m = new THREE.Mesh(g, keep(new THREE.MeshStandardMaterial({ color: 0x6b5d52, roughness: 0.95 })))
      m.position.set((rnd() - 0.5) * 6, (rnd() - 0.5) * 2, (rnd() - 0.5) * 3); scene.add(m); rocks.push(m)
      if (i < 3) {   // mining rigs: a mast and a light on three of them
        const mast = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6)), keep(new THREE.MeshStandardMaterial({ color: 0x9fb4c4, metalness: 0.6, roughness: 0.4 })))
        mast.position.y = 0.4; m.add(mast)
        const lamp = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glow, color: sc.side ? 0xff9848 : 0x5df4ff, blending: THREE.AdditiveBlending, depthWrite: false })))
        lamp.position.y = 0.68; lamp.scale.setScalar(0.25); m.add(lamp)
      }
    }
    rocks[0].position.set(0, 0, 0); rocks[0].scale.setScalar(1.6); body = rocks[0]
  } else {
    body = new THREE.Mesh(sphere(R), bodyMat); scene.add(body)
    if (!sc.gas && sc.mode !== 'shatter' && sc.mode !== 'moon') {
      const am = makeAtmosphereMaterial(sc.tex === 'Ice' ? '#9fe6ff' : '#7fb8ff', 0.9); am.uniforms?.uSunPos?.value.copy(sunDir).multiplyScalar(40); keep(am)
      const atmo = new THREE.Mesh(sphere(R * 1.04, 40), am); body.add(atmo)
    }
  }
  if (sc.mode === 'moon' || sc.mode === 'shatter') {   // the parent world looms behind its moon
    const pt = makePlanetTextures(sc.parentTex, sc.seed + 5, -1); keep(pt.map); if (pt.emissiveMap) keep(pt.emissiveMap)
    parent = new THREE.Mesh(sphere(7, 64), keep(new THREE.MeshStandardMaterial({ map: pt.map, roughness: 0.85 })))
    parent.position.set(9, -3, -16); scene.add(parent)
  }
  if (sc.mode === 'base') {
    station = buildStyledStarbase(THREE, sc.baseStyle, sc.side, D); station.scale.setScalar(1.15); station.position.set(1.2, 0.5, 2.6); scene.add(station)
    body.position.set(-1.5, -2.2, -3); body.scale.setScalar(1.4)
  }
  if (sc.mode === 'fleet') {
    body.position.set(-2, -2.6, -4); body.scale.setScalar(1.3)
    const hex = sc.side === 1 ? 0xff9848 : 0x5df4ff
    const hullMat = keep(new THREE.MeshStandardMaterial({ color: 0x40566a, metalness: 0.6, roughness: 0.4 })), trim = keep(new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.6 }))
    const n = Math.max(5, Math.min(11, (sc.ships || 3) + 4))
    for (let i = 0; i < n; i++) {
      const g = new THREE.Group()
      const hull = new THREE.Mesh(keep(new THREE.ConeGeometry(0.12, 0.6, 6)), hullMat); hull.rotation.z = -Math.PI / 2; g.add(hull)
      const stripe = new THREE.Mesh(keep(new THREE.BoxGeometry(0.3, 0.03, 0.2)), trim); g.add(stripe)
      g.position.set(-1 + (i % 4) * 0.9 + rnd() * 0.3, 0.3 + Math.floor(i / 4) * 0.55 + rnd() * 0.2, 1.5 + rnd() * 0.8)
      scene.add(g); ships.push({ g, hit: i < Math.max(1, Math.min(n - 1, sc.ships || 1)) })
    }
  }
  if (sc.mode === 'scar' || (sc.gas && sc.mode === 'planet')) {
    const rt = keep(makeRingTexture(sc.seed)), rg = keep(makePlanetaryRingGeometry(R * 1.35, R * 2.1))
    const ring = new THREE.Mesh(rg, keep(new THREE.MeshBasicMaterial({ map: rt, transparent: true, side: THREE.DoubleSide, opacity: 0.55, depthWrite: false })))
    ring.rotation.x = 0.32; ring.rotation.z = 0.18; body.add(ring)   // the geometry already lies in the equatorial plane
  }

  // ── the comet ─────────────────────────────────────────────────────────────────────────────────────────────
  const impactN = new THREE.Vector3(0.35, 0.62, 0.7).normalize()             // where on the body it strikes (facing us)
  const target = sc.mode === 'base' ? station.position.clone().add(new THREE.Vector3(0, 0.1, 0))
    : sc.mode === 'fleet' ? new THREE.Vector3(0.4, 0.6, 1.9)
    : (body ? body.position.clone() : center.clone()).add(impactN.clone().multiplyScalar(R * (body?.scale.x || 1)))
  if (sc.mode === 'flyby') target.copy(body.position).add(new THREE.Vector3(R * 1.32, R * 0.55, R * 0.9))   // just off the limb
  const from = target.clone().add(new THREE.Vector3(-8.5, 3.4, 3.6))   // in frame for most of the fall
  const exit = target.clone().add(new THREE.Vector3(9, -1.5, 4.5))
  const pieces = 1 + Math.min(6, look.fragments || 0) + (look.binary ? 1 : 0)
  const heads = []
  for (let k = 0; k < pieces; k++) {
    // a dark nucleus reads as dim grey stone, not black on black (the v0.59 take: a Rock comet vanished on its flyby)
    const head = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glow, color: look.dark ? 0x9a8f84 : tint, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: look.dark ? 0.75 : 1 })))
    head.scale.setScalar((look.dark ? 0.55 : 0.9) * (k ? 0.55 : 1) * (look.nucleus || 1)); scene.add(head)
    const tails = []
    const mk = (color, w) => { const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6 * 3), 3)); const l = new THREE.Line(g, keep(new THREE.LineBasicMaterial({ color, transparent: true, opacity: w, blending: THREE.AdditiveBlending, depthWrite: false }))); scene.add(l); return l }
    if (!look.dark && look.gain > 0.05) {
      if (look.ion) tails.push([mk(ionTint, 0.85 * Math.min(1, look.ion)), 0, 1.0])
      if (look.dust) tails.push([mk(new THREE.Color('#ffd9a0'), 0.7 * Math.min(1, look.dust)), 0.35, 0.8])
      if (look.sodium) tails.push([mk(new THREE.Color('#ffd84a'), 0.7), 0.17, 0.9])
    }
    heads.push({ head, tails, lag: k * 0.045, side: k && look.binary && k === pieces - 1 ? 0.35 : 0 })
  }

  // ── the aftermath effects (allocated up front, shown after impact) ────────────────────────────────────────
  const flash = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glow, color: 0xfff2d8, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })))
  flash.position.copy(target); scene.add(flash)
  const fire = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glow, color: 0xff7a2a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })))
  fire.position.copy(target); scene.add(fire)
  const EJ = sc.mode === 'chicxulub' ? 1400 : 700
  const ejPos = new Float32Array(EJ * 3), ejVel = []
  for (let i = 0; i < EJ; i++) {
    // a cone of ejecta about the surface normal, a few chunks flung far, most falling back
    const a = rnd() * TAU, c = 0.35 + rnd() * 0.65, sp = (sc.mode === 'chicxulub' ? 1.6 : 1) * (0.6 + rnd() ** 2 * 3.2)
    const nrm = sc.mode === 'base' || sc.mode === 'fleet' ? new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize() : impactN
    const t1 = new THREE.Vector3().crossVectors(nrm, new THREE.Vector3(0, 0, 1)).normalize(), t2 = new THREE.Vector3().crossVectors(nrm, t1)
    const v = nrm.clone().multiplyScalar(c).add(t1.multiplyScalar(Math.cos(a) * (1 - c))).add(t2.multiplyScalar(Math.sin(a) * (1 - c))).normalize().multiplyScalar(sp)
    ejVel.push(v); ejPos.set([target.x, target.y, target.z], i * 3)
  }
  const ejGeo = keep(new THREE.BufferGeometry()); ejGeo.setAttribute('position', new THREE.BufferAttribute(ejPos, 3))
  const ejMat = keep(new THREE.PointsMaterial({ color: sc.mode === 'chicxulub' ? 0xffa060 : 0xe8d8c0, size: 0.07, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }))
  scene.add(new THREE.Points(ejGeo, ejMat))
  // shock ring on the surface
  const ring = new THREE.Mesh(keep(new THREE.RingGeometry(0.9, 1.0, 64)), keep(new THREE.MeshBasicMaterial({ color: 0xfff0d0, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })))
  ring.position.copy(target); ring.lookAt(target.clone().add(impactN)); scene.add(ring)
  // crater glow (and the SL9 dark scars on a giant)
  const scars = []
  for (let k = 0; k < (sc.mode === 'scar' || sc.gas ? Math.max(3, pieces) : 1); k++) {
    const m = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glow, color: sc.mode === 'scar' || sc.gas ? 0x1a0d08 : 0xff8a3a, blending: sc.mode === 'scar' || sc.gas ? THREE.NormalBlending : THREE.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false })))
    const off = new THREE.Vector3((k - 1) * 0.45, (k % 2) * 0.12, 0)
    m.position.copy(target).add(off.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), impactN))).add(impactN.clone().multiplyScalar(0.02))
    scene.add(m); scars.push(m)
  }
  // a shattered moon: fragments that drift apart into a ring
  if (sc.mode === 'shatter') {
    for (let i = 0; i < 26; i++) {
      const g = keep(new THREE.IcosahedronGeometry(0.12 + rnd() * 0.32, 0))
      const m = new THREE.Mesh(g, bodyMat); m.visible = false; scene.add(m)
      const d = new THREE.Vector3(rnd() - 0.5, (rnd() - 0.5) * 0.5, rnd() - 0.5).normalize()
      m.position.copy(d.clone().multiplyScalar(R * 0.5)); parts.push({ m, v: d.multiplyScalar(0.8 + rnd() * 1.6), spin: new THREE.Vector3(rnd(), rnd(), rnd()).multiplyScalar(3) })
    }
  }
  if (sc.mode === 'base') station.traverse((o) => { if (o.isMesh && parts.length < 30) parts.push({ m: o, v: new THREE.Vector3(rnd() - 0.5, rnd() - 0.3, rnd() - 0.5).multiplyScalar(2.2), spin: new THREE.Vector3(rnd(), rnd(), rnd()).multiplyScalar(4), base: o.position.clone(), rot: o.rotation.clone() }) })
  if (sc.mode === 'mines') for (let i = 0; i < 18; i++) {
    const m = new THREE.Mesh(keep(new THREE.IcosahedronGeometry(0.06 + rnd() * 0.14, 0)), keep(new THREE.MeshStandardMaterial({ color: 0x6b5d52, roughness: 0.95 })))
    m.visible = false; scene.add(m); parts.push({ m, v: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(0.8 + rnd() * 2), spin: new THREE.Vector3(rnd(), rnd(), rnd()).multiplyScalar(5) })
  }
  // the impact winter: a dark shell that thickens over a dinosaur-killer world
  let winter = null, firestorm = null
  if (sc.mode === 'chicxulub') {
    winter = new THREE.Mesh(sphere(R * 1.065, 48), keep(new THREE.MeshStandardMaterial({ color: 0x2a211c, transparent: true, opacity: 0, roughness: 1 })))
    scene.add(winter)
    firestorm = new THREE.Mesh(sphere(R * 1.055, 48), keep(new THREE.MeshBasicMaterial({ color: 0xff4a10, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })))
    scene.add(firestorm)
  }

  // ── timeline ──────────────────────────────────────────────────────────────────────────────────────────────
  const TI = 3.0                                // seconds to impact
  const camFrom = new THREE.Vector3(-3.5, 2.6, 10.5), camTo = sc.mode === 'chicxulub' || sc.mode === 'split' ? new THREE.Vector3(1.8, 1.2, 12.5) : new THREE.Vector3(2.4, 1.5, 8.5)
  const tmp = new THREE.Vector3(), t0 = performance.now()
  let raf = 0, disposed = false, struck = false
  const ease = (x) => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x)
  function cometAt(p, out) {   // a falling arc into the target, accelerating near the end
    if (sc.mode === 'flyby') {   // past the limb and away: a quadratic sweep, fastest at closest approach
      const q = p < 0.5 ? 0.5 * (2 * p) ** 0.8 : 1 - 0.5 * (2 * (1 - p)) ** 0.8, a = from.clone().lerp(target, q * 2 > 1 ? 1 : q * 2), b = target.clone().lerp(exit, Math.max(0, q * 2 - 1))
      return out.copy(q < 0.5 ? a : b)
    }
    const q = 1 - (1 - p) ** 1.6
    return out.copy(from).lerp(target, q).add(new THREE.Vector3(0, Math.sin(q * Math.PI) * 0.55, 0))
  }
  function tick(now) {
    if (disposed) return
    const t = (now - t0) / 1000, after = t - TI
    // camera: a slow push-in, then a shake at impact
    camera.position.copy(camFrom).lerp(camTo, ease(t / 7))
    if (after > 0 && after < 0.8) camera.position.add(tmp.set(rnd() - 0.5, rnd() - 0.5, 0).multiplyScalar(0.18 * (1 - after / 0.8) * (sc.ext ? 2 : 1)))
    camera.lookAt(target.x * 0.4, target.y * 0.4, target.z * 0.4)
    if (body && sc.mode !== 'mines') body.rotation.y = t * 0.04
    if (parent) parent.rotation.y = t * 0.01
    // the comet and its tails, pointing away from the star
    heads.forEach((hd, k) => {
      const p = Math.min(1, (t - hd.lag * 3) / (sc.mode === 'flyby' ? TI * 2 : TI)), on = p < 1 && p > 0
      hd.head.visible = on; hd.tails.forEach(([l]) => (l.visible = on))
      if (!on) return
      cometAt(p, hd.head.position)
      if (hd.side) hd.head.position.add(tmp.set(Math.cos(t * 7) * hd.side, Math.sin(t * 7) * hd.side, 0))
      const act = 0.4 + 0.6 * p
      hd.tails.forEach(([l, bend, w]) => {
        const a = l.geometry.attributes.position.array, away = tmp.copy(hd.head.position).sub(sunDir.clone().multiplyScalar(120)).normalize()
        const side = new THREE.Vector3().crossVectors(away, new THREE.Vector3(0, 1, 0)).normalize()
        for (let j = 0; j < 6; j++) {
          const f = j / 5, len = (2.2 + 3.2 * act) * w * (look.gain || 1)
          a[j * 3] = hd.head.position.x + away.x * len * f + side.x * bend * f * f * len
          a[j * 3 + 1] = hd.head.position.y + away.y * len * f + side.y * bend * f * f * len
          a[j * 3 + 2] = hd.head.position.z + away.z * len * f + side.z * bend * f * f * len
        }
        l.geometry.attributes.position.needsUpdate = true
      })
      hd.head.material.opacity = 0.85 + 0.15 * Math.sin(t * 18 + k)
    })
    if (sc.mode === 'flyby') {   // no impact: a shock shimmer in the upper air at closest approach, then calm
      const d = Math.abs(t - TI)
      ring.material.opacity = Math.max(0, 0.5 * (1 - d / 0.9)); ring.scale.setScalar(0.6 + Math.max(0, t - TI) * 1.4)
      flash.material.opacity = Math.max(0, 0.35 * (1 - d / 0.5)); flash.scale.setScalar(2.2)
      if (renderer) renderer.render(scene, camera)
      raf = requestAnimationFrame(tick); return
    }
    if (after > 0 && !struck) { struck = true; opts.onImpact?.() }
    if (after > 0) {
      const fl = Math.max(0, 1 - after / (sc.ext ? 1.6 : 0.9))
      flash.material.opacity = fl; flash.scale.setScalar((sc.ext ? 9 : 4) * (0.4 + after * 1.4))
      fire.material.opacity = Math.max(0, Math.min(0.9, after * 3) * (1 - after / (sc.ext ? 6 : 3.2)))
      fire.scale.setScalar((sc.ext ? 3.4 : 1.4) * (0.4 + Math.sqrt(after)))
      // ejecta: ballistic, falling back toward the body (gravity toward its centre)
      ejMat.opacity = Math.max(0, Math.min(1, after * 4) * (1 - after / 7))
      const g = sc.mode === 'base' || sc.mode === 'fleet' || sc.mode === 'mines' ? 0 : 0.55
      for (let i = 0; i < EJ; i++) {
        const v = ejVel[i], x = target.x + v.x * after, y = target.y + v.y * after, z = target.z + v.z * after
        tmp.set(x, y, z).sub(center).normalize().multiplyScalar(-g * after * after * 0.5)
        let px = x + tmp.x, py = y + tmp.y, pz = z + tmp.z
        const r = Math.hypot(px - center.x, py - center.y, pz - center.z)
        if (g && r < R) { const k = R / r; px *= k; py *= k; pz *= k }   // settles as a ray of ejecta on the surface
        ejPos[i * 3] = px; ejPos[i * 3 + 1] = py; ejPos[i * 3 + 2] = pz
      }
      ejGeo.attributes.position.needsUpdate = true
      ring.material.opacity = Math.max(0, 0.9 * (1 - after / 2.4)); ring.scale.setScalar(0.1 + after * (sc.ext ? 2.2 : 1.1))
      scars.forEach((m, k) => { const a = Math.max(0, after - k * 0.18); m.material.opacity = Math.min(sc.mode === 'scar' || sc.gas ? 0.75 : 0.85, a * 2) * (sc.mode === 'scar' || sc.gas ? 1 : Math.max(0.35, 1 - a / 6)); m.scale.setScalar(0.3 + Math.min(1.1, a * 0.6) * (sc.mode === 'scar' ? 1.6 : 1)) })
      for (const pp of parts) {   // broken things drift and tumble
        pp.m.visible = true
        if (pp.base) pp.m.position.copy(pp.base).addScaledVector(pp.v, after)
        else pp.m.position.addScaledVector(pp.v, 1 / 60)
        pp.m.rotation.x += pp.spin.x / 60; pp.m.rotation.y += pp.spin.y / 60
      }
      if (sc.mode === 'shatter' && body) body.visible = after < 0.25
      if (sc.mode === 'mines' && body) body.visible = after < 0.2
      if (halves) {   // the world parts along the impact axis; the core glows and cools
        const s = Math.min(1.6, after * 0.32)
        halves[0].position.set(-s * 0.35, s, s * 0.2); halves[1].position.set(s * 0.35, -s, -s * 0.2)
        halves[0].rotation.z = s * 0.25; halves[1].rotation.z = -s * 0.2
        core.visible = after > 0.1; core.scale.setScalar(Math.max(0.2, 1 - after * 0.08)); core.material.color.setHSL(0.07, 1, Math.max(0.25, 0.62 - after * 0.04))
      }
      if (winter) {   // the fireball, then ejecta re-entering everywhere (a world-wide firestorm), then the long dark
        const burn = Math.max(0, Math.min(1, (after - 0.5) * 0.7)) * Math.max(0, 1 - Math.max(0, after - 4.5) / 4)
        const dark = Math.max(0, Math.min(1, (after - 2.2) * 0.25))
        if (bodyMat.emissiveMap) { bodyMat.emissiveMap = null; bodyMat.needsUpdate = true }
        bodyMat.emissive.setRGB(burn, burn * 0.3, burn * 0.05); bodyMat.emissiveIntensity = 0.85
        bodyMat.color.setRGB(1 - 0.78 * dark, 1 - 0.82 * dark, 1 - 0.85 * dark)
        firestorm.material.opacity = 0.45 * burn
        winter.material.opacity = Math.min(0.75, dark * 0.8)
        sun.intensity = 3.1 * Math.max(0.3, 1 - dark * 0.6)
      }
      ships.forEach((sp, i) => {   // debris sweeps through the fleet: the caught ships tumble and burn out
        if (!sp.hit) { sp.g.position.x -= 0.004; return }
        const a = Math.max(0, after - i * 0.12)
        sp.g.rotation.z += 0.05 + a * 0.02; sp.g.rotation.x += 0.03; sp.g.position.x += 0.012; sp.g.position.y -= 0.004
        sp.g.traverse((o) => { if (o.material && o.material.emissive) o.material.emissiveIntensity = Math.max(0, 0.6 - a * 0.25) })
        sp.g.scale.setScalar(Math.max(0.01, 1 - Math.max(0, a - 1.6) * 0.5))
      })
    }
    if (renderer) renderer.render(scene, camera)
    raf = requestAnimationFrame(tick)
  }
  if (renderer) renderer.render(scene, camera)
  raf = requestAnimationFrame(tick)
  return function cleanup() {
    if (disposed) return
    disposed = true; cancelAnimationFrame(raf)
    for (const d of D) d?.dispose?.()
    if (renderer) { renderer.dispose(); renderer = null }
    if (canvas.parentNode === container) container.removeChild(canvas)
  }
}

export function selfCheck() {
  return MODES.length === 10 && typeof mountStray === 'function' && sceneFor({ seed: 1, stars: [{ color: '#fff' }], planets: [{ kind: 'Gas', moons: 3, moonTypes: ['icy'] }], civs: [{ kind: 'ice' }, { kind: 'ocean' }], neighbors: [] },
    { cls: 'giant', st: { n: 1 }, target: { kind: 'planet', planet: 0, side: -1 }, res: { ext: true, giant: true } }).mode === 'scar'
}
