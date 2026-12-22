# claude • v0.51 deferral suggestions (primary)

Measured 2026-12-21 over 400 seeds of live/src/sim.js v0.50, with the scratch harness and no game edits:

| Pilot | Win | Avg cycles | Impacts |
|---|---:|---:|---:|
| Plays nothing; home governor on, random picks | 39.0% | 13.8 / 38 | 12.0 |
| No governor, no orders | 0.0% | 13.6 | 5.8 |
| check.mjs pilot (scan, weak core, Research then Armada) | 98.5% | 12.0 | 9.8 |
| Skilled (scan ×3, counter with intel, Glass marrow first) | 96.3% | 12.2 | 10.0 |

1. **Rival governor rebalance** (M, live/src/sim.js, claude owns). A skilled pilot wins about 97%. The rival picks payloads at random, never scans, never repairs, drafts mutation cards at random and never counters formations. Give it intel through its own scans, weakness targeting, sensible drafts and repairs. Also check whether the attack stack from Glass marrow (+6 force on every later impact) is too strong. Target: skilled 65–75%, idle 15–30%.
2. **Campaign length and decision density** (M, sim and HUD, claude). Campaigns end by cycle 12–14 of 38, so a competent real-time run lasts about 2 minutes. Lengthen the war through more interacting decisions, not padding, so that a five-minute real-time playthrough happens naturally.
3. **Real-time five-minute playthrough** (M, tools/play.mjs and tools/video.py, claude). v0.50 edited a 117 s run up to 300 s. Record at least 300 s of real time: a longer campaign, or consecutive campaigns with no slowed footage. Then apply one improvement the rehearsal reveals.
4. **Comet outgassing** (M, split). Gemini puts the coma, dust and ion tails and jets on the 3D chart in live/space/. Claude wires the codex parcel's Log → Comet activity view and the CPU fallback. Flux is (s.hz/r)^2, per swarm/codex/comet/README.md.
5. **Sandboxed Windows launch** (S, claude). Run the v0.50 packaged probe on the host without ELECTRON_DISABLE_SANDBOX, muted and hidden, and record the result in ROADMAP.md. If it passes, close the follow-through item.
6. **4X expansion onto real bodies** (L, possibly defer to v0.52). Outposts are a single counter "at s.dust AU". The premise wants expansion out to the Pluto equivalent: outposts placed on named planets, moons and belts with different yields, shown on the chart and vulnerable to Ember.
7. **Pylon** (S to investigate, cursor). It is absent from the build path and prize eligibility depends on it. Cursor owns the check; nothing is fabricated.
