/** Prepares a photo or scan for text recognition: size, shadows, tilt and table lines. */

import { imageSize } from './image-size.js';
import { LIMITS, LimitError } from './limits.js';

/** Shorter side of the prepared page in pixels; about 230 dpi for A4. */
export const PAGE_WIDTH = 1900;
const MAX_UPSCALE = 3;

const context = (canvas) => canvas.getContext('2d', { willReadFrequently: true });

/** Frees the pixels of a canvas straight away instead of waiting for garbage collection. */
export function releaseCanvas(canvas) {
  if (!canvas) return;
  canvas.width = 0;
  canvas.height = 0;
}

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
}

/** Scale that gives the wanted page width without exceeding the size of the working copy. */
export function workingScale(width, height, maxScale = Infinity) {
  if (!(width > 0 && height > 0) || Math.max(width, height) / Math.min(width, height) > LIMITS.aspectRatio) throw new LimitError('bad-shape');
  return Math.min(maxScale, PAGE_WIDTH / Math.min(width, height), Math.sqrt(LIMITS.canvasPixels / (width * height)));
}

/** Decodes an image file, honouring the camera orientation, and scales it to a sensible size. */
export async function decodeImage(file) {
  const size = await imageSize(file);
  if (!size) throw new Error('Not a supported picture');
  if (Math.max(size.width, size.height) > LIMITS.imageSide || size.width * size.height > LIMITS.imagePixels) throw new LimitError('too-many-pixels');
  const wanted = workingScale(size.width, size.height, MAX_UPSCALE);
  if (Math.min(size.width, size.height) < LIMITS.imageMinSide) throw new LimitError('image-too-small');
  // Large photos are reduced while decoding. A single side is given, so the shape cannot change;
  // the margin covers browsers that measure it after turning the picture.
  const reduce = Math.min(1, wanted * 1.4);
  const bitmap = await createImageBitmap(file, {
    imageOrientation: 'from-image',
    ...(reduce < 1 ? { resizeWidth: Math.round(size.width * reduce), resizeQuality: 'high' } : {}),
  });
  let canvas = null;
  try {
    const scale = workingScale(bitmap.width, bitmap.height, MAX_UPSCALE / reduce);
    canvas = makeCanvas(bitmap.width * scale, bitmap.height * scale);
    const ctx = context(canvas);
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas;
  } catch (error) {
    releaseCanvas(canvas);
    throw error;
  } finally {
    bitmap.close();
  }
}

/** Copy of a canvas turned by quarter turns. */
export function quarterTurn(source, turns) {
  const swap = turns % 2 === 1;
  const canvas = makeCanvas(swap ? source.height : source.width, swap ? source.width : source.height);
  const ctx = context(canvas);
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((turns * Math.PI) / 2);
  ctx.drawImage(source, -source.width / 2, -source.height / 2);
  return canvas;
}

/** Grey values with uneven lighting removed: paper becomes white, ink stays dark. */
function flatten({ data, width, height }) {
  const grey = new Uint8ClampedArray(width * height);
  for (let i = 0, p = 0; i < grey.length; i++, p += 4) grey[i] = (data[p] * 77 + data[p + 1] * 150 + data[p + 2] * 29) >> 8;

  // Paper brightness per block: a high percentile, so that text does not count.
  const block = 32;
  const cols = Math.ceil(width / block);
  const rows = Math.ceil(height / block);
  const paper = new Float32Array(cols * rows);
  const histogram = new Uint32Array(256);
  for (let by = 0; by < rows; by++) {
    for (let bx = 0; bx < cols; bx++) {
      histogram.fill(0);
      let count = 0;
      for (let y = by * block; y < Math.min(height, (by + 1) * block); y += 2) {
        for (let x = bx * block; x < Math.min(width, (bx + 1) * block); x += 2) {
          histogram[grey[y * width + x]]++;
          count++;
        }
      }
      let value = 255;
      for (let left = count * 0.2; value > 0 && (left -= histogram[value]) > 0;) value--;
      paper[by * cols + bx] = value;
    }
  }
  // Whatever is much darker than the sheet is the table under it, not a shadow.
  const background = Math.max(40, 0.45 * [...paper].sort((a, b) => a - b)[Math.floor(paper.length * 0.9)]);
  for (let y = 0; y < height; y++) {
    const fy = Math.min(rows - 1, Math.max(0, y / block - 0.5));
    const y0 = Math.floor(fy);
    const y1 = Math.min(rows - 1, y0 + 1);
    const ty = fy - y0;
    for (let x = 0; x < width; x++) {
      const fx = Math.min(cols - 1, Math.max(0, x / block - 0.5));
      const x0 = Math.floor(fx);
      const x1 = Math.min(cols - 1, x0 + 1);
      const tx = fx - x0;
      const top = paper[y0 * cols + x0] * (1 - tx) + paper[y0 * cols + x1] * tx;
      const bottom = paper[y1 * cols + x0] * (1 - tx) + paper[y1 * cols + x1] * tx;
      const white = top * (1 - ty) + bottom * ty;
      grey[y * width + x] = white < background ? 255 : Math.min(255, Math.max(0, (grey[y * width + x] / white - 0.25) * 370));
    }
  }
  return grey;
}

/** Tilt of the text in degrees, from how sharply ink falls into rows at different angles. */
function findTilt(grey, width, height) {
  const points = [];
  const step = Math.max(1, Math.round(Math.sqrt((width * height) / 1_200_000)));
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) if (grey[y * width + x] < 128) points.push(x, y);
  }
  if (points.length < 400) return 0;
  const bins = new Float64Array(Math.ceil((height + width) / step) + 4);
  const score = (degrees) => {
    bins.fill(0);
    const slope = Math.tan((degrees * Math.PI) / 180);
    const offset = (slope > 0 ? slope * width : 0) + step;
    for (let i = 0; i < points.length; i += 2) bins[Math.floor((points[i + 1] - slope * points[i] + offset) / step)]++;
    let sum = 0;
    for (let i = 1; i < bins.length; i++) sum += (bins[i] - bins[i - 1]) ** 2;
    return sum;
  };
  const best = (from, to, by) => {
    let angle = 0;
    let top = -1;
    for (let a = from; a <= to + 1e-9; a += by) {
      const value = score(a);
      if (value > top) [top, angle] = [value, a];
    }
    return angle;
  };
  const rough = best(-8, 8, 0.5);
  return best(rough - 0.5, rough + 0.5, 0.1);
}

/** Paints over long straight lines (table borders), which are otherwise read as characters. */
function removeRules(grey, width, height) {
  const erase = [];
  // A row of letters can look like a line too, but it has ink further up and down.
  const isThin = (line, from, to, along, across, count) => {
    const reach = 7;
    if (line < reach || line >= count - reach) return true;
    let inked = 0;
    for (let i = from; i < to; i++) {
      const at = line * across + i * along;
      if (grey[at - reach * across] < 150 || grey[at + reach * across] < 150) inked++;
    }
    return inked < 0.12 * (to - from);
  };
  const scan = (length, count, along, across, minRun, maxGap) => {
    // Looking one pixel to each side keeps hold of lines that are not perfectly straight.
    const dark = (i) => grey[i] < 185 || grey[i - across] < 185 || grey[i + across] < 185;
    for (let line = 1; line < count - 1; line++) {
      let start = -1;
      let end = 0;
      for (let i = 0; i <= length; i++) {
        if (i < length && dark(line * across + i * along)) {
          if (start < 0) start = i;
          end = i + 1;
        } else if (start >= 0 && (i === length || i - end >= maxGap)) {
          if (end - start >= minRun && isThin(line, start, end, along, across, count)) erase.push([line, start, end, along, across]);
          start = -1;
        }
      }
    }
  };
  // Strokes of letters are far shorter than these runs.
  scan(width, height, 1, width, Math.round(width * 0.05), 2);
  scan(height, width, width, 1, Math.round(width * 0.03), 4);
  for (const [line, from, to, along, across] of erase) {
    for (let i = from; i < to; i++) {
      const at = line * across + i * along;
      grey[at] = grey[at - across] = grey[at + across] = 255;
    }
  }
}

/**
 * Returns a new canvas ready for recognition; the source is left as it is.
 * @param {HTMLCanvasElement} source
 */
export function prepareForReading(source) {
  const { width, height } = source;
  const result = makeCanvas(width, height);
  let upright = source;
  try {
    const tilt = findTilt(flatten(context(source).getImageData(0, 0, width, height)), width, height);
    if (Math.abs(tilt) >= 0.15) {
      upright = makeCanvas(width, height);
      const ctx = context(upright);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.translate(width / 2, height / 2);
      ctx.rotate((-tilt * Math.PI) / 180);
      ctx.drawImage(source, -width / 2, -height / 2);
    }
    const pixels = context(upright).getImageData(0, 0, width, height);
    const grey = flatten(pixels);
    removeRules(grey, width, height);
    for (let i = 0, p = 0; i < grey.length; i++, p += 4) {
      pixels.data[p] = pixels.data[p + 1] = pixels.data[p + 2] = grey[i];
      pixels.data[p + 3] = 255;
    }
    context(result).putImageData(pixels, 0, 0);
  } catch (error) {
    releaseCanvas(result);
    throw error;
  } finally {
    if (upright !== source) releaseCanvas(upright);
  }
  return result;
}
