/** Application shell: header, footer, hash router and the "Izbriši vse vnose" action. */
import { APP_NAME, APP_TAGLINE, APP_UPDATED, APP_VERSION, MAKER_URL, REPO_URL } from './config.js';
import { RESET_EVENT, resetAll } from './state.js';
import { clear, h, outsideLink, svg } from './ui/dom.js';
import { icon } from './ui/icons.js';
import { announce, button, externalLink, toast } from './ui/components.js';
import { formatDate } from './ui/format.js';
import { initAnalytics, pageOpened, track } from './analytics.js';
import { consentBar } from './ui/consent.js';
// Everything is imported up front so that the app keeps working after going offline.
import * as home from './pages/home.js';
import * as privacy from './pages/privacy.js';
import * as about from './pages/about.js';
import * as porodniska from './features/porodniska/view.js';
import * as dohodnina from './features/dohodnina/view.js';

const ROUTES = {
  '#/': { title: null, page: home },
  '#/dohodnina': { title: 'Olajšava za otroke', page: dohodnina, nav: true },
  '#/porodniska': { title: 'Porodniška', page: porodniska, nav: true },
  '#/zasebnost': { title: 'Zasebnost', page: privacy, nav: true },
  '#/o-izracunih': { title: 'O izračunih', page: about },
};

const main = document.getElementById('main');
const header = document.getElementById('site-header');
const footer = document.getElementById('site-footer');
const navLinks = Object.entries(ROUTES).filter(([, r]) => r.nav).map(([href, r]) => h('a', { href }, r.title));
let unmount = null;

/* ---------- Frame ---------- */

/** Asks for a second click instead of opening a dialog. */
function resetButton() {
  const LABEL = 'Izbriši vse vnose';
  let timer = null;
  const btn = button({ label: LABEL, icon: 'trash', variant: 'danger', small: true, onClick: () => {
    if (timer === null) {
      btn.classList.add('is-armed');
      btn.lastChild.textContent = 'Res izbrišem vse?';
      announce('Za izbris vseh vnosov gumb pritisnite še enkrat.');
      timer = setTimeout(disarm, 5000);
    } else {
      disarm();
      resetAll();
      toast('Vsi vnosi so izbrisani.');
    }
  } });
  function disarm() {
    clearTimeout(timer);
    timer = null;
    btn.classList.remove('is-armed');
    btn.lastChild.textContent = LABEL;
  }
  return btn;
}

/** The mark from assets/icons/favicon.svg; its dot is drawn in CSS. */
function brandMark() {
  return h('span', { class: 'brand__mark' }, svg('svg', {
    viewBox: '0 0 32 32', width: 32, height: 32, fill: 'none', stroke: 'currentColor', 'stroke-width': 2.6, 'stroke-linecap': 'round', 'aria-hidden': 'true', focusable: 'false',
  }, svg('path', { d: 'M9 11h14M9 16h9M9 21h5' })));
}

/** Signature of the maker: the mark unfolds into the name under the pointer. Opens in a new tab. */
function makerLink() {
  const mark = svg('svg', { class: 'makro__mark', viewBox: '0 0 48 40', width: 36, height: 30, 'aria-hidden': 'true', focusable: 'false' },
    svg('path', { class: 'makro__disc', d: 'M9 15a13 13 0 1 0 26 0a13 13 0 1 0 -26 0z' }),
    svg('path', { class: 'makro__m', d: 'M15.5 21.5V8.8l6.5 9 6.5-9v12.7', fill: 'none', 'stroke-width': 1.8, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }),
    svg('path', { class: 'makro__dot', d: 'M10.2 34.5a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0z' }),
    svg('path', { class: 'makro__dot makro__dot--lift', d: 'M16.6 33a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0z' }),
    svg('path', { class: 'makro__dot', d: 'M24.2 33.5a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0 -5.6 0z' }),
    svg('path', { class: 'makro__dot makro__dot--lift', d: 'M32.3 31a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0 -6.4 0z' }),
    svg('path', { class: 'makro__dot', d: 'M39.6 25.5a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0z' }));
  return outsideLink(MAKER_URL, 'makro no-print', mark,
    h('span', { class: 'makro__word' }, 'MAKRO', h('span', { class: 'makro__tld' }, '.si')),
    h('span', { class: 'visually-hidden' }, ', izdelava strani (odpre se v novem zavihku)'));
}

function buildFrame() {
  const topbar = h('div', { class: 'wrap topbar' },
    h('a', { class: 'brand', href: '#/' }, brandMark(),
      h('span', { class: 'brand__text' }, h('span', { class: 'brand__name' }, APP_NAME), h('span', { class: 'brand__tagline' }, APP_TAGLINE))),
    h('nav', { class: 'site-nav', 'aria-label': 'Glavna navigacija' }, navLinks),
    resetButton());
  const strip = h('div', { class: 'trust-strip' }, h('div', { class: 'wrap' }, icon('lock', 16),
    h('p', null, h('strong', null, 'Vaši vnosi ostanejo v brskalniku.'), ' Ne pošiljamo in ne shranjujemo jih. ',
      h('a', { href: '#/zasebnost' }, 'Kako lahko to preverim?'))));
  header.append(topbar, strip);

  footer.append(h('div', { class: 'wrap' },
    h('div', { class: 'site-footer__text' },
      h('p', { class: 'site-footer__privacy' }, icon('lock', 18), 'Vaših vnosov ne pošiljamo in ne shranjujemo.'),
      h('p', null, 'Izračuni so informativni in niso pravni ali davčni nasvet. ', h('a', { href: '#/o-izracunih' }, 'O izračunih in omejitev odgovornosti')),
      h('p', { class: 'site-footer__meta' }, h('span', null, `Različica ${APP_VERSION}, posodobljeno ${formatDate(APP_UPDATED)}`),
        h('a', { href: '#/zasebnost' }, 'Zasebnost in piškotki'),
        REPO_URL && externalLink({ label: 'Izvorna koda', url: REPO_URL }))),
    makerLink()));
  footer.after(consentBar());

  // Sticky offsets depend on how the header text wraps.
  const root = document.documentElement.style;
  new ResizeObserver(() => {
    root.setProperty('--topbar-h', `${topbar.offsetHeight}px`);
    root.setProperty('--strip-h', `${strip.offsetHeight}px`);
    root.setProperty('--header-h', `${header.offsetHeight}px`);
  }).observe(header);
}

/* ---------- Router ---------- */

function show({ focus }) {
  const address = ROUTES[location.hash] ? location.hash : '#/';
  const route = ROUTES[address];
  unmount?.();
  clear(main);
  unmount = route.page.mount(main) ?? null;
  document.title = route.title ? `${route.title} – ${APP_NAME}` : `${APP_NAME} – ${APP_TAGLINE}`;
  pageOpened(address.slice(1), document.title);
  for (const link of navLinks) {
    if (ROUTES[link.getAttribute('href')] === route) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (focus) {
    window.scrollTo(0, 0);
    main.querySelector('h1')?.focus({ preventScroll: true });
  }
}

/* ---------- Start ---------- */

function start() {
  initAnalytics();
  buildFrame();
  show({ focus: false });
  window.addEventListener('hashchange', () => show({ focus: true }));
  document.addEventListener(RESET_EVENT, () => show({ focus: false }));

  // Coming back with the Back button can revive the page from memory with all entries still in it.
  window.addEventListener('pageshow', (e) => { if (e.persisted) resetAll(); });

  // A plain "#main" link would be taken for a route.
  document.getElementById('skip-link').addEventListener('click', (e) => {
    e.preventDefault();
    main.focus();
  });

  // A file dropped outside a dropzone must not replace the page (and lose the entries).
  for (const type of ['dragover', 'drop']) window.addEventListener(type, (e) => e.preventDefault());

  // Explanations are printed even when collapsed on screen.
  let openedForPrint = [];
  window.addEventListener('beforeprint', () => {
    track('page_print');
    openedForPrint = [...document.querySelectorAll('details:not([open])')];
    openedForPrint.forEach((d) => { d.open = true; });
  });
  window.addEventListener('afterprint', () => openedForPrint.forEach((d) => { d.open = false; }));
}

/**
 * Inside a frame another website could surround the app with its own content and mislead the user
 * about where the entries go. A <meta> policy cannot forbid framing, so the app does not start there.
 */
function refuseFrame() {
  document.getElementById('skip-link').remove();
  clear(main).append(h('div', { class: 'stack' },
    h('h1', null, `${APP_NAME}: stran odprite neposredno`),
    h('p', null, 'Ta stran je prikazana znotraj druge spletne strani. Zaradi varnosti vaših podatkov tu ne deluje.'),
    h('p', null, h('a', { href: '#/', target: '_top' }, 'Odprite jo neposredno')),
    h('p', null, 'Če se povezava ne odpre, v naslovno vrstico brskalnika prepišite: ', h('strong', null, document.URL.split('#')[0]))));
}

if (window.top === window.self) start();
else refuseFrame();
