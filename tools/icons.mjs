// Project-specific minimalist calendar & Nordic sun icon for SE Semesterersättning.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function isRoundedRect(x, y, x0, y0, w, h, r) {
  if (x < x0 || x > x0 + w || y < y0 || y > y0 + h) return false;
  const cx = x < x0 + r ? x0 + r : x > x0 + w - r ? x0 + w - r : x;
  const cy = y < y0 + r ? y0 + r : y > y0 + h - r ? y0 + h - r : y;
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const nx = (x + 0.5) / n;
      const ny = (y + 0.5) / n;
      let color = 0x2f4f42; // Nordic pine background

      const inCard = isRoundedRect(nx, ny, 0.22, 0.24, 0.56, 0.56, 0.08);
      const inCardInner = isRoundedRect(nx, ny, 0.27, 0.37, 0.46, 0.38, 0.04);
      const leftPin = isRoundedRect(nx, ny, 0.33, 0.17, 0.07, 0.13, 0.03);
      const rightPin = isRoundedRect(nx, ny, 0.60, 0.17, 0.07, 0.13, 0.03);
      const sunDist = Math.hypot(nx - 0.50, ny - 0.56);

      if (leftPin || rightPin || inCard) {
        color = 0xf5f3ec; // Warm oat calendar card
      }
      if (inCardInner) {
        color = 0x2f4f42;
      }
      if (sunDist <= 0.11) {
        color = 0xc89d3c; // Warm Nordic summer sun
      }
      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
