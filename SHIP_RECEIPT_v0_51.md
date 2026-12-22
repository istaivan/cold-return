# Cold Return v0_51

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| cold-return-v0_51-itch.zip | 158339732 | 93171591bb8a32663feafbcf4fb26e712b71e93c7b6c1ee5bb7cbb53bb33a5b0 |
| cold-return-v0_51_FULL.zip | 159455327 | 6bd442c8c50061ae504fd2174581f1dc3d0f709b7b8244fe157ae6cd1afe2148 |
| cold-return-v0_51_ARCHIVE_FULL.zip | 1210501960 | 8d9653fa71e7f2d8d408efe87b6d6e1f479af3f0e08920924abbb6b7d134f3e7 |
| cold-return-v0_51-win-unpacked.zip | 322399903 | 80c307045a677dc431a7171e399289ae70a94a5a8a0798837d8a97d6b97c35bd |
| cold-return-v0_51-win64.exe | 256998393 | d219a029e2d81bc836dabf634ecfc4f6ab95afb29b00a092e18e8c439f20e42b |

Unsigned Windows x64. Local builds only. No external uploads.

- Probe: the packaged win-unpacked build ran hidden, muted and offline with the Electron renderer sandbox on (no ELECTRON_DISABLE_SANDBOX). All 8 self-checks were true, including the new comet check. On 2026-12-21 the v0.50 unpacked and portable builds also passed this way on the host.
- Promo: promo/v0.51 take 2 has 429.8 s of real screencast over three campaigns (three defeats, kept as recorded). gameplay_300s.mp4 is the first 300 s, cut from frame timestamps and not stretched. gameplay_60s.mp4 is a labelled 7.2× time-lapse. Take 1 is kept in promo/v0.51/take1 but was not used: a timing bug made its 286.8 s screencast look like 366.8 s (see its NOTE.md).
- Battery: syntax, kernels, music, sims (182/256 steady wins, idle 23/256) and smoke were all green on the final tree. Later syntax-only reruns are recorded with provenance.
- Pylon 0.4.9 is installed and the repository is initialised, but there are no Pylon commits yet, so prize status is unverified. No UE Editor build was attempted for v0.51 (the v0.50 failure stays in ROADMAP.md). Native C and Wasm parity is verified by the battery kernels row.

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
    "chart": true
  },
  "blockedNetCount": 0,
  "appVersion": "0.51.0",
  "packaged": true,
  "marker": "COLD_PROBE_SUCCESS"
}
