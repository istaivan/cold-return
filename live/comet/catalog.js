// Cold Return • comet field guide. Every known class of comet and comet-like body, with a real exemplar.
// Classes describe where a body came from and how it behaves. Every in-game transfer is the same ideal half
// ellipse, so the orbit class is flavour. The look fields are art controls for live/comet/comet.js.
// gain scales activity, dust/ion/coma scale features, tint/ion/sodium colour them, and the rest add structure.
export const kinds=[
 ['jfc','Jupiter-family comet','67P/Churyumov–Gerasimenko','Short period, from the Kuiper belt. Rosetta orbited this two-lobed nucleus for two years.',14,{}],
 ['encke','Encke-type comet','2P/Encke','The shortest known period, about 3.3 years, inside Jupiter’s orbit. Gas-rich, dust-poor, parent of the Taurids.',3,{dust:.45,gain:.85}],
 ['halley','Halley-type comet','1P/Halley','Periods of 20 to 200 years, often steeply tilted. Halley’s retrograde orbit returns every 76 years.',8,{nucleus:1.1}],
 ['oort','Oort cloud comet','C/1995 O1 Hale–Bopp','Long period, from the distant cloud. Hale–Bopp showed a third tail of neutral sodium.',14,{sodium:1,gain:1.2}],
 ['kreutz','Kreutz sungrazer','C/2011 W3 Lovejoy','Grazes the stellar surface. Lovejoy survived a pass through the corona, then fell apart days later.',4,{gain:1.6,dust:1.4,fragments:3}],
 ['mbc','Main-belt comet','133P/Elst–Pizarro','An asteroid-belt orbit that grows a thin dust tail near perihelion as buried ice sublimates.',4,{gain:.35,ion:0,coma:.4}],
 ['binary','Binary comet','288P','Two bodies orbiting each other while both shed dust. Hubble resolved the pair in 2016.',2,{binary:1,gain:.45,ion:.2}],
 ['centaur','Active centaur','29P/Schwassmann–Wachmann','Orbits among the giant planets, far from the warmth that drives water. Carbon monoxide powers repeated outbursts.',5,{outburst:1,gain:.5,nucleus:1.4}],
 ['megaburst','Megaburst comet','17P/Holmes','In 2007 Holmes brightened about half a million times in under two days. Its coma briefly outgrew the Sun.',2,{outburst:2.2,coma:1.5}],
 ['fragment','Fragmenting comet','D/1993 F2 Shoemaker–Levy 9','Tides tore it into a string of pieces that struck Jupiter in 1994. 73P later split into dozens.',4,{fragments:6}],
 ['interstellar','Interstellar comet','2I/Borisov','On an unbound path from another star. Borisov was rich in carbon monoxide. 3I/ATLAS followed in 2025.',2,{ion:1.3,ionTint:'#7fa6ff'}],
 ['oumuamua','Interstellar oddity','1I/ʻOumuamua','No visible coma, a very elongated or flattened shape, and a small push that was not gravity alone.',1,{gain:0,elongated:1,dark:.25}],
 ['manx','Manx comet','C/2014 S3 PANSTARRS','A nearly tailless body on a long-period orbit, with a rocky surface like inner-system stone.',3,{gain:.08,dust:.2,ion:0}],
 ['damocloid','Damocloid','5335 Damocles','A dark, inactive body on a comet’s orbit. Likely a nucleus whose surface ices are spent.',3,{gain:0,dark:.7}],
 ['dark','Dark comet','2003 RM','Looks like an asteroid, yet drifts as if outgassing. No coma has ever been seen.',2,{gain:0,dark:.5}],
 ['blue','Blue CO comet','C/2016 R2 PANSTARRS','Rich in carbon monoxide and nitrogen and poor in water. Its ion tail glowed deep blue.',3,{ion:1.8,ionTint:'#4f74ff',dust:.25,tint:'#6d8cff'}],
 ['green','Green comet','C/2022 E3 ZTF','Diatomic carbon glows green in the coma. Starlight breaks it apart before it reaches the tail.',6,{tint:'#4dff8e'}],
 ['giant','Giant comet','C/2014 UN271 Bernardinelli–Bernstein','A nucleus about 120 km across, the largest yet measured, falling in from the outer cloud.',2,{nucleus:1.65,gain:1.25}],
 ['rock','Rock comet','3200 Phaethon','A rocky asteroid that brightens near perihelion, likely from heated sodium and cracking stone. Parent of the Geminids.',2,{gain:.25,ion:0,dust:.6,dark:.3,tint:'#ffb04a'}],
 ['hyper','Hyperactive comet','46P/Wirtanen','Releases more water than its small surface allows, because icy grains in the coma sublimate too.',4,{gain:1.5,coma:1.4,sparkle:1}],
 ['antitail','Anti-tail comet','C/2023 A3 Tsuchinshan–ATLAS','Seen edge-on, dust along the orbit seems to point starward. A striking spike appeared in 2024.',3,{antitail:1}],
 ['fallen','Falling evaporating body','Beta Pictoris exocomets','Comets plunging into a young star, seen as shifting absorption lines. Here, every comet is an exocomet.',4,{gain:1.4,tint:'#ffcf8a'}]
].map(([id,name,exemplar,fact,weight,look])=>({id,name,exemplar,fact,weight,look:{gain:1,dust:1,ion:1,coma:1,nucleus:1,...look}}))
export const byId=id=>kinds.find(k=>k.id===id)||kinds[0]
const total=kinds.reduce((a,k)=>a+k.weight,0)
// Deterministic and separate from the campaign dice, so classes never shift balance.
export function classFor(seed,n){
  let h=(Math.imul(seed^0x9e3779b9,0x85ebca6b)^Math.imul(n+1,0xc2b2ae35))>>>0
  h=Math.imul(h^h>>>16,0x45d9f3b)>>>0;h=(h^h>>>13)>>>0
  let x=h/4294967296*total
  for(const k of kinds){if((x-=k.weight)<0)return k.id}
  return kinds[0].id
}
export const article=name=>(/^[aeiou]/i.test(name)?'an ':'a ')+name
