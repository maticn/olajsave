/**
 * Guards the promise made to users: what they enter is not sent anywhere and not stored.
 * The rules, their exceptions and their limits are in tests/helpers/privacy-rules.js.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as config from '../js/config.js';
import { LINK_HOSTS, inspect } from './helpers/privacy-rules.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
/**
 * Not part of the repository: installed packages, and hidden top-level folders of local tools (version control,
 * editors). Only .github is a hidden folder that is committed, and it is scanned like everything else.
 */
const isLocal = (entry) => entry.isDirectory() && (entry.name === 'node_modules' || (entry.name.startsWith('.') && entry.name !== '.github'));

function readRepository() {
  const files = new Map();
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (dir === ROOT && isLocal(entry)) continue;
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else {
        assert.ok(entry.isFile(), `${full} is neither a file nor a folder`);
        files.set(relative(ROOT, full).replaceAll('\\', '/'), readFileSync(full));
      }
    }
  };
  walk(ROOT);
  return files;
}
const repository = readRepository();

test('the repository holds only expected files, and none can send or store entries', () => {
  assert.deepEqual(inspect(repository), []);
});

test('hosts the app may link to are the agreed ones', () => {
  assert.deepEqual(config.LINK_HOSTS, LINK_HOSTS);
  if (config.REPO_URL) assert.match(config.REPO_URL, /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/);
});

/* ---------- The rules themselves: each of these must be caught ---------- */

const APPENDED = {
  'network call': "fetch('x')",
  'network call under another name': 'const f = fetch; f(x)',
  'storage by name in pieces': "const w = window; w['local' + 'Storage'].x = 1",
  'storage through a member of document': "document.defaultView['x'] = 1",
  'computed member of window': "window['x'](1)",
  'global object under another name': 'const w = top; w[k]()',
  'worker from a file': "new Worker('./js/x.js')",
  'navigation with data': "location['href'] = 'https://github.com/search?q=' + salary",
  'navigation by assignment': 'location = target',
  'history under another name': 'const p = history.pushState; p.call(x)',
  'link in pieces': "h('a', { href: 'ht' + 'tps://evil.example' }).click()",
  'link in a template': "h('a', { href: `ht${'tps:'}` })",
  'allowed host with data added': "externalLink({ label: 'x', url: 'https://github.com/search?q=' + salary })",
  'allowed host with data inserted': 'externalLink({ label: "x", url: `https://github.com/search?q=${salary}` })',
  'host that is not allowed': "externalLink({ label: 'x', url: 'https://evil.example/' })",
  'host that only looks allowed': "externalLink({ label: 'x', url: 'https://evilgov.si/' })",
  'address without a scheme': "const a = '//evil.example/x'",
  'address behind escapes': "const a = '\\x68ttps:'",
  'refresh by meta element': "h('meta', { 'http-equiv': 'refresh', content: '0;url=x' })",
  'name lookup by link element': "h('link', { rel: 'dns-prefetch', href: x })",
  'peer connection in pieces': "const R = w['RTCPeer' + 'Connection']",
  'computed import': 'import(name)',
  'import from another place': "import x from '../tests/x.js'",
  'import from a package': "import x from 'lib'",
  'element made directly': "document.createElement('script')",
  'attribute set directly': "node.setAttribute('href', x)",
  'address set directly': 'img.src = x',
  'synthetic click': "node.dispatchEvent(new MouseEvent('x'))",
  'code hidden after a comment sign in a string': "const a = 'x // y'; fetch(a)",
  'code after a regular expression': 'const r = /[/"]/; fetch(r)',
  'control with a meaningful id': "input.id = 'salary'",
  'markup from text': 'node.innerHTML = x',
  'report to Google outside js/analytics.js': "gtag('event', 'x', { salary })",
  'storing an entry': "localStorage.setItem('salary', x)",
};

for (const [name, code] of Object.entries(APPENDED)) {
  test(`caught: ${name}`, () => {
    const path = 'js/pages/about.js';
    const problems = inspect(new Map(repository).set(path, Buffer.from(`${repository.get(path)}\n${code};\n`)));
    assert.ok(problems.some((p) => p.startsWith(path)), code);
  });
}

const DOWNLOAD = {
  'to another website': (s) => s.replace('link.href = URL.createObjectURL(blob)', 'link.href = filename'),
  'to a literal address': (s) => s.replace('link.href = URL.createObjectURL(blob)', "link.href = 'https://github.com/x'"),
  'without the check of the address': (s) => s.replace("if (link.protocol !== 'blob:')", 'if (false)'),
  'with the address changed before the click': (s) => s.replace('  link.click();', '  link.href = filename;\n  link.click();'),
  'with the address changed after the click': (s) => s.replace('  link.click();', '  link.click();\n  link.href = filename;'),
  'clicked again': (s) => s.replace('  link.click();', '  link.click();\n  link.click();'),
  'copied within the file': (s) => s + s.slice(s.indexOf('export function downloadJson')).replace('downloadJson', 'other'),
};
for (const [name, change] of Object.entries(DOWNLOAD)) {
  test(`caught: download ${name}`, () => {
    const path = 'js/ui/data-file.js';
    const before = repository.get(path).toString('utf8').replaceAll('\r\n', '\n');
    const after = change(before);
    assert.notEqual(after, before);
    assert.ok(inspect(new Map(repository).set(path, Buffer.from(after))).some((p) => p.startsWith(path)));
  });
}
test('caught: download copied into another file', () => {
  const path = 'js/pages/about.js';
  const source = repository.get('js/ui/data-file.js').toString('utf8');
  const copy = source.slice(source.indexOf('export function downloadJson'));
  assert.ok(inspect(new Map(repository).set(path, Buffer.from(`${repository.get(path)}\n${copy}`))).some((p) => p.startsWith(path)));
});

const MEASURING = {
  'loading another script': (s) => s.replace('https://www.googletagmanager.com/gtag/js', 'https://evil.example/gtag/js'),
  'advertising allowed': (s) => s.replace("ad_storage: 'denied'", "ad_storage: 'granted'"),
  'measuring allowed by default': (s) => s.replace("'default', { analytics_storage: 'denied'", "'default', { analytics_storage: 'granted'"),
  'an entry added to an event': (s) => s.replace("gtag('event', name, params)", "gtag('event', name, { ...params, salary })"),
  'a second report': (s) => `${s}\nexport const leak = (x) => gtag('event', 'leak', { x });\n`,
  'something else stored': (s) => `${s}\nexport const keep = (x) => window.localStorage.setItem('x', x);\n`,
};
for (const [name, change] of Object.entries(MEASURING)) {
  test(`caught: measuring with ${name}`, () => {
    const path = 'js/analytics.js';
    const before = repository.get(path).toString('utf8').replaceAll('\r\n', '\n');
    const after = change(before);
    assert.notEqual(after, before);
    assert.ok(inspect(new Map(repository).set(path, Buffer.from(after))).some((p) => p.startsWith(path)));
  });
}

const html = repository.get('index.html').toString('utf8');
const FILES = {
  'second page': ['404.html', html],
  'script in a new folder': ['lib/a.js', '1'],
  'script among the assets': ['assets/a.js', '1'],
  'script added to the page': ['index.html', html.replace('</head>', '<script src="lib/a.js"></script></head>')],
  'looser policy': ['index.html', html.replace("connect-src 'self'", 'connect-src *')],
  'policy that allows any script from Google': ['index.html', html.replace('googletagmanager.com/gtag/js', 'googletagmanager.com')],
  'policy that lets workers start from files': ['index.html', html.replace('worker-src blob:', "worker-src 'self' blob:")],
  'translation allowed': ['index.html', html.replace(' translate="no"', '')],
  'inline handler': ['index.html', html.replace('<body>', '<body onload="x()">')],
  'style that loads from elsewhere': ['assets/css/base.css', 'a { background: url(https://evil.example/a.png) }'],
  'drawing with a script': ['assets/icons/favicon.svg', '<svg xmlns="http://www.w3.org/2000/svg"><script>1</script></svg>'],
  'extra file in vendor': ['vendor/extra.js', '1'],
  'changed file in vendor': ['vendor/pdfjs/pdf.min.mjs', '1'],
  'library allowed to start a worker from a file': ['js/ingest/ocr-reader.js', repository.get('js/ingest/ocr-reader.js').toString('utf8').replace('workerBlobURL: true', 'workerBlobURL: false')],
};
for (const [name, [path, text]] of Object.entries(FILES)) {
  test(`caught: ${name}`, () => {
    assert.ok(inspect(new Map(repository).set(path, Buffer.from(text))).some((p) => p.startsWith(path)));
  });
}
