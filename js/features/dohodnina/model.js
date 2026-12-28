/** State of the "Olajšava za otroke" page and its translation into the input of the calculation. No DOM. */
import { eligibility, incomeFromStatements, youthAllowance } from '../../calc/dohodnina.js';
import { DEFAULT_TAX_YEAR } from '../../calc/dohodnina-params.js';
import { plural } from '../../ui/format.js';

export const PARENTS = Object.freeze(['mother', 'father']);
export const PARENT_NAMES = Object.freeze({ mother: 'Mati', father: 'Oče' });

/** Adult children with special care may still be dependent, so birth years go far back. */
export const OLDEST_CHILD = 50;
/** Longest name of a child. */
export const MAX_NAME = 30;

let nextId = 1;
const emptyGroup = () => ({ income: null, contributions: null, prepayment: null, costs: null });
export const newStatement = () => ({ id: nextId++, regular: emptyGroup(), vacation: emptyGroup(), bonus: emptyGroup(), winter: emptyGroup() });
/**
 * birthMonth and birthYear are select values ('' = not chosen); claimed: '' = not stated.
 * ranges: tax year → { from, to } when changed by the user; confirmed: tax year → true when the user has
 * confirmed that an adult child meets the conditions. Both hold only for the year they were entered for.
 */
export const newChild = () => ({ id: nextId++, name: '', birthMonth: '', birthYear: '', specialCare: false, ranges: {}, confirmed: {}, claimed: '' });
const newParent = () => ({
  mode: 'quick', quick: { gross: null, contributions: null, prepayment: null, costs: null }, statements: [newStatement()],
  youth: false, youthMonths: 12, other: null,
});
export const initialState = () => ({ year: DEFAULT_TAX_YEAR, mother: newParent(), father: newParent(), children: [newChild()] });

/* ---------- Amounts ---------- */

/**
 * An amount in the state is a number, null (empty) or the typed text when it cannot be read. Unreadable
 * text must never pass for an empty field, so nothing is computed while there is any.
 */
export const isUnreadable = (v) => typeof v === 'string';

/* ---------- Statement rows ---------- */

export const GROUPS = Object.freeze(['regular', 'vacation', 'bonus', 'winter']);
/**
 * Income codes on the yearly statement → input group. 1230 (work under a civil contract) belongs to
 * the regular group because it is taxed in the same way once its costs are deducted.
 */
const GROUP_BY_CODE = {
  1101: 'regular', 1102: 'regular', 1104: 'regular', 1105: 'regular', 1107: 'regular', 1108: 'regular', 1109: 'regular', 1110: 'regular', 1230: 'regular',
  1103: 'vacation', 1111: 'bonus', 1112: 'winter',
};
export const groupOfCode = (code) => GROUP_BY_CODE[code] ?? null;

export const FIELDS = ['income', 'contributions', 'prepayment', 'costs'];
const addAmounts = (a, b) => (a === null && b === null ? null : Math.round(((a ?? 0) + (b ?? 0)) * 100) / 100);

/**
 * Rows for the review, copied so that nothing else of the document is kept. An empty taxable-income cell is
 * normal for payments that are not part of the tax base; such a row counts as 0 (`outsideBase`). The cell
 * is taken for unread (income stays null) only when the row was read with low confidence, shows no exempt
 * amount and the printed total does not confirm that nothing is missing, or when it has other deductions.
 */
export function reviewRows(rows, totals) {
  const sum = rows.reduce((s, r) => s + (r.income ?? 0), 0);
  const complete = totals.income !== null && Math.abs(sum - totals.income) < 0.025;
  return rows.map(({ code, label, income, exempt, costs, contributions, prepayment, confidence }) => {
    const row = { code, label, income, costs, contributions, prepayment, confidence, outsideBase: false };
    const deductions = (contributions ?? 0) + (prepayment ?? 0) + (costs ?? 0) > 0;
    if (!income && !deductions && (income === 0 || confidence === 'high' || exempt > 0 || complete)) {
      return { ...row, income: 0, outsideBase: true };
    }
    return row;
  });
}

/** Adds confirmed rows up into one statement; rows with unsupported codes are left out. */
export function statementFromRows(rows) {
  const statement = newStatement();
  for (const row of rows) {
    const group = statement[groupOfCode(row.code)];
    if (group) for (const f of FIELDS) group[f] = addAmounts(group[f], row[f] ?? null);
  }
  return statement;
}

const isEmptyGroup = (g) => FIELDS.every((f) => g[f] === null);
export const isEmptyStatement = (s) => GROUPS.every((g) => isEmptyGroup(s[g]));

/** Puts a confirmed statement into the first empty slot, otherwise adds it. */
export function addStatement(parent, statement) {
  const slot = parent.statements.findIndex(isEmptyStatement);
  const statements = slot === -1 ? [...parent.statements, statement] : parent.statements.map((s, i) => (i === slot ? statement : s));
  return { ...parent, mode: 'detailed', statements };
}

/** The same amounts in every field (blank counts as 0): most likely the same document. */
const sameAmounts = (a, b) => GROUPS.every((g) => FIELDS.every((f) => (a[g][f] ?? 0) === (b[g][f] ?? 0)));
export const isDuplicate = (parent, statement) => parent.statements.some((s) => !isEmptyStatement(s) && sameAmounts(s, statement));

/* ---------- Input of the calculation ---------- */

const unreadableIn = (fields) => Object.values(fields).some(isUnreadable);

function quickPerson(quick) {
  if (unreadableIn(quick)) return { missing: ['popravek: neberljiv znesek'], person: null };
  const { gross, contributions, prepayment, costs } = quick;
  const missing = [];
  if (gross === null) missing.push('obdavčljivi dohodek (vpišite 0, če ga ni bilo)');
  if (contributions === null && gross !== 0) missing.push('prispevki za socialno varnost');
  if (gross !== null && (contributions ?? 0) + (costs ?? 0) > gross) missing.push('popravek: prispevki in stroški so višji od dohodka');
  if (gross !== null && prepayment > gross) missing.push('popravek: akontacija je višja od dohodka');
  return { missing, person: { gross, contributions: contributions ?? 0, costs: costs ?? 0, prepayment: prepayment ?? (gross === 0 ? 0 : null) } };
}

export const GROUP_LABELS = { regular: 'redni dohodki', vacation: 'regres', bonus: 'poslovna uspešnost', winter: 'zimski regres' };

function detailedPerson(statements, year) {
  if (statements.some((s) => GROUPS.some((g) => unreadableIn(s[g])))) return { missing: ['popravek: neberljiv znesek na izpisku'], person: null };
  const missing = [];
  statements.forEach((s, i) => {
    const where = statements.length > 1 ? ` (${i + 1}. izpisek)` : '';
    if (isEmptyStatement(s)) {
      missing.push(statements.length > 1 ? `zneski na ${i + 1}. izpisku (ali ga odstranite)` : 'zneski z izpiska (vpišite 0, če dohodka ni bilo)');
      return;
    }
    for (const g of GROUPS) {
      const { income, contributions, prepayment, costs } = s[g];
      const label = `${GROUP_LABELS[g]}${where}`;
      if (income === null && !isEmptyGroup(s[g])) missing.push(`dohodek: ${label}`);
      // Holiday pay and the winter bonus normally carry no contributions, so blank means none there.
      if (income > 0 && contributions === null && (g === 'regular' || g === 'bonus')) missing.push(`prispevki: ${label} (vpišite 0, če jih ni)`);
      if (income !== null && (contributions ?? 0) + (costs ?? 0) > income) missing.push(`popravek: odbitki so višji od dohodka, ${label}`);
      if (income !== null && prepayment > income) missing.push(`popravek: akontacija je višja od dohodka, ${label}`);
    }
  });
  const detail = incomeFromStatements(statements, year);
  const prepaymentKnown = statements.every((s) => GROUPS.some((g) => s[g].prepayment !== null));
  return { missing, detail, person: { gross: detail.gross, contributions: detail.contributions, costs: detail.costs, prepayment: prepaymentKnown ? detail.prepayment : null } };
}

function readParent(parent, year) {
  const r = parent.mode === 'quick' ? quickPerson(parent.quick) : detailedPerson(parent.statements, year);
  if (isUnreadable(parent.other)) return { ...r, missing: [...r.missing, 'popravek: neberljiv znesek pri drugih olajšavah'] };
  const otherAllowances = (parent.youth ? youthAllowance(parent.youthMonths, year) : 0) + (parent.other ?? 0);
  return { ...r, person: r.person && { ...r.person, otherAllowances } };
}

export const birthOf = (child) => (child.birthMonth && child.birthYear ? `${child.birthYear}-${child.birthMonth}` : null);

/** The year of the 18th birthday still counts in full. */
export const ageIn = (child, year) => year - Number(child.birthYear);
export const isAdult = (child, year) => ageIn(child, year) > 18;

/** Months in which the child counts, or null: not born yet, or an adult whose conditions are not confirmed. */
export function childRange(child, year) {
  const auto = eligibility(birthOf(child), year);
  if (auto.months === 0 || (isAdult(child, year) && !child.confirmed[year])) return null;
  const chosen = child.ranges[year];
  return chosen ? { from: chosen.from, to: chosen.to } : { from: auto.from, to: auto.to };
}

function readChildren(children, year) {
  const missing = [];
  if (children.length === 0) missing.push('vsaj en otrok');
  children.forEach((c, i) => {
    const who = c.name.trim() || `${i + 1}. otrok`;
    if (!birthOf(c)) {
      missing.push(`mesec in leto rojstva: ${who}`);
      return;
    }
    const range = childRange(c, year);
    if (range && range.from > range.to) missing.push(`popravek: prvi mesec je za zadnjim, ${who}`);
  });
  return missing;
}

/** Has the user typed anything yet? */
export const isStarted = (state) => PARENTS.some((k) => Object.values(state[k].quick).some((v) => v !== null) || !state[k].statements.every(isEmptyStatement))
  || state.children.some((c) => birthOf(c));

/**
 * @returns {{missing: string[], input: object|null, details: {mother: object|null, father: object|null}, leftOut: object[]}}
 *   leftOut: children of the state that do not count in this year
 *   input is null while anything is missing, so no result can be computed from half-filled data
 */
export function readState(state) {
  const { year } = state;
  const parents = Object.fromEntries(PARENTS.map((k) => [k, readParent(state[k], year)]));
  const missing = [
    ...PARENTS.flatMap((k) => parents[k].missing.map((m) => `${PARENT_NAMES[k]}: ${m}`)),
    ...readChildren(state.children, year),
  ];
  const details = { mother: parents.mother.detail ?? null, father: parents.father.detail ?? null };
  if (missing.length) return { missing, input: null, details, leftOut: [] };
  const counted = state.children.filter((c) => childRange(c, year));
  return {
    missing, details, leftOut: state.children.filter((c) => !childRange(c, year)),
    input: {
      year, mother: parents.mother.person, father: parents.father.person,
      children: counted.map((c) => ({ id: c.id, birth: birthOf(c), specialCare: c.specialCare, claimed: c.claimed || null, ...childRange(c, year) })),
    },
  };
}

/* ---------- Wording ---------- */

const MONTHS_GENITIVE = ['januarja', 'februarja', 'marca', 'aprila', 'maja', 'junija', 'julija', 'avgusta', 'septembra', 'oktobra', 'novembra', 'decembra'];
export const monthName = (month) => MONTHS_GENITIVE[month - 1];
export const monthCount = (n) => plural(n, ['mesec', 'meseca', 'mesece', 'mesecev']);

/** "Maja (2018)", or "1. otrok (2018)" when no name was given. */
export const childLabel = (child, index) => `${child.name.trim() || `${index + 1}. otrok`} (${child.birthYear})`;

/** {from: 1, to: 9} → "od januarja do septembra (9 mesecev)" */
export function rangeText(range) {
  if (range.months === 12) return 'vseh 12 mesecev';
  if (range.months === 1) return `${monthName(range.from)} (1 mesec)`;
  return `od ${monthName(range.from)} do ${monthName(range.to)} (${monthCount(range.months)})`;
}
