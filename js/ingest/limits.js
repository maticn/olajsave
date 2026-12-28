/** Limits that keep an unsuitable or malicious file from freezing the browser tab. */
export const LIMITS = {
  fileBytes: 30 * 1024 * 1024,
  /** Pixels of the picture in the file; the largest phone cameras stay below this. */
  imagePixels: 120_000_000,
  imageSide: 20_000,
  /** Shorter side in pixels; anything smaller cannot hold a readable statement. */
  imageMinSide: 200,
  /** Longer side divided by the shorter one, for pictures and PDF pages. */
  aspectRatio: 5,
  /** Pixels of the working copy. An A4 page needs about 5 million. */
  canvasPixels: 12_000_000,
  /** A statement has one to three pages. */
  pdfPages: 5,
  ocrPages: 4,
  words: 3000,
  wordLength: 60,
  /** No further attempt at recognition is started after this long. */
  retryMs: 60_000,
  /** Reading is given up after this long in total. */
  totalMs: 240_000,
};

/** The file is outside the limits; `code` tells which message to show. */
export class LimitError extends Error {
  constructor(code) {
    super(code);
    this.name = 'LimitError';
    this.code = code;
  }
}
