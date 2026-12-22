# Cold Return • When the ice wakes

Open [index.html](index.html) directly. Change solar distance, pause the motion or toggle the callouts. The eight instrument cues play only on selection. [Preview](preview.png) and [in-game forecast](in-game.png) are inspection captures. All work here is staged for a future integration. The v0.50 game and release artifacts are unchanged.

## What is in the pack

- `assets/catalog.json` describes nine transparent effects and eight mono 44.1 kHz cues. Each image comes as lossless Polyasset DOI and a PNG. Each sound has a PCM WAV master and an IMA ADPCM DOA. The standalone viewer uses the PNG and WAV files. Keep those twins when connecting house decoders.
- `make.py` builds the assets with the local DPS Polyasset library. Set `POLYASSET_ROOT` if it is installed elsewhere. The nucleus is an original two-lobed, procedurally shaded height field. Four frost studies use Polyasset crystal growth, and the sounds combine seeded Polyasset foley with synthesized tones. No agency art or recordings are included.
- The plasma, dust and vent textures extend rightward from the left centre. Composite them additively on a dark background. The first two should point away from the light source. Jets emerge from surface patches. Use the frost designs for trait badges. The console can use survey, vent-open, grains, fracture, ion-lock, contact, frost and return for scan, warming, dust detection, disruption, tracking, arrival, cooling and closing a view. All sounds are fictional instrument cues.

## Flight view for the next cut

`game-preview.mjs` demonstrates the exact wiring with in-memory Playwright responses. The only disk output of that test is the local screenshot. New campaign → Launch → Pause → Log → Comet activity. The example tracks the first flight, and shows no button when the sky is empty. The slider previews a different radius without advancing the simulation. Now returns to the estimated flight position.

Load `comet.js` before calling `mountFlight(host, state, flight, assetFolder)` from `flight.js`. Supply an asset folder ending in a slash. Keep the returned cleanup function in the existing modal cleanup slot. The example adds the module self-check to the game checks. The preview script deliberately requests a new system using visible controls when the first orbit is too cold to show vigorous activity in the screenshot.

## Physics and limits

[ESA's Rosetta observations](https://www.esa.int/Science_Exploration/Space_Science/Rosetta/Rosetta_reveals_comet_s_water-ice_cycle) describe water ice changing with local illumination and gas dragging dust from a nucleus. [ESA's jet observations](https://www.esa.int/Science_Exploration/Space_Science/Rosetta/Comet_sinkholes_generate_jets) motivate discrete active patches. [NASA's comet overview](https://science.nasa.gov/solar-system/comets/facts/) and [two-tail explanation](https://science.nasa.gov/learn/basics-of-space-flight/chapter1-3/) inform the coma, curved dust fan and nearly straight ion tail. Colors, particle speeds, brightness, surface vent locations, geometry and relative scales are illustrative.

The standalone flux ratio is 1/r² for distance in AU around a Sun-like star. The campaign uses (state.hz/r)², preserving the game's combined point-source luminosity estimate. Following the [JPL Kepler equation](https://ssd.jpl.nasa.gov/planets/approx_pos.html), the flight adapter solves E − e sin E = M by bisection in radians. It assumes the endpoints are apsides of the same ideal ellipse, and follows the game's rounded flight duration. The slider uses logarithmic radius. The two smooth response curves in `comet.js` are art controls for water and more volatile ice. They do not predict gas production, spectral abundance, seasonal heating or universal activation distances.

## Verification

Run muted from the project root using the workstation's gentle light preset. `node swarm/codex/comet/check.mjs` checks the local page, decodes every PNG and WAV, measures tail response and checks flux and pause controls. `node swarm/codex/comet/game-preview.mjs` checks trajectories across 96 seeds, then drives one real browser campaign through the controls and verifies state preservation. Both use existing Playwright and Chrome. Neither command publishes a build.
