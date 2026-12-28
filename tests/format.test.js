import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatDate, formatEUR, formatMonth, formatNumber, formatPercent, parseAmount, plural } from '../js/ui/format.js';

const NB = '\u00a0';

test('formatEUR', () => {
  assert.equal(formatEUR(1234.56), `1.234,56${NB}€`);
  assert.equal(formatEUR(0), `0,00${NB}€`);
  assert.equal(formatEUR(1234567.891), `1.234.567,89${NB}€`);
  assert.equal(formatEUR(1234.56, { decimals: 0 }), `1.235${NB}€`);
  assert.equal(formatEUR(-0.001), `0,00${NB}€`);
  assert.match(formatEUR(-12.5), /^[-−]12,50\u00a0€$/);
  for (const v of [null, undefined, NaN, Infinity]) assert.equal(formatEUR(v), '–');
});

test('formatNumber and formatPercent', () => {
  assert.equal(formatNumber(1234.5), '1.234,5');
  assert.equal(formatNumber(2, { decimals: 2 }), '2,00');
  assert.equal(formatPercent(0.16), `16${NB}%`);
  assert.equal(formatPercent(0.125), `12,5${NB}%`);
  assert.equal(formatPercent(0.07, { decimals: 1 }), `7,0${NB}%`);
});

test('parseAmount reads the usual ways of writing an amount', () => {
  const cases = {
    '1.234,56': 1234.56, '1234,56': 1234.56, '1234.56': 1234.56, '1 234,56': 1234.56, '1\u00a0234,56': 1234.56,
    '1,234.56': 1234.56, '1.234.567,89': 1234567.89, '1.234': 1234, '1.234.567': 1234567, '1234': 1234, '12,5': 12.5,
    '12.5': 12.5, '0.500': 0.5, '0,00': 0, '1234,': 1234, '1.234,56 €': 1234.56, 'EUR 100': 100, ' 42 ': 42, '-5,20': -5.2, '−5': -5,
  };
  for (const [text, expected] of Object.entries(cases)) assert.equal(parseAmount(text), expected, text);
});

test('parseAmount returns null for empty or unreadable text', () => {
  for (const text of ['', '   ', null, undefined, 'abc', '12a', '1,2,3', '1.23.4', '12 34', ',', '-', '1..2', '1.23,45']) {
    assert.equal(parseAmount(text), null, String(text));
  }
});

test('parseAmount reverses formatEUR', () => {
  for (const n of [0, 0.05, 999.99, 1000, 123456.78, -42.1]) assert.equal(parseAmount(formatEUR(n)), n);
});

test('formatMonth', () => {
  assert.equal(formatMonth(2027, 0), 'januar 2027');
  assert.equal(formatMonth(2027, 0, 'short'), 'jan. 27');
  assert.equal(formatMonth(2027, 2, 'genitive'), 'marca 2027');
  assert.equal(formatMonth(2026, 12), 'januar 2027');
  assert.equal(formatMonth(2027, -1), 'december 2026');
});

test('formatDate and plural', () => {
  assert.equal(formatDate('2027-03-05'), `5.${NB}3.${NB}2027`);
  assert.equal(formatDate(null), '–');
  const months = ['mesec', 'meseca', 'meseci', 'mesecev'];
  assert.deepEqual([0, 1, 2, 3, 4, 5, 11, 101, 102].map((n) => plural(n, months).split(NB)[1]),
    ['mesecev', 'mesec', 'meseca', 'meseci', 'meseci', 'mesecev', 'mesecev', 'mesec', 'meseca']);
});
