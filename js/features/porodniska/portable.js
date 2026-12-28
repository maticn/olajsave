/**
 * Entered data ⇄ plain object for the export file. No DOM. Only what the user entered is exported,
 * never results. Imported data is untrusted: every field is checked and the state is rebuilt from
 * known fields, so nothing else from the file can get in. One mistake rejects the whole file.
 */
import { addMonths, defaultBonusYear, isAmount, isValidDate, monthOf, splitMonth } from '../../calc/porodniska.js';
import { PARAMS } from '../../calc/porodniska-params.js';

export const PORTABLE_VERSION = 1;
export const MAX_BONUSES = 50;
const MAX_MONTHS = 73; // three years before and after the due month
const DEFAULT_CUSTOM_DAYS = 200;

export const initialState = () => ({
  dueDate: null, payTiming: 'next', amounts: {}, bonuses: [], leave: String(PARAMS.parentalDaysMax), customDays: DEFAULT_CUSTOM_DAYS,
});

const PAY_TIMINGS = ['next', 'same'];
const LEAVES = [String(PARAMS.parentalDaysMax), String(PARAMS.parentalDaysOwn), 'custom'];

const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
/** Own property or undefined; inherited ones are never read. */
const own = (object, key) => (Object.hasOwn(object, key) ? object[key] : undefined);
const isSaneDate = (v) => typeof v === 'string' && isValidDate(v) && v >= '2000-01-01' && v <= '2100-12-31';
const isDays = (v) => Number.isInteger(v) && v >= 0 && v <= PARAMS.parentalDaysMax;

/** Months that may appear in a file: within three years of the due date, if there is one. */
function isSaneMonth(key, dueDate) {
  if (typeof key !== 'string' || !/^(20\d{2}|2100)-(0[1-9]|1[0-2])$/.test(key)) return false;
  return !dueDate || (key >= addMonths(monthOf(dueDate), -36) && key <= addMonths(monthOf(dueDate), 36));
}
const isSaneYear = (year, month) => year === splitMonth(month).year || year === splitMonth(month).year - 1;

/** True when there is something worth exporting. */
export function hasEntries(state) {
  const initial = initialState();
  return Boolean(state.dueDate) || state.bonuses.length > 0 || Object.values(state.amounts).some((n) => n !== null)
    || state.payTiming !== initial.payTiming || state.leave !== initial.leave;
}

/** Unfinished or impossible entries (such as a half-typed date) are left out, so that the file can always be imported. */
export function toPortable(state) {
  const dueDate = isSaneDate(state.dueDate) ? state.dueDate : null;
  return {
    dueDate,
    payTiming: state.payTiming,
    amounts: Object.fromEntries(Object.entries(state.amounts).filter(([key, n]) => isSaneMonth(key, dueDate) && isAmount(n)).sort(([a], [b]) => (a < b ? -1 : 1))),
    bonuses: state.bonuses.slice(0, MAX_BONUSES).map((b) => {
      const month = isSaneMonth(b.month, dueDate) ? b.month : null;
      return { month, forYear: month && (b.forYear ?? defaultBonusYear(month)), amount: isAmount(b.amount) ? b.amount : null };
    }),
    leave: state.leave,
    ...(state.leave === 'custom' ? { customDays: state.customDays } : {}),
  };
}

/** @returns {{ok: true, state: object} | {ok: false, message: string}} bonuses in `state` have no id yet */
export function fromPortable(data, version) {
  const fail = (message) => ({ ok: false, message });
  if (version !== PORTABLE_VERSION) return fail('Datoteka je zapisana v različici, ki je ta stran ne pozna.');
  if (!isObject(data)) return fail('V datoteki ni podatkov za izračun porodniške.');

  const dueDate = own(data, 'dueDate');
  if (dueDate !== null && !isSaneDate(dueDate)) return fail('Predvideni datum poroda v datoteki ni veljaven.');
  const payTiming = own(data, 'payTiming');
  if (!PAY_TIMINGS.includes(payTiming)) return fail('Podatek o tem, kdaj prejmete plačo, v datoteki ni veljaven.');

  const rawAmounts = own(data, 'amounts');
  if (!isObject(rawAmounts)) return fail('Mesečni zneski v datoteki niso veljavni.');
  const months = Object.keys(rawAmounts);
  if (months.length > MAX_MONTHS) return fail('V datoteki je preveč mesečnih zneskov.');
  if (!months.every((key) => isSaneMonth(key, dueDate))) return fail('Med mesečnimi zneski v datoteki je neveljaven ali preveč oddaljen mesec.');
  if (!months.every((key) => isAmount(rawAmounts[key]))) return fail('Eden od mesečnih zneskov v datoteki ni veljaven.');

  const rawBonuses = own(data, 'bonuses');
  if (!Array.isArray(rawBonuses)) return fail('Dodatna izplačila v datoteki niso veljavna.');
  if (rawBonuses.length > MAX_BONUSES) return fail('V datoteki je preveč dodatnih izplačil.');
  const bonuses = [];
  for (const [i, raw] of rawBonuses.entries()) {
    const wrong = (what) => fail(`${what} pri ${i + 1}. dodatnem izplačilu v datoteki ni ${what === 'Leto' ? 'veljavno' : 'veljaven'}.`);
    if (!isObject(raw)) return wrong('Zapis');
    const month = own(raw, 'month');
    const forYear = own(raw, 'forYear');
    const amount = own(raw, 'amount');
    if (month !== null && !isSaneMonth(month, dueDate)) return wrong('Mesec');
    if (month === null ? forYear !== null : !isSaneYear(forYear, month)) return wrong('Leto');
    if (amount !== null && !isAmount(amount)) return wrong('Znesek');
    bonuses.push({ month: month ?? '', amount, forYear: month === null || forYear === defaultBonusYear(month) ? null : forYear });
  }

  const leave = own(data, 'leave');
  if (!LEAVES.includes(leave)) return fail('Trajanje starševskega dopusta v datoteki ni veljavno.');
  const customDays = leave === 'custom' ? own(data, 'customDays') : DEFAULT_CUSTOM_DAYS;
  if (!isDays(customDays)) return fail('Število dni starševskega dopusta v datoteki ni veljavno.');

  return { ok: true, state: { dueDate, payTiming, amounts: Object.fromEntries(months.map((key) => [key, rawAmounts[key]])), bonuses, leave, customDays } };
}

/** File name with the due month, if known. */
export const fileName = ({ dueDate }) => `olajsave-porodniska${isSaneDate(dueDate) ? `-${monthOf(dueDate)}` : ''}.json`;
