// Cold Return • live/src/copyright.js • the title-screen copyright line (v0.58, claude, Douglas 2026-12-21)
// (c) 2026 Douglas P. Stoothoff
//
// THE COLD RETURN. Every letter is a comet nucleus resting at the aphelion of its own Kepler orbit: its place in the line
// is the far, cold end. On cue a cascade sends the letters, one after another, falling toward an unseen local sun. Each
// one speeds up as it falls (Kepler's equation, solved by Newton steps), wakes into a coma and tails that point away
// from that sun, whips round perihelion turning once (its foot always toward the sun), and is re-forged there into a
// new face from the D20 dice fonts (live/dice/fonts.js, 18,432 faces). Then it climbs back, slowing and cooling, to
// rest in its place. When the cascade has passed, the line stands in one new face; the next cascade forges another.
//
// Each visit varies twice. The face changes every cycle, from a per-visit sequence. The second variation is systemic,
// tied to how many times the title has been entered this launch and to a seed drawn fresh at every app launch:
//   • the comet class of the line, walked through the real field guide (live/comet/catalog.js classFor), sets the
//     coma and tail chemistry (blue CO ion tails, a green C2 coma, the sodium tail, fragment trains, a binary
//     companion, outbursts, an anti-tail spike, dark and tailless nuclei, a tumbling interstellar shard);
//   • the orbit family steps by one per return (sungrazer, retrograde Halley-type, long-period plunge, edge-on,
//     Encke-type, centaur) and sets the sun's bearing, eccentricity, inclination, period and turning direction;
//   • the cascade order steps on a co-prime stride (left to right, right to left, centre out, edges in, alternating,
//     word by word, a seeded shuffle).
// A faint caption names the return and the class: RETURN 3 · BLUE CO COMET.
// prefers-reduced-motion keeps the faces changing letter by letter, with no orbits.
import { pickCustomFont, drawGlyph, glyphAdvance, hasGlyph } from '../dice/fonts.js'
import { classFor, byId } from '../comet/catalog.js'

export const COPYRIGHT = '(c) 2026 Douglas P. Stoothoff'
const LAUNCH = (globalThis.crypto?.getRandomValues?.(new Uint32Array(1))[0] ?? (Date.now() * 2654435761)) >>> 0
let visits = 0
const TAU = Math.PI * 2

export const FAMILIES = [
  { id: 'sungrazer', name: 'Sungrazer', dir: [0, 1], D: 40, e: 0.965, T: 1.3, inc: 0.15, turn: 1 },
  { id: 'halley', name: 'Retrograde Halley-type', dir: [0.42, 0.91], D: 31, e: 0.87, T: 1.55, inc: 0.55, turn: -1 },
  { id: 'plunge', name: 'Long-period plunge', dir: [0, -1], D: 50, e: 0.95, T: 1.9, inc: 0.25, turn: 1 },
  { id: 'edge', name: 'Edge-on', dir: [0.12, 0.99], D: 34, e: 0.9, T: 1.6, inc: 1.25, turn: 1 },
  { id: 'encke', name: 'Encke-type', dir: [-0.5, 0.87], D: 22, e: 0.84, T: 1.05, inc: 0.35, turn: -1 },
  { id: 'centaur', name: 'Centaur', dir: [0.74, 0.67], D: 21, e: 0.8, T: 1.45, inc: 1.15, turn: 1 },
]
export const ORDERS = ['left to right', 'right to left', 'centre out', 'edges in', 'alternating', 'word by word', 'shuffled']

function mix(a, b, c = 0) {
  let h = (Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 1, 0xc2b2ae35) ^ Math.imul(c + 7, 0x27d4eb2f)) >>> 0
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0
  return (h ^ (h >>> 13)) >>> 0
}

/** Everything a visit decides, from the launch seed and the visit number alone (exported for the self-check). */
export function visitPlan(launch, n) {
  const cls = byId(classFor(launch, n))
  const fam = FAMILIES[(n + (launch % FAMILIES.length)) % FAMILIES.length]
  const order = ORDERS[(n * 3 + ((launch >>> 5) % ORDERS.length)) % ORDERS.length]
  return { n, cls, fam, order, font: (k) => pickCustomFont(mix(launch, n, k)) }
}

// Launch rank of each letter (0 first) for an order; spaces keep a slot but never fly.
function ranks(chars, order, seed) {
  const idx = chars.map((c, i) => i).filter((i) => chars[i] !== ' '), N = chars.length, mid = (N - 1) / 2
  let seq
  if (order === 'right to left') seq = [...idx].reverse()
  else if (order === 'centre out') seq = [...idx].sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))
  else if (order === 'edges in') seq = [...idx].sort((a, b) => Math.abs(b - mid) - Math.abs(a - mid))
  else if (order === 'alternating') seq = [...idx.filter((_, k) => k % 2 === 0), ...idx.filter((_, k) => k % 2)]
  else if (order === 'shuffled') seq = [...idx].sort((a, b) => mix(seed, a) - mix(seed, b))
  else seq = idx
  const r = new Array(N).fill(-1)
  if (order === 'word by word') {   // every word starts together, each from its first letter
    let k = 0
    chars.forEach((c, i) => { if (c === ' ') k = 0; else r[i] = k++ * 1.6 })
    return r
  }
  seq.forEach((i, k) => { r[i] = k })
  return r
}

// Position on a Kepler ellipse, relative to the letter's slot, for mean anomaly M (pi = aphelion = the slot).
export function orbitAt(fam, M) {
  const { D, e } = fam, a = D / (1 + e), b = a * Math.sqrt(1 - e * e)
  let E = M
  for (let it = 0; it < 8; it++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E))
  const px = a * (Math.cos(E) - e), py = b * Math.sin(E) * fam.turn   // perifocal: x toward perihelion
  const ux = fam.dir[0], uy = fam.dir[1], vx = -uy, vy = ux
  const ci = Math.cos(fam.inc), si = Math.sin(fam.inc)
  // focus sits D along dir from the slot; the in-plane minor axis tilts out of the screen by the inclination
  const x = D * ux + px * ux + py * ci * vx, y = D * uy + px * uy + py * ci * vy, z = py * si
  return { x, y, z, r: Math.hypot(px, py), fx: D * ux, fy: D * uy, E }
}

function rgba(hex, a) {
  const h = (hex || '#ffffff').replace('#', ''), n = parseInt(h.length === 3 ? h.replace(/./g, (c) => c + c) : h, 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a)).toFixed(3)})`
}
const lerpHex = (h1, h2, t) => {
  const p = (h) => parseInt(h.replace('#', ''), 16), a = p(h1), b = p(h2)
  const c = (s) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t)
  return '#' + ((c(16) << 16) | (c(8) << 8) | c(0)).toString(16).padStart(6, '0')
}

/**
 * Mount on a canvas below the title. Every call is a new visit. Returns stop().
 * opts.size: cap height in CSS px (default 19). opts.left / opts.base: where the line sits on the canvas.
 */
export function mountCopyright(canvas, opts = {}) {
  const n = opts.visit ?? ++visits, plan = visitPlan(LAUNCH, n), { cls, fam } = plan, look = cls.look
  const ctx = canvas.getContext('2d'), dpr = Math.min(2, globalThis.devicePixelRatio || 1)
  const W = canvas.clientWidth || +canvas.getAttribute('width') || 640, H = canvas.clientHeight || +canvas.getAttribute('height') || 150
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr)
  const size = opts.size || 19, left = opts.left ?? 3, base = opts.base ?? H / 2
  const chars = [...COPYRIGHT], N = chars.length
  const rank = ranks(chars, plan.order, mix(LAUNCH, n, 99)), maxRank = Math.max(...rank)
  const still = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const REST = 2.9, STEP = 0.085, T = fam.T, CYCLE = REST + maxRank * STEP + T, FIRST = 0.55
  const fonts = new Map(), fontFor = (k) => { if (!fonts.has(k)) fonts.set(k, plan.font(k)); if (fonts.size > 6) fonts.delete(fonts.keys().next().value); return fonts.get(k) }
  if (n === 13) opts.onEgg?.('thirteen')
  const CREAM = n === 13 ? '#d6ffd0' : '#fff6df', ICE = '#8de9ee', HOT = look.tint || '#ffd9a0', ION = look.ionTint || '#9fd4ff', DUST = '#ffd9a0'
  const gain = Math.min(1.6, look.gain), dark = look.dark || 0
  const burstAt = 0.3 + (mix(LAUNCH, n, 5) % 1000) / 2500
  // fixed proportional slots, so letters in two different faces never collide mid-cascade; each face fits its slot
  const A = size * 0.62 * 1.12, xs = []
  { let x = left; for (const ch of chars) { const adv = A * glyphAdvance(ch); xs.push(x + adv / 2); x += adv } }
  const boxW = (font) => Math.min(size * 0.62 * font.width.sx, A * 1.02)
  const t0 = performance.now()
  let raf = 0, stopped = false

  function draw(now) {
    if (stopped || !canvas.isConnected) { stopped = true; return }
    const t = (now - t0) / 1000 + REST - FIRST   // the first cascade starts at once
    const k = Math.floor(t / CYCLE), ph = t - k * CYCLE
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, W, H)
    // the caption: return number, comet class and the face the line stands in, dimming while a cascade passes
    const capA = ph < REST ? Math.min(1, ph / 0.6 + (k ? 0 : 1)) : Math.max(0, 1 - (ph - REST) / 0.5)
    const caption = (n === 13 ? 'RETURN 13 · UNLUCKY FOR SOME · ' + cls.name : 'RETURN ' + n + ' · ' + cls.name + ' · ' + fontFor(k).skeleton.label).toUpperCase()   // v0.59 oddity
    ctx.font = '700 9.5px Consolas, monospace'; ctx.textBaseline = 'top'
    ctx.fillStyle = rgba(ICE, 0.14 + 0.46 * capA); ctx.fillText(caption, left + 1, base + size * 0.95)
    const flying = []
    for (let i = 0; i < N; i++) {
      const ch = chars[i]
      if (ch === ' ' || !hasGlyph(ch)) continue
      const launch = REST + rank[i] * STEP, local = ph - launch
      // before its launch a letter still wears last cycle's face; it changes face as it passes perihelion
      let M = Math.PI, inFlight = !still && local > 0 && local < T
      if (inFlight) M = Math.PI + TAU * (local / T)
      const reforged = still ? local > T / 2 : local > 0 && (local >= T || M >= TAU)
      const font = fontFor(reforged ? k + 1 : k)
      flying.push({ i, ch, M, inFlight, font, gw: boxW(font), sx: xs[i], sy: base - size / 2, local })
    }
    // resting letters first, then the ones in flight on top (with their comae)
    flying.sort((a, b) => a.inFlight - b.inFlight)
    for (const L of flying) {
      if (!L.inFlight) {
        ctx.save(); ctx.translate(L.sx, L.sy + size / 2)
        drawGlyph(ctx, L.ch, -L.gw / 2, -size / 2, L.gw, size, L.font, rgba(CREAM, 0.94), '#07121f')
        ctx.restore()
        continue
      }
      const o = orbitAt(fam, L.M), depth = 1 / (1 + o.z / 90)
      const act = Math.min(1.4, (fam.D * 0.16 / Math.max(0.6, o.r)) ** 1.4) * (1 - dark * 0.9) * (0.35 + 0.65 * gain)
      const hx = L.sx + o.x, hy = L.sy + size / 2 + o.y
      const ax = (o.x - o.fx), ay = (o.y - o.fy), ar = Math.hypot(ax, ay) || 1, tx = ax / ar, ty = ay / ar   // away from the sun
      // fragment train: ghosts of the nucleus a little behind on the same orbit, merging again at aphelion
      for (let j = 1; j <= Math.min(5, look.fragments || 0); j++) {
        const g = orbitAt(fam, Math.max(Math.PI, L.M - j * 0.11))
        ctx.fillStyle = rgba(HOT, 0.5 - j * 0.07); ctx.beginPath(); ctx.arc(L.sx + g.x, L.sy + size / 2 + g.y, 1.6 * depth, 0, TAU); ctx.fill()
      }
      if (act > 0.02) {
        const len = (10 + 46 * act) * depth
        const tails = [[ION, 0, 1.4, look.ion], [DUST, 0.38 * fam.turn, 2.6, look.dust], ['#ffd84a', 0.17 * fam.turn, 1, look.sodium || 0]]
        for (const [hue, bend, w, on] of tails) {
          if (!on) continue
          const c = Math.cos(bend), s = Math.sin(bend), ex = hx + (tx * c - ty * s) * len, ey = hy + (ty * c + tx * s) * len
          const gr = ctx.createLinearGradient(hx, hy, ex, ey); gr.addColorStop(0, rgba(hue, 0.75 * Math.min(1, act) * on)); gr.addColorStop(1, rgba(hue, 0))
          ctx.strokeStyle = gr; ctx.lineWidth = (w + 2.2 * act) * depth; ctx.lineCap = 'round'
          ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo(hx + tx * len * 0.55, hy + ty * len * 0.55, ex, ey); ctx.stroke()
        }
        if (look.antitail) {   // the edge-on dust sheet that seems to point sunward
          ctx.strokeStyle = rgba(DUST, 0.55 * act); ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx - tx * len * 0.5, hy - ty * len * 0.5); ctx.stroke()
        }
        const burst = look.outburst ? 1 + look.outburst * Math.exp(-((((L.local / T) - burstAt) / 0.05) ** 2)) : 1
        const cr = (5 + 13 * act) * (look.coma || 1) * burst * depth
        const cg = ctx.createRadialGradient(hx, hy, 0, hx, hy, cr)
        cg.addColorStop(0, rgba(look.tint || '#dff4ff', 0.55 * Math.min(1, act * 1.3))); cg.addColorStop(1, rgba(look.tint || '#dff4ff', 0))
        ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(hx, hy, cr, 0, TAU); ctx.fill()
        if (look.sparkle) for (let q = 0; q < 4; q++) {
          const sa = mix(L.i, q, Math.floor(L.local * 20)) / 4294967296 * TAU, sr = cr * 0.8 * ((mix(q, L.i) % 100) / 100)
          ctx.fillStyle = rgba('#ffffff', 0.7); ctx.fillRect(hx + Math.cos(sa) * sr, hy + Math.sin(sa) * sr, 1.2, 1.2)
        }
      }
      if (look.binary) {   // a small companion circling the nucleus
        const ba = L.local * 9; ctx.fillStyle = rgba(CREAM, 0.8); ctx.beginPath(); ctx.arc(hx + Math.cos(ba) * 7 * depth, hy + Math.sin(ba) * 4 * depth, 1.5, 0, TAU); ctx.fill()
      }
      // the nucleus itself: the letter, turning once with its foot toward the sun, heated near perihelion then cooling
      const heat = Math.min(1, act), col = dark ? lerpHex(CREAM, '#2a2522', Math.min(1, heat * 1.2)) : lerpHex(CREAM, HOT.length === 7 ? HOT : '#ffd9a0', heat * 0.75)
      const foot = Math.atan2(o.fy - o.y, o.fx - o.x) - Math.atan2(fam.dir[1], fam.dir[0]) + (look.elongated ? L.local * 7 : 0)
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(foot); ctx.scale(depth * (look.elongated ? 1.5 : 1), depth * (look.elongated ? 0.7 : 1))
      drawGlyph(ctx, L.ch, -L.gw / 2, -size / 2, L.gw, size, L.font, rgba(col, 0.97), '#07121f')
      ctx.restore()
      if (Math.abs(L.M - TAU) < 0.09) {   // the re-forging flash at perihelion
        const fl = 1 - Math.abs(L.M - TAU) / 0.09
        ctx.fillStyle = rgba('#ffffff', 0.5 * fl); ctx.beginPath(); ctx.arc(hx, hy, 6 + 10 * fl, 0, TAU); ctx.fill()
      }
    }
    raf = requestAnimationFrame(draw)
  }
  raf = requestAnimationFrame(draw)
  canvas.dataset.visit = String(n); canvas.dataset.cls = cls.id; canvas.dataset.family = fam.id; canvas.dataset.order = plan.order
  canvas.setAttribute('aria-label', COPYRIGHT)
  return () => { stopped = true; cancelAnimationFrame(raf) }
}

export function selfCheck() {
  // every letter of the line has a glyph; every family returns its letters exactly to their slots at aphelion;
  // faces differ between cycles; visits walk through families and orders.
  const glyphs = [...COPYRIGHT].every(hasGlyph)
  const home = FAMILIES.every((f) => { const a = orbitAt(f, Math.PI), b = orbitAt(f, 3 * Math.PI); return Math.hypot(a.x, a.y, a.z) < 1e-6 && Math.hypot(b.x, b.y, b.z) < 1e-6 })
  const p = visitPlan(12345, 1), q = visitPlan(12345, 2)
  const faces = p.font(0).name !== p.font(1).name || p.font(1).name !== p.font(2).name
  const varies = p.fam.id !== q.fam.id && new Set([1, 2, 3, 4, 5, 6, 7].map((n) => visitPlan(777, n).order)).size >= 5
  return !!(glyphs && home && faces && varies)
}
