/**
 * Parser of the yearly employer statement. tests/fixtures/statements/ holds invented statements
 * (PDF and images), the amounts printed on them (expected.json) and the positioned words that the
 * browser extracted from them (words.json), so these tests need no browser.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { imageSize } from '../js/ingest/image-size.js';
import { contributionRange, normalise, parsePrintedAmount, parseStatement } from '../js/ingest/statement-parser.js';

const load = (name) => JSON.parse(readFileSync(new URL(`./fixtures/statements/${name}`, import.meta.url), 'utf8'));
const expected = load('expected.json');
const words = Object.fromEntries(Object.entries(load('words.json')).map(([name, list]) => [
  name, list.map(([text, x0, y0, x1, y1, page, confidence]) => ({ text, x0, y0, x1, y1, page, ...(confidence === undefined ? {} : { confidence }) })),
]));

const codes = (result) => result.checks.map((c) => c.code);
const strip = (rows) => rows.map(({ code, income, exempt, costs, contributions, prepayment }) => ({ code, income, exempt, costs, contributions, prepayment }));
/** Changes the text of words in a fixture. */
const edit = (name, change) => words[name].map((w) => ({ ...w, text: change(w.text, w) })).filter((w) => w.text);
const swap = (from, to) => (text) => (text === from ? to : text);

/** Builds a page from lines of [x, text] cells; every character is 6 wide, amounts end at x. */
function page(lines) {
  return lines.flatMap((cells, i) => cells.flatMap(([x, text]) => {
    let at = /^[\d.,-]+$/.test(text) && x > 200 ? x - text.length * 6 : x;
    return text.split(' ').map((part) => {
      const word = { text: part, x0: at, y0: i * 20, x1: at + part.length * 6, y1: i * 20 + 10, page: 1 };
      at += (part.length + 1) * 6;
      return word;
    });
  }));
}
const TITLE = [[0, 'Povzetek obračuna dohodkov, izplačanih v obdobju od 1. 1. do 31. 12. 2026 za REZIDENTA RS:']];
const HEAD = [[0, 'Oznaka in opis'], [260, 'Dohodek'], [340, 'Prispevki'], [430, 'Akontacija']];
const row = (code, label, ...amounts) => [[0, code], [40, label], ...amounts.map((a, i) => [310 + i * 90, a]).filter(([, a]) => a)];

/** First passes with one misread digit (rows; an empty list means the total row). It must be noticed. */
const MISREAD = { 'a-2026-scan.png': { rows: ['1104'] }, 'b-2026-photo-low.jpg': { rows: [] } };

// "#rough" marks an extra, worse reading of the same image (parts of the heading are garbled).
for (const name of Object.keys(words)) {
  const want = expected[name.split('#')[0]];
  test(`reads ${name}`, () => {
    const isOcr = !name.endsWith('.pdf') || name.includes('scan');
    const result = parseStatement(words[name], { method: isOcr ? 'ocr' : 'pdf-text' });
    assert.equal(result.year, want.year);
    if (MISREAD[name]) {
      const wrong = strip(result.rows).filter((r, i) => JSON.stringify(r) !== JSON.stringify(want.rows[i])).map((r) => r.code);
      assert.deepEqual(wrong, MISREAD[name].rows);
      assert.equal(result.status, 'partial');
      assert.ok(codes(result).includes('sum-mismatch'));
      assert.ok(result.rows.every((r) => !wrong.includes(r.code) || r.confidence === 'low'));
      return;
    }
    assert.deepEqual(strip(result.rows), want.rows);
    assert.deepEqual(result.totals, want.totals);
    assert.equal(result.status, 'ok');
    assert.ok(result.rows.every((r) => r.confidence === 'high' && r.label));
    assert.deepEqual(codes(result), name.startsWith('b-') ? ['notice-2'] : []);
  });
}

test('printed amounts', () => {
  const read = (text) => parsePrintedAmount(text);
  const certain = { '12.345,67': 1234567, '12 345,67': 1234567, '1000,00': 100000, '0,00': 0, '1.234.567,89': 123456789, '-12,50': -1250, '|638,86|': 63886, '7,05€': 705 };
  for (const [text, cents] of Object.entries(certain)) assert.deepEqual(read(text), { cents, certain: true }, text);
  const guessed = { '12.345.67': 1234567, '12,345.67': 1234567, '346,5': 34650, '1000.00': 100000, '1.O00,0O': 100000, '34.7O9,94': 3470994, '12.345': 1234500, '638,86.': 63886 };
  for (const [text, cents] of Object.entries(guessed)) {
    assert.equal(read(text)?.cents, cents, text);
    if (text !== '638,86.') assert.equal(read(text).certain, false, text);
  }
  assert.deepEqual(read('3470994'), { cents: 3470994, certain: false, loose: true });
  for (const text of ['', '-', '–', 'Skupaj', '31.12.2026', '01.01.2026', 'ZDoh-2', 'B04', '12.34,5678']) assert.equal(read(text), null, text);
});

test('text is normalised for matching', () => {
  assert.equal(normalise('  PRISPEVKI | za [Socialno]  varnost, všteva Č'), 'prispevki za socialno varnost, vsteva c');
});

test('amounts split at a space or separator are joined', () => {
  const result = parseStatement(page([TITLE, HEAD, row('1101', 'Plače', '', '8.316,00', '3.414,44'), row('Skupaj', '', '36.000,00', '8.316,00', '3.414,44')])
    .concat([{ text: '36', x0: 256, y0: 40, x1: 268, y1: 50, page: 1 }, { text: '000,00', x0: 272, y0: 40, x1: 308, y1: 50, page: 1 }]));
  assert.equal(result.rows[0].income, 36000);
  assert.equal(result.status, 'ok');
});

test('a tilted page is read in rows', () => {
  const tilted = words['a-2026.pdf'].map((w) => ({ ...w, y0: w.y0 + 0.03 * w.x0, y1: w.y1 + 0.03 * w.x0 }));
  assert.deepEqual(strip(parseStatement(tilted).rows), expected['a-2026.pdf'].rows);
});

test('a post code in the address is not taken for an income code', () => {
  const result = parseStatement(page([[[0, '1230 Domžale']], TITLE, [[0, '1000 Ljubljana']], HEAD, row('1101', 'Plače', '36.000,00', '8.316,00', '3.414,44'), row('Skupaj', '', '36.000,00', '8.316,00', '3.414,44')]));
  assert.deepEqual(result.rows.map((r) => r.code), ['1101']);
});

test('a misread amount is caught by the printed total', () => {
  const result = parseStatement(edit('a-2026.pdf', swap('28.456,32', '23.456,32')));
  assert.equal(result.status, 'partial');
  assert.ok(codes(result).includes('sum-mismatch'));
  assert.equal(result.rows.find((r) => r.code === '1101').confidence, 'low');
  assert.equal(result.rows.find((r) => r.code === '1104').confidence, 'high', 'other columns are not affected');
  assert.match(result.checks[0].message, /28\.127,06 €.*33\.127,06 €/);
});

test('a garbled code is recovered only when the description agrees', () => {
  const fixed = parseStatement(edit('b-2026.pdf', swap('1111', 'lll')));
  assert.equal(fixed.rows[2].code, '1111');
  assert.equal(fixed.status, 'ok');
  const guessed = parseStatement(edit('b-2026.pdf', swap('1111', 'xx')));
  assert.equal(guessed.rows[2].code, '1111');
  assert.ok(codes(guessed).includes('code-guessed'));
  const wrong = parseStatement(edit('b-2026.pdf', swap('1103', '1108')));
  assert.ok(codes(wrong).includes('code-mismatch'));
  assert.equal(wrong.rows[1].confidence, 'low');
});

test('a row whose code and description are unreadable is reported', () => {
  const result = parseStatement(page([TITLE, HEAD, row('1101', 'Plače', '30.000,00', '6.930,00', '3.000,00'), row('??', 'xxxx', '1.500,00', '346,50', '247,37'), row('Skupaj', '', '31.500,00', '7.276,50', '3.247,37')]));
  assert.ok(codes(result).includes('row-without-code'));
  assert.ok(codes(result).includes('sum-mismatch'));
});

test('missing total row', () => {
  const result = parseStatement(page([TITLE, HEAD, row('1101', 'Plače', '36.000,00', '8.316,00', '3.414,44')]));
  assert.equal(result.status, 'partial');
  assert.deepEqual(result.totals, { income: null, contributions: null, prepayment: null });
  assert.ok(codes(result).includes('no-total'));
});

test('unknown and partly readable headings', () => {
  const table = [row('1101', 'Plače', '36.000,00', '8.316,00', '3.414,44'), row('Skupaj', '', '36.000,00', '8.316,00', '3.414,44')];
  const unknown = parseStatement(page([TITLE, ...table]));
  assert.ok(codes(unknown).includes('unknown-layout'));
  assert.equal(unknown.rows[0].confidence, 'low');
  const partly = parseStatement(edit('a-2026.pdf', swap('Normirani', '')));
  assert.deepEqual(strip(partly.rows), expected['a-2026.pdf'].rows);
});

test('contributions: accepted range follows the year', () => {
  assert.ok(contributionRange(2026, 36000).max > 0.231 * 36000 + 470);
  const build = (contributions, year = '2026') => codes(parseStatement(page([[[0, TITLE[0][1].replace('2026', year)]], HEAD, row('1101', 'Plače', '20.000,00', contributions, '900,00'), row('Skupaj', '', '20.000,00', contributions, '900,00')])));
  assert.deepEqual(build('4.620,00'), []);
  assert.deepEqual(build('5.094,00'), [], 'with the flat health contribution');
  assert.deepEqual(build('4.420,00'), ['contributions-rate']);
  assert.deepEqual(build('4.420,00', '2025'), []);
  assert.deepEqual(build('6.000,00'), ['contributions-rate']);
});

test('impossible prepayment', () => {
  const build = (prepayment) => parseStatement(page([TITLE, HEAD, row('1101', 'Plače', '2.000,00', '462,00', prepayment), row('Skupaj', '', '2.000,00', '462,00', prepayment)]));
  assert.equal(build('2.100,00').status, 'partial');
  assert.ok(codes(build('2.100,00')).includes('prepayment-high'));
  assert.ok(codes(build('1.200,00')).includes('prepayment-high'));
  assert.deepEqual(codes(build('300,00')), []);
});

test('year, title and nonresident form', () => {
  assert.ok(codes(parseStatement(edit('c-2025.pdf', swap('2025', '')))).includes('year-missing'));
  assert.ok(codes(parseStatement(edit('c-2025.pdf', (t) => (/^(Povzetek|obračuna)$/.test(t) ? '' : t)))).includes('title-missing'));
  const foreign = parseStatement(edit('c-2025.pdf', swap('REZIDENTA', 'NEREZIDENTA')));
  assert.deepEqual(codes(foreign), ['nonresident']);
});

test('notice no. 2 alone, another document and noise', () => {
  const second = parseStatement(words['b-2026.pdf'].filter((w) => w.page === 2));
  assert.equal(second.status, 'failed');
  assert.deepEqual(codes(second), ['notice-2']);
  const other = parseStatement(page([[[0, 'INFORMATIVNI IZRAČUN DOHODNINE ZA LETO 2025']], row('1101', 'Plače', '36.000,00', '8.316,00')]));
  assert.deepEqual(codes(other), ['other-document']);
  for (const list of [[], page([[[0, 'Račun za kavo 2,40']]])]) {
    const result = parseStatement(list, { method: 'ocr' });
    assert.equal(result.status, 'failed');
    assert.deepEqual(codes(result), ['not-recognised']);
  }
});

test('low recognition confidence', () => {
  const blurred = words['c-2025-scan.webp'].map((w) => ({ ...w, confidence: 45 }));
  const result = parseStatement(blurred, { method: 'ocr' });
  assert.equal(result.status, 'partial');
  assert.ok(codes(result).includes('low-quality'));
});

test('several statements in one document', () => {
  const pageTwo = (list) => list.map((w) => ({ ...w, page: 2 }));
  const once = parseStatement([...words['c-2025.pdf'], ...pageTwo(words['c-2025.pdf'])]);
  assert.deepEqual(strip(once.rows), expected['c-2025.pdf'].rows);
  assert.deepEqual(codes(once), ['duplicate']);
  const two = parseStatement([...words['c-2025.pdf'], ...pageTwo(words['c-2025-plain.pdf'])]);
  assert.equal(two.rows.length, 6);
  assert.equal(two.totals.contributions, Math.round((expected['c-2025.pdf'].totals.contributions + 8662.5) * 100) / 100);
  assert.deepEqual(codes(two), ['multiple-statements']);
});

test('tax paid abroad is reported', () => {
  const list = [TITLE, [...HEAD, [520, 'tujini']], row('1101', 'Plače', '36.000,00', '8.316,00', '3.414,44', '120,00'), row('Skupaj', '', '36.000,00', '8.316,00', '3.414,44', '120,00')];
  assert.deepEqual(codes(parseStatement(page(list))), ['foreign-tax']);
});

test('the result does not contain the text of the page', () => {
  const result = parseStatement(words['a-2026.pdf']);
  assert.deepEqual(Object.keys(result).sort(), ['checks', 'method', 'rows', 'status', 'totals', 'year']);
  assert.doesNotMatch(JSON.stringify(result), /00000027|00000019|Vzorka|Namišljeno/);
});

test('hostile input is read in bounded time', () => {
  const many = (text, place) => Array.from({ length: 200_000 }, (_, i) => ({ text, x0: 0, y0: 0, x1: 6, y1: 10, page: 1, ...place(i) }));
  const inputs = [
    many('1101', () => ({})),
    many('12,34', (i) => ({ x0: i * 10, x1: i * 10 + 6 })),
    many('–', (i) => ({ x0: i * 10, x1: i * 10 + 6 })),
    many('SKUPAJ', (i) => ({ y0: i * 20, y1: i * 20 + 10 })),
    many('1101', (i) => ({ text: i % 2 ? '1,00' : '1101', x0: (i % 2) * 300, x1: (i % 2) * 300 + 24, y0: (i >> 1) * 20, y1: (i >> 1) * 20 + 10 })),
    [{ text: '-'.repeat(5_000_000), x0: 0, y0: 0, x1: 1, y1: 1, page: 1 }],
  ];
  for (const [i, input] of inputs.entries()) {
    const start = performance.now();
    parseStatement(input);
    assert.ok(performance.now() - start < 3000, `input ${i}`);
  }
});

test('picture size is read from the header', async () => {
  const size = (name) => imageSize(new Blob([readFileSync(new URL(`./fixtures/statements/${name}`, import.meta.url))]));
  assert.deepEqual(await size('a-2026-scan.png'), { width: 1797, height: 1270 });
  assert.deepEqual(await size('c-2025-scan.webp'), { width: 1270, height: 1797 });
  assert.deepEqual(await size('a-2026-photo.jpg'), { width: 1917, height: 1390 });
  assert.equal(await size('a-2026.pdf'), null);
  assert.equal(await imageSize(new Blob(['<svg xmlns="x" width="9" height="9"></svg>'])), null);
  assert.equal(await imageSize(new Blob([new Uint8Array([0xff, 0xd8, ...new Array(500).fill(0xff)])])), null);
});
