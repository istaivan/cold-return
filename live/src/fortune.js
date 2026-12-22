// Cold Return • live/src/fortune.js • reversals of fortune and sixteen fortunes (v0.59, claude, Douglas 2026-12-21)
//
// Douglas: "complex reversals of fortune: if a comet barely misses the homeworld including unannounced ones that are
// random, let the player be able to seize on that and divert that comet with no ore cost or at least really cheap cost
// but sometimes zero"; "think of any other fun events similar to this like sixteen more of them and implement them all,
// especially for players that are down on their luck like rich troves that they can heal their points back with and
// such, just not that likely but sometimes a save for a dying planet".
//
// REVERSALS. A comet that misses a homeworld narrowly (a thrown comet that misses, one knocked aside by a deflection, a
// stray that grazes past or is nudged away, or one nobody announced) passes within a few thousand kilometres. The
// side it missed may seize it and send it at the other: free when the miss was a whisker, otherwise 2 to 8 ore. A
// seized comet keeps the payload it carried, gains force from the slingshot and arrives sooner. It can miss in turn,
// and be seized back (up to three reversals; each adds force).
// FORTUNES. Sixteen events, each cycle, for either side. Their chance rises for whoever is behind, and a few only
// come to a dying world (below a quarter of its hull). The rival gets them too, so luck can turn both ways.
// Every choice is hashed from the seed and cycle: campaigns where nothing happens replay as before.
import { byId } from '../comet/catalog.js'

const h = (seed, salt, n = 0) => {
  let x = Math.imul(((seed >>> 0) ^ salt) >>> 0, 0x9e3779b1) >>> 0
  x = (x ^ Math.imul(n + 1, 0x85ebca6b)) >>> 0
  x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d) >>> 0
  x = Math.imul(x ^ (x >>> 12), 0x297a2d39) >>> 0
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296
}
export const MAX_REVERSALS = 3

/** How likely a thrown comet is to miss a homeworld narrowly. */
export function missChance(s, f) {
  if (f.kind === 'missile') return 0
  return Math.min(0.4, 0.05 + (s.polar ? 0.03 : 0) + (f.fractured ? 0.2 : 0) + (f.reversal ? 0.05 * f.reversal : 0))
}

/** A near miss at side `side`'s homeworld. source: 'rival' | 'ours' | 'stray' | 'deflected' | 'unannounced'. */
export function makeGraze(s, side, { cls = 'halley', type = 0, force = 0, source = 'stray', reversals = 0, plain = false } = {}) {
  s.grazes = (s.grazes || 0) + 1
  const n = s.grazes, u = h(s.seed, 0x6a2e, n)
  const km = Math.round(300 + u * u * 9000)   // most misses are close; a few skim the atmosphere
  const free = km < 2500 || h(s.seed, 0x6a2f, n) < 0.3
  return { n, side, cls, type, force, source, reversals, plain, km, free, cost: free ? 0 : 2 + Math.floor(h(s.seed, 0x6a30, n) * 7), t: s.t }
}

/** Seize (or let pass). Returns true when a new flight was launched at the other side. */
export function resolveGraze(s, g, seize, { tell, transitYears }) {
  const c = s.civs[g.side], foe = s.civs[1 - g.side]
  s.lastGraze = { ...g, seized: false }
  if (!seize) { tell(s, c.name + ' watched the comet sail past and let it go.'); return false }
  if (g.reversals >= MAX_REVERSALS) { tell(s, 'The comet has been turned too many times; it tumbles out of reach.'); return false }
  if (c.ore < g.cost) { tell(s, c.name + ' could not afford the tug burn (' + g.cost + ' ore) and the comet slipped away.'); return false }
  c.ore -= g.cost
  const r = g.reversals + 1
  const dur = Math.max(4, Math.round(transitYears(s, g.side) * (0.55 - 0.05 * r)))
  const f = { side: g.side, kind: 'comet', type: g.type, start: s.t, end: s.t + dur, tilt: (h(s.seed, 0x6a31, g.n) * 80) - 40,
    force: g.force + 3 + 2 * r, cls: g.cls, reversal: r, seized: g.source, ...(g.side ? {} : { near: s.t + dur - 1 }) }
  s.flight.push(f)
  s.reversals = (s.reversals || 0) + 1
  s.lastGraze = { ...g, seized: true, eta: f.end }
  tell(s, (r > 1 ? (['', '', 'Second', 'Third'][r] || 'Another') + ' reversal! ' : 'Reversal of fortune! ') + c.name + ' seized ' +
    (g.source === 'rival' || g.source === 'ours' ? 'the comet ' + foe.name + ' threw' : g.source === 'deflected' ? 'the comet it had knocked aside' : 'a passing stray') +
    ' and slung it back at ' + foe.name + (g.cost ? ' for ' + g.cost + ' ore' : ' at no cost') + ' • ETA ' + f.end)
  return true
}

/** The rival decides for itself. */
export function aiGraze(s, g, helpers) {
  const c = s.civs[g.side]
  const want = g.reversals < MAX_REVERSALS && c.ore >= g.cost && h(s.seed, 0x6a32, g.n) < (g.free ? 0.9 : 0.7)
  return resolveGraze(s, g, want, helpers)
}

/** A near miss nobody announced: a wanderer from the chart skims a homeworld without warning. */
export function unannounced(s) {
  const p = 0.012 + (s.flux || 0.01) * 0.6
  if (h(s.seed, 0x6a33, s.turn) >= p) return null
  const side = h(s.seed, 0x6a34, s.turn) < 0.5 ? 0 : 1, w = (s.wild || [])[Math.floor(h(s.seed, 0x6a35, s.turn) * Math.max(1, (s.wild || []).length))]
  return makeGraze(s, side, { cls: w ? w.cls : 'halley', plain: w ? w.plain : true, type: 0, force: 2, source: 'unannounced' })
}

// ── Sixteen fortunes ─────────────────────────────────────────────────────────────────────────────────────────
const heal = (c, n) => { const was = c.hp; c.hp = Math.min(c.max, c.hp + n); return c.hp - was }
export const FORTUNES = [
  { id: 'trove', name: 'The ice trove', weight: 3, apply(s, c) { const ore = 30 + Math.round(h(s.seed, 0x7a01, s.turn) * 30), hp = heal(c, 15 + Math.round(h(s.seed, 0x7a02, s.turn) * 15)); c.ore = Math.min(160, c.ore + ore); return `Prospectors cracked a comet core in the belt that was nearly pure water ice: +${ore} ore, and the reservoirs restore ${hp} hull.` } },
  { id: 'ocean', name: 'A hidden ocean', weight: 2, apply(s, c) { const hp = heal(c, Math.round((c.max - c.hp) * 0.25)); return `Sounding found a buried ocean beneath the capital. Its warmth restores ${hp} hull.` } },
  { id: 'vault', name: 'The ancient vault', weight: 2, apply(s, c) { c.xp += 3; c.scans++; return 'Miners broke into a vault left by a vanished people: their star charts are a technology level in all but name, and a scan.' } },
  { id: 'refugees', name: 'A refugee fleet', weight: 2, apply(s, c) { const n = 4 + Math.floor(h(s.seed, 0x7a03, s.turn) * 5); c.ships += n; return `A fleet fleeing some other war reached us and asked to serve: +${n} ships.` } },
  { id: 'greenhouse', name: 'The long thaw', weight: 2, apply(s, c) { const hp = heal(c, 20 + Math.round(h(s.seed, 0x7a04, s.turn) * 20)); return `The volcanic winter broke at last. Fields return, and so do ${hp} hull.` } },
  { id: 'shatter', name: 'Their comet falls apart', weight: 2, when: (s, i) => s.flight.some((f) => f.side !== i && f.kind === 'comet'),
    apply(s, c, i) { const f = s.flight.filter((x) => x.side !== i && x.kind === 'comet').sort((a, b) => a.end - b.end)[0]; s.flight.splice(s.flight.indexOf(f), 1); return 'The comet aimed at us came apart on its own, like Shoemaker-Levy 9 at Jupiter. Its pieces will make a meteor shower and nothing worse.' } },
  { id: 'flare', name: 'A solar storm', weight: 2, apply(s, c, i) { const foe = s.civs[1 - i]; foe.pd = Math.max(0, (foe.pd || 0) - 1); foe.shield = Math.max(0, foe.shield - 1); return `A flare from the star burned out ${foe.name}'s close-orbit defences: −1 PD and −1 shield for them.` } },
  { id: 'defectors', name: 'A squadron defects', weight: 2, when: (s, i) => s.civs[1 - i].ships >= 3,
    apply(s, c, i) { const foe = s.civs[1 - i], n = Math.min(foe.ships, 2 + Math.floor(h(s.seed, 0x7a05, s.turn) * 3)); foe.ships -= n; c.ships += n; return `${n} of ${foe.name}'s ships changed sides in the night.` } },
  { id: 'mirror', name: 'The mirror moon', weight: 2, apply(s, c) { c.shield = Math.min(5, c.shield + 2); return 'An old mirror on our moon still worked; turned to the sky, it lends us two shields.' } },
  { id: 'delay', name: 'A gravity wave', weight: 2, when: (s, i) => s.flight.some((f) => f.side !== i),
    apply(s, c, i) { const f = s.flight.filter((x) => x.side !== i).sort((a, b) => a.end - b.end)[0], d = 15 + Math.floor(h(s.seed, 0x7a06, s.turn) * 25); f.end += d; if (f.near) f.near += d; return `A passing giant's pull slowed the comet coming for us: it arrives ${d} years late.` } },
  { id: 'alignment', name: 'A lucky alignment', weight: 2, apply(s, c) { c.ready = Math.min(c.ready, s.t); c.power += 2; return 'The planets lined up for us: the launcher is ready now, and every comet hits a little harder (+2 force).' } },
  { id: 'cure', name: 'The seed vault', weight: 1, when: (s, i) => (s.civs[i].phage || 0) > 0,
    apply(s, c) { c.phage = 0; c.phageTraits = []; c.max += 8; heal(c, 8); return 'A frozen seed vault held our life as it was before the phage. The mutations recede (+8 hull, +8 maximum).' } },
  { id: 'platinum', name: 'Platinum in the belt', weight: 2, apply(s, c) { c.mines++; return 'A mining crew struck a platinum vein; it pays for a new outpost on its own.' } },
  { id: 'plenty', name: 'The comet of plenty', weight: 2, apply(s, c) { const hp = heal(c, 30); c.popB = +(c.popB + 0.3).toFixed(1); return `A gentle comet broke up high over the capital and rained organics: +${hp} hull and 0.3 B more people.` } },
  { id: 'envoy', name: 'An envoy of truce', weight: 1, when: (s) => !(s.truceUntil > s.t),
    apply(s, c) { s.truceUntil = s.t + s.step * 2; return 'The rival sent an envoy. For two cycles no one may launch: time to breathe and rebuild.' } },
  { id: 'miracle', name: 'The ice holds', weight: 6, when: (s, i) => { const c = s.civs[i]; return c.hp > 0 && c.hp < c.max * 0.15 && !c.miracle },
    apply(s, c) { c.miracle = 1; const hp = heal(c, Math.round(c.max * 0.35) - c.hp); return `The ice beneath the capital held when nothing else did. Engineers seal the deep shelters: the world is restored to ${c.hp} hull (+${hp}). It will not happen twice.` } },
]

/** Each cycle, maybe one fortune for side i. Returns { id, name, line } or null. */
export function fortuneCycle(s, i) {
  const c = s.civs[i], foe = s.civs[1 - i]
  if (c.hp <= 0 || c.exile || c.extinct) return null
  const lag = Math.max(0, foe.hp / foe.max - c.hp / c.max), dying = c.hp < c.max * 0.25
  const p = Math.min(0.22, 0.022 + 0.16 * lag + (dying ? 0.06 : 0))
  if (h(s.seed, 0x7b00 + i, s.turn) >= p) return null
  const pool = FORTUNES.filter((x) => !x.when || x.when(s, i)).map((x) => ({ x, w: x.weight * (x.id === 'miracle' ? (dying ? 1 : 0) : 1) * (dying && ['trove', 'ocean', 'greenhouse', 'plenty'].includes(x.id) ? 2 : 1) })).filter((y) => y.w > 0)
  let r = h(s.seed, 0x7b10 + i, s.turn) * pool.reduce((a, y) => a + y.w, 0)
  const pick = pool.find((y) => (r -= y.w) < 0)?.x || pool[pool.length - 1]?.x
  if (!pick) return null
  const line = pick.apply(s, c, i)
  s.fortunes = (s.fortunes || 0) + 1
  const ev = { id: pick.id, name: pick.name, line, side: i, t: s.t }
  s.lastFortune = ev
  return ev
}

export function selfCheck() {
  const s = { seed: 7, turn: 3, t: 100, step: 60, flux: 0.01, flight: [], civs: [{ name: 'A', hp: 10, max: 200, ore: 0, xp: 0, scans: 0, ships: 0, shield: 0, pd: 0, power: 0, mines: 0, popB: 1, ready: 0 }, { name: 'B', hp: 200, max: 200, ore: 0, xp: 0, scans: 0, ships: 9, shield: 1, pd: 1, power: 0, mines: 0, popB: 1, ready: 0 }] }
  const g = makeGraze(s, 0, { type: 2, force: 4, source: 'rival' })
  const ok = resolveGraze(s, g, true, { tell: () => {}, transitYears: () => 100 })
  return FORTUNES.length === 16 && ok && s.flight[0].reversal === 1 && s.flight[0].type === 2 && FORTUNES.find((f) => f.id === 'miracle').when(s, 0)
}
