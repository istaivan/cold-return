// Cold Return • live/fauna/clades.js (v0.55)
// The body plan of a species is its own axis, separate from the world it evolved on. A volcanic world may raise
// hive insects, burrowing beasts or living stone; a cloud world raises floaters and birds. The body plan sets
// what the species looks like, how its ships and starbases are built, how its leaders sound, and how its AI fights:
// the doctrine mirrors the mentality of the organism (a hive spends bodies, a pack waits for the weak one, a herd
// closes ranks, a raptor stoops on what it has seen, a tide arrives all at once, a drift spreads everywhere,
// stone endures, a machine computes the counter).
// Seed-hashed: choosing a clade never touches the campaign dice.
const hash = (seed, salt) => { let h = Math.imul((seed ^ salt) >>> 0, 0x9e3779b1) >>> 0; h = Math.imul(h ^ h >>> 15, 0x85ebca6b) >>> 0; return ((h ^ h >>> 13) >>> 0) / 4294967296 }

// Worlds a civilization can rise on. tex = planet texture class (live/space/textures.js).
export const BIOMES = {
  ice:      { label: 'Frozen crust',       tex: 'Ice',      voice: 'ice',      hail: 'h0.',         sky: 0x071324, ground: 0x1e3852, accent: '#9fe3ff' },
  ocean:    { label: 'Ocean world',        tex: 'Ocean',    voice: 'ocean',    hail: 'h.ocean.',    sky: 0x071a2c, ground: 0x123254, accent: '#6fd8ff' },
  volcanic: { label: 'Volcanic world',     tex: 'Volcanic', voice: 'volcanic', hail: 'h.volcanic.', sky: 0x1a0b09, ground: 0x2d2022, accent: '#ffae6b' },
  cloud:    { label: 'Cloud-deck moon',    tex: 'Cloud',    voice: 'cloud',    hail: 'h.cloud.',    sky: 0x101d32, ground: 0x283c58, accent: '#cfe6ff' },
  desert:   { label: 'Desert world',       tex: 'Desert',   voice: 'volcanic', hail: 'h.desert.',   sky: 0x2a1a0c, ground: 0x6a4a26, accent: '#ffcf86' },
  jungle:   { label: 'Jungle world',       tex: 'Swamp',    voice: 'ocean',    hail: 'h.jungle.',   sky: 0x0b1c12, ground: 0x1d3a1e, accent: '#8dffa4' },
  crystal:  { label: 'Crystal world',      tex: 'Crystal',  voice: 'ice',      hail: 'h.crystal.',  sky: 0x140c24, ground: 0x2e2448, accent: '#d6b8ff' },
}
export const BIOME_KEYS = Object.keys(BIOMES)

// Formations: 0 Lance beats 2 Flank, 1 Screen beats 0 Lance, 2 Flank beats 1 Screen.
export const DOCTRINES = {
  tide:     { name: 'Tidal Patience',    form: 1, bias: .5,  launch: .9,  deflect: 1.6, scan: 1,   missile: .8,  colony: 1.1, fleet: 1,   pd: 1.2, shield: 1,   repair: 1,   base: ['tug', 'mirror'],      strat: ['decoy', 'dark'],     mind: 'It does not hurry. It holds its strikes so they land together, and turns aside what it can.' },
  pack:     { name: 'Pack Hunt',         form: 0, bias: .55, launch: 1.2, deflect: .7,  scan: 1.4, missile: 1.3, colony: .8,  fleet: 1.2, pd: .8,  shield: .8,  repair: .8,  base: ['driver', 'yard'],     strat: ['sling', 'feint'],    mind: 'It scouts for the weak one, then runs it down. Known weaknesses are struck again and again.' },
  herd:     { name: 'Herd Wall',         form: 1, bias: .6,  launch: .85, deflect: 1.3, scan: 1,   missile: .7,  colony: 1,   fleet: .9,  pd: 1.6, shield: 1.5, repair: 1.4, base: ['bastion', 'ark'],     strat: ['truce', 'decoy'],    mind: 'Horns outward. It rings itself with shields and batteries and mends before it strikes.' },
  hive:     { name: 'Hive Swarm',        form: 2, bias: .55, launch: 1.15, deflect: .8, scan: .8,  missile: 1.1, colony: 1.3, fleet: 1.6, pd: 1,   shield: .7,  repair: .6,  base: ['yard', 'tug'],        strat: ['frag', 'decoy'],     mind: 'The one does not matter. It spends hulls freely, floods the field with ships and envelops.' },
  aerie:    { name: 'Raptor Stoop',      form: 0, bias: .5,  launch: 1.05, deflect: 1,  scan: 1.8, missile: 1.4, colony: .9,  fleet: 1.1, pd: .9,  shield: .9,  repair: 1,   base: ['picket', 'driver'],   strat: ['dive', 'sling'],     mind: 'Keen-eyed. It watches from above, raids mines and colonies, and dives straight in.' },
  drift:    { name: 'Spore Drift',       form: 2, bias: .4,  launch: .9,  deflect: 1,   scan: 1,   missile: .8,  colony: 1.8, fleet: .7,  pd: 1,   shield: 1,   repair: 1.1, base: ['ark', 'picket'],      strat: ['dark', 'sabotage'],  mind: 'Diffuse and everywhere. It colonizes widely, avoids pitched battle and strikes unseen.' },
  stone:    { name: 'Geologic Patience', form: 1, bias: .55, launch: .8,  deflect: 1.2, scan: .8,  missile: .7,  colony: .9,  fleet: .9,  pd: 1.3, shield: 1.8, repair: 1.2, base: ['bastion', 'mirror'],  strat: ['frag', 'sling'],     mind: 'Slow as stone and as hard. It stacks shields, prefers mass, and outlasts.' },
  calculus: { name: 'Optimal Calculus',  form: -1, bias: .6, launch: 1,   deflect: 1.2, scan: 1.5, missile: 1.1, colony: 1,   fleet: 1.1, pd: 1.1, shield: 1,   repair: 1,   base: ['picket', 'driver', 'yard'], strat: ['feint', 'sabotage'], mind: 'It models you. In battle it picks the formation that beats the one you used last.' },
}

// Body plans. arch = 3D archetypes (live/fauna/geometry.js); ship = hull silhouette dressing; base = starbase style.
export const CLADES = {
  aquatic: {
    label: 'Aquatic', plan: 'fin, mantle and tentacle', voice: 'ocean', doctrines: ['tide'],
    arch: ['Bathycorona Medusa', 'Abyssal Nautiloid Sovereign', 'Pelagic Manta-Regent', 'Hydro-Serpent Hydra', 'Cryosiphon Nautilus'],
    ship: { hulls: ['nautilus', 'carrier'], dress: 'fins', note: 'smooth shell hulls, trailing fins and ribbed mantles' },
    base: { style: 'coral', note: 'a spiral shell station with coral spurs' },
    names: ['Tidal', 'Abyssal', 'Pelagic', 'Brine', 'Coral', 'Fathom'],
  },
  terrestrial: {
    label: 'Land animal', plan: 'four or six legs, fur, hide or scale', voice: 'beast', doctrines: ['pack', 'herd'],
    arch: ['Ursine Bulwark', 'Saurian Stalker', 'Hexapod Grazer-Lord', 'Caldera Goliath', 'Magma Wyrm-Sovereign'],
    ship: { hulls: ['monolith', 'cathedral'], dress: 'horns', note: 'armored brick hulls with horned rams and tusks' },
    base: { style: 'burrow', note: 'a walled bastion with horned ramparts and a burrow mouth' },
    names: ['Tusk', 'Pride', 'Horn', 'Hide', 'Fang', 'Stampede'],
  },
  insectoid: {
    label: 'Insectoid', plan: 'chitin, many limbs, a hive', voice: 'insect', doctrines: ['hive'],
    arch: ['Chitin Hive-Queen', 'Scarab Phalanx', 'Glacial Mantis-Stalker', 'Shatter-Moth Seraph', 'Basalt Spider-Lich', 'Pyroclast Trilobite'],
    ship: { hulls: ['carrier', 'dart'], dress: 'segments', note: 'segmented chitin hulls, mandible prows and brood bays' },
    base: { style: 'hive', note: 'a honeycomb of hexagonal cells around a brood core' },
    names: ['Brood', 'Chitin', 'Mandible', 'Drone', 'Carapace', 'Swarm'],
  },
  avian: {
    label: 'Avian', plan: 'wings, beak and talon', voice: 'avian', doctrines: ['aerie'],
    arch: ['Raptor Aerie-Lord', 'Heron Sage', 'Strix Watcher', 'Cyclone Valkyrie'],
    ship: { hulls: ['dart', 'saucer'], dress: 'wings', note: 'swept-wing darts with feathered vanes and talon pylons' },
    base: { style: 'aerie', note: 'a tall aerie spire with perch rings and wing vanes' },
    names: ['Talon', 'Plume', 'Stoop', 'Kestrel', 'Gyre', 'Pinion'],
  },
  floater: {
    label: 'Floater', plan: 'gas sacs, veils and trailing filaments', voice: 'cloud', doctrines: ['drift'],
    arch: ['Aeronaut Manta-Glider', 'Strato-Dirigible Crown', 'Baro-Kraken Sky-Jelly'],
    ship: { hulls: ['ring', 'saucer'], dress: 'sacs', note: 'gasbag lobes and long trailing filaments' },
    base: { style: 'bloom', note: 'a cluster of drifting gas-sac domes' },
    names: ['Nimbus', 'Zephyr', 'Veil', 'Drift', 'Spore', 'Aether'],
  },
  lithic: {
    label: 'Living stone', plan: 'crystal, basalt and slow growth', voice: 'ice', doctrines: ['stone'],
    arch: ['Geode Sentinel', 'Permafrost Monolith', 'Caldera Goliath'],
    ship: { hulls: ['monolith', 'cathedral'], dress: 'crystals', note: 'faceted crystal spires and basalt blocks' },
    base: { style: 'lattice', note: 'a growing crystal lattice' },
    names: ['Geode', 'Basalt', 'Obsidian', 'Lattice', 'Quartz', 'Strata'],
  },
}
export const CLADE_KEYS = Object.keys(CLADES)
// How likely each world is to raise each body plan.
const WEIGHTS = {
  ice:      { aquatic: 3, terrestrial: 3, insectoid: 3, lithic: 2, avian: 1, floater: .5 },
  ocean:    { aquatic: 6, avian: 2, terrestrial: 1.5, insectoid: 1, floater: 1 },
  volcanic: { lithic: 3, insectoid: 3, terrestrial: 3, avian: 1 },
  cloud:    { floater: 5, avian: 4, insectoid: 1 },
  desert:   { terrestrial: 4, insectoid: 4, avian: 2, lithic: 1 },
  jungle:   { terrestrial: 3, insectoid: 3, avian: 3, aquatic: 1, floater: 1 },
  crystal:  { lithic: 5, insectoid: 2, floater: 1, terrestrial: 1 },
}
export function cladeFor(seed, side, biome) {
  const w = WEIGHTS[biome] || WEIGHTS.ice, keys = Object.keys(w), tot = keys.reduce((a, k) => a + w[k], 0)
  let x = hash(seed, 0xc1ade + side * 977) * tot
  for (const k of keys) { x -= w[k]; if (x < 0) return k }
  return keys[keys.length - 1]
}
export function doctrineFor(seed, side, clade, machine) {
  if (machine) return 'calculus'
  const d = CLADES[clade]?.doctrines || ['tide']
  return d[Math.floor(hash(seed, 0xd0c7 + side * 31) * d.length) % d.length]
}
// Leader voice: the body plan sets the throat; otherwise the world does.
export function voiceFor(c, side) {
  if (c.machine) return 'machine'
  const cl = CLADES[c.clade]
  if (cl && ['beast', 'insect', 'avian'].includes(cl.voice)) return cl.voice
  if (!side) return 'ice'
  if (c.clade === 'lithic') return 'ice'
  if (c.clade === 'aquatic') return 'ocean'
  if (c.clade === 'floater') return 'cloud'
  return BIOMES[c.kind]?.voice || 'ocean'
}
export function hailPrefix(c, side) {
  if (c.machine) return 'h.machine.'
  const v = voiceFor(c, side)
  if (v === 'beast' || v === 'insect' || v === 'avian') return 'h.' + v + '.'
  return side ? (BIOMES[c.kind]?.hail || 'h.ocean.') : 'h0.'
}
// The spec every 3D view uses for a civilization, so the parade, the council and the Species card show one creature.
export function specFor(s, side, extra = {}) {
  const c = s.civs[side]
  const cl = CLADES[c.clade]
  const archetype = cl ? Math.floor(hash(s.seed, 0xa7c4 + side * 131) * cl.arch.length) : undefined
  return { seed: s.seed + side, kind: c.kind, clade: c.clade, archetype, mutations: c.deck.length, phage: c.phage || 0, enemy: !!side, machine: !!c.machine, cyborg: !!c.cyborg, ...extra }
}
export function describe(c) {
  const cl = CLADES[c.clade], d = DOCTRINES[c.doctrine]
  return { clade: cl?.label || 'Unknown', plan: cl?.plan || '', doctrine: d?.name || '', mind: d?.mind || '', ship: cl?.ship.note || '', base: cl?.base.note || '' }
}
export function selfCheck() {
  const seen = new Set()
  for (let s = 1; s < 400; s++) for (const b of BIOME_KEYS) seen.add(cladeFor(s * 7919, 1, b))
  return seen.size === CLADE_KEYS.length && CLADE_KEYS.every(k => CLADES[k].doctrines.every(d => DOCTRINES[d])) && voiceFor({ clade: 'avian', kind: 'cloud' }, 1) === 'avian'
}
