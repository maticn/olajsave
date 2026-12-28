/**
 * The user's entries as a plain object for a file, and back. No DOM, no results, nothing from documents.
 * Entries that are still wrong on screen are exported as they are: an import must bring back what the user
 * saw, errors included, never a repaired state.
 */
import { MAX_CHILDREN } from '../../calc/dohodnina.js';
import { TAX_YEARS } from '../../calc/dohodnina-params.js';
import { FIELDS, GROUPS, GROUP_LABELS, MAX_NAME, OLDEST_CHILD, PARENTS, PARENT_NAMES, birthOf, initialState, isUnreadable, newChild, newStatement } from './model.js';

export const PORTABLE_VERSION = 1;

const QUICK_FIELDS = ['gross', 'contributions', 'prepayment', 'costs'];
const MODES = ['quick', 'detailed'];
const CLAIMED = ['mother', 'father', 'none'];
const MAX_STATEMENTS = 100;
/** Stands for text that cannot be read as an amount. It must not turn into an empty field on the way. */
const UNREADABLE = '?';

/* ---------- Export ---------- */

const amountOut = (v) => (isUnreadable(v) || v === Infinity ? UNREADABLE : v);
const amountsOut = (fields, source) => Object.fromEntries(fields.map((f) => [f, amountOut(source[f])]));

/** Entries kept per tax year. */
const perYearOut = (source, pick) => Object.fromEntries(TAX_YEARS.filter((y) => source[y]).map((y) => [y, pick(source[y])]));

const parentOut = (p) => ({
  mode: p.mode,
  quick: amountsOut(QUICK_FIELDS, p.quick),
  statements: p.statements.map((s) => Object.fromEntries(GROUPS.map((g) => [g, amountsOut(FIELDS, s[g])]))),
  youth: p.youth, youthMonths: p.youthMonths, other: amountOut(p.other),
});

const childOut = (c) => ({
  name: c.name,
  birthMonth: c.birthMonth ? Number(c.birthMonth) : null,
  birthYear: c.birthYear ? Number(c.birthYear) : null,
  specialCare: c.specialCare,
  ranges: perYearOut(c.ranges, ({ from, to }) => ({ from, to })),
  confirmed: perYearOut(c.confirmed, () => true),
  claimed: c.claimed || null,
});

/** @param {object} state of the page @returns {object} JSON-safe copy of what the user has entered */
export const toPortable = (state) => ({
  year: state.year, mother: parentOut(state.mother), father: parentOut(state.father), children: state.children.map(childOut),
});

/* ---------- Import ---------- */

class InvalidData extends Error {}
const fail = (what) => { throw new InvalidData(what); };

/** Reads own properties only, so nothing can come from a prototype. */
const own = (object, key) => (Object.hasOwn(object, key) ? object[key] : undefined);
const check = (ok, value, what) => (ok ? value : fail(what));
const objectIn = (v, what) => check(typeof v === 'object' && v !== null && !Array.isArray(v), v, what);
const listIn = (v, min, max, what) => check(Array.isArray(v) && v.length >= min && v.length <= max, v, what);
const booleanIn = (v, what) => check(typeof v === 'boolean', v, what);
const enumIn = (v, allowed, what) => check(allowed.includes(v), v, what);
const integerIn = (v, min, max, what) => check(Number.isInteger(v) && v >= min && v <= max, v, what);
const amountIn = (v, what) => check(v === null || v === UNREADABLE || (Number.isFinite(v) && v >= 0), v, what);

const FIELD_LABELS = { gross: 'dohodek', income: 'dohodek', contributions: 'prispevki', prepayment: 'akontacija', costs: 'normirani stroški' };
function amountsIn(source, fields, what) {
  objectIn(source, what);
  return Object.fromEntries(fields.map((f) => [f, amountIn(own(source, f), `${what}, ${FIELD_LABELS[f]}`)]));
}

function parentIn(source, who) {
  objectIn(source, who);
  return {
    mode: enumIn(own(source, 'mode'), MODES, `${who}, način vnosa`),
    quick: amountsIn(own(source, 'quick'), QUICK_FIELDS, `${who}, hitri vnos`),
    statements: listIn(own(source, 'statements'), 1, MAX_STATEMENTS, `${who}, število izpiskov`).map((s, i) => {
      const what = `${who}, ${i + 1}. izpisek`;
      objectIn(s, what);
      return { ...newStatement(), ...Object.fromEntries(GROUPS.map((g) => [g, amountsIn(own(s, g), FIELDS, `${what}, ${GROUP_LABELS[g]}`)])) };
    }),
    youth: booleanIn(own(source, 'youth'), `${who}, olajšava za mlade`),
    youthMonths: integerIn(own(source, 'youthMonths'), 1, 12, `${who}, meseci olajšave za mlade`),
    other: amountIn(own(source, 'other'), `${who}, druge olajšave`),
  };
}

/** Values by tax year; only supported years are read. */
function perYearIn(source, what, read) {
  objectIn(source, what);
  return Object.fromEntries(TAX_YEARS.filter((y) => Object.hasOwn(source, y)).map((y) => [y, read(source[y], y, `${what} za leto ${y}`)]));
}

function childIn(source, index) {
  const who = `${index + 1}. otrok`;
  objectIn(source, who);
  const name = own(source, 'name');
  const month = own(source, 'birthMonth');
  const year = own(source, 'birthYear');
  const claimed = own(source, 'claimed');
  const child = {
    ...newChild(),
    name: check(typeof name === 'string' && name.length <= MAX_NAME, name, `${who}, ime (največ ${MAX_NAME} znakov)`),
    birthMonth: month === null ? '' : String(integerIn(month, 1, 12, `${who}, mesec rojstva`)).padStart(2, '0'),
    birthYear: year === null ? '' : String(integerIn(year, TAX_YEARS[0] - OLDEST_CHILD, TAX_YEARS.at(-1), `${who}, leto rojstva`)),
    specialCare: booleanIn(own(source, 'specialCare'), `${who}, posebna nega`),
    claimed: claimed === null ? '' : enumIn(claimed, CLAIMED, `${who}, olajšava pri plači`),
  };
  child.ranges = perYearIn(own(source, 'ranges'), `${who}, meseci`, (r, y, what) => {
    objectIn(r, what);
    // Months can be chosen only once the birth date is known, and not before the birth.
    const first = check(birthOf(child) && year <= y, year === y ? month : 1, what);
    // The end may be before the start: the form allows it and shows an error, which blocks the result.
    return { from: integerIn(own(r, 'from'), first, 12, what), to: integerIn(own(r, 'to'), first, 12, what) };
  });
  child.confirmed = perYearIn(own(source, 'confirmed'), `${who}, potrditev pogojev`, (v, y, what) => booleanIn(v, what));
  return child;
}

/**
 * Checks data from a file and builds a new state from the known fields only. All or nothing.
 * @returns {{ok: true, state: object} | {ok: false, message: string}}
 */
export function fromPortable(data, version) {
  if (version !== PORTABLE_VERSION) return { ok: false, message: 'Te različice datoteke ne znamo prebrati.' };
  try {
    objectIn(data, 'vsebina');
    const year = enumIn(own(data, 'year'), TAX_YEARS, `leto (podprta so ${TAX_YEARS.join(', ')})`);
    const parents = Object.fromEntries(PARENTS.map((k) => [k, parentIn(own(data, k), PARENT_NAMES[k].toLowerCase())]));
    const children = listIn(own(data, 'children'), 0, MAX_CHILDREN, `število otrok (največ ${MAX_CHILDREN})`).map(childIn);
    return { ok: true, state: { ...initialState(), year, ...parents, children } };
  } catch (error) {
    if (!(error instanceof InvalidData)) throw error;
    return { ok: false, message: `Datoteka vsebuje neveljaven podatek: ${error.message}.` };
  }
}
