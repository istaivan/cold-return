// Cold Return • live/src/settings.js (v0.56, claude)
// Everything the game lets a player switch off can be switched back on here (Douglas, 2026-12-21: a v0.55 session
// showed no War Council parades because "Skip future councils" from an earlier version had silenced every later one,
// and nothing in the game could undo it). Stored in localStorage 'cold.settings'. The old v0.52–v0.55 flag
// 'cold.council' is no longer read: councils come back on once, with a notice saying how to turn them off again.
const KEY = 'cold.settings'
export const DEFAULTS = {
  councils: true,        // War Council parades and speeches when a comet is launched
  rivalCouncils: true,   // the rival's intercepted broadcasts (when we hold intel)
  countdown: 'mixed',    // mixed | classic | hybrid | holo
  karaoke: true,         // subtitles light each word as it is spoken (predictive prosody)
  approaches: true,      // our comets pause one year out to show whether they woke
  rechargePause: true,   // at 1× and 10× the clock pauses when the launcher recharges
  arrivals:true,arrivalStyle:'mixed',
  battleVoice: true,     // captains, commanders and literary voice-overs in fleet battles (and the crew at a stray strike)
  strays: true,          // v0.58: stray comet cutscenes (the strikes happen either way; off, they are reported in the log)
  fortunes: true,        // v0.59: fortune cards (the fortunes happen either way; off, they are reported in a notice)
  speechStyle: 'mixed', battleStyle: 'mixed', impactStyle: 'mixed', shockStyle: 'mixed',   // live/src/looks.js
}
export const ROWS = [
  ['councils', 'War Councils', 'Parades and the leader\'s address each time a comet is launched'],
  ['rivalCouncils', 'Intercepted broadcasts', 'The rival\'s own council, when our scans hold intel'],
  ['countdown', 'Countdown style', 'Mixed changes per launch: classic console numerals, a hybrid of the 3D bridge with big digits, or the 3D holo ring'],
  ['karaoke', 'Spoken-word subtitles', 'Light each word as it is spoken, with stress and climax marked'],
  ['approaches', 'Final approach pauses', 'Our comets stop one year out so we can see whether they woke'],
  ['rechargePause', 'Recharge pause', 'At 1× and 10× the clock stops when the launcher is ready again'],
  ['arrivals','Shipboard addresses','Assembly and command hologram before each fleet decision'],
  ['fortunes','Fortune cards','Troves, refugee fleets, solar storms and rare saves for a dying world: show each as a card, or only as a notice'],
  ['strays','Stray comet cutscenes','A comet that belonged to no one strikes a moon, a world, a base or a fleet: watch it, or read it in the log'],
  ['battleVoice', 'Battle voice-overs', 'Captains, starbase commanders and literary lines in fleet battles'],
]
export const COUNTDOWNS = ['mixed', 'classic', 'hybrid', 'holo']
export const COUNTDOWN_LABEL = { mixed: 'Mixed', classic: 'Classic numerals', hybrid: '3D + numerals', holo: '3D holo ring' }
let cur = null, migratedNotice = ''
function load() {
  let o = {}
  try { o = JSON.parse(localStorage.getItem(KEY) || '{}') || {} } catch { o = {} }
  cur = { ...DEFAULTS, ...o }
  try {
    if (!o.migrated056) {
      if (localStorage.getItem('cold.council') === 'off') migratedNotice = 'War Councils are back on. "Skip future councils" in an earlier version had switched them off for every later session. Turn them off or on in ⚙ Settings.'
      cur.migrated056 = true
      localStorage.setItem(KEY, JSON.stringify(cur))
    }
  } catch {}
}
export function get(k) { if (!cur) load(); return k in cur ? cur[k] : DEFAULTS[k] }
export function set(k, v) {
  if (!cur) load()
  cur[k] = v
  try { localStorage.setItem(KEY, JSON.stringify(cur)) } catch {}
  return v
}
export function toggle(k) {
  if (k === 'countdown') return set(k, COUNTDOWNS[(COUNTDOWNS.indexOf(get(k)) + 1) % COUNTDOWNS.length])
  return set(k, !get(k))
}
export function takeNotice() { if (!cur) load(); const n = migratedNotice; migratedNotice = ''; return n }
export function selfCheck() {
  return ROWS.every(([k]) => k in DEFAULTS) && COUNTDOWNS.includes(DEFAULTS.countdown)
}
