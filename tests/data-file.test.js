import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FILE_APP, downloadJson, envelope, openEnvelope, readJsonFile } from '../js/ui/data-file.js';

const file = (text) => new File([text], 'x.json');
const nested = (depth) => JSON.parse('{"a":'.repeat(depth) + '1' + '}'.repeat(depth));
const ours = (extra = {}) => ({ app: FILE_APP, kind: 'dohodnina', version: 1, exported: '2027-01-05', data: { a: 1 }, ...extra });

test('envelope carries kind, version, local date and data', () => {
  assert.deepEqual(envelope('dohodnina', 2, { a: 1 }, new Date(2027, 0, 5, 0, 30)), { app: 'olajsave', kind: 'dohodnina', version: 2, exported: '2027-01-05', data: { a: 1 } });
  assert.match(envelope('porodniska', 1, {}).exported, /^\d{4}-\d\d-\d\d$/);
  for (const args of [['other', 1, {}], ['dohodnina', 0, {}], ['dohodnina', 1.5, {}], ['dohodnina', 1, []], ['dohodnina', 1, null]]) assert.throws(() => envelope(...args), TypeError);
});

test('openEnvelope opens what envelope made, older versions included', () => {
  assert.deepEqual(openEnvelope(envelope('dohodnina', 1, { a: [1, null, 'x', true] }), 'dohodnina', 3), { ok: true, version: 1, data: { a: [1, null, 'x', true] } });
});

test('openEnvelope tells why it refuses', () => {
  const notOurs = { ok: false, reason: 'not-ours' };
  for (const value of [null, undefined, 1, 'x', [], {}, ours({ app: 'x' }), ours({ kind: 1 }), ours({ version: '1' }), ours({ version: 0 }), ours({ version: 1.5 }),
    ours({ data: [] }), ours({ data: null }), ours({ data: 'x' }), ours({ data: new Date() }), new Map(), Object.create(ours())]) {
    assert.deepEqual(openEnvelope(value, 'dohodnina', 1), notOurs);
  }
  assert.deepEqual(openEnvelope(ours(), 'porodniska', 1), { ok: false, reason: 'wrong-kind', foundKind: 'dohodnina' });
  assert.deepEqual(openEnvelope(ours({ kind: '<b>x' }), 'porodniska', 1), { ok: false, reason: 'wrong-kind' });
  assert.deepEqual(openEnvelope(ours({ version: 2 }), 'dohodnina', 1), { ok: false, reason: 'newer-version' });
});

test('unsafe keys, excessive depth and excessive size are refused at any level', async () => {
  for (const key of ['__proto__', 'constructor', 'prototype']) {
    for (const text of [`{"${key}":{"x":1}}`, `{"a":[{"b":{"${key}":1}}]}`]) {
      const data = JSON.parse(text);
      assert.deepEqual(openEnvelope(ours({ data }), 'dohodnina', 1), { ok: false, reason: 'not-ours' });
      assert.deepEqual(await readJsonFile(file(text)), { ok: false, reason: 'not-json' });
    }
  }
  assert.equal({}.x, undefined);
  assert.equal(openEnvelope(ours({ data: nested(10) }), 'dohodnina', 1).ok, true);
  assert.equal(openEnvelope(ours({ data: nested(40) }), 'dohodnina', 1).ok, false);
  assert.equal(openEnvelope(ours({ data: { a: Array(20_000).fill(0) } }), 'dohodnina', 1).ok, false);
  assert.equal(openEnvelope(ours({ data: { a: Infinity } }), 'dohodnina', 1).ok, false);
});

test('readJsonFile', async () => {
  assert.deepEqual(await readJsonFile(file('\uFEFF{"a":"č"}')), { ok: true, value: { a: 'č' } });
  assert.deepEqual(await readJsonFile(file('')), { ok: false, reason: 'empty' });
  assert.deepEqual(await readJsonFile(file(' \n')), { ok: false, reason: 'empty' });
  for (const text of ['x', '{', '[1]', '1', 'null', '"x"', `{"a":${'['.repeat(90_000)}`, `{"a":${'['.repeat(90_000)}${']'.repeat(90_000)}}`]) {
    assert.deepEqual(await readJsonFile(file(text)), { ok: false, reason: 'not-json' }, text.slice(0, 10));
  }
  assert.deepEqual(await readJsonFile(file('{"a":1}'), { maxBytes: 6 }), { ok: false, reason: 'too-large' });
  let read = false;
  const large = { size: 200_001, text: () => { read = true; } };
  assert.deepEqual(await readJsonFile(large), { ok: false, reason: 'too-large' });
  assert.equal(read, false, 'a file that is too large must not be read');
  assert.deepEqual(await readJsonFile({ size: 5, text: () => Promise.reject(new Error('gone')) }), { ok: false, reason: 'not-json' });
});

test('downloadJson saves only a file made on this page and withdraws its address', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const clicked = [];
  const revoked = [];
  const { createObjectURL, revokeObjectURL } = URL;
  let made = 'blob:x/1';
  let blob;
  URL.createObjectURL = (b) => { blob = b; return made; };
  URL.revokeObjectURL = (url) => revoked.push(url);
  globalThis.document = { createElement: () => ({ get protocol() { return new URL(this.href).protocol; }, click() { clicked.push([this.href, this.download]); } }) };
  try {
    downloadJson('olajšava 2026/../x.json', { a: 1 });
    assert.deepEqual(clicked, [['blob:x/1', 'olajšava-2026-x.json']]);
    assert.equal(blob.type, 'application/json');
    assert.equal(revoked.length, 0);
    t.mock.timers.tick(60_000);
    assert.deepEqual(revoked, ['blob:x/1']);
    made = 'https://www.gov.si/';
    assert.throws(() => downloadJson('x', {}), TypeError);
    assert.equal(clicked.length, 1);
  } finally {
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    delete globalThis.document;
  }
});
