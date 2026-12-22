// Cold Return • live/src/eggs.js • sixteen oddities (v0.59, claude, Douglas 2026-12-21)
// Douglas: "think of other easter eggs pertinent to the game like sixteen just odd things you can hide that would be
// fun, especially at high serendipity but at all serendipities". Found ones are remembered on this machine
// (localStorage cold.eggs) and counted in ⚙ Settings. The campaign ones are hashed from the seed (eggCycle, called by
// the sim each cycle); the others answer the player (keys, clicks, the clock, the dice, the ending, the title).
const h = (seed, salt, n = 0) => {
  let x = Math.imul(((seed >>> 0) ^ salt) >>> 0, 0x9e3779b1) >>> 0
  x = (x ^ Math.imul(n + 1, 0x85ebca6b)) >>> 0
  x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d) >>> 0
  return ((x ^ (x >>> 13)) >>> 0) / 4294967296
}
export const EGGS = [
  ['derelict', 'The derelict', 'A derelict generation ship drifts through the outer cloud. Its last log entry ends mid-sentence: "We should have aimed lo—"'],
  ['dyson', 'The unfinished swarm', 'Someone, long ago, began a Dyson swarm around this star and stopped at three percent. There is a note. It says: back soon.'],
  ['bottle', 'Message in a comet', 'A comet carried a capsule from our own descendants, dated four thousand years from now. It reads, in full: "Aim lower."'],
  ['palindrome', 'A palindromic winter', 'The year reads the same in both directions. The astrologers are insufferable about it.'],
  ['twins', 'The same cartographer', 'Both worlds were named by the same ancient cartographer. Neither will admit it.'],
  ['blackhole', 'Not a comet', 'One of the wanderers has no tail, no light, and a very small, very heavy shadow. It is not a comet.'],
  ['duck', 'The duck', 'Telescopes confirm the nucleus we just launched is shaped like a rubber duck, as Rosetta found comet 67P to be. The crews have named it.'],
  ['purist', 'Snowball purists', 'Not a missile, not a starship, not a laser in the sky. Just ice, and grudges.'],
  ['visitor', 'The humming visitor', 'The interstellar comet is humming, very faintly, in a key no one has heard. Nobody can find the speaker.'],
  ['konami', 'The old code', 'Up, up, down, down, left, right, left, right, B, A. It still works. It is snowing.'],
  ['snowball', 'Say the word', 'Someone typed "snowball". The engineers have painted a face on the next comet.'],
  ['sun', 'The star noticed', 'You clicked on the star seven times. It noticed you. It is not impressed.'],
  ['thirteen', 'Unlucky for some', 'Thirteen returns to the title. The copyright line has turned a little green about it.'],
  ['midnight', 'A midnight comet', 'Launched at midnight. The old superstition says a midnight comet never misses. The old superstition is usually wrong.'],
  ['thread', 'By a thread', 'Victory with almost nothing left. The historians will call it inevitable.'],
  ['twenty', 'Natural twenty', 'The die came up twenty. The stars themselves roll with you this time.'],
].map(([id, name, line]) => ({ id, name, line }))
const byId = Object.fromEntries(EGGS.map((e) => [e.id, e]))

// ── Campaign oddities (deterministic; the sim calls this each cycle) ─────────────────────────────────────────
export function eggCycle(s, tell) {
  s.eggs = s.eggs || []
  const add = (id) => { if (s.eggs.includes(id)) return; s.eggs.push(id); tell(s, 'Oddity • ' + byId[id].name + '. ' + byId[id].line) }
  const sr = s.serendipity
  if (s.turn === 1 && sr === 0) add('purist')
  if (s.turn === 1 && s.civs[0].name.slice(0, 2).toLowerCase() === s.civs[1].name.slice(0, 2).toLowerCase()) add('twins')
  if (s.turn === 2 && sr === 1) add('dyson')
  if (s.turn === 3 && h(s.seed, 0xe601) < 1 / 150) add('blackhole')
  if (s.turn === 5 && sr >= 0.72 && h(s.seed, 0xe602) < 1 / 6) add('derelict')
  if (s.turn === 9 && h(s.seed, 0xe603) < (0.03 + sr * 0.05)) add('bottle')
  const y = String(s.t)
  if (s.t >= 101 && y === [...y].reverse().join('')) add('palindrome')
  const ours = s.flight.filter((f) => f.side === 0 && f.kind === 'comet' && f.start >= s.t - s.step)
  if (ours.some((f) => f.cls === 'jfc' && h(s.seed, 0xe604, f.start) < 0.06)) add('duck')
  if (s.flight.some((f) => f.cls === 'interstellar' && h(s.seed, 0xe605, f.start) < 0.25)) add('visitor')
}

// ── Remembered on this machine ───────────────────────────────────────────────────────────────────────────────
const KEY = 'cold.eggs'
export function found() { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } }
export function mark(id) {
  const f = found()
  if (!byId[id] || f.includes(id)) return false
  f.push(id); try { localStorage.setItem(KEY, JSON.stringify(f)) } catch {}
  return true
}
export const summary = () => { const f = found(); return { n: f.length, total: EGGS.length, names: EGGS.filter((e) => f.includes(e.id)).map((e) => e.name) } }
export const info = (id) => byId[id]

// ── Keys: the old code, and the word ─────────────────────────────────────────────────────────────────────────
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']
let keys = [], typed = ''
export function key(k) {
  keys = [...keys, k.length === 1 ? k.toLowerCase() : k].slice(-KONAMI.length)
  if (keys.join() === KONAMI.join()) { keys = []; return 'konami' }
  if (k.length === 1) { typed = (typed + k.toLowerCase()).slice(-8); if (typed === 'snowball') { typed = ''; return 'snowball' } }
  return null
}

// ── Clicks on the star ───────────────────────────────────────────────────────────────────────────────────────
let clicks = []
export function starClick(now = Date.now()) {
  clicks = [...clicks.filter((t) => now - t < 4000), now]
  if (clicks.length >= 7) { clicks = []; return 'sun' }
  return null
}

// ── Snow over everything, for the old code ───────────────────────────────────────────────────────────────────
export function snow(host, seconds = 20) {
  const c = document.createElement('canvas'), x = c.getContext('2d')
  c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:50'
  host.appendChild(c)
  const W = (c.width = host.clientWidth || 1280), H = (c.height = host.clientHeight || 720)
  const flakes = Array.from({ length: 220 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 0.8 + Math.random() * 2.6, v: 0.4 + Math.random() * 1.4, d: Math.random() * 6.28 }))
  const t0 = performance.now()
  function draw(now) {
    const t = (now - t0) / 1000
    x.clearRect(0, 0, W, H)
    x.fillStyle = `rgba(255,255,255,${Math.min(0.9, (seconds - t) / 3)})`
    for (const f of flakes) { f.y += f.v; f.x += Math.sin(t * 0.8 + f.d) * 0.4; if (f.y > H) f.y = -4; x.beginPath(); x.arc(f.x, f.y, f.r, 0, 6.283); x.fill() }
    if (t < seconds && c.isConnected) requestAnimationFrame(draw); else c.remove()
  }
  requestAnimationFrame(draw)
}

export function selfCheck() {
  const s = { seed: 1, turn: 1, t: 1221, step: 60, serendipity: 0, flight: [], civs: [{ name: 'Kara' }, { name: 'Kalis' }] }
  const said = []
  eggCycle(s, (_, m) => said.push(m))
  return EGGS.length === 16 && s.eggs.includes('purist') && s.eggs.includes('twins') && s.eggs.includes('palindrome') && key('x') === null
}
