/**
 * Reads the yearly employer statement ("Povzetek obračuna dohodkov") from a PDF, photo or scan.
 *
 * Everything happens in this browser. The file is only ever read into memory, the reading
 * libraries come from this site's own vendor/ folder, and nothing is kept after the result is
 * returned. Import this module dynamically: it and the libraries load only when a file is chosen.
 */
import { LIMITS } from './limits.js';
import { failedResult, parseStatement } from './statement-parser.js';

const LABEL = {
  load: 'Nalagam orodje za branje (samo prvič)…',
  open: 'Odpiram dokument…',
  read: 'Berem besedilo…',
  find: 'Iščem zneske…',
};
const MANUAL = 'Zneske lahko vpišete tudi ročno.';
const LIMIT_MESSAGE = {
  'file-too-large': `Datoteka je prevelika. Največja velikost je ${LIMITS.fileBytes / 1024 / 1024} MB. Naložite manjšo sliko ali dokument, ki vsebuje samo izpisek. ${MANUAL}`,
  'too-many-pixels': `Slika ima preveč slikovnih pik. Naložite manjšo sliko, na primer posnetek zaslona. ${MANUAL}`,
  'image-too-small': `Slika je premajhna, da bi na njej prebrali zneske. Naložite večjo ali ostrejšo. ${MANUAL}`,
  'bad-shape': `Slika ali stran je preozka oziroma predolga za izpisek. Naložite sliko celotne strani. ${MANUAL}`,
  timeout: `Branje traja predolgo, zato smo ga ustavili. Naložite ostrejšo sliko ene strani. ${MANUAL}`,
};
const RANK = { ok: 2, partial: 1, failed: 0 };

async function isPdf(file) {
  const head = new Uint8Array(await file.slice(0, 1024).arrayBuffer());
  return String.fromCharCode(...head).includes('%PDF-');
}

/** Better status first, then more rows read with confidence, then fewer warnings. */
function better(a, b) {
  if (!a) return b;
  const sure = (r) => r.rows.filter((row) => row.confidence === 'high').length;
  const difference = RANK[b.status] - RANK[a.status] || sure(b) - sure(a) || b.rows.length - a.rows.length || a.checks.length - b.checks.length;
  return difference > 0 ? b : a;
}

/**
 * Recognises pages and parses the result, trying again differently when the amounts do not add up.
 * @param {(() => Promise<HTMLCanvasElement>)[]} sources one per page
 */
async function readByOcr(sources, { report, signal }) {
  const [{ openOcr, LAYOUT }, { prepareForReading, quarterTurn, releaseCanvas }] = await Promise.all([import('./ocr-reader.js'), import('./image-prep.js')]);
  signal?.throwIfAborted();
  const canvases = [];
  let engine = null;
  try {
    report(0.02, LABEL.load);
    engine = await openOcr({ signal, onLoad: (f) => report(0.02 + 0.33 * f, LABEL.load) });

    const attempt = async (layout, turns, from, to) => {
      const words = [];
      for (let i = 0; i < sources.length; i++) {
        canvases[i] ??= await sources[i]();
        signal?.throwIfAborted();
        const turned = turns ? quarterTurn(canvases[i], turns) : null;
        let prepared = null;
        try {
          prepared = prepareForReading(turned ?? canvases[i]);
          releaseCanvas(turned);
          const share = (to - from) / sources.length;
          words.push(...await engine.read(prepared, i + 1, layout, (f) => report(from + share * (i + f), LABEL.read)));
        } finally {
          releaseCanvas(turned);
          releaseCanvas(prepared);
        }
        signal?.throwIfAborted();
      }
      report(to, LABEL.find);
      return parseStatement(words, { method: 'ocr' });
    };

    const started = performance.now();
    const mayRetry = () => performance.now() - started < LIMITS.retryMs;
    let result = await attempt(LAYOUT.block, 0, 0.35, 0.8);
    if (result.status !== 'ok' && mayRetry()) result = better(result, await attempt(LAYOUT.sparse, 0, 0.8, 0.9));
    // Nothing found: the page may be lying on its side or upside down.
    for (const turns of [1, 3, 2]) {
      if (result.status === 'failed' && result.checks[0].code === 'not-recognised' && mayRetry()) result = better(result, await attempt(LAYOUT.block, turns, 0.9, 0.98));
    }
    return result;
  } finally {
    engine?.close();
    canvases.forEach(releaseCanvas);
  }
}

async function readPdf(file, { report, signal }) {
  report(0.02, LABEL.load);
  const { openPdf } = await import('./pdf-reader.js');
  signal?.throwIfAborted();
  let pdf;
  try {
    pdf = await openPdf(await file.arrayBuffer(), signal);
  } catch (error) {
    signal?.throwIfAborted();
    if (error?.name === 'PasswordException') {
      return failedResult('pdf-text', 'pdf-locked', `Dokument je zaščiten z geslom. Odprite ga z geslom, natisnite ga v nov PDF (»Natisni« → »Shrani kot PDF«) ali naredite posnetek zaslona in naložite tega. ${MANUAL}`);
    }
    return failedResult('pdf-text', 'pdf-unreadable', `Dokumenta PDF ni mogoče odpreti; morda je poškodovan. ${MANUAL}`);
  }
  try {
    signal?.throwIfAborted();
    report(0.2, LABEL.read);
    const words = await pdf.words();
    signal?.throwIfAborted();
    report(0.3, LABEL.find);
    let result = parseStatement(words);
    const complete = (r) => {
      if (pdf.morePages) r.checks.push({ code: 'pages-limit', message: `Prebrali smo samo prvih ${LIMITS.pdfPages} strani dokumenta. Če je izpisek na poznejših straneh, naložite samo te.` });
      return r;
    };
    if (result.status !== 'failed' || result.checks[0].code !== 'not-recognised') return complete(result);
    if (words.length >= LIMITS.words) return complete(result);
    // No usable text layer: the pages are pictures.
    const pages = Array.from({ length: Math.min(pdf.pageCount, LIMITS.ocrPages) }, (_, i) => () => pdf.renderPage(i + 1));
    result = await readByOcr(pages, { report, signal });
    return complete(result);
  } finally {
    await pdf.close();
  }
}

/**
 * Reads a statement. Never rejects because of the document itself: an unreadable one gives
 * status 'failed' with an explanation in `checks`. Rejects only when aborted.
 * @param {File} file PDF, JPG, PNG or WebP
 * @param {{onProgress?: (fraction: number, labelSl: string) => void, signal?: AbortSignal}} [options]
 * @returns {Promise<{
 *   status: 'ok'|'partial'|'failed', method: 'pdf-text'|'ocr', year: number|null,
 *   rows: {code: string, label: string, income: number|null, exempt: number|null, costs: number|null,
 *     contributions: number|null, prepayment: number|null, confidence: 'high'|'low'}[],
 *   totals: {income: number|null, contributions: number|null, prepayment: number|null},
 *   checks: {code: string, message: string}[] }>} the text of the page itself is not returned
 */
export async function readStatement(file, { onProgress, signal: outer } = {}) {
  outer?.throwIfAborted();
  // One signal for both the caller's wish to stop and the time limit; it frees everything in use.
  const control = new AbortController();
  const { signal } = control;
  const stop = () => control.abort(outer.reason);
  outer?.addEventListener('abort', stop);
  const timer = setTimeout(() => control.abort(new Error('Time limit')), LIMITS.totalMs);

  let reached = 0;
  const report = (fraction, label) => {
    if (signal.aborted) return;
    reached = Math.max(reached, Math.min(1, fraction));
    onProgress?.(reached, label);
  };
  let method = 'ocr';
  let photo = null;
  let releasePhoto = null;
  try {
    if (file.size > LIMITS.fileBytes) return failedResult(method, 'file-too-large', LIMIT_MESSAGE['file-too-large']);
    let result;
    if (await isPdf(file)) {
      method = 'pdf-text';
      result = await readPdf(file, { report, signal });
    } else {
      const { decodeImage, releaseCanvas } = await import('./image-prep.js');
      releasePhoto = releaseCanvas;
      report(0.01, LABEL.open);
      try {
        photo = await decodeImage(file);
      } catch (error) {
        if (LIMIT_MESSAGE[error?.code]) throw error;
        signal.throwIfAborted();
        return failedResult(method, 'image-unreadable', `Slike ni mogoče odpreti. Izberite sliko JPG, PNG ali WebP oziroma dokument PDF. ${MANUAL}`);
      }
      signal.throwIfAborted();
      result = await readByOcr([async () => photo], { report, signal });
    }
    signal.throwIfAborted();
    report(1, LABEL.find);
    return result;
  } catch (error) {
    outer?.throwIfAborted();
    if (signal.aborted) return failedResult(method, 'timeout', LIMIT_MESSAGE.timeout);
    if (LIMIT_MESSAGE[error?.code]) return failedResult(method, error.code, LIMIT_MESSAGE[error.code]);
    return failedResult(method, 'reader-error', `Branje v tem brskalniku ni uspelo. Preverite povezavo in poskusite znova. ${MANUAL}`);
  } finally {
    clearTimeout(timer);
    outer?.removeEventListener('abort', stop);
    releasePhoto?.(photo);
  }
}
