// Cold Return • live/speech/prosody.js (v0.55) • predictive prosody.
// The speaker reads the whole line before saying a word of it, then plans where the weight falls:
//   nuclear accent on the last content word of each phrase (the English nuclear stress rule),
//   contrastive focus on parallel words ("Wounds close. Graves do not." / "reign in Hell than serve in Heaven"),
//   givenness (a word already said is not stressed again), negation and quantifier focus ("never", "all", "last"),
//   imperative onsets ("HEAR me"), stepped lists ("tomorrow, and tomorrow, and tomorrow"),
//   yes/no rises and wh-falls, continuation rises at commas, declination and final lowering in statements,
//   and one climax per line that the delivery builds toward (crescendo) and releases after.
// The same plan drives two things: Polyasset `orate` renders it as per-word SSML prosody (pitch, rate, volume,
// emphasis, pauses), and the War Council reads it at playback to time subtitles, camera pushes and the crowd.
// Pure and deterministic. polyasset/prosody.py is its twin; tools/check.mjs holds them to the same plan.
export const VERSION = '1.0'
const set = s => new Set(s.split(' '))
export const FUNCTION = set("a an the and or but nor of to in on at by for with from as into onto upon unto than then so if is are was were be been being am art it its it's that this these those our their his her my your thy thine we they he she i you ye thee thou me us them him who whom which there shall will would should can could may might do does did doth dost have has had hath hast o ah let's 's ere till whose what when where how why")
export const NEGATE = set("not no never none nothing nor neither naught nay cannot can't won't don't")
export const QUANT = set("all every last first only ever forever alone each whole more most least still one thousand hundred")
export const IMPERATIVE = set("hear let send strike burn raise loose release rise attend stand look behold seal deliver cry lay blow fear give come witness receive synchronize assemble lift gather remember kneel break bury mark fire hold march hurl turn bear know see go fly sing weep speak answer")
const AUX = set("is are was were can canst will wilt shall do does did dost doth have has hast hath may would should could art")
const WH = set("who what why where when how whose which whom")
const MARK = set("but than nor yet rather")
// Register delivery: rate, pitch and volume offsets (percent), accent range, pause scale, crescendo strength.
export const REGISTERS = {
  line:       { rate: 0,   pitch: 0,  vol: 0,   range: 1.0,  pause: 1.0, cresc: .5 },
  cry:        { rate: 10,  pitch: 10, vol: 18,  range: 1.4,  pause: .6,  cresc: 1.0 },
  callout:    { rate: 6,   pitch: 0,  vol: 4,   range: .45,  pause: .5,  cresc: 0 },
  threat:     { rate: -8,  pitch: -6, vol: 0,   range: 1.15, pause: 1.3, cresc: .6, dramatic: 1 },
  rally:      { rate: 2,   pitch: 4,  vol: 10,  range: 1.35, pause: .9,  cresc: 1.0 },
  lament:     { rate: -10, pitch: -4, vol: -12, range: .7,   pause: 1.3, cresc: 0 },
  mystic:     { rate: -12, pitch: -2, vol: -8,  range: .8,   pause: 1.5, cresc: .3, dramatic: 1 },
  philosophy: { rate: -6,  pitch: 0,  vol: -2,  range: .95,  pause: 1.15, cresc: .3 },
  laconic:    { rate: -14, pitch: -4, vol: 4,   range: 1.2,  pause: 1.6, cresc: .4, dramatic: 1 },
  apocalypse: { rate: -8,  pitch: -2, vol: 2,   range: 1.25, pause: 1.25, cresc: .9, dramatic: 1 },
}
const bare = w => w.toLowerCase().replace(/[^a-z0-9']/g, '').replace(/^'+|'+$/g, '')
export const lemma = w => { const b = bare(w); return b.length > 4 ? b.replace(/(ies|es|s|ed|ing|eth|est|'s)$/, '') : b }
const r1 = x => Math.round(x)
const vowels = w => Math.max(1, (bare(w).match(/[aeiouy]+/g) || []).length - (/[^aeiou]e$/.test(bare(w)) && bare(w).length > 3 ? 1 : 0))
// register for a bank id when none is given
export function registerFor(id = '', r = '') {
  if (r && REGISTERS[r]) return r
  if (/^x\d?\./.test(id) || /^x[01]\./.test(id)) return 'cry'
  if (/^k\./.test(id)) return 'callout'
  if (/^b\./.test(id)) return 'threat'
  if (/^st\.(desperate|behind)/.test(id)) return 'lament'
  if (/^st\.(dominant|ahead)/.test(id)) return 'threat'
  if (/^(h|h0)\./.test(id) || /^h\./.test(id)) return 'rally'
  if (/^(ev|era|sg|sb|ftl|cl)\./.test(id)) return 'rally'
  if (/^c\./.test(id) || /^p\./.test(id)) return 'apocalypse'
  return 'line'
}
// plan(text, register) -> { register, words: [{ w, acc, p, r, v, pre, post, emph, syl }], climax, sentences }
export function plan(text, register = 'line') {
  const R = REGISTERS[register] || REGISTERS.line
  const raw = String(text).replace(/\s+/g, ' ').trim().split(' ').filter(Boolean)
  const W = raw.map((w, i) => ({ w, i, b: bare(w), l: lemma(w), acc: 0, end: /[.!?]["'’”)]*$/.test(w) ? 2 : /[,;:—–-]["'’”)]*$/.test(w) ? 1 : 0, punct: (w.match(/[.!?,;:—–]+/g) || []).join(''), syl: vowels(w) }))
  if (!W.length) return { register, words: [], climax: -1, sentences: 0 }
  W[W.length - 1].end = 2
  // sentences and phrases
  const sentences = [], phrases = []
  let s0 = 0, p0 = 0
  W.forEach((x, i) => {
    if (x.end >= 1 || i === W.length - 1) { phrases.push([p0, i]); p0 = i + 1 }
    if (x.end === 2 || i === W.length - 1) { sentences.push([s0, i]); s0 = i + 1 }
  })
  const content = x => x.b && (!FUNCTION.has(x.b) || NEGATE.has(x.b) || QUANT.has(x.b))
  // 1. content words, then the nuclear accent: last content word of each phrase
  for (const x of W) if (content(x)) { x.acc = 1; x.cont = 1 }
  for (const [a, b] of phrases) { for (let i = b; i >= a; i--) if (W[i].acc) { W[i].acc = 2; W[i].nuc = 1; break } }
  // 2. negation and quantifier focus; numbers and names
  W.forEach((x, i) => {
    if (NEGATE.has(x.b) || QUANT.has(x.b)) x.acc = Math.max(x.acc, 2)
    if (/^\d/.test(x.b)) x.acc = Math.max(x.acc, 2)
    const first = sentences.some(([a]) => a === i)
    if (!first && /^[A-Z][a-z]/.test(x.w) && !FUNCTION.has(x.b) && x.b !== 'god') x.acc = Math.max(x.acc, 2)
  })
  // 3. imperative onsets
  for (const [a] of sentences) if (IMPERATIVE.has(W[a].b)) { W[a].acc = Math.max(W[a].acc, 2); W[a].imp = 1 }
  // 4. stepped lists: a word said three or more times across phrases
  const count = {}
  for (const [a, b] of phrases) if (b - a <= 2) for (let i = a; i <= b; i++) if (W[i].acc) count[W[i].l] = (count[W[i].l] || 0) + 1
  const listed = new Set(Object.keys(count).filter(k => count[k] >= 3))
  // 5. givenness: a content word already said is not stressed again (unless it is a list item)
  const said = new Set()
  for (const x of W) {
    if (x.acc && !listed.has(x.l) && said.has(x.l) && x.l.length > 2) { x.acc = Math.max(0, x.acc - 1); x.given = 1 }
    if (x.acc) said.add(x.l)
  }
  for (const [a, b] of phrases) {
    const n = W.slice(a, b + 1).find(x => x.nuc)
    if (n && n.given) { n.nuc = 0; for (let i = n.i - 1; i >= a; i--) if (W[i].acc) { W[i].acc = Math.max(W[i].acc, 2); W[i].nuc = 1; break } }
  }
  // 6. contrastive focus
  const strong = (x, why) => { if (x && x.b) { x.acc = 3; x.contrast = why } }
  const cw = (a, b) => { const out = []; for (let i = a; i <= b; i++) if (W[i].cont) out.push(W[i]); return out }
  const contrastOn = register !== 'callout'
  if (contrastOn) for (const [a, b] of sentences) {
    // (a) explicit markers inside a sentence: X ... than/but/nor/yet ... Y, aligned from the end
    for (let m = a + 1; m < b; m++) {
      if (!MARK.has(W[m].b)) continue
      const L = cw(a, m - 1), Rt = cw(m + 1, b)
      if (!L.length || !Rt.length) continue
      const n = Math.min(2, L.length, Rt.length)
      for (let k = 1; k <= n; k++) { const x = L[L.length - k], y = Rt[Rt.length - k]; if (x.l !== y.l) { strong(x, 'pair'); strong(y, 'pair') } }
      break
    }
  }
  // (b) parallel short sentences side by side ("Wounds close. Graves do not.")
  if (contrastOn) for (let k = 1, used = -1; k < sentences.length; k++) {
    const [a1, b1] = sentences[k - 1], [a2, b2] = sentences[k]
    if (used === k - 1 || b1 - a1 > 4 || b2 - a2 > 4 || Math.abs((b1 - a1) - (b2 - a2)) > 1) continue
    used = k
    const L = cw(a1, b1), Rt = cw(a2, b2)
    if (L.length && Rt.length && L[0].l !== Rt[0].l) { strong(L[0], 'parallel'); strong(Rt[0], 'parallel'); const x = L[L.length - 1], y = Rt[Rt.length - 1]; if (x !== L[0] && y !== Rt[0] && x.l !== y.l) { strong(x, 'parallel'); strong(y, 'parallel') } }
  }
  // (c) anaphora: consecutive sentences opening on the same word contrast what follows it ("Our grandfathers ... Our grandchildren")
  if (contrastOn) for (let k = 1; k < sentences.length; k++) {
    const [a1, b1] = sentences[k - 1], [a2, b2] = sentences[k]
    if (W[a1].l !== W[a2].l || b1 - a1 < 2 || b2 - a2 < 2) continue
    const x = cw(a1 + 1, b1)[0], y = cw(a2 + 1, b2)[0]
    if (x && y && x.l !== y.l) { strong(x, 'anaphora'); strong(y, 'anaphora') }
  }
  // 7. the climax: last contrast, else the nucleus of the last exclamation, else the last nucleus
  let climax = -1
  for (let i = W.length - 1; i >= 0 && climax < 0; i--) if (W[i].acc === 3) climax = i
  if (climax < 0) for (const [a, b] of [...sentences].reverse()) { if (/!/.test(W[b].punct)) { for (let i = b; i >= a; i--) if (W[i].nuc) { climax = i; break } } if (climax >= 0) break }
  if (climax < 0) for (let i = W.length - 1; i >= 0; i--) if (W[i].nuc) { climax = i; break }
  if (climax < 0) climax = W.length - 1
  if (register !== 'callout' && W[climax].acc < 3 && (register === 'cry' || R.dramatic || /!/.test(W[W.length - 1].punct))) W[climax].acc = 3
  // 8. realise pitch, rate, volume and pauses
  const N = W.length
  for (const [a, b] of sentences) {
    const last = W[b], q = /\?/.test(last.punct), ex = /!/.test(last.punct)
    const yn = q && AUX.has(W[a].b), wh = q && !yn && W.slice(a, b + 1).some(x => WH.has(x.b))
    let step = 0
    for (let i = a; i <= b; i++) {
      const x = W[i], f = b > a ? (i - a) / (b - a) : 0
      let p = R.pitch - 6 * f * (q ? .3 : 1)                // declination across the sentence
      let r = R.rate, v = R.vol
      const boost = [0, 4, 9, 15][x.acc] * R.range
      p += boost; v += [-6, 0, 7, 14][x.acc]; r += [6, 0, -6, -12][x.acc]
      if (x.acc && listed.has(x.l)) { p += 6 - step * 4; step++ }  // stepped list: each item a little lower
      if (ex) { p += 4; v += 4 }
      if (x.imp) { v += 6; p += 3 }
      if (wh && WH.has(x.b)) p += 10
      // crescendo toward the climax, release after it
      const c = R.cresc * (i <= climax ? (climax ? i / climax : 1) : Math.max(0, 1 - (i - climax) / Math.max(2, N - climax)))
      p += 4 * c; v += 8 * c
      // phrase edges
      if (x.end === 1 && i < b) { p += 5 * R.range; r -= 4 }                 // continuation rise
      if (i === b) {
        r -= 8                                                                // final lengthening
        if (yn) p += 14
        else if (!ex || x.acc < 3) p -= 6                                     // final lowering
      }
      x.p = r1(Math.max(-45, Math.min(45, p))); x.r = r1(Math.max(-40, Math.min(30, r))); x.v = r1(Math.max(-40, Math.min(40, v)))
      x.post = x.end === 2 ? r1((ex || q ? 600 : 540) * R.pause) : x.end === 1 ? r1((/[—–]/.test(x.punct) ? 360 : /[;:]/.test(x.punct) ? 340 : 280) * R.pause) : 0
      x.pre = 0
    }
  }
  W[N - 1].post = 0
  // 9. dramatic pauses before contrast and the climax (threat, laconic, mystic, apocalypse)
  if (R.dramatic && climax > 0 && !W[climax - 1].end) {
    const x = W[climax], det = /^(the|a|an|our|their|your|thy|his|her|its)$/.test(W[climax - 1].b) ? W[climax - 1] : x
    if (det.i > 0 && !W[det.i - 1].end) det.pre = r1(200 * R.pause)
  }
  return {
    register, climax, sentences: sentences.length,
    words: W.map(x => ({ w: x.w, acc: x.acc, p: x.p, r: x.r, v: x.v, pre: x.pre, post: x.post, emph: x.acc === 3 ? 1 : 0, syl: x.syl, ...(x.contrast ? { why: x.contrast } : {}) }))
  }
}
// The planned delivery as SSML body text (the voice chain wraps it in <speak><voice><prosody base>).
export function ssmlBody(pl) {
  const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const sg = n => (n >= 0 ? '+' : '') + n + '%'
  return pl.words.map(x => (x.pre ? `<break time="${x.pre}ms"/>` : '') +
    `<prosody pitch="${sg(x.p)}" rate="${sg(x.r)}" volume="${sg(x.v)}">${x.emph ? `<emphasis level="strong">${esc(x.w)}</emphasis>` : esc(x.w)}</prosody>` +
    (x.post ? ` <break time="${x.post}ms"/>` : '')).join(' ')
}
// Word timing estimate for a clip of known length: pauses are planned, the rest is shared by syllables and slowed by rate.
export function timeline(pl, duration) {
  const ws = pl.words
  if (!ws.length) return []
  const pause = ws.reduce((a, x) => a + (x.pre + x.post) / 1000, 0)
  const weight = ws.map(x => x.syl * (1 - (x.r || 0) / 100))
  const tot = weight.reduce((a, b) => a + b, 0) || 1
  const speak = Math.max(.2, duration - .25 - pause)
  let t = 0
  return ws.map((x, i) => { t += x.pre / 1000; const a = t; t += speak * weight[i] / tot; const b = t; t += x.post / 1000; return { a, b, acc: x.acc } })
}
// How hard the line lands, 0..1, for the cutscene (camera, banners, crowd).
export const intensity = pl => pl.words.length ? Math.min(1, pl.words.reduce((m, x) => Math.max(m, x.v), -40) / 40 * .5 + pl.words.filter(x => x.acc === 3).length * .12 + .25) : 0
export function selfCheck() {
  const a = plan('They have wounded us. Wounds close. Graves do not.', 'threat').words
  const g = w => a.find(x => x.w.replace(/\W/g, '') === w)
  const b = plan('Better to reign in Hell than serve in Heaven.', 'threat').words
  const h = w => b.find(x => x.w.replace(/\W/g, '') === w)
  const c = plan('Canst thou bind the sweet influences of Pleiades?', 'mystic').words
  const d = plan('Hear me, children of the long winter!', 'rally').words
  return g('Wounds').acc === 3 && g('Graves').acc === 3 && g('not').acc >= 2 && g('us').acc === 0 &&
    h('Hell').acc === 3 && h('Heaven').acc === 3 && h('reign').acc === 3 && h('serve').acc === 3 &&
    c[c.length - 1].p > c[c.length - 2].p && d[0].acc >= 2 && d[d.length - 1].acc === 3 &&
    ssmlBody(plan('Loose!', 'cry')).includes('emphasis')
}
