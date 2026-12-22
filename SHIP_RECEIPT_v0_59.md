# Cold Return v0_59

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| cold-return-v0_59-itch.zip | 259912623 | 21f016f3337e3cff3bf31b781877605e84848ba659c249d32b195ffe78bae4d7 |
| cold-return-v0_59_FULL.zip | 261101908 | 97f20a55edbe50a8d2f808e3a88d1b3c79b24e0968309aeaae332cd66b84dbfa |
| cold-return-v0_59_ARCHIVE_FULL.zip | 1827761846 | 2d9c71ede30af83489b3bbb552dd6d3a3b7e98f9041d1614f1ed816e185fad4b |
| cold-return-v0_59-win-unpacked.zip | 423971339 | e5e3af44dde244464683efa2cc893744be1e970261bfb4b21cf75ec4d1fe478d |
| cold-return-v0_59-win64.exe | 358205958 | f4071247a0c3390a09fa2afda3712fc626a248c36785492c2d191bb0c5137b99 |

Local v0.59 release by claude (primary, per Douglas, 2026-12-21). Unsigned Windows x64. No uploads in this ship; the
source is mirrored to github.com/istaivan/cold-return by pylonadd, and hypolayer's import is pending an admin. Pylon
commits exist from v0.58 on; Pylon has not ingested the Claude session (docs/PYLON_FIELD_REPORT.md). No UE editor or
dotnet build.

Main push: reversals of fortune. A comet that barely misses a homeworld can be seized and thrown back. It may be
thrown, deflected, a stray, or one nobody announced. The seize is free when the miss was a whisker, otherwise 2 to 8
ore, and up to three reversals. Each near miss brings an address: the leader mocks the shot and quotes one of fifty
real comebacks (live/speech/comebacks.js, each with its source), the crowd laughs in its species' sound
(public-domain and CC0 Commons recordings, speech_src/laugh/CREDITS.md), and the high command reports. Also new:
sixteen fortunes weighted toward whoever is behind, with one save for a dying world, and sixteen hidden oddities.
528 new voice clips: 2,841 verified, prosody parity 410/410.

Checks:
- Light rows 7 ok / 0 not (_out/battery-v059, 22:07 PT).
- The first full run (_out/battery-v059-run1) had smoke fail on a self-check that still counted nine cutscene modes.
  Fixed; smoke went green (_out/smoke-v059-run1).
- The first rehearsal (_out/rehearse-v059-run1) stopped on a pilot click race at 100x. The click now retries after a
  redraw. The second rehearsal passed: 335 s, seed 3626586542.
- The take showed a dark Rock comet invisible on its flyby; dark nuclei now draw as dim stone.
- Syntax and smoke reran after those fixes (_out/battery-v059-rerun2, _out/smoke-v059: PLAY OK, seed 168113536).
- Balance (1,000 campaigns): steady 59.1%, idle 24.7%. Idle play rises because even an idle player seizes free comets.

Promo: a real-time take of 501 s over two campaigns (seed 703389556 Defeat, seed 3028775626 Defeat). gameplay_300s.mp4 is a continuous 300 s
window from 200.2 s. The take includes a natural near miss (357 km, free) and natural fortunes; the near-miss still
predates the dark-nucleus fix. Stills 40 to 42 are staged and say so in their names; the deck never uses them as
gameplay. 65 deck files.

Host launches with the default sandbox (ELECTRON_DISABLE_SANDBOX unset), muted, hidden, offline: ship.py step 8 on dist-desktop/win-unpacked 21/21; the shipped unpacked ZIP, extracted, 21/21 in 2.2 s; the root portable EXE 21/21 in 20.6 s; blockedNetCount 0, appVersion 0.59.0, nothing left running (_out/hostprobe-v059/HOSTPROBE.json; SHA-256 cross-checked against this receipt after step 9). Step 8's probe report follows.

{
  "ok": true,
  "checks": {
    "copyright": true,
    "strays": true,
    "fortune": true,
    "archive": true,
    "shipboard": true,
    "farwatch": true,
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
    "impact": true,
    "prosody": true,
    "looks": true,
    "strategy": true
  },
  "blockedNetCount": 0,
  "appVersion": "0.59.0",
  "packaged": true,
  "marker": "COLD_PROBE_SUCCESS"
}
