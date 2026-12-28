/**
 * Annual income tax parameters per tax year. Amounts in euros.
 * Reasoning, sources and check calculations: docs/zakonodaja/dohodnina.md (chapters 1 and 7.2).
 *
 * scale            ZDoh-2, art. 122: { from, tax (at the lower bound), rate (whole per cent) }
 * general          art. 111: basic amount; up to `limit` of gross income add constant − 1.17259 × gross
 * child            art. 114: base, base for special care, increment by rank (1st–5th), further step per child
 * youth            art. 113(6): up to and including the year of the 29th birthday, employment income only
 * exempt           art. 44: average monthly wage of the tax year is the limit for holiday pay (1103) and,
 *                  separately, for the performance bonus (1111) together with the winter bonus (1112).
 *                  winterSeparate: only in 2025 the winter bonus was exempt outside that limit, up to
 *                  half of the minimum wage; the excess counts as a performance bonus.
 *                  halfMinimumWage: a winter bonus above it is exempt only as a performance bonus.
 *                  final: false = the statistical figure for the whole year is not officially confirmed yet.
 */
const year = (y) => Object.freeze(y);

export const PARAMS = Object.freeze({
  // FURS, "Lestvica za leto 2025" (Uradni list RS, 108/24); FURS, "Odmera dohodnine za leto 2025".
  2025: year({
    scale: [
      { from: 0, tax: 0, rate: 16 }, { from: 9210.26, tax: 1473.64, rate: 26 }, { from: 27089, tax: 6122.11, rate: 33 },
      { from: 54178, tax: 15061.48, rate: 39 }, { from: 78016.32, tax: 24358.43, rate: 50 },
    ],
    general: { basic: 5260, limit: 16832, constant: 19736.99, factor: 1.17259 },
    child: { base: 2838.30, specialCare: 10285.40, increments: [0, 247.22, 2308.09, 4368.96, 6429.82], furtherStep: 2060.87 },
    youth: 1367.60,
    // Average wage 2025: first release by SURS, taken from a secondary source. Half of the minimum wage 1,277.72.
    exempt: { averageWage: 2536.03, final: false, winterSeparate: 638.86, halfMinimumWage: 638.86 },
    filing: { deadline: null, late: true },
  }),
  // Pravilnik za 2026 (Uradni list RS, 104/25); FURS, "Lestvica za leto 2026".
  2026: year({
    scale: [
      { from: 0, tax: 0, rate: 16 }, { from: 9721.43, tax: 1555.43, rate: 26 }, { from: 28592.44, tax: 6461.89, rate: 33 },
      { from: 57184.88, tax: 15897.40, rate: 39 }, { from: 82346.23, tax: 25710.33, rate: 50 },
    ],
    general: { basic: 5551.93, limit: 17766.18, constant: 20832.39, factor: 1.17259 },
    child: { base: 2995.83, specialCare: 10856.24, increments: [0, 260.94, 2436.19, 4611.44, 6786.68], furtherStep: 2175.25 },
    youth: 1443.50,
    // Average wage: the value used by the official FURS test calculation on 28 December 2026.
    // Half of the minimum wage 1,481.88.
    exempt: { averageWage: 2711.48, final: false, winterSeparate: null, halfMinimumWage: 740.94 },
    filing: { deadline: '2027-02-15', late: false },
  }),
  // Pravilnik za 2027 (Uradni list RS, 2623/26); FURS, "Lestvica za leto 2027".
  2027: year({
    scale: [
      { from: 0, tax: 0, rate: 16 }, { from: 10326.59, tax: 1652.25, rate: 26 }, { from: 30372.32, tax: 6864.14, rate: 33 },
      { from: 60744.64, tax: 16887.01, rate: 39 }, { from: 87472.28, tax: 27310.79, rate: 50 },
    ],
    general: { basic: 5897.54, limit: 18872.12, constant: 22129.21, factor: 1.17259 },
    child: { base: 3182.32, specialCare: 11532.04, increments: [0, 277.18, 2587.84, 4898.50, 7209.15], furtherStep: 2310.66 },
    youth: 1533.36,
    // Average wage for 2027 is unknown; the 2026 value is a stand-in, and so is half of the minimum wage.
    exempt: { averageWage: 2711.48, averageWageYear: 2026, final: false, winterSeparate: null, halfMinimumWage: 740.94 },
    // The date for 2027 has not been announced; the statutory rule (art. 270 ZDavP-2) is 15 February.
    filing: { deadline: '2028-02-15', late: false },
  }),
});

export const TAX_YEARS = Object.freeze([2025, 2026, 2027]);
export const DEFAULT_TAX_YEAR = 2026;
