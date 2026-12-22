// Cold Return • zig/serendipity_kernel.zig
// TECHNIQUE: ieee754-freestanding-wasm - Deterministic f64 Technological Serendipity continuum,
// missile transit compression, close-orbit PD deflection, and modular fleet combat rating kernel.
// Shared byte-exact mathematical contract with live/src/sim.js (JS twin).

export fn cr_hull_cap(seren: f64) f64 {
    const s = if (seren < 0.0) 0.0 else if (seren > 1.0) 1.0 else seren;
    return 200.0 + @floor(s * 140.0);
}

export fn cr_max_tech(seren: f64) f64 {
    if (seren < 0.15) return 2.0;
    if (seren < 0.40) return 4.0;
    if (seren < 0.65) return 6.0;
    if (seren < 0.85) return 7.0;
    return 8.0;
}

export fn cr_tech_rate(seren: f64, focus_research: f64) f64 {
    const s = if (seren < 0.0) 0.0 else if (seren > 1.0) 1.0 else seren;
    const base = 0.55 + s * 1.15;
    return if (focus_research > 0.5) base * 1.65 else base;
}

export fn cr_transit_scale(seren: f64, tech: f64) f64 {
    const s = if (seren < 0.0) 0.0 else if (seren > 1.0) 1.0 else seren;
    const t = if (tech < 0.0) 0.0 else if (tech > 8.0) 8.0 else tech;
    // Zero serendipity stays at 1.0x pure ballistic comet coast; high serendipity + late tech approaches Star Trek warp speed.
    const drive = s * (t / 8.0);
    const scale = 1.0 - drive * 0.84;
    return if (scale < 0.14) 0.14 else scale;
}

export fn cr_missile_years(coast: f64, seren: f64, tech: f64) f64 {
    const c = if (coast < 1.0) 1.0 else coast;
    const s = if (seren < 0.0) 0.0 else if (seren > 1.0) 1.0 else seren;
    const raw = c * (0.42 - s * 0.22) * cr_transit_scale(s, tech);
    const floored = @floor(raw);
    return if (floored < 6.0) 6.0 else floored;
}

export fn cr_deflect_prob(pd: f64, tech: f64, seren: f64) f64 {
    const p = 0.22 + pd * 0.10 + tech * 0.035 + seren * 0.12;
    if (p < 0.18) return 0.18;
    if (p > 0.88) return 0.88;
    return p;
}

export fn cr_ship_rating(atk: f64, def: f64, spd: f64, tech: f64, seren: f64) f64 {
    return atk * 1.25 + def * 1.1 + spd * 0.85 + tech * 1.5 + seren * 4.0;
}
