/** Reads the pixel size of a JPG, PNG or WebP from its header, before anything is decoded. */

const MAX_SEGMENTS = 500;

async function view(file, from, length) {
  return new DataView(await file.slice(from, from + length).arrayBuffer());
}
const text = (data, at, length) => String.fromCharCode(...new Uint8Array(data.buffer, at, length));

async function jpegSize(file) {
  let at = 2;
  for (let i = 0; i < MAX_SEGMENTS && at + 9 < file.size; i++) {
    const data = await view(file, at, 9);
    if (data.getUint8(0) !== 0xff) return null;
    const marker = data.getUint8(1);
    if (marker === 0xff) at += 1;
    else {
      // SOF0–SOF15 carry the size; C4, C8 and CC are other kinds of segments.
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { width: data.getUint16(7), height: data.getUint16(5) };
      if (marker === 0xda || marker === 0xd9) return null;
      at += 2 + data.getUint16(2);
    }
  }
  return null;
}

/**
 * @param {Blob} file
 * @returns {Promise<{width: number, height: number}|null>} as stored, before turning by camera
 *   orientation; null when this is not a picture we read
 */
export async function imageSize(file) {
  if (file.size < 30) return null;
  const data = await view(file, 0, 30);
  if (data.getUint16(0) === 0xffd8) return jpegSize(file);
  if (data.getUint32(0) === 0x89504e47) return { width: data.getUint32(16), height: data.getUint32(20) };
  if (text(data, 0, 4) !== 'RIFF' || text(data, 8, 4) !== 'WEBP') return null;
  const kind = text(data, 12, 4);
  if (kind === 'VP8 ') return { width: data.getUint16(26, true) & 0x3fff, height: data.getUint16(28, true) & 0x3fff };
  if (kind === 'VP8L') {
    const bits = data.getUint32(21, true);
    return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
  }
  if (kind === 'VP8X') {
    const uint24 = (from) => data.getUint16(from, true) + data.getUint8(from + 2) * 65536;
    return { width: uint24(24) + 1, height: uint24(27) + 1 };
  }
  return null;
}
