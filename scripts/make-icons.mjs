// Renders the app icons in public/ from the doodle logo in src/lib/logo.js. Run with: npm run icons
// Design: dotted notebook paper, a pink marker blob, a sketchy ink circle, a hand-drawn W,
// a little heart and a sparkle (the same drawing as the start screen).
import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';
import { logoSvg } from '../src/lib/logo.js';

const full = logoSvg({ rounded: true });
const square = logoSvg({ rounded: false });               // iOS rounds the corners itself
const maskable = logoSvg({ rounded: false, inset: 0.8 }); // Android crops to a circle/squircle

await writeFile('public/favicon.svg', full);
for (const [file, svg, size] of [
  ['public/pwa-192.png', full, 192],
  ['public/pwa-512.png', full, 512],
  ['public/pwa-maskable-512.png', maskable, 512],
  ['public/apple-touch-icon.png', square, 180],
]) {
  await sharp(Buffer.from(svg)).resize(size, size).png().toFile(file);
  console.log('wrote', file);
}
// A small preview to check legibility at favicon size.
await sharp(Buffer.from(full)).resize(48, 48).png().toFile(process.env.ICON_PREVIEW || 'icon-48-preview.png');
