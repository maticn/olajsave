import { h } from '../ui/dom.js';
import { pageHeader } from '../ui/components.js';

export function mount(root) {
  root.append(
    pageHeader({ title: 'O izračunih in omejitev odgovornosti' }),
    h('div', { class: 'prose' },
      h('section', null,
        h('p', null, 'Izračuni so informativni. Pomagajo vam pri odločitvi, niso pa pravni ali davčni nasvet in ne nadomestijo odločbe pristojnega organa.'),
        h('p', null, 'O dohodnini odloča Finančna uprava Republike Slovenije, o pravici do nadomestila in njegovi višini pa center za socialno delo.')),
      h('section', null,
        h('h2', null, 'Kaj lahko vpliva na natančnost'),
        h('ul', null,
          h('li', null, 'Rezultat je toliko točen, kolikor so točni vneseni podatki.'),
          h('li', null, 'Predpisi in zneski se spreminjajo. Datum zadnje posodobitve je na dnu strani.'),
          h('li', null, 'Posebni primeri, na primer več zaposlitev ali delo v tujini, morda niso upoštevani.'))),
      h('section', null,
        h('h2', null, 'Preden oddate vlogo'),
        h('p', null, 'Če je od rezultata odvisna pomembna odločitev, ga preverite pri centru za socialno delo ali finančnem uradu.'))));
}
