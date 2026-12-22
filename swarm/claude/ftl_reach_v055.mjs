// Claude (support) • read-only: does a competent pilot reach the war between stars in v0.55?
// Plays headless campaigns with the pilot's own policy (tools/play.mjs v0.55: scan, weakness launch, research then
// armada, raise starbases, arm stratagems, warp once both sides hold FTL; formation = counter the intercept).
import * as g from '../../live/src/sim.js'
const N = +process.argv[2] || 2000
const STB = ['tug', 'picket', 'mirror', 'driver', 'ark', 'yard', 'gate']
function pilot(s) {
  const a = s.civs[0]
  if (a.tech >= 3 && a.focus !== 3) g.order(s, 'focus', 3)
  if (a.ore >= 70 && (a.bases || []).length < 4) { const k = STB.findIndex(id => g.baseOk(s, a, g.STARBASES.find(b => b.id === id))); if (k >= 0) g.order(s, 'base', g.STARBASES.findIndex(b => b.id === STB[k])) }
  if (a.ready <= s.t && !a.armed && a.ore >= 50) for (const id of ['sling', 'frag', 'dive', 'decoy', 'gatethrow']) { const k = g.STRATAGEMS.findIndex(x => x.id === id); if (g.stratOk(s, a, g.STRATAGEMS[k], 0)) { g.order(s, 'strat', k); break } }
  if (s.ftlWar && a.ftl && a.ships >= 4 && a.ore >= 20) { const c = s.neighbors.findIndex(nb => nb.garrison[0] && nb.garrison[1]); const k = c >= 0 ? c : s.neighbors.findIndex(nb => nb.control !== 0 && !nb.arrive[0].length); if (k >= 0) g.order(s, 'warp', k) }
  if (a.ready <= s.t && a.ore >= 20) g.order(s, 'launch', g.surveyed(s) ? s.civs[1].weak : 0)
}
function play(seed) {
  const s = g.create(seed); g.order(s, 'scan'); g.order(s, 'launch', s.civs[1].weak); g.order(s, 'focus', 1)
  let war = -1, tb = 0
  for (let j = 0; j < 220 && !s.result; j++) {
    if (s.ftlWar && war < 0) war = s.turn
    if (s.event?.kind === 'battle') { if (s.event.theatre >= 0) tb++; g.decide(s, s.event.seen >= 0 ? (s.event.seen + 1) % 3 : 1) }
    else if (s.event) g.decide(s, 0)
    pilot(s); g.advance(s, 50000)
  }
  return { seren: s.serendipity, war, end: s.turn, tb, win: s.result === 'Victory', held: s.civs[0].systems || 0 }
}
let rnd = 0x2545f491
const next = () => (rnd = Math.imul(rnd ^ rnd >>> 15, 0x2c1b3c6d) + 0x9e3779b9 >>> 0)
const all = Array.from({ length: N }, () => play(next()))
const hi = all.filter(r => r.seren >= .72), warred = all.filter(r => r.war >= 0)
const pct = (a, b) => (100 * a / Math.max(1, b)).toFixed(1) + '%'
console.log(JSON.stringify({
  campaigns: N,
  ftl_eligible_seren_ge_72: pct(hi.length, N),
  reach_war_all: pct(warred.length, N),
  reach_war_given_eligible: pct(hi.filter(r => r.war >= 0).length, hi.length),
  war_starts_cycle: +(warred.reduce((a, r) => a + r.war, 0) / Math.max(1, warred.length)).toFixed(1),
  war_lasts_cycles: +(warred.reduce((a, r) => a + r.end - r.war, 0) / Math.max(1, warred.length)).toFixed(1),
  theatre_battles_per_war: +(warred.reduce((a, r) => a + r.tb, 0) / Math.max(1, warred.length)).toFixed(2),
  systems_held_at_end: +(warred.reduce((a, r) => a + r.held, 0) / Math.max(1, warred.length)).toFixed(2),
  pilot_win_all: pct(all.filter(r => r.win).length, N),
  pilot_win_eligible: pct(hi.filter(r => r.win).length, hi.length),
  campaign_cycles_mean: +(all.reduce((a, r) => a + r.end, 0) / N).toFixed(1)
}, null, 1))
