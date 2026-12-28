/** Pure formatting and parsing helpers for Slovenian text. No DOM access. */

const LOCALE = 'sl-SI';
const MISSING = '–';
const LONG = ['januar', 'februar', 'marec', 'april', 'maj', 'junij', 'julij', 'avgust', 'september', 'oktober', 'november', 'december'];
const GENITIVE = ['januarja', 'februarja', 'marca', 'aprila', 'maja', 'junija', 'julija', 'avgusta', 'septembra', 'oktobra', 'novembra', 'decembra'];
const SHORT = ['jan.', 'feb.', 'mar.', 'apr.', 'maj', 'jun.', 'jul.', 'avg.', 'sep.', 'okt.', 'nov.', 'dec.'];

const formatters = new Map();
function numberFormat(options) {
  const key = JSON.stringify(options);
  if (!formatters.has(key)) formatters.set(key, new Intl.NumberFormat(LOCALE, { signDisplay: 'negative', useGrouping: 'always', ...options }));
  return formatters.get(key);
}
const isNumber = (n) => typeof n === 'number' && Number.isFinite(n);

/**
 * 1234.56 → "1.234,56 €" (with a non-breaking space). null / NaN → "–".
 * @param {number|null|undefined} n
 * @param {{decimals?: number}} [options] decimals: 0 for rounded amounts
 */
export function formatEUR(n, { decimals = 2 } = {}) {
  return isNumber(n) ? `${formatNumber(n, { decimals })}\u00a0€` : MISSING;
}

/**
 * 1234.5 → "1.234,5". Without `decimals` shows up to 2; with it, exactly that many.
 * @param {number|null|undefined} n
 * @param {{decimals?: number}} [options]
 */
export function formatNumber(n, { decimals } = {}) {
  if (!isNumber(n)) return MISSING;
  return numberFormat({ minimumFractionDigits: decimals ?? 0, maximumFractionDigits: decimals ?? 2 }).format(n);
}

/**
 * Takes a ratio: 0.16 → "16 %", 0.125 → "12,5 %".
 * @param {number|null|undefined} ratio
 * @param {{decimals?: number}} [options]
 */
export function formatPercent(ratio, { decimals } = {}) {
  if (!isNumber(ratio)) return MISSING;
  // toPrecision removes binary noise such as 0.07 * 100 = 7.000000000000001
  return `${formatNumber(Number((ratio * 100).toPrecision(12)), { decimals })}\u00a0%`;
}

/**
 * Reads an amount typed by a person (or recognised from an image).
 * Accepts "1.234,56", "1234,56", "1234.56", "1 234,56", "1,234.56", "1.234" (= 1234), "12 €", "-5".
 * A lone comma is always the decimal separator. Returns null for empty or unreadable text.
 * @param {string|number|null|undefined} input
 * @returns {number|null}
 */
export function parseAmount(input) {
  if (typeof input === 'number') return Number.isFinite(input) ? input : null;
  let s = String(input ?? '').replace(/€|EUR/gi, '').replace(/[\s\u00a0\u202f\u2009]+/g, ' ').trim();
  let sign = 1;
  if (/^[-−–]/.test(s)) {
    sign = -1;
    s = s.slice(1).trim();
  }
  if (!/^\d[\d., ]*$/.test(s)) return null;

  const commas = s.split(',').length - 1;
  const dots = s.split('.').length - 1;
  let decimal = '';
  if (commas && dots) decimal = s.lastIndexOf(',') > s.lastIndexOf('.') ? ',' : '.';
  else if (commas === 1) decimal = ',';
  else if (dots === 1 && !/^[1-9]\d{0,2}\.\d{3}$/.test(s)) decimal = '.';

  const at = decimal ? s.lastIndexOf(decimal) : s.length;
  const whole = s.slice(0, at);
  const fraction = s.slice(at + 1);
  // Thousands must be properly grouped with one kind of separator, otherwise it is a typo.
  if (!/^(\d+|\d{1,3}(\.\d{3})+|\d{1,3}(,\d{3})+|\d{1,3}( \d{3})+)$/.test(whole) || !/^\d*$/.test(fraction)) return null;
  const value = Number(`${whole.replace(/\D/g, '')}.${fraction || '0'}`);
  return value === 0 ? 0 : sign * value;
}

/**
 * @param {number} year
 * @param {number} monthIndex 0 = January; values outside 0–11 roll over into other years
 * @param {'long'|'short'|'genitive'} [variant] "januar 2027" | "jan. 27" | "januarja 2027" (= in January 2027)
 */
export function formatMonth(year, monthIndex, variant = 'long') {
  const y = year + Math.floor(monthIndex / 12);
  const m = ((monthIndex % 12) + 12) % 12;
  if (variant === 'short') return `${SHORT[m]} ${String(y % 100).padStart(2, '0')}`;
  return `${(variant === 'genitive' ? GENITIVE : LONG)[m]} ${y}`;
}

/** "2027-03-05" → "5. 3. 2027". Works on the text itself, so time zones play no part. Invalid → "–". */
export function formatDate(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '');
  return match ? `${Number(match[3])}.\u00a0${Number(match[2])}.\u00a0${match[1]}` : MISSING;
}

/**
 * Number with the right Slovenian noun form.
 * plural(2, ['mesec', 'meseca', 'meseci', 'mesecev']) → "2 meseca"
 * @param {number} n whole number
 * @param {[string, string, string, string]} forms for 1, 2, 3–4 and 5+ (also 0)
 */
export function plural(n, [one, two, few, many]) {
  const r = Math.abs(n) % 100;
  const form = r === 1 ? one : r === 2 ? two : r === 3 || r === 4 ? few : many;
  return `${formatNumber(n)}\u00a0${form}`;
}
