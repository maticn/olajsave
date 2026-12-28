import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { badge } from '../ui/components.js';

function featureCard({ href, iconName, title, text, need, get, action }) {
  return h('a', { class: 'home-card', href },
    h('span', { class: 'home-card__icon' }, icon(iconName, 24)),
    h('h2', null, title), h('p', null, text),
    h('dl', null, h('div', null, h('dt', null, 'Pripravite'), h('dd', null, need)), h('div', null, h('dt', null, 'Izveste'), h('dd', null, get))),
    h('span', { class: 'home-card__go' }, action, icon('arrowRight', 18)));
}

const fact = (iconName, title, text) => h('li', null, h('span', { class: 'facts__icon' }, icon(iconName)), h('strong', null, title), h('p', null, text));

/**
 * What a result looks like, with made-up numbers. Decorative: screen readers skip it, and both cards are marked "Primer".
 * The bar of the best choice is drawn in CSS (.preview__bars).
 */
function resultPreview() {
  const example = () => badge({ label: 'Primer', tone: 'example' });
  return h('div', { class: 'hero__preview', 'aria-hidden': 'true' },
    h('div', { class: 'preview' },
      h('div', { class: 'preview__head' }, h('span', null, 'Olajšava za otroke'), example()),
      h('p', { class: 'preview__answer' }, 'Olajšavo za oba otroka naj uveljavlja mati.'),
      h('div', { class: 'preview__figure' }, h('span', null, 'Manj dohodnine na leto'), h('strong', null, '386,40 €')),
      h('ul', { class: 'preview__bars' },
        h('li', { class: 'is-best' }, h('span', null, 'Naš predlog'), h('span', null, '3.412,00 €')),
        h('li', null, h('span', null, 'Vse uveljavlja oče'), h('span', null, '3.798,40 €')))),
    h('div', { class: 'preview preview--small' },
      h('div', { class: 'preview__head' }, h('span', null, 'Porodniška'), example()),
      h('p', null, 'Vlogo oddajte januarja.'),
      h('span', { class: 'preview__delta' }, '+84,20 € na mesec')));
}

export function mount(root) {
  root.append(h('div', { class: 'home' },
    h('div', { class: 'hero' },
      h('div', { class: 'hero__text' },
        h('p', { class: 'hero__eyebrow' }, icon('lock', 16), 'Brez prijave. Računa vaš brskalnik.'),
        h('h1', { tabindex: '-1' }, 'Kdo naj uveljavlja ', h('strong', null, 'olajšavo za otroke'), ' in kdaj vložiti vlogo za ', h('strong', null, 'porodniško')),
        h('p', { class: 'hero__lead' }, 'Vpišete svoje podatke, dobite odgovor, ki ga lahko upoštevate, in razlago, kako smo prišli do njega.')),
      resultPreview()),
    h('div', { class: 'home-cards' },
      featureCard({
        href: '#/dohodnina', iconName: 'users', title: 'Olajšava za otroke',
        text: 'Starša si lahko olajšavo za vzdrževane otroke razdelita. Od delitve je odvisno, koliko dohodnine skupaj plačata.',
        need: 'letne podatke o dohodkih obeh staršev (vpišete jih ali preberete z izpiska delodajalca)', get: 'kdo naj uveljavlja katerega otroka in za koliko mesecev', action: 'Izračunajte delitev olajšave',
      }),
      featureCard({
        href: '#/porodniska', iconName: 'calendar', title: 'Porodniška',
        text: 'Višina nadomestila je odvisna od tega, katere plače se upoštevajo. To pa je odvisno od meseca, ko vložite vlogo.',
        need: 'predvideni datum poroda in bruto zneske s plačilnih list', get: 'v katerem mesecu vložiti vlogo, da bo nadomestilo najvišje', action: 'Izračunajte mesec vloge',
      })),
    h('section', { class: 'trust', 'aria-labelledby': 'trust-title' },
      h('div', { class: 'trust__head' },
        h('h2', { id: 'trust-title' }, 'Vaši podatki ostanejo pri vas'),
        h('p', null, h('a', { href: '#/zasebnost' }, 'Kako varujemo zasebnost in kako to preverite'))),
      h('ul', { class: 'facts' },
        fact('server', 'Vnosov ne pošiljamo', 'Računa vaš brskalnik. Strežnika, ki bi sprejemal vaše podatke, ni.'),
        fact('trash', 'Vnosov ne shranjujemo', 'Ko zavihek zaprete ali stran osvežite, vneseni podatki izginejo.'),
        fact('check', 'Lahko preverite sami', 'Ko se stran naloži, izklopite internet. Izračun deluje naprej. Branje izpiska enkrat zaženite, preden izklopite internet.')))));
}
