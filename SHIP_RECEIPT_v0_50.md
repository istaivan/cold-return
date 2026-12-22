# Cold Return v0_50

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| cold-return-v0_50-itch.zip | 157884833 | db3d3bc2679a604c0d689e73175327e8f6c489013c24436e0db695a9c8d7f21a |
| cold-return-v0_50_FULL.zip | 158990014 | 3178d9bf70e03bd0133f5a1b013a4cb681b7afe4e11f93ad00fac933fc0460d2 |
| cold-return-v0_50_ARCHIVE_FULL.zip | 501944657 | cb49c3382cb728b6bdba26ecb43c30387d83e2ae5b21cbeae4b31ab743e1d242 |
| cold-return-v0_50-win-unpacked.zip | 321945407 | 1b7176a59d816ce512ecf75d085b54770ae0e21ebf6b2ef1bee57477070c7fa6 |
| cold-return-v0_50-win64.exe | 256594754 | 3565bdcb0f67a340e33df7a8dd19b0317207d3cd3f1e6cb6575addf56c0448bd |

Unsigned Windows x64. Local builds only. Pylon prize status unverified. UE Editor build failed before compilation. Native C parity verified separately.

{
  "ok": true,
  "checks": {
    "kernel": true,
    "simulation": true,
    "phaser": true,
    "fauna": true,
    "sound": true,
    "manifest": true,
    "chart": true
  },
  "blockedNetCount": 0,
  "appVersion": "0.50.0",
  "packaged": true,
  "marker": "COLD_PROBE_SUCCESS"
}
Probe limitation: Renderer launch failed twice under the restricted session. Successful offline unpacked test used ELECTRON_DISABLE_SANDBOX=1 in the probe process only. Default sandboxed Windows launch and portable self-extraction unverified. See ROADMAP.md.
