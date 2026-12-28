import { test } from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom } from './helpers/fake-dom.js';

installFakeDom();
const { h, outsideLink, svg } = await import('../js/ui/dom.js');
const ui = await import('../js/ui/components.js');

test('h creates ordinary elements', () => {
  let clicked = false;
  const node = h('button', { type: 'button', class: 'x', 'aria-expanded': 'false', disabled: true, title: null, onClick: () => { clicked = true; } }, 'a', 0, false, ['b']);
  assert.deepEqual(node.attributes, { type: 'button', class: 'x', 'aria-expanded': 'false', disabled: '' });
  assert.deepEqual(node.childNodes, ['a', '0', 'b']);
  node.listeners.click();
  assert.ok(clicked);
});

test('h refuses elements that load, embed or submit', () => {
  for (const tag of ['script', 'iframe', 'object', 'embed', 'link', 'meta', 'base', 'form', 'style', 'template', 'svg', 'SCRIPT']) assert.throws(() => h(tag), TypeError, tag);
  for (const tag of ['a', 'script', 'use', 'image', 'foreignObject']) assert.throws(() => svg(tag), TypeError, tag);
});

test('h refuses attributes that run code, load or navigate', () => {
  const bad = [
    ['div', { onclick: 'x()' }], ['div', { ONCLICK: 'x()' }], ['div', { onClick: 'x()' }], ['div', { style: 'color: red' }], ['div', { STYLE: 'color: red' }],
    ['div', { style: { background: 'url(x)' } }], ['div', { srcdoc: 'x' }], ['div', { innerHTML: 'x' }], ['a', { ping: 'x' }], ['a', { rel: 'opener' }],
    ['a', { target: '_blank' }], ['a', { download: 'x' }], ['button', { formaction: 'x' }], ['img', { srcset: 'x' }], ['img', { src: 'https://www.gov.si/a.png' }],
    ['img', { src: 'data:image/png,x' }], ['input', { type: 'image', src: 'blob:x' }],
  ];
  for (const [tag, props] of bad) assert.throws(() => h(tag, props), TypeError, JSON.stringify(props));
  assert.throws(() => svg('path', { onload: 'x' }), TypeError);
  assert.equal(h('img', { src: 'blob:x', alt: '' }).attributes.src, 'blob:x');
});

test('links lead to pages of the app or, through externalLink, to allowed hosts', () => {
  assert.equal(h('a', { href: '#/zasebnost' }).attributes.href, '#/zasebnost');
  for (const href of ['https://www.gov.si/', '//evil.example', 'x', '/x', 'javascript:x', '#/x?y=1', '#/x\n']) assert.throws(() => h('a', { href }), TypeError, href);
  assert.throws(() => h('a', { HREF: 'https://www.gov.si/' }), TypeError);
  assert.throws(() => h('div', { href: '#/' }), TypeError);

  const { attributes } = ui.externalLink({ label: 'x', url: 'https://www.gov.si/teme/' });
  assert.equal(attributes.href, 'https://www.gov.si/teme/');
  assert.equal(attributes.target, '_blank');
  assert.equal(attributes.rel, 'noopener noreferrer');
  for (const url of ['http://www.gov.si/', 'https://evilgov.si/', 'https://gov.si.evil.example/', 'https://gov.si@evil.example/', 'https://a@www.gov.si/', 'https://www.gov.si:8443/', 'javascript:x', '#/', 'x']) {
    assert.throws(() => outsideLink(url, 'x'), TypeError, url);
  }
});

test('controls have meaningless ids and names and are never remembered', () => {
  const noop = () => {};
  const options = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }];
  const nodes = [
    ui.moneyInput({ label: 'Plača' }), ui.dateInput({ label: 'Datum' }), ui.selectInput({ label: 'Mesec', options }), ui.numberStepper({ label: 'Otroci' }),
    ui.segmented({ label: 'Prikaz', options }), ui.checkbox({ label: 'Da' }), ui.dropzone({ label: 'Izpis', onFile: noop }),
    ui.dataTransfer({ kind: 'dohodnina', getData: noop, applyData: noop }), ui.field({ label: 'Ime', control: h('input', { type: 'text' }) }), h('select'),
  ];
  const controls = nodes.flatMap((n) => n.all()).filter((n) => ['input', 'select', 'textarea'].includes(n.tag));
  assert.equal(controls.length, 11);
  for (const { attributes } of controls) {
    assert.equal(attributes.autocomplete, 'off');
    for (const key of ['id', 'name']) if (key in attributes) assert.match(attributes[key], /^field-\d+$/);
  }
  for (const props of [{ id: 'salary' }, { name: 'ime' }, { NAME: 'ime' }, { autocomplete: 'on' }, { autocomplete: 'name' }]) assert.throws(() => h('input', props), TypeError);
});
