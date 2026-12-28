import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PORTABLE_VERSION, fileName, fromPortable, hasEntries, initialState, toPortable } from '../js/features/porodniska/portable.js';
import { calculate, requiredPayoutMonths } from '../js/calc/porodniska.js';

const TODAY = '2026-12-28';
const rich = () => ({
  dueDate: '2027-03-20', payTiming: 'same', leave: 'custom', customDays: 123,
  amounts: { ...Object.fromEntries(requiredPayoutMonths('2027-03-20', TODAY).map((m, i) => [m, 2000.07 + i / 10])), '2025-10': 1999.99 },
  bonuses: [
    { id: 1, month: '2025-12', amount: 1200.1, forYear: null }, { id: 2, month: '2026-12', amount: 0.3, forYear: 2025 },
    { id: 3, month: '', amount: null, forYear: null },
  ],
});
const viaFile = (value) => JSON.parse(JSON.stringify(value));
const result = ({ dueDate, amounts, bonuses, payTiming, customDays }) => calculate({
  dueDate, today: TODAY, salaries: amounts, parentalDays: customDays, paidSameMonth: payTiming === 'same',
  bonuses: bonuses.map(({ month, amount, forYear }) => ({ month, amount, forYear: forYear ?? undefined })),
});
/** Valid file contents with some fields replaced. */
const file = (patch) => ({ ...viaFile(toPortable(rich())), ...patch });
const bonus = (patch) => file({ bonuses: [{ month: '2026-12', forYear: 2026, amount: 100, ...patch }] });

test('round trip keeps every entry and the result', () => {
  const back = fromPortable(viaFile(toPortable(rich())), PORTABLE_VERSION);
  assert.equal(back.ok, true);
  const expected = rich();
  expected.bonuses.forEach((b) => { delete b.id; });
  assert.deepEqual(back.state, expected);
  assert.deepEqual(result(back.state), result(rich()));
});

test('exports entries only', () => {
  assert.deepEqual(Object.keys(toPortable(rich())), ['dueDate', 'payTiming', 'amounts', 'bonuses', 'leave', 'customDays']);
  assert.deepEqual(toPortable(rich()).bonuses[0], { month: '2025-12', forYear: 2025, amount: 1200.1 });
  assert.equal(hasEntries(initialState()), false);
  assert.equal(hasEntries({ ...initialState(), amounts: { '2026-01': null } }), false);
  for (const patch of [{ dueDate: '2027-03-20' }, { amounts: { '2026-01': 0 } }, { bonuses: [{}] }, { payTiming: 'same' }, { leave: '160' }]) {
    assert.equal(hasEntries({ ...initialState(), ...patch }), true);
  }
  assert.equal(fileName(rich()), 'olajsave-porodniska-2027-03.json');
  assert.equal(fileName(initialState()), 'olajsave-porodniska.json');
});

test('whatever is exported can be imported, also unfinished entries', () => {
  const odd = {
    ...rich(), dueDate: '0002-03-20', leave: '160', amounts: { '2026-01': null, '2026-02': 5e9, '2026-03': 10 },
    bonuses: [{ id: 1, month: '1999-01', amount: 5e9, forYear: null }],
  };
  const back = fromPortable(viaFile(toPortable(odd)), PORTABLE_VERSION);
  assert.equal(back.ok, true);
  assert.deepEqual([back.state.dueDate, back.state.amounts, back.state.bonuses], [null, { '2026-03': 10 }, [{ month: '', amount: null, forYear: null }]]);
  const far = { ...rich(), dueDate: '2035-01-01' };
  assert.equal(fromPortable(viaFile(toPortable(far)), PORTABLE_VERSION).ok, true);
  assert.equal(fromPortable(viaFile(toPortable(initialState())), PORTABLE_VERSION).ok, true);
});

test('invalid data is rejected as a whole with a message that names the problem', () => {
  const months = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`${2000 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`, 1]));
  const cases = [
    [/ni podatkov/, null, [], 'x', 5, undefined],
    [/datum poroda/, ...['2027-02-30', '20. 3. 2027', '0002-03-20', '9999-01-01', 20270320, {}, undefined].map((dueDate) => file({ dueDate }))],
    [/prejmete plačo/, ...['never', null, 1, ['next'], '__proto__'].map((payTiming) => file({ payTiming }))],
    [/Mesečni zneski/, ...[null, [], 'x', undefined].map((amounts) => file({ amounts }))],
    [/preveč mesečnih/, file({ dueDate: null, amounts: months(74) }), file({ amounts: months(1000) })],
    [/oddaljen mesec/, ...['2026-13', '2026-1', '2020-01', '2031-01', 'constructor', 'abc'].map((key) => file({ amounts: { [key]: 1 } }))],
    [/mesečnih zneskov/, ...['2000', 'NaN', 'Infinity', null, -1, 1e8, NaN, Infinity, {}, [5], true].map((n) => file({ amounts: { '2026-01': n } }))],
    [/Dodatna izplačila/, ...[null, {}, 'x', undefined].map((bonuses) => file({ bonuses }))],
    [/preveč dodatnih/, file({ bonuses: Array(51).fill({ month: null, forYear: null, amount: null }) })],
    [/Zapis pri 1\./, file({ bonuses: [null] }), file({ bonuses: ['x'] }), file({ bonuses: [[]] })],
    [/Mesec pri 1\./, ...['', '2026-13', '2040-01', 5, undefined].map((month) => bonus({ month }))],
    [/Leto pri 1\./, ...[2024, 2027, '2026', null, 2026.5, undefined].map((forYear) => bonus({ forYear })), bonus({ month: null })],
    [/Znesek pri 1\./, ...['100', -1, 1e8, NaN, undefined, {}].map((amount) => bonus({ amount }))],
    [/Trajanje/, ...['300', 260, null, undefined].map((leave) => file({ leave }))],
    [/Število dni/, ...[-1, 261, 1.5, '100', null, undefined].map((customDays) => file({ customDays }))],
  ];
  for (const [pattern, ...inputs] of cases) {
    for (const input of inputs) {
      const r = fromPortable(input, PORTABLE_VERSION);
      assert.equal(r.ok, false, `${pattern} ${JSON.stringify(input)?.slice(0, 200)}`);
      assert.match(r.message, pattern);
      assert.equal('state' in r, false);
    }
  }
});

test('unknown versions are rejected', () => {
  for (const version of [0, 2, '1', null, undefined, NaN]) assert.match(fromPortable(file(), version).message, /različici/);
});

test('unknown and dangerous keys never reach the state', () => {
  const text = JSON.stringify(file({ extra: 1 })).replace('{', '{"__proto__":{"polluted":1},"constructor":{"prototype":{"polluted":1}},');
  const r = fromPortable(JSON.parse(text), PORTABLE_VERSION);
  assert.equal(r.ok, true);
  assert.deepEqual(Object.keys(r.state).sort(), ['amounts', 'bonuses', 'customDays', 'dueDate', 'leave', 'payTiming']);
  assert.equal(r.state.polluted, undefined);
  assert.equal({}.polluted, undefined);
  assert.equal(fromPortable(file({ amounts: JSON.parse('{"__proto__":5}') }), PORTABLE_VERSION).ok, false);
  const withExtra = fromPortable(bonus({ id: 'x', onclick: 'y' }), PORTABLE_VERSION);
  assert.deepEqual(Object.keys(withExtra.state.bonuses[0]).sort(), ['amount', 'forYear', 'month']);
  // Values are read from the object itself, never from its prototype.
  assert.equal(fromPortable(Object.create(file()), PORTABLE_VERSION).ok, false);
});
