/** Turns the output of js/calc/dohodnina.js into the result panel. */
import { h } from '../../ui/dom.js';
import { formatDate, formatEUR } from '../../ui/format.js';
import { dataTable, externalLink, notice, printButton, resultPanel, stat } from '../../ui/components.js';
import { FLAGS } from '../../calc/dohodnina.js';
import { PARAMS } from '../../calc/dohodnina-params.js';
import { PARENTS, PARENT_NAMES, ageIn, childLabel, monthCount, rangeText } from './model.js';
import { LINKS } from './explanation.js';

/** Differences below this are only rounding. */
const NOTHING = 0.05;
const lower = (who) => PARENT_NAMES[who].toLowerCase();

/** Children of the result with the label the user knows them by. */
function labelled(result, children) {
  return result.children.map((c) => {
    const index = children.findIndex((x) => x.id === c.id);
    return { ...c, label: childLabel(children[index], index) };
  });
}

function childSentence(c) {
  const parts = PARENTS.filter((who) => c[who]).map((who) => `${lower(who)} ${rangeText(c[who])}`);
  return parts.length === 1
    ? `${c.label}: uveljavlja ${parts[0]}.`
    : `${c.label}: ${parts.join(', ')}.`;
}

/** One claimant for everything → a single sentence; otherwise null. */
function singleClaimant(kids) {
  return PARENTS.find((who) => kids.every((c) => c[who]?.months === c.eligible)) ?? null;
}

const NO_CHANGE = 'Ničesar vam ni treba spreminjati.';

export function answerText(result, children) {
  if (result.noChange) return `${NO_CHANGE} Med letom sta olajšavo že uveljavljala najugodneje.`;
  const kids = labelled(result, children);
  const who = singleClaimant(kids);
  if (!who) return `Olajšavo si razdelita. ${kids.map(childSentence).join(' ')}`;
  const [only] = kids;
  return kids.length === 1 ? `${only.label}: olajšavo naj uveljavlja ${lower(who)}, ${rangeText(only[who])}.` : `Olajšavo za vse otroke naj uveljavlja ${lower(who)}, za vse mesece${kids.every((c) => c.eligible === 12) ? '' : ', ko otrok šteje'}.`;
}

const SCENARIOS = {
  current: { label: 'Kot med letom pri plači' },
  'all-mother': { label: 'Vse uveljavlja mati' },
  'all-father': { label: 'Vse uveljavlja oče' },
  alternating: { label: 'Vsak starš svoje otroke' },
  'whole-children': { label: 'Najboljša brez delitve mesecev' },
};

/**
 * The number that matters, always with the two scenarios it compares:
 * with payroll claims the saving against them, otherwise what depends on the choice of the claimant.
 */
export function headlineContent(result) {
  if (result.noChange) return { text: 'Med letom sta olajšavo že uveljavljala najugodneje.' };
  const find = (id) => result.scenarios.find((s) => s.id === id);
  const current = find('current');
  if (current) {
    if (current.extra < NOTHING) return { text: 'Razdelitev na dohodnino ne vpliva. Plačala bi enako kot zdaj.' };
    const nobody = result.children.every((c) => c.claimed === 'none');
    return { label: nobody ? 'Manj dohodnine na leto kot zdaj, ko olajšave ne uveljavlja nihče' : 'Manj dohodnine na leto kot zdaj, ob razdelitvi pri plači', amount: current.extra };
  }
  const [simple, worse] = [find('all-mother'), find('all-father')].sort((a, b) => a.total - b.total);
  if (worse.extra < NOTHING) return { text: 'Kdo uveljavlja olajšavo, pri vaju ni pomembno. Skupna dohodnina je v vsakem primeru enaka.' };
  const shared = result.children.some((c) => c.mother && c.father);
  const gain = simple.extra >= NOTHING;
  return {
    label: 'Toliko je na leto odvisno od tega, kdo uveljavlja olajšavo', amount: worse.extra,
    compared: `Primerjamo naš predlog in možnost, da vse otroke uveljavlja ${worse.id === 'all-mother' ? 'mati' : 'oče'}.`,
    split: gain ? `Od tega prinese delitev ${shared ? 'mesecev' : 'otrok'}: ${formatEUR(simple.extra)}.` : 'Delitev mesecev med starša tu ne prinese nič dodatnega.',
  };
}

function headline(result) {
  const { text, label, amount, compared, split } = headlineContent(result);
  if (text) return h('p', null, text);
  return h('div', { class: 'stack' },
    stat({ size: 'large', label, value: formatEUR(amount), delta: split, deltaTone: 'neutral' }),
    compared && h('p', { class: 'muted small' }, compared));
}

function splitTable(kids) {
  const cell = (range) => (range ? [`od ${range.from} do ${range.to}`, h('div', { class: 'muted small' }, monthCount(range.months))] : '–');
  return dataTable({
    caption: 'Kdo uveljavlja katere mesece', rows: kids,
    columns: [{ key: 'label', label: 'Otrok' }, { key: 'mother', label: 'Mati', format: cell }, { key: 'father', label: 'Oče', format: cell }],
  });
}

function taxTable({ mother, father, total, totalWithoutChildren }) {
  const known = [mother, father].filter((p) => p.balance !== null).length;
  const both = known === 2 ? Math.round((mother.balance + father.balance) * 100) / 100 : null;
  const balance = (v) => (v === null
    ? '–'
    : [formatEUR(Math.abs(v)), v !== 0 && h('div', { class: 'muted small' }, v < 0 ? 'vračilo' : 'doplačilo')]);
  return dataTable({
    caption: 'Dohodnina za celo leto, brez olajšave za otroke in z njo',
    rows: [
      { who: 'Mati', before: mother.taxWithoutChildren, after: mother.tax, balance: mother.balance },
      { who: 'Oče', before: father.taxWithoutChildren, after: father.tax, balance: father.balance },
      { who: 'Skupaj', before: totalWithoutChildren, after: total, balance: both },
    ],
    columns: [
      { key: 'who', label: 'Starš' }, { key: 'before', label: 'Brez olajšave', align: 'right', format: (v) => formatEUR(v) },
      { key: 'after', label: 'Z olajšavo', align: 'right', format: (v) => formatEUR(v) },
      ...(known ? [{ key: 'balance', label: 'Izid', align: 'right', format: balance }] : []),
    ],
  });
}

function comparison(result) {
  const rows = result.scenarios.map((s) => ({ label: SCENARIOS[s.id].label, total: s.total, extra: s.extra, chosen: s.chosen }));
  if (!rows.some((r) => r.chosen)) rows.push({ label: 'Naš predlog', total: result.total, extra: 0, chosen: true });
  rows.sort((a, b) => Number(b.chosen) - Number(a.chosen) || a.total - b.total);
  return dataTable({
    caption: 'Primerjava razdelitev', rows, bestIndex: 0,
    columns: [
      { key: 'label', label: 'Razdelitev' }, { key: 'total', label: 'Skupna dohodnina', align: 'right', format: (v) => formatEUR(v) },
      { key: 'extra', label: 'Več za', align: 'right', format: (v) => (v >= NOTHING ? formatEUR(v) : '–') },
    ],
  });
}

/* ---------- What to do ---------- */

const OBJECTION = 'z ugovorom v 15 dneh od vročitve informativnega izračuna. Vročen je 15. dan po odpremi.';

/** What one parent writes in the application. */
function entryStep(who, kids, { objection = false } = {}) {
  const own = kids.filter((c) => c[who]);
  const known = kids.every((c) => c.claimed);
  const drop = kids.filter((c) => c.claimed === who && !c[who]);
  const enter = own.length > 0 && `vpiše ${own.map((c) => `${c.label}, od meseca ${c[who].from} do meseca ${c[who].to}`).join('; ')}.`;
  const remove = objection ? null : drop.length > 0 ? `V 2. točki navede otroke, ki naj se pri tem staršu ne upoštevajo: ${drop.map((c) => c.label).join(', ')}.`
    : !known && own.length === 0 && 'Če je imel ta starš olajšavo že pri plači, v 2. točki svoje vloge navede otroke, ki naj se ne upoštevajo.';
  return h('li', null, h('strong', null, `${PARENT_NAMES[who]} `), enter || 'ne vpiše nobenega otroka.', remove && ` ${remove}`);
}

function filingSteps(result, kids) {
  const { year } = result;
  const { deadline, late } = PARAMS[year].filing;
  const wrap = (...content) => h('div', { class: 'stack prose' }, h('h3', null, 'Kaj morate narediti'), content);
  if (result.noChange) {
    return wrap(h('p', null, 'Olajšava je bila že pri plači upoštevana tako, kot je najugodneje, zato vloge ni treba oddati.'),
      h('p', null, `Ko prejmeta informativni izračun, preverita, ali so otroci in meseci na njem pravilni. Če niso, to popravita ${OBJECTION}`));
  }
  if (late) {
    return wrap(notice({ tone: 'warning', title: `Rok za vlogo za leto ${year} je potekel` }, `Iztekel se je 5. 2. 2026 na papirju in 20. 2. 2026 prek eDavkov. Razdelitev lahko spremenita samo še ${OBJECTION} Če je tudi ta rok mimo, je izračun le informativen.`),
      h('p', null, 'Če rok za ugovor še teče, v njem navedita:'), h('ol', null, entryStep('mother', kids, { objection: true }), entryStep('father', kids, { objection: true })));
  }
  const unclaimed = kids.every((c) => c.claimed === 'none');
  return wrap(
    h('p', null, year > 2026
      ? `Načrtovanje: vlogo oddata po koncu leta, predvidoma do ${formatDate(deadline)}. Delodajalcu lahko že zdaj sporočita, kdo uveljavlja olajšavo med letom.`
      : `Vlogo Doh-Vdc oddata prek eDavkov najpozneje ${formatDate(deadline)}. Oddaja na papirju ni več mogoča.`),
    unclaimed && h('p', null, h('strong', null, 'Olajšave med letom ni uveljavljal nihče, zato jo dobita samo z vlogo.')),
    kids.some((c) => !c.claimed) && h('p', null, 'Če je bila olajšava že pri plači upoštevana natanko tako, vloge ni treba oddati.'),
    h('ol', null,
      h('li', null, 'Vsak starš, ki kaj vpisuje ali spreminja, odda svojo vlogo ', externalLink({ label: 'v eDavkih', url: LINKS.edavki }), '. Za oddajo mora biti prijavljen v eVročanje. Lahko pooblasti drugo osebo.'),
      entryStep('mother', kids), entryStep('father', kids),
      !unclaimed && h('li', null, 'Če je bila olajšava že upoštevana pri plači, v 1. točki vloge popravite mesece, v 2. točki pa navedite otroke, ki naj se pri tem staršu ne upoštevajo.'),
      h('li', null, 'Isti mesec istega otroka naj uveljavlja samo eden, sicer se olajšava razdeli na pol.'),
      h('li', null, `Če zamudita rok, lahko razdelitev uveljavljata še ${OBJECTION}`)));
}

/* ---------- Warnings ---------- */

function warnings(result, input, detailsByParent, children, leftOut) {
  const has = (flag) => result.flags.includes(flag);
  const sensitive = PARENTS.filter((who) => detailsByParent[who] && Object.values(detailsByParent[who].parts).some((p) => p.sensitive));
  const noTax = PARENTS.filter((who) => result[who].taxWithoutChildren === 0);
  const winter = PARENTS.filter((who) => detailsByParent[who]?.parts.winterAboveRight);
  const { averageWage, averageWageYear, halfMinimumWage } = PARAMS[result.year].exempt;
  const working = children.some((c) => ageIn(c, result.year) >= 15 && !leftOut.includes(c));
  const bornThisYear = children.some((c) => ageIn(c, result.year) === 0);
  return [
    leftOut.length > 0 && notice({ tone: 'warning', title: 'Niso vsi otroci upoštevani' },
      `Ne štejemo: ${leftOut.map((c) => childLabel(c, children.indexOf(c))).join(', ')}. Polnoletnega otroka upoštevamo, ko potrdite, da izpolnjuje pogoje.`),
    has(FLAGS.DIFFERENCE_BETTER) && notice({ tone: 'info', title: 'Morda obstaja še ugodnejša pot (ocena)' },
      h('div', { class: 'stack' },
        h('p', null, `Vse otroke uveljavlja ${lower(result.difference.claimant)}, drugi starš pa razliko, ki je prvi ne more izkoristiti. Po naši oceni bi skupaj plačala še ${formatEUR(result.difference.saving)} manj. FURS natančnega izračuna razlike ne objavlja, zato ga prej vprašajte.`),
        h('p', null, `Drugi starš (${lower(result.difference.claimant === 'mother' ? 'father' : 'mother')}) v svoji vlogi izpolni rubriko »Uveljavljam razliko do celotne višine posebne olajšave …«. V tabelo vpiše iste otroke, v rubriko pa ime in davčno številko prvega starša.`),
        h('p', null, h('strong', null, 'Razliko sme uveljavljati samo eden.'), ' Če jo za iste otroke uveljavljata oba, se ne upošteva nobenemu.'))),
    has(FLAGS.RANK_INTERPRETATION) && notice({ tone: 'warning', title: 'Vrstni red otrok ni potrjen' },
      `Računamo, da FURS pri vsakem staršu šteje samo otroke, ki jih ta uveljavlja. Tako računa uradni testni izračun, FURS pa tega ni pisno potrdil. Če bi štel vse otroke v družini, bi pri tej razdelitvi skupaj plačala ${result.alternativeRankTotal < result.total ? `manj, in sicer ${formatEUR(result.alternativeRankTotal)}` : 'enako'}.`),
    has(FLAGS.SAME_BIRTH_ORDER) && notice({ tone: 'warning', title: 'Otroka, rojena isti mesec' },
      'Izračun je odvisen od tega, kateri otrok šteje kot prvi. Upoštevali smo ugodnejšo možnost, uradno pravilo pa ni objavljeno. Pred oddajo rezultat preverite v testnem izračunu na eDavkih.'),
    sensitive.length > 0 && notice({ tone: 'warning', title: 'Rezultat je ocena' },
      `Regres in nagrade so neobdavčeni do povprečne mesečne plače. ${averageWageYear ? `Plača za leto ${result.year} še ni znana, zato začasno uporabljamo povprečno plačo za leto ${averageWageYear}, ${formatEUR(averageWage)}.` : `Za leto ${result.year} uporabljamo ${formatEUR(averageWage)}, dokončni podatek pa še ni potrjen.`} Ker so vaši zneski blizu te meje ali nad njo, se dohodnina lahko še nekoliko spremeni.`),
    winter.length > 0 && notice({ tone: 'warning', title: 'Zimski regres je višji od polovice minimalne plače' },
      `Rezultat je ocena. Presežek nad ${formatEUR(halfMinimumWage)} obravnavamo kot plačilo za poslovno uspešnost. To velja le, če ima delodajalec tako plačilo določeno v splošnem aktu ali kolektivni pogodbi, sicer je presežek v celoti obdavčen.`),
    noTax.length > 0 && noTax.length < 2 && notice({ tone: 'info', title: `${PARENT_NAMES[noTax[0]]} ne plača dohodnine` },
      input[noTax[0]].gross === 0
        ? 'Olajšava za otroke zato temu staršu ne koristi. Drugi starš naj preveri, ali lahko uveljavlja tudi olajšavo za vzdrževanega zakonca ali partnerja. Tega ne računamo.'
        : 'Olajšava za otroke zato temu staršu ne koristi.'),
    noTax.length === 2 && notice({ tone: 'info', title: 'Nihče od vaju ne plača dohodnine' }, 'Dohodki so tako nizki, da zadošča že splošna olajšava. Razdelitev otrok na znesek ne vpliva.'),
    notice({ tone: 'info', title: 'Upoštevajte še' },
      h('p', null, 'Izračun upošteva samo dohodnino. Nižja dohodnina lahko nekoliko zviša dohodek, ki ga upošteva center za socialno delo.'),
      bornThisYear && h('p', null, 'Računamo, da mesec rojstva šteje cel. FURS tega ni izrecno potrdil.'),
      working && h('p', null, 'Če otrok dela in ga uveljavljate, sam izgubi sorazmerni del svoje splošne olajšave. Tega v izračunu ni.'),
      h('p', null, 'Ne velja za ločene starše s preživnino, upokojence, rejnike, otroke, ki živijo v tujini, starše, ki so bili rezidenti Slovenije le del leta, in dohodke normiranih s. p.')),
  ];
}

export function resultView({ result, input, details, children, leftOut }) {
  const kids = labelled(result, children);
  const who = singleClaimant(kids);
  const answer = result.noChange ? NO_CHANGE : who ? answerText(result, children) : 'Olajšavo za otroke si razdelita tako:';
  const figure = h('div', { class: 'stack' },
    (!who || result.noChange) && h('ul', { class: 'item-list' }, kids.map((c) => h('li', null, childSentence(c)))),
    headline(result));
  return resultPanel({ answer, figure },
    splitTable(kids), taxTable(result), comparison(result), filingSteps(result, kids), warnings(result, input, details, children, leftOut),
    h('p', { class: 'muted small' }, 'Izračun je informativen in ni davčno svetovanje. Dohodnino odmeri FURS.'),
    h('div', null, printButton()));
}
