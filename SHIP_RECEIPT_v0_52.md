# Cold Return v0_52

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| cold-return-v0_52-itch.zip | 177237098 | 19600258ffe1ec8c40beff8b2badb9e29c883283117054a757706d3035b0b9c2 |
| cold-return-v0_52_FULL.zip | 178367164 | 8bf3d3c6018b69b8c29c78cba6a4082e0fdb19dc5862554966b19c6a5c2928db |
| cold-return-v0_52_ARCHIVE_FULL.zip | 1037033710 | 29ff062d7d52633f8baa7000b28d498adebff4d5d27598f56e6f97fb9289d010 |
| cold-return-v0_52-win-unpacked.zip | 340878767 | abe42d29c467e211c1b14855241c5820880838874eddc0492e02164ce026e76c |
| cold-return-v0_52-win64.exe | 275414621 | 3c9c5a3ddf42cd161d821207c00820eed00819b018d7238d5d54117168aae9f9 |

Unsigned Windows x64. Local builds only. No external uploads.

- War Council: each launch opens a leader's address (8 beats in 5 shots plus a crew radio countdown). The voices are 574 clips rendered with Polyasset 1.44.0 `orate` (new). Each voice is tagged neutral (alien) by a measured voiceprint. Canon quotations: 63 of 71 are verified word for word. 54 were checked against Project Gutenberg editions. 9 came through Cursor's seat-sourced corpus, each with a named public-domain edition. The other 8 are held: they are not spoken until verified.
- 3D chart: a full trackball on left-drag, true inclinations, and an out-of-plane scattered disk, Oort cloud shell and wandering inclined or retrograde comets. These are a documented handoff edit to AGY's live/space/view.js, made at Douglas's request; the original is kept.
- Probe: the packaged win-unpacked build ran hidden, muted and offline with the Electron renderer sandbox on; see the JSON below.
- Promo: promo/v0.52 holds 426.6 s of real screencast, one campaign (Victory), and three full councils with all five shots kept as stills. gameplay_300s.mp4 is the first 300 s, cut from timestamps and not stretched. gameplay_60s.mp4 is a labelled 7.1x time-lapse. The take was recorded before the Cursor corpus merge (9 more quotations became eligible to be spoken). No other behaviour changed after the take.
- Battery: the first v0.52 run was 4/4 light plus 1/1 smoke. Three targeted reruns (syntax plus smoke) followed later changes, with provenance in _out/battery-v052/RERUN.txt. AGY's space contract test passed on the edited view.
- Seats: Cursor delivered docs/JAM.md, the quotation corpus and 16 LibriVox recordings (for the v0.53 voice work). No other seat had delivered by ship time; their v0.53 orders stand.
- Pylon 0.4.9 is installed and the repository is initialised, with no Pylon commits yet, so prize status is unverified. No UE Editor build was attempted.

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
    "chart": true
  },
  "blockedNetCount": 0,
  "appVersion": "0.52.0",
  "packaged": true,
  "marker": "COLD_PROBE_SUCCESS"
}
