/**
 * Text recognition with Tesseract, entirely from this site's own files. The recognition worker is
 * started from a blob: address, so it inherits the page's Content-Security-Policy.
 */

const VENDOR = new URL('../../vendor/tesseract/', import.meta.url).href;
/** Give up if loading shows no progress for this long (the library does not report every failure). */
const STALL_MS = 120_000;

/** Page layout modes of the engine. */
export const LAYOUT = { block: '6', sparse: '11' };

/**
 * Starts the engine and also returns its worker. The library hands the worker over only once it is
 * ready, and never frees the address it was started from; we need both at once to be able to stop
 * at any moment. The library creates the worker before createWorker() returns, so the page's
 * constructor is replaced only during that one call.
 */
function startWorker(library, options) {
  const Native = window.Worker;
  let native = null;
  let address = null;
  window.Worker = class extends Native {
    constructor(url, init) {
      super(url, init);
      native = this;
      address = String(url);
    }
  };
  try {
    return { ready: library.createWorker('slv', library.OEM.LSTM_ONLY, options), native, address };
  } finally {
    window.Worker = Native;
  }
}

/**
 * Starts the engine. Call close() when done; it ends the worker and frees its memory.
 * @param {{onLoad?: (fraction: number) => void, signal?: AbortSignal}} o
 */
export async function openOcr({ onLoad, signal } = {}) {
  const { default: Tesseract } = await import('../../vendor/tesseract/tesseract.esm.min.js');
  signal?.throwIfAborted();
  let onRead = null;
  let closed = false;
  let fail;
  const failure = new Promise((_, reject) => { fail = reject; });
  failure.catch(() => {});

  let timer;
  const alive = () => {
    clearTimeout(timer);
    if (!closed) timer = setTimeout(() => fail(new Error('Text recognition is not responding')), STALL_MS);
  };
  let native = null;
  let address = null;
  const freeAddress = () => {
    if (address?.startsWith('blob:')) URL.revokeObjectURL(address);
    address = null;
  };
  /** Ends the worker at once, whatever it is doing. */
  const close = () => {
    closed = true;
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
    native?.terminate();
    native = null;
    freeAddress();
  };
  const onAbort = () => {
    fail(signal.reason);
    close();
  };
  signal?.addEventListener('abort', onAbort);
  alive();

  let ready;
  ({ ready, native, address } = startWorker(Tesseract, {
    workerPath: `${VENDOR}worker.min.js`,
    corePath: `${VENDOR}core`,
    langPath: `${VENDOR}lang`,
    workerBlobURL: true,
    gzip: true,
    cacheMethod: 'none',
    errorHandler: (error) => fail(new Error(String(error))),
    logger: ({ status, progress }) => {
      alive();
      freeAddress(); // the worker has started
      if (status === 'recognizing text') onRead?.(progress);
      else if (status === 'loading language traineddata') onLoad?.(0.6 + 0.3 * progress);
      else if (status === 'initializing api') onLoad?.(0.9 + 0.1 * progress);
      else onLoad?.(status === 'initializing tesseract' ? 0.5 + 0.1 * progress : 0.4 * progress);
    },
  }));
  ready.catch(() => {});
  let worker;
  try {
    worker = await Promise.race([ready, failure]);
  } catch (error) {
    close();
    throw error;
  }

  return {
    close,
    /** @returns {Promise<{text: string, x0: number, y0: number, x1: number, y1: number, page: number, confidence: number}[]>} */
    async read(canvas, page, layout, onProgress) {
      onRead = onProgress;
      alive();
      await Promise.race([worker.setParameters({ tessedit_pageseg_mode: layout, preserve_interword_spaces: '1', user_defined_dpi: '230', debug_file: '/dev/null' }), failure]);
      const { data } = await Promise.race([worker.recognize(canvas, {}, { text: false, blocks: true }), failure]);
      clearTimeout(timer);
      return (data.blocks ?? []).flatMap((b) => b.paragraphs).flatMap((p) => p.lines).flatMap((l) => l.words)
        .map((w) => ({ text: w.text, ...w.bbox, page, confidence: w.confidence }));
    },
  };
}
