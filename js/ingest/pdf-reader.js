/**
 * Reads a PDF with pdf.js. The library runs on the page itself, without a worker, so that the
 * page's Content-Security-Policy applies to all of it.
 */
import { releaseCanvas, workingScale } from './image-prep.js';
import { LIMITS } from './limits.js';

const VENDOR = new URL('../../vendor/pdfjs/', import.meta.url).href;

async function loadLibrary() {
  // Importing the worker module registers it for use on the page; no separate thread is created.
  const [library] = await Promise.all([
    import('../../vendor/pdfjs/pdf.min.mjs'),
    import('../../vendor/pdfjs/pdf.worker.min.mjs'),
  ]);
  library.GlobalWorkerOptions.workerSrc = `${VENDOR}pdf.worker.min.mjs`;
  return library;
}

/** Text runs of a page, at most `limit` of them. */
async function readItems(page, limit) {
  const reader = page.streamTextContent().getReader();
  const items = [];
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return items;
    for (const item of value.items) if (item.str) items.push(item);
    if (items.length >= limit) {
      reader.cancel(new Error('Enough text')).catch(() => {});
      return items.slice(0, limit);
    }
  }
}

/** Splits a run of text into words; positions inside the run are proportional. */
function wordsFromItem(item, viewport, page) {
  const { transform: t, width, height, str } = item;
  if (!str.trim()) return [];
  const length = Math.hypot(t[0], t[1]) || 1;
  const [ux, uy] = [t[0] / length, t[1] / length];
  const size = height || Math.hypot(t[2], t[3]) || 1;
  const words = [];
  for (const match of str.matchAll(/\S+/g)) {
    if (words.length >= LIMITS.words) break;
    const from = (match.index / str.length) * width;
    const to = ((match.index + match[0].length) / str.length) * width;
    const [ax, ay] = viewport.convertToViewportPoint(t[4] + ux * from, t[5] + uy * from);
    const [bx, by] = viewport.convertToViewportPoint(t[4] + ux * to - uy * size, t[5] + uy * to + ux * size);
    words.push({ text: match[0], x0: Math.min(ax, bx), y0: Math.min(ay, by), x1: Math.max(ax, bx), y1: Math.max(ay, by), page });
  }
  return words;
}

/** Joins pieces of one word that some programs place separately. */
function joinPieces(words) {
  const result = [];
  for (const word of words) {
    const last = result.at(-1);
    const height = word.y1 - word.y0;
    const gap = last ? word.x0 - last.x1 : Infinity;
    if (last && Math.abs(last.y1 - word.y1) < 0.2 * height && Math.abs(gap) < 0.08 * height) {
      last.text += word.text;
      last.x1 = word.x1;
    } else result.push(word);
  }
  return result;
}

/**
 * Opens a PDF. Call close() when done; it frees everything the library holds.
 * @param {ArrayBuffer} data taken over by the library
 * @param {AbortSignal} [signal] closes the document at once
 * @returns {Promise<{pageCount: number, morePages: boolean, words: () => Promise<object[]>, renderPage: (n: number) => Promise<HTMLCanvasElement>, close: () => Promise<void>}>}
 */
export async function openPdf(data, signal) {
  const library = await loadLibrary();
  signal?.throwIfAborted();
  const task = library.getDocument({
    data,
    wasmUrl: `${VENDOR}wasm/`,
    useWorkerFetch: false,
    enableXfa: false,
    maxImageSize: LIMITS.imagePixels,
    verbosity: 0,
  });
  const close = () => {
    signal?.removeEventListener('abort', close);
    return task.destroy();
  };
  signal?.addEventListener('abort', close);
  let pdf;
  try {
    pdf = await task.promise;
  } catch (error) {
    await close();
    throw error;
  }
  const pageCount = Math.min(pdf.numPages, LIMITS.pdfPages);
  return {
    pageCount,
    morePages: pdf.numPages > LIMITS.pdfPages,
    async words() {
      const all = [];
      for (let n = 1; n <= pageCount && all.length < LIMITS.words; n++) {
        const page = await pdf.getPage(n);
        const viewport = page.getViewport({ scale: 1 });
        const items = await readItems(page, LIMITS.words * 2);
        for (const word of joinPieces(items.flatMap((i) => wordsFromItem(i, viewport, n)))) if (all.length < LIMITS.words) all.push(word);
        page.cleanup();
      }
      return all;
    },
    async renderPage(n) {
      const page = await pdf.getPage(n);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: workingScale(base.width, base.height) });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      try {
        await page.render({ canvas, canvasContext: canvas.getContext('2d', { willReadFrequently: true }), viewport, background: '#ffffff' }).promise;
      } catch (error) {
        releaseCanvas(canvas);
        throw error;
      }
      page.cleanup();
      return canvas;
    },
    close,
  };
}
