// The Weee logo, doodle style: a pink marker blob, a sketchy ink circle drawn twice
// (like a pen going round again), a hand-drawn W, a little heart and a sparkle.
// Shapes are plain paths (no fonts), on a 512 canvas centred at 256, so the app icons
// (scripts/make-icons.mjs) and the start screen (Splash) draw exactly the same thing.

const f = n => n.toFixed(1);

// A wobbly loop: radius r, nudged by a few slow waves. `turns` > 1 overshoots the start like a pen.
export function wobblyLoop({ cx = 256, cy = 256, r, seed = 0, wobble = 0.035, turns = 1, start = -1.9 }) {
  const steps = Math.round(64 * turns);
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const a = start + (i / 64) * Math.PI * 2;
    const k = 1 + wobble * (Math.sin(a * 2 + seed) * 0.6 + Math.sin(a * 3 + seed * 1.7) * 0.4) + (turns > 1 ? (i / steps) * 0.03 : 0);
    pts.push([cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k * 0.97]);
  }
  // Smooth it with quadratic curves through the midpoints.
  let d = `M ${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
    d += ` Q ${f(pts[i][0])} ${f(pts[i][1])} ${f(mx)} ${f(my)}`;
  }
  return d;
}

export const LOGO = {
  ink: '#1A1814',
  paper: '#FBF8F1',
  pink: '#F7AFC2',
  heartFill: '#F2557A',
  blob: wobblyLoop({ cx: 266, cy: 268, r: 158, seed: 2.2, wobble: 0.07 }),
  ring: wobblyLoop({ r: 176, seed: 0.4, wobble: 0.03, turns: 1.08 }),
  ring2: wobblyLoop({ r: 170, seed: 3.1, wobble: 0.04, turns: 0.92, start: -1.2 }),
  // The W: four strokes with a slight hand-drawn bend.
  w: 'M 160 196 Q 176 262 200 322 Q 226 268 254 226 Q 280 272 308 322 Q 332 260 352 194',
  heart: 'M 404 120 C 392 98 360 106 366 132 C 370 150 392 162 404 176 C 416 162 438 150 442 132 C 448 106 416 98 404 120 Z',
  sparkle: 'M 86 64 L 86 112 M 62 88 L 110 88 M 72 74 L 100 102 M 100 74 L 72 102',
};

// The whole icon as an SVG string. `inset` < 1 shrinks the drawing for maskable icons.
export function logoSvg({ rounded = true, inset = 1, dots = true } = {}) {
  const L = LOGO;
  const t = `translate(256 256) scale(${inset}) translate(-256 -256)`;
  const dotGrid = dots
    ? Array.from({ length: 15 }, (_, i) => Array.from({ length: 15 }, (_, j) => `<circle cx="${18 + j * 34}" cy="${18 + i * 34}" r="3" fill="${L.ink}" fill-opacity="0.13"/>`).join('')).join('')
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="${rounded ? 112 : 0}" fill="${L.paper}"/>
  ${dotGrid}
  <g transform="${t}">
    <path d="${L.blob}" fill="${L.pink}"/>
    <path d="${L.ring}" fill="none" stroke="${L.ink}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${L.ring2}" fill="none" stroke="${L.ink}" stroke-width="5" stroke-linecap="round" stroke-opacity="0.75"/>
    <path d="${L.w}" fill="none" stroke="${L.ink}" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${L.heart}" fill="${L.heartFill}" stroke="${L.ink}" stroke-width="9" stroke-linejoin="round"/>
    <path d="${L.sparkle}" fill="none" stroke="${L.ink}" stroke-width="9" stroke-linecap="round"/>
  </g>
</svg>`;
}
