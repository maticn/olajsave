/** "Porodniška": in which month to file the application so that the benefit is highest. */
import { h, render } from '../../ui/dom.js';
import { formatDate, formatEUR, plural } from '../../ui/format.js';
import { createStore } from '../../state.js';
import { trackOnce } from '../../analytics.js';
import {
  announce, button, card, dataTransfer, dateInput, emptyState, featureLayout, moneyInput, notice, numberStepper, pageHeader, privacyNote,
  segmented, selectInput,
} from '../../ui/components.js';
import {
  addDays, addMonths, bonusEffect, bonusPayoutMonths, calculate, defaultBonusYear, filingWindow, isAmount, isEstimate, isValidDate,
  requiredPayoutMonths, splitMonth,
} from '../../calc/porodniska.js';
import { PARAMS } from '../../calc/porodniska-params.js';
import { answerText, closedView, estimateBadge, resultView } from './result.js';
import { howCalculated, whatToEnter } from './explanation.js';
import { MAX_BONUSES, PORTABLE_VERSION, fileName, fromPortable, hasEntries, initialState, toPortable } from './portable.js';
import { joinWords, monthText } from './text.js';

/**
 * amounts: payout month → regular gross base; bonuses: { id, month ('' = not chosen), amount,
 * forYear (null = the usual year for that month) };
 * leave: '260' | '160' | 'custom'
 */
const store = createStore('porodniska', initialState);

let nextId = 1;

function todayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

/** A pregnancy lasts about 280 days, so anything outside this range is a typing mistake. */
const isPlausible = (dueDate, today) => isValidDate(dueDate) && dueDate >= addDays(today, -300) && dueDate <= addDays(today, 300);

/** Remark on an amount that is probably a typing mistake; null when it looks fine. */
function amountRemark(n, { low = true } = {}) {
  if (n === null) return null;
  if (!isAmount(n)) return 'Znesek je prevelik. Preverite ga.';
  if (n > 30000) return 'Znesek je zelo visok. Preverite, ali je pravilen.';
  if (!low || n === 0 || n >= 100) return null;
  const meant = Math.round(n * 1000);
  return `Znesek je zelo nizek.${meant >= 500 && meant <= 30000 ? ` Ste mislili ${formatEUR(meant, { decimals: 0 })}?` : ''} Vejica je decimalno ločilo.`;
}

/** Money input that shows amountRemark() once the user leaves the field. */
function checkedMoneyInput({ low, ...options }) {
  const node = moneyInput(options);
  const check = () => { const n = node.getValue(); if (n !== null) node.setError(amountRemark(n, { low })); };
  node.input.addEventListener('blur', check);
  check();
  return node;
}

export function mount(root) {
  let today = todayIso();
  const usableDueDate = () => {
    const { dueDate } = store.get();
    return isPlausible(dueDate, today) ? dueDate : null;
  };
  const requiredMonths = () => (usableDueDate() ? requiredPayoutMonths(usableDueDate(), today) : []);

  /** Month of a bonus, or '' when it cannot be chosen for the current due date. */
  const effectiveMonth = (bonus) => (bonusMonths().includes(bonus.month) ? bonus.month : '');
  const bonusMonths = () => (usableDueDate() ? bonusPayoutMonths(usableDueDate(), today) : []);

  /* ---------- Due date ---------- */

  const windowInfo = h('div', { 'aria-live': 'polite' });
  const dueDateInput = dateInput({
    label: 'Predvideni datum poroda', hint: 'Datum, ki ga je določil ginekolog.', value: store.get().dueDate,
    onChange: (v) => { store.set({ dueDate: v }); renderDueDate(); renderMonths(); renderBonuses(); },
  });

  function renderDueDate() {
    const { dueDate } = store.get();
    const dueDateOk = usableDueDate();
    // While a year is being typed the browser reports dates such as 0002-03-20.
    dueDateInput.setError(dueDate && !dueDateOk && dueDate >= '1000' ? 'Preverite datum. Biti mora največ 300 dni od danes.' : null);
    if (!dueDateOk) return render(windowInfo);
    const filing = filingWindow(dueDateOk, today);
    if (filing.status === 'closed') return render(windowInfo, notice({ tone: 'danger', title: 'Rok za vlogo pred porodom je potekel' }, `Iztekel se je ${formatDate(filing.latest)}.`));
    const months = filing.candidates.map((c) => monthText(c.month, 'genitive'));
    render(windowInfo, notice({ title: `Vlogo lahko oddate od ${formatDate(filing.from)} do ${formatDate(filing.latest)}` },
      months.length > 1 ? `Izbirate lahko, ali jo oddate ${joinWords(months)}. Vsak mesec zajame drugačen nabor 12 plač.` : `To je mogoče samo še ${months[0]}.`));
  }

  /* ---------- Monthly amounts ---------- */

  const payTimingInput = segmented({
    label: 'Kdaj prejmete plačo?', value: store.get().payTiming,
    hint: 'Za osnovo šteje mesec, v katerem je bila plača izplačana, ne mesec, za katerega ste jo zaslužili.',
    options: [{ value: 'next', label: 'Naslednji mesec (običajno)' }, { value: 'same', label: 'V istem mesecu' }],
    onChange: (payTiming) => { store.set({ payTiming }); renderMonths(); },
  });
  const monthGrid = h('div', { class: 'field-grid porodniska-months' });
  const fillAll = moneyInput({ label: 'Enak bruto znesek za vse mesece', optional: true, hint: 'Brez poslovne uspešnosti in 13. plače. Nato popravite samo mesece, ki odstopajo.' });
  const fillRow = h('div', { class: 'row row--end' }, fillAll, button({
    label: 'Vpiši v prazne mesece',
    onClick: () => fillMonths(false),
  }), button({ label: 'Prepiši vse', variant: 'ghost', onClick: () => fillMonths(true) }));

  function fillMonths(overwrite) {
    const v = fillAll.getValue();
    if (v === null) return fillAll.setError('Najprej vpišite znesek.');
    if (!isAmount(v)) return fillAll.setError(amountRemark(v));
    const { amounts } = store.get();
    const targets = requiredMonths().filter((m) => overwrite || (amounts[m] ?? null) === null);
    if (!targets.length) return fillAll.setError('Vsi meseci so že izpolnjeni. Če želite zamenjati vse zneske, izberite »Prepiši vse«.');
    fillAll.setError(null);
    store.set({ amounts: { ...amounts, ...Object.fromEntries(targets.map((m) => [m, v])) } });
    renderMonths();
    announce(`Znesek je vpisan v ${plural(targets.length, ['mesec', 'meseca', 'mesece', 'mesecev'])}.`);
  }
  const needDate = () => h('p', { class: 'muted' }, usableDueDate()
    ? 'Zneskov ne potrebujemo, ker je rok za vlogo pred porodom že potekel.'
    : 'Najprej vpišite predvideni datum poroda. Potem vam pokažemo, katere mesece potrebujemo.');

  function renderMonths() {
    const { amounts, payTiming } = store.get();
    const months = requiredMonths();
    fillRow.hidden = months.length === 0;
    render(monthGrid, months.map((key) => {
      const earned = payTiming === 'next' ? addMonths(key, -1) : key;
      return checkedMoneyInput({
        label: [`Izplačano ${monthText(key, 'genitive')} `, isEstimate(key, today) && estimateBadge()],
        hint: `plača za ${monthText(earned)}`, value: amounts[key] ?? null,
        onChange: (v) => store.set((s) => ({ amounts: { ...s.amounts, [key]: v } })),
      });
    }));
    render(monthsNote, months.length === 0 && needDate());
  }
  const monthsNote = h('div');

  /* ---------- Bonuses ---------- */

  const bonusList = h('ul', { class: 'item-list' });
  const addBonus = button({ label: 'Dodaj izplačilo', icon: 'plus', onClick: () => {
    const taken = store.get().bonuses.map((b) => b.month);
    // Most bonuses are paid in December, so offer the first December not used yet.
    const month = requiredMonths().find((m) => m.endsWith('-12') && !taken.includes(m)) ?? '';
    store.set((s) => ({ bonuses: [...s.bonuses, { id: nextId++, month, amount: null, forYear: null }] }));
    renderBonuses();
    bonusList.lastElementChild.querySelector('select').focus();
  } });
  const updateBonus = (id, patch) => store.set((s) => ({ bonuses: s.bonuses.map((b) => (b.id === id ? { ...b, ...patch } : b)) }));

  function bonusRow(bonus, i) {
    const name = `, ${i + 1}. izplačilo`;
    const named = (text) => [text, h('span', { class: 'visually-hidden' }, name)];
    const required = requiredMonths();
    const yearSlot = h('div', { class: 'porodniska-bonus__year' });
    const note = h('p', { class: 'muted small porodniska-bonus__note' });

    /** The year and the remark depend on the chosen month. */
    function sync() {
      const current = store.get().bonuses.find((b) => b.id === bonus.id);
      const month = effectiveMonth(current);
      yearSlot.hidden = month === '';
      note.hidden = true;
      if (month === '') return render(yearSlot);
      const usual = defaultBonusYear(month);
      const paidIn = splitMonth(month).year;
      const forYear = current.forYear ?? usual;
      render(yearSlot, selectInput({
        label: named('Za katero leto'), value: String(forYear),
        options: [paidIn - 1, paidIn].map((y) => ({ value: String(y), label: String(y) })),
        onChange: (y) => { updateBonus(bonus.id, { forYear: Number(y) }); syncNote(); },
      }));
      syncNote();
    }
    function syncNote() {
      const current = store.get().bonuses.find((b) => b.id === bonus.id);
      const effect = bonusEffect({ month: current.month, forYear: current.forYear ?? undefined }, usableDueDate(), today);
      note.hidden = effect === 'payout';
      note.textContent = effect === 'spread'
        ? 'Pri štetju po mesecu izplačila ne vpliva. Upoštevamo ga le v primerjavi, če bi CSD dodatek razdelil na vse leto.'
        : effect === 'none' ? 'To izplačilo na izračun ne vpliva.' : '';
    }

    const row = h('li', { class: 'row row--end' },
      selectInput({
        label: named('Mesec izplačila'), value: effectiveMonth(bonus),
        options: [{ value: '', label: 'Izberite mesec' }, ...bonusMonths().map((m) => ({
          value: m, label: monthText(m) + (!required.includes(m) ? ' (zunaj obdobja)' : isEstimate(m, today) ? ' (ocena)' : ''),
        }))],
        onChange: (month) => { updateBonus(bonus.id, { month, forYear: null }); sync(); },
      }),
      yearSlot,
      checkedMoneyInput({ label: named('Bruto znesek'), low: false, value: bonus.amount, onChange: (amount) => updateBonus(bonus.id, { amount }) }),
      button({ label: 'Odstrani', ariaLabel: `Odstrani ${i + 1}. izplačilo`, variant: 'danger', icon: 'trash', small: true, onClick: () => {
        store.set((s) => ({ bonuses: s.bonuses.filter((x) => x.id !== bonus.id) }));
        renderBonuses();
        addBonus.focus();
      } }),
      note);
    sync();
    return row;
  }

  function renderBonuses() {
    const available = bonusMonths().length > 0;
    const { bonuses } = store.get();
    addBonus.disabled = !available || bonuses.length >= MAX_BONUSES;
    bonusList.hidden = bonuses.length === 0 || !available;
    render(bonusList, bonuses.map(bonusRow));
  }

  /* ---------- Parental leave ---------- */

  const customDays = numberStepper({ label: 'Število dni', value: store.get().customDays, min: 0, max: PARAMS.parentalDaysMax, onChange: (n) => store.set({ customDays: n }) });
  customDays.hidden = store.get().leave !== 'custom';
  const leaveInput = segmented({
    label: 'Koliko dni starševskega dopusta boste izrabili vi?', value: store.get().leave,
    options: [{ value: '260', label: '260 dni' }, { value: '160', label: '160 dni' }, { value: 'custom', label: 'Drugo' }],
    onChange: (leave) => { store.set({ leave }); customDays.hidden = leave !== 'custom'; },
  });

  /* ---------- Result ---------- */

  const result = h('div', { class: 'stack' });
  let announceTimer = null;

  /** What the user still has to enter, as short phrases. */
  function missingInputs(missingMonths) {
    const { bonuses } = store.get();
    const items = [];
    if (missingMonths.length > 3) items.push(`bruto zneske za ${plural(missingMonths.length, ['mesec', 'meseca', 'mesece', 'mesecev'])}`);
    else if (missingMonths.length) items.push(`bruto znesek, izplačan ${joinWords(missingMonths.map((m) => monthText(m, 'genitive')), 'in')}`);
    bonuses.forEach((b, i) => {
      if (!effectiveMonth(b)) items.push(`mesec pri ${i + 1}. dodatnem izplačilu (ali ga odstranite)`);
      if (!isAmount(b.amount)) items.push(`znesek pri ${i + 1}. dodatnem izplačilu (ali ga odstranite)`);
    });
    return items;
  }

  function renderResult() {
    clearTimeout(announceTimer);
    if (today !== todayIso()) { // the page was left open overnight
      today = todayIso();
      renderDueDate();
      renderMonths();
      renderBonuses();
    }
    if (hasEntries(store.get())) trackOnce('calculator_start', { calculator: 'porodniska' });
    const dueDate = usableDueDate();
    if (!dueDate) return render(result, emptyState({ icon: 'calendar', title: 'Tu bo vaš rezultat', text: 'Vpišite predvideni datum poroda in bruto zneske po mesecih.' }));
    const { amounts, bonuses, leave, customDays: days, payTiming } = store.get();
    const r = calculate({ dueDate, today, salaries: amounts, parentalDays: leave === 'custom' ? days : Number(leave), paidSameMonth: payTiming === 'same',
      bonuses: bonuses.map((b) => ({ month: effectiveMonth(b), amount: b.amount, forYear: b.forYear ?? undefined })) });
    if (r.status === 'closed') return render(result, closedView(r));
    const missing = missingInputs(r.missingMonths);
    if (missing.length) {
      return render(result, emptyState({
        icon: 'calendar', title: 'Do rezultata manjka še malo',
        action: h('div', null, h('p', null, 'Vpišite še:'), h('ul', { class: 'porodniska-missing' }, missing.map((m) => h('li', null, m)))),
      }));
    }
    render(result, resultView(r));
    trackOnce('calculator_result', { calculator: 'porodniska' });
    announceTimer = setTimeout(() => announce(answerText(r)), 1200);
  }

  /* ---------- Export and import ---------- */

  const transfer = dataTransfer({
    kind: 'porodniska', maxVersion: PORTABLE_VERSION,
    getData: () => (hasEntries(store.get()) ? { version: PORTABLE_VERSION, data: toPortable(store.get()), filename: fileName(store.get()) } : null),
    applyData: (data, version) => {
      const imported = fromPortable(data, version);
      if (!imported.ok) return imported;
      store.set({ ...imported.state, bonuses: imported.state.bonuses.map((b) => ({ id: nextId++, ...b })) });
      showEntries();
      return { ok: true };
    },
  });

  /** Puts the state into all inputs. The export component stays in place, so its message and the focus are kept. */
  function showEntries() {
    const { dueDate, payTiming, leave, customDays: days } = store.get();
    dueDateInput.setValue(dueDate);
    payTimingInput.setValue(payTiming);
    leaveInput.setValue(leave);
    customDays.setValue(days);
    customDays.hidden = leave !== 'custom';
    fillAll.setValue(null);
    renderDueDate();
    renderMonths();
    renderBonuses();
  }

  /* ---------- Page ---------- */

  root.append(
    pageHeader({ title: 'Porodniška: kdaj oddati vlogo', description: 'Višina nadomestila je odvisna od meseca, v katerem oddate prvo vlogo. Vpišite svoje plače in pokazali vam bomo najugodnejši mesec.' }),
    featureLayout({
      inputs: [
        card({ step: 1, title: 'Kdaj pričakujete otroka?' }, dueDateInput, windowInfo),
        card({ step: 2, title: 'Bruto plače po mesecih', description: 'Vpišite plačo BREZ poslovne uspešnosti in 13. plače. Ti dve vpišite samo v 3. korak, sicer bosta šteti dvakrat.' },
          payTimingInput,
          whatToEnter(), monthsNote, fillRow, monthGrid, privacyNote()),
        card({ step: 3, title: 'Poslovna uspešnost, 13. plača, božičnica', description: 'Vpišite jih samo tukaj, ne v zneske iz 2. koraka. Dodajte tudi pričakovana izplačila. Če sta med meseci dva decembra, vpišite obe decembrski izplačili.' },
          h('p', { class: 'small' }, 'Pravilnik med podatki o osnovi navaja »plačilo za poslovno uspešnost« (šifra 1151), zato tako izplačilo prištejemo. Izrecnega uradnega pojasnila, da šteje, nismo našli. Vpišite samo izplačila, ki jih je delodajalec obračunal pod to šifro. Obveznega zimskega regresa ne vpisujte, ker ni del osnove.'),
          bonusList, h('div', null, addBonus)),
        card({ step: 4, title: 'Trajanje dopusta (neobvezno)', description: 'Vpliva samo na skupno razliko, ne na mesečni znesek. Upoštevamo še 105 dni materinskega dopusta.' }, leaveInput, customDays),
        transfer,
      ],
      result,
      below: howCalculated(),
    }));
  renderDueDate();
  renderMonths();
  renderBonuses();
  renderResult();
  const unsubscribe = store.subscribe(renderResult);
  return () => { clearTimeout(announceTimer); unsubscribe(); };
}
