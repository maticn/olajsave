import { h } from '../ui/dom.js';
import { externalLink, pageHeader } from '../ui/components.js';
import { REPO_URL } from '../config.js';

const section = (title, ...children) => h('section', null, h('h2', null, title), children);
const p = (...children) => h('p', null, children);

export function mount(root) {
  root.append(
    pageHeader({ title: 'Zasebnost', description: 'Vnesete podatke o plačah in družini, zato je prav, da natančno veste, kaj se z njimi zgodi: ostanejo v vašem brskalniku.' }),
    h('div', { class: 'prose' },
      section('Podatkov nima kdo prejeti',
        p('Ta stran je zbirka datotek, ki jih vaš brskalnik prenese in nato vse izračuna sam, na vaši napravi. Za njo ni strežnika ali podatkovne baze, ki bi sprejemala vaše vnose. Ni uporabniških računov, piškotkov ali oglasov in obiska ne merimo.')),
      section('Brskalnik ima navodilo, naj podatkov ne pošilja drugam',
        p('V stran je vgrajeno varnostno navodilo (imenuje se Content Security Policy), s katerim brskalniku naročimo, naj z drugih naslovov ne nalaga vsebine in jim v ozadju ne pošilja podatkov. Upošteva ga brskalnik sam, ne naš program. Povezave na druge strani, na primer na uradne vire, se odprejo samo, če jih kliknete.')),
      section('Vnosov ne shranjujemo',
        p('Vnosi so samo v začasnem pomnilniku odprtega zavihka. Ko zavihek zaprete ali stran osvežite, izginejo.'),
        p('Če uporabljate skupen računalnik, po koncu zaprite zavihek. Gumb »Izbriši vse vnose« na vrhu strani izbriše vse naenkrat.'),
        p('Če želite nadaljevati kdaj drugič, lahko vnose izvozite. Datoteka nastane samo, ko kliknete »Izvozi vnose«. Brskalnik jo shrani na vašo napravo in je ne pošlje nikamor. Ko jo pozneje uvozite, jo brskalnik prebere na vaši napravi.')),
      section('Preverite sami',
        h('h3', null, 'Brez interneta'),
        h('ol', null,
          h('li', null, 'Odprite to stran in počakajte, da se naloži.'),
          h('li', null, 'Branje izpiska enkrat zaženite, preden izklopite internet.'),
          h('li', null, 'Izklopite Wi-Fi in prenos podatkov.'),
          h('li', null, 'Vpišite podatke. Izračun deluje enako kot prej, čeprav povezave ni.')),
        h('h3', null, 'Z orodji za razvijalce'),
        h('ol', null,
          h('li', null, 'Na računalniku pritisnite F12 in izberite zavihek »Network« (Omrežje).'),
          h('li', null, 'Vpisujte zneske in opazujte seznam. Ob vpisovanju se ne pojavi nobena nova zahteva.')),
        p('Izjema je branje izpiska (slika ali PDF): ob prvi uporabi brskalnik s te strani prenese še program za branje. Datoteka ostane na vaši napravi.')),
      REPO_URL
        ? section('Izvorna koda je javna', p('Objavljeno je točno to, kar se izvaja v vašem brskalniku. Kodo lahko pregleda vsak: ', externalLink({ label: 'izvorna koda', url: REPO_URL }), '.'))
        : null,
      section('Na kaj nimamo vpliva',
        h('ul', null,
          h('li', null, 'Ponudnik gostovanja (GitHub) vidi vaš naslov IP, podatke o brskalniku in katere datoteke strani ste naložili. Vaših vnosov ne vidi.'),
          h('li', null, 'Prevajalnik ali razširitve v brskalniku lahko berejo besedilo strani in ga pošljejo svojemu ponudniku. Stran smo označili, naj se ne prevaja.'),
          h('li', null, 'Če rezultat natisnete ali shranite kot PDF, je ta dokument na vaši napravi in zanj skrbite sami.'),
          h('li', null, 'Tudi za izvoženo datoteko skrbite sami. V njej so vaši vnosi v berljivi obliki in prebere jih lahko vsak, ki ima dostop do nje. Gumb »Izbriši vse vnose« je ne izbriše. Če vašo mapo s prenosi samodejno kopira storitev v oblaku, bo kopirala tudi to datoteko.')))));
}
