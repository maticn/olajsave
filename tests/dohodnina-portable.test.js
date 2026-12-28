import { test } from 'node:test';
import assert from 'node:assert/strict';
import { optimise } from '../js/calc/dohodnina.js';
import { initialState, newChild, newStatement, readState } from '../js/features/dohodnina/model.js';
import { PORTABLE_VERSION, fromPortable, toPortable } from '../js/features/dohodnina/portable.js';

const statement = (groups) => ({ ...newStatement(), ...groups });
const amounts = (income, contributions = null, prepayment = null, costs = null) => ({ income, contributions, prepayment, costs });
const child = (fields) => ({ ...newChild(), ...fields });

function richState() {
  const state = initialState();
  state.year = 2026;
  Object.assign(state.mother, {
    mode: 'detailed', youth: true, youthMonths: 7, other: 120.55,
    statements: [
      statement({ regular: amounts(28456.32, 7040.13, 2312.45), vacation: amounts(1481.88), winter: amounts(638.86) }),
      statement({ regular: amounts(9000.1, 1989.02, 700, 12.34), bonus: amounts(3100, 716.1, 100) }),
    ],
  });
  Object.assign(state.father, { quick: { gross: 48000, contributions: 11088, prepayment: 6000.07, costs: null }, other: null });
  state.children = [
    child({ name: 'Žan "Č" <b>', birthMonth: '03', birthYear: '2012', ranges: { 2026: { from: 1, to: 9 }, 2027: { from: 2, to: 3 } }, claimed: 'mother' }),
    child({ birthMonth: '05', birthYear: '2026', specialCare: true, claimed: 'father' }),
    child({ name: 'Eva', birthMonth: '11', birthYear: '2005', confirmed: { 2026: true }, claimed: 'none' }),
  ];
  return state;
}
const viaJson = (value) => JSON.parse(JSON.stringify(value));
const portable = () => viaJson(toPortable(richState()));
const withoutIds = (value) => JSON.parse(JSON.stringify(value, (k, v) => (k === 'id' ? undefined : v)));

test('round trip keeps every entry and gives an identical result', () => {
  const before = richState();
  const { ok, state } = fromPortable(viaJson(toPortable(before)), PORTABLE_VERSION);
  assert.equal(ok, true);
  assert.deepEqual(withoutIds(state), withoutIds(before));
  assert.deepEqual(viaJson(toPortable(state)), viaJson(toPortable(before)));
  const result = (s) => {
    const read = readState(s);
    assert.deepEqual(read.missing, []);
    return withoutIds(optimise(read.input));
  };
  assert.deepEqual(result(state), result(before));
  const ids = [...state.children, ...state.mother.statements, ...state.father.statements].map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('only entries are exported', () => {
  const state = richState();
  Object.assign(state, { result: 1, rawText: 'x' });
  state.mother.statements[0].file = 'izpisek.pdf';
  state.children[0].extra = 1;
  const data = toPortable(state);
  assert.deepEqual(Object.keys(data), ['year', 'mother', 'father', 'children']);
  assert.deepEqual(Object.keys(data.mother.statements[0]), ['regular', 'vacation', 'bonus', 'winter']);
  assert.ok(!/izpisek\.pdf|rawText|extra|"id"/.test(JSON.stringify(data)));
});

test('unfinished entries survive: empty form, unreadable amount, reversed months', () => {
  const empty = initialState();
  assert.deepEqual(withoutIds(fromPortable(viaJson(toPortable(empty)), 1).state), withoutIds(empty));

  const state = richState();
  state.father.quick.costs = '12 evrov';
  state.children[0].ranges[2026] = { from: 9, to: 2 };
  const back = fromPortable(viaJson(toPortable(state)), 1);
  assert.equal(back.ok, true);
  assert.ok(readState(back.state).missing.some((m) => m.includes('neberljiv')), 'an unreadable amount does not become an empty field');
  assert.deepEqual(back.state.children[0].ranges[2026], { from: 9, to: 2 });
});

test('a reversed month range alone comes back as entered and still blocks the result', () => {
  const state = richState();
  state.children[0].ranges[2026] = { from: 9, to: 2 };
  const { state: back } = fromPortable(viaJson(toPortable(state)), 1);
  assert.deepEqual(withoutIds(back), withoutIds(state));
  assert.deepEqual(readState(back).missing, readState(state).missing);
  assert.match(readState(back).missing.join(), /prvi mesec je za zadnjim/);
  assert.equal(readState(back).input, null);
});

test('an amount of any size that can be typed comes back', () => {
  const state = richState();
  state.father.quick.gross = 5e12;
  assert.equal(fromPortable(viaJson(toPortable(state)), 1).state.father.quick.gross, 5e12);
});

test('every invalid field is refused and named', () => {
  const quick = (v) => (d) => { d.father.quick.gross = v; };
  const range = (v) => (d) => { d.children[0].ranges[2026] = v; };
  const deep = JSON.parse('['.repeat(5000) + ']'.repeat(5000));
  const cases = [
    ['leto', (d) => { d.year = 2020; }], ['leto', (d) => { d.year = '2026'; }], ['leto', (d) => { delete d.year; }],
    ['mati', (d) => { d.mother = null; }], ['oče', (d) => { d.father = []; }], ['oče', (d) => { delete d.father; }],
    ['mati, način vnosa', (d) => { d.mother.mode = 'constructor'; }],
    ['oče, hitri vnos', (d) => { d.father.quick = 5; }],
    ...[-1, '100', 'NaN', 'Infinity', NaN, Infinity, true, {}, [], deep, undefined].map((v) => ['oče, hitri vnos, dohodek', quick(v)]),
    ['mati, število izpiskov', (d) => { d.mother.statements = []; }], ['mati, število izpiskov', (d) => { d.mother.statements = {}; }],
    ['mati, število izpiskov', (d) => { d.mother.statements = Array(1e6).fill(0); }],
    ['mati, 2. izpisek', (d) => { d.mother.statements[1] = 'x'; }],
    ['mati, 2. izpisek, regres', (d) => { delete d.mother.statements[1].vacation; }],
    ['mati, 1. izpisek, regres, prispevki', (d) => { d.mother.statements[0].vacation.contributions = '1'; }],
    ['mati, olajšava za mlade', (d) => { d.mother.youth = 1; }],
    ...[0, 13, 1.5, '7'].map((v) => ['mati, meseci olajšave za mlade', (d) => { d.mother.youthMonths = v; }]),
    ['mati, druge olajšave', (d) => { d.mother.other = 'veliko'; }],
    ['število otrok', (d) => { d.children = {}; }], ['število otrok', (d) => { d.children = Array(9).fill(d.children[0]); }],
    ['število otrok', (d) => { d.children = Array(1e6).fill({}); }],
    ['2. otrok', (d) => { d.children[1] = null; }],
    ['1. otrok, ime', (d) => { d.children[0].name = 'a'.repeat(10000); }], ['1. otrok, ime', (d) => { d.children[0].name = 5; }],
    ...[0, 13, '03', 2.5].map((v) => ['1. otrok, mesec rojstva', (d) => { d.children[0].birthMonth = v; }]),
    ...[1900, 2030, '2012'].map((v) => ['1. otrok, leto rojstva', (d) => { d.children[0].birthYear = v; }]),
    ['1. otrok, posebna nega', (d) => { d.children[0].specialCare = 'ne'; }],
    ['1. otrok, olajšava pri plači', (d) => { d.children[0].claimed = 'toString'; }],
    ['1. otrok, meseci', (d) => { d.children[0].ranges = []; }],
    ...[null, 3, { from: 0, to: 4 }, { from: 1, to: 13 }, { from: '1', to: 2 }, { to: 2 }].map((v) => ['1. otrok, meseci za leto 2026', range(v)]),
    ['1. otrok, meseci za leto 2026', (d) => { d.children[0].birthMonth = null; }],
    ['2. otrok, meseci za leto 2026', (d) => { d.children[1].ranges = { 2026: { from: 4, to: 12 } }; }],
    ['2. otrok, meseci za leto 2025', (d) => { d.children[1].ranges = { 2025: { from: 6, to: 12 } }; }],
    ['3. otrok, potrditev pogojev', (d) => { d.children[2].confirmed = null; }],
    ['3. otrok, potrditev pogojev za leto 2026', (d) => { d.children[2].confirmed[2026] = 'da'; }],
  ];
  cases.forEach(([what, change], i) => {
    const data = portable();
    change(data);
    const r = fromPortable(data, 1);
    assert.equal(r.ok, false, `case ${i}: ${what}`);
    assert.ok(r.message.startsWith(`Datoteka vsebuje neveljaven podatek: ${what}`), r.message);
    assert.ok(r.message.length < 150 && !('state' in r));
  });
  for (const data of [null, undefined, 'x', 5, [], deep]) assert.equal(fromPortable(data, 1).ok, false);
});

test('unknown and prototype keys are never copied', () => {
  const text = JSON.stringify(portable())
    .replace(/^\{/, '{"__proto__":{"polluted":1},"constructor":{"prototype":{"polluted":1}},"extra":1,')
    .replaceAll('"quick":{', '"quick":{"__proto__":{"polluted":1},"extra":1,')
    .replaceAll('"ranges":{', '"ranges":{"__proto__":{"polluted":1},"1999":{"from":1,"to":2},')
    .replaceAll('"name":', '"__proto__":{"polluted":1},"id":1,"name":')
    .replaceAll(',}', '}');
  const { ok, state } = fromPortable(JSON.parse(text), 1);
  assert.equal(ok, true);
  assert.deepEqual(withoutIds(state), withoutIds(richState()));
  for (const o of [state, state.mother.quick, state.children[0], state.children[0].ranges, {}]) assert.equal(o.polluted, undefined);
  assert.equal(new Set(state.children.map((c) => c.id)).size, 3);
  // A required value that is only inherited does not count.
  const data = portable();
  delete data.year;
  assert.equal(fromPortable(Object.assign(Object.create({ year: 2026 }), data), 1).ok, false);
});

test('versions this app does not know are refused', () => {
  for (const version of [0, 2, '1', null, undefined, NaN]) {
    const r = fromPortable(portable(), version);
    assert.equal(r.ok, false);
    assert.match(r.message, /različice/);
  }
});
