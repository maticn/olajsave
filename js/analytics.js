/**
 * Visit measurement with Google Analytics 4. The only file that may contact another server or store
 * anything in the browser; tests/helpers/privacy-rules.js pins the pieces that do.
 *
 * - Nothing is loaded from Google and nothing is stored before the user agrees ("basic" consent mode).
 * - Only the events in EVENTS can be sent, with the listed values only. Entries and results never are.
 * - Advertising storage and personalisation stay denied whatever the user chooses.
 * - Works only on ANALYTICS_HOST, so development and copies of the site are not counted.
 */
import { ANALYTICS_HOST, ANALYTICS_ID, ANALYTICS_MONTHS } from './config.js';

const CALCULATORS = ['dohodnina', 'porodniska'];

/** Everything that can be reported besides page views: name → parameter → allowed values. */
export const EVENTS = {
  calculator_start: { calculator: CALCULATORS },
  calculator_result: { calculator: CALCULATORS },
  statement_read: { outcome: ['success', 'failed'] },
  entries_export: { calculator: CALCULATORS },
  entries_import: { calculator: CALCULATORS },
  page_print: {},
};

const CHOICE_KEY = 'olajsave-merjenje';
const PREFIX = 'olajsave';
const listeners = new Set();
const sentOnce = new Set();
let choice = null; // { granted, on } or null while the user has not answered
let loaded = false;
let page = null; // the open page, kept so that it can be reported once the user agrees
let reported = null; // address of the last reported page

/** @param {{granted: boolean, on: string}|null} saved @param {Date} now @returns {boolean} false: ask (again) */
export function isValidChoice(saved, now) {
  if (typeof saved?.granted !== 'boolean' || typeof saved.on !== 'string') return false;
  const asked = new Date(saved.on);
  const expires = new Date(saved.on);
  expires.setMonth(expires.getMonth() + ANALYTICS_MONTHS);
  return asked <= now && now < expires;
}

/* ---------- The choice, kept on the device ---------- */

function readChoice() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(CHOICE_KEY));
    return isValidChoice(saved, new Date()) ? saved : null;
  } catch {
    return null; // storage is blocked or damaged: ask
  }
}

function saveChoice() {
  try {
    window.localStorage.setItem(CHOICE_KEY, JSON.stringify(choice));
  } catch { /* storage is blocked: the choice holds until the page is closed */ }
}

/** Whether visits are measured on this address at all. */
export const isMeasured = () => window.location.hostname === ANALYTICS_HOST;

/** @returns {boolean|null} null = not answered yet */
export const isGranted = () => choice?.granted ?? null;

/** Called after every change of the choice. @param {() => void} fn @returns {() => void} stops it */
export function onChoice(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Stores the answer of the user and starts or stops measuring at once. @param {boolean} granted */
export function choose(granted) {
  choice = { granted, on: new Date().toISOString() };
  saveChoice();
  apply();
}

function apply() {
  if (isGranted()) {
    start();
    reportPage();
  } else {
    stop();
  }
  listeners.forEach((fn) => fn());
}

/** Reads the earlier answer; call once when the app starts. */
export function initAnalytics() {
  if (!isMeasured()) return;
  choice = readChoice();
  if (isGranted()) start();
  // The user may change the answer in another tab.
  window.addEventListener('storage', (e) => {
    if (e.key !== CHOICE_KEY && e.key !== null) return;
    choice = readChoice();
    apply();
  });
}

/* ---------- Google tag ---------- */

function gtag() {
  window.dataLayer.push(arguments); // the tag expects the arguments object itself, not an array
}

function start() {
  window[`ga-disable-${ANALYTICS_ID}`] = false;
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
  script.src = `https://www.googletagmanager.com/gtag/js?id=${ANALYTICS_ID}`;
  document.head.append(script);
}

function stop() {
  window[`ga-disable-${ANALYTICS_ID}`] = true;
  if (loaded) gtag('consent', 'update', { analytics_storage: 'denied' });
  for (const [name] of document.cookie.split('; ').map((c) => c.split('='))) {
    if (name.startsWith(`${PREFIX}_ga`)) document.cookie = `${name}=; Max-Age=0; Path=/`;
  }
}

/** Address of a page as reported: the part behind "#" as a path. Of the query only campaign marks (utm_…) are kept. */
export function pageAddress(origin, path, search = '') {
  const campaign = new URLSearchParams([...new URLSearchParams(search)].filter(([key]) => /^utm_[a-z_]+$/.test(key))).toString();
  return `${origin}${path}${campaign && `?${campaign}`}`;
}

/* ---------- Reporting ---------- */

function reportPage() {
  if (!page || !isMeasured() || !isGranted() || reported?.path === page.path) return;
  const { origin, search } = window.location;
  const address = pageAddress(origin, page.path, reported ? '' : search);
  gtag('set', { page_location: address, page_title: page.title, page_referrer: reported ? reported.address : document.referrer });
  gtag('event', 'page_view');
  reported = { path: page.path, address };
}

/**
 * Tells which page is open. Reported once per visit to the page, and only with consent.
 * @param {string} path "/", "/dohodnina" …
 * @param {string} title
 */
export function pageOpened(path, title) {
  page = { path, title };
  reportPage();
}

/**
 * Reports one of EVENTS; does nothing without consent. Never pass anything the user has entered:
 * values outside the list are refused.
 * @param {keyof typeof EVENTS} name
 * @param {Record<string, string>} [params]
 */
export function track(name, params = {}) {
  const allowed = Object.hasOwn(EVENTS, name) ? EVENTS[name] : null;
  const keys = Object.keys(params);
  if (!allowed || keys.length !== Object.keys(allowed).length || !keys.every((key) => Object.hasOwn(allowed, key) && allowed[key].includes(params[key]))) {
    throw new TypeError(`Event ${name} is not allowed with these values`);
  }
  if (loaded && isGranted()) gtag('event', name, params);
}

/** Like track(), but only the first time until the page is closed. */
export function trackOnce(name, params = {}) {
  const key = [name, ...Object.values(params)].join(' ');
  if (sentOnce.has(key)) return;
  track(name, params);
  if (loaded && isGranted()) sentOnce.add(key);
}
