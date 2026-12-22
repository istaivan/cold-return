// Cold Return • live/src/strays.js • stray comets (v0.58, claude, Douglas 2026-12-21)
//
// Douglas: "the rare cases that accidental non-enemy comets still do damage to one or the other moons or planets, or
// either homeworld, with spectacular results that should have a cutscene. these would be super rare like 1% of the
// time. but a second variable should weirdly have rare sessions where it's in excess of 1% with exponential drop off
// but very rarely high amounts. like a specific solar system that has early formation high density of unplanned or un
// diverted comets that still strike other places or even colonies or starbases or facilities or factions in the game";
// "these unplanned comets should appear to seamlessly be the random extra comets that are for example presently plain
// white. but we should now rarely diversify their appearance as they will now carry the same real variations as the
// comets lobbed by the rival factions"; "take a comet that was minding its own business that was an auto-comet that
// belonged to neither faction, yet it already is part of the background animations, and give it SIGNIFICance. rarely
// its an extinction-level comet that splits a planet in half or is as bad as the dinosaurs extinction. in these cases
// it kills that faction and ends their session"; "you can still have plain white wanderers coexisting in the game in
// most sessions too".
//
// The model:
//   • s.wild: the wandering comets the chart draws (6 in a quiet system, up to 36 in a young one). Most are plain white
//     Halley-type comets; about one in ten carries a real class from the field guide (live/comet/catalog.js), with the
//     same look as a comet a faction throws.
//   • s.flux: the chance per cycle that one of them is on a strike course. 1% in most systems. In about 9% of systems
//     it is higher, with an exponential drop-off: about 5% of systems exceed 5%, 2% exceed 10%, 1 in 200 exceeds 20%,
//     capped at 60%. The cause is named (a young system still in its heavy bombardment, a comet shower from a passing
//     star, a migrating giant, a shattered dwarf, a wide companion star).
//   • A stray is spotted, falls for some years and strikes: a moon, a planet, either homeworld, a colony, a starbase,
//     the close-orbit defences, the ore mines, a fleet at home, or a garrison or world under another sun. The owner of
//     the target may divert it (gravity tugs, PD, the mirror array); a diverted stray sometimes strikes a neutral moon or
//     world instead. Each strike has a cutscene (live/stray/view.js, or the ground-zero scene for a homeworld or colony).
//   • About 3% of strikes are extinction-level (15% for a giant comet): a planet split in half, or an impact as bad as
//     the one that ended the dinosaurs. On a homeworld it ends that faction and the campaign; exile cannot save it.
// Every decision is hashed from the seed, the cycle and the stray's number, so campaigns with no strike replay exactly
// as before and the campaign dice are never touched.
import { classFor, byId } from '../comet/catalog.js'
import { GIANTS } from './strategy.js'   // the game's own giant classes (Gas, IceGiant, Ringed, HotJupiter)

export const BASE_FLUX = 0.01, EXCESS_SHARE = 0.09, EXCESS_SCALE = 0.065, FLUX_CAP = 0.6
export const CLASSED = 0.1, EXTINCTION = 0.03

const h = (seed, salt, n = 0) => {
  let x = Math.imul(((seed >>> 0) ^ salt) >>> 0, 0x9e3779b1) >>> 0
  x = (x ^ Math.imul(n + 1, 0x85ebca6b)) >>> 0
  x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d) >>> 0
  x = Math.imul(x ^ (x >>> 12), 0x297a2d39) >>> 0
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296
}

export const CAUSES = {
  young: ['A young system', 'The cloud is still falling inward: this system is in its heavy bombardment, as ours was four billion years ago.'],
  shower: ['A comet shower', 'A passing star stirred the outer cloud. Its comets are still arriving.'],
  migration: ['A migrating giant', 'A giant planet is moving outward, scattering the icy belt across the inner system.'],
  breakup: ['A shattered dwarf', 'A dwarf planet broke apart long ago, and its fragments still cross the inner orbits.'],
  companion: ['A wide companion', 'A distant companion star passes through the cloud and shakes comets loose.'],
}

/** The per-session flux: 1% in most systems, an exponential tail in about 9%. */
export function fluxFor(seed, stars = 1) {
  if (h(seed, 0xf10c) >= EXCESS_SHARE) return { flux: BASE_FLUX, cause: null }
  const v = Math.max(1e-12, h(seed, 0xf10d))
  const flux = Math.min(FLUX_CAP, BASE_FLUX - Math.log(v) * EXCESS_SCALE)
  const c = h(seed, 0xf10e)
  const cause = flux >= 0.15 || c < 0.4 ? 'young' : c < 0.65 ? 'shower' : c < 0.8 ? 'migration' : c < 0.9 || stars < 2 ? 'breakup' : 'companion'
  return { flux: +flux.toFixed(4), cause }
}

function wanderer(seed, id) {
  const plain = h(seed, 0x3a1d, id) >= CLASSED
  return { id, cls: plain ? 'halley' : classFor((seed ^ 0x57a7) >>> 0, id), plain }
}

/** Set up the strays of a campaign (also called lazily for a save made before v0.58). */
export function initStrays(s) {
  const { flux, cause } = fluxFor(s.seed, (s.stars || []).length)
  s.flux = flux; s.fluxCause = cause
  const n = 6 + Math.min(30, Math.round((flux - BASE_FLUX) * 100))
  s.wild = Array.from({ length: n }, (_, k) => wanderer(s.seed, k))
  s.wildNext = n; s.strays = s.strays || []; s.strayCount = s.strayCount || 0; s.strayLog = s.strayLog || []
  return s
}

export function fluxText(s) {
  if (s.flux === undefined) initStrays(s)
  const pct = (s.flux * 100).toFixed(s.flux < 0.1 ? 1 : 0) + '%'
  if (!s.fluxCause) return 'Stray comets • ' + pct + ' a cycle, as in most systems.'
  const [label, why] = CAUSES[s.fluxCause]
  return 'Stray comets • ' + pct + ' a cycle • ' + label + '. ' + why
}

const isGiant = (kind) => GIANTS.has(kind)   // v0.58 rehearsal fix: one definition for the sim and the cutscene
const bodyName = (p) => p?.name || 'a nameless world'
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV']

// Everything a stray could hit right now, with a weight for each (gas giants focus comets, as Jupiter does).
export function targets(s) {
  const T = []
  s.planets.forEach((p, j) => {
    const home = p.side === 0 || p.side === 1, col = p.colony === 0 || p.colony === 1
    T.push({ kind: home ? 'home' : col ? 'colony' : 'planet', planet: j, side: home ? p.side : col ? p.colony : -1, w: 1 + (isGiant(p.kind) ? 0.6 : 0) + (col ? 0.2 : 0) })
    if (p.moons > 0) T.push({ kind: 'moon', planet: j, side: -1, w: Math.min(0.9, p.moons * 0.07) })
  })
  s.civs.forEach((c, i) => {
    for (const b of c.bases || []) T.push({ kind: 'base', side: i, base: b, w: 0.22 })
    if (c.pd > 0) T.push({ kind: 'pd', side: i, w: 0.12 * Math.min(5, c.pd) })
    if (c.mines > 0) T.push({ kind: 'mines', side: i, w: 0.1 * Math.min(6, c.mines) })
    if (c.ships > 0) T.push({ kind: 'fleet', side: i, w: Math.min(0.45, c.ships * 0.025) })
  })
  if (s.ftlUnlocked) (s.neighbors || []).forEach((nb, k) => {
    const [g0, g1] = nb.garrison || [0, 0]
    T.push({ kind: g0 || g1 ? 'garrison' : 'system', sys: k, side: g0 && g1 ? 2 : g0 ? 0 : g1 ? 1 : nb.control ?? -1, w: 0.35 })
  })
  return T
}

function pickTarget(s, u, filter = () => true) {
  const T = targets(s).filter(filter), sum = T.reduce((a, t) => a + t.w, 0)
  let x = u * sum
  for (const t of T) if ((x -= t.w) < 0) return t
  return T[T.length - 1] || null
}

/** Each cycle: maybe one of the wanderers turns inward. */
export function strayCycle(s, tell) {
  if (s.flux === undefined) initStrays(s)
  if (h(s.seed, 0x5700, s.turn) >= s.flux) return null
  const n = ++s.strayCount, idx = Math.floor(h(s.seed, 0x5701, n) * s.wild.length), w = s.wild[idx]
  const tg = pickTarget(s, h(s.seed, 0x5702, n))
  if (!tg) return null
  const cls = byId(w.cls), mul = w.cls === 'giant' ? 5 : w.cls === 'interstellar' ? 2 : w.cls === 'oort' ? 1.5 : 1
  const lead = Math.max(2, Math.round(s.step * (0.3 + 0.4 * h(s.seed, 0x5703, n))))
  const st = { n, wid: w.id, slot: idx, cls: w.cls, plain: w.plain, spotted: s.t, end: s.t + lead, target: tg,
    extinction: h(s.seed, 0x5704, n) < EXTINCTION * mul }
  // the comet leaves the background: a new wanderer takes its place on the chart
  s.wild[idx] = wanderer(s.seed, s.wildNext++)
  s.strays.push(st)
  tell(s, 'A stray comet has left the outer cloud: ' + (w.plain ? 'a plain long-period comet' : (/^[aeiou]/i.test(cls.name) ? 'an ' : 'a ') + cls.name) + ', not of anyone\'s making, falling toward ' + describe(s, tg) + ' (year ' + st.end + ').')
  return st
}

export function describe(s, t) {
  const p = s.planets[t.planet], civ = (i) => s.civs[i]?.name || 'a world'
  switch (t.kind) {
    case 'home': return civ(t.side) + ', the ' + (t.side ? 'rival world' : 'homeworld')
    case 'colony': return civ(t.side) + '\'s colony on ' + bodyName(p)
    case 'planet': return bodyName(p)
    case 'moon': return 'a moon of ' + bodyName(p)
    case 'base': return civ(t.side) + '\'s starbase'
    case 'pd': return civ(t.side) + '\'s close-orbit defences'
    case 'mines': return civ(t.side) + '\'s ore mines'
    case 'fleet': return civ(t.side) + '\'s fleet at anchor'
    case 'garrison': return 'the garrison at ' + (s.neighbors[t.sys]?.name || 'a far sun')
    case 'system': return 'a world of ' + (s.neighbors[t.sys]?.name || 'a far sun')
  }
  return 'the inner system'
}

/** "Aena's tugs pushed it away from their own world" (the take showed "after Aena nudged it off Aena, the rival world"). */
export function divertedPhrase(s, d) {
  const c = s.civs[d.by]?.name || 'They'
  const was = d.was.startsWith(c + ',') ? 'their own world' : d.was.startsWith(c + "'s ") ? 'their ' + d.was.slice(c.length + 3) : d.was
  return c + "'s tugs pushed it away from " + was
}

const owners = (t) => (t.side === 2 ? [0, 1] : t.side === 0 || t.side === 1 ? [t.side] : [])

function divertChance(c, ext) {
  let p = (c.tech >= 1 ? 0.16 : 0) + 0.05 * Math.min(4, c.pd || 0) + ((c.bases || []).includes('mirror') ? 0.1 : 0) + (c.deflections ? 0.06 : 0)
  if (ext) p *= 0.5
  return Math.min(0.5, p)
}

/**
 * The stray arrives. Returns the event to show (or null when it was diverted into empty space).
 * helpers: { tell, strikeExile, colonySites } from sim.js (no circular import).
 */
export function strayImpact(s, st, helpers) {
  const { tell, strikeExile } = helpers
  s.strays.splice(s.strays.indexOf(st), 1)
  if (s.result) return null
  let t = st.target, diverted = null
  // targets may have changed while it fell: a colony abandoned, a fleet away, a base lost
  if (!stillThere(s, t)) t = st.target = { ...pickTarget(s, h(s.seed, 0x5705, st.n), (x) => x.side < 0 || x.kind === 'planet' || x.kind === 'moon') }
  for (const i of owners(t)) {
    if (h(s.seed, 0x5706 + i, st.n) < divertChance(s.civs[i], st.extinction)) {
      diverted = { by: i, was: describe(s, t) }
      if (h(s.seed, 0x5707, st.n) < 0.35) {
        t = st.target = { ...pickTarget(s, h(s.seed, 0x5708, st.n), (x) => x.kind === 'moon' || x.kind === 'planet') }
        break
      }
      tell(s, s.civs[i].name + '\'s tugs nudged the stray comet aside. It sails past ' + diverted.was + ' and out into the dark.')
      s.lastStray = { ...st, diverted, missed: true, t: s.t }
      // v0.59: a stray nudged off a homeworld passes close enough to seize (live/src/fortune.js)
      if (t.kind === 'home' && helpers.graze) return helpers.graze(i, { cls: st.cls, plain: st.plain, type: 0, force: 2, source: 'stray' })
      return null
    }
  }
  if (!t || !t.kind) return null   // nothing left to strike (never expected: the planets are always there)
  const cls = byId(st.cls), u = h(s.seed, 0x5709, st.n), ext = st.extinction
  // v0.59: a stray aimed at a homeworld sometimes misses by a whisker instead
  if (t.kind === 'home' && !ext && helpers.graze && h(s.seed, 0x570b, st.n) < 0.3) {
    tell(s, 'Stray comet • ' + (st.plain ? 'A plain long-period comet' : cls.name) + ' missed ' + describe(s, t) + ' by a whisker.')
    s.lastStray = { ...st, missed: true, t: s.t }
    return helpers.graze(t.side, { cls: st.cls, plain: st.plain, type: 0, force: 2, source: 'stray' })
  }
  const res = { kind: t.kind, where: describe(s, t), side: t.side, ext, lines: [], diverted }
  const kick = (st.cls === 'giant' ? 14 : 0) + (st.cls === 'kreutz' || st.cls === 'megaburst' ? 4 : 0) + (st.cls === 'damocloid' || st.cls === 'dark' || st.cls === 'rock' ? 3 : 0)
  const civ = (i) => s.civs[i]
  if (t.kind === 'home') {
    const c = civ(t.side), p = s.planets[t.planet]
    if (ext) {
      res.ending = t.side ? (u < 0.7 ? 'chicxulub' : 'split') : (u < 0.55 ? 'split' : 'chicxulub')
      c.extinct = { kind: res.ending, t: s.t, cls: st.cls }; c.hp = 0; c.exile = null
      if (p) p.scar = res.ending
      res.lines.push(res.ending === 'split'
        ? c.name + ' has split in half. The two halves drift apart, molten at the core. Nothing on its surface survived.'
        : c.name + ' is wrapped in fire. The ejecta rained down across the whole world, and the dust has turned day to night. It is an extinction, as bad as the one that ended the dinosaurs.')
    } else {
      let hit = Math.round(12 + 18 * u + kick)
      if (st.cls === 'fragment') hit = Math.round(hit * 1.3)
      if (st.cls === 'oumuamua') hit = 6
      res.hit = hit
      if (c.exile) strikeExile(s, c, t.side, hit); else c.hp = Math.max(0, c.hp - hit)
      res.lines.push(c.name + ' took ' + hit + ' damage from a comet nobody sent.')
    }
  } else if (t.kind === 'colony') {
    const c = civ(t.side), p = s.planets[t.planet], before = p.pop || 0
    const loss = ext ? before : before * (0.35 + 0.5 * u)
    p.pop = +Math.max(0, before - loss).toFixed(3)
    res.loss = +loss.toFixed(2)
    if (p.pop < 0.02 || ext) { delete p.colony; delete p.pop; c.colonies = Math.max(0, (c.colonies || 0) - 1); res.lost = true }
    c.colPop = +helpers.colonySites(s, t.side).reduce((a, q) => a + (q.pop || 0), 0).toFixed(2)
    res.lines.push(res.lost ? 'The colony on ' + bodyName(p) + ' is gone.' : 'The colony on ' + bodyName(p) + ' lost ' + res.loss.toFixed(2) + ' B people and endures.')
    if (ext && p) p.scar = 'split'
  } else if (t.kind === 'base') {
    const c = civ(t.side), lost = ext ? [...c.bases] : [t.base]
    c.bases = (c.bases || []).filter((b) => !lost.includes(b)); res.bases = lost
    res.lines.push(lost.length > 1 ? 'Every starbase ' + c.name + ' had is wreckage.' : c.name + ' lost a starbase.')
  } else if (t.kind === 'pd') {
    const c = civ(t.side), lost = ext ? c.pd : 1
    c.pd = Math.max(0, (c.pd || 0) - lost); res.pd = lost
    res.lines.push(c.name + ' lost ' + lost + ' close-orbit defence platform' + (lost > 1 ? 's' : '') + '.')
  } else if (t.kind === 'mines') {
    const c = civ(t.side), lost = ext ? c.mines : Math.min(c.mines, 1 + (u < 0.3 ? 1 : 0))
    c.mines -= lost; res.mines = lost
    res.lines.push(c.name + ' lost ' + lost + ' mining outpost' + (lost > 1 ? 's' : '') + ' in the belt.')
  } else if (t.kind === 'fleet') {
    const c = civ(t.side), lost = ext ? c.ships : Math.min(c.ships, Math.max(1, Math.round(c.ships * (0.15 + 0.25 * u))))
    c.ships -= lost; res.ships = lost
    res.lines.push(lost + (lost === 1 ? ' ship' : ' ships') + ' of ' + c.name + '\'s fleet ' + (lost === 1 ? 'was' : 'were') + ' caught in the debris.')
  } else if (t.kind === 'garrison') {
    const nb = s.neighbors[t.sys]
    res.garrison = nb.garrison.map((g) => (ext ? g : Math.ceil(g * (0.3 + 0.4 * u))))
    nb.garrison = nb.garrison.map((g, i) => g - res.garrison[i])
    nb.contested = nb.garrison[0] > 0 && nb.garrison[1] > 0
    res.system = nb.name
    res.lines.push('Debris swept the garrison at ' + nb.name + ': ' + res.garrison.map((g, i) => g ? g + ' ' + (i ? 'rival' : 'of ours') : '').filter(Boolean).join(', ') + ' lost.')
  } else if (t.kind === 'system') {
    const nb = s.neighbors[t.sys]
    res.system = nb.name
    if (u < 0.4) { nb.yield = (nb.yield || 0) + 1; res.lines.push('The impact exposed rich ore at ' + nb.name + ' (+1 yield).') }
    else res.lines.push('A world of ' + nb.name + ' wears a new crater.')
  } else if (t.kind === 'moon') {
    const p = s.planets[t.planet]
    res.moon = ROMAN[Math.floor(u * Math.max(1, Math.min(15, p.moons)))] || 'I'
    if (ext || u < 0.18) { p.moons = Math.max(0, p.moons - 1); p.ringed = (p.ringed || 0) + 1; res.shattered = true; res.lines.push('Moon ' + res.moon + ' of ' + bodyName(p) + ' shattered. ' + bodyName(p) + ' has a new ring.') }
    else res.lines.push('Moon ' + res.moon + ' of ' + bodyName(p) + ' wears a new crater, bright with fresh ice.')
  } else {
    const p = s.planets[t.planet]
    res.giant = isGiant(p.kind)
    if (ext) { p.scar = res.giant ? 'scar' : 'split'; res.lines.push(res.giant ? bodyName(p) + ' bears a dark scar wider than a world.' : bodyName(p) + ' has split in half.') }
    else res.lines.push(res.giant ? 'Dark scars bloom in the cloud tops of ' + bodyName(p) + ', as Shoemaker–Levy 9 left on Jupiter.' : bodyName(p) + ' wears a new crater basin.')
  }
  if (!ext && (t.kind === 'planet' || t.kind === 'moon') && h(s.seed, 0x570a, st.n) < 0.2) {
    for (const c of s.civs) c.ore = Math.min(160, c.ore + 5)
    res.windfall = 5; res.lines.push('Ejecta seeded the belt with ore (+5 to both worlds).')
  }
  const ev = { kind: 'stray', st, res, cls: st.cls, target: t, t: s.t }
  s.lastStray = { ...st, res, t: s.t }
  s.strayLog = [...(s.strayLog || []), { t: s.t, n: st.n, cls: st.cls, kind: t.kind, side: t.side, ext, where: res.where }].slice(-12)
  tell(s, (ext ? 'EXTINCTION-LEVEL STRAY • ' : 'Stray comet • ') + (st.plain ? 'A plain long-period comet' : cls.name) + ' struck ' + res.where + (diverted ? ', after ' + divertedPhrase(s, diverted) : '') + '. ' + res.lines.join(' '))
  return ev
}

function stillThere(s, t) {
  const p = s.planets[t.planet], c = s.civs[t.side]
  switch (t.kind) {
    case 'colony': return p && p.colony === t.side
    case 'base': return c && (c.bases || []).includes(t.base)
    case 'pd': return c && c.pd > 0
    case 'mines': return c && c.mines > 0
    case 'fleet': return c && c.ships > 0
    case 'garrison': { const nb = s.neighbors[t.sys]; return nb && nb.garrison[0] + nb.garrison[1] > 0 }
  }
  return true
}

/** Distribution facts for the self-check and the docs (no campaign needed). */
export function fluxStats(N = 20000) {
  let over1 = 0, over5 = 0, over10 = 0, over20 = 0, max = 0
  for (let i = 0; i < N; i++) { const f = fluxFor(i * 2654435761 >>> 0).flux; if (f > BASE_FLUX) over1++; if (f > 0.05) over5++; if (f > 0.1) over10++; if (f > 0.2) over20++; max = Math.max(max, f) }
  return { over1: over1 / N, over5: over5 / N, over10: over10 / N, over20: over20 / N, max }
}

export function selfCheck() {
  const st = fluxStats(4000)
  const s = initStrays({ seed: 1234, stars: [{}], planets: [], civs: [], neighbors: [] })
  return !!(st.over1 > 0.06 && st.over1 < 0.12 && st.over10 < st.over5 && st.max <= FLUX_CAP && s.wild.length >= 6 && s.wild.some((w) => w.plain))
}
