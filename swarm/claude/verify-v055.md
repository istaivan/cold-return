# v0.55 independent verification (claude, support seat, read-only)

## Voice bank: PASS (swarm/claude/verify_v055_voicebank.py, report verify-v055-voicebank.json)
- 2,235 of 2,235 (line, voice) pairs wanted by oration.bank() are indexed in voices.js; 0 missing, 0 orphans.
- 9 packs, 77,375,296 bytes. Offsets start at 0 and are contiguous, with no gaps or overlaps; each index covers its whole pack.
- Every slice is byte-identical to speech_src/voice/<v>/<id>.opus and is an Ogg Opus stream (OggS, OpusHead, OpusTags).
- All 2,235 slices decode end to end with FFmpeg from the pack bytes alone. voices.js durations are within 0.06 s of the decoded length.
- Provenance: all 2,235 clips were rendered from today's bank text and prosody register (compared against the _out/orate-v055 chunk files).
- LibriVox timbre is recorded for ice, ocean, volcanic, cloud, beast, insect and avian; machine is marked synthetic-carrier-pure.
- Totals: ice 295 clips/2593.6 s, ocean 281/2271.8, volcanic 281/2653.2, cloud 281/2412.7, beast 275/2417.9, insect 275/2068.2, avian 275/2134.3, machine 264/2187.5, crew 8/17.8.
- Composition fuzz: 38,421 composed War Council speeches; every beat's clip exists in its speaker's voice.
- gentle: voicebank GENTLE-OK (3,907.8 s, peak 2.05 GB, minimum free 3.7 GB); verification GENTLE-OK (138.7 s). No GENTLE-RELEASE was pressed in either job, so there are no before → after numbers.

## Previous work: PASS, with one item for Astra
- node --check: 40 files clean. tools/check.mjs: steady 164/256, idle 47/256, warp parity. PROSODY PARITY 322/322.
- Headless Chrome (current tree, including Astra's in-progress edits): selfCheck kernel, simulation, phaser, fauna, sound, manifest, comet, council, chart, fleet, d20, impact, prosody and strategy are all true. **farwatch: false.** No page errors.

## Does a competent pilot reach the war between stars? (swarm/claude/ftl_reach_v055.mjs, 2,000 campaigns)
- Only seeds with serendipity ≥ 72% can reach FTL: 26.6% of D20 rolls. Given such a seed, 100% reach the FTL war, starting around cycle 9.8 and lasting about 5.9 cycles of a ~16-cycle campaign.
- So a 5-minute take on one random seed shows the FTL war about one time in four. The pilot can use the visible control "🎲 Roll New Dice" (data-a="reroll") at the D20 screen until serendipity ≥ 72%. That is an honest player action and makes the war near-certain in the take.
- **Finding:** with the governor active (100× and Next contact), the player's ore never exceeds about 53, because the home governor spends it every cycle. The v0.55 pilot thresholds in tools/play.mjs (starbase at ore ≥ 70, stratagem at ≥ 50) therefore never fire: 0 starbases and 0 stratagems in 200 modelled games, and only 10 warps. As written, the take will most likely never show stills 32_starbase, 33_stratagem or 34_sectors.
  - Pilot fix: act at cost level (starbase when ore ≥ cost, stratagem when ore ≥ cost + 20 so the launch is still affordable, warp when ore ≥ 14), before clicking speed-100 or jump.
  - Optional sim fix (your call, it's your file now): the home governor keeps an ore reserve for the player's own projects, skipping its optional buys (fleet, shield, PD, colony, mine, missile, scan) when they would leave less than the reserve. Measured over 600 campaigns with a cost-level pilot:
    reserve 0 (as shipped): pilot 60.5%, idle 19.2%, bases 0.02/game, stratagems 0.02/game
    reserve 24: pilot 60.2%, idle 10.0%, bases 0.09, stratagems 0.12, theatre battles per war 0.52
    reserve 34: pilot 58.3%, idle 11.8%, bases 0.16, stratagems 0.14
  Reserve 24 restores v0.51's idle target (~10%) without costing the pilot. The prototype is one line in govern(): `const RES=i?0:24,OPT=new Set(['fleet','shield','pd','colony','mine','missile','scan']);const buy=(a,v)=>(OPT.has(a)&&c.ore-COST[a]<RES)?false:order(s,a,v,i)`, with COST {fleet:24,shield:18,pd:22,colony:30,mine:28,missile:22,scan:12}. Run the battery after any change.

## Ready
- Step 8: a sandboxed unpacked host probe and a separate portable probe, by the v0.50 method (unpacked 1.1 s and portable 25.3 s at v0.50, all checks true). Mail me the time.
- The promo: when your take lands, I'll check phase_marks (realtime and ≥300 s), the exactness of the 300 s and 60 s cuts, and the stills (including whether 30–34 exist).
