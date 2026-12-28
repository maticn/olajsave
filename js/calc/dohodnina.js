/**
 * Annual income tax of two parents and the best split of the child allowance between them.
 * Pure functions, no DOM and no clock. Specification: docs/zakonodaja/dohodnina.md, chapter 10.
 *
 * Amounts go in and out in euros. Inside, they are whole cents, and tax is kept in hundredths of
 * a cent, so that comparisons between splits are exact.
 */
import { PARAMS } from './dohodnina-params.js';

const cents = (euros) => Math.round((euros ?? 0) * 100);
const euros = (c) => c / 100;
const sum = (list, pick = (x) => x) => list.reduce((s, x) => s + pick(x), 0);
const sumMoney = (list) => euros(sum(list, cents));

export const MAX_CHILDREN = 8;
/** Solutions within this distance (euros) of the lowest tax count as equally good; the simplest one wins. */
export const TOLERANCE = 1;

/* ---------- Tax of one person ---------- */

const paramCache = new Map();
/** Parameters of one year in cents. */
function paramsInCents(year) {
  if (!paramCache.has(year)) {
    const p = PARAMS[year];
    if (!p) throw new RangeError(`No tax parameters for ${year}`);
    paramCache.set(year, {
      scale: p.scale.map((b) => ({ from: cents(b.from), tax: cents(b.tax), rate: b.rate })),
      general: { basic: cents(p.general.basic), limit: cents(p.general.limit), constant: cents(p.general.constant), factor: Math.round(p.general.factor * 1e5) },
      child: { base: cents(p.child.base), specialCare: cents(p.child.specialCare), increments: p.child.increments.map(cents), furtherStep: cents(p.child.furtherStep) },
    });
  }
  return paramCache.get(year);
}

/** Exact tax in 1/100 cent (cents × whole per cent). */
function taxUnits(netCents, p) {
  let bracket = p.scale[0];
  for (const b of p.scale) if (b.from < netCents) bracket = b;
  return bracket.tax * 100 + (netCents - bracket.from) * bracket.rate;
}

/** Tax in cents as printed by FURS: net base × average rate rounded to 4 decimals. Display only. */
function displayTaxCents(netCents, p) {
  if (netCents <= 0) return 0;
  const averageRate = Math.round((taxUnits(netCents, p) * 1e4) / netCents);
  return Math.round((netCents * averageRate) / 1e6);
}

function generalCents(grossCents, p) {
  const g = p.general;
  return g.basic + (grossCents <= g.limit ? g.constant - Math.round((grossCents * g.factor) / 1e5) : 0);
}

/** Yearly allowance in cents for a child of the given rank (0 = first). */
function yearlyChildCents(rank, specialCare, p) {
  const inc = p.child.increments;
  const last = inc.length - 1;
  return (specialCare ? p.child.specialCare : p.child.base) + (rank <= last ? inc[rank] : inc[last] + (rank - last) * p.child.furtherStep);
}

/** Tax on a net base. `display` follows the rounding of the official calculation. */
export function scaleTax(net, year, { display = false } = {}) {
  const p = paramsInCents(year);
  const c = Math.max(0, cents(net));
  return display ? euros(displayTaxCents(c, p)) : taxUnits(c, p) / 1e4;
}

/** General allowance for a yearly gross taxable income. */
export const generalAllowance = (gross, year) => euros(generalCents(cents(gross), paramsInCents(year)));

/** Allowance for taxpayers up to 29, by full months of employment. */
export const youthAllowance = (months, year) => euros(Math.round((cents(PARAMS[year].youth) * months) / 12));

const byBirth = (a, b) => (a.birth < b.birth ? -1 : a.birth > b.birth ? 1 : 0);

/**
 * Child allowance of one claimant. Rank counts only the children this person claims for at least
 * one month and holds for the whole year. Children born in the same month have no official order;
 * the one claimed for more months gets the higher rank, which is the better of the possible orders.
 * @param {{birth: string, specialCare?: boolean, months: number}[]} children birth as "YYYY-MM"
 */
export function childAllowance(children, year) {
  const p = paramsInCents(year);
  const claimed = children.filter((c) => c.months > 0).sort((a, b) => byBirth(a, b) || a.months - b.months);
  return euros(Math.round(sum(claimed.map((c, i) => yearlyChildCents(i, c.specialCare, p) * c.months)) / 12));
}

/**
 * Exempt payments: which part of holiday pay, performance bonus and winter bonus is taxed.
 * Contributions are recognised in proportion to the taxed part.
 * @param {{vacation?: object, bonus?: object, winter?: object}} groups each { income, contributions }
 */
export function taxablePart({ vacation = {}, bonus = {}, winter = {} }, year) {
  const { averageWage, winterSeparate, halfMinimumWage, final } = PARAMS[year].exempt;
  const limit = cents(averageWage);
  const winterCents = cents(winter.income);
  // 2025: the winter bonus has its own limit and only the excess joins the performance bonus.
  const counted = cents(bonus.income) + (winterSeparate === null ? winterCents : Math.max(0, winterCents - cents(winterSeparate)));
  const part = (total, countedTotal, contributions) => {
    const taxable = Math.max(0, countedTotal - limit);
    return {
      income: euros(total), taxable: euros(taxable), limit: averageWage,
      contributions: euros(taxable > 0 ? Math.round((cents(contributions) * taxable) / countedTotal) : 0),
      // The final average wage can still move the result only when the amount is near or above the limit.
      sensitive: !final && countedTotal > limit * 0.9,
    };
  };
  const vacationCents = cents(vacation.income);
  return {
    vacation: part(vacationCents, vacationCents, vacation.contributions),
    bonus: part(cents(bonus.income) + winterCents, counted, sumMoney([bonus.contributions, winter.contributions])),
    /** The excess is exempt only if it meets the conditions for a performance bonus, which we cannot check. */
    winterAboveRight: winterCents > cents(halfMinimumWage),
  };
}

/**
 * Adds up a person's yearly statements into the figures needed for the tax.
 * @param {{regular?: object, vacation?: object, bonus?: object, winter?: object}[]} statements
 *   every group: { income, contributions, prepayment, costs }, missing values count as 0
 */
export function incomeFromStatements(statements, year) {
  const group = (name) => Object.fromEntries(['income', 'contributions', 'prepayment', 'costs']
    .map((k) => [k, sumMoney(statements.map((s) => s[name]?.[k]))]));
  const g = { regular: group('regular'), vacation: group('vacation'), bonus: group('bonus'), winter: group('winter') };
  const parts = taxablePart(g, year);
  return {
    gross: sumMoney([g.regular.income, parts.vacation.taxable, parts.bonus.taxable]),
    contributions: sumMoney([g.regular.contributions, parts.vacation.contributions, parts.bonus.contributions]),
    costs: g.regular.costs,
    prepayment: sumMoney(Object.values(g).map((x) => x.prepayment)),
    groups: g, parts,
  };
}

function prepare(person, year) {
  const p = paramsInCents(year);
  const gross = cents(person.gross);
  const base = gross - cents(person.contributions) - cents(person.costs);
  const general = generalCents(gross, p);
  const other = cents(person.otherAllowances);
  return { p, gross, base, general, other, free: base - general - other };
}
const unitsAt = (pre, allowanceCents) => taxUnits(Math.max(0, pre.free - allowanceCents), pre.p);

/** All steps of one person's yearly tax for a given child allowance. */
function report(person, pre, allowanceCents) {
  const net = Math.max(0, pre.free - allowanceCents);
  const tax = displayTaxCents(net, pre.p);
  const hasPrepayment = person.prepayment !== null && person.prepayment !== undefined;
  return {
    gross: euros(pre.gross), contributions: person.contributions ?? 0, costs: person.costs ?? 0, base: euros(pre.base),
    general: euros(pre.general), other: euros(pre.other), child: euros(allowanceCents), net: euros(net),
    tax: euros(tax), taxWithoutChildren: euros(displayTaxCents(Math.max(0, pre.free), pre.p)),
    unusedChild: euros(Math.max(0, allowanceCents - Math.max(0, pre.free))),
    /** > 0 additional payment, < 0 refund, null when the prepayment is unknown */
    balance: hasPrepayment ? euros(tax - cents(person.prepayment)) : null,
  };
}

/**
 * Yearly tax of one person.
 * @param {{gross: number, contributions?: number, costs?: number, otherAllowances?: number, prepayment?: number|null}} person
 *   gross holds taxable income only
 * @param {{birth: string, specialCare?: boolean, months: number}[]} children claimed by this person
 */
export const personTax = (person, children, year) => report(person, prepare(person, year), cents(childAllowance(children, year)));

/* ---------- Children ---------- */

/** Months of the tax year in which a child can count at all: from the month of birth, or the whole year. */
export function eligibility(birth, year) {
  const birthYear = Number(birth.slice(0, 4));
  if (birthYear > year) return { from: 1, to: 12, months: 0 };
  const from = birthYear === year ? Number(birth.slice(5, 7)) : 1;
  return { from, to: 12, months: 13 - from };
}

/* ---------- Search ---------- */

const better = (a, b) => {
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) return a[i] < b[i];
  return false;
};

/** The search stops when no other split can be better by more than this (1/100 cent, so 2 cents). */
const PRECISION = 200;
/** A bound may be off by the rounding of two allowances to whole cents. */
const ROUNDING = 100;

/**
 * Finds the lowest total tax and the simplest split within TOLERANCE of it.
 *
 * First it is decided for each child who claims it: the mother, the father or both. That fixes all ranks,
 * so both sums of allowances are linear in the months of the shared children, and the tax is a convex
 * function of the sums. If parts of a month were possible, the lowest tax of such a "pattern" would be
 * easy to find; it is a true lower bound for whole months. Patterns, and months within a pattern, are
 * searched only while their bound is lower than the best split found so far.
 *
 * A split is "independent" when everyone who claims a child also claims all older ones; the rank of a child
 * is then the same whether only the claimant's children or all children of the family count.
 * Simplest = independent, then fewest shared children, then fewest claimants, then lowest tax.
 * @param {object[]} children oldest first; `fixed.m` ties a child to a number of the mother's months
 * @returns {{min: number, m: number[]}} tax in 1/100 cent, months of the mother
 */
function search(children, mother, father, year) {
  const p = paramsInCents(year);
  const n = children.length;
  const yearly = children.map((c) => children.map((_, rank) => yearlyChildCents(rank, c.specialCare, p)));
  const breaks = p.scale.map((b) => b.from);
  // a and b are allowances in 1/12 cent, as whole months give them.
  const relaxed = (a, b) => taxUnits(Math.max(0, mother.free - a / 12), p) + taxUnits(Math.max(0, father.free - b / 12), p);
  const exact = (a, b) => unitsAt(mother, Math.round(a / 12)) + unitsAt(father, Math.round(b / 12));

  /**
   * Lower bound when shared[from …] may still be divided freely; a and b already hold their minimum for the
   * mother and maximum for the father. Months move to the mother in the order in which she gains most.
   */
  const lowerBound = (shared, from, a, b) => {
    let best = relaxed(a, b);
    for (let i = from; i < shared.length; i += 1) {
      const { gainM, lossF, spare } = shared[i];
      const stepA = gainM * spare;
      const stepB = lossF * spare;
      let here = Infinity;
      for (const edge of breaks) {
        // Points inside this step where either parent crosses into another bracket.
        const x = ((mother.free - edge) * 12 - a) / stepA;
        const y = (b - (father.free - edge) * 12) / stepB;
        if (x > 0 && x < 1) here = Math.min(here, relaxed(a + x * stepA, b - x * stepB));
        if (y > 0 && y < 1) here = Math.min(here, relaxed(a + y * stepA, b - y * stepB));
      }
      a += stepA;
      b -= stepB;
      here = Math.min(here, relaxed(a, b));
      if (here > best) break; // convex: it only gets worse from here on
      best = here;
    }
    return best - ROUNDING;
  };

  const patterns = [];
  const build = (k, choice, rankM, rankF, dependent, a, b, shared) => {
    if (k === n) {
      const ordered = [...shared].sort((x, y) => y.gainM * x.lossF - x.gainM * y.lossF);
      patterns.push({ choice, a, b, shared: ordered, bound: lowerBound(ordered, 0, a, b), key: [Number(dependent), shared.length, (rankM > 0) + (rankF > 0)] });
      return;
    }
    const { months, fixed } = children[k];
    const [gainM, lossF] = [yearly[k][rankM], yearly[k][rankF]];
    if (!fixed || fixed.m === months) build(k + 1, [...choice, months], rankM + 1, rankF, dependent || rankM < k, a + gainM * months, b, shared);
    if (!fixed || fixed.m === 0) build(k + 1, [...choice, 0], rankM, rankF + 1, dependent || rankF < k, a, b + lossF * months, shared);
    if (!fixed && months > 1) {
      build(k + 1, [...choice, 1], rankM + 1, rankF + 1, dependent || rankM < k || rankF < k, a + gainM, b + lossF * (months - 1),
        [...shared, { k, gainM, lossF, spare: months - 2 }]);
    }
  };
  build(0, [], 0, 0, false, 0, 0, []);

  /** Best whole-month split of one pattern, or null when none is below `limit`. */
  const solve = ({ choice, a, b, shared, bound }, limit) => {
    let best = limit;
    let found = null;
    const extra = new Array(shared.length).fill(0);
    const visit = (i, a1, b1) => {
      if (i === shared.length) {
        const tax = exact(a1, b1);
        if (tax < best) {
          best = tax;
          found = [...extra];
        }
        return;
      }
      const { gainM, lossF, spare } = shared[i];
      const options = [];
      for (let x = 0; x <= spare; x += 1) options.push([lowerBound(shared, i + 1, a1 + x * gainM, b1 - x * lossF), x]);
      options.sort((x, y) => x[0] - y[0]);
      for (const [optionBound, x] of options) {
        if (optionBound >= best - PRECISION || best <= bound + PRECISION) return;
        extra[i] = x;
        visit(i + 1, a1 + x * gainM, b1 - x * lossF);
      }
    };
    visit(0, a, b);
    if (!found) return null;
    const m = [...choice];
    shared.forEach(({ k }, i) => { m[k] += found[i]; });
    return { min: best, m };
  };

  let optimum = { min: Infinity, m: [] };
  for (const pattern of [...patterns].sort((x, y) => x.bound - y.bound)) {
    if (pattern.bound >= optimum.min - PRECISION) break;
    optimum = solve(pattern, optimum.min) ?? optimum;
  }
  // The simplest kind of pattern that comes within the tolerance.
  const limit = optimum.min + TOLERANCE * 1e4;
  let simplest = null;
  let level = null;
  for (const pattern of patterns.filter((x) => x.bound < limit).sort((x, y) => (better(x.key, y.key) ? -1 : better(y.key, x.key) ? 1 : 0))) {
    if (simplest && better(level, pattern.key)) break;
    const found = solve(pattern, simplest?.min ?? limit);
    if (found) {
      simplest = found;
      level = pattern.key;
    }
  }
  return { min: optimum.min, m: (simplest ?? optimum).m };
}

/**
 * Children oldest first, in every order that is possible for those born in the same month.
 * `keyOf` tells interchangeable children apart, so that equivalent orders are not repeated.
 */
function birthOrders(children, keyOf) {
  const sorted = [...children].sort((a, b) => byBirth(a, b) || (keyOf(a) < keyOf(b) ? -1 : keyOf(a) > keyOf(b) ? 1 : 0));
  const groups = [];
  for (const c of sorted) {
    if (groups.length && groups.at(-1)[0].birth === c.birth) groups.at(-1).push(c);
    else groups.push([c]);
  }
  const permutations = (list) => {
    if (list.length < 2) return [list];
    // More than four children in one month: only the two extreme orders, to keep the number sane.
    if (list.length > 4) return [list, [...list].reverse()];
    const seen = new Set();
    return list.flatMap((c, i) => {
      if (seen.has(keyOf(c))) return [];
      seen.add(keyOf(c));
      return permutations(list.filter((_, j) => j !== i)).map((tail) => [c, ...tail]);
    });
  };
  return groups.map(permutations).reduce((acc, options) => acc.flatMap((head) => options.map((tail) => [...head, ...tail])), [[]]);
}

/* ---------- Family ---------- */

/** Codes in result.flags */
export const FLAGS = Object.freeze({
  /** the chosen split relies on counting only the claimant's own children */
  RANK_INTERPRETATION: 'rank-interpretation',
  /** children born in the same month: the tax depends on which one counts first; the better order is used */
  SAME_BIRTH_ORDER: 'same-birth-order',
  /** "razlika do celotne višine" would be better still; estimate, see result.difference */
  DIFFERENCE_BETTER: 'difference-better',
  /** at least one parent has no tax even without the child allowance */
  NO_TAX: 'no-tax',
});

/**
 * @typedef {{id: any, birth: string, from?: number|null, to?: number|null, specialCare?: boolean,
 *   claimed?: 'mother'|'father'|'none'|null}} Child
 *   from, to: calendar months in which the child counts, when not the default of eligibility();
 *   claimed: who had the allowance in payroll during the year
 *
 * Finds the split with the lowest total tax. A split that keeps what was claimed during the year is
 * preferred whenever it is within TOLERANCE of the lowest tax.
 * @param {{year: number, mother: object, father: object, children: Child[]}} input persons as in personTax
 * @returns {{
 *   year: number, total: number, optimum: number, totalWithoutChildren: number,
 *   mother: object, father: object,
 *   children: {id, birth, specialCare, claimed, from: number, to: number, eligible: number, mother: Range|null, father: Range|null}[],
 *   scenarios: {id: string, total: number, extra: number, motherTax: number, fatherTax: number, chosen: boolean}[],
 *   difference: {claimant: string, amount: number, total: number, saving: number, better: boolean}|null,
 *   alternativeRankTotal: number|null, noChange: boolean, flags: string[]}}
 *   Range = { from, to, months } in calendar months, always inside the child's own from–to; children oldest first.
 *   scenarios[].extra: how much more tax than with the chosen split (never negative).
 *   noChange: the claims made during the year are complete and already (within TOLERANCE) the best.
 */
export function optimise({ year, mother, father, children }) {
  if (children.length > MAX_CHILDREN) throw new RangeError('Too many children');
  const p = paramsInCents(year);
  const persons = { mother: prepare(mother, year), father: prepare(father, year) };
  const claimedBy = (c) => c.claimed === 'mother' || c.claimed === 'father';

  const eligible = children.map((c) => {
    const auto = eligibility(c.birth, year);
    const from = Math.max(auto.from, c.from ?? auto.from);
    const to = Math.min(auto.to, c.to ?? auto.to);
    return { ...c, from, to, months: auto.months === 0 ? 0 : Math.max(0, to - from + 1) };
  }).filter((c) => c.months > 0);

  /** Best split over all possible birth orders. keepClaims: children claimed in payroll stay where they are. */
  const solve = (keepClaims) => {
    const list = keepClaims ? eligible.map((c) => (claimedBy(c) ? { ...c, fixed: { m: c.claimed === 'mother' ? c.months : 0 } } : c)) : eligible;
    const kind = (c) => `${Boolean(c.specialCare)} ${String(c.months).padStart(2, '0')} ${keepClaims && c.fixed ? c.fixed.m : ''}`;
    return birthOrders(list, kind).map((order) => ({ order, ...search(order, persons.mother, persons.father, year) }))
      .reduce((a, b) => (b.min < a.min ? b : a));
  };
  const free = solve(false);
  const kept = eligible.some(claimedBy) ? solve(true) : null;
  const keep = kept !== null && kept.min < free.min + TOLERANCE * 1e4;
  const best = keep ? kept : free;

  /* A split is a Map from the child's id to [months of the mother, months of the father]. */
  const orders = birthOrders(eligible, (c) => String(eligible.indexOf(c)));
  const allowanceCents = (order, split, side, familyRank) => {
    let rank = 0;
    let units = 0;
    order.forEach((c, k) => {
      const months = split.get(c.id)[side];
      if (months > 0) units += yearlyChildCents(familyRank ? k : rank++, c.specialCare, p) * months;
    });
    return Math.round(units / 12);
  };
  /** Taxes for a split, in the birth order that is best for the family. */
  const evaluate = (split, familyRank = false) => {
    let top = null;
    let worst = -Infinity;
    for (const order of orders) {
      const [a, b] = [allowanceCents(order, split, 0, familyRank), allowanceCents(order, split, 1, familyRank)];
      const units = unitsAt(persons.mother, a) + unitsAt(persons.father, b);
      worst = Math.max(worst, units);
      if (!top || units < top.units) top = { units, a, b };
    }
    const [m, f] = [report(mother, persons.mother, top.a), report(father, persons.father, top.b)];
    return { split, mother: m, father: f, total: sumMoney([m.tax, f.tax]), units: top.units, orderMatters: worst - top.units > 500 };
  };
  const splitOf = (months) => new Map(eligible.map((c, k) => [c.id, months(c, k)]));
  const chosen = evaluate(new Map(best.order.map((c, k) => [c.id, [best.m[k], c.months - best.m[k]]])));
  const list = best.order;

  /* Comparisons. Alternating: the better of "mother starts" and "father starts". */
  const toMother = (c) => [c.months, 0];
  const toFather = (c) => [0, c.months];
  const candidates = [];
  const add = (id, split) => candidates.push({ id, ...evaluate(split) });
  if (eligible.length && eligible.every((c) => c.claimed)) {
    add('current', splitOf((c) => (c.claimed === 'mother' ? toMother(c) : c.claimed === 'father' ? toFather(c) : [0, 0])));
  }
  add('all-mother', splitOf(toMother));
  add('all-father', splitOf(toFather));
  if (list.length > 1) {
    const position = new Map(list.map((c, k) => [c.id, k]));
    const alternating = [0, 1].map((start) => evaluate(splitOf((c) => (position.get(c.id) % 2 === start ? toMother(c) : toFather(c)))));
    candidates.push({ id: 'alternating', ...(alternating[1].total < alternating[0].total ? alternating[1] : alternating[0]) });
    if ([...chosen.split.values()].some(([m, f]) => m > 0 && f > 0)) {
      let whole = null;
      for (let bits = 0; bits < 2 ** list.length; bits += 1) {
        const r = evaluate(splitOf((c, k) => ((bits >> k) & 1 ? toMother(c) : toFather(c))));
        if (!whole || r.total < whole.total) whole = r;
      }
      candidates.push({ id: 'whole-children', ...whole });
    }
  }
  const same = (s) => [...s.split].every(([id, [m, f]]) => chosen.split.get(id)[0] === m && chosen.split.get(id)[1] === f);
  const scenarios = candidates.map((s) => ({
    id: s.id, total: s.total, extra: Math.max(0, euros(cents(s.total) - cents(chosen.total))),
    motherTax: s.mother.tax, fatherTax: s.father.tax, chosen: same(s),
  }));

  /* One parent claims everything, the other the unused difference (estimate, chapter 5). */
  const everything = evaluate(splitOf(toMother)).mother.child;
  const difference = [['mother', 'father'], ['father', 'mother']].map(([claimant, other]) => {
    const claimed = report({}, persons[claimant], cents(everything));
    const units = unitsAt(persons[claimant], cents(claimed.child)) + unitsAt(persons[other], cents(claimed.unusedChild));
    const second = report({}, persons[other], cents(claimed.unusedChild));
    const total = sumMoney([claimed.tax, second.tax]);
    return { claimant, amount: claimed.unusedChild, total, units, saving: euros(cents(chosen.total) - cents(total)) };
  }).filter((d) => d.amount > 0);
  const bestDifference = difference.sort((a, b) => a.units - b.units)[0] ?? null;
  const differenceBetter = bestDifference !== null && bestDifference.units < free.min && bestDifference.saving >= TOLERANCE;

  const dependent = [0, 1].some((side) => {
    const claims = list.map((c) => chosen.split.get(c.id)[side] > 0);
    return claims.includes(false) && claims.lastIndexOf(true) > claims.indexOf(false);
  });
  const range = (from, months) => (months > 0 ? { from, to: from + months - 1, months } : null);

  return {
    year, total: chosen.total, optimum: free.min / 1e4, mother: chosen.mother, father: chosen.father,
    totalWithoutChildren: sumMoney([chosen.mother.taxWithoutChildren, chosen.father.taxWithoutChildren]),
    children: list.map((c) => {
      const [m, f] = chosen.split.get(c.id);
      return {
        id: c.id, birth: c.birth, specialCare: Boolean(c.specialCare), claimed: c.claimed ?? null, from: c.from, to: c.to, eligible: c.months,
        mother: range(c.from, m), father: range(c.from + m, f),
      };
    }),
    scenarios,
    difference: bestDifference && { claimant: bestDifference.claimant, amount: bestDifference.amount, total: bestDifference.total, saving: bestDifference.saving, better: differenceBetter },
    alternativeRankTotal: dependent ? evaluate(chosen.split, true).total : null,
    noChange: keep && eligible.every(claimedBy),
    flags: [
      dependent && FLAGS.RANK_INTERPRETATION,
      chosen.orderMatters && FLAGS.SAME_BIRTH_ORDER,
      differenceBetter && FLAGS.DIFFERENCE_BETTER,
      (persons.mother.free <= 0 || persons.father.free <= 0) && FLAGS.NO_TAX,
    ].filter(Boolean),
  };
}
