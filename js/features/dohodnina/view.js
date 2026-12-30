/** "Olajšava za otroke": which parent should claim which child, and for which months. */
import { h, render } from '../../ui/dom.js';
import { createStore } from '../../state.js';
import { trackOnce } from '../../analytics.js';
import { announce, card, dataTransfer, emptyState, featureLayout, pageHeader, sectionHeader, segmented } from '../../ui/components.js';
import { optimise } from '../../calc/dohodnina.js';
import { TAX_YEARS } from '../../calc/dohodnina-params.js';
import { PARENTS, initialState, isStarted, readState } from './model.js';
import { parentCard } from './parent-card.js';
import { childrenCard } from './children-card.js';
import { PORTABLE_VERSION, fromPortable, toPortable } from './portable.js';
import { answerText, resultView } from './result.js';
import { howCalculated } from './explanation.js';

const store = createStore('dohodnina', initialState);

/** From this many children the search takes noticeable time, so it waits until typing stops. */
const SLOW_FROM = 6;
const SLOW_DELAY = 250;

export function mount(root) {
  const result = h('div', { class: 'stack' });
  const explanation = howCalculated();
  let calculationTimer = null;
  let announceTimer = null;

  const entry = h('div', { class: 'stack' });
  let parents = [];

  /** Fresh input nodes from the store: when the page opens and after an import. */
  function buildEntry() {
    parents = PARENTS.map((who) => parentCard({ who, store }));
    const children = childrenCard({ store });
    render(entry,
      card({ step: 1, title: 'Za katero leto?' }, segmented({
        label: 'Leto, za katero se odmerja dohodnina', value: String(store.get().year),
        hint: 'Za leto 2026 oddate vlogo do 15. 2. 2027. Leto 2027 je namenjeno načrtovanju.',
        options: TAX_YEARS.map((y) => ({ value: String(y), label: String(y) })),
        onChange: (v) => {
          store.set({ year: Number(v) });
          parents.forEach((p) => p.refresh());
          children.refresh();
        },
      })),
      sectionHeader({ step: 2, title: 'Dohodki staršev' }),
      h('div', { class: 'columns-2' }, parents.map((p) => p.node)),
      children.node);
  }

  /** Stops a running read and drops unconfirmed amounts, so nothing of the old entries stays. */
  function discardEntry() {
    parents.forEach((p) => p.destroy());
    parents = [];
  }

  const transfer = dataTransfer({
    kind: 'dohodnina',
    maxVersion: PORTABLE_VERSION,
    getData: () => {
      const state = store.get();
      return isStarted(state) ? { version: PORTABLE_VERSION, data: toPortable(state), filename: `olajsave-olajsava-za-otroke-${state.year}.json` } : null;
    },
    applyData: (data, version) => {
      const imported = fromPortable(data, version);
      if (!imported.ok) return imported;
      discardEntry();
      store.set(imported.state);
      buildEntry();
      return { ok: true };
    },
  });

  /** Tells screen readers about the new state once typing has stopped. */
  function say(message) {
    clearTimeout(announceTimer);
    announceTimer = setTimeout(() => announce(message), 1200);
  }

  function show(state, { input, details, leftOut }) {
    const r = optimise(input);
    render(result, resultView({ result: r, input, details, children: state.children, leftOut }));
    explanation.update(r);
    say(answerText(r, state.children));
    trackOnce('calculator_result', { calculator: 'dohodnina' });
  }

  function update() {
    clearTimeout(calculationTimer);
    clearTimeout(announceTimer);
    parents.forEach((p) => p.renderSums());
    const state = store.get();
    const read = readState(state);
    if (isStarted(state)) trackOnce('calculator_start', { calculator: 'dohodnina' });
    const placeholder = (options) => {
      explanation.update(null);
      render(result, emptyState(options));
    };
    if (!isStarted(state)) {
      placeholder({ title: 'Tu bo vaš rezultat', text: 'Vpišite letne podatke obeh staršev in otroke. Zneske najdete na povzetku obračuna dohodkov, ki ga delodajalec pošlje do konca januarja.' });
    } else if (read.missing.length) {
      say(`Do rezultata manjka: ${read.missing.join('; ')}.`);
      placeholder({ title: 'Do rezultata manjka še malo', action: h('ul', { class: 'stack' }, read.missing.map((m) => h('li', null, m))) });
    } else if (read.input.children.length === 0) {
      placeholder({ title: `Za leto ${state.year} ni vzdrževanega otroka`, text: 'Preverite leto in datum rojstva. Polnoletnega otroka upoštevamo, ko potrdite, da izpolnjuje pogoje.' });
    } else if (state.children.length >= SLOW_FROM) {
      placeholder({ title: 'Računamo …' });
      calculationTimer = setTimeout(() => show(state, read), SLOW_DELAY);
    } else {
      show(state, read);
    }
  }

  buildEntry();
  root.append(
    pageHeader({ title: 'Olajšava za otroke: kdo naj jo uveljavlja', description: 'Vpišite letne podatke obeh staršev. Pokazali vam bomo, kdo naj uveljavlja katerega otroka in katere mesece, da skupaj plačata najmanj dohodnine.' }),
    featureLayout({
      inputs: [entry, transfer],
      result, below: explanation.node,
    }));
  update();
  const unsubscribe = store.subscribe(update);
  return () => {
    unsubscribe();
    clearTimeout(calculationTimer);
    clearTimeout(announceTimer);
    discardEntry();
  };
}
