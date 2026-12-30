import { h } from '../ui/dom.js';
import { externalLink, pageHeader } from '../ui/components.js';
import { consentControl } from '../ui/consent.js';
import { ANALYTICS_MONTHS, MAKER_URL, REPO_URL } from '../config.js';

const section = (title, ...children) => h('section', null, h('h2', null, title), children);
const p = (...children) => h('p', null, children);

export function mount(root) {
  const consent = consentControl();
  root.append(
    pageHeader({ title: 'Zasebnost', description: 'Vnesete podatke o plačah in družini, zato je prav, da natančno veste, kaj se z njimi zgodi: ostanejo v vašem brskalniku. Ločeno od tega štejemo obisk strani, a samo z vašim dovoljenjem.' }),
    h('div', { class: 'prose' },
      section('Vnosov nima kdo prejeti',
        p('Ta stran je zbirka datotek, ki jih vaš brskalnik prenese in nato vse izračuna sam, na vaši napravi. Za njo ni strežnika ali podatkovne baze, ki bi sprejemala vaše vnose. Ni uporabniških računov in oglasov.')),
      section('Brskalnik ima navodilo, naj podatkov ne pošilja drugam',
        p('V stran je vgrajeno varnostno navodilo (imenuje se Content Security Policy), s katerim brskalniku naročimo, naj z drugih naslovov ne nalaga vsebine in jim v ozadju ne pošilja podatkov. Edina izjema je Google Analytics, ki ga naložimo samo z vašim dovoljenjem. Upošteva ga brskalnik sam, ne naš program. Povezave na druge strani, na primer na uradne vire, se odprejo samo, če jih kliknete.')),
      section('Merjenje obiska samo z dovoljenjem',
        p('Če dovolite, z Google Analytics merimo, koliko ljudi stran obišče, od kod pridejo in kaj na njej uporabljajo. Tako vemo, kaj izboljšati. Dokler ne dovolite, se od Googla ne naloži nič in piškotkov ni.'),
        h('h3', null, 'Vaša izbira'),
        consent.node,
        h('h3', null, 'Kaj zabeležimo'),
        h('ul', null,
          h('li', null, 'katere strani odprete in s katere strani ali oglasa ste prišli,'),
          h('li', null, 'da ste začeli izračun ali dobili rezultat (kateri izračun, brez podatkov v njem),'),
          h('li', null, 'da ste prebrali izpisek (uspešno ali ne), izvozili ali uvozili vnose ali stran natisnili,'),
          h('li', null, 'vrsto naprave in brskalnika, jezik in približno lokacijo.')),
        p('Zneskov, datumov, podatkov o otrocih, prebranih dokumentov in rezultatov ne zabeležimo. Oglaševalske funkcije in Googlovo samodejno zbiranje podatkov s strani so izklopljeni.')),
      section('Podrobnosti o merjenju',
        h('ul', null,
          h('li', null, 'Za merjenje skrbi izdelovalec strani: ', externalLink({ label: 'Makro', url: MAKER_URL }), '. Podatke zanj obdeluje Google Ireland Limited, ki jih lahko prenese tudi v ZDA.'),
          h('li', null, 'Podlaga je vaša privolitev. Prekličete jo lahko kadar koli na tej strani. Takrat merjenje ustavimo in izbrišemo piškotke.'),
          h('li', null, `Piškotka »olajsave_ga« in »olajsave_ga_…« ločita vaš brskalnik od drugih in trajata ${ANALYTICS_MONTHS} mesecev. Podatke o posameznih obiskih Google hrani 14 mesecev.`),
          h('li', null, `Vašo izbiro si zapomnimo v brskalniku pod imenom »olajsave-merjenje«. Po ${ANALYTICS_MONTHS} mesecih vas vprašamo znova.`),
          h('li', null, 'Kako Google ravna s podatki: ', externalLink({ label: 'pravilnik o zasebnosti', url: 'https://policies.google.com/privacy' }), '.'))),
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
          h('li', null, 'Vpisujte zneske in opazujte seznam. Če merjenja obiska niste dovolili, se ob vpisovanju ne pojavi nobena nova zahteva.'),
          h('li', null, 'Če ste ga dovolili, se pojavijo zahteve na »google-analytics.com«. V njih je na primer ime dogodka »calculator_result«, vaših zneskov pa ni.')),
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
  return consent.destroy;
}
