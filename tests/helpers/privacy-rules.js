/**
 * The rules behind tests/privacy.test.js. `inspect(files)` takes the whole repository as a
 * Map(path → Buffer) and returns the problems found; an empty list means all rules hold.
 *
 * It catches the usual ways of sending or storing data and the usual tricks for hiding them. It is
 * not a proof: the policy in index.html and the checks in js/ui/dom.js are separate safeguards.
 */
import { createHash } from 'node:crypto';
import { posix } from 'node:path';
import { lex } from './js-lexer.js';

/* ---------- Pinned values: a change here is a change of the privacy promise ---------- */

export const LINK_HOSTS = ['pisrs.si', 'gov.si', 'zzzs.si', 'uradni-list.si', 'csd-slovenije.si', 'durs.si', 'stat.si', 'github.com', 'makro.si', 'policies.google.com'];

const HTML_TAGS = [
  '<!DOCTYPE html>',
  '<html lang="sl" translate="no">',
  '<head>',
  '<meta charset="utf-8">',
  `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self' 'wasm-unsafe-eval' https://www.googletagmanager.com/gtag/js; style-src 'self'; img-src 'self' blob: data:; font-src 'self'; connect-src 'self' https://*.google-analytics.com; worker-src blob:; form-action 'none'; base-uri 'none'">`,
  '<meta name="referrer" content="no-referrer">',
  '<meta name="google" content="notranslate">',
  '<meta name="viewport" content="width=device-width, initial-scale=1">',
  '<meta name="color-scheme" content="light dark">',
  '<meta name="theme-color" content="#f3f6f4" media="(prefers-color-scheme: light)">',
  '<meta name="theme-color" content="#121715" media="(prefers-color-scheme: dark)">',
  /^<meta name="description" content="[^"<>]*">$/,
  '<title>',
  '<link rel="icon" href="assets/icons/favicon.svg" type="image/svg+xml">',
  '<link rel="preload" href="assets/fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>',
  '<link rel="preload" href="assets/fonts/inter-latin-ext-wght-normal.woff2" as="font" type="font/woff2" crossorigin>',
  '<link rel="stylesheet" href="assets/css/tokens.css">',
  '<link rel="stylesheet" href="assets/css/base.css">',
  '<link rel="stylesheet" href="assets/css/layout.css">',
  '<link rel="stylesheet" href="assets/css/components.css">',
  '<link rel="stylesheet" href="assets/css/porodniska.css">',
  '<link rel="stylesheet" href="assets/css/print.css" media="print">',
  '<script type="module" src="js/app.js">',
  '<body>',
  '<a class="skip-link" id="skip-link" href="#main">',
  '<header class="site-header" id="site-header">',
  '<main class="site-main" id="main" tabindex="-1">',
  '<noscript>',
  '<p>',
  '<footer class="site-footer" id="site-footer">',
  '<div class="visually-hidden" id="live-region" role="status" aria-live="polite">',
];

/** Every file of the repository must match one of these. vendor/ is checked by checksum instead. */
const LAYOUT = [
  /^(index\.html|\.nojekyll|\.gitignore|\.gitattributes|README\.md|LICENSE|CNAME|package\.json)$/,
  /^js\/([a-z-]+\/)*[a-z-]+\.js$/,
  /^assets\/css\/[a-z-]+\.css$/,
  /^assets\/fonts\/[\w-]+\.(woff2|txt)$/,
  /^assets\/icons\/[a-z-]+\.svg$/,
  /^docs\/([\w-]+\/)*[\w-]+\.md$/,
  /^tests\/([a-z-]+\/)*[a-z-]+(\.test)?\.js$/,
  /^tests\/fixtures\/([\w-]+\/)*[\w-]+\.(json|pdf|png|jpg|webp)$/,
  /^tools\/[a-z-]+\.mjs$/,
  /^\.github\/workflows\/[a-z-]+\.yml$/,
];

/**
 * Code that legitimately needs something forbidden. `code` is the exact piece of source, removed
 * once before the rules run; an entry that no longer matches is reported, so the list cannot go stale.
 */
const EXCEPTIONS = [
  { file: 'js/app.js', code: "ROUTES[location.hash] ? location.hash : '#/'", why: 'the router reads which page is open' },
  { file: 'js/app.js', code: 'window.top === window.self', why: 'refuses to run inside a frame of another site' },
  { file: 'js/app.js', code: "document.URL.split('#')[0]", why: 'shows the address of the app to a user who sees it in a frame' },
  // js/analytics.js: the pieces that store the answer about measurement and load the Google tag. All are after consent except readChoice().
  { file: 'js/analytics.js', code: 'JSON.parse(window.localStorage.getItem(CHOICE_KEY))', why: 'reads the earlier answer about measurement' },
  { file: 'js/analytics.js', code: 'window.localStorage.setItem(CHOICE_KEY, JSON.stringify(choice))', why: 'the only thing the app stores: the answer about measurement' },
  { file: 'js/analytics.js', code: 'window.location.hostname === ANALYTICS_HOST', why: 'measures only on the public address' },
  {
    // Kept as one piece on purpose: nothing about consent, advertising or the address of the tag can change unnoticed.
    file: 'js/analytics.js',
    code: `function gtag() {
  window.dataLayer.push(arguments); // the tag expects the arguments object itself, not an array
}

function start() {
  window[\`ga-disable-\${ANALYTICS_ID}\`] = false;
  if (loaded) {
    gtag('consent', 'update', { analytics_storage: 'granted' });
    return;
  }
  loaded = true;
  window.dataLayer = [];
  gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  gtag('consent', 'update', { analytics_storage: 'granted' });
  // Not gtag('config'): the tag configures itself and ignores a second configuration.
  gtag('set', {
    send_page_view: false, // reportPage() does it: the address of a page is behind "#", which reports leave out
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    cookie_prefix: PREFIX, // apart from other sites on the same domain
    cookie_domain: 'none', // this host only
    cookie_expires: ANALYTICS_MONTHS * 30 * 24 * 60 * 60,
    cookie_update: false,
  });
  gtag('js', new Date());
  const script = document.createElement('script');
  script.async = true;
  script.src = \`https://www.googletagmanager.com/gtag/js?id=\${ANALYTICS_ID}\`;
  document.head.append(script);
}

function stop() {
  window[\`ga-disable-\${ANALYTICS_ID}\`] = true;
  if (loaded) gtag('consent', 'update', { analytics_storage: 'denied' });
  for (const [name] of document.cookie.split('; ').map((c) => c.split('='))) {
    if (name.startsWith(\`\${PREFIX}_ga\`)) document.cookie = \`\${name}=; Max-Age=0; Path=/\`;
  }
}`,
    why: 'loads the Google tag when the user agrees; stops it and removes its identifiers when consent is withdrawn',
  },
  {
    file: 'js/analytics.js',
    code: `  const { origin, search } = window.location;
  const address = pageAddress(origin, page.path, reported ? '' : search);
  gtag('set', { page_location: address, page_title: page.title, page_referrer: reported ? reported.address : document.referrer });
  gtag('event', 'page_view');`,
    why: 'reports the open page: a route of this app, its title and where the visitor came from',
  },
  { file: 'js/analytics.js', code: "if (loaded && isGranted()) gtag('event', name, params);", why: 'reports one of EVENTS, checked one line above' },
  { file: 'js/state.js', code: "typeof document !== 'undefined'", why: 'the store is also used by tests without a page' },
  { file: 'js/state.js', code: 'document.dispatchEvent(new CustomEvent(RESET_EVENT))', why: 'announces "Izbriši vse vnose" inside the app' },
  { file: 'js/ui/dom.js', code: "'http://www.w3.org/2000/svg'", why: 'name of the SVG vocabulary, not an address' },
  { file: 'js/ui/dom.js', code: "protocol !== 'https:'", why: 'outsideLink() accepts https addresses only' },
  { file: 'js/ui/dom.js', code: 'document.createElement(tag)', why: 'h() checks the tag against its allow-list first' },
  { file: 'js/ui/dom.js', code: 'document.createElementNS(SVG_NS, tag)', why: 'svg() checks the tag against its allow-list first' },
  { file: 'js/ui/dom.js', code: "'srcdoc', 'srcset', 'ping', 'action', 'formaction', 'http-equiv',", why: 'the list of attributes h() refuses' },
  { file: 'js/ui/dom.js', code: 'node.setAttribute(key, value === true', why: 'h() has checked the attribute one line above' },
  { file: 'js/ui/dom.js', code: 'node.setAttribute(key, String(value))', why: 'svg() has checked the attribute one line above' },
  { file: 'js/ui/dom.js', code: "node.setAttribute('autocomplete', 'off')", why: 'keeps the browser from remembering entries' },
  { file: 'js/ui/dom.js', code: "node.setAttribute('href', url)", why: 'outsideLink() has checked the host' },
  { file: 'js/ui/dom.js', code: "node.setAttribute('target', '_blank')", why: 'outside links open in a new tab' },
  { file: 'js/ui/dom.js', code: "node.setAttribute('rel', 'noopener noreferrer')", why: 'outside links pass on no information' },
  {
    // Kept as one piece on purpose: the address is made from a Blob and checked before the click, so
    // changing any line ends the exception, and a second download elsewhere is not covered.
    file: 'js/ui/data-file.js',
    code: `  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  if (link.protocol !== 'blob:') throw new TypeError('Only files made on this page can be saved');
  link.click();`,
    why: '"Izvozi vnose": hands a file made on this page to the browser\'s download, only when the user clicks',
  },
  { file: 'js/ui/data-file.js', code: "new Set(['__proto__', 'constructor', 'prototype'])", why: 'the keys refused in imported files' },
  { file: 'js/ingest/ocr-reader.js', code: "new URL('../../vendor/tesseract/', import.meta.url).href", why: "address of this site's own copy of the text recognition library" },
  { file: 'js/ingest/pdf-reader.js', code: "new URL('../../vendor/pdfjs/', import.meta.url).href", why: "address of this site's own copy of the PDF library" },
  {
    file: 'js/ingest/ocr-reader.js',
    code: `  const Native = window.Worker;
  let native = null;
  let address = null;
  window.Worker = class extends Native {
    constructor(url, init) {
      super(url, init);
      native = this;
      address = String(url);
    }
  };
  try {
    return { ready: library.createWorker('slv', library.OEM.LSTM_ONLY, options), native, address };
  } finally {
    window.Worker = Native;`,
    why: 'keeps hold of the worker the recognition library starts, so that it can be stopped at once; no other worker is started',
  },
  { file: 'js/ingest/image-size.js', code: 'String.fromCharCode(...new Uint8Array(data.buffer, at, length))', why: 'recognises picture formats by their first bytes' },
  { file: 'js/ingest/statement-reader.js', code: 'String.fromCharCode(...head)', why: 'recognises a PDF by its first bytes' },
];

/** Settings of the vendor libraries that keep them from contacting servers, storing files or starting workers from files. */
const REQUIRED = {
  'js/ingest/ocr-reader.js': ['workerBlobURL: true', "cacheMethod: 'none'", 'workerPath: `${VENDOR}', 'corePath: `${VENDOR}', 'langPath: `${VENDOR}'],
  'js/ingest/pdf-reader.js': ['wasmUrl: `${VENDOR}', 'useWorkerFetch: false', 'workerSrc = `${VENDOR}'],
};

/* ---------- Rules for JavaScript ---------- */

/** Words that have no business in this app, neither in code nor inside a string. */
const WORDS = [
  /\b(fetch|XMLHttpRequest|WebSocket\w*|WebTransport|EventSource|sendBeacon|importScripts|BroadcastChannel|postMessage)\b/i,
  /\b(Shared|Service)?Worker\b/,
  /\w*RTC\w*/,
  /\b(localStorage|sessionStorage|indexedDB|caches|cookieStore|cookie|serviceWorker|showSaveFilePicker|showOpenFilePicker|showDirectoryPicker)\b/i,
  /\b(navigator|location|history|pushState|replaceState|navigation|globalThis|frames|opener)\b/,
  /\b(eval|Function|Reflect|__proto__|atob|fromCharCode|fromCodePoint|unescape)\b/,
  /\.\s*constructor\b|\bconstructor\b(?!\s*\()/, // a class may define one, nothing may reach for one
  /\b(decodeURI|decodeURIComponent|contentWindow|contentDocument|defaultView|ownerDocument|getRootNode)\b/,
  /\b(innerHTML|outerHTML|insertAdjacentHTML|setHTMLUnsafe|DOMParser|createContextualFragment|srcdoc)\b/,
  /\b(http-equiv|prefetch|preconnect|dns-prefetch|prerender|speculationrules|ping|formaction)\b/i,
  /\b(Image|Audio|FontFace|PasswordCredential|PaymentRequest|Notification|console)\b(?=\s*[(.])/,
];

/** Applied to code only; strings appear as "0", "1" … */
const CODE = [
  ['window used other than for its few allowed members', /(?<![.\w])window\b(?!\s*:)(?!\.(addEventListener|scrollTo|print)\b)/],
  ['document used other than for its few allowed members', /(?<![.\w])document\b(?!\.(addEventListener|getElementById|querySelector|querySelectorAll|createElement|documentElement|body|title)\b)/],
  ['another name for the global object', /(?<![.\w])self\b|(?<![.\w])(top|parent)\s*\[|\.view\b/],
  ['opens or submits', /(?<![.\w])open\s*\(|\.(click|submit|requestSubmit|dispatchEvent)\b/],
  ['sets an address or a name', /(?<!\bthis)\.(src|srcset|href|action|ping|rel|target|httpEquiv|name|autocomplete|protocol|host|hostname)\s*=(?!=)/],
  ['id of a control not made with uid()', /\.id\s*=(?!=)(?!\s*uid\("\d+"\))/],
  ['text joined from pieces of text', /"\d+"\s*\+\s*T?"\d+"|\("\d+"\)|"\d+"\s*\.\s*concat\b/],
  ['address with inserted values', /\burl\s*:\s*(T"|"\d+"\s*[+.]|[\w.]+\s*\+)/],
  ['script created from text', /\bset(Timeout|Interval)\s*\(\s*T?"/],
  ['reports to Google outside js/analytics.js', /\bgtag\b|\bdataLayer\b/],
  ['import.meta', /\bimport\s*\.\s*meta\b/],
];

function inspectScript(path, original, files) {
  let source = original.replaceAll('\r\n', '\n');
  const problems = [];
  const add = (what, found = '') => problems.push(`${path}: ${what}${found ? `: ${found.trim().slice(0, 80)}` : ''}`);

  for (const text of REQUIRED[path] ?? []) if (!source.includes(text)) add('required setting is missing', text);
  for (const { file, code: snippet } of EXCEPTIONS) {
    if (file !== path) continue;
    if (!source.includes(snippet)) add('exception no longer matches anything', snippet);
    source = source.replace(snippet, () => 'excepted');
  }

  let lexed;
  try {
    lexed = lex(source);
  } catch (error) {
    add(`cannot be checked (${error.message})`);
    return problems;
  }
  const { code, strings } = lexed;
  const str = (index) => strings[Number(index)];

  for (const pattern of WORDS) {
    for (const text of [code, ...strings]) {
      const match = pattern.exec(text);
      if (match) add('forbidden word', match[0]);
    }
  }
  for (const [what, pattern] of CODE) {
    // T"5"("7") is a template with a bare string inside; f("7") is an ordinary call.
    const text = what.startsWith('text joined') ? code.replace(/(?<!T"\d+"(\([^()]*\))*)\("(\d+)"\)/g, '( "$2" )') : code;
    const match = pattern.exec(text);
    if (match) add(what, text.slice(Math.max(0, match.index - 10), match.index + 50));
  }
  for (const name of ['top', 'parent']) {
    const declared = new RegExp(String.raw`\b(const|let)\s+${name}\b|\([^()]*\b${name}\b[^()]*\)\s*(=>|\{)|\b${name}\s*=>`).test(code);
    if (new RegExp(String.raw`(?<![.\w])${name}\b(?!\s*:)`).test(code) && !declared) add('another name for the global object', name);
  }

  // Addresses: only complete literals with an allowed host, never joined with anything.
  strings.forEach((text, index) => {
    if (/\\(x|u00[0-7]|u\{|[0-7])/i.test(text)) add('characters hidden behind escapes', text);
    if (!/http|\/\/|\\\/|\\\\/i.test(text)) return;
    const url = /^https:\/\/([a-z0-9.-]+)\/[^\s\\\u0000]*$/.exec(text);
    const known = url && LINK_HOSTS.some((host) => url[1] === host || url[1].endsWith(`.${host}`));
    const joined = new RegExp(`(\\+\\s*T?"${index}")|("${index}"\\s*[+.[])`).test(code);
    if (!known || joined) add('address that is not a complete link to an allowed host', text);
  });

  // Elements and attributes are made in js/ui/dom.js; elsewhere only a canvas for reading images.
  for (const [, arg] of code.matchAll(/\bcreateElement\w*\s*\(\s*(?:"(\d+)"\s*\))?/g)) {
    if (arg === undefined || str(arg) !== 'canvas') add('element created outside js/ui/dom.js', arg && str(arg));
  }
  for (const [, arg] of code.matchAll(/\bsetAttribute\w*\b(?:\s*\(\s*"(\d+)"\s*,)?/g)) {
    if (arg === undefined || !/^aria-[a-z]+$/.test(str(arg))) add('attribute set outside js/ui/dom.js', arg && str(arg));
  }
  for (const [, arg] of code.matchAll(/\bhref"?\s*:\s*T?"(\d+)"/g)) if (!/^#\/[a-z-]*$/.test(str(arg))) add('link to outside not made with externalLink()', str(arg));

  // Modules: complete relative paths to scanned files; vendor/ only from js/ingest/.
  const specs = [];
  const rest = code
    .replace(/\bimport\s*\(\s*"(\d+)"\s*\)/g, (_, n) => { specs.push(str(n)); return ''; })
    .replace(/\bfrom\s*"(\d+)"/g, (_, n) => { specs.push(str(n)); return ''; })
    .replace(/\bimport\s*"(\d+)"/g, (_, n) => { specs.push(str(n)); return ''; });
  if (/\bimport\s*\(/.test(rest)) add('import() of a computed address');
  for (const spec of specs) {
    const target = posix.normalize(posix.join(posix.dirname(path), spec));
    const place = target.startsWith('js/') || (path.startsWith('js/ingest/') && target.startsWith('vendor/'));
    if (!/^\.\.?\//.test(spec) || !place || !files.has(target)) add('import from an unexpected place', spec);
  }
  return problems;
}

/* ---------- Other files ---------- */

function inspectHtml(path, text) {
  const tags = text.replace(/<!--[\s\S]*?-->/g, '').match(/<[^/][^>]*>/g) ?? [];
  const problems = [];
  for (let i = 0; i < Math.max(tags.length, HTML_TAGS.length); i++) {
    const expected = HTML_TAGS[i];
    const same = expected instanceof RegExp ? expected.test(tags[i] ?? '') : expected === tags[i];
    if (!same) {
      problems.push(`${path}: expected ${expected ?? 'nothing more'}, found ${tags[i] ?? 'nothing'}`);
      break;
    }
  }
  return problems;
}

function inspectCss(path, text) {
  const found = [...text.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/@import|image-set|\bsrc\([^)]*\)|url\([^)]*\)|https?:|\/\/|\\[0-9a-f]/gi)].map((m) => m[0]);
  return found.filter((f) => !/^url\("\.\.\/fonts\/[\w-]+\.woff2"\)$/.test(f)).map((f) => `${path}: loads a file or uses escapes: ${f}`);
}

function inspectSvg(path, text) {
  const match = /<(script|style|foreignObject|image|use|a|animate|set)\b|\son\w+\s*=|href|<!|url\(|javascript/i.exec(text)
    ?? /(https?:)?\/\//i.exec(text.replace(' xmlns="http://www.w3.org/2000/svg"', ''));
  return match ? [`${path}: active or external content: ${match[0]}`] : [];
}

/** Every file in vendor/ must be in the table of vendor/README.md with the same size and SHA-256, and the other way round. */
function inspectVendor(files) {
  const listed = new Map();
  for (const [, name, bytes, sum] of files.get('vendor/README.md')?.toString('utf8').matchAll(/^\| `([^`]+)` \|[^|]*\| (\d+) \| `([0-9a-f]{64})` \|$/gm) ?? []) {
    listed.set(`vendor/${name}`, { bytes: Number(bytes), sum });
  }
  const problems = [];
  for (const [path, data] of files) {
    if (!path.startsWith('vendor/') || path === 'vendor/README.md') continue;
    const entry = listed.get(path);
    if (!entry) problems.push(`${path}: not listed in vendor/README.md`);
    else if (data.length !== entry.bytes || createHash('sha256').update(data).digest('hex') !== entry.sum) problems.push(`${path}: differs from the checksum in vendor/README.md`);
    listed.delete(path);
  }
  for (const path of listed.keys()) problems.push(`${path}: listed in vendor/README.md but missing`);
  return problems;
}

/** @param {Map<string, Buffer>} files @returns {string[]} */
export function inspect(files) {
  const problems = [];
  for (const required of ['index.html', '.nojekyll', 'vendor/README.md', ...EXCEPTIONS.map((e) => e.file), ...Object.keys(REQUIRED)]) {
    if (!files.has(required)) problems.push(`${required}: missing`);
  }
  for (const [path, data] of files) {
    if (path.startsWith('vendor/')) continue;
    if (!LAYOUT.some((pattern) => pattern.test(path))) {
      problems.push(`${path}: unexpected file`);
      continue;
    }
    const text = () => data.toString('utf8');
    if (path.endsWith('.html')) problems.push(...inspectHtml(path, text()));
    else if (path.endsWith('.css')) problems.push(...inspectCss(path, text()));
    else if (path.endsWith('.svg')) problems.push(...inspectSvg(path, text()));
    else if (path.startsWith('js/')) problems.push(...inspectScript(path, text(), files));
  }
  return [...problems, ...inspectVendor(files)];
}
