/* GridForge — generates panel + plugin PNG icons (no dependencies) */
const zlib = require('zlib');
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '..', 'icons');
fs.mkdirSync(OUT, { recursive: true });

/* ------------------------------------------------------------------ PNG */
let CRC_TABLE = null;
function crcTable() {
  if (CRC_TABLE) return CRC_TABLE;
  CRC_TABLE = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    CRC_TABLE[n] = c;
  }
  return CRC_TABLE;
}

function crc32(buf) {
  const t = crcTable();
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = t[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}

function encodePNG(w, h, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;   /* bit depth */
  ihdr[9] = 6;   /* RGBA */
  const stride = w * 4;
  const raw = Buffer.alloc((stride + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (stride + 1)] = 0; /* filter: none */
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

/* --------------------------------------------------------------- drawing */
const SS = 4; /* supersampling */

function lerp(a, b, t) { return a + (b - a) * t; }

function insideRoundRect(x, y, x0, y0, w, h, r) {
  if (x < x0 || y < y0 || x > x0 + w || y > y0 + h) return false;
  const cx = Math.min(Math.max(x, x0 + r), x0 + w - r);
  const cy = Math.min(Math.max(y, y0 + r), y0 + h - r);
  const dx = x - cx, dy = y - cy;
  return dx * dx + dy * dy <= r * r;
}

function render(size, sample) {
  const out = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const px = x + (sx + 0.5) / SS;
          const py = y + (sy + 0.5) / SS;
          const c = sample(px, py);
          if (!c) continue;
          const ca = c.a === undefined ? 1 : c.a;
          r += c.r * ca;
          g += c.g * ca;
          b += c.b * ca;
          a += ca;
        }
      }
      const n = SS * SS;
      const alpha = a / n;
      const i = (y * size + x) * 4;
      if (alpha > 0.0001) {
        out[i] = Math.round(r / a);
        out[i + 1] = Math.round(g / a);
        out[i + 2] = Math.round(b / a);
      }
      out[i + 3] = Math.round(alpha * 255);
    }
  }
  return out;
}

/* brand glyph: 2x2 grid, three rounded squares + one circle */
function pluginSample(size) {
  return function (x, y) {
    const m = size * 0.04;
    const radius = size * 0.23;
    if (insideRoundRect(x, y, m, m, size - 2 * m, size - 2 * m, radius)) {
      const t = (x + y) / (2 * size);
      const c1 = { r: 139, g: 92, b: 246 };   /* #8B5CF6 */
      const c2 = { r: 34, g: 211, b: 238 };   /* #22D3EE */
      const bg = {
        r: lerp(c1.r, c2.r, t),
        g: lerp(c1.g, c2.g, t),
        b: lerp(c1.b, c2.b, t)
      };
      const g = brandGlyph(x, y, size);
      if (g) {
        const alpha = g.alpha;
        return {
          r: lerp(bg.r, 255, alpha),
          g: lerp(bg.g, 255, alpha),
          b: lerp(bg.b, 255, alpha),
          a: 1
        };
      }
      return { r: bg.r, g: bg.g, b: bg.b, a: 1 };
    }
    return null;
  };
}

/* returns white alpha coverage of the brand glyph (0..1), 0 outside */
function brandGlyph(x, y, size, cellFrac, gapFrac) {
  const cell = size * (cellFrac || 0.27);
  const gap = size * (gapFrac || 0.085);
  const total = cell * 2 + gap;
  const x0 = (size - total) / 2;
  const y0 = (size - total) / 2;
  const r = cell * 0.24;

  const boxes = [
    { x: x0, y: y0 },
    { x: x0 + cell + gap, y: y0 },
    { x: x0, y: y0 + cell + gap }
  ];
  for (let i = 0; i < boxes.length; i++) {
    if (insideRoundRect(x, y, boxes[i].x, boxes[i].y, cell, cell, r)) {
      return { alpha: 0.96 };
    }
  }
  const cx = x0 + cell + gap + cell / 2;
  const cy = y0 + cell + gap + cell / 2;
  const dx = x - cx, dy = y - cy;
  if (dx * dx + dy * dy <= (cell / 2) * (cell / 2)) return { alpha: 0.96 };
  return null;
}

function panelSample(size, color) {
  return function (x, y) {
    const g = brandGlyph(x, y, size, 0.34, 0.11);
    if (g) return { r: color.r, g: color.g, b: color.b, a: color.a };
    return null;
  };
}

/* ---------------------------------------------------------------- write */
function write(name, size, sample) {
  const rgba = render(size, sample);
  const file = path.join(OUT, name);
  fs.writeFileSync(file, encodePNG(size, size, rgba));
  console.log('wrote ' + name + ' (' + size + 'x' + size + ')');
}

const darkGlyph = { r: 236, g: 236, b: 245, a: 1 };
const lightGlyph = { r: 40, g: 40, b: 52, a: 1 };

write('plugin.png', 48, pluginSample(48));
write('plugin@2x.png', 96, pluginSample(96));

write('panel-dark.png', 23, panelSample(23, darkGlyph));
write('panel-dark@2x.png', 46, panelSample(46, darkGlyph));
write('panel-light.png', 23, panelSample(23, lightGlyph));
write('panel-light@2x.png', 46, panelSample(46, lightGlyph));
