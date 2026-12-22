# The title-screen copyright line — the cold return (v0.58)

`(c) 2026 Douglas P. Stoothoff`, below COLD RETURN on the title screen, drawn by `live/src/copyright.js` on its own
canvas. The splash pages keep their own credit (the Flight manifest names Douglas P. Stoothoff, design and 100
instrumentals); this line is in addition to it.

**The face: the D20 dice fonts.** Every letter is set in one of the 18,432 procedural faces the Serendipity dice use
(`live/dice/fonts.js`: 8 skeletons × 4 weights × 4 slants × 4 widths × 6 terminals × 6 treatments). v0.58 added a lowercase
alphabet to that engine for this line; the dice still draw digits and capitals only. The line stands in one face at a
time, and each cycle forges the next.

**The motion: the cold return.** Each letter is a comet nucleus resting at the aphelion of its own Kepler orbit: its place
in the line is the far, cold end.
1. A cascade sends the letters falling one after another toward an unseen local sun.
2. Each speeds up as it falls (Kepler's equation, solved by Newton steps), so it lingers near its place and whips
   through perihelion.
3. Near the sun it wakes: a coma and tails that point away from that sun, never simply behind the letter.
4. It turns once with its foot toward the sun and is re-forged at perihelion in the new face, with a flash.
5. It climbs back, slowing and cooling, and rests in its place. When the cascade has passed, the whole line stands in
   the new face.

**What varies, and how.**
- *Every cycle*: the face (a fresh one from a per-visit sequence).
- *Every visit* (each arrival at the title from the briefing pages or from play), systemically, from the visit number
  and a seed drawn fresh at every app launch:
  - the comet class of the line, walked through the real field guide (`live/comet/catalog.js` classFor): blue CO ion
    tails, a green C2 coma, Hale–Bopp's sodium tail, a fragment train, a binary companion, outbursts, an anti-tail spike,
    dark tailless nuclei, a tumbling interstellar shard;
  - the orbit family, one step per visit: sungrazer, retrograde Halley-type, long-period plunge, edge-on, Encke-type,
    centaur (bearing of the sun, eccentricity, inclination, period, turning direction);
  - the cascade order, on a co-prime stride: left to right, right to left, centre out, edges in, alternating,
    word by word, shuffled.
- A faint caption names the visit, the class and the face: `RETURN 3 · BLUE CO COMET · GILDED DECO`.
- prefers-reduced-motion keeps the faces changing letter by letter, with no orbits.

**Why it is unique among DPS titles (surveyed 2026-12-21 across D:\DPS Phaser Projects).** Anjin Bay: a phase-shifted
per-letter cascade with glyph cycling. SPEED Micro Jam 62: a lightbar beacon sweep. ThatGameJam02: staff lines and a
wheel. DPS Voidcut: 3D letters orbiting a cutting ribbon. Supa Dupa AI Jam: the recursive face, a LIFO stack-pop and a
Droste self-zoom. Game Off 2026: tear-off calendar pages in a circular shift register. SlapJam 3: Morse punched into a
telegraph tape. Weekly AI Game Jam #6 Snowing: snow settling on each letter and a shovel digging them out. Bitcoin Lunar
Lander: candlesticks falling into a ticker. Epic AI MegaJam: voxel 3D letters on a ribbon. Super Free AI Game Jam #2: a
counter wheel, a typesetter and a rubber seal. None uses letters on Kepler orbits resting at aphelion, tails that point
away from a sun, re-forging into a new face at perihelion, or a visit-indexed walk through real comet classes and orbit
families. No later title may reuse this one.
