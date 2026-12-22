// Cold Return • live/fleet/quotes.js
// Historical public-domain quotations for Ship Captains (naval & land battles across all ranks & services),
// Starbase Commanders (fortress & garrison sieges), and independent Literary battle/siege passages.
// Every quote is pre-rendered across all species voices (LibriVox human-blended organic + synthetic machine)
// via Polyasset `orate` and played with War-Council-style subtitles & source attributions.

export const FLEET_QUOTES = [
  { id: 'flt.farragut', text: 'Damn the torpedoes! Full speed ahead!', speaker: 'Rear Admiral David Farragut', service: 'U.S. Navy', locus: 'Battle of Mobile Bay', year: 1864, mood: 'charge' },
  { id: 'flt.jpjones', text: 'I have not yet begun to fight!', speaker: 'Captain John Paul Jones', service: 'Continental Navy (USS Bonhomme Richard)', locus: 'Battle of Flamborough Head', year: 1779, mood: 'defiant' },
  { id: 'flt.lawrence', text: "Don't give up the ship!", speaker: 'Captain James Lawrence', service: 'U.S. Navy (USS Chesapeake)', locus: 'Capture of USS Chesapeake', year: 1813, mood: 'defiant' },
  { id: 'flt.nelson', text: 'England expects that every man will do his duty.', speaker: 'Vice-Admiral Horatio Nelson', service: 'Royal Navy (HMS Victory)', locus: 'Battle of Trafalgar', year: 1805, mood: 'rally' },
  { id: 'flt.perry', text: 'We have met the enemy and they are ours.', speaker: 'Commodore Oliver Hazard Perry', service: 'U.S. Navy', locus: 'Battle of Lake Erie', year: 1813, mood: 'victory' },
  { id: 'flt.yisunsin', text: 'Those who seek death shall live; those who seek life shall die.', speaker: 'Admiral Yi Sun-sin', service: 'Joseon Navy', locus: 'Battle of Myeongnyang', year: 1597, mood: 'defiant' },
  { id: 'flt.togo', text: 'The fate of the Empire depends upon this one battle; let every man do his utmost.', speaker: 'Admiral Togo Heihachiro', service: 'Imperial Japanese Navy (Mikasa)', locus: 'Battle of Tsushima', year: 1905, mood: 'rally' },
  { id: 'flt.evans', text: 'This will be a fight against overwhelming odds from which survival cannot be expected. We will do what damage we can.', speaker: 'Commander Ernest E. Evans', service: 'U.S. Navy (USS Johnston)', locus: 'Battle off Samar', year: 1944, mood: 'defiant' },
  { id: 'flt.caesar', text: 'The die is cast. I came, I saw, I conquered.', speaker: 'Julius Caesar', service: 'Roman Republic', locus: 'Rubicon & Zela (Suetonius)', year: -47, mood: 'victory' },
  { id: 'flt.hannibal', text: 'We will either find a way, or make one.', speaker: 'Hannibal Barca', service: 'Carthaginian Army', locus: 'Crossing the Alps', year: -218, mood: 'charge' },
  { id: 'flt.dienekes', text: 'Then we shall fight in the shade.', speaker: 'Dienekes (Spartan Hoplite)', service: 'Spartan Infantry', locus: 'Battle of Thermopylae (Herodotus)', year: -480, mood: 'defiant' },
  { id: 'flt.foch', text: 'Hard pressed on my right. My center is yielding. Situation excellent. I attack.', speaker: 'General Ferdinand Foch', service: 'French Army', locus: 'First Battle of the Marne', year: 1914, mood: 'charge' },
  { id: 'flt.cambronne', text: 'The Guard dies and does not surrender!', speaker: 'General Pierre Cambronne', service: 'French Imperial Guard', locus: 'Battle of Waterloo', year: 1815, mood: 'defiant' },
  { id: 'flt.daly', text: 'Come on, you fellows, do you want to live forever?', speaker: 'Gunnery Sergeant Dan Daly', service: 'U.S. Marine Corps', locus: 'Battle of Belleau Wood', year: 1918, mood: 'charge' },
];

export const STARBASE_QUOTES = [
  { id: 'sb.mcauliffe', text: 'Nuts!', speaker: 'Brigadier General Anthony McAuliffe', service: '101st Airborne Division', locus: 'Siege of Bastogne', year: 1944, mood: 'defiant' },
  { id: 'sb.travis', text: 'I shall never surrender or retreat. Victory or Death.', speaker: 'Lieutenant Colonel William B. Travis', service: 'Texian Garrison Commander', locus: 'Siege of the Alamo', year: 1836, mood: 'defiant' },
  { id: 'sb.verdun', text: 'They shall not pass!', speaker: 'General Robert Nivelle & Garrison', service: 'French Second Army', locus: 'Fortress Defense of Verdun', year: 1916, mood: 'rally' },
  { id: 'sb.anderson', text: 'I will await the first shot, and hold this fortress to the last.', speaker: 'Major Robert Anderson', service: 'U.S. Army Garrison', locus: 'Fort Sumter', year: 1861, mood: 'defiant' },
  { id: 'sb.devereux', text: 'The issue is in doubt.', speaker: 'Major James Devereux', service: 'U.S. Marine Corps Defense Battalion', locus: 'Defense of Wake Island', year: 1941, mood: 'defiant' },
  { id: 'sb.palafox', text: 'War to the knife!', speaker: 'General Jose de Palafox', service: 'Spanish Fortress Command', locus: 'Siege of Zaragoza', year: 1808, mood: 'defiant' },
  { id: 'sb.gansevoort', text: 'It is my determined resolution to defend this fort to the last extremity.', speaker: 'Colonel Peter Gansevoort', service: 'Continental Army Garrison', locus: 'Siege of Fort Stanwix', year: 1777, mood: 'rally' },
  { id: 'sb.chuikov', text: 'There is no land for us beyond the Volga.', speaker: 'General Vasily Chuikov', service: 'Soviet 62nd Army', locus: 'Siege of Stalingrad', year: 1942, mood: 'defiant' },
  { id: 'sb.sucharski', text: 'Westerplatte fights on.', speaker: 'Major Henryk Sucharski', service: 'Polish Depot Garrison', locus: 'Defense of Westerplatte', year: 1939, mood: 'defiant' },
  { id: 'sb.archimedes', text: 'Give me a place to stand, and I shall move the earth.', speaker: 'Archimedes of Syracuse', service: 'Fortress Defense Engineer', locus: 'Siege of Syracuse (Plutarch)', year: -212, mood: 'rally' },
];

// Independent public-domain literary battle, naval & siege quotations (usable solo or paired with commander quotes)
export const LITERARY_BATTLE_QUOTES = [
  { id: 'lit.horatius', text: 'And how can man die better than facing fearful odds, for the ashes of his fathers and the temples of his gods?', speaker: 'Thomas Babington Macaulay', service: 'Literary Canon', locus: 'Lays of Ancient Rome (Horatius)', year: 1842, mood: 'defiant' },
  { id: 'lit.lightbrigade', text: 'Cannon to right of them, cannon to left of them, cannon in front of them volleyed and thundered.', speaker: 'Alfred, Lord Tennyson', service: 'Literary Canon', locus: 'The Charge of the Light Brigade', year: 1854, mood: 'charge' },
  { id: 'lit.ulysses', text: 'To strive, to seek, to find, and not to yield.', speaker: 'Alfred, Lord Tennyson', service: 'Literary Canon', locus: 'Ulysses', year: 1842, mood: 'rally' },
  { id: 'lit.iliad', text: 'One omen is best: to fight for one\'s own country.', speaker: 'Homer', service: 'Literary Canon', locus: 'The Iliad, Book XII (Hector)', year: -750, mood: 'rally' },
  { id: 'lit.aeneid', text: 'The only safety for the conquered is to expect no safety.', speaker: 'Virgil', service: 'Literary Canon', locus: 'The Aeneid, Book II', year: -19, mood: 'defiant' },
  { id: 'lit.mobydick', text: 'From hell\'s heart I stab at thee; for hate\'s sake I spit my last breath at thee.', speaker: 'Herman Melville', service: 'Literary Canon', locus: 'Moby-Dick, Chapter 135', year: 1851, mood: 'defiant' },
  { id: 'lit.drums', text: 'Beat! beat! drums! Blow! bugles! blow! Through the windows, through doors, burst like a ruthless force.', speaker: 'Walt Whitman', service: 'Literary Canon', locus: 'Drum-Taps', year: 1865, mood: 'charge' },
  { id: 'lit.warheaven', text: 'Now storming fury rose, and clamor such as heard in Heaven till now was never; arms on armor clashing brayed horrible discord.', speaker: 'John Milton', service: 'Literary Canon', locus: 'Paradise Lost, Book VI', year: 1667, mood: 'charge' },
];

export const ALL_BATTLE_QUOTES = [...FLEET_QUOTES, ...STARBASE_QUOTES, ...LITERARY_BATTLE_QUOTES];

function hashU32(seed, salt) {
  let h = Math.imul((seed ^ salt) >>> 0, 0x9e3779b1) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b) >>> 0;
  return (h ^ (h >>> 13)) >>> 0;
}

export function formatQuoteCite(q) {
  const yr = q.year < 0 ? `${Math.abs(q.year)} BC` : `${q.year}`;
  return `— ${q.speaker}, ${q.service}, ${q.locus} (${yr})`;
}

export function pickCaptainQuote(seed, salt = 0, mood = null) {
  const pool = mood ? FLEET_QUOTES.filter((q) => q.mood === mood) : FLEET_QUOTES;
  const list = pool.length ? pool : FLEET_QUOTES;
  const q = list[hashU32(seed | 0, (salt | 0) ^ 0x51a7) % list.length];
  return { ...q, cite: formatQuoteCite(q), role: 'SHIP CAPTAIN' };
}

export function pickStarbaseQuote(seed, salt = 0, mood = null) {
  const pool = mood ? STARBASE_QUOTES.filter((q) => q.mood === mood) : STARBASE_QUOTES;
  const list = pool.length ? pool : STARBASE_QUOTES;
  const q = list[hashU32(seed | 0, (salt | 0) ^ 0x7b33) % list.length];
  return { ...q, cite: formatQuoteCite(q), role: 'STARBASE COMMANDER' };
}

export function pickLiteraryQuote(seed, salt = 0, mood = null) {
  const pool = mood ? LITERARY_BATTLE_QUOTES.filter((q) => q.mood === mood) : LITERARY_BATTLE_QUOTES;
  const list = pool.length ? pool : LITERARY_BATTLE_QUOTES;
  const q = list[hashU32(seed | 0, (salt | 0) ^ 0x9d1f) % list.length];
  return { ...q, cite: formatQuoteCite(q), role: 'LITERARY COMM' };
}

/**
 * Composes a varied 1- or 2-beat Battle/Starbase voiceover sequence:
 *   - 45%: Historical Ship Captain or Starbase Commander quote alone
 *   - 20%: Literary battle/siege quote alone
 *   - 35%: Historical Commander quote followed by a complementary Literary voiceover!
 */
export function composeBattleVoiceover(seed, salt, venue, mood = null) {
  const h = hashU32(seed | 0, (salt | 0) ^ 0x31415) % 100;
  const cmd = venue === 'starbase'
    ? pickStarbaseQuote(seed, salt, mood)
    : pickCaptainQuote(seed, salt, mood);
  const lit = pickLiteraryQuote(seed, salt + 13, mood);
  if (h < 45) return [cmd];
  if (h < 65) return [{ ...lit, role: venue === 'starbase' ? 'STARBASE COMMANDER' : 'SHIP CAPTAIN' }];
  return [cmd, { ...lit, role: venue === 'starbase' ? 'GARRISON CHORUS' : 'FLEET BRIDGE' }];
}

export function selfCheck() {
  const ids = new Set(ALL_BATTLE_QUOTES.map((q) => q.id));
  return FLEET_QUOTES.length >= 12 && STARBASE_QUOTES.length >= 10 && LITERARY_BATTLE_QUOTES.length >= 8
    && ids.size === ALL_BATTLE_QUOTES.length
    && ALL_BATTLE_QUOTES.every((q) => q.text && q.speaker && q.service && q.locus && Number.isFinite(q.year));
}
