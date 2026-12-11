import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const assetsDir = path.resolve(scriptDir, "../assets");
fs.mkdirSync(assetsDir, { recursive: true });

// Build a crisp 256x256 PNG icon (rounded slate/blue badge with geometric "Z" mark)
const SIZE = 256;
const rgba = Buffer.alloc(SIZE * SIZE * 4);

function setPixel(x, y, r, g, b, a = 255) {
  if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
  const idx = (y * SIZE + x) * 4;
  rgba[idx] = r;
  rgba[idx + 1] = g;
  rgba[idx + 2] = b;
  rgba[idx + 3] = a;
}

function insideRoundedRect(x, y, rx, ry, rw, rh, radius) {
  const cx = Math.max(rx + radius, Math.min(x, rx + rw - radius));
  const cy = Math.max(ry + radius, Math.min(y, ry + rh - radius));
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= radius * radius;
}

for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    if (!insideRoundedRect(x, y, 12, 12, SIZE - 24, SIZE - 24, 48)) {
      setPixel(x, y, 0, 0, 0, 0);
      continue;
    }

    // Subtle deep slate-to-blue professional background
    const t = (x + y) / (SIZE * 2);
    const bgR = Math.round(15 + t * 22);
    const bgG = Math.round(23 + t * 76);
    const bgB = Math.round(42 + t * 193);
    setPixel(x, y, bgR, bgG, bgB, 255);

    // Subtle inner 1px border highlight
    if (!insideRoundedRect(x, y, 16, 16, SIZE - 32, SIZE - 32, 44)) {
      setPixel(x, y, 96, 165, 250, 140);
      continue;
    }

    // Geometric "Z" emblem in clean white
    const inTopBar = y >= 68 && y <= 94 && x >= 66 && x <= 190;
    const inBottomBar = y >= 162 && y <= 188 && x >= 66 && x <= 190;
    const diagX = 190 - ((y - 80) / (176 - 80)) * (190 - 66);
    const inDiag = y >= 80 && y <= 176 && Math.abs(x - diagX) <= 15;

    if (inTopBar || inBottomBar || inDiag) {
      setPixel(x, y, 255, 255, 255, 255);
    }

    // Small crisp blue-300 accent dot at bottom right of Z
    const dotDx = x - 184;
    const dotDy = y - 128;
    if (dotDx * dotDx + dotDy * dotDy <= 11 * 11) {
      setPixel(x, y, 147, 197, 253, 255);
    }
  }
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgbaBuf) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter None
    rgbaBuf.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", compressed),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

function wrapPngAsIco(pngBuf) {
  // Windows ICO container with embedded 256x256 PNG (supported since Windows Vista+)
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type = 1 (ICO)
  header.writeUInt16LE(1, 4); // count = 1 image

  const entry = Buffer.alloc(16);
  entry[0] = 0; // 0 means 256px
  entry[1] = 0; // 0 means 256px
  entry[2] = 0; // palette
  entry[3] = 0; // reserved
  entry.writeUInt16LE(1, 4); // color planes
  entry.writeUInt16LE(32, 6); // bpp
  entry.writeUInt32LE(pngBuf.length, 8); // size
  entry.writeUInt32LE(22, 12); // offset (6 + 16)

  return Buffer.concat([header, entry, pngBuf]);
}

const pngBuffer = encodePng(SIZE, SIZE, rgba);
fs.writeFileSync(path.join(assetsDir, "icon.png"), pngBuffer);
fs.writeFileSync(path.join(assetsDir, "icon.ico"), wrapPngAsIco(pngBuffer));
console.log("[desktop] Generated assets/icon.png and assets/icon.ico (256x256)");
