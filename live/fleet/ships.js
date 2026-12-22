// Cold Return • live/fleet/ships.js
// Galactic Civilizations II / III inspired modular 3D ship designer & deterministic auto-fought battle engine.
// 7 hulls × 6 drives × 8 weapons × 6 defenses × 6 utility/wing modules × 4 roles = 48,384+ procedural 3D ship designs,
// logically shaped by species genetics (ice, ocean, volcanic, cloud, machine, cyborg), mutations, and Serendipity era.

import { CLADES } from '../fauna/clades.js';
// v0.55: the body plan dresses the hull (fins, horns, chitin segments, wings, gas sacs, crystals) and tilts the stats:
// insects field more hulls of less weight, birds are fast and hard to hit, land animals hit and soak hard,
// aquatics knit their hulls, floaters drift out of the line of fire, living stone carries heavy shields.
export const CLADE_TRAITS = {
  aquatic:     { atk: 0, def: 1, spd: 0, hp: 4,  sh: 0, regen: 2, ev: 0,    label: 'Knitting shell hulls' },
  terrestrial: { atk: 2, def: 1, spd: 0, hp: 8,  sh: 0, regen: 0, ev: 0,    label: 'Horned ram hulls' },
  insectoid:   { atk: 1, def: 0, spd: 1, hp: -4, sh: 0, regen: 1, ev: .02,  label: 'Brood swarms' },
  avian:       { atk: 1, def: 0, spd: 3, hp: -2, sh: 0, regen: 0, ev: .07,  label: 'Swept-wing raiders' },
  floater:     { atk: 0, def: 0, spd: 1, hp: 0,  sh: 2, regen: 1, ev: .06,  label: 'Drifting sac-ships' },
  lithic:      { atk: 0, def: 2, spd: -1, hp: 6, sh: 4, regen: 0, ev: 0,    label: 'Crystal monoliths' },
};
const BIOME_BONUS = { ocean: { hp: 6 }, volcanic: { hp: 8 }, desert: { hp: 5, atk: 1 }, jungle: { hp: 4, regen: 1 }, crystal: { hp: 3, sh: 2 }, cloud: { spd: 2, ev: .06 } };
export const HULLS = [
  { id: 'dart',      label: 'Spear Dart',     atk: 3, def: 1, spd: 5, hp: 18, pref: ['cloud', 'ice'] },
  { id: 'cathedral', label: 'Spire Hull',     atk: 4, def: 4, spd: 2, hp: 32, pref: ['ice', 'volcanic'] },
  { id: 'nautilus',  label: 'Pelagic Shell',  atk: 2, def: 5, spd: 3, hp: 34, pref: ['ocean'] },
  { id: 'monolith',  label: 'Basalt Block',   atk: 5, def: 5, spd: 1, hp: 38, pref: ['volcanic', 'machine'] },
  { id: 'ring',      label: 'Torus Frame',    atk: 3, def: 3, spd: 4, hp: 26, pref: ['machine', 'cloud'] },
  { id: 'carrier',   label: 'Hive Carrier',   atk: 4, def: 3, spd: 2, hp: 30, pref: ['ocean', 'ice', 'machine'] },
  { id: 'saucer',    label: 'Starfleet Disc', atk: 5, def: 4, spd: 5, hp: 35, pref: ['cloud', 'ocean', 'ice'] },
];

export const DRIVES = [
  { id: 'chem',     label: 'Chemical Bell',    minSeren: 0.00, minTech: 0, spd: 1, ev: 0.04, glow: '#ffaa55' },
  { id: 'nuclear',  label: 'Nuclear Pulse',    minSeren: 0.15, minTech: 2, spd: 2, ev: 0.07, glow: '#ffd266' },
  { id: 'ion',      label: '3000 AD Ion Grid', minSeren: 0.35, minTech: 3, spd: 3, ev: 0.11, glow: '#4ce8ff' },
  { id: 'vasimr',   label: 'Plasma VASIMR',    minSeren: 0.50, minTech: 4, spd: 4, ev: 0.14, glow: '#78b8ff' },
  { id: 'torch',    label: 'Fusion Torch',     minSeren: 0.65, minTech: 6, spd: 5, ev: 0.17, glow: '#ff8a5c' },
  { id: 'warp',     label: 'Warp Nacelles',    minSeren: 0.85, minTech: 7, spd: 7, ev: 0.22, glow: '#7cf6ff' },
];

export const WEAPONS = [
  { id: 'rail',     label: 'Mass Driver',      kind: 'kinetic', atk: 5, range: 3, col: '#b8e8ff', pref: ['ice', 'volcanic'] },
  { id: 'nuke',     label: 'Nuclear Torpedo',  kind: 'missile', atk: 7, range: 4, col: '#ffae44', pref: ['volcanic', 'ice'] },
  { id: 'laser',    label: 'Pulse Laser',      kind: 'beam',    atk: 5, range: 3, col: '#5df4ff', pref: ['cloud', 'machine'] },
  { id: 'plasma',   label: 'Magma Lance',      kind: 'plasma',  atk: 7, range: 2, col: '#ff6644', pref: ['volcanic'] },
  { id: 'flak',     label: 'PD Interceptor',   kind: 'kinetic', atk: 4, range: 2, col: '#9ee8ff', pref: ['ice', 'ocean'] },
  { id: 'cryo',     label: 'Cryo Shard Gun',   kind: 'kinetic', atk: 6, range: 3, col: '#7ef6ff', pref: ['ice'] },
  { id: 'bio',      label: 'Spore Disruptor',  kind: 'beam',    atk: 5, range: 3, col: '#58ffa8', pref: ['ocean'] },
  { id: 'photon',   label: 'Photon Torpedo',   kind: 'missile', atk: 8, range: 4, col: '#84e8ff', pref: ['cloud', 'machine', 'ocean'] },
];

export const DEFENSES = [
  { id: 'whipple',  label: 'Whipple Bumper',   def: 2, sh: 0,  regen: 0, pref: ['ice', 'cloud'] },
  { id: 'basalt',   label: 'Basalt Plating',   def: 5, sh: 2,  regen: 0, pref: ['volcanic'] },
  { id: 'mirror',   label: 'Mirror Scales',    def: 4, sh: 5,  regen: 0, pref: ['ice', 'machine'] },
  { id: 'emshield', label: 'EM Deflector',     def: 3, sh: 8,  regen: 1, pref: ['cloud', 'machine'] },
  { id: 'biocara',  label: 'Regen Carapace',   def: 4, sh: 4,  regen: 4, pref: ['ocean'] },
  { id: 'phase',    label: 'Phase Matrix',     def: 5, sh: 10, regen: 2, pref: ['machine', 'cloud', 'ice'] },
];

export const MODULES = [
  { id: 'radiator', label: 'Radiator Vanes',   atk: 1, def: 1, spd: 1, ability: { code: 'thermal',  name: 'Thermal Overdrive', desc: '+25% weapon volley every 2nd round' } },
  { id: 'dish',     label: 'Deep Radar Dish',  atk: 2, def: 0, spd: 1, ability: { code: 'lock',     name: 'Aperture Lock',     desc: 'Bypasses 40% of enemy evasion' } },
  { id: 'pylons',   label: 'Armored Pylons',   atk: 0, def: 3, spd: 0, ability: { code: 'bulwark',  name: 'Aegis Screen',      desc: 'Absorbs first 6 damage per round' } },
  { id: 'bays',     label: 'Drone Bays',       atk: 2, def: 1, spd: 0, ability: { code: 'swarm',    name: 'Interceptor Swarm', desc: 'Fires bonus point-defense & strike darts' } },
  { id: 'spores',   label: 'Symbiont Pods',    atk: 1, def: 2, spd: 0, ability: { code: 'regen',    name: 'Bio-Hull Knit',     desc: 'Repairs 4 hull each round during battle' } },
  { id: 'crown',    label: 'Sensor Crown',     atk: 1, def: 1, spd: 2, ability: { code: 'ecm',      name: 'Carrier Scramble',  desc: 'Disrupts rival targeting (-18% hit)' } },
];

export const ROLES = [
  { id: 'escort',      label: 'Escort',      scale: 0.72, mult: 0.80 },
  { id: 'destroyer',   label: 'Destroyer',   scale: 0.96, mult: 1.00 },
  { id: 'cruiser',     label: 'Cruiser',     scale: 1.24, mult: 1.28 },
  { id: 'dreadnought', label: 'Dreadnought', scale: 1.56, mult: 1.62 },
];

export const COMBINATION_SPACE = HULLS.length * DRIVES.length * WEAPONS.length * DEFENSES.length * MODULES.length * ROLES.length;

function h32(seed, salt) {
  let h = Math.imul((seed ^ salt) >>> 0, 0x9e3779b1) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b) >>> 0;
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

function pickWeighted(list, tag, seed, salt) {
  const weighted = [];
  for (const item of list) {
    const w = item.pref && item.pref.includes(tag) ? 3 : 1;
    for (let i = 0; i < w; i++) weighted.push(item);
  }
  return weighted[Math.floor(h32(seed, salt) * weighted.length) % weighted.length];
}

const PREFIXES = {
  ice:      ['Rime', 'Glacier', 'Cryo', 'Hoar', 'Boreal', 'Frost'],
  ocean:    ['Abyssal', 'Tidal', 'Pelagic', 'Brine', 'Vent', 'Coral'],
  volcanic: ['Basalt', 'Caldera', 'Cinder', 'Obsidian', 'Forge', 'Magma'],
  cloud:    ['Nimbus', 'Zephyr', 'Strato', 'Gale', 'Aether', 'Squall'],
  machine:  ['Axiom', 'Vector', 'Lattice', 'Cipher', 'Null', 'Relay'],
  desert:   ['Dune', 'Mirage', 'Sirocco', 'Ochre', 'Mesa', 'Scarab'],
  jungle:   ['Canopy', 'Thorn', 'Liana', 'Verdant', 'Root', 'Bloom'],
  crystal:  ['Prism', 'Facet', 'Geode', 'Quartz', 'Lattice', 'Chime'],
};
const NOUNS = ['Spear', 'Warden', 'Vanguard', 'Cutter', 'Bastion', 'Lancer', 'Arbiter', 'Halberd'];

export function speciesPalette(c) {
  if (c.machine) return { hull: '#586274', trim: '#ff6648', glow: '#ff9044', accent: '#ffd080' };
  if (c.kind === 'desert') return { hull: '#6a5438', trim: '#ffc46a', glow: '#ffe09a', accent: '#fff0c8' };
  if (c.kind === 'jungle') return { hull: '#2e4a2c', trim: '#7cff8e', glow: '#b8ff7a', accent: '#e8ffd0' };
  if (c.kind === 'crystal') return { hull: '#3e3460', trim: '#c69cff', glow: '#e6c8ff', accent: '#ffffff' };
  if (c.kind === 'ocean') return { hull: '#225884', trim: '#52f0ff', glow: '#66ffd8', accent: '#a8f8ff' };
  if (c.kind === 'volcanic') return { hull: '#3d3034', trim: '#ff7b48', glow: '#ffaa44', accent: '#ffd57a' };
  if (c.kind === 'cloud') return { hull: '#445882', trim: '#8ad8ff', glow: '#a8f2ff', accent: '#ffbe88' };
  return { hull: '#386284', trim: '#7cf4ff', glow: '#54e8ff', accent: '#d8fbff' };
}

/**
 * Procedurally designs a civilization's modular 3D fleet roster (Escort..Dreadnought + Close-Orbit Defense Station),
 * shaped by species genetics, cyborg/machine traits, mutation deck, serendipity, and tech level.
 */
export function designFleet(s, side) {
  const c = s.civs[side];
  const seren = Number.isFinite(s.serendipity) ? s.serendipity : 0.5;
  const tag = c.machine ? 'machine' : c.kind;
  const clade = c.machine ? null : CLADES[c.clade] || null;
  const ct = (!c.machine && CLADE_TRAITS[c.clade]) || { atk: 0, def: 0, spd: 0, hp: 0, sh: 0, regen: 0, ev: 0 };
  const bb = BIOME_BONUS[c.kind] || {};
  const baseSeed = ((s.seed | 0) ^ (side ? 0x51a7f1 : 0x19c3b5)) >>> 0;

  // Drive tier follows Serendipity + Tech era
  const eligibleDrives = DRIVES.filter((d) => seren >= d.minSeren - 0.02 && c.tech >= d.minTech);
  const drive = eligibleDrives.length ? eligibleDrives[eligibleDrives.length - 1] : DRIVES[0];

  // Mutation deck bonuses logically alter ship modules & capabilities
  const deck = c.deck || [];
  const hasMirror = deck.includes(0);   // Mirror scales
  const hasGlass  = deck.includes(1);   // Glass marrow
  const hasTidal  = deck.includes(2);   // Tidal ears
  const hasFins   = deck.includes(4);   // Vacuum fins
  const hasSpiral = deck.includes(5);   // Spiral shell
  const hasEyes   = deck.includes(7);   // Snow eyes

  const pal = speciesPalette(c);
  const classes = ROLES.map((role, idx) => {
    const salt = (idx + 1) * 7919;
    // Starfleet saucer opens at high serendipity + high tech
    const hullPool = (seren >= 0.78 && c.tech >= 6) ? HULLS : HULLS.filter((h) => h.id !== 'saucer');
    const cladeHulls = clade ? hullPool.filter((h) => clade.ship.hulls.includes(h.id)) : [];
    const hull = cladeHulls.length && h32(baseSeed, salt + 13) < 0.7 ? cladeHulls[Math.floor(h32(baseSeed, salt + 17) * cladeHulls.length) % cladeHulls.length] : pickWeighted(hullPool, tag, baseSeed, salt + 11);

    const wPool = (seren >= 0.75 && c.tech >= 6) ? WEAPONS : WEAPONS.filter((w) => w.id !== 'photon');
    const weapon = pickWeighted(wPool, tag, baseSeed, salt + 23);

    const dPool = (seren >= 0.65 && c.tech >= 5) ? DEFENSES : DEFENSES.filter((d) => d.id !== 'phase');
    const defense = hasMirror && idx === 1 ? DEFENSES[2] : hasSpiral && idx === 2 ? DEFENSES[3] : pickWeighted(dPool, tag, baseSeed, salt + 37);

    const mod = hasEyes && idx === 0 ? MODULES[1] : hasFins && idx === 1 ? MODULES[0] : MODULES[Math.floor(h32(baseSeed, salt + 53) * MODULES.length)];

    const prefList = clade && h32(baseSeed, salt + 67) < 0.6 ? clade.names : (PREFIXES[tag] || PREFIXES.ice);
    const pname = prefList[Math.floor(h32(baseSeed, salt + 71) * prefList.length)];
    const nname = NOUNS[Math.floor(h32(baseSeed, salt + 89) * NOUNS.length)];

    const atk = Math.round((hull.atk + weapon.atk + mod.atk + c.tech * 0.8 + (hasGlass ? 3 : 0) + (c.machine ? 2 : 0) + ct.atk + (bb.atk || 0)) * role.mult);
    const def = Math.round((hull.def + defense.def + mod.def + (hasMirror ? 2 : 0) + (hasSpiral ? 2 : 0) + ct.def) * role.mult);
    const spd = Math.round((hull.spd + drive.spd + mod.spd + (hasFins ? 2 : 0) + (bb.spd || 0) + ct.spd) * (idx === 0 ? 1.15 : 0.95));
    const hp  = Math.round((hull.hp + defense.sh * 1.6 + (bb.hp || 0) + ct.hp) * role.mult);
    const rating = Math.round(atk * 1.25 + def * 1.1 + spd * 0.85 + c.tech * 1.5 + seren * 4);

    // Procedural cosmetic component layout seed (thousands of visual variations in 3D!)
    const visual = {
      hullId: hull.id,
      driveId: drive.id,
      weaponId: weapon.id,
      defenseId: defense.id,
      moduleId: mod.id,
      wingCount: c.kind === 'cloud' ? 4 : c.kind === 'ice' ? 3 : 2,
      nacelles: drive.id === 'warp' || drive.id === 'torch' ? 2 : drive.id === 'ion' ? 3 : 1,
      turrets: 1 + idx,
      finSweep: (h32(baseSeed, salt + 101) - 0.5) * 0.9,
      elongation: 0.85 + h32(baseSeed, salt + 113) * 0.75,
      cyborg: !!c.cyborg,
      machine: !!c.machine,
      species: c.kind,
      clade: c.machine ? 'machine' : c.clade || null,
      dress: c.machine ? 'machine' : clade ? clade.ship.dress : null,
      scale: role.scale,
      palette: pal,
    };

    return {
      id: `${side}-${role.id}`,
      role: role.id,
      roleLabel: role.label,
      name: `${pname} ${nname}`,
      hull: hull.label,
      drive: drive.label,
      weapon: weapon.label,
      weaponKind: weapon.kind,
      weaponColor: weapon.col,
      defense: defense.label,
      module: mod.label,
      ability: mod.ability,
      atk, def, spd, hp,
      shield: defense.sh + (hasSpiral ? 4 : 0) + ct.sh + (bb.sh || 0),
      regen: defense.regen + (c.kind === 'ocean' ? 2 : 0) + (mod.ability.code === 'regen' ? 4 : 0) + ct.regen + (bb.regen || 0),
      evasion: Math.min(0.45, drive.ev + (hasFins ? 0.06 : 0) + (hasTidal ? 0.04 : 0) + (bb.ev || 0) + ct.ev),
      rating,
      visual,
    };
  });

  const unlockedRoles = c.tech >= 7 ? 4 : c.tech >= 5 ? 3 : c.tech >= 3 ? 2 : 1;
  const activeClasses = classes.slice(0, unlockedRoles);
  const pd = c.pd || 0;
  const station = pd > 0 ? {
    style: c.machine ? 'machine' : clade ? clade.base.style : 'orbital',
    name: `${c.name} Close-Orbit Bastion`,
    count: pd,
    atk: 6 + pd * 3 + c.tech,
    hp: 30 + pd * 16,
    weaponColor: side ? '#ff9848' : '#5df4ff',
  } : null;

  const avgRating = activeClasses.reduce((a, x) => a + x.rating, 0) / activeClasses.length;
  return {
    side,
    civName: c.name,
    geneticsTag: c.machine ? 'Machine Matrix' : c.cyborg ? `${c.kind} Cyborg` : `${c.kind} Exobiology`,
    cladeTag: c.machine ? 'Machine' : clade ? `${clade.label} • ${(CLADE_TRAITS[c.clade] || {}).label || ''}` : '',
    baseStyle: c.machine ? 'machine' : clade ? clade.base.style : 'orbital',
    driveEra: drive.label,
    classes: activeClasses,
    allClasses: classes,
    station,
    totalPower: Math.round(avgRating * Math.max(1, c.ships) + pd * 12),
    palette: pal,
  };
}

/**
 * GalCiv 2/3-style deterministic auto-fought modular fleet battle resolver.
 * Computes round-by-round volleys, bespoke ability triggers, PD defense fire,
 * ship losses, and planetary hull damage while keeping campaign balance healthy.
 */
export function resolveAutoBattle(s, playerForm, enemyForm, seed = 1) {
  const fleets = [designFleet(s, 0), designFleet(s, 1)];
  const edge = [0, 1, -1][(playerForm - enemyForm + 3) % 3]; // +1 player counters, -1 enemy counters
  const rng = (() => {
    let x = ((seed | 0) ^ 0x731a5e) >>> 0;
    return () => { x = (Math.imul(1664525, x) + 1013904223) >>> 0; return x / 4294967296; };
  })();

  // Build combat squadrons (up to 12 rendered vessels per side, backed by total ship pool)
  const buildSquad = (side) => {
    const c = s.civs[side];
    const f = fleets[side];
    const total = Math.max(1, c.ships);
    const slots = Math.min(10, Math.max(2, total));
    const units = [];
    for (let i = 0; i < slots; i++) {
      const bp = f.classes[i % f.classes.length];
      units.push({
        id: `${side}-${i}`,
        side,
        bp,
        hp: bp.hp + (side === 0 && edge > 0 ? 8 : side === 1 && edge < 0 ? 8 : 0),
        maxHp: bp.hp,
        shield: bp.shield + (c.shield || 0) * 2,
        alive: true,
      });
    }
    if (f.station) {
      units.push({
        id: `${side}-pd`,
        side,
        bp: {
          ...f.classes[0],
          name: f.station.name,
          role: 'station',
          roleLabel: 'Orbital PD',
          weaponKind: 'beam',
          weaponColor: f.station.weaponColor,
          atk: f.station.atk,
          ability: { code: 'bulwark', name: 'Orbital Flak', desc: 'Close-orbit defense fire' },
        },
        hp: f.station.hp,
        maxHp: f.station.hp,
        shield: 8 + (c.pd || 0) * 3,
        alive: true,
        isStation: true,
      });
    }
    return units;
  };

  const squads = [buildSquad(0), buildSquad(1)];
  const rounds = [];
  const highlights = [];

  for (let r = 1; r <= 5; r++) {
    const events = [];
    const aAlive = squads[0].filter((u) => u.alive);
    const bAlive = squads[1].filter((u) => u.alive);
    if (!aAlive.length || !bAlive.length) break;

    // Sort all alive ships by speed for GalCiv initiative order
    const order = [...aAlive, ...bAlive].sort((u, v) => (v.bp.spd || 1) - (u.bp.spd || 1));
    for (const u of order) {
      if (!u.alive) continue;
      const foes = squads[1 - u.side].filter((x) => x.alive);
      if (!foes.length) break;
      // v0.55: targeting follows the attacker's doctrine (the roll is always drawn, so the stream stays in step)
      const pickR = rng();
      const doc = s.civs[u.side].doctrine;
      const by = (f) => foes.reduce((p, q) => (f(q) < f(p) ? q : p));
      const target = doc === 'pack' ? by((x) => x.hp)                                   // run down the weak one
        : doc === 'aerie' ? by((x) => -(x.bp.atk || 0))                                  // stoop on the biggest gun
        : doc === 'stone' && foes.some((x) => x.isStation) ? foes.find((x) => x.isStation) // siege the fortress
        : doc === 'calculus' ? by((x) => x.hp / Math.max(1, (x.bp.atk || 1)))             // cheapest kill per threat
        : foes[Math.floor(pickR * foes.length)];

      // Regeneration ability
      if (u.bp.regen > 0 && u.hp < u.maxHp) {
        u.hp = Math.min(u.maxHp, u.hp + u.bp.regen);
      }

      const formBonus = (u.side === 0 ? edge : -edge) * 0.22;
      const overdrive = u.bp.ability.code === 'thermal' && r % 2 === 0 ? 1.25 : 1.0;
      const swarmBonus = u.bp.ability.code === 'swarm' ? 1.15 : 1.0;
      let ev = target.bp.evasion || 0.08;
      if (u.bp.ability.code === 'lock') ev *= 0.6;
      if (target.bp.ability.code === 'ecm') ev += 0.14;

      const missed = rng() < Math.min(0.5, ev);
      let dmg = 0;
      if (!missed) {
        const raw = u.bp.atk * (1 + formBonus) * overdrive * swarmBonus * (0.82 + rng() * 0.36);
        const armor = Math.max(0, (target.bp.def || 0) * 0.28);
        const bulwark = target.bp.ability.code === 'bulwark' ? 4 : 0;
        dmg = Math.max(2, Math.round(raw - armor - bulwark));
        if (target.shield > 0) {
          const abs = Math.min(target.shield, dmg);
          target.shield -= abs;
          dmg = Math.max(1, dmg - Math.floor(abs * 0.75));
        }
        target.hp -= dmg;
        if (target.hp <= 0) {
          target.hp = 0;
          target.alive = false;
        }
      }

      events.push({
        from: u.id,
        to: target.id,
        side: u.side,
        weaponKind: u.bp.weaponKind,
        color: u.bp.weaponColor,
        dmg,
        missed,
        killed: !target.alive,
        ability: (overdrive > 1 || swarmBonus > 1) ? u.bp.ability.name : '',
      });
      if (!target.alive && highlights.length < 4) {
        highlights.push(`${u.bp.name} destroyed ${target.bp.name} (${u.bp.weapon})`);
      }
    }

    rounds.push({
      round: r,
      events,
      alive: [squads[0].filter((x) => x.alive).length, squads[1].filter((x) => x.alive).length],
    });
  }

  // Combine fleet count, modular ship quality, close-orbit PD, and formation edge for campaign impact
  const aLeft = squads[0].filter((x) => x.alive && !x.isStation).length;
  const bLeft = squads[1].filter((x) => x.alive && !x.isStation).length;
  const aBase = s.civs[0].ships;
  const bBase = s.civs[1].ships;
  const qualEdge = (fleets[0].totalPower - fleets[1].totalPower) / Math.max(40, fleets[0].totalPower + fleets[1].totalPower) * 8;
  const diff = Math.round((aBase - bBase) + edge * 6 + qualEdge + (aLeft - bLeft) * 0.7);
  const winner = diff > 0 ? 0 : diff < 0 ? 1 : -1;
  const hullDamage = diff ? Math.min(42, 10 + Math.abs(diff) * 2) : 0;
  const survivors = [
    Math.floor(aBase * (winner === 1 ? 0.34 : 0.60)),
    Math.floor(bBase * (winner === 0 ? 0.34 : 0.60)),
  ];

  const mvp = fleets[winner >= 0 ? winner : 0].classes.at(-1);
  const summary = winner >= 0
    ? `${fleets[winner].civName} ${mvp.name} (${mvp.ability.name}) won the engagement • ${hullDamage} planetary damage`
    : `Standoff between ${fleets[0].driveEra} and ${fleets[1].driveEra} squadrons`;

  return { winner, diff, hullDamage, survivors, rounds, highlights, summary, fleets, squads };
}

export function selfCheck() {
  const mockState = {
    seed: 171,
    serendipity: 0.72,
    civs: [
      { name: 'Ionvora', kind: 'ice', tech: 5, ships: 6, shield: 2, pd: 2, deck: [0, 4] },
      { name: 'Khedra', kind: 'volcanic', tech: 5, ships: 5, shield: 1, pd: 1, deck: [1], machine: 0 },
    ],
  };
  const f0 = designFleet(mockState, 0);
  const f1 = designFleet(mockState, 1);
  const res = resolveAutoBattle(mockState, 1, 0, 42);
  return COMBINATION_SPACE > 40000 && f0.classes.length >= 2 && f1.classes.length >= 2 && res.rounds.length >= 1 && typeof res.summary === 'string';
}
