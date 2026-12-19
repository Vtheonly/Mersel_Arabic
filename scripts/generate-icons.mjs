import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'icons');

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const t = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}
function inTri(px, py, a, b, c) {
  const s = (p1, p2, p3) => (p1[0] - p3[0]) * (p2[1] - p3[1]) - (p2[0] - p3[0]) * (p1[1] - p3[1]);
  const d1 = s([px, py], a, b), d2 = s([px, py], b, c), d3 = s([px, py], c, a);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
}
function inRoundedRect(x, y, s, r) {
  if (x < r && y < r) return (x - r) ** 2 + (y - r) ** 2 <= r ** 2;
  if (x > s - r && y < r) return (x - (s - r)) ** 2 + (y - r) ** 2 <= r ** 2;
  if (x < r && y > s - r) return (x - r) ** 2 + (y - (s - r)) ** 2 <= r ** 2;
  if (x > s - r && y > s - r) return (x - (s - r)) ** 2 + (y - (s - r)) ** 2 <= r ** 2;
  return true;
}

function renderPNG(size, { maskable = false } = {}) {
  const scale = maskable ? 0.68 : 0.86;
  const off = (1 - scale) / 2;
  const map = ([x, y]) => [((x / 40) * scale + off) * size, ((y / 40) * scale + off) * size];
  const w1 = [map([9, 23]), map([30, 11]), map([17.5, 23.5])];
  const w2 = [map([17.5, 23.5]), map([30, 11]), map([23, 30])];
  const fold = [map([17.5, 23.5]), map([30, 11]), map([21, 25.5])];

  const bg = [18, 105, 94, 255];      // #12695e
  const mint = [223, 241, 234, 255];  // #dff1ea
  const gold = [247, 200, 115, 255];  // #f7c873
  const dark = [12, 77, 69, 255];     // #0c4d45

  const raw = Buffer.alloc(size * (1 + size * 4));
  const samples = [0.25, 0.75];
  for (let y = 0; y < size; y++) {
    const rowStart = y * (1 + size * 4);
    raw[rowStart] = 0;
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (const sy of samples) {
        for (const sx of samples) {
          const px = x + sx, py = y + sy;
          let c = bg;
          if (!maskable && !inRoundedRect(px, py, size, size * 0.22)) {
            c = [0, 0, 0, 0];
          } else if (inTri(px, py, ...fold)) {
            c = gold;
          } else if (inTri(px, py, ...w1) || inTri(px, py, ...w2)) {
            c = inTri(px, py, map([20.5, 24.5]), map([23, 30]), map([17.5, 23.5])) ? dark : mint;
          }
          r += c[0]; g += c[1]; b += c[2]; a += c[3];
        }
      }
      const p = rowStart + 1 + x * 4;
      raw[p] = Math.round(r / 4);
      raw[p + 1] = Math.round(g / 4);
      raw[p + 2] = Math.round(b / 4);
      raw[p + 3] = Math.round(a / 4);
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

await fs.mkdir(OUT, { recursive: true });
await fs.writeFile(path.join(OUT, 'icon-192.png'), renderPNG(192));
await fs.writeFile(path.join(OUT, 'icon-512.png'), renderPNG(512));
await fs.writeFile(path.join(OUT, 'icon-maskable-512.png'), renderPNG(512, { maskable: true }));
await fs.writeFile(path.join(OUT, 'apple-touch-icon.png'), renderPNG(180, { maskable: true }));
console.log('Generated PNG icons in icons/');
