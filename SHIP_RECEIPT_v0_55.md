# Cold Return v0_55

| Artifact | Bytes | SHA-256 |
|---|---:|---|
| cold-return-v0_55-itch.zip | 233875033 | d2a27231d7b8835fa2f34fde55f452054af7a96f21568c067eeff78a71ec50dd |
| cold-return-v0_55_FULL.zip | 235025000 | afc4a5e19ab3cb4e3f24139535c55f7508405c49d4e3fb6b7ffd6d60f881f6b8 |
| cold-return-v0_55_ARCHIVE_FULL.zip | 1795791218 | 55cf619fb78246e3694f4769e4a8cde6f15cd2fcc48b5fd8a77d642fa2afb981 |
| cold-return-v0_55-win-unpacked.zip | 397935044 | aa93ccdf3e67cfdfe46a2f461f010adc9c5343da04f08bb8f6a57b7c75577e31 |
| cold-return-v0_55-win64.exe | 332308449 | abb2cc187d54ca203ae99299ffa1d76266f65a1b03d0fe5d5e9cff82bb5009d6 |

## Local release evidence

Astra integrated and packaged the joint 0.55 release. Claude contributed the new simulation, speech bank, visual systems and independent verification. The Windows x64 builds are unsigned. No upload or Pylon submission was made.

- The six light checks passed. Following the governor change, the three affected checks passed again under _out/battery-v055/rerun. The authoritative final balance sample is 152 active wins, 24 idle wins and 729 battles across 256 seeds. The muted browser campaign and saved-result reload passed with all 15 self-checks.
- The C, WAT and Zig kernels matched on 1,287 samples. The separate native check covered 300 doubles. There was no .NET or Unreal Editor build in this release.
- Polyasset prosody matched all 322 JS lines. Claude verified 2,235 clips and 38,421 speech combinations. Archive sources preserve the previous take too.
- Browser rehearsals exposed clipped controls, a duplicate event handler, a weak relief check and a governor that spent the player's ore before a choice. The fixes and the Farwatch observation are included.
- The pilot used visible controls, rolling for a high-serendipity campaign to show interstellar play. Seed 4176539786 ended in victory in year 1762 after four battles and fourteen drafts. There are 33 source screenshots. The entire 566.93-second silent capture is session_raw.mkv. The real-time 300-second H.264 video starts at 266.43 seconds and has 7,200 frames at 1280 by 720. The 60-second file is a time-lapse. The videos use the game's music track in place of live audio.

## Portable EXE probe with sandbox enabled

{
  "ok": true,
  "checks": {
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
    "strategy": true
  },
  "blockedNetCount": 0,
  "appVersion": "0.55.0",
  "packaged": true,
  "marker": "COLD_PROBE_SUCCESS"
}

## Unpacked probe with sandbox enabled

{
  "ok": true,
  "checks": {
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
    "strategy": true
  },
  "blockedNetCount": 0,
  "appVersion": "0.55.0",
  "packaged": true,
  "marker": "COLD_PROBE_SUCCESS"
}
