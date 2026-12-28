import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PARAMS } from '../js/calc/porodniska-params.js';
import {
  WARNINGS, addDays, addMonths, bonusEffect, bonusPayoutMonths, calculate, defaultBonusYear, filingWindow, isValidDate, monthRange, netMonthly, parentalCap, payoutWindow, requiredPayoutMonths,
} from '../js/calc/porodniska.js';

const TODAY = '2026-12-28';
const flat = (months, amount) => Object.fromEntries(months.map((m) => [m, amount]));
/** Same salary in every required month. */
function run({ dueDate = '2027-03-20', today = TODAY, salary = 2000, salaries, ...rest } = {}) {
  return calculate({ dueDate, today, salaries: { ...flat(requiredPayoutMonths(dueDate, today), salary), ...salaries }, ...rest });
}
const DECEMBER_BONUSES = [{ month: '2025-12', amount: 1200 }, { month: '2026-12', amount: 2400 }];

test('payout windows match the official examples', () => {
  assert.deepEqual(payoutWindow('2023-09'), { first: '2022-08', last: '2023-07' });
  assert.deepEqual(payoutWindow('2020-10'), { first: '2019-09', last: '2020-08' });
  assert.deepEqual(payoutWindow('2027-01'), { first: '2025-12', last: '2026-11' });
  assert.equal(monthRange('2025-12', '2026-11').length, 12);
});

test('month arithmetic crosses year boundaries', () => {
  assert.equal(addMonths('2027-01', -2), '2026-11');
  assert.equal(addMonths('2027-01', -13), '2025-12');
  assert.equal(addMonths('2026-12', 1), '2027-01');
  assert.equal(addMonths('2026-12', 0), '2026-12');
  assert.deepEqual(monthRange('2026-11', '2027-02'), ['2026-11', '2026-12', '2027-01', '2027-02']);
});

test('dates: validation and leap years', () => {
  assert.equal(isValidDate('2027-02-29'), false);
  assert.equal(isValidDate('2028-02-29'), true);
  assert.equal(isValidDate('2027-13-01'), false);
  assert.equal(isValidDate(''), false);
  assert.equal(isValidDate(null), false);
  assert.equal(addDays('2028-04-28', -60), '2028-02-28');
  assert.equal(addDays('2027-04-28', -60), '2027-02-27');
  const leap = filingWindow('2028-03-31', '2027-12-01');
  assert.equal(leap.earliest, '2028-01-31');
  assert.equal(leap.candidates[1].month, '2028-02');
  assert.equal(leap.candidates[1].lastDay, '2028-02-29');
});

test('due date 20 March 2027 can be filed for in January and February', () => {
  const w = filingWindow('2027-03-20', TODAY);
  assert.equal(w.status, 'open');
  assert.equal(w.earliest, '2027-01-19');
  assert.equal(w.latest, '2027-02-20');
  assert.deepEqual(w.candidates.map((c) => [c.month, c.firstDay, c.lastDay, c.safeLastDay]), [
    ['2027-01', '2027-01-19', '2027-01-31', '2027-01-31'],
    ['2027-02', '2027-02-01', '2027-02-20', '2027-02-18'],
  ]);
  const required = requiredPayoutMonths('2027-03-20', TODAY);
  assert.deepEqual([required[0], required.at(-1), required.length], ['2025-12', '2026-12', 13]);
});

test('a window can span three calendar months', () => {
  const w = filingWindow('2027-04-01', TODAY);
  assert.deepEqual(w.candidates.map((c) => [c.month, c.firstDay, c.lastDay]), [
    ['2027-01', '2027-01-31', '2027-01-31'],
    ['2027-02', '2027-02-01', '2027-02-28'],
    ['2027-03', '2027-03-01', '2027-03-04'],
  ]);
  assert.equal(requiredPayoutMonths('2027-04-01', TODAY).length, 14);
});

test('the safe deadline is missing when a month starts after it', () => {
  const w = filingWindow('2027-03-01', '2026-12-01');
  assert.deepEqual(w.candidates.map((c) => c.month), ['2026-12', '2027-01', '2027-02']);
  assert.equal(w.candidates[1].safeLastDay, '2027-01-30');
  assert.equal(w.candidates[2].safeLastDay, null);
  const r = run({ dueDate: '2027-03-01', today: '2026-12-01', bonuses: [{ month: '2026-12', amount: 2000 }] });
  assert.equal(r.candidates[r.best].month, '2027-02');
  assert.ok(r.warnings.includes(WARNINGS.NO_SAFE_MARGIN));
});

test('today clips the window from below', () => {
  const inJanuary = filingWindow('2027-03-20', '2027-01-25');
  assert.equal(inJanuary.candidates[0].firstDay, '2027-01-25');
  const inFebruary = run({ today: '2027-02-05' });
  assert.deepEqual(inFebruary.candidates.map((c) => c.month), ['2027-02']);
  assert.equal(inFebruary.candidates[0].firstDay, '2027-02-05');
  assert.ok(inFebruary.warnings.includes(WARNINGS.SINGLE_CANDIDATE));
  assert.equal(filingWindow('2027-03-20', '2027-02-20').status, 'open');
});

test('closed window and invalid dates are distinct states', () => {
  const closed = run({ today: '2027-02-21' });
  assert.equal(closed.status, 'closed');
  assert.equal(closed.filing.latest, '2027-02-20');
  assert.equal(closed.candidates, undefined);
  assert.deepEqual(requiredPayoutMonths('2027-03-20', '2027-02-21'), []);
  assert.deepEqual(calculate({ dueDate: '', today: TODAY }), { status: 'invalid' });
  assert.deepEqual(requiredPayoutMonths(null, TODAY), []);
});

test('numeric example: 2,100 in January, 2,200 in February', () => {
  const r = run({ bonuses: DECEMBER_BONUSES });
  assert.deepEqual(r.candidates.map((c) => c.average), [2100, 2200]);
  assert.equal(r.candidates[r.best].month, '2027-02');
  assert.deepEqual(r.candidates.map((c) => c.diffMonthly), [100, 0]);
  // 100 × (105 + 260) / 30.4
  assert.ok(Math.abs(r.candidates[0].diffTotal - 1200.66) < 0.02);
  assert.deepEqual(r.missingMonths, []);
  assert.deepEqual(r.warnings, [WARNINGS.BONUS_ATTRIBUTION, WARNINGS.LATER_MONTH, WARNINGS.TIGHT_DEADLINE, WARNINGS.FUTURE_ESTIMATES]);
  const [first] = r.candidates[0].months;
  assert.deepEqual(first, { month: '2025-12', regular: 2000, bonus: 1200, base: 3200, future: false, missing: false, minApplied: false, hasBonus: true });
});

test('salary changes at the edges of the window count as well', () => {
  const r = run({ salaries: { '2025-12': 3000 }, bonuses: [{ month: '2026-12', amount: 600 }] });
  assert.deepEqual(r.candidates.map((c) => c.average), [2083.33, 2050]);
  assert.equal(r.best, 0);
});

test('model B: spread bonus gives other averages and can change the recommendation', () => {
  const r = run({ bonuses: DECEMBER_BONUSES });
  // January: 1/12 of 1,200 + 11/12 of 2,400; February: 12/12 of 2,400
  assert.deepEqual(r.sensitivity.candidates.map((c) => c.average), [2191.67, 2200]);
  assert.equal(r.sensitivity.changesRecommendation, false);
  assert.equal(r.sensitivity.lossMonthly, 0);

  // Lower pay in the last month: under A the bonus outweighs it, under B it does not.
  const changed = run({ salaries: { '2026-12': 1700 }, bonuses: DECEMBER_BONUSES });
  assert.deepEqual(changed.candidates.map((c) => c.average), [2100, 2175]);
  assert.equal(changed.best, 1);
  assert.deepEqual(changed.sensitivity.candidates.map((c) => c.average), [2191.67, 2175]);
  assert.equal(changed.sensitivity.best, 0);
  assert.equal(changed.sensitivity.changesRecommendation, true);
  assert.equal(changed.sensitivity.lossMonthly, 16.67);
  assert.ok(changed.sensitivity.lossTotal > 0);
});

test('months equal under model A: the earliest is recommended, model B is only a note', () => {
  const r = run({ bonuses: [{ month: '2026-06', amount: 12000 }] });
  assert.deepEqual(r.candidates.map((c) => c.average), [3000, 3000]);
  assert.deepEqual(r.sensitivity.candidates.map((c) => c.average), [2916.67, 3000]);
  assert.equal(r.candidates[r.best].month, '2027-01');
  assert.equal(r.identical, false);
  assert.deepEqual(r.equalMonths, ['2027-01', '2027-02']);
  assert.equal(r.candidates[r.sensitivity.best].month, '2027-02');
  assert.equal(r.sensitivity.lossMonthly, 83.33);
  assert.ok(r.warnings.includes(WARNINGS.LATER_IF_SPREAD));
  assert.equal(r.warnings.includes(WARNINGS.BONUS_ATTRIBUTION), false);
  assert.equal(r.warnings.includes(WARNINGS.LATER_MONTH), false);
});

test('model B spreads a bonus over the year it is for, not the year of payout', () => {
  assert.deepEqual(['2027-01', '2027-03', '2027-04', '2026-12'].map(defaultBonusYear), [2026, 2026, 2027, 2026]);
  const january = { month: '2027-01', amount: 2400 };
  const r = run({ dueDate: '2027-04-20', bonuses: [january] });
  assert.deepEqual(r.candidates.map((c) => c.average), [2000, 2200]);
  assert.deepEqual(r.sensitivity.candidates.map((c) => c.average), [2200, 2183.33]);
  assert.equal(r.sensitivity.changesRecommendation, true);
  // An explicit year wins over the default: only January 2027 falls into 2027.
  const explicit = run({ dueDate: '2027-04-20', bonuses: [{ ...january, forYear: 2027 }] });
  assert.deepEqual(explicit.sensitivity.candidates.map((c) => c.average), [2000, 2016.67]);
});

test('a bonus paid outside the windows counts only under model B', () => {
  const args = ['2027-03-20', TODAY];
  const months = bonusPayoutMonths(...args);
  assert.deepEqual([months[0], months.at(-1)], ['2025-01', '2027-02']);
  assert.equal(bonusEffect({ month: '2026-12' }, ...args), 'payout');
  assert.equal(bonusEffect({ month: '2025-06' }, ...args), 'spread');
  assert.equal(bonusEffect({ month: '2027-01' }, ...args), 'spread');
  assert.equal(bonusEffect({ month: '2025-02' }, ...args), 'none');
  const r = run({ bonuses: [{ month: '2025-06', amount: 14400 }] });
  assert.deepEqual(r.candidates.map((c) => c.average), [2000, 2000]);
  assert.deepEqual(r.sensitivity.candidates.map((c) => c.average), [2100, 2000]);
});

test('immaterial differences do not move the recommendation to a later month', () => {
  const small = run({ salaries: { '2026-12': 2040 } }); // 3.33 a month, 39.98 in total
  assert.equal(small.best, 0);
  assert.equal(small.identical, false);
  assert.ok(small.candidates[1].diffTotal < 0 && small.candidates[1].diffTotal > -50);
  assert.ok(small.warnings.includes(WARNINGS.SMALL_DIFFERENCE));
  assert.equal(run({ salaries: { '2026-12': 2060 } }).best, 1);
});

test('asks for the bonus a year apart', () => {
  const only = (month, extra = []) => run({ bonuses: [{ month, amount: 1200 }, ...extra] });
  assert.deepEqual(only('2025-12').missingBonusMonths, ['2026-12']);
  assert.deepEqual(only('2026-12').missingBonusMonths, ['2025-12']);
  assert.ok(only('2026-12').warnings.includes(WARNINGS.BONUS_YEAR_MISSING));
  assert.deepEqual(only('2026-12', [{ month: '2025-12', amount: 0 }]).missingBonusMonths, []);
  assert.deepEqual(only('2026-06').missingBonusMonths, []);
  assert.deepEqual(run({ bonuses: DECEMBER_BONUSES }).missingBonusMonths, []);
});

test('result without bonuses is reported', () => {
  const r = run({ salaries: { '2026-12': 1700 }, bonuses: DECEMBER_BONUSES });
  assert.deepEqual(r.withoutBonuses.candidates.map((c) => c.average), [2000, 1975]);
  assert.equal(r.withoutBonuses.changesRecommendation, true);
});

test('caveats about the way salaries are paid', () => {
  const r = run({ salaries: { '2026-05': 3600, '2026-06': 3599 }, paidSameMonth: true });
  assert.deepEqual(r.doubleSalaryMonths, ['2026-05']);
  assert.ok(r.warnings.includes(WARNINGS.DOUBLE_SALARY) && r.warnings.includes(WARNINGS.PAID_SAME_MONTH));
});

test('deadlines are never in the past', () => {
  assert.equal(filingWindow('2027-03-20', TODAY).employerNotice, '2027-01-21');
  assert.equal(filingWindow('2027-03-20', '2027-02-18').safeLatest, '2027-02-18');
  const late = filingWindow('2027-03-20', '2027-02-19');
  assert.equal(late.safeLatest, null);
  assert.equal(late.candidates[0].safeLastDay, null);
});

test('a bonus that changes the amount but not the choice is reported separately', () => {
  const r = run({ salaries: { '2025-12': 3000 }, bonuses: [{ month: '2026-06', amount: 1200 }] });
  assert.equal(r.best, 0);
  assert.equal(r.sensitivity.changesRecommendation, false);
  assert.ok(r.warnings.includes(WARNINGS.BONUS_AMOUNT) && !r.warnings.includes(WARNINGS.BONUS_ATTRIBUTION));

  const single = run({ dueDate: '2027-03-15', today: '2027-02-05', bonuses: [{ month: '2026-12', amount: 2400 }, { month: '2027-01', amount: 600 }] });
  assert.equal(single.candidates.length, 1);
  assert.equal(single.warnings.includes(WARNINGS.BONUS_ATTRIBUTION), false);
});

test('ties go to the earlier month', () => {
  const r = run();
  assert.equal(r.best, 0);
  assert.deepEqual(r.candidates.map((c) => c.diffTotal), [0, 0]);
  assert.equal(r.identical, true);
  assert.deepEqual(r.equalMonths, ['2027-01', '2027-02']);
});

test('cap applies to parental but not maternity benefit', () => {
  assert.equal(parentalCap(), 6340.08);
  const r = run({ salary: 7000 });
  assert.equal(r.candidates[0].maternity, 7000);
  assert.equal(r.candidates[0].parental, 6340.08);
  assert.equal(r.candidates[0].capped, true);
  assert.ok(Math.abs(r.candidates[0].total - (7000 * 105 + 6340.08 * 260) / 30.4) < 0.01);
  assert.ok(r.warnings.includes(WARNINGS.CAP_APPLIED));
  assert.equal(run({ salary: 7000, parentalDays: 0 }).warnings.includes(WARNINGS.CAP_APPLIED), false);
  assert.equal(run({ salary: 6340.08 }).candidates[0].capped, false);
});

test('minimum base replaces low and missing months, the bonus is added afterwards', () => {
  const r = run({ salaries: { '2026-05': 0, '2026-06': null }, bonuses: [{ month: '2026-05', amount: 500 }] });
  const month = (key) => r.candidates[0].months.find((m) => m.month === key);
  assert.equal(month('2026-05').regular, PARAMS.minBase);
  assert.equal(month('2026-05').base, 1211.04);
  assert.deepEqual([month('2026-05').missing, month('2026-05').minApplied], [false, true]);
  assert.deepEqual([month('2026-06').missing, month('2026-06').minApplied], [true, true]);
  assert.deepEqual(r.missingMonths, ['2026-06']);
  assert.ok(r.warnings.includes(WARNINGS.MIN_BASE_USED));
  assert.equal(run({ salary: 0 }).candidates[0].maternity, PARAMS.minBase);
});

test('payouts in the current month and later are estimates', () => {
  const r = run({ dueDate: '2027-04-20' }); // February and March → payouts up to January 2027
  assert.deepEqual(r.candidates.at(-1).months.filter((m) => m.future).map((m) => m.month), ['2026-12', '2027-01']);
  assert.ok(r.warnings.includes(WARNINGS.FUTURE_ESTIMATES));
});

test('parental days change the total, not the monthly benefit', () => {
  const long = run({ bonuses: DECEMBER_BONUSES }).candidates[1];
  const short = run({ bonuses: DECEMBER_BONUSES, parentalDays: 160 }).candidates[1];
  assert.equal(long.maternity, short.maternity);
  assert.ok(Math.abs(long.total - short.total - (2200 * 100) / 30.4) < 0.02);
});

test('invalid amounts are ignored', () => {
  const r = run({ salaries: { '2026-05': -100, '2026-06': NaN, '2026-07': 10000001 }, bonuses: [{ month: '', amount: 500 }, { month: '2026-05', amount: null }] });
  assert.deepEqual(r.missingMonths, ['2026-05', '2026-06', '2026-07']);
  assert.equal(r.candidates[0].months.some((m) => m.hasBonus), false);
});

test('approximate net benefit for 2027', () => {
  assert.equal(netMonthly(2000), 1322.83);
  assert.equal(netMonthly(0), 0);
  // Below the taxable threshold only contributions are deducted.
  assert.equal(netMonthly(600), 422.04);
  // All five brackets: 14,849.18 taxable, tax 6,055.81
  assert.equal(netMonthly(20000), 9284.83);
});
