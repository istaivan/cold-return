// Cold Return • live/src/looks.js (v0.56, claude)
// Presentation styles, so no two cutscenes need look alike (Douglas, 2026-12-21: speeches "very much diversified,
// like by 16:1 in styles, and the battle styles and the impact of comet styles and shockwave styles").
// 16 War Council styles (each a staging and a way of composing the speech), 8 battle styles, 8 impact framings,
// 8 shockwave styles and 3 countdowns. 'mixed' picks per event by seed; Settings can pin any one.
// fx(host, look): an overlay canvas for grade, grain, scanlines, vignette, weather, lightning and title cards.
const hash = (seed, salt) => { let h = Math.imul((seed ^ salt) >>> 0, 0x9e3779b1) >>> 0; h = Math.imul(h ^ h >>> 15, 0x85ebca6b) >>> 0; return ((h ^ h >>> 13) >>> 0) / 4294967296 }

// comp: how the speech is composed (live/speech/oration.js); shots: preferred shots for speech beats in order;
// grade: CSS filter on the picture; fx: overlay effects; bars: letterbox height; type: subtitle face.
export const SPEECH_STYLES = [
  { id: 'mayday', name: 'May Day Review', comp: 'full', shots: ['leader', 'host', 'host', 'leader'], grade: '', fx: {}, bars: 62 },
  { id: 'fan', name: 'Signal-Fan Address', comp: 'rally', shots: ['host', 'leader', 'host'], grade: 'saturate(1.15) contrast(1.05)', fx: { vignette: .5 }, bars: 70 },
  { id: 'torch', name: 'Torchlight Rally', comp: 'rally', shots: ['host', 'leader'], grade: 'brightness(.72) sepia(.35) saturate(1.5) hue-rotate(-12deg)', fx: { embers: 1, vignette: .7 }, bars: 62 },
  { id: 'newsreel', name: 'Newsreel', comp: 'bulletin', shots: ['card', 'host', 'leader', 'host'], grade: 'grayscale(1) sepia(.55) contrast(1.25) brightness(.95)', fx: { grain: .5, scratches: 1, flicker: .08, vignette: .6 }, bars: 40, type: 'newsreel' },
  { id: 'radio', name: 'Radio Broadcast', comp: 'bulletin', shots: ['radio'], grade: '', fx: { scanlines: .25, grain: .15 }, bars: 62, type: 'mono' },
  { id: 'poster', name: 'Propaganda Posters', comp: 'ultimatum', shots: ['poster', 'poster', 'host'], grade: 'contrast(1.3) saturate(1.4)', fx: { grain: .15 }, bars: 50, type: 'poster' },
  { id: 'throne', name: 'Throne Audience', comp: 'oracle', shots: ['leader'], grade: 'sepia(.4) saturate(1.6) hue-rotate(-20deg) contrast(1.1)', fx: { vignette: .8, motes: 1 }, bars: 90 },
  { id: 'bridge', name: 'Flagship Bridge', comp: 'bulletin', shots: ['crew', 'leader', 'crew'], grade: 'hue-rotate(10deg) saturate(1.2)', fx: { scanlines: .12, hud: 1 }, bars: 62 },
  { id: 'holo', name: 'Hologram to the Fleet', comp: 'full', shots: ['leader', 'host'], grade: 'hue-rotate(160deg) saturate(1.6) brightness(1.1)', fx: { scanlines: .45, flicker: .12, hud: 1 }, bars: 62 },
  { id: 'elders', name: 'Conclave of Elders', comp: 'elegy', shots: ['leader'], grade: 'brightness(.6) sepia(.6) contrast(1.15)', fx: { candles: 1, vignette: .9 }, bars: 100 },
  { id: 'sermon', name: 'Sermon of the Comet', comp: 'sermon', shots: ['leader', 'physics', 'leader'], grade: 'contrast(1.15) brightness(1.05) saturate(.8)', fx: { shafts: 1, motes: 1, vignette: .6 }, bars: 80 },
  { id: 'ultimatum', name: 'Ultimatum', comp: 'ultimatum', shots: ['leader', 'poster'], grade: 'grayscale(1) contrast(1.6)', fx: { vignette: .5, redtype: 1 }, bars: 110, type: 'stark' },
  { id: 'laconic', name: 'Laconic Decree', comp: 'laconic', shots: ['leader'], grade: 'contrast(1.2) saturate(.7)', fx: { vignette: .4 }, bars: 62, type: 'big' },
  { id: 'funeral', name: 'Funeral Oration', comp: 'elegy', shots: ['host', 'leader'], grade: 'grayscale(.6) brightness(.8) contrast(1.05)', fx: { snow: 1, vignette: .7 }, bars: 80 },
  { id: 'massgames', name: 'Mass Games', comp: 'rally', shots: ['mosaic', 'host', 'mosaic'], grade: 'saturate(1.5) contrast(1.1)', fx: {}, bars: 50 },
  { id: 'storm', name: 'Storm Address', comp: 'tribunal', shots: ['host', 'leader'], grade: 'brightness(.75) contrast(1.3) saturate(.8) hue-rotate(-8deg)', fx: { rain: 1, lightning: 1, vignette: .6 }, bars: 62 },
]
export const BATTLE_STYLES = [
  { id: 'cinematic', name: 'Cinematic Orbit', cam: 'orbit', grade: '', fx: {} },
  { id: 'tactical', name: 'Tactical Plot', cam: 'top', grade: 'saturate(.6) contrast(1.2)', fx: { grid: 1, scanlines: .15, hud: 1 } },
  { id: 'chase', name: 'Chase Camera', cam: 'chase', grade: 'contrast(1.1)', fx: { vignette: .4 } },
  { id: 'gunsight', name: 'Gun Camera', cam: 'gun', grade: 'saturate(.7) contrast(1.25)', fx: { reticle: 1, scanlines: .2, vignette: .6 } },
  { id: 'thermal', name: 'Thermal Sensors', cam: 'orbit', grade: 'grayscale(1) contrast(1.6) sepia(1) hue-rotate(-50deg) saturate(4)', fx: { hud: 1, grain: .2 } },
  { id: 'newsreel', name: 'War Newsreel', cam: 'orbit', grade: 'grayscale(1) sepia(.5) contrast(1.3)', fx: { grain: .5, scratches: 1, flicker: .08, vignette: .6 } },
  { id: 'slowmo', name: 'Slow Motion', cam: 'drift', slow: .45, grade: 'contrast(1.1) saturate(1.2)', fx: { vignette: .5 } },
  { id: 'wireframe', name: 'Wireframe Sim', cam: 'orbit', wire: 1, grade: 'hue-rotate(140deg) saturate(1.5)', fx: { grid: 1, scanlines: .3 } },
]
export const IMPACT_STYLES = [
  { id: 'ground', name: 'Ground Level', cam: [0, 3.1, 10.5], fov: 36, look: 2.2, time: 'day', grade: '' },
  { id: 'aerial', name: 'Aerial Oblique', cam: [6, 15, 18], fov: 40, look: 0, time: 'day', grade: 'contrast(1.05)' },
  { id: 'crowd', name: 'Among the Crowd', cam: [-1.5, 1.4, -4], fov: 50, look: 2.6, time: 'day', grade: 'contrast(1.1)' },
  { id: 'dusk', name: 'At Dusk', cam: [0, 3.4, 11], fov: 36, look: 2.4, time: 'dusk', grade: 'sepia(.35) saturate(1.5) hue-rotate(-18deg)' },
  { id: 'night', name: 'Night Strike', cam: [0, 3.0, 10], fov: 38, look: 2.2, time: 'night', grade: 'brightness(.85) contrast(1.2)' },
  { id: 'storm', name: 'Through the Storm', cam: [2, 2.6, 9], fov: 40, look: 2.0, time: 'storm', grade: 'saturate(.7) contrast(1.15)', weather: 'rain' },
  { id: 'telephoto', name: 'Telephoto', cam: [0, 4.5, 30], fov: 16, look: 3.4, time: 'day', grade: 'contrast(1.15)' },
  { id: 'observatory', name: 'From the Observatory', cam: [-9, 7.5, 14], fov: 30, look: 2.8, time: 'dusk', grade: 'saturate(1.2)', hud: 1 },
]
export const SHOCK_STYLES = [
  { id: 'dust', name: 'Dust Wall' },
  { id: 'condensation', name: 'Condensation Ring' },
  { id: 'pyroclastic', name: 'Pyroclastic Surge' },
  { id: 'fire', name: 'Ring of Fire' },
  { id: 'water', name: 'Water Wall' },
  { id: 'plasma', name: 'Plasma Ring' },
  { id: 'spores', name: 'Spore Bloom' },
  { id: 'glass', name: 'Glass Shatter' },
]
// payload affinities: Rime, Bloom, Ember, Veil
const SHOCK_FOR = { 0: ['dust', 'condensation', 'glass'], 1: ['spores', 'condensation', 'dust'], 2: ['fire', 'pyroclastic', 'dust'], 3: ['plasma', 'condensation'] }
export const COUNTDOWN_STYLES = ['classic', 'hybrid', 'holo']
const pickFrom = (list, seed, salt) => list[Math.floor(hash(seed, salt) * list.length) % list.length]
export function choose(kind, setting, seed, salt, ctx = {}) {
  const lists = { speech: SPEECH_STYLES, battle: BATTLE_STYLES, impact: IMPACT_STYLES, shock: SHOCK_STYLES }
  const list = lists[kind]
  if (setting && setting !== 'mixed') return list.find(x => x.id === setting) || list[0]
  if (kind === 'shock') {
    let pool = [...(SHOCK_FOR[ctx.payload] || ['dust'])]
    if (ctx.sea) pool.push('water', 'water')
    if (ctx.kind === 'crystal') pool.push('glass')
    if (ctx.kind === 'volcanic') pool.push('pyroclastic')
    return list.find(x => x.id === pickFrom(pool, seed, salt)) || list[0]
  }
  if (kind === 'speech' && ctx.state) {
    // the war's mood leans the choice: elegies when losing, ultimatums when winning
    const lean = ctx.state === 'desperate' || ctx.state === 'behind' ? ['funeral', 'elders', 'sermon'] : ctx.state === 'dominant' || ctx.state === 'ahead' ? ['ultimatum', 'poster', 'massgames'] : null
    if (lean && hash(seed, salt ^ 0x51) < .35) return list.find(x => x.id === pickFrom(lean, seed, salt + 1))
  }
  return pickFrom(list, seed, salt)
}
export function countdownFor(setting, seed, salt) {
  if (setting && setting !== 'mixed') return setting
  const x = hash(seed, salt ^ 0xc0)
  return x < .4 ? 'classic' : x < .75 ? 'hybrid' : 'holo'
}

// An overlay for any cutscene host: grade the pictures under it with CSS, draw grain, scanlines, vignette, weather,
// lightning, candles, light shafts, film scratches, a HUD frame, a tactical grid or a gun reticle on top.
export function fx(host, look, opts = {}) {
  const f = look.fx || {}
  const cv = document.createElement('canvas')
  const W = opts.w || host.clientWidth || 1280, H = opts.h || host.clientHeight || 720
  cv.width = W; cv.height = H
  cv.className = 'lookfx'
  cv.style.cssText = `position:absolute;inset:0;width:${W}px;height:${H}px;pointer-events:none;z-index:${opts.z || 2}`
  host.appendChild(cv)
  const ctx = cv.getContext('2d')
  const graded = []
  const grade = (el) => { if (el && look.grade) { el.style.filter = look.grade; graded.push(el) } }
  const r = (i, k = 1) => ((Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1 + 1) % 1
  let flash = 0
  function draw(t) {
    ctx.clearRect(0, 0, W, H)
    if (f.flicker) { ctx.fillStyle = `rgba(0,0,0,${f.flicker * (0.5 + 0.5 * Math.sin(t * 37) * Math.sin(t * 13))})`; ctx.fillRect(0, 0, W, H) }
    if (f.shafts) { for (let k = 0; k < 4; k++) { const x = W * (.2 + k * .2) + Math.sin(t * .3 + k) * 30; const g = ctx.createLinearGradient(x, 0, x + 160, H); g.addColorStop(0, 'rgba(255,240,200,.16)'); g.addColorStop(1, 'rgba(255,240,200,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 70, 0); ctx.lineTo(x + 260, H); ctx.lineTo(x + 120, H); ctx.fill() } }
    if (f.candles) { for (let k = 0; k < 9; k++) { const x = W * (k + .5) / 9, y = H * .82 + (k % 2) * 14, a = .5 + .3 * Math.sin(t * 9 + k * 2.3); const g = ctx.createRadialGradient(x, y, 0, x, y, 60); g.addColorStop(0, `rgba(255,190,90,${a})`); g.addColorStop(1, 'rgba(255,190,90,0)'); ctx.fillStyle = g; ctx.fillRect(x - 60, y - 60, 120, 120) } }
    const fall = (n, col, size, vy, vx, life) => { for (let i = 0; i < n; i++) { const x = ((r(i) * W + t * vx * (0.5 + r(i, 2))) % W + W) % W, y = ((r(i, 3) * H + t * vy * (0.6 + r(i, 4))) % H + H) % H; ctx.fillStyle = col; ctx.globalAlpha = life * (0.4 + 0.6 * r(i, 5)); ctx.fillRect(x, y, size, vy > 200 ? size * 7 : size) } ctx.globalAlpha = 1 }
    if (f.snow) fall(240, '#eef6ff', 2, 40, 18, .8)
    if (f.rain) fall(320, '#9fb8d0', 1, 620, -90, .5)
    if (f.embers) fall(160, '#ffb060', 2, -60, 12, .9)
    if (f.motes) fall(120, '#ffe8b0', 1.5, -12, 6, .6)
    if (f.lightning) { if (r(Math.floor(t * 1.7), 9) > .93) flash = 1; if (flash > .02) { ctx.fillStyle = `rgba(220,230,255,${flash * .55})`; ctx.fillRect(0, 0, W, H); flash *= .82 } }
    if (f.grid) { ctx.strokeStyle = 'rgba(120,230,255,.12)'; ctx.lineWidth = 1; for (let x = 0; x < W; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke() } for (let y = 0; y < H; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke() } ctx.strokeStyle = 'rgba(120,230,255,.25)'; for (const rr of [120, 220, 320]) { ctx.beginPath(); ctx.arc(W / 2, H / 2, rr, 0, Math.PI * 2); ctx.stroke() } }
    if (f.reticle) { ctx.strokeStyle = 'rgba(160,255,190,.7)'; ctx.lineWidth = 1.5; const cx = W / 2, cy = H / 2; ctx.beginPath(); ctx.arc(cx, cy, 70, 0, Math.PI * 2); ctx.moveTo(cx - 120, cy); ctx.lineTo(cx - 20, cy); ctx.moveTo(cx + 20, cy); ctx.lineTo(cx + 120, cy); ctx.moveTo(cx, cy - 120); ctx.lineTo(cx, cy - 20); ctx.moveTo(cx, cy + 20); ctx.lineTo(cx, cy + 120); ctx.stroke(); ctx.fillStyle = 'rgba(160,255,190,.8)'; ctx.font = '12px Consolas, monospace'; ctx.fillText('RNG ' + (1200 + Math.floor(Math.sin(t) * 300)) + ' km   LOCK ' + (Math.floor(t * 3) % 2 ? '■' : '□'), cx + 80, cy + 90) }
    if (f.hud) { ctx.strokeStyle = 'rgba(140,230,255,.45)'; ctx.lineWidth = 2; const m = 26, L = 60; for (const [x, y, sx, sy] of [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]]) { ctx.beginPath(); ctx.moveTo(x, y + sy * L); ctx.lineTo(x, y); ctx.lineTo(x + sx * L, y); ctx.stroke() } ctx.fillStyle = 'rgba(140,230,255,.6)'; ctx.font = '11px Consolas, monospace'; ctx.fillText('T+' + t.toFixed(1).padStart(5, '0') + '  ' + (opts.label || ''), m + 8, H - m - 8) }
    if (f.scanlines) { ctx.fillStyle = `rgba(0,0,0,${f.scanlines})`; for (let y = (t * 40) % 4; y < H; y += 4) ctx.fillRect(0, y, W, 1.4) }
    if (f.grain) { for (let i = 0; i < 900 * f.grain; i++) { ctx.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.09)' : 'rgba(0,0,0,.12)'; ctx.fillRect(Math.random() * W, Math.random() * H, 1.6, 1.6) } }
    if (f.scratches) { ctx.strokeStyle = 'rgba(255,255,240,.18)'; for (let k = 0; k < 3; k++) { if (Math.random() < .5) continue; const x = Math.random() * W; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + (Math.random() - .5) * 8, H); ctx.stroke() } }
    if (f.vignette) { const g = ctx.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * .85); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${f.vignette})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H) }
  }
  return { draw, grade, canvas: cv, dispose() { cv.remove(); for (const el of graded) el.style.filter = '' } }
}
export function selfCheck() {
  return SPEECH_STYLES.length === 16 && BATTLE_STYLES.length === 8 && IMPACT_STYLES.length === 8 && SHOCK_STYLES.length === 8 &&
    !!(choose('shock', 'mixed', 1, 2, { payload: 2 }).id && choose('speech', 'mixed', 5, 7, {}).id)
}
