import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  FLAGS, childAllowance, eligibility, generalAllowance, incomeFromStatements, optimise, personTax, scaleTax, taxablePart, youthAllowance,
} from '../js/calc/dohodnina.js';
import { headlineContent } from '../js/features/dohodnina/result.js';
import { PARAMS, TAX_YEARS } from '../js/calc/dohodnina-params.js';
import { addStatement, childRange, groupOfCode, initialState, isDuplicate, isStarted, newStatement, rangeText, readState, reviewRows, statementFromRows } from '../js/features/dohodnina/model.js';

const near = (actual, expected, tolerance, message) => assert.ok(Math.abs(actual - expected) <= tolerance + 1e-9, `${message ?? ''} ${actual} ≠ ${expected}`);
const kid = (birth, months = 12, specialCare = false) => ({ birth: `${birth}`.length === 4 ? `${birth}-03` : birth, months, specialCare });
const person = (gross, contributions = Math.round(gross * 23.1) / 100) => ({ gross, contributions });
const family = (motherGross, fatherGross, births, extra = {}) => optimise({
  year: 2026, mother: person(motherGross), father: person(fatherGross), children: births.map((b, id) => ({ id, birth: `${b}-03` })), ...extra,
});
const scenario = (r, id) => r.scenarios.find((s) => s.id === id);
const SIX = [2008, 2010, 2012, 2014, 2016, 2018];

/* Outputs of the official FURS test calculation for 2026 (dohodnina.md, 9.1 and 9.2). */
const VERIFIED = [
  [30000, 6930, [], 5551.93, 0, 3582.55],
  [30000, 6930, [kid(2018)], 5551.93, 2995.83, 2803.63],
  [30000, 7397.94, [kid(2018)], 5551.93, 2995.83, 2681.98],
  [60000, 13860, [kid(2015), kid(2018)], 5551.93, 6252.60, 8357.08],
  [60000, 13860, [kid(2015, 6), kid(2018)], 5551.93, 4754.69, 8851.38],
  [60000, 13860, [kid(2015), kid(2018, 6)], 5551.93, 4624.22, 8894.47],
  [60000, 13860, [kid(2015, 6), kid(2018, 6)], 5551.93, 3126.30, 9388.78],
  [60000, 13860, [kid(2012, 1), kid(2015, 2), kid(2018)], 5551.93, 6224.47, 8366.37],
  [60000, 13860, [kid(2015), kid('2026-05', 8)], 5551.93, 5167.01, 8715.35],
  [60000, 13860, [kid(2015, 12, true), kid(2018)], 5551.93, 14113.01, 5911.38],
  [120000, 27720, SIX.map((y) => kid(y)), 5551.93, 41032.16, 12106.03],
  [17000, 3927, [], 6450.29, 0, 1059.63],
  [17000, 3927, [kid(2015), kid(2018)], 6450.29, 6252.60, 59.22],
  [14000, 3234, [kid(2018)], 9968.06, 2995.83, 0],
  [47000, 10857, [kid(2012, 9)], 5551.93, 2246.87, 6397.34],
  [48000, 11088, [kid(2012, 3), kid(2015), kid(2018)], 5551.93, 9437.75, 4727.66],
  [18000, 4158, [kid(2012, 1), kid(2015, 1), kid(2018)], 5551.93, 5953.07, 373.92],
  [18000, 4158, [kid(2012, 11), kid(2015, 11)], 5551.93, 5731.55, 409.36],
  [54000, 12474, [kid(2016), kid(2020), kid('2026-05', 8)], 5551.93, 9873.95, 5813.88],
];

test('single person: every verified vector to the cent', () => {
  VERIFIED.forEach(([gross, contributions, children, general, child, tax], i) => {
    const r = personTax({ gross, contributions }, children, 2026);
    assert.deepEqual([r.general, r.child, r.tax], [general, child, tax], `row ${i + 1}`);
  });
});

test('single person: refund, unused allowance and unrounded tax', () => {
  const a = personTax({ gross: 30000, contributions: 6930, prepayment: 3000 }, [kid(2018)], 2026);
  assert.equal(a.net, 14522.24);
  assert.equal(a.balance, -196.37);
  near(scaleTax(14522.24, 2026), 2803.64, 0.005);
  const c = personTax(person(14000), [kid(2018)], 2026);
  assert.equal(c.unusedChild, 2197.89);
  assert.equal(c.balance, null);
});

test('youth allowance, holiday pay and performance bonus as in the official calculation', () => {
  assert.equal(youthAllowance(10, 2026), 1202.92);
  assert.equal(personTax({ gross: 35000, contributions: 8085, otherAllowances: youthAllowance(10, 2026) }, [], 2026).tax, 4269.50);

  const regular = { income: 30000, contributions: 6930 };
  const holiday = incomeFromStatements([{ regular, vacation: { income: 3500 } }], 2026);
  assert.equal(holiday.parts.vacation.taxable, 788.52);
  assert.equal(personTax(holiday, [], 2026).tax, 3787.58);

  const bonus = incomeFromStatements([{ regular, bonus: { income: 5000, contributions: 1155 } }], 2026);
  assert.deepEqual([bonus.parts.bonus.taxable, bonus.parts.bonus.contributions], [2288.52, 528.65]);
  assert.equal(personTax(bonus, [], 2026).tax, 4040.12);
});

test('exempt payments: limits by year', () => {
  assert.equal(taxablePart({ vacation: { income: 2711.48 } }, 2026).vacation.taxable, 0);
  assert.equal(taxablePart({ vacation: { income: 2711.49 } }, 2026).vacation.taxable, 0.01);
  // From 2026 the winter bonus shares the limit with the performance bonus …
  assert.equal(taxablePart({ bonus: { income: 2500 }, winter: { income: 740.94 } }, 2026).bonus.taxable, 529.46);
  // … in 2025 it had its own, with the excess counted as a performance bonus.
  assert.equal(taxablePart({ bonus: { income: 2500 }, winter: { income: 638.86 } }, 2025).bonus.taxable, 0);
  assert.equal(taxablePart({ bonus: { income: 2500 }, winter: { income: 738.86 } }, 2025).bonus.taxable, 63.97);
  // The exempt winter bonus does not dilute the recognised contributions.
  assert.equal(taxablePart({ bonus: { income: 3000, contributions: 693 }, winter: { income: 638.86 } }, 2025).bonus.contributions, 107.18);
  assert.equal(taxablePart({ winter: { income: 740.94 } }, 2026).winterAboveRight, false);
  assert.equal(taxablePart({ winter: { income: 740.95 } }, 2026).winterAboveRight, true);
  assert.equal(taxablePart({ vacation: { income: 1481.88 } }, 2026).vacation.sensitive, false);
  assert.equal(taxablePart({ vacation: { income: 2600 } }, 2026).vacation.sensitive, true);
});

test('several statements are added up before the exemption is applied', () => {
  const r = incomeFromStatements([
    { regular: { income: 10000.10, contributions: 2310.01, prepayment: 500 }, vacation: { income: 1500 } },
    { regular: { income: 5000.20, contributions: null, prepayment: null, costs: 100 }, vacation: { income: 1500, prepayment: 20 } },
  ], 2026);
  assert.deepEqual([r.gross, r.contributions, r.costs, r.prepayment], [15288.82, 2310.01, 100, 520]);
});

test('child allowance of one claimant matches the FURS calculator', () => {
  const cases = [
    [[kid(2015), kid(2018)], 6252.60], [[kid(2018), kid(2015)], 6252.60], [[kid(2018)], 2995.83],
    [[kid(2015, 6), kid(2018)], 4754.69], [[kid(2015, 6), kid(2018, 6)], 3126.30],
    [[kid(2012, 1), kid(2015, 2), kid(2018)], 6224.47],
    [[kid(2015, 12, true), kid(2018)], 14113.01], [[kid(2015), kid(2018, 12, true)], 14113.01],
    [[kid(2015, 0), kid(2018)], 2995.83],
  ];
  for (const [children, expected] of cases) assert.equal(childAllowance(children, 2026), expected);
  // Official example for 2025: third child with special care.
  assert.equal(Math.round((childAllowance([kid(2010), kid(2012), kid(2014, 12, true)], 2025) - childAllowance([kid(2010), kid(2012)], 2025)) * 100), 1259349);
});

test('general allowance at the boundary', () => {
  assert.equal(generalAllowance(17766.18, 2026), 5551.87);
  assert.equal(generalAllowance(17766.19, 2026), 5551.93);
  assert.equal(generalAllowance(14000, 2026), 9968.06);
  for (const y of TAX_YEARS) {
    const g = PARAMS[y].general;
    near(generalAllowance(g.limit, y), g.basic, 0.1);
    assert.equal(generalAllowance(g.limit + 0.01, y), g.basic);
    near(generalAllowance(0, y), g.basic + g.constant, 0.001);
  }
});

test('scale: continuous at every boundary and correct just above it', () => {
  for (const y of TAX_YEARS) {
    PARAMS[y].scale.forEach((b, i) => {
      near(scaleTax(b.from, y), b.tax, 0.011, `${y} bracket ${i}`);
      near(scaleTax(b.from + 100, y), b.tax + b.rate, 0.0001, `${y} bracket ${i}`);
    });
    assert.equal(scaleTax(-5, y), 0);
    assert.equal(scaleTax(0, y, { display: true }), 0);
  }
});

test('eligible months', () => {
  assert.deepEqual(eligibility('2018-05', 2026), { from: 1, to: 12, months: 12 });
  assert.deepEqual(eligibility('2026-05', 2026), { from: 5, to: 12, months: 8 });
  assert.deepEqual(eligibility('2026-12', 2026), { from: 12, to: 12, months: 1 });
  assert.equal(eligibility('2027-01', 2026).months, 0);
});

test('vector D: everything to the father, the difference is worse', () => {
  const r = family(14000, 30000, [2018]);
  near(scenario(r, 'all-mother').total, 3582.55, 0.03);
  near(r.total, 2931.30, 0.03);
  assert.deepEqual(r.children[0].father, { from: 1, to: 12, months: 12 });
  assert.equal(r.children[0].mother, null);
  assert.equal(r.difference.claimant, 'mother');
  assert.equal(r.difference.amount, 2197.89);
  near(r.difference.total, 3011.10, 0.03);
  assert.equal(r.difference.better, false);
  assert.ok(!r.flags.includes(FLAGS.DIFFERENCE_BETTER));
});

test('vector E: whole family with the father', () => {
  const r = family(30000, 60000, [2015, 2018]);
  near(scenario(r, 'all-mother').total, 12377.34, 0.03);
  near(scenario(r, 'all-father').total, 11939.63, 0.03);
  near(scenario(r, 'alternating').total, 12235.45, 0.03);
  near(scenario(r, 'alternating').extra, 295.82, 0.03);
  near(r.total, 11939.63, 0.03);
  assert.equal(scenario(r, 'all-father').chosen, true);
  assert.deepEqual(r.flags, []);
});

test('vector F: splitting months pays off', () => {
  const r = family(47000, 48000, [2012, 2015, 2018]);
  near(scenario(r, 'all-mother').total, 11318.74, 0.03);
  near(scenario(r, 'all-father').total, 11264.91, 0.03);
  near(scenario(r, 'whole-children').total, 11264.91, 0.03);
  near(r.optimum, 11125, 0.03);
  assert.ok(r.total < 11126.01);
  assert.equal(r.alternativeRankTotal, null);
});

test('vector G: both parents with low income', () => {
  const r = family(18000, 18000, [2012, 2015, 2018]);
  near(scenario(r, 'all-mother').total, 1326.41, 0.03);
  near(scenario(r, 'whole-children').total, 1173.07, 0.03);
  near(r.optimum, 783.28, 0.03);
  assert.ok(r.total < 784.30);
});

test('months never overlap and add up to the eligible months', () => {
  const r = family(47000, 48000, [], { children: [{ id: 1, birth: '2012-03' }, { id: 2, birth: '2026-05' }, { id: 3, birth: '2008-01', to: 7 }, { id: 4, birth: '2027-02' }] });
  assert.deepEqual(r.children.map((c) => [c.id, c.eligible]), [[3, 7], [1, 12], [2, 8]]);
  for (const c of r.children) {
    assert.equal((c.mother?.months ?? 0) + (c.father?.months ?? 0), c.eligible);
    if (c.mother && c.father) assert.equal(c.father.from, c.mother.to + 1);
  }
  const baby = r.children[2];
  assert.equal((baby.mother ?? baby.father).from, 5);
  assert.equal((baby.father ?? baby.mother).to, 12);
});

test('tie-break: the simplest solution within 1 € wins', () => {
  // No tax at all: any split is optimal, one claimant without split months is the simplest.
  const none = family(9000, 9000, [2012, 2015, 2018]);
  assert.equal(none.total, 0);
  assert.equal(none.children.filter((c) => c.mother && c.father).length, 0);
  assert.equal(new Set(none.children.map((c) => (c.mother ? 'm' : 'f'))).size, 1);
  assert.ok(none.flags.includes(FLAGS.NO_TAX));
  // Equally good either way: stay with what was claimed during the year.
  for (const claimed of ['mother', 'father']) {
    const r = family(40000, 40000, [], { children: [{ id: 1, birth: '2015-01', claimed }] });
    assert.ok(r.children[0][claimed]);
    assert.equal(scenario(r, 'current').chosen, true);
    assert.equal(scenario(r, 'current').extra, 0);
  }
});

test('splits that depend on the rank interpretation are flagged, independent ones preferred', () => {
  // Father has no taxable income: the mother claims everything, which is independent.
  assert.deepEqual(family(40000, 0, [2012, 2015, 2018]).flags, [FLAGS.NO_TAX]);
  // Payroll claims that are already best but leave a gap (mother only the younger child): kept, and flagged.
  const claims = [{ id: 1, birth: '2015-01', claimed: 'father' }, { id: 2, birth: '2018-01', claimed: 'mother' }];
  const kept = family(9000, 9000, [], { children: claims });
  assert.equal(kept.noChange, true);
  assert.ok(kept.flags.includes(FLAGS.RANK_INTERPRETATION));
  assert.equal(kept.alternativeRankTotal, 0);
  // Vector G reaches the optimum with an independent split, so no flag.
  const g = family(18000, 18000, [2012, 2015, 2018]);
  assert.ok(!g.flags.includes(FLAGS.RANK_INTERPRETATION));
  assert.equal(g.alternativeRankTotal, null);
});

test('current claims: children nobody claimed count as unused', () => {
  const r = family(30000, 60000, [], { children: [{ id: 1, birth: '2015-01', claimed: 'none' }, { id: 2, birth: '2018-01', claimed: 'mother' }] });
  near(scenario(r, 'current').total, 2803.63 + personTax(person(60000), [], 2026).tax, 0.001);
});

/* ---------- Exact comparison on small grids ---------- */

/** Independent of the module: tries every split, with the parameters straight from the table. */
function bruteForce({ year, mother, father, children }, orders = [children]) {
  const P = PARAMS[year];
  const tax = (who, allowance) => {
    const g = P.general;
    const general = Math.round((g.basic + (who.gross <= g.limit ? g.constant - g.factor * who.gross : 0)) * 100) / 100;
    const net = Math.max(0, who.gross - who.contributions - general - allowance);
    const b = P.scale.findLast((x) => x.from < net) ?? P.scale[0];
    return b.tax + ((net - b.from) * b.rate) / 100;
  };
  const amount = (rank, special) => (special ? P.child.specialCare : P.child.base) + (rank < 5 ? P.child.increments[rank] : P.child.increments[4] + (rank - 4) * P.child.furtherStep);
  let min = Infinity;
  for (const order of orders) {
    const walk = (k, rankM, rankF, a, b) => {
      if (k === order.length) {
        min = Math.min(min, tax(mother, Math.round(a * 100) / 100) + tax(father, Math.round(b * 100) / 100));
        return;
      }
      const total = order[k].to - (order[k].from ?? 1) + 1;
      for (let m = 0; m <= total; m += 1) {
        const f = total - m;
        walk(k + 1, rankM + (m > 0), rankF + (f > 0), a + (m && (amount(rankM, order[k].specialCare) * m) / 12), b + (f && (amount(rankF, order[k].specialCare) * f) / 12));
      }
    };
    walk(0, 0, 0, 0, 0);
  }
  return min;
}

const BIRTHS = [2008, 2010, 2012, 2014, 2016, 2018, 2020, 2022];

test('the search finds the same optimum as trying every split', () => {
  // [children, eligible months each]: small enough to enumerate
  for (const [n, months] of [[1, 12], [2, 12], [3, 12], [4, 7], [5, 4], [6, 3], [7, 2], [8, 2]]) {
    for (const [m, f] of [[47000, 48000], [18000, 18000], [26000, 29000], [120000, 130000], [90000, 38000], [14000, 31500]]) {
      const input = { year: 2026, mother: person(m), father: person(f), children: BIRTHS.slice(0, n).map((y, id) => ({ id, birth: `${y}-01`, from: 1, to: months, specialCare: id === 1 && m > 80000 })) };
      const r = optimise(input);
      near(r.optimum, bruteForce(input), 0.035, `${n} children, ${m}/${f}`);
      assert.ok(r.total < r.optimum + 1.02);
    }
  }
});

test('six to eight children, full year: never worse than any comparison', () => {
  for (const [m, f] of [[47000, 48000], [120000, 130000], [85139, 73174], [30000, 200000]]) {
    for (const n of [6, 8]) {
      const r = family(m, f, BIRTHS.slice(0, n));
      for (const s of r.scenarios) assert.ok(r.optimum <= s.total + 0.03, `${s.id} ${m}/${f}`);
    }
  }
});

test('children born in the same month: best order, independent of the order of entry', () => {
  const twins = [{ id: 'a', birth: '2015-05', specialCare: true }, { id: 'b', birth: '2015-05', from: 3, to: 9 }, { id: 'c', birth: '2018-01' }];
  const results = [[0, 1, 2], [1, 0, 2], [2, 1, 0]].map((order) => family(26000, 27000, [], { children: order.map((i) => twins[i]) }));
  for (const r of results) {
    assert.equal(r.optimum, results[0].optimum);
    assert.equal(r.total, results[0].total);
    assert.deepEqual(r.children.map((c) => [c.id, c.mother, c.father]).sort(), results[0].children.map((c) => [c.id, c.mother, c.father]).sort());
  }
  const full = twins.map((c) => ({ from: 1, to: 12, ...c }));
  const input = { year: 2026, mother: person(26000), father: person(27000) };
  near(results[0].optimum, bruteForce({ ...input, children: full }, [full, [full[1], full[0], full[2]]]), 0.035);
  assert.equal(childAllowance([kid(2015, 12), kid(2015, 1)], 2026), childAllowance([kid(2015, 1), kid(2015, 12)], 2026));

  // One claimant, twins with unequal months: the order changes the allowance, so the flag must be there …
  const unequal = [{ id: 1, birth: '2015-05', to: 2 }, { id: 2, birth: '2015-05' }];
  assert.ok(family(60000, 0, [], { children: unequal }).flags.includes(FLAGS.SAME_BIRTH_ORDER));
  // … and with equal months it does not.
  assert.ok(!family(60000, 0, [2015, 2015]).flags.includes(FLAGS.SAME_BIRTH_ORDER));
});

test('payroll claims within 1 € of the optimum are kept, for any number of children', () => {
  for (const n of [1, 3, 6, 8]) {
    for (const claimed of ['mother', 'father']) {
      // The parent who claims everything has all the income.
      const incomes = claimed === 'mother' ? [250000, 0] : [0, 250000];
      const r = family(...incomes, [], { children: BIRTHS.slice(0, n).map((y, id) => ({ id, birth: `${y}-01`, claimed })) });
      assert.equal(r.noChange, true, `${n} ${claimed}`);
      assert.ok(r.children.every((c) => c[claimed]?.months === 12));
    }
    // No tax either way: whatever was claimed stays.
    const mixed = family(9000, 9000, [], { children: BIRTHS.slice(0, n).map((y, id) => ({ id, birth: `${y}-01`, claimed: id % 2 ? 'mother' : 'father' })) });
    assert.equal(mixed.noChange, true);
    assert.ok(mixed.children.every((c) => c[c.claimed]?.months === 12));
  }
  // Nobody claimed anything: there is something to file, even when the best split is simple.
  const none = family(30000, 60000, [], { children: [{ id: 1, birth: '2015-01', claimed: 'none' }] });
  assert.equal(none.noChange, false);
  // Claims that cost more than 1 €.
  assert.equal(family(30000, 60000, [], { children: [{ id: 1, birth: '2015-01', claimed: 'mother' }] }).noChange, false);
});

test('a child that counts only from October to December stays inside those months', () => {
  const r = family(47000, 48000, [], { children: [{ id: 1, birth: '2007-02', from: 10, to: 12 }, { id: 2, birth: '2015-01' }, { id: 3, birth: '2018-01' }] });
  const [oldest] = r.children;
  assert.deepEqual([oldest.from, oldest.to, oldest.eligible], [10, 12, 3]);
  const ranges = [oldest.mother, oldest.father].filter(Boolean);
  assert.equal(Math.min(...ranges.map((x) => x.from)), 10);
  assert.equal(Math.max(...ranges.map((x) => x.to)), 12);
});

test('parameters equal the machine-readable block of the specification', () => {
  const text = readFileSync(new URL('../docs/zakonodaja/dohodnina.md', import.meta.url), 'utf8');
  const spec = JSON.parse(/```json\r?\n([\s\S]*?)```/.exec(text)[1]);
  for (const y of TAX_YEARS) {
    const p = PARAMS[y];
    const q = spec[y];
    assert.deepEqual(p.scale.map((b) => [b.from, b.tax, b.rate]), q.lestvica.map((b) => [b.nad, b.davek, Math.round(b.stopnja * 100)]));
    assert.deepEqual(p.general, { basic: q.splosna.osnovna, limit: q.splosna.prag, constant: q.splosna.konstanta, factor: q.splosna.faktor });
    assert.deepEqual(p.child, { base: q.otrok.osnova, specialCare: q.otrok.posebnaNega, increments: q.otrok.povecanje, furtherStep: q.otrok.vsakNaslednji });
    assert.equal(p.youth, q.mladi);
  }
});

test('the unused difference is reported only when it is better', () => {
  const r = optimise({ year: 2026, mother: person(13938), father: person(31554), children: [2016, 2018, 2020, 2022].map((y, id) => ({ id, birth: `${y}-01` })) });
  assert.ok(r.flags.includes(FLAGS.DIFFERENCE_BETTER));
  assert.ok(r.difference.saving >= 1);
});

/* ---------- From the form to the calculation ---------- */

const row = (code, income, contributions, prepayment = 0) => ({ code, income, contributions, prepayment, costs: null });

test('confirmed statement rows are grouped by code; unknown codes are left out', () => {
  const s = statementFromRows([row('1101', 34709.94, 8055.92, 3318.27), row('1109', 100.10, null), row('1103', 1481.88, 0), row('1111', 1000, 231), row('1112', 638.86, 0), row('5400', 999, 0)]);
  assert.deepEqual([s.regular.income, s.regular.contributions, s.regular.prepayment], [34810.04, 8055.92, 3318.27]);
  assert.deepEqual([s.vacation.income, s.bonus.income, s.winter.income], [1481.88, 1000, 638.86]);
  assert.equal(groupOfCode('5400'), null);

  const first = addStatement(initialState().mother, s);
  assert.deepEqual([first.mode, first.statements.length], ['detailed', 1]);
  assert.equal(addStatement(first, statementFromRows([row('1108', 5000, 1105)])).statements.length, 2);
});

test('nothing is computed from half-filled data', () => {
  const state = initialState();
  assert.equal(isStarted(state), false);
  assert.equal(readState(state).input, null);
  state.mother.quick = { gross: 30000, contributions: 6930, prepayment: null };
  state.father.quick = { gross: 0, contributions: null, prepayment: null };
  assert.deepEqual(readState(state).missing, ['mesec in leto rojstva: 1. otrok']);
  Object.assign(state.children[0], { birthMonth: '05', birthYear: '2018' });
  const ready = readState(state);
  assert.deepEqual(ready.missing, []);
  assert.equal(optimise(ready.input).total, 2803.63);
  assert.equal(optimise(ready.input).mother.balance, null);
  assert.equal(optimise(ready.input).father.balance, 0);
  state.mother.quick.contributions = 40000;
  assert.equal(readState(state).input, null);
  state.father.mode = 'detailed';
  assert.ok(readState(state).missing.some((m) => m.startsWith('Oče: ')));
});

test('month ranges in words', () => {
  assert.equal(rangeText({ from: 1, to: 12, months: 12 }), 'vseh 12 mesecev');
  assert.match(rangeText({ from: 5, to: 12, months: 8 }), /^od maja do decembra \(8.mesecev\)$/);
  assert.equal(rangeText({ from: 12, to: 12, months: 1 }), 'decembra (1 mesec)');
});

const readyState = () => {
  const state = initialState();
  state.mother.quick = { gross: 40000, contributions: 9240, prepayment: 5000, costs: 100 };
  state.father.quick = { gross: 30000, contributions: 6930, prepayment: 3000, costs: null };
  Object.assign(state.children[0], { birthMonth: '05', birthYear: '2026' });
  return state;
};

test('quick and detailed entry of the same data give the same result', () => {
  const quick = readyState();
  const detailed = readyState();
  for (const who of ['mother', 'father']) {
    const { gross, ...rest } = detailed[who].quick;
    detailed[who].mode = 'detailed';
    detailed[who].statements = [{ ...newStatement(), regular: { income: gross, ...rest } }];
  }
  const [a, b] = [quick, detailed].map((s) => readState(s));
  assert.deepEqual([a.missing, b.missing], [[], []]);
  assert.deepEqual(a.input.mother, b.input.mother);
  assert.deepEqual(optimise({ ...a.input, children: [] }), optimise({ ...b.input, children: [] }));
  assert.equal(optimise(a.input).total, optimise(b.input).total);
});

test('changed months hold only for the year they were entered for', () => {
  const state = readyState();
  const [child] = state.children;
  child.ranges = { 2026: { from: 6, to: 8 } };
  assert.deepEqual(childRange(child, 2026), { from: 6, to: 8 });
  assert.deepEqual(childRange(child, 2027), { from: 1, to: 12 });
  assert.equal(childRange(child, 2025), null);
  assert.equal(optimise(readState({ ...state, year: 2027 }).input).children[0].eligible, 12);
  child.ranges = { 2026: { from: 9, to: 6 } };
  assert.equal(readState(state).input, null);
});

test('adult children count only after confirmation, in that year', () => {
  const state = readyState();
  const [child] = state.children;
  child.birthYear = '2008'; // turns 18 in 2026: still counts in full
  assert.equal(readState(state).input.children.length, 1);
  child.birthYear = '2007';
  assert.equal(readState(state).input.children.length, 0);
  assert.deepEqual(readState(state).leftOut, [child]);
  child.confirmed = { 2026: true };
  assert.equal(readState(state).input.children.length, 1);
  assert.equal(readState({ ...state, year: 2027 }).input.children.length, 0);
});

test('the same statement twice is recognised', () => {
  const rows = [row('1101', 20000, 4620, 1500), row('1107', 300, 0)];
  const parent = addStatement(initialState().mother, statementFromRows(rows));
  assert.equal(parent.statements[0].regular.income, 20300);
  assert.equal(isDuplicate(parent, statementFromRows(rows)), true);
  assert.equal(isDuplicate(parent, statementFromRows([row('1101', 20000, 4620, 1500)])), false);
  assert.equal(isDuplicate(initialState().mother, newStatement()), false);
});

test('unreadable text in any field, also an optional one, stops the calculation', () => {
  for (const spoil of [(s) => { s.mother.quick.prepayment = 'abc'; }, (s) => { s.father.quick.costs = '-5'; }, (s) => { s.mother.other = '1,2,3'; },
    (s) => { s.mother.mode = 'detailed'; s.mother.statements[0].regular = { income: 1000, contributions: 200, prepayment: 'x', costs: null }; }]) {
    const state = readyState();
    assert.ok(readState(state).input);
    spoil(state);
    const r = readState(state);
    assert.equal(r.input, null);
    assert.ok(r.missing.some((m) => m.includes('neberljiv')));
  }
});

test('headline: which two scenarios are compared', () => {
  const e = headlineContent(family(30000, 60000, [2015, 2018]));
  near(e.amount, 437.71, 0.03);
  assert.match(e.compared, /uveljavlja mati/);
  assert.match(e.split, /nič dodatnega/);
  const f = headlineContent(family(47000, 48000, [2012, 2015, 2018]));
  near(f.amount, 193.74, 0.03);
  assert.match(f.split, /delitev mesecev: 139,9/);
  assert.equal(headlineContent(family(9000, 9000, [2015])).amount, undefined);

  const claimed = (who) => headlineContent(family(30000, 60000, [], { children: [{ id: 1, birth: '2015-01', claimed: who }] }));
  assert.equal(claimed('father').amount, undefined);
  assert.match(claimed('mother').label, /kot zdaj/);
  near(claimed('mother').amount, 209.72, 0.03);
  assert.match(claimed('none').label, /ne uveljavlja nihče/);
});

/* ---------- Inputs stay in place while the user types ---------- */

/** Just enough of the DOM to mount the page. */
class FakeNode {
  constructor(tag) { Object.assign(this, { tag, children: [], attributes: {}, dataset: {}, listeners: {}, value: '', textContent: '', style: { setProperty() {} }, classList: { add() {}, remove() {}, toggle() {} } }); }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children = nodes; }
  setAttribute(k, v) { this.attributes[k] = v; if (k === 'id') this.id = v; }
  removeAttribute(k) { delete this.attributes[k]; }
  querySelector() { return null; }
  addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); }
  fire(type) { (this.listeners[type] ?? []).forEach((fn) => fn({ target: this })); }
  all(tags) { return this.children.flatMap((c) => (c instanceof FakeNode ? [...(tags.includes(c.tag) ? [c] : []), ...c.all(tags)] : [])); }
}

test('typing, leaving a field and choosing from a list never re-create an input', async () => {
  globalThis.Node = FakeNode;
  globalThis.document = { createElement: (t) => new FakeNode(t), createElementNS: (_, t) => new FakeNode(t), getElementById: () => null };
  const { mount } = await import('../js/features/dohodnina/view.js');
  const root = new FakeNode('main');
  const unmount = mount(root);
  try {
    const controls = () => root.all(['input', 'select']);
    const typeEverywhere = () => {
      const before = controls();
      const amounts = before.filter((n) => n.attributes.inputmode === 'decimal');
      assert.ok(amounts.length >= 8);
      for (const input of amounts) {
        input.value = '100';
        input.fire('input');
        input.fire('blur');
        const now = controls();
        assert.deepEqual(before.map((n) => now.indexOf(n)), before.map((_, i) => i), 'same nodes in the same Tab order');
      }
    };
    typeEverywhere();
    const detailed = controls().filter((n) => n.value === 'detailed');
    assert.equal(detailed.length, 2);
    detailed[0].fire('change');
    typeEverywhere();
    const selects = root.all(['select']);
    for (const [i, value] of [[0, '03'], [1, '2015']]) {
      selects[i].value = value;
      selects[i].fire('change');
      const now = controls();
      assert.ok(selects.every((n) => now.includes(n)));
    }
  } finally {
    unmount();
    delete globalThis.Node;
    delete globalThis.document;
  }
});

/* ---------- Statement review ---------- */

test('read fixtures can be confirmed without typing and give the expected sums', () => {
  const expected = JSON.parse(readFileSync(new URL('./fixtures/statements/expected.json', import.meta.url), 'utf8'));
  for (const [name, { rows, totals }] of Object.entries(expected)) {
    for (const confidence of ['high', 'low']) {
      const reviewed = reviewRows(rows.map((r) => ({ label: '', confidence, ...r })), totals);
      assert.ok(reviewed.every((r) => r.income !== null), name);
      const s = statementFromRows(reviewed);
      const total = (key) => ['regular', 'vacation', 'bonus', 'winter'].reduce((sum, g) => sum + (s[g][key] ?? 0), 0);
      for (const key of ['income', 'contributions', 'prepayment']) near(total(key), totals[key], 0.001, `${name} ${key}`);
    }
  }
});

test('an amount that was not read still needs the user', () => {
  const base = { label: '', exempt: null, costs: null, contributions: null, prepayment: null };
  const totals = { income: 1000, contributions: null, prepayment: null };
  const review = (extra, t = totals) => reviewRows([{ ...base, code: '1101', income: 600, confidence: 'high' }, { ...base, code: '1109', income: null, ...extra }], t)[1];
  assert.equal(review({ confidence: 'low' }).income, null);
  assert.equal(review({ confidence: 'high', contributions: 92.4 }).income, null);
  assert.equal(review({ confidence: 'low' }, { ...totals, income: 600 }).income, 0);
  assert.equal(review({ confidence: 'low', exempt: 400 }).outsideBase, true);
  assert.ok(!('exempt' in review({ confidence: 'high' })));
});
