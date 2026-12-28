/** Turns the output of js/calc/porodniska.js into the result panel. */
import { h } from '../../ui/dom.js';
import { formatDate, formatEUR } from '../../ui/format.js';
import { badge, dataTable, notice, printButton, resultPanel, stat } from '../../ui/components.js';
import { WARNINGS, monthRange, parentalCap } from '../../calc/porodniska.js';
import { PARAMS } from '../../calc/porodniska-params.js';
import { dateWithWeekday, dayRange, joinWords, monthText, shortDayRange } from './text.js';

/** Says that some months are equally good, if they are. */
function equalText(r) {
  const n = r.equalMonths.length;
  if (n < 2) return '';
  const which = n === r.candidates.length ? '' : ` ${joinWords(r.equalMonths.map((m) => monthText(m)), 'in')}`;
  return n === 2
    ? ` Po privzetem štetju sta meseca${which} enakovredna; svetujemo zgodnejšega.`
    : ` Po privzetem štetju so meseci${which} enakovredni; svetujemo najzgodnejšega.`;
}

/** The answer in words, also read out to screen readers. */
export function answerText(r) {
  const best = r.candidates[r.best];
  const when = `${monthText(best.month, 'genitive')}, ${dayRange(best.firstDay, best.lastDay)}`;
  return r.identical ? `Mesec vloge ne vpliva na znesek. Vlogo lahko oddate že ${when}` : `Vlogo oddajte ${when}${equalText(r)}`;
}

/** The next best month that is materially worse, so that the gain is never overstated. */
const runnerUp = (r) => r.candidates.filter((c) => c.diffTotal >= PARAMS.materialDifference).sort((a, b) => a.diffTotal - b.diffTotal)[0];

function deadlines(r) {
  const best = r.candidates[r.best];
  const { filing } = r;
  const last = r.identical ? filing.latest : best.lastDay;
  const safe = r.identical ? filing.safeLatest : best.safeLastDay;
  return h('ul', { class: 'porodniska-notes' },
    safe && safe < last && h('li', null, `Varen zadnji dan: ${dateWithWeekday(safe)}`),
    h('li', null, `Skrajni dan${r.identical ? '' : ' za ta mesec'}: ${dateWithWeekday(last)}`),
    h('li', null, filing.employerNotice >= filing.today
      ? `Delodajalca obvestite o začetku dopusta najpozneje: ${dateWithWeekday(filing.employerNotice)}`
      : `Delodajalca obvestite takoj. Rok, 30 dni pred začetkom dopusta, je potekel ${formatDate(filing.employerNotice)}.`));
}

function figure(r) {
  const best = r.candidates[r.best];
  const other = runnerUp(r);
  return h('div', { class: 'stack' },
    deadlines(r),
    stat({
      size: 'large', label: 'Bruto nadomestilo na mesec', value: formatEUR(best.maternity),
      delta: other && `${formatEUR(other.diffMonthly)} na mesec več kot pri vlogi ${monthText(other.month, 'genitive')}`,
    }),
    h('div', { class: 'row porodniska-stats' },
      stat({ label: 'Neto na mesec, približno', value: formatEUR(best.net, { decimals: 0 }) }),
      other && stat({ label: 'Več bruto v celotnem dopustu, približno', value: formatEUR(other.diffTotal, { decimals: 0 }) }),
      best.capped && r.parentalDays > 0 && stat({ label: 'Starševski del, bruto na mesec (omejen)', value: formatEUR(best.parental) })));
}

/* ---------- Warnings ---------- */

/** What would happen to the recommendation if the CSD treated bonuses differently. */
function alternativeText(r, alternative, condition) {
  const best = r.candidates[r.best];
  const month = monthText(best.month, 'genitive');
  if (alternative.changesRecommendation) {
    return `${condition}, bi bila ugodnejša vloga ${monthText(r.candidates[alternative.best].month, 'genitive')}, in sicer za ${formatEUR(alternative.lossMonthly)} bruto na mesec (skupaj približno ${formatEUR(alternative.lossTotal, { decimals: 0 })}).`;
  }
  const amount = `${condition}, bi bilo nadomestilo pri vlogi ${month} ${formatEUR(alternative.candidates[r.best].maternity)} bruto na mesec`;
  if (r.candidates.length === 1) return `${amount}.`;
  const other = runnerUp(r);
  if (!other) return `${amount}. Drug mesec ne bi bil občutno boljši.`;
  const advantage = alternative.candidates[r.best].maternity - alternative.candidates.find((c) => c.month === other.month).maternity;
  return Math.abs(advantage) < 0.005
    ? `${amount}, enako kot pri vlogi ${monthText(other.month, 'genitive')}.`
    : `${amount}. ${advantage > 0 ? 'Prednost pred vlogo' : 'Zaostanek za vlogo'} ${monthText(other.month, 'genitive')} bi bil${advantage > 0 ? 'a' : ''} ${formatEUR(Math.abs(advantage))} na mesec.`;
}
const spreadText = (r) => alternativeText(r, r.sensitivity, 'Če bi CSD dodatek razdelil na vse mesece leta, za katero je bil izplačan');
const withoutText = (r) => alternativeText(r, r.withoutBonuses, 'Če dodatka sploh ne bi upošteval');

function bonusWarning(r) {
  return notice({ tone: 'warning', title: 'Pred oddajo vloge vprašajte CSD' },
    h('div', { class: 'stack' },
      h('p', null, 'Primerjava mesecev je odvisna od poslovne uspešnosti ali 13. plače. Računamo, da center za socialno delo (CSD) ves znesek upošteva v mesecu izplačila, vendar to uradno ni pojasnjeno.'),
      h('ul', { class: 'porodniska-notes' }, h('li', null, spreadText(r)), h('li', null, withoutText(r))),
      h('p', null, 'CSD vprašajte, ali tak dodatek šteje v osnovo in kateremu mesecu ga pripiše.')));
}

/** Model B would favour a later month among equally good ones: information, not advice. */
function laterIfSpreadNotice(r) {
  const { best, lossMonthly } = r.sensitivity;
  return notice({ tone: 'info', title: 'Kaj pa, če CSD dodatek šteje drugače?' },
    h('div', { class: 'stack' },
      h('p', null, `Računamo, da CSD poslovno uspešnost ali 13. plačo v celoti upošteva v mesecu izplačila. Če bi jo razdelil na vse mesece leta, za katero je bila izplačana, bi bila vloga ${monthText(r.candidates[best].month, 'genitive')} lahko boljša za ${formatEUR(lossMonthly)} bruto na mesec. Ta razlaga ni potrjena.`),
      h('p', null, 'Čakanje prinaša tveganje: če se otrok rodi prej, boste vlogo oddali šele po porodu. Če vam ta razlika veliko pomeni, pred oddajo vprašajte CSD, ali tak dodatek šteje v osnovo in kateremu mesecu ga pripiše.'),
      h('p', null, withoutText(r))));
}

const NOTES = {
  [WARNINGS.BONUS_AMOUNT]: (r) => `Dodatna izplačila ne vplivajo na izbiro meseca, vplivajo pa na znesek. ${spreadText(r)} ${withoutText(r)}`,
  [WARNINGS.SMALL_DIFFERENCE]: (r) => {
    const list = r.candidates.filter((c) => c.diffTotal !== 0 && Math.abs(c.diffTotal) < PARAMS.materialDifference)
      .map((c) => `${formatEUR(Math.abs(c.diffTotal))} ${c.diffTotal < 0 ? 'več' : 'manj'} pri vlogi ${monthText(c.month, 'genitive')}`);
    return `Razlika v celotnem dopustu je zelo majhna: ${joinWords(list, 'in')}. Razlik pod ${formatEUR(PARAMS.materialDifference, { decimals: 0 })} pri izbiri ne upoštevamo.`;
  },
  [WARNINGS.FUTURE_ESTIMATES]: () => 'Zneski za tekoči mesec in prihodnje mesece so ocena. Ko dobite plačilno listo, izračun ponovite.',
  [WARNINGS.DOUBLE_SALARY]: (r) => `Znesek, izplačan ${joinWords(r.doubleSalaryMonths.map((m) => monthText(m, 'genitive')), 'in')}, je precej višji od drugih. Če sta to dve plači v enem mesecu, ni jasno, kako ju CSD razporedi. Če je v njem poslovna uspešnost ali 13. plača, jo prestavite v 3. korak.`,
  [WARNINGS.PAID_SAME_MONTH]: () => 'Uradni primeri obravnavajo samo plačo, izplačano naslednji mesec. Ker jo vi prejmete v istem mesecu, pri CSD preverite, katere mesece bo upošteval.',
  [WARNINGS.MIN_BASE_USED]: () => `Pri mesecih brez plače ali z zelo nizko plačo smo upoštevali najnižjo osnovo, približno ${formatEUR(PARAMS.minBase)}. Uradnega bruto zneska nismo našli. Če je bila plača le izplačana prej ali pozneje, je ta ocena lahko napačna.`,
  [WARNINGS.CAP_APPLIED]: () => `Starševsko nadomestilo je navzgor omejeno na ${formatEUR(parentalCap())} bruto na mesec. Meja se predvidoma zviša februarja 2027. Materinsko nadomestilo nima zgornje meje.`,
  [WARNINGS.SINGLE_CANDIDATE]: () => 'Vlogo lahko oddate samo še v enem koledarskem mesecu, zato izbire med meseci ni.',
};

function warnings(r) {
  const has = (code) => r.warnings.includes(code);
  const notes = Object.keys(NOTES).filter(has).map((code) => h('li', null, NOTES[code](r)));
  return [
    has(WARNINGS.BONUS_YEAR_MISSING) && notice({ tone: 'warning', title: 'Morda manjka dodatno izplačilo' },
      `Niste vpisali izplačila za ${joinWords(r.missingBonusMonths.map((m) => monthText(m)), 'in')}. Če ste ga prejeli oziroma ga pričakujete, ga dodajte; od tega je odvisno priporočilo. Če ga ni, v 3. koraku za ta mesec vpišite 0.`),
    has(WARNINGS.BONUS_ATTRIBUTION) && bonusWarning(r),
    has(WARNINGS.LATER_IF_SPREAD) && laterIfSpreadNotice(r),
    has(WARNINGS.NO_SAFE_MARGIN) && notice({ tone: 'warning', title: 'Časa za oddajo je zelo malo' },
      `CSD priporoča vlogo vsaj 30 dni pred predvidenim datumom poroda, v tem mesecu pa to ni več mogoče. Zakonski rok poteče ${formatDate(r.filing.latest)}.`),
    has(WARNINGS.TIGHT_DEADLINE) && notice({ tone: 'warning', title: 'Vlogo raje oddajte elektronsko' },
      'Časa je malo ali pa je skrajni dan na koncu tedna. Vlogo oddajte prek eUprave ali osebno v času uradnih ur, ne po pošti.'),
    has(WARNINGS.LATER_MONTH) && notice({ tone: 'warning', title: 'Čakanje prinaša tveganje' },
      'Če se otrok rodi, preden oddate vlogo, šteje mesec, v katerem jo dejansko oddate. Upoštevajte tudi nasvet svojega ginekologa.'),
    notes.length > 0 && notice({ tone: 'info', title: 'Upoštevajte še' }, h('ul', { class: 'porodniska-notes' }, notes)),
  ];
}

/* ---------- Comparison ---------- */

function comparison(r) {
  return dataTable({
    caption: 'Primerjava mesecev vloge', rows: r.candidates, bestIndex: r.identical ? -1 : r.best,
    columns: [
      { key: 'month', label: 'Vloga', format: (month, c) => [monthText(month), h('div', { class: 'muted small' }, shortDayRange(c.firstDay, c.lastDay))] },
      { key: 'maternity', label: 'Bruto na mesec', align: 'right', format: (v, c) => [formatEUR(v), h('div', { class: 'muted small' }, `neto ≈ ${formatEUR(c.net, { decimals: 0 })}`)] },
      { key: 'diffTotal', label: 'Razlika v celoti', align: 'right', format: (v) => (v === 0 ? '–' : `${v > 0 ? '−' : '+'}${formatEUR(Math.abs(v), { decimals: Math.abs(v) < PARAMS.materialDifference ? 2 : 0 })}`) },
    ],
  });
}

/** One strip of months per candidate; the text next to it says the same in words. */
function countedMonths(r) {
  const all = monthRange(r.candidates[0].window.first, r.candidates.at(-1).window.last);
  const anyBonus = r.candidates.some((c) => c.months.some((m) => m.hasBonus));
  const strip = (c) => {
    const counted = new Map(c.months.map((m) => [m.month, m]));
    return h('div', { class: 'month-strip', 'aria-hidden': 'true', style: { '--months': String(all.length) } }, all.map((key) => {
      const m = counted.get(key);
      return h('span', { class: ['month-strip__cell', m && 'is-counted', m?.hasBonus && 'has-bonus'].filter(Boolean).join(' ') }, String(Number(key.slice(5))));
    }));
  };
  return h('div', { class: 'month-strips' },
    h('h3', { class: 'bar-list__title' }, 'Kateri meseci izplačila štejejo'),
    r.candidates.map((c, i) => {
      const bonusMonths = c.months.filter((m) => m.hasBonus).map((m) => `${monthText(m.month, 'short')}: ${formatEUR(m.bonus, { decimals: 0 })}`);
      return h('div', { class: `month-strips__item${i === r.best && !r.identical ? ' is-best' : ''}` },
        h('p', { class: 'small' }, h('strong', null, `Vloga ${monthText(c.month, 'genitive')}: `), `${monthText(c.window.first)} – ${monthText(c.window.last)}`),
        strip(c),
        bonusMonths.length > 0 && h('p', { class: 'muted small' }, `Dodatna izplačila: ${bonusMonths.join(', ')}`));
    }),
    h('p', { class: 'muted small' }, `Številke so meseci v letu. Obarvani meseci štejejo${anyBonus ? ', črta spodaj označuje dodatno izplačilo' : ''}.`));
}

export function resultView(r) {
  return resultPanel({ answer: answerText(r), figure: figure(r) },
    warnings(r), comparison(r), countedMonths(r),
    h('p', { class: 'muted small' }, 'Izračun je informativen. O nadomestilu odloči CSD.'),
    h('div', null, printButton()));
}

export function closedView({ filing }) {
  return resultPanel({ answer: 'Vlogo oddajte čim prej' },
    notice({ tone: 'danger', title: 'Rok za vlogo pred porodom je potekel' },
      `Vlogo je bilo treba oddati najpozneje ${formatDate(filing.latest)}, 28 dni pred predvidenim datumom poroda. Če se uveljavlja po tem roku, se pravica prizna šele z dnem rojstva otroka.`),
    h('p', null, 'Priporočila za mesec vloge zato ne računamo. Obrnite se na svoj CSD.'));
}

export const estimateBadge = () => badge({ label: 'ocena' });
