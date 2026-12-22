// claude • v0.58 stray-comet statistics. The check.mjs steady pilot and idle pilot over N seeds, paired with the
// same seeds with strays switched off (s.flux = 0), so the difference is the strays alone.
// node swarm/claude/strays_stats_v058.mjs [N]
import * as g from '../../live/src/sim.js'
const N = +process.argv[2] || 2000
function steady(seed, strays) {
  const s = g.create(seed); if (!strays) s.flux = 0
  g.order(s, 'scan'); g.order(s, 'launch', s.civs[1].weak); g.order(s, 'focus', 1)
  g.advance(s, 50000)
  for (let j = 0; j < 400 && !s.result; j++) {
    if (s.event?.kind === 'battle') g.decide(s, s.event.seen >= 0 ? (s.event.seen + 1) % 3 : 1)
    else if (s.event?.kind === 'impact') g.decide(s, Math.max(0, s.event.draw.indexOf(1)))
    else if (s.event) g.decide(s, 0)
    if (s.civs[0].tech >= 3) g.order(s, 'focus', 3)
    g.advance(s, 50000)
  }
  return s
}
function idle(seed, strays) {
  const s = g.create(seed); if (!strays) s.flux = 0
  for (let j = 0; j < 600 && !s.result; j++) { if (s.event) g.decide(s, 0); else g.advance(s, 1e6) }
  return s
}
const tally = { sessions: 0, withStrike: 0, strikes: 0, kinds: {}, ext: 0, extEnd: 0, extWin: 0, extLoss: 0, highFlux: 0, highStrikes: 0, classed: 0, diverted: 0, unfinished: 0 }
let winOn = 0, winOff = 0, idleOn = 0, idleOff = 0
for (let i = 0; i < N; i++) {
  const seed = (i * 3421 + 7) >>> 0
  const a = steady(seed, true), b = steady(seed, false)
  if (!a.result || !b.result) tally.unfinished++
  winOn += a.result === 'Victory'; winOff += b.result === 'Victory'
  tally.sessions++
  const log = a.strayLog || []
  if (log.length) tally.withStrike++
  tally.strikes += log.length
  for (const x of log) { tally.kinds[x.kind] = (tally.kinds[x.kind] || 0) + 1; if (x.ext) tally.ext++; if (x.cls !== 'halley') tally.classed++ }
  if (a.lastStray?.diverted) tally.diverted++
  if (a.ending === 'extinction') { tally.extEnd++; if (a.result === 'Victory') tally.extWin++; else tally.extLoss++ }
  if (a.flux > 0.05) { tally.highFlux++; tally.highStrikes += log.length }
  const c = idle((i * 7703 + 11) >>> 0, true), d = idle((i * 7703 + 11) >>> 0, false)
  idleOn += c.result === 'Victory'; idleOff += d.result === 'Victory'
}
const pct = (x) => (100 * x / N).toFixed(1) + '%'
console.log(JSON.stringify(tally))
console.log(`steady win ${pct(winOn)} with strays vs ${pct(winOff)} without • idle ${pct(idleOn)} vs ${pct(idleOff)}`)
console.log(`sessions with a strike ${pct(tally.withStrike)} • strikes per session ${(tally.strikes / N).toFixed(3)} • extinction strikes ${tally.ext} • campaigns ended by extinction ${tally.extEnd} (${tally.extWin} rival, ${tally.extLoss} ours)`)
console.log(`flux > 5%: ${tally.highFlux} sessions, ${(tally.highStrikes / Math.max(1, tally.highFlux)).toFixed(2)} strikes each`)
