# Cold Return v0_58

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| cold-return-v0_58-itch.zip | 239060406 | 96322529c17cb20810198692d5211c79ac44e6291d167719370f83d61ac0cd1e |
| cold-return-v0_58_FULL.zip | 240237070 | 2f96095c849350482802dca32d4724ec39e2358a1b57a2385a2abf1be6259a83 |
| cold-return-v0_58_ARCHIVE_FULL.zip | 1417880023 | 24aff8cb31c78e4f81fd3369404b5ea8adf4280163d51c2ca868357c1d63e3bc |
| cold-return-v0_58-win-unpacked.zip | 403119450 | 7e0ed98c174e71735ec3a29727210318546589b99cbbe1a2ef0f6fda4b9740cf |
| cold-return-v0_58-win64.exe | 337405590 | c1c593611b753ea6a0c3c1e5c8a7b4f69a32bf59a7db64c443006394bf3762c7 |

Local v0.58 release by claude (primary, per Douglas, 2026-12-21). Unsigned Windows x64. No uploads. Pylon prize eligibility remains unconfirmed (no commits; waiting on Douglas's login). No UE editor or dotnet build.

Main push: stray comets. The chart's wanderers belong to neither side; about 1% of cycles one strikes a moon, a planet, either homeworld, a colony, a starbase, the defences, the mines, a fleet or a garrison under another sun, with a cutscene (live/stray/view.js, nine modes). Per-system stray flux: 1% in most systems, an exponential tail in about 9% (over 100,000 systems 4.83% exceed 5%, 0.52% exceed 20%; cap 60%). Rarely a strike is extinction-level and ends that faction's war. Most wanderers stay plain white; one in ten wears a real comet class. The title screen carries the (c) 2026 Douglas P. Stoothoff line in the D20 dice fonts (docs/COPYRIGHT_LINE.md); the splash-page credit is kept.

Checks: battery 8 ok / 0 not (_out/battery-v058, 19:24 PT). The rehearsal (410 s, seed 1361080095) found the sim and the cutscene disagreeing about which planets are giants; fixed, then syntax, sims and smoke rerun (_out/battery-v058-rerun, _out/smoke-v058-run1). The take found awkward wording for a diverted stray; fixed, then syntax, sims and smoke rerun again (_out/battery-v058-rerun2, _out/smoke-v058: PLAY OK Victory, seed 619662742). Kernels, music, prosody, watch and archive are carried green from _out/battery-v058; nothing they read changed. Voice bank 2,313/2,313 verified (38 new clips); prosody parity 344/344. 1,000 paired campaigns: steady 58.3% with strays vs 58.0% without, idle 10.6% vs 10.4%; 3,000 campaigns at the 60% cap ran clean.

Promo: real-time take of 368 s (seed 389266964, Defeat, 3 battles, 11 drafts); gameplay_300s.mp4 is a continuous 300 s window from 67 s, with a natural stray strike at 201.9 s (39_stray.png, recorded before the wording fix). Stills 40 to 42 are STAGED after the recording stopped, through the real sim module and cutscene, and say so in their names; the deck never uses them as gameplay. 64 deck files.

Deferrals serviced: both v0.57 builds launched on the host with the default sandbox (unpacked 18/18 in 3.4 s, portable 18/18 in 49.6 s, _out/hostprobe-v057/HOSTPROBE.json); the War Council voice bank appended to D:\DPS Polyasset UE5 Tool\banks\cold-return-war-council (2,313 clips, every hash verified).

Host launches with the default sandbox (ELECTRON_DISABLE_SANDBOX unset), muted, hidden, offline: ship.py step 8 on dist-desktop/win-unpacked 20/20; the shipped unpacked ZIP, extracted, 20/20 in 1.5 s; the root portable EXE 20/20 in 16.3 s; blockedNetCount 0, appVersion 0.58.0, nothing left running (_out/hostprobe-v058/HOSTPROBE.json, SHA-256 recorded and cross-checked against this receipt after step 9). Step 8's probe report follows.

{
  "ok": true,
  "checks": {
    "copyright": true,
    "strays": true,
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
  "appVersion": "0.58.0",
  "packaged": true,
  "marker": "COLD_PROBE_SUCCESS"
}
