import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EVENTS, isValidChoice, pageAddress, track } from '../js/analytics.js';

test('the answer about measurement holds for 12 months', () => {
  const now = new Date('2027-06-15T12:00:00Z');
  const valid = (on, granted = true) => isValidChoice({ granted, on }, now);
  assert.equal(valid('2027-06-01T00:00:00Z'), true);
  assert.equal(valid('2026-06-16T00:00:00Z', false), true, 'a refusal is remembered as long as consent');
  assert.equal(valid('2026-06-14T00:00:00Z'), false, 'expired');
  assert.equal(valid('2027-06-16T00:00:00Z'), false, 'from the future');
});

test('a damaged answer counts as no answer', () => {
  for (const saved of [null, 1, 'granted', {}, { granted: 'yes', on: '2027-01-01' }, { granted: true }, { granted: true, on: 'x' }]) {
    assert.equal(isValidChoice(saved, new Date('2027-06-15')), false, JSON.stringify(saved));
  }
});

test('the reported address keeps campaign marks only', () => {
  assert.equal(pageAddress('https://a.si', '/dohodnina'), 'https://a.si/dohodnina');
  assert.equal(pageAddress('https://a.si', '/', '?utm_source=fb&placa=2000&fbclid=1&utm_medium=social'), 'https://a.si/?utm_source=fb&utm_medium=social');
});

test('only listed events with listed values can be reported', () => {
  assert.doesNotThrow(() => track('calculator_result', { calculator: 'dohodnina' }));
  assert.doesNotThrow(() => track('page_print'));
  const refused = [['salary', {}], ['toString', {}], ['calculator_result', {}], ['calculator_result', { calculator: '2000' }],
    ['calculator_result', { calculator: 'dohodnina', amount: '2000' }], ['page_print', { calculator: 'dohodnina' }]];
  for (const [name, params] of refused) assert.throws(() => track(name, params), TypeError, `${name} ${JSON.stringify(params)}`);
  for (const values of Object.values(EVENTS).flatMap((e) => Object.values(e))) assert.ok(values.every((v) => /^[a-z]+$/.test(v)));
});
