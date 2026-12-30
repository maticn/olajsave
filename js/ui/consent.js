/** Asking for consent to visit measurement, and changing the answer later. Both answers look the same on purpose. */
import { choose, isGranted, isMeasured, onChoice } from '../analytics.js';
import { h, render } from './dom.js';
import { announce, button } from './components.js';

/** Bar at the bottom of the window until the user answers. It does not cover the footer and does not block the page. */
export function consentBar() {
  const bar = h('section', { class: 'consent no-print', 'aria-label': 'Dovoljenje za merjenje obiska' },
    h('div', { class: 'wrap' },
      h('p', null, h('strong', null, 'Smemo šteti obisk?'), ' Z Google Analytics bi radi videli, koliko ljudi stran uporablja in kateri izračun. Uporablja piškotke. Vaših vnosov in rezultatov ne pošiljamo. ',
        h('a', { href: '#/zasebnost' }, 'Kaj merimo')),
      h('div', { class: 'consent__actions' },
        button({ label: 'Ne dovolim', onClick: () => answer(false) }),
        button({ label: 'Dovolim', onClick: () => answer(true) }))));
  const sync = () => { bar.hidden = !isMeasured() || isGranted() !== null; };
  onChoice(sync);
  sync();
  return bar;
}

function answer(granted) {
  choose(granted);
  announce(granted ? 'Merjenje obiska je dovoljeno.' : 'Obiska ne merimo.');
}

/** Current answer with a button to change it, for the privacy page. @returns {{node: HTMLElement, destroy: () => void}} */
export function consentControl() {
  const status = h('p');
  const action = h('div', { class: 'row' });
  const node = h('div', { class: 'stack' }, status, action);
  function sync() {
    const granted = isGranted();
    if (!isMeasured()) {
      status.textContent = 'Na tem naslovu obiska ne merimo.';
      return;
    }
    render(status, 'Vaša izbira: ', h('strong', null, granted === null ? 'niste še izbrali, zato obiska ne merimo.' : granted ? 'merjenje je dovoljeno.' : 'merjenje ni dovoljeno.'));
    const change = (label, value) => button({ label, onClick: () => {
      answer(value);
      action.querySelector('button')?.focus();
    } });
    render(action, granted !== false && change(granted ? 'Prekliči dovoljenje' : 'Ne dovolim', false), granted !== true && change('Dovolim', true));
  }
  sync();
  return { node, destroy: onChoice(sync) };
}
