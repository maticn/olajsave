/**
 * Tiny DOM helpers and the only place where elements are created. Text always goes in as text
 * nodes, so user input can never become markup. Elements and attributes that could load, send or
 * navigate are refused here, whatever the caller passes.
 */
import { LINK_HOSTS } from '../config.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Everything the app uses. Do not add elements that load, embed or submit (script, iframe, link, form …). */
const TAGS = new Set(['a', 'button', 'caption', 'dd', 'details', 'div', 'dl', 'dt', 'fieldset', 'h1', 'h2', 'h3', 'h4', 'img',
  'input', 'label', 'legend', 'li', 'nav', 'ol', 'option', 'p', 'progress', 'section', 'select', 'span', 'strong', 'summary',
  'table', 'tbody', 'td', 'th', 'thead', 'tr', 'ul']);
const SVG_TAGS = new Set(['svg', 'path']);
const TYPED = new Set(['input', 'select', 'textarea']);
/** Attributes that run code, load something or lead elsewhere. `href` and `src` have rules of their own. */
const REFUSED = new Set(['srcdoc', 'srcset', 'ping', 'action', 'formaction', 'http-equiv', 'rel', 'download', 'xlink:href', 'is', 'nonce', 'form', 'background', 'poster', 'data', 'manifest']);

function checkAttribute(tag, key, value) {
  const name = key.toLowerCase();
  const refuse = () => { throw new TypeError(`<${tag}>: ${key}="${value}" is not allowed`); };
  if (/^on/.test(name) || /html$/.test(name) || name === 'style' || REFUSED.has(name)) refuse();
  if (name === 'href' && !(tag === 'a' && /^#\/[a-z-]*$/.test(value))) refuse();
  if (name === 'src' && !(tag === 'img' && /^blob:/.test(value))) refuse();
  if (name === 'target' && value !== '_top') refuse();
  if (TYPED.has(tag)) {
    if ((name === 'id' || name === 'name') && !/^field-\d+$/.test(value)) refuse(); // reason: uid() in components.js
    if (name === 'autocomplete' && value !== 'off') refuse();
  }
}

function append(node, children) {
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false || child === true) continue;
    node.append(child instanceof Node ? child : String(child));
  }
  return node;
}

/**
 * Creates an HTML element.
 *
 *   h('p', { class: 'muted', id: 'x' }, 'Besedilo ', h('strong', null, 'krepko'))
 *   h('button', { type: 'button', onClick: () => … }, 'Klik')
 *
 * Props: `class`, `dataset: {}`, `style: {}` (object only; set through the CSSOM because the
 * CSP forbids style attributes; custom properties allowed), `onXxx: fn` (listener), `value`,
 * `checked` (set as properties), anything else as an attribute.
 * `null`, `undefined` and `false` skip the prop; `true` sets an empty attribute.
 * For aria-* pass strings: `'aria-expanded': 'false'`.
 *
 * Throws for tags outside TAGS and for attributes that could load, send or navigate. `href` takes
 * in-app addresses only ("#/dohodnina"); for other websites use externalLink() in components.js.
 * Form controls always get autocomplete="off".
 *
 * @param {string} tag
 * @param {object|null} [props]
 * @param {...(Node|string|number|null|false|Array)} children falsy children are skipped, 0 is kept
 * @returns {HTMLElement}
 */
export function h(tag, props, ...children) {
  if (!TAGS.has(tag)) throw new TypeError(`<${tag}> is not allowed`);
  const node = document.createElement(tag);
  if (TYPED.has(tag)) node.setAttribute('autocomplete', 'off');
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === null || value === undefined || value === false) continue;
    if (/^on[A-Z]/.test(key)) {
      if (typeof value !== 'function') throw new TypeError(`${key} must be a function`);
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (key === 'dataset') {
      Object.assign(node.dataset, value);
    } else if (key === 'style') {
      if (typeof value !== 'object') throw new TypeError('style must be an object');
      for (const [name, v] of Object.entries(value)) {
        if (/url|image-set/i.test(v)) throw new TypeError('style must not refer to files');
        if (name.startsWith('--')) node.style.setProperty(name, v);
        else node.style[name] = v;
      }
    } else if (key === 'value' || key === 'checked') {
      node[key] = value;
    } else {
      checkAttribute(tag, key, String(value));
      node.setAttribute(key, value === true ? '' : String(value));
    }
  }
  return append(node, children);
}

/**
 * Creates a link to another website. The only place that sets such an address: https only, hosts
 * from LINK_HOSTS only, new tab, no referrer. Views use externalLink() in components.js.
 * @param {string} url
 * @param {string} className
 * @param {...(Node|string)} children
 */
export function outsideLink(url, className, ...children) {
  const { protocol, hostname, username, port } = new URL(url);
  if (protocol !== 'https:' || username || port || !LINK_HOSTS.some((host) => hostname === host || hostname.endsWith(`.${host}`))) {
    throw new TypeError(`Links to ${url} are not allowed`);
  }
  const node = h('a', { class: className }, children);
  node.setAttribute('href', url);
  node.setAttribute('target', '_blank');
  node.setAttribute('rel', 'noopener noreferrer');
  return node;
}

/** Creates an SVG element (icons only). @returns {SVGElement} */
export function svg(tag, attrs, ...children) {
  if (!SVG_TAGS.has(tag)) throw new TypeError(`<${tag}> is not allowed`);
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs ?? {})) {
    checkAttribute(tag, key, String(value));
    node.setAttribute(key, String(value));
  }
  return append(node, children);
}

/** Removes all children. @template {Node} T @param {T} node @returns {T} the same node */
export function clear(node) {
  node.replaceChildren();
  return node;
}

/** Replaces all children; accepts the same children as h(). @returns {Element} the same node */
export function render(node, ...children) {
  return append(clear(node), children);
}
