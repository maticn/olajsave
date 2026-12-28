/**
 * In which month should the first application for maternity leave be filed?
 * Pure functions, no DOM and no clock: `today` is always a parameter.
 *
 * Conventions: dates are ISO strings ("2027-03-20"), months are keys ("2027-03"), amounts are
 * euros. Sums are made in whole cents. "Payout month" is the month in which the pay was PAID.
 * Specification: docs/zakonodaja/porodniska-zakon.md
 */
import { PARAMS } from './porodniska-params.js';

export const WARNINGS = Object.freeze({
  /** The choice of month depends on a bonus whose attribution to a month is not officially clarified. */
  BONUS_ATTRIBUTION: 'BONUS_ATTRIBUTION',
  /** Months are equally good under model A; a later one would be better if the bonus were spread over its year. */
  LATER_IF_SPREAD: 'LATER_IF_SPREAD',
  /** The choice does not depend on a bonus, but the amount does. */
  BONUS_AMOUNT: 'BONUS_AMOUNT',
  /** A later month is recommended: if the child is born earlier, the actual filing month counts. */
  LATER_MONTH: 'LATER_MONTH',
  /** The recommended month has no admissible day that is at least 30 days before the due date. */
  NO_SAFE_MARGIN: 'NO_SAFE_MARGIN',
  /** A bonus was entered for one month but not for the same month a year apart, which also counts. */
  BONUS_YEAR_MISSING: 'BONUS_YEAR_MISSING',
  /** Three days or fewer to file, or the last day is a Saturday or Sunday. */
  TIGHT_DEADLINE: 'TIGHT_DEADLINE',
  /** Some months differ from the recommended one by an immaterial amount. */
  SMALL_DIFFERENCE: 'SMALL_DIFFERENCE',
  /** A month looks as if it contained two salaries. */
  DOUBLE_SALARY: 'DOUBLE_SALARY',
  PAID_SAME_MONTH: 'PAID_SAME_MONTH',
  FUTURE_ESTIMATES: 'FUTURE_ESTIMATES',
  MIN_BASE_USED: 'MIN_BASE_USED',
  CAP_APPLIED: 'CAP_APPLIED',
  SINGLE_CANDIDATE: 'SINGLE_CANDIDATE',
});

/* ---------- Dates and months ---------- */

const DAY = 86400000;
const pad = (n, width = 2) => String(n).padStart(width, '0');

/** True only for an existing calendar day written as YYYY-MM-DD. */
export function isValidDate(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso ?? '')) return false;
  const time = Date.parse(`${iso}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === iso;
}

export function addDays(iso, days) {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);
}

/** Number of months since year 0; makes month arithmetic trivial. */
const toIndex = (key) => Number(key.slice(0, 4)) * 12 + Number(key.slice(5, 7)) - 1;
const toKey = (index) => `${pad(Math.floor(index / 12), 4)}-${pad((index % 12) + 1)}`;

export const monthOf = (iso) => iso.slice(0, 7);
export const addMonths = (key, n) => toKey(toIndex(key) + n);
/** All months from `first` to `last`, both included. */
export function monthRange(first, last) {
  const from = toIndex(first);
  return Array.from({ length: Math.max(0, toIndex(last) - from + 1) }, (_, i) => toKey(from + i));
}
/** "2027-02" → { year: 2027, monthIndex: 1 } */
export const splitMonth = (key) => ({ year: Number(key.slice(0, 4)), monthIndex: Number(key.slice(5, 7)) - 1 });
const lastDayOf = (key) => addDays(`${addMonths(key, 1)}-01`, -1);

/** 0 = Sunday … 6 = Saturday */
export const weekday = (iso) => new Date(`${iso}T00:00:00Z`).getUTCDay();
/** Payouts in the current month may not have happened yet. */
export const isEstimate = (month, today) => month >= monthOf(today);

const minDate = (a, b) => (a < b ? a : b);
const maxDate = (a, b) => (a > b ? a : b);

/* ---------- Filing window ---------- */

/** The 12 payout months that count for an application filed in `filingMonth`: F−13 … F−2. */
export function payoutWindow(filingMonth) {
  return { first: addMonths(filingMonth, -13), last: addMonths(filingMonth, -2) };
}

/**
 * @param {string} dueDate
 * @param {string} today
 * @returns {{status: 'invalid'} | {
 *   status: 'open'|'closed',
 *   earliest: string, latest: string,                       // statutory limits
 *   safeLatest: string|null,                                // advised deadline; null when already past
 *   today: string, employerNotice: string,                                 // tell the employer by this day
 *   from: string,                                           // earliest, but not before today
 *   candidates: {month: string, firstDay: string, lastDay: string, safeLastDay: string|null,
 *                window: {first: string, last: string}}[]}}  empty when closed;
 *   safeLastDay is null when every admissible day in that month is past the safe deadline
 */
export function filingWindow(dueDate, today, params = PARAMS) {
  if (!isValidDate(dueDate) || !isValidDate(today)) return { status: 'invalid' };
  const earliest = addDays(dueDate, -params.earliestDaysBefore);
  const latest = addDays(dueDate, -params.latestDaysBefore);
  const safeDay = addDays(dueDate, -params.safeDaysBefore);
  const from = maxDate(earliest, today);
  const limits = {
    today, earliest, latest, from, safeLatest: safeDay >= from ? safeDay : null,
    employerNotice: addDays(dueDate, -params.employerNoticeDaysBefore),
  };
  if (from > latest) return { status: 'closed', ...limits, candidates: [] };
  const candidates = monthRange(monthOf(from), monthOf(latest)).map((month) => {
    const firstDay = maxDate(from, `${month}-01`);
    const lastDay = minDate(latest, lastDayOf(month));
    const safe = minDate(lastDay, safeDay);
    return { month, firstDay, lastDay, safeLastDay: safe >= firstDay ? safe : null, window: payoutWindow(month) };
  });
  return { status: 'open', ...limits, candidates };
}

/** Payout months the user has to fill in: the union of all candidate windows, oldest first. */
export function requiredPayoutMonths(dueDate, today, params = PARAMS) {
  const { candidates = [] } = filingWindow(dueDate, today, params);
  return candidates.length ? monthRange(candidates[0].window.first, candidates.at(-1).window.last) : [];
}

/* ---------- Amounts ---------- */

// toPrecision removes binary noise such as 1.005 * 100 = 100.49999999999999
const toCents = (euros) => Math.round(Number((euros * 100).toPrecision(15)));
const toEuros = (cents) => cents / 100;
/** Finite, not negative and not absurdly large. */
export const isAmount = (n, params = PARAMS) => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= params.maxAmount;

/** Highest monthly parental benefit. */
export const parentalCap = (params = PARAMS) => toEuros(Math.round(toCents(params.averageWage) * params.capFactor));

/** Approximate net monthly benefit: general allowance only, no child allowance. */
export function netMonthly(gross, params = PARAMS) {
  const { contributionRate, healthContribution, monthlyAllowance, annualBrackets } = params.net;
  const grossCents = toCents(gross);
  const afterContributions = grossCents - Math.round(grossCents * contributionRate) - toCents(healthContribution);
  const taxable = Math.max(0, afterContributions - toCents(monthlyAllowance));
  let tax = 0;
  let lower = 0;
  for (const { upTo, rate } of annualBrackets) {
    const upper = (upTo * 100) / 12;
    if (taxable > lower) tax += (Math.min(taxable, upper) - lower) * rate;
    lower = upper;
  }
  return toEuros(Math.max(0, afterContributions - Math.round(tax)));
}

/** Benefits that follow from the sum of 12 monthly bases (in cents). */
function benefits(sumCents, parentalDays, params) {
  const average = Math.round(sumCents / 12);
  const maternity = Math.max(average, toCents(params.minBase));
  const cap = toCents(parentalCap(params));
  const parental = Math.min(maternity, cap);
  const total = Math.round((maternity * params.maternityDays + parental * parentalDays) / params.daysPerMonth);
  return { average, maternity, parental, capped: maternity > cap, total };
}

/** Index of the largest value; on a tie the earliest. */
const indexOfMax = (values) => values.reduce((best, v, i) => (v > values[best] ? i : best), 0);

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/* ---------- Bonuses ---------- */

/** A bonus paid in January–March is normally for the previous year, otherwise for the year of payout. */
export function defaultBonusYear(month) {
  const { year, monthIndex } = splitMonth(month);
  return monthIndex < 3 ? year - 1 : year;
}

/**
 * Payout months a bonus may be entered for. Wider than requiredPayoutMonths(): a bonus paid outside
 * the 12 months can still matter if it is spread over a year that overlaps them. It ends with the
 * last possible filing month, because later payouts do not exist yet when the application is filed.
 */
export function bonusPayoutMonths(dueDate, today, params = PARAMS) {
  const { candidates = [] } = filingWindow(dueDate, today, params);
  return candidates.length ? monthRange(`${candidates[0].window.first.slice(0, 4)}-01`, candidates.at(-1).month) : [];
}

/**
 * How a bonus can influence the result: 'payout' = paid within the months that count,
 * 'spread' = matters only if spread over its year, 'none' = has no influence.
 */
export function bonusEffect({ month, forYear = defaultBonusYear(month) }, dueDate, today, params = PARAMS) {
  const months = requiredPayoutMonths(dueDate, today, params);
  if (months.includes(month)) return 'payout';
  return months.some((m) => splitMonth(m).year === forYear) ? 'spread' : 'none';
}

/** Months a year before or after an entered bonus for which nothing was entered (0 counts as entered). */
function missingCounterparts(bonuses, months) {
  const missing = bonuses.filter((b) => b.amount > 0 && months.includes(b.month)).flatMap((b) => [-12, 12]
    .filter((step) => months.includes(addMonths(b.month, step))
      && !bonuses.some((other) => other !== b && (other.month === addMonths(b.month, step) || other.forYear === b.forYear + step / 12)))
    .map((step) => addMonths(b.month, step)));
  return [...new Set(missing)].sort();
}

/* ---------- Calculation ---------- */

/**
 * @param {object} input
 * @param {string} input.dueDate
 * @param {string} input.today
 * @param {Record<string, number|null|undefined>} input.salaries regular gross base by payout month;
 *   0 = a month without insurance, null/undefined/invalid = not entered. Both count as the
 *   minimum base, but the latter are also listed in `missingMonths`.
 * @param {{month: string, amount: number, forYear?: number}[]} [input.bonuses] performance bonuses by
 *   payout month; forYear = the year the bonus is for, see defaultBonusYear()
 * @param {number} [input.parentalDays] days of parental leave the mother will take
 * @param {boolean} [input.paidSameMonth] salary is paid in the month it is earned; only adds a warning
 * @returns {object} { status: 'invalid' } | { status: 'closed', filing } | {
 *   status: 'ok', filing, parentalDays, missingMonths, doubleSalaryMonths, missingBonusMonths, warnings,
 *   best: index of the recommended candidate,
 *   identical: the month makes no difference at all, under either model,
 *   equalMonths: months materially as good as the best one under model A, the recommended one included,
 *   candidates: [{ month, firstDay, lastDay, safeLastDay, window,
 *     months: [{ month, regular, bonus, base, future, missing, minApplied, hasBonus }],
 *     average, maternity, parental, capped, net, parentalNet, total,
 *     diffMonthly, diffTotal (recommended minus this one; slightly negative if this one is better by an immaterial amount) }],
 *   sensitivity, withoutBonuses: { best (index), changesRecommendation,
 *     lossMonthly, lossTotal (cost of following the recommendation in that case),
 *     candidates: [{ month, average, maternity, parental, total }] } }
 *
 * Main result, model A: a bonus counts in full in its payout month. `sensitivity` is model B:
 * a bonus is spread evenly over January–December of the year it is for. `withoutBonuses`: bonuses do not count.
 *
 * Recommendation: the earliest of `equalMonths`. Model B is information only and never moves it, because
 * waiting has a certain cost (a premature birth) and model B is unconfirmed.
 */
export function calculate({
  dueDate, today, salaries = {}, bonuses = [], parentalDays = PARAMS.parentalDaysMax, paidSameMonth = false,
}, params = PARAMS) {
  const filing = filingWindow(dueDate, today, params);
  if (filing.status === 'invalid') return { status: 'invalid' };
  if (filing.status === 'closed') return { status: 'closed', filing };

  const required = requiredPayoutMonths(dueDate, today, params);
  const minCents = toCents(params.minBase);
  const validBonuses = bonuses.filter((b) => isAmount(b.amount, params) && /^\d{4}-\d{2}$/.test(b.month ?? ''))
    .map((b) => ({ ...b, forYear: b.forYear ?? defaultBonusYear(b.month) }));
  const bonusByMonth = new Map();
  const bonusByYear = new Map();
  for (const { month, amount, forYear } of validBonuses) {
    const cents = toCents(amount);
    bonusByMonth.set(month, (bonusByMonth.get(month) ?? 0) + cents);
    bonusByYear.set(forYear, (bonusByYear.get(forYear) ?? 0) + cents);
  }

  const evaluated = filing.candidates.map((candidate) => {
    let regularSum = 0;
    let bonusSum = 0;
    let spreadBonus12 = 0; // twelve times the sum, so that it stays a whole number
    const months = monthRange(candidate.window.first, candidate.window.last).map((month) => {
      const entered = isAmount(salaries[month], params);
      const paid = entered ? toCents(salaries[month]) : 0;
      const regular = Math.max(paid, minCents);
      const bonus = bonusByMonth.get(month) ?? 0;
      regularSum += regular;
      bonusSum += bonus;
      spreadBonus12 += bonusByYear.get(splitMonth(month).year) ?? 0;
      return {
        month, regular: toEuros(regular), bonus: toEuros(bonus), base: toEuros(regular + bonus),
        future: isEstimate(month, today), missing: !entered, minApplied: paid < minCents, hasBonus: bonus > 0,
      };
    });
    return {
      candidate, months, bonusSum,
      main: benefits(regularSum + bonusSum, parentalDays, params),
      spread: benefits(regularSum + spreadBonus12 / 12, parentalDays, params),
      noBonus: benefits(regularSum, parentalDays, params),
    };
  });

  const material = toCents(params.materialDifference);
  const topTotal = Math.max(...evaluated.map((e) => e.main.total));
  const equal = evaluated.flatMap((e, i) => (topTotal - e.main.total < material ? [i] : []));
  const [best] = equal;
  const same = (model) => evaluated.every((e) => e[model].total === evaluated[0][model].total);
  const identical = evaluated.length > 1 && same('main') && same('spread');

  const top = evaluated[best].main;
  const candidates = evaluated.map(({ candidate, months, main }) => ({
    ...candidate, months,
    average: toEuros(main.average), maternity: toEuros(main.maternity), parental: toEuros(main.parental), capped: main.capped,
    net: netMonthly(toEuros(main.maternity), params), parentalNet: netMonthly(toEuros(main.parental), params),
    total: toEuros(main.total),
    diffMonthly: toEuros(top.maternity - main.maternity), diffTotal: toEuros(top.total - main.total),
  }));

  const alternative = (model) => {
    const bestHere = indexOfMax(evaluated.map((e) => e[model].total));
    const loss = evaluated[bestHere][model].total - evaluated[best][model].total;
    return {
      best: bestHere, changesRecommendation: loss >= material,
      lossMonthly: toEuros(evaluated[bestHere][model].maternity - evaluated[best][model].maternity), lossTotal: toEuros(loss),
      candidates: evaluated.map((e) => ({
        month: e.candidate.month, average: toEuros(e[model].average), maternity: toEuros(e[model].maternity),
        parental: toEuros(e[model].parental), total: toEuros(e[model].total),
      })),
    };
  };
  const sensitivity = alternative('spread');
  const withoutBonuses = alternative('noBonus');

  // The comparison rests on a bonus if the windows contain different bonuses or if either alternative would recommend a different month.
  const choiceRestsOnBonus = sensitivity.changesRecommendation || withoutBonuses.changesRecommendation
    || evaluated.some((e) => e.bonusSum !== evaluated[0].bonusSum);
  const laterUnderSpread = sensitivity.changesRecommendation && equal.includes(sensitivity.best);
  const amountRestsOnBonus = ['spread', 'noBonus'].some((model) => evaluated[best][model].average !== top.average);

  const entered = required.map((m) => salaries[m]).filter((n) => isAmount(n, params) && n > 0);
  const doubleSalaryMonths = entered.length < 3 ? []
    : required.filter((m) => isAmount(salaries[m], params) && salaries[m] >= params.doubleSalaryRatio * median(entered));
  const missingBonusMonths = missingCounterparts(validBonuses, required);
  const allMonths = evaluated.flatMap((e) => e.months);
  const chosen = candidates[best];
  const warnings = [
    missingBonusMonths.length > 0 && WARNINGS.BONUS_YEAR_MISSING,
    laterUnderSpread && WARNINGS.LATER_IF_SPREAD,
    choiceRestsOnBonus && !laterUnderSpread && WARNINGS.BONUS_ATTRIBUTION,
    !choiceRestsOnBonus && amountRestsOnBonus && WARNINGS.BONUS_AMOUNT,
    best > 0 && WARNINGS.LATER_MONTH,
    chosen.safeLastDay === null && WARNINGS.NO_SAFE_MARGIN,
    (addDays(chosen.firstDay, 2) >= chosen.lastDay || [0, 6].includes(weekday(chosen.lastDay))) && WARNINGS.TIGHT_DEADLINE,
    candidates.some((c) => c.diffTotal !== 0 && Math.abs(c.diffTotal) < params.materialDifference) && WARNINGS.SMALL_DIFFERENCE,
    allMonths.some((m) => m.future) && WARNINGS.FUTURE_ESTIMATES,
    doubleSalaryMonths.length > 0 && WARNINGS.DOUBLE_SALARY,
    paidSameMonth && WARNINGS.PAID_SAME_MONTH,
    allMonths.some((m) => m.minApplied) && WARNINGS.MIN_BASE_USED,
    parentalDays > 0 && candidates.some((c) => c.capped) && WARNINGS.CAP_APPLIED,
    candidates.length === 1 && WARNINGS.SINGLE_CANDIDATE,
  ].filter(Boolean);

  return {
    status: 'ok', filing, parentalDays, missingMonths: required.filter((m) => !isAmount(salaries[m], params)),
    doubleSalaryMonths, missingBonusMonths, candidates, best, identical, equalMonths: equal.map((i) => evaluated[i].candidate.month), sensitivity, withoutBonuses, warnings,
  };
}
