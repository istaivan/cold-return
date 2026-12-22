# Cold Return v0_53

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| cold-return-v0_53-itch.zip | 184436947 | 507b88307206f72ec9d3d5b27b46d566c792e05773e0c1d7f7a4021594069a5c |
| cold-return-v0_53_FULL.zip | 185564710 | 7d479ebd6c638aefc48258299001ff6bcb9ca107fcf21dc5b98534f227de4b6b |
| cold-return-v0_53_ARCHIVE_FULL.zip | 1344377016 | d940d08acae7c0da76bb0fa56b6a909d992691f55f671faf9d727291af531c1e |
| cold-return-v0_53-win-unpacked.zip | 348496069 | c0be3f92c76a6c624eea13cba1e1f7fe41150550e7a4c9b162872f1ae60d02cd |
| cold-return-v0_53-win64.exe | 282907244 | 2be6194eca99f0ee43e736c15b57960ff257a168964c31345f43290429010e40 |

Unsigned Windows x64. Local builds only. No external uploads.

- **Technological Serendipity Continuum (`0%..100%`):** Powered by a new Polyitch **Zig Wasm32** kernel (`live/polyitch/pkg-zig/serendipity_kernel.wasm`, 956 B) alongside C (`orbit_kernel.wasm`) and WAT (`signal.wasm`) — 1,089 exact Wasm/JS twin samples verified. Scales planetary population/HP (`200–340`), tech speed, transit compression, nuclear missiles (multi-target: homeworld, ore mines, close-orbit starbases/PD, colonies), nuclear comet deflectors, close-orbit PD rings, off-world colonies, and late-game warp starfleets along a smooth entropy continuum.
- **Photorealistic 3D D20 + Optional D4 Serendipity Roller & Custom Fonts:** 18,432+ procedural metal, resin, and rare bland-utility-plastic die styles with 18,432 original zero-license parametric vector fonts (`live/dice/d20.js`, `live/dice/fonts.js`) and synthesized material-matched WebAudio dice SFX.
- **Comet Intercept Vectoring & Two-Act 3D Planetary Impacts:** ~74% of comets are wandering bodies intercepted and sharply vectored by a tug ship (`live/space/view.js` + anti-solar 3D outgassing tails). Every comet impact plays a two-act 3D sequence (`live/impact/view.js`): low-angle approach with fleeing species beings & vehicles, followed by a rotated 3D globe strike at the exact physics-computed `(lat, lon)` terrain locale with WMD shockwaves, megatsunami crests, and seismic rings.
- **GalCiv 2/3-Style Procedural 3D Modular Fleets & Auto-Fought 3D Battles:** 48,384+ procedural 3D component combinations (`live/fleet/ships.js`, `live/fleet/battle3d.js`) shaped by species genetics (`ice`, `ocean`, `volcanic`, `cloud`, `machine`, `cyborg`) and mutations, plus Polyasset modular DXF ship blueprints (`live/assets/ships_modular.dxf`).
- **Deepened War Council Speeches & Species-Accurate 3D May Day Parades:** `live/council/view.js` (`council3d = true`) renders 3D species-accurate alien ranks, three signal-fan sweeps, and serendipity-scaled parade vehicles (cryo-tug crawlers → 8-wheel mobile nuclear TELs → 3000 AD mobile ion-rail rigs → suspensor-lifted hovering war-arks on a grand processional ground-road with starfleet flyovers). `live/speech/oration.js` expanded to 201 lines / 831 Polyasset `orate` clips (0 missing); Codex's 4 unused comet WAV cues wired live; Cursor's 16 LibriVox public-domain recordings and corpus provenance preserved.
- **Battery, Promo & Probe:** Light battery 4/4 green (C+WAT+Zig parity, 256-campaign balance 172 wins / 725 battles / 50 idle wins, 100 Opus + 200 MIDI); muted browser smoke 1/1 green with all 12 `window.cold.selfCheck()` checks true; real-time 5-minute playthrough & full stills deck in `promo/v0.53/`; packaged win-unpacked Electron probe passed muted and offline with renderer sandbox on.
- Pylon 0.4.9 is installed locally; no Pylon commits pushed until Douglas logs in. No UE Editor `.NET` build attempted.

{
  "ok": true,
  "checks": {
    "kernel": true,
    "simulation": true,
    "phaser": true,
    "fauna": true,
    "sound": true,
    "manifest": true,
    "comet": true,
    "council": true,
    "chart": true,
    "fleet": true,
    "d20": true,
    "impact": true
  },
  "blockedNetCount": 0,
  "appVersion": "0.53.0",
  "packaged": true,
  "marker": "COLD_PROBE_SUCCESS"
}
