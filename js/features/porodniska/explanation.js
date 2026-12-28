/** Static explanations and legal sources. */
import { h } from '../../ui/dom.js';
import { formatEUR, formatPercent } from '../../ui/format.js';
import { details, sourceList } from '../../ui/components.js';
import { parentalCap } from '../../calc/porodniska.js';
import { PARAMS } from '../../calc/porodniska-params.js';

const list = (...items) => h('ul', null, items.map((i) => h('li', null, i)));

export const whatToEnter = () => details({ summary: 'Kaj vpisati in česa ne?' },
  h('p', null, 'Na plačilni listi poiščite znesek »bruto« oziroma »osnova za prispevke«.'),
  h('h3', null, 'Vpišite'),
  list('bruto plačo z dodatki (delovna doba, izmene, delovna uspešnost, nadure v zakonskih mejah),', 'bruto nadomestilo za bolniško, tudi če ga plača ZZZS,', 'starševsko nadomestilo za starejšega otroka, če ste ga v teh mesecih prejemali,', 'denarno nadomestilo za brezposelnost,', '0 za mesec, v katerem niste bili zavarovani.'),
  h('h3', null, 'Ne vpišite'),
  list('regresa za letni dopust,', `zimskega regresa (obvezni del znaša ${formatEUR(PARAMS.winterBonusExempt)} za leto 2026; morebitnega presežka ne štejemo, ker pravila niso jasna),`, 'povračil za prevoz in malico, dnevnic,', 'jubilejne nagrade, odpravnine in odškodnine,', 'bonitet, na primer službenega avta (razen če so po pogodbi del plače in so od njih plačani prispevki),', 'nadur nad zakonsko omejitvijo.'),
  h('p', null, 'Poslovno uspešnost, 13. plačo in božičnico vpišite samo v 3. koraku. Če jih vključuje znesek na plačilni listi, jih tu odštejte.'));

const sources = () => sourceList({ items: [
    { label: 'Zakon o starševskem varstvu in družinskih prejemkih (ZSDP-1)', url: 'https://pisrs.si/pregledPredpisa?id=ZAKO6688', note: '43. člen: osnova; 44. člen: ista osnova za ves dopust; 46. in 47. člen: višina in omejitve; 60. člen: roki za vlogo.' },
    { label: 'Pravice ob rojstvu otroka', url: 'https://www.gov.si/teme/pravice-ob-rojstvu-otroka/', note: 'Razlaga ministrstva s primerom, katere plače se upoštevajo.' },
    { label: 'Pogosta vprašanja in odgovori, CSD Osrednja Slovenija vzhod', url: 'https://www.csd-slovenije.si/csd-osrednja-slovenija-vzhod/pogosta-vprasanja-in-odgovori/', note: 'Primeri, ki potrjujejo pravilo o mesecu izplačila.' },
    { label: 'Pravilnik o podatkih o osnovi, sprememba iz decembra 2026', url: 'https://pisrs.si/api/uradni-list/objava/u20262526.pdf', note: 'Šifra 1151: plačilo za poslovno uspešnost.' },
    { label: 'Materinski dopust, eUprava', url: 'https://e-uprava.gov.si/si/podrocja/druzina-otroci-zakonska-zveza/pravice-prejemki-druzine/materinski-dopust.html', note: 'Elektronska oddaja vloge.' },
    { label: 'Zakon o pravici do zimskega regresa (ZPZR)', url: 'https://pisrs.si/api/datoteke/integracije/486867871', note: '5. člen: od zimskega regresa do polovice minimalne plače ni prispevkov.' },
    { label: 'Olajšave in dohodninska lestvica za leto 2027', url: 'https://pisrs.si/pregledPredpisa?id=PRAV16451' },
  ] });

export const howCalculated = () => details({ aside: sources() },
  h('ol', null,
    h('li', null, 'Vlogo lahko oddate največ 60 dni pred predvidenim datumom poroda in najpozneje 28 dni pred njim, ko se začne materinski dopust.'),
    h('li', null, 'Osnova je povprečje 12 zaporednih mesecev. Zadnji med njimi je drugi mesec pred mesecem vloge. Šteje mesec, v katerem je bila plača izplačana. Pri vlogi januarja 2027 so to izplačila od decembra 2025 do novembra 2026.'),
    h('li', null, 'Seštejemo vseh 12 osnov in vsoto delimo z 12. Dodatna izplačila prištejemo v mesecu, v katerem so bila izplačana. Preverimo še, kaj bi se zgodilo, če bi jih CSD razdelil na 12 mesecev leta, za katero so izplačana, ali če jih sploh ne bi upošteval.'),
    h('li', null, `Priporočimo najugodnejši mesec. Če je razlika v celotnem dopustu manjša od ${formatEUR(PARAMS.materialDifference, { decimals: 0 })}, meseca štejemo za enakovredna in svetujemo zgodnejšega, ker čakanje prinaša tveganje prezgodnjega poroda.`),
    h('li', null, `Nadomestilo je enako tej osnovi. Materinsko (${PARAMS.maternityDays} dni) nima zgornje meje, starševsko je omejeno na 2,5-kratnik povprečne plače, zdaj ${formatEUR(parentalCap())} bruto na mesec.`),
    h('li', null, 'Osnova iz prve vloge velja tudi za starševski dopust, če je med dopustoma manj kot 365 dni. Zato mesec vloge vpliva na celotno odsotnost.')),
  h('p', null, `Neto znesek je približek po pravilih za leto ${PARAMS.net.year}: odštejemo prispevke (${formatPercent(PARAMS.net.contributionRate, { decimals: 2 })}), obvezni zdravstveni prispevek (${formatEUR(PARAMS.net.healthContribution)}) in dohodnino s splošno olajšavo. Olajšave za otroke ne upoštevamo, z njo je neto višji.`),
  h('p', null, 'Skupna razlika za ves dopust je namenjena primerjavi mesecev. Dejansko izplačilo se obračuna po delovnih dneh.'),
  h('h3', null, 'Za koga izračun ne velja'),
  h('p', null, 'Izračun je namenjen zaposlenim. Če ob začetku dopusta ne boste zavarovani, če ste samozaposleni ali če delate v tujini, veljajo drugačna pravila. Vprašajte CSD.'));
