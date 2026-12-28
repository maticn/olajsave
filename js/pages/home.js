import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { pageHeader } from '../ui/components.js';

function featureCard({ href, title, text, need, get, action }) {
  return h('a', { class: 'home-card', href },
    h('h2', null, title), h('p', null, text),
    h('dl', null, h('div', null, h('dt', null, 'Pripravite'), h('dd', null, need)), h('div', null, h('dt', null, 'Izveste'), h('dd', null, get))),
    h('span', { class: 'home-card__go' }, action, icon('arrowRight', 18)));
}

const fact = (iconName, title, text) => h('li', null, icon(iconName), h('strong', null, title), h('p', null, text));

export function mount(root) {
  root.append(h('div', { class: 'stack-lg' },
    pageHeader({
      title: 'Kdo naj uveljavlja olajšavo za otroke in kdaj vložiti vlogo za porodniško',
      description: 'Vpišete svoje podatke, dobite odgovor, ki ga lahko upoštevate, in razlago, kako smo prišli do njega.',
    }),
    h('div', { class: 'home-cards' },
      featureCard({
        href: '#/dohodnina', title: 'Olajšava za otroke',
        text: 'Starša si lahko olajšavo za vzdrževane otroke razdelita. Od delitve je odvisno, koliko dohodnine skupaj plačata.',
        need: 'letne podatke o dohodkih obeh staršev (vpišete jih ali preberete z izpiska delodajalca)', get: 'kdo naj uveljavlja katerega otroka in za koliko mesecev', action: 'Izračunajte delitev olajšave',
      }),
      featureCard({
        href: '#/porodniska', title: 'Porodniška',
        text: 'Višina nadomestila je odvisna od tega, katere plače se upoštevajo. To pa je odvisno od meseca, ko vložite vlogo.',
        need: 'predvideni datum poroda in bruto zneske s plačilnih list', get: 'v katerem mesecu vložiti vlogo, da bo nadomestilo najvišje', action: 'Izračunajte mesec vloge',
      })),
    h('section', { class: 'card', 'aria-labelledby': 'trust-title' },
      h('h2', { id: 'trust-title' }, 'Vaši podatki ostanejo pri vas'),
      h('ul', { class: 'facts' },
        fact('server', 'Vnosov ne pošiljamo', 'Računa vaš brskalnik. Strežnika, ki bi sprejemal vaše podatke, ni.'),
        fact('trash', 'Vnosov ne shranjujemo', 'Ko zavihek zaprete ali stran osvežite, vneseni podatki izginejo.'),
        fact('check', 'Lahko preverite sami', 'Ko se stran naloži, izklopite internet. Izračun deluje naprej. Branje izpiska enkrat zaženite, preden izklopite internet.')),
      h('p', null, h('a', { href: '#/zasebnost' }, 'Kako varujemo zasebnost in kako to preverite')))));
}
