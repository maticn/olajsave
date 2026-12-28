/** Income of one parent: three totals, or amounts by code from one or more yearly statements. */
import { h, render } from '../../ui/dom.js';
import { formatEUR, plural } from '../../ui/format.js';
import { announce, button, card, checkbox, details, moneyInput, notice, numberStepper, privacyNote, segmented, toast } from '../../ui/components.js';
import { incomeFromStatements } from '../../calc/dohodnina.js';
import { PARAMS } from '../../calc/dohodnina-params.js';
import { GROUPS, PARENT_NAMES, addStatement, isDuplicate, isEmptyStatement, isUnreadable, newStatement } from './model.js';
import { statementReader } from './statement-reader-ui.js';

/** Name of the first column changed with the form for 2026. */
const incomeColumn = (year) => (year < 2026 ? '»Dohodek«' : '»Dohodek, ki se všteva v davčno osnovo«');

const GROUP_FIELDS = {
  regular: { title: 'Plača in drugi redni dohodki', hint: 'Seštejte vrstice 1101, 1102, 1104, 1105, 1107, 1108, 1109 in 1110 ter morebitno pogodbeno delo (1230).' },
  vacation: { title: 'Regres za letni dopust (1103)' },
  bonus: { title: 'Poslovna uspešnost (1111)' },
  winter: { title: 'Zimski regres (1112)' },
};

/** Amount field that hands over unreadable text as text, so that it is not taken for an empty field. */
function amountInput({ value, onChange, ...options }) {
  const node = moneyInput({
    ...options, value: isUnreadable(value) ? null : value,
    onChange: (v) => onChange(v === null && node.input.value.trim() !== '' ? node.input.value : v),
  });
  if (isUnreadable(value)) {
    node.input.value = value;
    node.setError('Vpišite znesek, na primer 1.850,00.');
  }
  return node;
}

/**
 * @param {{who: 'mother'|'father', store: object}} o
 * @returns {{node: HTMLElement, refresh: () => void, renderSums: () => void, destroy: () => void}}
 */
export function parentCard({ who, store }) {
  const name = PARENT_NAMES[who];
  const get = () => store.get()[who];
  const set = (patch) => store.set((s) => ({ [who]: { ...s[who], ...patch } }));
  const body = h('div', { class: 'stack' });
  const sums = h('div', { class: 'stack' });

  /** Question about a statement that looks the same as one already entered. */
  const question = h('div');
  const reader = statementReader({ owner: name, getYear: () => store.get().year, onConfirm: confirmed });

  function confirmed(statement) {
    if (!isDuplicate(get(), statement)) return apply(statement);
    const close = () => render(question);
    const no = button({ label: 'Ne dodaj', onClick: () => { close(); body.querySelector('input')?.focus(); } });
    const yes = button({ label: 'Dodaj še enkrat', onClick: () => { close(); apply(statement); } });
    const text = 'Ta izpisek je videti enak že vnesenemu. Ga res želite dodati še enkrat?';
    render(question, notice({ tone: 'warning', title: text }, h('div', { class: 'row' }, no, yes)));
    no.focus();
    announce(text);
  }

  function apply(statement) {
    const next = addStatement(get(), statement);
    set(next);
    refresh();
    toast(next.statements.length > 1 ? `Dodan je ${next.statements.length}. izpisek (${name.toLowerCase()}).` : `Zneski so vpisani (${name.toLowerCase()}).`);
    body.querySelector('input')?.focus();
  }

  /* ---------- Three totals ---------- */

  function quickFields() {
    const { year } = store.get();
    const limit = formatEUR(PARAMS[year].exempt.averageWage);
    const input = (key, label, hint, optional) => amountInput({
      label, hint, optional, value: get().quick[key], onChange: (v) => set({ quick: { ...get().quick, [key]: v } }),
    });
    return [
      input('gross', 'Obdavčljivi dohodek', `Vrstica SKUPAJ v stolpcu ${incomeColumn(year)}. Od nje odštejte vrstice 1103, 1111 in 1112.`),
      input('contributions', 'Prispevki', 'Vrstica SKUPAJ v stolpcu »Prispevki za socialno varnost«, brez vrstic 1103, 1111 in 1112.'),
      input('prepayment', 'Akontacija dohodnine', 'Vrstica SKUPAJ v stolpcu »Akontacija dohodnine«. Potrebujemo jo samo za prikaz vračila ali doplačila.', true),
      input('costs', 'Normirani stroški', 'Vrstica SKUPAJ v stolpcu »Normirani stroški«, če je tam znesek.', true),
      h('p', { class: 'small' }, 'Hitri vnos je samo za izpisek, na katerem so v vrstici SKUPAJ le dohodki iz zaposlitve. Če so na njem tudi druge šifre (na primer 1106, 1211, 1212 ali najemnine), izberite »Po izpisku«.'),
      h('p', { class: 'muted small' }, `Je bil regres ali druga nagrada (1111 in 1112 skupaj) višja od ${limit}? Izberite »Po izpisku«, da upoštevamo tudi obdavčeni del.`),
    ];
  }

  /* ---------- Amounts by code ---------- */

  function updateGroup(id, group, patch) {
    set({ statements: get().statements.map((s) => (s.id === id ? { ...s, [group]: { ...s[group], ...patch } } : s)) });
  }

  function groupFields(statement, group, { withCosts } = {}) {
    const field = (key, label, hint, optional) => amountInput({
      label, hint, optional, value: statement[group][key], onChange: (v) => updateGroup(statement.id, group, { [key]: v }),
    });
    const { title, hint } = GROUP_FIELDS[group];
    return h('div', { class: 'stack' },
      h('div', null, h('h4', null, title), hint && h('p', { class: 'field__hint' }, hint)),
      field('income', 'Dohodek', group === 'regular' ? `Stolpec ${incomeColumn(store.get().year)}` : 'Celoten znesek z izpiska'),
      field('contributions', 'Prispevki', 'Stolpec »Prispevki za socialno varnost«'),
      field('prepayment', 'Akontacija', 'Stolpec »Akontacija dohodnine«', true),
      withCosts && field('costs', 'Normirani stroški', 'Samo če je v tem stolpcu znesek', true));
  }

  function statementFields(statement, index, count) {
    const filled = (groups) => groups.some((g) => Object.values(statement[g]).some((v) => v !== null));
    return h('div', { class: 'stack' },
      h('div', { class: 'row' }, h('h3', null, count > 1 ? `${index + 1}. izpisek` : 'Izpisek'),
        count > 1 && button({ label: 'Odstrani', ariaLabel: `Odstrani ${index + 1}. izpisek (${name.toLowerCase()})`, variant: 'danger', icon: 'trash', small: true, onClick: () => {
          set({ statements: get().statements.filter((s) => s.id !== statement.id) });
          refresh();
          body.querySelector('input')?.focus();
        } })),
      groupFields(statement, 'regular', { withCosts: true }),
      details({ summary: 'Regres (1103)', open: filled(['vacation']) }, groupFields(statement, 'vacation')),
      details({ summary: 'Poslovna uspešnost in zimski regres (1111, 1112)', open: filled(['bonus', 'winter']) },
        groupFields(statement, 'bonus'), groupFields(statement, 'winter')));
  }

  function detailedFields() {
    const { statements } = get();
    return [
      statements.map((s, i) => statementFields(s, i, statements.length)),
      // Below the fields: it appears while the user is typing and must not push them down.
      sums,
      h('p', { class: 'small' }, 'Ste v tem letu prejeli tudi plačo drugega delodajalca, nadomestilo za starševsko varstvo ali bolniško neposredno od ZZZS? Dodajte še ta izpisek.'),
      h('div', null, button({ label: 'Dodaj še en izpisek', ariaLabel: `Dodaj še en izpisek (${name.toLowerCase()})`, icon: 'plus', small: true, onClick: () => {
        set({ statements: [...get().statements, newStatement()] });
        refresh();
        const headings = body.querySelectorAll('h3');
        headings[headings.length - 1]?.closest('.stack').querySelector('input')?.focus();
      } })),
    ];
  }

  /** Totals of all statements and the taxed part of the partly exempt payments. */
  function renderSums() {
    const { mode, statements } = get();
    const unreadable = statements.some((s) => GROUPS.some((g) => Object.values(s[g]).some(isUnreadable)));
    if (mode !== 'detailed' || unreadable || statements.every(isEmptyStatement)) return render(sums);
    const { year } = store.get();
    const { averageWageYear, winterSeparate } = PARAMS[year].exempt;
    const r = incomeFromStatements(statements, year);
    const total = (key) => formatEUR(GROUPS.reduce((s, g) => s + r.groups[g][key], 0));
    const count = statements.filter((s) => !isEmptyStatement(s)).length;
    const source = averageWageYear ? `, začasno povprečna plača za leto ${averageWageYear}` : '';
    const part = (label, p, more = '') => p.income > 0 && h('p', null, `${label}: ${formatEUR(p.income)}, od tega obdavčeno `, h('strong', null, formatEUR(p.taxable)), ` (neobdavčeno do ${formatEUR(p.limit)}${source}${more}).`);
    render(sums, notice({ title: `${name}, vneseno: ${plural(count, ['izpisek', 'izpiska', 'izpiski', 'izpiskov'])}` },
      h('p', null, 'Dohodek ', h('strong', null, total('income')), ', prispevki ', h('strong', null, total('contributions')), ', akontacija ', h('strong', null, total('prepayment')), '.'),
      part('Regres', r.parts.vacation),
      part('Poslovna uspešnost in zimski regres', r.parts.bonus, winterSeparate === null ? '' : `; zimski regres ima za leto ${year} svojo mejo ${formatEUR(winterSeparate)}`)));
  }

  /* ---------- Other allowances ---------- */

  function otherFields() {
    const { year } = store.get();
    const months = numberStepper({ label: 'Polni meseci zaposlitve', value: get().youthMonths, min: 1, max: 12, onChange: (v) => set({ youthMonths: v }) });
    months.hidden = !get().youth;
    return details({ summary: 'Druge olajšave (neobvezno)', open: get().youth || get().other !== null },
      checkbox({
        label: 'Olajšava za mlade', hint: `Za zaposlene do vključno leta, v katerem dopolnijo 29 let. V letu ${year} znaša ${formatEUR(PARAMS[year].youth)}.`,
        checked: get().youth, onChange: (v) => { set({ youth: v }); months.hidden = !v; },
      }),
      months,
      amountInput({
        label: 'Druge olajšave skupaj', optional: true, value: get().other, onChange: (v) => set({ other: v }),
        hint: 'Na primer vaše premije za dodatno pokojninsko zavarovanje ali olajšava za invalidnost. Splošno olajšavo upoštevamo sami.',
      }));
  }

  function refresh() {
    render(body,
      segmented({
        label: `Način vnosa (${name.toLowerCase()})`, hideLabel: true, value: get().mode,
        options: [{ value: 'quick', label: 'Hitro' }, { value: 'detailed', label: 'Po izpisku' }],
        onChange: (mode) => { set({ mode }); refresh(); body.querySelector('input:checked')?.focus(); },
      }),
      get().mode === 'quick' ? quickFields() : detailedFields(),
      otherFields());
    renderSums();
  }

  const node = card({ title: name, level: 2 }, reader, question, body, privacyNote());
  refresh();
  return { node, refresh, renderSums, destroy: () => reader.destroy() };
}
