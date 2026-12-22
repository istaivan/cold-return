// Cold Return • live/dice/fonts.js
// Original procedural parametric vector font engine (zero external font files, zero licensing issues).
// 8 skeletons × 4 weights × 4 slants × 4 widths × 6 terminal serifs × 6 stroke/decor treatments = 18,432 custom fonts.

const SKELETONS = [
  { id: 'roman',     label: 'Lapidary Roman',   round: 0.2,  gap: 0.0,  sharp: 0.4,  arch: 0.15 },
  { id: 'gothic',    label: 'Blackletter Spire',round: 0.0,  gap: 0.0,  sharp: 0.9,  arch: 0.35 },
  { id: 'stencil',   label: 'Orbital Stencil',  round: 0.1,  gap: 0.18, sharp: 0.2,  arch: 0.0  },
  { id: 'deco',      label: 'Gilded Deco',      round: 0.35, gap: 0.0,  sharp: 0.5,  arch: 0.25 },
  { id: 'techno',    label: 'Machina Grid',     round: 0.0,  gap: 0.08, sharp: 0.65, arch: 0.0  },
  { id: 'runic',     label: 'Boreal Runic',     round: 0.0,  gap: 0.05, sharp: 1.0,  arch: 0.2  },
  { id: 'humanist',  label: 'Voyager Humanist', round: 0.45, gap: 0.0,  sharp: 0.1,  arch: 0.1  },
  { id: 'brutalist', label: 'Monolith Display', round: 0.05, gap: 0.0,  sharp: 0.3,  arch: 0.0  },
];
const WEIGHTS = [
  { id: 'hair',  label: 'Hairline',   w: 0.065 },
  { id: 'reg',   label: 'Regular',    w: 0.095 },
  { id: 'bold',  label: 'Bold',       w: 0.132 },
  { id: 'heavy', label: 'Ultra',      w: 0.168 },
];
const SLANTS = [
  { id: 'back',   label: 'Backslant',  sk: -0.14 },
  { id: 'up',     label: 'Upright',    sk: 0.0 },
  { id: 'ital',   label: 'Italic',     sk: 0.16 },
  { id: 'racing', label: 'Oblique',    sk: 0.28 },
];
const WIDTHS = [
  { id: 'cond',  label: 'Condensed',   sx: 0.72 },
  { id: 'norm',  label: 'Standard',    sx: 0.94 },
  { id: 'ext',   label: 'Extended',    sx: 1.16 },
  { id: 'wide',  label: 'Monumental',  sx: 1.32 },
];
const SERIFS = [
  { id: 'sans',    label: 'Clean Sans' },
  { id: 'slab',    label: 'Heavy Slab' },
  { id: 'bracket', label: 'Bracketed Serif' },
  { id: 'wedge',   label: 'Wedge Spur' },
  { id: 'ball',    label: 'Orb Terminal' },
  { id: 'fork',    label: 'Forked Crown' },
];
const DECORS = [
  { id: 'solid',   label: 'Solid Cast' },
  { id: 'inline',  label: 'Engraved Inline' },
  { id: 'outline', label: 'Hollow Outline' },
  { id: 'extrude', label: '3D Extruded' },
  { id: 'rivet',   label: 'Riveted Plate' },
  { id: 'glow',    label: 'Phosphor Glow' },
];

export const FONT_STYLE_SPACE = SKELETONS.length * WEIGHTS.length * SLANTS.length * WIDTHS.length * SERIFS.length * DECORS.length;

function rngFor(seed) {
  let x = ((seed | 0) ^ 0x2f6e2b1) >>> 0;
  return () => { x = (Math.imul(1664525, x) + 1013904223) >>> 0; return x / 4294967296; };
}

export function pickCustomFont(seed) {
  const r = rngFor(seed);
  const sk = SKELETONS[Math.floor(r() * SKELETONS.length)];
  const wt = WEIGHTS[Math.floor(r() * WEIGHTS.length)];
  const sl = SLANTS[Math.floor(r() * SLANTS.length)];
  const wd = WIDTHS[Math.floor(r() * WIDTHS.length)];
  const sf = SERIFS[Math.floor(r() * SERIFS.length)];
  const dc = DECORS[Math.floor(r() * DECORS.length)];
  return {
    name: `${sk.label} ${wt.label} (${sf.label} · ${dc.label})`,
    skeleton: sk,
    weight: wt,
    slant: sl,
    width: wd,
    serif: sf,
    decor: dc,
  };
}

// Normalized [0..1]×[0..1] original vector stroke polylines for digits, %, +, /, and uppercase letters
const GLYPHS = {
  '0': [[[0.18,0.12],[0.5,0.02],[0.82,0.12],[0.9,0.5],[0.82,0.88],[0.5,0.98],[0.18,0.88],[0.1,0.5],[0.18,0.12]], [[0.24,0.78],[0.76,0.22]]],
  '1': [[[0.26,0.24],[0.52,0.04],[0.52,0.96]], [[0.22,0.96],[0.82,0.96]]],
  '2': [[[0.14,0.24],[0.34,0.04],[0.72,0.04],[0.88,0.22],[0.82,0.44],[0.14,0.96],[0.9,0.96]]],
  '3': [[[0.16,0.14],[0.46,0.04],[0.82,0.14],[0.82,0.38],[0.44,0.48],[0.86,0.60],[0.84,0.86],[0.46,0.98],[0.14,0.86]]],
  '4': [[[0.74,0.96],[0.74,0.04],[0.12,0.66],[0.92,0.66]]],
  '5': [[[0.84,0.04],[0.18,0.04],[0.16,0.44],[0.62,0.42],[0.88,0.58],[0.82,0.86],[0.48,0.98],[0.14,0.88]]],
  '6': [[[0.78,0.12],[0.46,0.04],[0.16,0.24],[0.12,0.72],[0.36,0.96],[0.76,0.92],[0.88,0.68],[0.66,0.48],[0.14,0.56]]],
  '7': [[[0.12,0.06],[0.90,0.06],[0.38,0.96]], [[0.38,0.50],[0.74,0.50]]],
  '8': [[[0.5,0.48],[0.18,0.34],[0.20,0.12],[0.5,0.04],[0.80,0.12],[0.82,0.34],[0.5,0.48],[0.14,0.66],[0.18,0.88],[0.5,0.98],[0.82,0.88],[0.86,0.66],[0.5,0.48]]],
  '9': [[[0.86,0.44],[0.34,0.52],[0.14,0.32],[0.24,0.08],[0.64,0.04],[0.88,0.28],[0.84,0.76],[0.54,0.96],[0.22,0.88]]],
  '%': [[[0.16,0.94],[0.84,0.06]], [[0.14,0.16],[0.30,0.08],[0.38,0.22],[0.22,0.32],[0.14,0.16]], [[0.62,0.76],[0.78,0.68],[0.86,0.82],[0.70,0.92],[0.62,0.76]]],
  '+': [[[0.5,0.22],[0.5,0.78]], [[0.18,0.5],[0.82,0.5]]],
  '=': [[[0.16,0.36],[0.84,0.36]], [[0.16,0.64],[0.84,0.64]]],
  ':': [[[0.46,0.28],[0.54,0.28]], [[0.46,0.74],[0.54,0.74]]],
  '(': [[[0.68,0.06],[0.36,0.30],[0.30,0.50],[0.36,0.70],[0.68,0.94]]],
  ')': [[[0.32,0.06],[0.64,0.30],[0.70,0.50],[0.64,0.70],[0.32,0.94]]],
  '•': [[[0.42,0.44],[0.58,0.44],[0.58,0.56],[0.42,0.56],[0.42,0.44]]],
  '/': [[[0.2,0.96],[0.8,0.04]]],
  '-': [[[0.18,0.5],[0.82,0.5]]],
  '.': [[[0.45,0.88],[0.55,0.88]]],
  'A': [[[0.1,0.96],[0.5,0.04],[0.9,0.96]], [[0.24,0.64],[0.76,0.64]]],
  'B': [[[0.16,0.04],[0.16,0.96],[0.68,0.96],[0.86,0.78],[0.76,0.52],[0.16,0.48],[0.74,0.44],[0.82,0.20],[0.64,0.04],[0.16,0.04]]],
  'C': [[[0.86,0.20],[0.58,0.04],[0.22,0.18],[0.12,0.5],[0.22,0.82],[0.58,0.96],[0.86,0.80]]],
  'D': [[[0.16,0.04],[0.16,0.96],[0.58,0.96],[0.86,0.74],[0.86,0.26],[0.58,0.04],[0.16,0.04]]],
  'E': [[[0.84,0.04],[0.16,0.04],[0.16,0.96],[0.86,0.96]], [[0.16,0.48],[0.70,0.48]]],
  'F': [[[0.84,0.04],[0.16,0.04],[0.16,0.96]], [[0.16,0.48],[0.68,0.48]]],
  'G': [[[0.84,0.20],[0.56,0.04],[0.20,0.18],[0.12,0.5],[0.22,0.84],[0.58,0.96],[0.86,0.80],[0.86,0.52],[0.52,0.52]]],
  'H': [[[0.16,0.04],[0.16,0.96]], [[0.84,0.04],[0.84,0.96]], [[0.16,0.48],[0.84,0.48]]],
  'I': [[[0.5,0.04],[0.5,0.96]], [[0.26,0.04],[0.74,0.04]], [[0.26,0.96],[0.74,0.96]]],
  'J': [[[0.74,0.04],[0.74,0.78],[0.52,0.96],[0.22,0.86]]],
  'K': [[[0.16,0.04],[0.16,0.96]], [[0.84,0.04],[0.20,0.50],[0.86,0.96]]],
  'L': [[[0.18,0.04],[0.18,0.96],[0.84,0.96]]],
  'M': [[[0.12,0.96],[0.16,0.04],[0.50,0.58],[0.84,0.04],[0.88,0.96]]],
  'N': [[[0.16,0.96],[0.16,0.04],[0.84,0.96],[0.84,0.04]]],
  'O': [[[0.5,0.04],[0.84,0.22],[0.88,0.5],[0.84,0.78],[0.5,0.96],[0.16,0.78],[0.12,0.5],[0.16,0.22],[0.5,0.04]]],
  'P': [[[0.16,0.96],[0.16,0.04],[0.68,0.04],[0.86,0.22],[0.82,0.44],[0.64,0.54],[0.16,0.54]]],
  'Q': [[[0.5,0.04],[0.84,0.22],[0.88,0.5],[0.84,0.78],[0.5,0.96],[0.16,0.78],[0.12,0.5],[0.16,0.22],[0.5,0.04]], [[0.58,0.68],[0.92,0.98]]],
  'R': [[[0.16,0.96],[0.16,0.04],[0.68,0.04],[0.84,0.22],[0.80,0.44],[0.62,0.52],[0.16,0.52]], [[0.52,0.52],[0.86,0.96]]],
  'S': [[[0.84,0.16],[0.54,0.04],[0.18,0.14],[0.16,0.36],[0.50,0.48],[0.84,0.62],[0.82,0.86],[0.48,0.96],[0.14,0.84]]],
  'T': [[[0.10,0.06],[0.90,0.06]], [[0.50,0.06],[0.50,0.96]]],
  'U': [[[0.16,0.04],[0.16,0.74],[0.36,0.96],[0.64,0.96],[0.84,0.74],[0.84,0.04]]],
  'V': [[[0.12,0.04],[0.50,0.96],[0.88,0.04]]],
  'W': [[[0.10,0.04],[0.26,0.96],[0.50,0.44],[0.74,0.96],[0.90,0.04]]],
  'X': [[[0.14,0.04],[0.86,0.96]], [[0.86,0.04],[0.14,0.96]]],
  'Y': [[[0.14,0.04],[0.50,0.48],[0.86,0.04]], [[0.50,0.48],[0.50,0.96]]],
  'Z': [[[0.14,0.06],[0.86,0.06],[0.14,0.94],[0.86,0.94]]],
  // v0.58 (claude): a lowercase alphabet for the title-screen copyright line, in the same normalized box. The x-height
  // runs from v 0.42 to the shared 0.96 baseline, ascenders reach 0.04 and descenders fall to 1.2. The dice draw digits
  // and capitals only (drawCustomText upper-cases), so none of this changes a die.
  'a': [[[0.78,0.42],[0.78,0.96]], [[0.78,0.55],[0.60,0.42],[0.34,0.42],[0.18,0.56],[0.16,0.78],[0.30,0.94],[0.56,0.96],[0.78,0.82]]],
  'b': [[[0.20,0.04],[0.20,0.96]], [[0.20,0.56],[0.40,0.42],[0.66,0.42],[0.82,0.58],[0.84,0.80],[0.68,0.95],[0.42,0.96],[0.20,0.84]]],
  'c': [[[0.80,0.50],[0.62,0.42],[0.36,0.42],[0.18,0.56],[0.16,0.80],[0.34,0.95],[0.62,0.96],[0.80,0.88]]],
  'd': [[[0.80,0.04],[0.80,0.96]], [[0.80,0.56],[0.60,0.42],[0.34,0.42],[0.18,0.58],[0.16,0.80],[0.32,0.95],[0.58,0.96],[0.80,0.84]]],
  'e': [[[0.18,0.68],[0.82,0.68],[0.78,0.50],[0.60,0.42],[0.36,0.42],[0.18,0.56],[0.16,0.80],[0.34,0.95],[0.62,0.96],[0.80,0.88]]],
  'f': [[[0.76,0.10],[0.62,0.04],[0.48,0.08],[0.42,0.22],[0.42,0.96]], [[0.20,0.44],[0.72,0.44]]],
  'g': [[[0.80,0.42],[0.80,1.08],[0.66,1.20],[0.38,1.20],[0.22,1.10]], [[0.80,0.56],[0.60,0.42],[0.34,0.42],[0.18,0.56],[0.18,0.78],[0.34,0.92],[0.60,0.92],[0.80,0.80]]],
  'h': [[[0.20,0.04],[0.20,0.96]], [[0.20,0.56],[0.40,0.42],[0.64,0.42],[0.80,0.56],[0.80,0.96]]],
  'i': [[[0.50,0.42],[0.50,0.96]], [[0.47,0.20],[0.53,0.20]]],
  'j': [[[0.56,0.42],[0.56,1.08],[0.44,1.20],[0.26,1.16]], [[0.53,0.20],[0.59,0.20]]],
  'k': [[[0.20,0.04],[0.20,0.96]], [[0.76,0.42],[0.22,0.72],[0.80,0.96]]],
  'l': [[[0.46,0.04],[0.46,0.86],[0.56,0.96],[0.66,0.94]]],
  'm': [[[0.12,0.42],[0.12,0.96]], [[0.12,0.54],[0.26,0.42],[0.42,0.44],[0.50,0.56],[0.50,0.96]], [[0.50,0.56],[0.62,0.42],[0.78,0.44],[0.88,0.56],[0.88,0.96]]],
  'n': [[[0.20,0.42],[0.20,0.96]], [[0.20,0.56],[0.40,0.42],[0.64,0.42],[0.80,0.56],[0.80,0.96]]],
  'o': [[[0.50,0.42],[0.76,0.50],[0.84,0.69],[0.76,0.88],[0.50,0.96],[0.24,0.88],[0.16,0.69],[0.24,0.50],[0.50,0.42]]],
  'p': [[[0.20,0.42],[0.20,1.20]], [[0.20,0.56],[0.40,0.42],[0.66,0.42],[0.82,0.58],[0.84,0.80],[0.68,0.95],[0.42,0.96],[0.20,0.84]]],
  'q': [[[0.80,0.42],[0.80,1.20]], [[0.80,0.56],[0.60,0.42],[0.34,0.42],[0.18,0.58],[0.16,0.80],[0.32,0.95],[0.58,0.96],[0.80,0.84]]],
  'r': [[[0.26,0.42],[0.26,0.96]], [[0.26,0.60],[0.42,0.45],[0.60,0.42],[0.76,0.46]]],
  's': [[[0.78,0.48],[0.56,0.42],[0.30,0.44],[0.20,0.56],[0.32,0.66],[0.68,0.72],[0.80,0.84],[0.68,0.95],[0.40,0.96],[0.18,0.90]]],
  't': [[[0.42,0.14],[0.42,0.84],[0.54,0.96],[0.72,0.92]], [[0.20,0.44],[0.72,0.44]]],
  'u': [[[0.20,0.42],[0.20,0.82],[0.36,0.96],[0.60,0.96],[0.80,0.84]], [[0.80,0.42],[0.80,0.96]]],
  'v': [[[0.18,0.42],[0.50,0.96],[0.82,0.42]]],
  'w': [[[0.10,0.42],[0.28,0.96],[0.50,0.56],[0.72,0.96],[0.90,0.42]]],
  'x': [[[0.20,0.42],[0.80,0.96]], [[0.80,0.42],[0.20,0.96]]],
  'y': [[[0.18,0.42],[0.50,0.96]], [[0.82,0.42],[0.42,1.12],[0.30,1.20],[0.20,1.18]]],
  'z': [[[0.20,0.44],[0.80,0.44],[0.20,0.94],[0.80,0.94]]],
};
// v0.58: proportional advance for single-glyph setting (drawGlyph). drawCustomText keeps its fixed advance.
const ADVANCE = { 'i': 0.46, 'l': 0.5, 'j': 0.52, 't': 0.62, 'f': 0.62, 'r': 0.64, '(': 0.56, ')': 0.56, '.': 0.42, ' ': 0.5,
  '1': 0.72, 'I': 0.6, 'm': 1.08, 'w': 1.06, 'M': 1.1, 'W': 1.12 };
export const glyphAdvance = (ch) => ADVANCE[ch] ?? 1;
export const hasGlyph = (ch) => ch === ' ' || !!GLYPHS[ch];

function drawTerminal(ctx, x, y, size, serifId, color) {
  if (serifId === 'sans') return;
  ctx.fillStyle = color;
  if (serifId === 'slab') {
    ctx.fillRect(x - size * 0.9, y - size * 0.35, size * 1.8, size * 0.7);
  } else if (serifId === 'ball') {
    ctx.beginPath(); ctx.arc(x, y, size * 0.62, 0, Math.PI * 2); ctx.fill();
  } else if (serifId === 'wedge' || serifId === 'fork') {
    ctx.beginPath();
    ctx.moveTo(x - size * 0.85, y - size * 0.45);
    ctx.lineTo(x + size * 0.85, y);
    ctx.lineTo(x - size * 0.55, y + size * 0.55);
    ctx.closePath();
    ctx.fill();
  } else {
    // bracketed serif
    ctx.fillRect(x - size * 0.75, y - size * 0.28, size * 1.5, size * 0.56);
  }
}

function strokeGlyph(ctx, ch, ox, oy, gw, gh, font, color, bgCut) {
  const strokes = GLYPHS[ch];
  if (!strokes) return;
  const sk = font.skeleton;
  const lw = Math.max(1.5, gh * font.weight.w);
  const slant = font.slant.sk;

  const pt = ([u, v]) => {
    const ux = u + (0.5 - v) * slant + (sk.arch * Math.sin(v * Math.PI) * (u > 0.5 ? 0.06 : -0.06));
    return [ox + ux * gw, oy + v * gh];
  };

  const trace = (passDx = 0, passDy = 0) => {
    for (const poly of strokes) {
      ctx.beginPath();
      for (let i = 0; i < poly.length; i++) {
        const [x, y] = pt(poly[i]);
        if (i === 0) ctx.moveTo(x + passDx, y + passDy);
        else {
          if (sk.gap > 0 && i === 1 && poly.length >= 3) {
            const [px, py] = pt(poly[i - 1]);
            ctx.lineTo(px + (x - px) * (1 - sk.gap) + passDx, py + (y - py) * (1 - sk.gap) + passDy);
            ctx.moveTo(x + passDx, y + passDy);
          } else {
            ctx.lineTo(x + passDx, y + passDy);
          }
        }
      }
      ctx.stroke();
    }
  };

  ctx.lineCap = sk.round > 0.25 ? 'round' : 'square';
  ctx.lineJoin = sk.sharp > 0.5 ? 'miter' : 'round';

  // Extruded / shadow pass
  if (font.decor.id === 'extrude') {
    ctx.strokeStyle = 'rgba(0,0,0,0.58)';
    ctx.lineWidth = lw;
    trace(lw * 0.48, lw * 0.48);
  } else if (font.decor.id === 'glow') {
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = lw * 1.8;
    ctx.strokeStyle = color;
    ctx.lineWidth = lw * 0.92;
    trace(0, 0);
    ctx.restore();
  }

  // Main stroke
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  trace(0, 0);

  // Inline / Hollow Outline / Rivet treatments
  if (font.decor.id === 'inline' || font.decor.id === 'outline') {
    ctx.strokeStyle = bgCut || '#081629';
    ctx.lineWidth = lw * (font.decor.id === 'outline' ? 0.56 : 0.34);
    trace(0, 0);
  } else if (font.decor.id === 'rivet') {
    ctx.fillStyle = bgCut || '#081629';
    for (const poly of strokes) {
      const [x, y] = pt(poly[0]);
      ctx.beginPath(); ctx.arc(x, y, lw * 0.24, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Serif terminals on stroke endpoints
  for (const poly of strokes) {
    const [x0, y0] = pt(poly[0]);
    const [x1, y1] = pt(poly[poly.length - 1]);
    drawTerminal(ctx, x0, y0, lw * 0.72, font.serif.id, color);
    drawTerminal(ctx, x1, y1, lw * 0.72, font.serif.id, color);
  }
}

/**
 * Renders any text string in the rolled procedural custom font onto a 2D canvas context.
 */
export function drawCustomText(ctx, text, cx, cy, heightPx, font, color, bgCut = '#081629') {
  const str = String(text || '').toUpperCase();
  const gw = heightPx * 0.62 * font.width.sx;
  const adv = gw * 1.18;
  const totalW = str.length * adv - (adv - gw);
  let x = cx - totalW * 0.5;
  const oy = cy - heightPx * 0.5;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch !== ' ') strokeGlyph(ctx, ch, x, oy, gw, heightPx, font, color, bgCut);
    x += ch === ' ' ? adv * 0.52 : adv;
  }
}

/** v0.58: one glyph, any case, in a rolled font, top-left at (ox, oy) in a gw × gh box (the copyright line sets its own advance). */
export function drawGlyph(ctx, ch, ox, oy, gw, gh, font, color, bgCut = '#081629') {
  if (ch !== ' ') strokeGlyph(ctx, ch, ox, oy, gw, gh, font, color, bgCut);
}

export function selfCheck() {
  const f1 = pickCustomFont(11), f2 = pickCustomFont(22);
  return FONT_STYLE_SPACE === 18432 && f1.name !== f2.name && Object.keys(GLYPHS).length >= 36;
}
