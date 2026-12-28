/**
 * Dated parameters for the maternity benefit calculation. Amounts in euros.
 * Reasoning and sources: docs/zakonodaja/porodniska-zakon.md
 */
export const PARAMS = Object.freeze({
  /** ZSDP-1, art. 60(1): the application may be filed at most 60 days before the due date … */
  earliestDaysBefore: 60,
  /** … and no later than the start of the leave, 28 days before the due date (art. 21(2)). */
  latestDaysBefore: 28,
  /** Safe deadline advised by the social work centres. */
  safeDaysBefore: 30,
  /** Art. 18(1): the employer is told 30 days before the start of the leave, i.e. 28 + 30 days before the due date. */
  employerNoticeDaysBefore: 58,

  /** Average gross wage for 2025 (SURS, first release). Replace when SURS publishes 2026, expected in February 2027. */
  averageWage: 2536.03,
  /** ZSDP-1, art. 46(1): parental benefit is capped at 2.5 × average wage (6,340.08). Maternity benefit has no cap. */
  capFactor: 2.5,

  /**
   * Minimum monthly base (art. 43(3), 46(2)): basic minimum income grossed up for contributions and tax.
   * APPROXIMATION, no official gross figure was found: (507.43 + 39.36) / 0.769.
   * Basic minimum income 507.43 valid from 1 March 2026; next change expected on 1 March 2027.
   */
  minBase: 711.04,

  /** ZSDP-1, art. 19: maternity leave. */
  maternityDays: 105,
  /** ZSDP-1, art. 29: 160 own days + 100 transferable from the other parent. */
  parentalDaysOwn: 160,
  parentalDaysMax: 260,
  /** Average calendar days in a month; used only to compare filing months. */
  daysPerMonth: 30.4,

  /** Months whose totals differ by less than this over the whole leave are treated as equally good. Our choice, not law. */
  materialDifference: 50,
  /** Larger amounts are typing mistakes. */
  maxAmount: 1e7,
  /** A month with at least this many median salaries probably contains two of them. */
  doubleSalaryRatio: 1.8,

  /** Half of the 2026 minimum wage (1,481.88): winter bonus up to here is not part of the base (ZPZR, art. 5). Explanatory text only. */
  winterBonusExempt: 740.94,

  /** Approximate net benefit, tax year 2027 (Uradni list RS, 2623/26). */
  net: Object.freeze({
    year: 2027,
    /** Employee contributions: 15.50 + 6.36 + 1.00 + 0.10 + 0.14 %. */
    contributionRate: 0.231,
    /** Compulsory health contribution per month, valid from 1 March 2026. */
    healthContribution: 39.36,
    /** General allowance per month (5,897.54 per year). */
    monthlyAllowance: 491.46,
    /** Annual tax scale; divided by 12 in the calculation. */
    annualBrackets: Object.freeze([
      { upTo: 10326.59, rate: 0.16 },
      { upTo: 30372.32, rate: 0.26 },
      { upTo: 60744.64, rate: 0.33 },
      { upTo: 87472.28, rate: 0.39 },
      { upTo: Infinity, rate: 0.5 },
    ]),
  }),
});
