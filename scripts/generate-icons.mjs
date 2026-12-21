// Generates square favicon/app icons from public/logo.png at build time.
// Pure Node (zlib only) so no image dependency is needed on Vercel.
// Google requires a square favicon (multiple of 48px); logo.png is 386x402.
import { readFileSync, writeFileSync } from 'node:fs';
import { inflateSync, deflateSync } from 'node:zlib';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(root, 'public');

// --- PNG decode (8-bit RGBA/RGB, non-interlaced) ---
function decodePng(buf) {
  let off = 8, width, height, bitDepth, colorType, idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off), type = buf.toString('ascii', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') { width = data.readUInt32BE(0); height = data.readUInt32BE(4); bitDepth = data[8]; colorType = data[9]; }
    if (type === 'IDAT') idat.push(data);
    off += 12 + len;
  }
  if (bitDepth !== 8 || ![2, 6].includes(colorType)) throw new Error(`unsupported PNG depth=${bitDepth} type=${colorType}`);
  const ch = colorType === 6 ? 4 : 3, raw = inflateSync(Buffer.concat(idat));
  const stride = width * ch, out = Buffer.alloc(width * height * 4);
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)], line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= ch ? line[i - ch] : 0, b = prev[i], c = i >= ch ? prev[i - ch] : 0;
      if (filter === 1) line[i] = (line[i] + a) & 255;
      else if (filter === 2) line[i] = (line[i] + b) & 255;
      else if (filter === 3) line[i] = (line[i] + ((a + b) >> 1)) & 255;
      else if (filter === 4) {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        line[i] = (line[i] + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 255;
      }
    }
    for (let x = 0; x < width; x++) {
      const s = x * ch, d = (y * width + x) * 4;
      out[d] = line[s]; out[d + 1] = line[s + 1]; out[d + 2] = line[s + 2];
      out[d + 3] = ch === 4 ? line[s + 3] : 255;
    }
    prev = line;
  }
  return { width, height, data: out };
}

// --- PNG encode (RGBA) ---
const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0;
});
function crc32(buf) { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function chunk(type, data) {
  const head = Buffer.alloc(8); head.writeUInt32BE(data.length, 0); head.write(type, 4, 'ascii');
  const tail = Buffer.alloc(4); tail.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, tail]);
}
function encodePng(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ]);
}

// Square canvas, near-black brand background, logo centered (bilinear, alpha-composited)
function renderIcon(logo, size) {
  const out = Buffer.alloc(size * size * 4);
  for (let i = 0; i < size * size; i++) { out[i * 4] = 5; out[i * 4 + 1] = 5; out[i * 4 + 2] = 5; out[i * 4 + 3] = 255; }
  const inner = Math.round(size * 0.88);
  const scale = Math.min(inner / logo.width, inner / logo.height);
  const w = Math.round(logo.width * scale), h = Math.round(logo.height * scale);
  const ox = Math.round((size - w) / 2), oy = Math.round((size - h) / 2);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const sx = (x + 0.5) / scale - 0.5, sy = (y + 0.5) / scale - 0.5;
    const x0 = Math.max(0, Math.floor(sx)), y0 = Math.max(0, Math.floor(sy));
    const x1 = Math.min(logo.width - 1, x0 + 1), y1 = Math.min(logo.height - 1, y0 + 1);
    const fx = Math.min(1, Math.max(0, sx - x0)), fy = Math.min(1, Math.max(0, sy - y0));
    const d = ((oy + y) * size + ox + x) * 4;
    for (let c = 0; c < 3; c++) {
      const v = (logo.data[(y0 * logo.width + x0) * 4 + c] * (1 - fx) + logo.data[(y0 * logo.width + x1) * 4 + c] * fx) * (1 - fy)
        + (logo.data[(y1 * logo.width + x0) * 4 + c] * (1 - fx) + logo.data[(y1 * logo.width + x1) * 4 + c] * fx) * fy;
      const a = ((logo.data[(y0 * logo.width + x0) * 4 + 3] * (1 - fx) + logo.data[(y0 * logo.width + x1) * 4 + 3] * fx) * (1 - fy)
        + (logo.data[(y1 * logo.width + x0) * 4 + 3] * (1 - fx) + logo.data[(y1 * logo.width + x1) * 4 + 3] * fx) * fy) / 255;
      out[d + c] = Math.round(v * a + out[d + c] * (1 - a));
    }
  }
  return encodePng(size, out);
}

const logo = decodePng(readFileSync(join(pub, 'logo.png')));
const targets = [[512, 'icon-512.png'], [192, 'icon-192.png'], [180, 'apple-touch-icon.png'], [96, 'favicon-96.png'], [48, 'favicon-48.png']];
for (const [size, name] of targets) writeFileSync(join(pub, name), renderIcon(logo, size));

// favicon.ico wrapping PNG entries (16/32/48)
const icoSizes = [16, 32, 48], pngs = icoSizes.map((s) => renderIcon(logo, s));
const head = Buffer.alloc(6 + icoSizes.length * 16);
head.writeUInt16LE(1, 2); head.writeUInt16LE(icoSizes.length, 4);
let offset = head.length;
icoSizes.forEach((s, i) => {
  const e = 6 + i * 16;
  head[e] = s; head[e + 1] = s; head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6);
  head.writeUInt32LE(pngs[i].length, e + 8); head.writeUInt32LE(offset, e + 12);
  offset += pngs[i].length;
});
writeFileSync(join(pub, 'favicon.ico'), Buffer.concat([head, ...pngs]));
console.log('icons generated: favicon.ico, favicon-48/96, icon-192/512, apple-touch-icon');

// Share image: write the embedded 1200x630 og-share-v3-20261221.png into public/
const { OG_IMAGE_BASE64 } = await import('./og-image-data.mjs');
writeFileSync(join(pub, 'og-share-v3-20261221.png'), Buffer.from(OG_IMAGE_BASE64, 'base64'));
console.log('og-share-v3-20261221.png written');
