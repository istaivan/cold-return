// Cold Return • live/fauna/lore.js
// Original exobiology-inspired fictional species descriptions (<= 160 chars each), including v0.53 machine & cyborg forms.

export const KINDS = ['ice', 'ocean', 'volcanic', 'cloud'];

const ENTRIES = {
  ice: {
    name: 'Cryosiphon Borealis',
    description:
      'Antifreeze-veined Kuiper brine drifters inspired by Earth ice-worms. They consider -220°C sweater weather and settle border disputes with polite comets.',
  },
  ocean: {
    name: 'Bathycorona Ventis',
    description:
      'Abyssal siphonophore-kin raised beside hydrothermal chimneys. They speak in bioluminescent blinks and find dry land a deeply suspicious rumor.',
  },
  volcanic: {
    name: 'Pyroclast Ferrum',
    description:
      'Iron-plated lithotrophs inspired by deep-sea scaly-foot snails. They dine on hot basalt, nap on caldera rims, and think ice is an elaborate prank.',
  },
  cloud: {
    name: 'Aeronaut Nimbus',
    description:
      'Buoyant stratosphere floaters echoing barophilic aeroplankton. Kept aloft by warm hydrogen sacs, they treat gravity as a tedious clerical error.',
  },
};

// v0.55 (claude): body-plan lore. A species is named for its world and described by its body plan.
const CLADE_ENTRIES = {
  aquatic: ['Ventis', 'Finned and mantled swimmers of deep water. They argue in pressure waves and regard dry land as a myth told to frighten hatchlings.'],
  terrestrial: ['Ferox', 'Warm-blooded land animals of hide and claw. They hunt in packs or stand in herds, and remember every insult for a hundred winters.'],
  insectoid: ['Formicae', 'A chitin hive of castes: workers, soldiers, a brooding queen. No single one of them minds dying; the hive minds very much.'],
  avian: ['Raptoria', 'Hollow-boned flyers with eyes like telescopes. They nest on cliffs, see a comet three years out, and never forget a face.'],
  floater: ['Nimbus', 'Gas-sac drifters trailing feeding veils. Diffuse, patient and everywhere at once; they treat gravity as a tedious clerical error.'],
  lithic: ['Lithos', 'Slow minds grown in crystal and basalt. A thought takes a season; a grudge takes an age. They are very good at grudges.'],
};
const WORLD_ROOT = { ice: 'Cryo', ocean: 'Bathy', volcanic: 'Pyro', cloud: 'Aero', desert: 'Psammo', jungle: 'Hylo', crystal: 'Krystallo' };

const MACHINE_ENTRY = {
  name: 'Axiom Chorus MK-IX',
  description:
    'Self-forged orbital automata that outlived their makers by four eons. They speak in pure carrier waves and file poetry under thermal maintenance.',
};

const CYBORG_ENTRIES = {
  ice: {
    name: 'Cryosiphon Grafted',
    description:
      'Kuiper brine drifters fitted with superconducting radiator ribs and optic arrays. Half frost-biology, half telemetry, fully committed to throwing ice.',
  },
  ocean: {
    name: 'Bathycorona Wired',
    description:
      'Abyssal vent-kin laced with titanium hydro-conduits and sonar masts. Their bioluminescent debates now double as encrypted fleet bandwidth.',
  },
  volcanic: {
    name: 'Pyroclast Crucible',
    description:
      'Iron-shelled lithotrophs who bolted turbine exhausts directly onto their carapaces. Doctors objected; the caldera engineers overruled them.',
  },
  cloud: {
    name: 'Aeronaut Vectored',
    description:
      'Stratospheric floaters augmented with ion-thruster ribs and gyro-crowns. They still resent gravity, now with measurable thrust to prove it.',
  },
};

const FALLBACK = {
  name: 'Exomorph Incognita',
  description:
    'An uncatalogued extremophile thriving where chemistry said no. Biologists filed three footnotes, two apologies, and a grant renewal.',
};

/**
 * Returns fictional species lore for a biome kind ('ice'|'ocean'|'volcanic'|'cloud'),
 * optionally tailored by { machine, cyborg, phage, phageTraits } flags. Guaranteed description <= 160 chars.
 */
export function lore(kind, opts = null) {
  const key = typeof kind === 'string' ? kind.toLowerCase() : '';
  let entry = ENTRIES[key] || FALLBACK;
  const ce = opts && opts.clade && CLADE_ENTRIES[opts.clade];
  if (ce) entry = { name: (WORLD_ROOT[key] || 'Exo') + '-' + ce[0].toLowerCase() + ' ' + (opts.archetype || ce[0]), description: ce[1] };
  if (opts && opts.machine) entry = MACHINE_ENTRY;
  else if (opts && opts.cyborg && CYBORG_ENTRIES[key]) entry = CYBORG_ENTRIES[key];
  const phage = opts && Number(opts.phage) > 0 ? Math.floor(Number(opts.phage)) : 0;
  let name = entry.name;
  let desc = entry.description;
  if (phage > 0) {
    const traits = Array.isArray(opts.phageTraits) && opts.phageTraits.length
      ? opts.phageTraits.slice(-2).join(' + ')
      : 'Spore-Crowned';
    name = `${entry.name} [Phage ×${phage}]`;
    desc = opts.machine
      ? `Bio-phage bloom colonized their chassis (${traits}). Emerald mycelial filaments now bridge logic plates and optic relays.`
      : `Visibly mutated by ${phage} bio-phage comet strike${phage > 1 ? 's' : ''} (${traits}): glowing spore-fronds and chimeric cysts reshape their native anatomy.`;
  }
  return {
    name,
    description: desc.length <= 160 ? desc : desc.slice(0, 159) + '…',
  };
}
