// Cold Return • live/src/strategy.js (v0.55): starbase types, stratagems, planet classes and moon types.
// Data only; live/src/sim.js applies the rules. Every effect is small and named so the battery can hold the balance band.
const hash = (seed, salt) => { let h = Math.imul((seed ^ salt) >>> 0, 0x9e3779b1) >>> 0; h = Math.imul(h ^ h >>> 15, 0x85ebca6b) >>> 0; return ((h ^ h >>> 13) >>> 0) / 4294967296 }

// Starbases. The PD ring (order 'pd') is the Bastion; these are the other stations a civilization can raise once each.
// need: minimum serendipity and tech, or 'ftl'. style comes from the body plan (live/fauna/clades.js).
export const STARBASES = [
  { id: 'tug',    name: 'Tug Dock',      cost: 28, seren: 0,   tech: 0, effect: 'Launcher recharges 18% faster.' },
  { id: 'picket', name: 'Picket Station', cost: 26, seren: .04, tech: 1, effect: 'Sees inbound comets at launch, even dark ones. Deflection +8%.' },
  { id: 'mirror', name: 'Mirror Array',  cost: 30, seren: .04, tech: 1, effect: 'Pre-melts inbound comets: 3 less damage. Deflection +8%.' },
  { id: 'driver', name: 'Mass Driver',   cost: 30, seren: .04, tech: 2, effect: 'Adds 3 damage to every comet we land.' },
  { id: 'ark',    name: 'Ark Habitat',   cost: 34, seren: .04, tech: 2, effect: '+14 maximum hull now, +2 ore each cycle.' },
  { id: 'yard',   name: 'Shipyard',      cost: 32, seren: .15, tech: 3, effect: '+1 ship each cycle (mends 2 hull a cycle before the fleet era).' },
  { id: 'gate',   name: 'Warp Gate',     cost: 40, seren: 'ftl', tech: 6, effect: 'Fleets cross a lane in one cycle; opens the Gate Throw stratagem.' },
]
export const baseById = id => STARBASES.find(b => b.id === id)

// Stratagems: armed before a launch (or used at once), one per cycle.
export const STRATAGEMS = [
  { id: 'sling',    name: 'Gravity Slingshot',  cost: 10, kind: 'launch', effect: 'Swing the next comet past a giant: +6 damage, 20% longer flight.', needs: 'giant' },
  { id: 'decoy',    name: 'Decoy Shroud',       cost: 12, kind: 'launch', effect: 'Chaff and false nuclei ride along: half of all deflection attempts hit a decoy.' },
  { id: 'dark',     name: 'Dark Approach',      cost: 14, kind: 'launch', effect: 'Soot the nucleus: unseen and undeflectable until the last quarter of its flight, unless they keep a Picket.' },
  { id: 'frag',     name: 'Fragmentation Salvo', cost: 16, kind: 'launch', effect: 'Split it into a shower: +25% damage, shields stop only one layer, PD chips each fragment.' },
  { id: 'dive',     name: 'Sunward Dive',       cost: 10, kind: 'launch', effect: 'Send it starward first: it arrives fully awake, +4 damage, 10% longer flight.' },
  { id: 'gatethrow', name: 'Gate Throw',        cost: 18, kind: 'launch', effect: 'Hurl an interstellar comet through our Warp Gate: 45% shorter flight, +4 damage.', needs: 'gate' },
  { id: 'feint',    name: 'Feint',              cost: 8,  kind: 'now',    effect: 'A false launch signature: they waste a deflection salvo (16 ore) unless their eyes are keen.' },
  { id: 'truce',    name: 'Truce Envoy',        cost: 6,  kind: 'now',    effect: 'Offer a one-cycle truce: no launches, both sides mend 12 hull. They may refuse.' },
  { id: 'sabotage', name: 'Saboteurs',          cost: 10, kind: 'now',    effect: 'Steal ore from their foundries. If caught, they learn our weaknesses.', seren: .04 },
]
export const stratById = id => STRATAGEMS.find(x => x.id === id)

// Planet classes (FreeOrion-inspired 14 + 8 exoplanet types of v0.55). tex = texture class in live/space/textures.js.
export const PLANET_CLASSES = [
  'Terran', 'Ocean', 'Tundra', 'Swamp', 'Desert', 'Volcanic', 'Inferno', 'Toxic', 'Radiated', 'Barren', 'Gas', 'IceGiant', 'Ringed', 'Iron',
  'SuperEarth', 'Hycean', 'Carbon', 'Eyeball', 'Chthonian', 'HotJupiter', 'IceDwarf', 'Crystal',
]
export const PLANET_NOTES = {
  SuperEarth: 'A rocky world several times our mass; heavy gravity, thick air.',
  Hycean: 'A hot ocean under a hydrogen sky.',
  Carbon: 'Graphite plains and diamond mantle; tar seas.',
  Eyeball: 'Tidally locked: one ice-ringed sunward ocean, one frozen night.',
  Chthonian: 'The bare core of a giant whose air was boiled away.',
  HotJupiter: 'A giant skimming its star; iron rain on the night side.',
  IceDwarf: 'A small world of nitrogen ice and slow glaciers.',
  Crystal: 'Silicate glass that rings when the wind crosses it.',
}
export const GIANTS = new Set(['Gas', 'IceGiant', 'Ringed', 'HotJupiter'])

// Moon types. value = what a colony or outpost on a world gains from each moon of the type.
export const MOON_TYPES = [
  { id: 'icy',        name: 'Regular icy moon',        w: 6, ore: 1, hull: 0, xp: 0,   note: 'Water ice and old craters.' },
  { id: 'captured',   name: 'Captured asteroid',       w: 4, ore: 2, hull: 0, xp: 0,   note: 'A small irregular rock on a wild orbit: easy ore.' },
  { id: 'geyser',     name: 'Cryovolcanic geyser moon', w: 2, ore: 2, hull: 1, xp: 0,  note: 'Plumes of brine from a warm interior, like Enceladus.' },
  { id: 'subocean',   name: 'Subsurface ocean moon',   w: 2, ore: 0, hull: 3, xp: 0,   note: 'A global sea beneath the ice, like Europa.' },
  { id: 'tidalfire',  name: 'Tidally heated volcanic moon', w: 2, ore: 3, hull: 0, xp: 0, note: 'Squeezed by its planet into constant eruption, like Io.' },
  { id: 'hazy',       name: 'Hazy methane moon',       w: 2, ore: 1, hull: 1, xp: .2, note: 'Orange smog and hydrocarbon lakes, like Titan.' },
  { id: 'retrograde', name: 'Retrograde captive',      w: 1, ore: 1, hull: 1, xp: 0,   note: 'Orbits backwards: a captured dwarf, like Triton.' },
  { id: 'shepherd',   name: 'Ring shepherd',           w: 2, ore: 1, hull: 0, xp: .1,  note: 'Herds a planetary ring, like Prometheus.' },
  { id: 'trojan',     name: 'Trojan co-orbital',       w: 1, ore: 1, hull: 1, xp: 0,   note: 'Shares an orbit, leading or trailing by sixty degrees.' },
  { id: 'binary',     name: 'Contact binary',          w: 1, ore: 2, hull: 0, xp: 0,   note: 'Two lobes touching, like Arrokoth.' },
  { id: 'rubble',     name: 'Rubble pile',             w: 2, ore: 1, hull: 0, xp: 0,   note: 'Gravel held together by its own weak gravity.' },
  { id: 'submoon',    name: 'Moonmoon',                w: .5, ore: 0, hull: 0, xp: .3, note: 'A moon that has its own moon. Rare and unstable.' },
]
const MW = MOON_TYPES.reduce((a, m) => a + m.w, 0)
export function moonTypesFor(seed, j, n) {
  const out = []
  for (let k = 0; k < Math.min(6, n); k++) {
    let x = hash(seed, 0x300 + j * 37 + k * 7) * MW
    for (const m of MOON_TYPES) { x -= m.w; if (x < 0) { out.push(m.id); break } }
  }
  return out
}
export const moonById = id => MOON_TYPES.find(m => m.id === id)
export function siteValue(p) {
  const m = (p.moonTypes || []).map(moonById).filter(Boolean)
  return { ore: m.reduce((a, x) => a + x.ore, 0), hull: m.reduce((a, x) => a + x.hull, 0), xp: m.reduce((a, x) => a + x.xp, 0) }
}
export function selfCheck() {
  const t = moonTypesFor(171, 2, 6)
  return STARBASES.length === 7 && STRATAGEMS.length === 9 && PLANET_CLASSES.length === 22 && t.length === 6 && t.every(moonById)
}
