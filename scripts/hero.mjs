// Builds public/hero.webp: duotone screen-print treatment of the town hall photo.
// Usage: node scripts/hero.mjs <local-image>
import sharp from 'sharp';

const src = process.argv[2];
if (!src) { console.error('usage: node scripts/hero.mjs <image>'); process.exit(1); }

const W = 960, H = Math.round(W * 0.64), CELL = 5;
const base = await sharp(src).resize(W, H, { fit: 'cover' }).greyscale().normalise().blur(0.6).raw().toBuffer({ resolveWithObject: true });
const { data } = base;
// Duotone: shadows -> deep blue, lights -> warm yellow; dots darken the mids.
const out = Buffer.alloc(W * H * 4);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = y * W + x, l = data[i] / 255;
  const cx = (x % CELL) - CELL / 2 + 0.5, cy = (y % CELL) - CELL / 2 + 0.5;
  const r = Math.hypot(cx, cy) / (CELL * 0.72);
  const dot = r < (1 - l) * 1.05 ? 1 : 0;
  const k = dot ? 0.55 : 1;
  const t = Math.pow(l, 1.15);
  const R = (18 + (252 - 18) * t) * k, G = (34 + (209 - 34) * t) * k, B = (110 + (22 - 110) * t) * k;
  out[i * 4] = R; out[i * 4 + 1] = G; out[i * 4 + 2] = B; out[i * 4 + 3] = 255;
}
await sharp(out, { raw: { width: W, height: H, channels: 4 } }).extract({ left: 6, top: 6, width: W - 12, height: H - 12 }).webp({ quality: 38 }).toFile('public/hero.webp');
console.log('public/hero.webp written');
