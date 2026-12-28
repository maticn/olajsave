/** List of children: birth month, special care, months in which it counts, and who claimed them during the year. */
import { h, render } from '../../ui/dom.js';
import { button, card, checkbox, field, notice, selectInput } from '../../ui/components.js';
import { MAX_CHILDREN, eligibility } from '../../calc/dohodnina.js';
import { PARAMS } from '../../calc/dohodnina-params.js';
import { formatEUR, formatMonth } from '../../ui/format.js';
import { MAX_NAME, OLDEST_CHILD, ageIn, birthOf, childRange, isAdult, newChild } from './model.js';

const MONTH_OPTIONS = [{ value: '', label: 'Mesec' }, ...Array.from({ length: 12 }, (_, i) => ({
  value: String(i + 1).padStart(2, '0'), label: formatMonth(2000, i).split(' ')[0],
}))];
const CLAIMED_OPTIONS = [
  { value: '', label: 'Ne vem / ne želim navesti' }, { value: 'mother', label: 'Mati, celo leto' },
  { value: 'father', label: 'Oče, celo leto' }, { value: 'none', label: 'Nihče' },
];

function nameInput(value, onChange) {
  const input = h('input', { type: 'text', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false', maxlength: String(MAX_NAME), value, onInput: () => onChange(input.value) });
  return field({ label: 'Ime ali oznaka', optional: true, hint: 'Samo za lažje branje rezultata.', input, control: h('div', { class: 'control' }, input) });
}

/** @returns {{node: HTMLElement, refresh: () => void}} */
export function childrenCard({ store }) {
  const list = h('ol', { class: 'item-list' });
  const update = (id, patch) => store.set((s) => ({ children: s.children.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
  const addButton = button({ label: 'Dodaj otroka', icon: 'plus', onClick: () => {
    store.set((s) => ({ children: [...s.children, newChild()] }));
    refresh();
    list.lastElementChild.querySelector('input, select').focus();
  } });

  function item(child, index) {
    const { year } = store.get();
    const current = () => store.get().children.find((c) => c.id === child.id);
    const extra = h('div', { class: 'stack' });

    const perYear = (key, value) => update(child.id, { [key]: { ...current()[key], [year]: value } });

    /** From when to when the child counts; the first possible month is the month of birth. */
    function monthRange(c, auto) {
      const options = MONTH_OPTIONS.slice(auto.from).map((o, i) => ({ value: String(auto.from + i), label: o.label }));
      const range = childRange(c, year);
      const input = (key, label) => selectInput({
        label, options, value: String(range[key]),
        onChange: (v) => { perYear('ranges', { ...childRange(current(), year), [key]: Number(v) }); check(); },
      });
      const from = input('from', 'Vzdrževan od meseca');
      const to = input('to', 'do meseca');
      const check = () => {
        const now = childRange(current(), year);
        to.setError(now.from > now.to ? 'Zadnji mesec ne sme biti pred prvim.' : null);
      };
      check();
      return [
        h('div', { class: 'row row--end' }, from, to),
        auto.from > 1 && h('p', { class: 'field__hint' }, 'Računamo, da mesec rojstva šteje cel. FURS tega ni izrecno potrdil.'),
      ];
    }

    /** Adults count only once the user has confirmed the conditions for the selected year. */
    function adultConditions(c) {
      const limit = (amount) => formatEUR(amount);
      const { base, specialCare } = PARAMS[year].child;
      const older = ageIn(c, year) > 26;
      return [
        notice({ tone: older ? 'warning' : 'info', title: older ? `Otrok je leta ${year} star več kot 26 let` : `Otrok je leta ${year} polnoleten` },
          h('div', { class: 'stack' },
            older
              ? h('p', null, 'Šteje samo izjemoma: če se je na študij vpisal do 26. leta, in sicer največ 6 let od vpisa na dodiplomski ali 4 leta od vpisa na podiplomski študij.')
              : h('p', null, 'Šteje, če se redno šola (prekinitev največ eno leto), ni zaposlen in ne opravlja dejavnosti. Šteje tudi, če je prijavljen pri zavodu za zaposlovanje in ima isto stalno prebivališče kot vi.'),
            h('p', null, `Njegovi lastni dohodki morajo biti nižji od ${limit(base)}. Štipendija, družinska pokojnina in delo prek študentskega servisa se ne štejejo.`),
            h('p', null, `Za otroka s statusom invalida veljajo druga pravila: če se šola, starost ni omejena, sicer je meja dohodkov ${limit(specialCare)}.`),
            h('p', null, 'Če otrok dela in ga uveljavljate, sam izgubi sorazmerni del svoje splošne olajšave.'))),
        checkbox({
          label: `Izpolnjuje pogoje za leto ${year}`, hint: 'Dokler tega ne potrdite, otroka v izračunu ne upoštevamo.',
          checked: Boolean(c.confirmed[year]), onChange: (v) => { perYear('confirmed', v); renderMonths(); extra.querySelector('input[type=checkbox]').focus(); },
        }),
      ];
    }

    function renderMonths() {
      const c = current();
      const birth = birthOf(c);
      if (!birth) return render(extra);
      const auto = eligibility(birth, year);
      if (auto.months === 0) return render(extra, h('p', { class: 'small' }, `Za leto ${year} tega otroka ne upoštevamo, ker še ni bil rojen.`));
      render(extra, isAdult(c, year) && adultConditions(c), childRange(c, year) && monthRange(c, auto));
    }
    const setBirth = (patch) => { update(child.id, { ...patch, ranges: {}, confirmed: {} }); renderMonths(); };

    const years = Array.from({ length: OLDEST_CHILD + 1 }, (_, i) => String(year - i));
    if (child.birthYear && !years.includes(child.birthYear)) years.unshift(child.birthYear);
    const node = h('li', null, h('div', { class: 'stack' },
      h('div', { class: 'row' }, h('h3', null, `${index + 1}. otrok`),
        button({ label: 'Odstrani', ariaLabel: `Odstrani ${index + 1}. otroka`, variant: 'danger', icon: 'trash', small: true, onClick: () => {
          store.set((s) => ({ children: s.children.filter((c) => c.id !== child.id) }));
          refresh();
          addButton.focus();
        } })),
      h('div', { class: 'row row--end' },
        selectInput({ label: 'Mesec rojstva', options: MONTH_OPTIONS, value: child.birthMonth, onChange: (v) => setBirth({ birthMonth: v }) }),
        selectInput({ label: 'Leto rojstva', options: [{ value: '', label: 'Leto' }, ...years.map((y) => ({ value: y, label: y }))], value: child.birthYear, onChange: (v) => setBirth({ birthYear: v }) })),
      extra,
      checkbox({ label: 'Potrebuje posebno nego in varstvo', hint: 'Ima pravico do dodatka za nego otroka ali dodatka za pomoč in postrežbo.', checked: child.specialCare, onChange: (v) => update(child.id, { specialCare: v }) }),
      h('div', { class: 'row row--end' },
        nameInput(child.name, (v) => update(child.id, { name: v })),
        selectInput({ label: 'Kdo je imel olajšavo pri plači?', options: CLAIMED_OPTIONS, value: child.claimed, hint: 'Neobvezno, za primerjavo s sedanjim stanjem.', onChange: (v) => update(child.id, { claimed: v }) }))));
    renderMonths();
    return node;
  }

  function refresh() {
    const { children } = store.get();
    render(list, children.map(item));
    list.hidden = children.length === 0;
    addButton.disabled = children.length >= MAX_CHILDREN;
  }

  const node = card({ step: 3, title: 'Otroci', description: 'Vpišite vse otroke, ki jih vzdržujeta. Vrstni red vpisa ni pomemben.' }, list, h('div', null, addButton));
  refresh();
  return { node, refresh };
}
