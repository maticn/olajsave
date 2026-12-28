/**
 * Saving entries to a file on the user's device and reading them back. The file is created only when
 * the user asks for it and is handed straight to the browser's own download; nothing is sent.
 *
 * A file may come from anywhere, so reading it accepts plain data only: JSON objects, arrays, texts,
 * numbers, booleans and null, within sensible limits. What the data means is checked by the feature.
 */

export const FILE_APP = 'olajsave';
const KINDS = ['dohodnina', 'porodniska'];

const MAX_DEPTH = 12;
const MAX_VALUES = 10_000;
/** Keys that could change how objects behave when copied from one to another. */
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const isPlainObject = (value) => {
  if (value === null || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
};

/** True when the value is made of plain data only, without unsafe keys and not absurdly deep or large. */
function isPlainData(root) {
  let count = 0;
  const check = (value, depth) => {
    if (++count > MAX_VALUES || depth > MAX_DEPTH) return false;
    if (value === null || typeof value === 'string' || typeof value === 'boolean') return true;
    if (typeof value === 'number') return Number.isFinite(value);
    if (Array.isArray(value)) return value.every((item) => check(item, depth + 1));
    return isPlainObject(value) && Object.keys(value).every((key) => !UNSAFE_KEYS.has(key) && check(value[key], depth + 1));
  };
  return check(root, 0);
}

const twoDigits = (n) => String(n).padStart(2, '0');

/**
 * Wraps the entries of one calculator for saving.
 * @param {'dohodnina'|'porodniska'} kind
 * @param {number} version of the data format, whole number from 1
 * @param {object} data plain object
 * @param {Date} [now]
 */
export function envelope(kind, version, data, now = new Date()) {
  if (!KINDS.includes(kind) || !Number.isInteger(version) || version < 1 || !isPlainObject(data)) throw new TypeError('envelope: invalid arguments');
  return { app: FILE_APP, kind, version, exported: `${now.getFullYear()}-${twoDigits(now.getMonth() + 1)}-${twoDigits(now.getDate())}`, data };
}

/**
 * Checks that a value read from a file is an envelope of this calculator.
 * @param {unknown} value
 * @param {string} kind expected kind
 * @param {number} maxVersion newest format the caller understands
 * @returns {{ok: true, version: number, data: object}
 *   | {ok: false, reason: 'not-ours'|'wrong-kind'|'newer-version', foundKind?: string}} foundKind only for kinds we know
 */
export function openEnvelope(value, kind, maxVersion) {
  if (!isPlainObject(value) || !isPlainData(value) || value.app !== FILE_APP || typeof value.kind !== 'string'
    || !Number.isInteger(value.version) || value.version < 1) return { ok: false, reason: 'not-ours' };
  if (value.kind !== kind) return { ok: false, reason: 'wrong-kind', ...(KINDS.includes(value.kind) && { foundKind: value.kind }) };
  if (value.version > maxVersion) return { ok: false, reason: 'newer-version' };
  if (!isPlainObject(value.data)) return { ok: false, reason: 'not-ours' };
  return { ok: true, version: value.version, data: value.data };
}

/**
 * Reads a JSON file chosen by the user. The size is checked before anything is read.
 * @param {File} file
 * @param {{maxBytes?: number}} [options]
 * @returns {Promise<{ok: true, value: object} | {ok: false, reason: 'too-large'|'empty'|'not-json'}>}
 *   'not-json' also covers files that cannot be read and data that is not a plain object
 */
export async function readJsonFile(file, { maxBytes = 200_000 } = {}) {
  if (file.size > maxBytes) return { ok: false, reason: 'too-large' };
  if (file.size === 0) return { ok: false, reason: 'empty' };
  try {
    const text = (await file.text()).replace(/^\uFEFF/, '');
    if (text.trim() === '') return { ok: false, reason: 'empty' };
    const value = JSON.parse(text);
    return isPlainObject(value) && isPlainData(value) ? { ok: true, value } : { ok: false, reason: 'not-json' };
  } catch {
    return { ok: false, reason: 'not-json' };
  }
}

/** Some browsers ask first where to save; the address has to stay valid until they have the file. */
const KEEP_MS = 40_000;

/**
 * Hands a JSON file to the browser's download. The address is a blob: one, which exists only inside
 * this page; it is withdrawn after KEEP_MS or when the page closes.
 * @param {string} filename
 * @param {object} payload
 */
export function downloadJson(filename, payload) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const name = `${filename.replace(/\.json$/i, '').replace(/[^\p{L}\p{N}_-]+/gu, '-').slice(0, 80) || FILE_APP}.json`;
  // This block is the only place in the app that starts a download (exception in tests/helpers/privacy-rules.js).
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  if (link.protocol !== 'blob:') throw new TypeError('Only files made on this page can be saved');
  link.click();
  const address = link.href;
  setTimeout(() => URL.revokeObjectURL(address), KEEP_MS);
}
