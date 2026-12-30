/**
 * UI component library. Every function returns a DOM node ready to be appended; user-supplied
 * text is only ever inserted as text. Styles live in assets/css/components.css.
 *
 * Form components return the field element extended with:
 *   .input            the native control
 *   .getValue()       current value
 *   .setValue(v)      changes the value WITHOUT calling onChange
 *   .setError(msg)    shows an error (announced to screen readers); null or '' clears it
 *
 * Layout classes to combine with these (assets/css/layout.css): .stack, .stack-lg, .row,
 * .field-grid (many small inputs), .columns-2 (two cards side by side), .page-head, .item-list,
 * .no-print (hide on paper).
 */
import { h, outsideLink, render } from './dom.js';
import { downloadJson, envelope, openEnvelope, readJsonFile } from './data-file.js';
import { icon } from './icons.js';
import { track } from '../analytics.js';
import { formatNumber, parseAmount } from './format.js';

let counter = 0;
/**
 * Ids and names of form controls must stay meaningless ("field-7"). Browsers can remember typed values
 * under the id or name of a field even with autocomplete="off": Edge writes them to its profile on disk
 * when the name looks like known personal data. js/ui/dom.js refuses anything but uid('field') for them.
 */
const uid = (prefix) => `${prefix}-${++counter}`;

/* ---------- Form fields ---------- */

/**
 * Label + hint + control + error. The input components below already use it; call it directly
 * only for a custom control.
 * @param {object} o
 * @param {string} o.label
 * @param {string} [o.hint] shown between the label and the control
 * @param {string} [o.error] initial error
 * @param {boolean} [o.optional] adds "(neobvezno)" to the label
 * @param {HTMLElement} o.control element placed in the field
 * @param {HTMLElement} [o.input] native control to label and describe; defaults to `control`
 * @param {string} [o.className] extra class
 * @returns {HTMLElement & {input: HTMLElement, setError: (msg?: string|null) => void}}
 */
export function field({ label, hint, error, optional, control, input = control, className }) {
  const id = input.id || (input.id = uid('field'));
  const hintNode = hint ? h('p', { class: 'field__hint', id: `${id}-hint` }, hint) : null;
  const errorNode = h('p', { class: 'field__error', id: `${id}-error`, 'aria-live': 'polite' });
  const node = h('div', { class: ['field', className].filter(Boolean).join(' ') },
    h('label', { class: 'field__label', for: id }, label, optional && h('span', { class: 'field__optional' }, ' (neobvezno)')),
    hintNode, control, errorNode);
  node.input = input;
  node.setError = (msg) => {
    const text = msg || '';
    if (errorNode.textContent !== text) errorNode.textContent = text;
    node.classList.toggle('has-error', Boolean(text));
    if (text) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
    const described = [hintNode?.id, text && errorNode.id].filter(Boolean).join(' ');
    if (described) input.setAttribute('aria-describedby', described);
    else input.removeAttribute('aria-describedby');
  };
  node.setError(error);
  return node;
}

/** Attributes that keep the browser from remembering or remotely spell-checking what is typed. */
const PRIVATE_INPUT = { autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false' };

/**
 * Amount in euros. Parses while typing, tidies the format on blur ("2100" → "2.100,00") and
 * shows an error for unreadable or negative amounts.
 * @param {object} o
 * @param {string} o.label
 * @param {string} [o.hint]
 * @param {number|null} [o.value]
 * @param {boolean} [o.optional]
 * @param {boolean} [o.allowNegative]
 * @param {boolean} [o.disabled]
 * @param {(value: number|null) => void} [o.onChange] on every edit; null = empty or invalid
 */
export function moneyInput({ label, hint, value = null, optional, allowNegative = false, disabled, onChange }) {
  const toText = (n) => (n === null || n === undefined ? '' : formatNumber(n, { decimals: 2 }));
  const read = () => {
    const n = parseAmount(input.value);
    return n !== null && n < 0 && !allowNegative ? null : n;
  };
  const input = h('input', {
    type: 'text', inputmode: allowNegative ? 'text' : 'decimal', ...PRIVATE_INPUT, disabled, value: toText(value),
    onInput: () => {
      if (input.value.trim() === '' || read() !== null) node.setError(null);
      onChange?.(read());
    },
    onBlur: () => {
      const n = read();
      if (n !== null) input.value = toText(n);
      else if (input.value.trim() !== '') {
        node.setError(parseAmount(input.value) === null ? 'Vpišite znesek, na primer 1.850,00.' : 'Znesek ne more biti negativen.');
      }
    },
  });
  const node = field({
    label, hint, optional, input,
    control: h('div', { class: 'control control--money' }, input, h('span', { class: 'control__suffix', 'aria-hidden': 'true' }, '€')),
  });
  node.getValue = read;
  node.setValue = (n) => {
    input.value = toText(n);
    node.setError(null);
  };
  return node;
}

/**
 * Native date picker. Values are ISO strings ("2027-03-15"), never Date objects.
 * @param {object} o
 * @param {string} o.label
 * @param {string} [o.hint]
 * @param {string|null} [o.value]
 * @param {string} [o.min] ISO date; only limits the picker, validate typed dates yourself
 * @param {string} [o.max]
 * @param {boolean} [o.optional]
 * @param {(value: string|null) => void} [o.onChange]
 */
export function dateInput({ label, hint, value, min, max, optional, onChange }) {
  const input = h('input', { type: 'date', autocomplete: 'off', min, max, value: value ?? '', onInput: () => onChange?.(input.value || null) });
  const node = field({ label, hint, optional, input, className: 'field--date', control: h('div', { class: 'control' }, input) });
  node.getValue = () => input.value || null;
  node.setValue = (v) => { input.value = v ?? ''; };
  return node;
}

/**
 * Drop-down list. Values are strings.
 * @param {object} o
 * @param {string} o.label
 * @param {string} [o.hint]
 * @param {{value: string, label: string}[]} o.options
 * @param {string} [o.value]
 * @param {(value: string) => void} [o.onChange]
 */
export function selectInput({ label, hint, options, value, onChange }) {
  const input = h('select', { autocomplete: 'off', onChange: () => onChange?.(input.value) },
    options.map((o) => h('option', { value: o.value }, o.label)));
  if (value !== undefined) input.value = value;
  const node = field({ label, hint, input, control: h('div', { class: 'control' }, input) });
  node.getValue = () => input.value;
  node.setValue = (v) => { input.value = v; };
  return node;
}

/**
 * Whole number with − / + buttons.
 * @param {object} o
 * @param {string} o.label
 * @param {string} [o.hint]
 * @param {number} [o.value]
 * @param {number} [o.min]
 * @param {number} [o.max]
 * @param {(value: number) => void} [o.onChange] always within min–max
 */
export function numberStepper({ label, hint, value = 0, min = 0, max = 99, onChange }) {
  let current = value;
  const sync = () => {
    input.value = String(current);
    minus.disabled = current <= min;
    plus.disabled = current >= max;
  };
  const change = (n) => {
    const next = Math.min(max, Math.max(min, Math.round(n)));
    const changed = next !== current;
    current = next;
    sync();
    if (changed) onChange?.(current);
  };
  const input = h('input', {
    type: 'text', inputmode: 'numeric', ...PRIVATE_INPUT,
    onChange: () => change(/^\d+$/.test(input.value.trim()) ? Number(input.value) : current),
    onKeydown: (e) => {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      e.preventDefault();
      change(current + (e.key === 'ArrowUp' ? 1 : -1));
    },
  });
  const minus = h('button', { type: 'button', 'aria-label': `${label}: zmanjšaj`, onClick: () => change(current - 1) }, icon('minus'));
  const plus = h('button', { type: 'button', 'aria-label': `${label}: povečaj`, onClick: () => change(current + 1) }, icon('plus'));
  const node = field({ label, hint, input, control: h('div', { class: 'control control--stepper' }, minus, input, plus) });
  node.getValue = () => current;
  node.setValue = (n) => { current = n; sync(); };
  sync();
  return node;
}

/**
 * Choice between 2–4 short options (a radio group).
 * @param {object} o
 * @param {string} o.label
 * @param {boolean} [o.hideLabel] keep the label for screen readers only
 * @param {string} [o.hint]
 * @param {{value: string, label: string}[]} o.options
 * @param {string} [o.value]
 * @param {(value: string) => void} [o.onChange]
 * @returns {HTMLElement & {getValue: () => string|null, setValue: (v: string) => void}}
 */
export function segmented({ label, hideLabel, hint, options, value, onChange }) {
  const name = uid('field');
  const inputs = options.map((o) => h('input', { type: 'radio', name, value: o.value, autocomplete: 'off', checked: o.value === value, onChange: () => onChange?.(o.value) }));
  const node = h('fieldset', { class: 'field', 'aria-describedby': hint ? `${name}-hint` : null },
    h('legend', { class: hideLabel ? 'visually-hidden' : 'field__label' }, label),
    hint && h('p', { class: 'field__hint', id: `${name}-hint` }, hint),
    h('div', null, h('div', { class: 'segmented' }, options.map((o, i) => h('label', null, inputs[i], h('span', null, o.label))))));
  node.getValue = () => inputs.find((i) => i.checked)?.value ?? null;
  node.setValue = (v) => inputs.forEach((i) => { i.checked = i.value === v; });
  return node;
}

/**
 * @param {object} o
 * @param {string} o.label
 * @param {string} [o.hint]
 * @param {boolean} [o.checked]
 * @param {(checked: boolean) => void} [o.onChange]
 */
export function checkbox({ label, hint, checked = false, onChange }) {
  const input = h('input', { type: 'checkbox', autocomplete: 'off', checked, onChange: () => onChange?.(input.checked) });
  const node = h('label', { class: 'checkbox' }, input, h('span', null, label), hint && h('span', { class: 'field__hint' }, hint));
  node.input = input;
  node.getValue = () => input.checked;
  node.setValue = (v) => { input.checked = v; };
  return node;
}

/* ---------- Buttons and links ---------- */

/**
 * @param {object} o
 * @param {string} o.label
 * @param {'primary'|'secondary'|'ghost'|'danger'} [o.variant] at most one primary per view
 * @param {string} [o.icon] name from js/ui/icons.js
 * @param {boolean} [o.small] smaller text, same touch height
 * @param {string} [o.ariaLabel] when the visible label needs context, e.g. "Odstrani 2. otroka"
 * @param {boolean} [o.disabled]
 * @param {(e: MouseEvent) => void} [o.onClick]
 * @returns {HTMLButtonElement}
 */
export function button({ label, variant = 'secondary', icon: iconName, small, ariaLabel, disabled, onClick }) {
  return h('button', { type: 'button', class: `btn btn--${variant}${small ? ' btn--small' : ''}`, 'aria-label': ariaLabel, disabled, onClick },
    iconName && icon(iconName, 18), h('span', null, label));
}

/** Button that opens the browser's print / save-as-PDF dialog. */
export function printButton({ label = 'Natisni ali shrani kot PDF' } = {}) {
  return button({ label, icon: 'print', variant: 'ghost', onClick: () => window.print() });
}

/**
 * The only way to link to another website: opens a new tab and passes no referrer.
 * The host must be in LINK_HOSTS (js/config.js). Write the address as one complete literal.
 * @param {{label: string, url: string}} o
 */
export function externalLink({ label, url }) {
  return outsideLink(url, 'external-link',
    label, icon('external', 14), h('span', { class: 'visually-hidden' }, ' (odpre se v novem zavihku)'));
}

/* ---------- Structure ---------- */

/**
 * Feature page in one column: inputs across the full width, then the result, then the explanation and sources.
 * On paper the result comes first.
 * @param {{inputs: Node|Node[], result: Node|Node[], below?: Node|Node[]}} o
 */
export function featureLayout({ inputs, result, below }) {
  return h('div', { class: 'feature-page' },
    h('div', { class: 'feature' },
      h('div', { class: 'feature__inputs stack' }, inputs),
      h('section', { class: 'feature__result', 'aria-label': 'Rezultat' }, result)),
    below && h('div', { class: 'feature__below' }, below));
}

/** Page title block with the single h1. @param {{title: string, description?: string}} o */
export function pageHeader({ title, description }) {
  return h('div', { class: 'page-head' }, h('h1', { tabindex: '-1' }, title), description && h('p', null, description));
}

/**
 * `step` numbers a step of a calculator; the heading then reads "1. Naslov".
 * @param {{title: string, description?: string, level?: 2|3|4, step?: number, actions?: Node|Node[]}} o
 */
export function sectionHeader({ title, description, level = 2, step, actions }) {
  const heading = step
    ? h(`h${level}`, null, h('span', { class: 'step' }, String(step)), h('span', null, h('span', { class: 'visually-hidden' }, '. '), title))
    : h(`h${level}`, null, title);
  return h('div', { class: `section-header${step ? ' section-header--step' : ''}` },
    h('div', { class: 'section-header__text' }, heading, description && h('p', null, description)),
    actions && h('div', { class: 'row' }, actions));
}

/**
 * Bordered group of related inputs or content.
 * @param {{title?: string, description?: string, level?: 2|3|4, step?: number, actions?: Node|Node[]}} [o]
 * @param {...Node} children
 */
export function card({ title, description, level = 2, step, actions } = {}, ...children) {
  return h('section', { class: 'card' }, title && sectionHeader({ title, description, level, step, actions }), children);
}

/** Collapsible explanation. Opened automatically for printing. `aside` (sources) gets its own column when there is room. @param {{summary: string, open?: boolean, aside?: Node}} o @param {...(Node|string)} children */
export function details({ summary = 'Kako smo to izračunali?', open = false, aside } = {}, ...children) {
  const body = aside
    ? h('div', { class: 'accordion__body accordion__body--split' }, h('div', { class: 'accordion__main' }, children), h('div', { class: 'accordion__aside' }, aside))
    : h('div', { class: 'accordion__body' }, children);
  return h('details', { class: 'accordion', open }, h('summary', null, h('span', null, summary), icon('chevronDown')), body);
}

/* ---------- Messages ---------- */

/** @param {{tone?: 'info'|'success'|'warning'|'danger', title?: string}} o @param {...(Node|string)} children */
export function notice({ tone = 'info', title } = {}, ...children) {
  const icons = { info: 'info', success: 'check', warning: 'warning', danger: 'warning' };
  return h('div', { class: `notice notice--${tone}`, role: 'note' }, icon(icons[tone]),
    h('div', { class: 'notice__body' }, title && h('strong', null, title), h('div', null, children)));
}

/** Reassurance line for next to sensitive inputs; once per group, not per field. @param {string} [text] */
export function privacyNote(text = 'Zneski ostanejo v vašem brskalniku. Ne pošiljajo se in se ne shranjujejo.') {
  return h('p', { class: 'privacy-note' }, icon('lock', 16), h('span', null, text));
}

/** @param {{title: string, text?: string, icon?: string, action?: Node}} o */
export function emptyState({ title, text, icon: iconName = 'info', action }) {
  return h('div', { class: 'empty' }, icon(iconName, 28), h('h3', null, title), text && h('p', null, text), action);
}

/** @param {{label: string, tone?: 'neutral'|'best'|'example'}} o */
export function badge({ label, tone = 'neutral' }) {
  return h('span', { class: `badge badge--${tone}` }, label);
}

/**
 * Reads a message to screen readers. Use it for the one-sentence answer after a recalculation
 * (debounce it) instead of making the whole result a live region.
 * @param {string} message
 */
export function announce(message) {
  const region = document.getElementById('live-region');
  if (region) region.textContent = message;
}

/** Short visible confirmation that is also announced. @param {string} message */
export function toast(message) {
  document.querySelector('.toast')?.remove();
  const node = h('div', { class: 'toast' }, message);
  document.body.append(node);
  announce(message);
  setTimeout(() => node.remove(), 3500);
}

/* ---------- Export and import of entries ---------- */

const KIND_NAMES = { dohodnina: 'Olajšava za otroke', porodniska: 'Porodniška' };
const NOT_OURS = 'To ni datoteka z izvoženimi vnosi te aplikacije. Izberite datoteko, ki ste jo shranili z gumbom »Izvozi vnose«.';

function importProblem({ reason, foundKind }) {
  if (reason === 'too-large') return 'Datoteka je prevelika, zato to ne more biti izvoz iz te aplikacije.';
  if (reason === 'empty') return 'Datoteka je prazna.';
  if (reason === 'not-json') return 'Datoteke ni mogoče prebrati. Morda je poškodovana ali pa ni izvoz iz te aplikacije.';
  if (reason === 'newer-version') return 'Datoteka je iz novejše različice aplikacije. Osvežite stran in poskusite znova.';
  if (reason === 'wrong-kind' && foundKind) return `V datoteki so vnosi za izračun »${KIND_NAMES[foundKind]}«. Odprite ta izračun in jo uvozite tam.`;
  return NOT_OURS;
}

/**
 * Card for saving the entries of one calculator to a file on the user's device and loading them back.
 * It owns all wording, asks before replacing entries, and announces the outcome.
 * @param {object} o
 * @param {'dohodnina'|'porodniska'} o.kind
 * @param {() => ({version: number, data: object, filename: string}|null)} o.getData null = nothing entered yet
 * @param {(data: object, version: number) => ({ok: true}|{ok: false, message: string})} o.applyData
 *   validates every field and replaces the state of the feature; `data` is plain data but otherwise untrusted
 * @param {number} [o.maxVersion] newest data format applyData understands; without it the version of
 *   getData() counts, and when nothing is entered yet applyData has to refuse newer versions itself
 */
export function dataTransfer({ kind, getData, applyData, maxVersion }) {
  const status = h('p', { class: 'small', role: 'status' });
  const error = h('p', { class: 'field__error', role: 'alert' });
  const question = h('div', { class: 'data-transfer__question', hidden: true });
  let attempt = 0; // a newer choice makes an unfinished earlier one void

  const say = ({ ok = '', problem = '' }) => {
    status.textContent = ok;
    error.textContent = problem;
  };
  const closeQuestion = () => {
    render(question);
    question.hidden = true;
  };

  function exportEntries() {
    closeQuestion();
    const entries = getData();
    if (!entries) return say({ problem: 'Ni še ničesar za izvoz. Najprej vpišite podatke.' });
    downloadJson(entries.filename, envelope(kind, entries.version, entries.data));
    track('entries_export', { calculator: kind });
    say({ ok: 'Datoteko smo predali brskalniku. Običajno jo najdete v mapi »Prenosi«.' });
  }

  function apply({ data, version }) {
    closeQuestion();
    let result;
    try {
      result = applyData(data, version);
    } catch {
      result = { ok: false, message: 'Vnosov iz datoteke ni mogoče uporabiti.' };
    }
    if (!result.ok) {
      say({ problem: result.message });
      input.focus();
      return;
    }
    track('entries_import', { calculator: kind });
    say({ ok: 'Vnosi so uvoženi. Preverite jih.' });
    toast('Vnosi so uvoženi.');
    // The feature may have rebuilt the page, this card included.
    if (node.isConnected) input.focus();
    else document.querySelector('main h1')?.focus();
  }

  async function importEntries(file) {
    const current = ++attempt;
    closeQuestion();
    say({});
    const read = await readJsonFile(file);
    if (current !== attempt || !node.isConnected) return;
    const opened = read.ok ? openEnvelope(read.value, kind, maxVersion ?? getData()?.version ?? Infinity) : read;
    if (!opened.ok) return say({ problem: importProblem(opened) });
    if (!getData()) return apply(opened);

    const text = h('p', { tabindex: '-1' }, h('strong', null, 'Uvoz bo zamenjal vse, kar je zdaj vpisano v tem izračunu.'));
    render(question, text, h('div', { class: 'row' },
      button({ label: 'Zamenjaj vnose', variant: 'primary', onClick: () => apply(opened) }),
      button({ label: 'Prekliči', onClick: () => { closeQuestion(); say({ ok: 'Uvoz je preklican. Vnosi so ostali, kot so bili.' }); input.focus(); } })));
    question.hidden = false;
    text.focus();
  }

  const input = h('input', { type: 'file', accept: '.json,application/json', onChange: () => {
    const file = input.files[0];
    input.value = ''; // lets go of the file and allows choosing the same one again
    if (file) importEntries(file);
  } });

  const node = h('section', { class: 'card data-transfer no-print' },
    sectionHeader({ title: 'Shrani ali naloži vnose', level: 3, description: 'Vnosov ne shranjujemo. Če želite nadaljevati kdaj drugič, jih izvozite v datoteko na svoji napravi in jo pozneje uvozite.' }),
    h('div', { class: 'row' },
      button({ label: 'Izvozi vnose', onClick: exportEntries }),
      h('label', { class: 'btn btn--secondary file-button' }, h('span', null, 'Uvozi vnose'), input)),
    status, error, question,
    privacyNote('V datoteki so vaši vnosi v berljivi obliki, zato jo hranite na varnem mestu. Ustvari jo vaš brskalnik in je ne pošlje nikamor.'));
  return node;
}

/* ---------- Results ---------- */

/**
 * The dominant element of a feature page: one sentence, one big number, then supporting content.
 * @param {object} o
 * @param {string} o.answer full sentence, e.g. "Vlogo vložite januarja 2027."
 * @param {Node} [o.figure] usually stat({ size: 'large' })
 * @param {boolean} [o.example] marks made-up numbers with a "Primer" badge
 * @param {...Node} children dataTable, barList, printButton …
 */
export function resultPanel({ answer, figure, example }, ...children) {
  return h('div', { class: 'result' },
    h('div', { class: 'result__head' },
      h('p', { class: 'result__eyebrow' }, 'Rezultat', example && badge({ label: 'Primer', tone: 'example' })),
      h('h2', { class: 'result__answer' }, answer), figure),
    children);
}

/**
 * Number with a label.
 * @param {object} o
 * @param {string} o.label
 * @param {string} o.value already formatted
 * @param {string} [o.delta] e.g. "+84,20 € na mesec"
 * @param {'positive'|'negative'|'neutral'} [o.deltaTone]
 * @param {'normal'|'large'} [o.size]
 */
export function stat({ label, value, delta, deltaTone = 'positive', size = 'normal' }) {
  return h('div', { class: `stat stat--${size}` },
    h('div', { class: 'stat__label' }, label), h('div', { class: 'stat__value' }, value),
    delta && h('div', { class: `stat__delta stat__delta--${deltaTone}` }, delta));
}

/**
 * @param {object} o
 * @param {string} o.caption
 * @param {{key: string, label: string, align?: 'left'|'right', format?: (value: any, row: object) => string|Node}[]} o.columns
 *   the first column becomes the row header; right-align amounts
 * @param {object[]} o.rows
 * @param {number} [o.bestIndex] row to highlight
 * @param {string} [o.bestLabel]
 */
export function dataTable({ caption, columns, rows, bestIndex = -1, bestLabel = 'Najboljša izbira' }) {
  const align = (c) => (c.align === 'right' ? 'is-right' : null);
  const captionId = uid('caption');
  return h('div', { class: 'table-scroll', role: 'region', tabindex: '0', 'aria-labelledby': captionId },
    h('table', { class: 'table' },
      h('caption', { id: captionId }, caption),
      h('thead', null, h('tr', null, columns.map((c) => h('th', { scope: 'col', class: align(c) }, c.label)))),
      h('tbody', null, rows.map((row, r) => h('tr', { class: r === bestIndex ? 'is-best' : null },
        columns.map((c, i) => {
          const content = c.format ? c.format(row[c.key], row) : row[c.key];
          return i === 0
            ? h('th', { scope: 'row', class: align(c) }, content, r === bestIndex && h('div', null, badge({ label: bestLabel, tone: 'best' })))
            : h('td', { class: align(c) }, content);
        }))))));
}

/**
 * Horizontal bars for comparing a few amounts. Bars start at zero unless `min` is given; if you
 * set `min` to make small differences visible, say so in `note`.
 * @param {object} o
 * @param {string} o.title
 * @param {{label: string, value: number, display: string, best?: boolean}[]} o.items
 * @param {number} [o.min]
 * @param {number} [o.max] defaults to the largest value
 * @param {string} [o.note]
 */
export function barList({ title, items, min = 0, max = Math.max(...items.map((i) => i.value)), note }) {
  const width = (v) => (max > min ? Math.min(100, Math.max(0, ((v - min) / (max - min)) * 100)) : 0);
  return h('div', { class: 'bar-list' },
    h('h3', { class: 'bar-list__title' }, title),
    h('ul', null, items.map((item) => h('li', { class: item.best ? 'is-best' : null },
      h('span', null, item.label), h('span', { class: 'bar-list__value' }, item.display),
      h('div', { class: 'bar-list__track', 'aria-hidden': 'true' }, h('div', { class: 'bar-list__fill', style: { width: `${width(item.value)}%` } }))))),
    note && h('p', { class: 'muted small' }, note));
}

/** Links to legal sources. @param {{title?: string, items: {label: string, url: string, note?: string}[]}} o */
export function sourceList({ title = 'Uradni viri', items }) {
  return h('div', { class: 'source-list' }, h('h3', null, title),
    h('ul', null, items.map((i) => h('li', null, externalLink(i), i.note && h('p', null, i.note)))));
}

/* ---------- Image picker ---------- */

/**
 * Picks one image by click, camera, keyboard or drag & drop and shows a preview.
 * The component only hands over the File; reading it is up to the caller.
 * @param {object} o
 * @param {string} o.label
 * @param {string} [o.hint]
 * @param {string[]} [o.accept] MIME types; add 'application/pdf' to take PDF documents too (and adjust `hint`)
 * @param {number} [o.maxBytes]
 * @param {(file: File) => void} o.onFile
 * @param {() => void} [o.onRemove] the user removed the image
 * @returns {HTMLElement & {
 *   setProgress: (ratio: number|null, text?: string) => void,  // 0–1; null hides the bar
 *   setStatus: (text: string|null) => void,                    // text without a bar, announced
 *   setError: (msg?: string|null) => void,
 *   reset: () => void,                                         // clears silently
 *   destroy: () => void }}                                     // frees the preview; call it in unmount
 */
export function dropzone({ label, hint = 'JPG, PNG ali WebP', accept = ['image/jpeg', 'image/png', 'image/webp'], maxBytes = 25 * 1024 * 1024, onFile, onRemove }) {
  const id = uid('field');
  const takesPdf = accept.includes('application/pdf');
  let previewUrl = null;
  let depth = 0;

  const input = h('input', {
    type: 'file', id, accept: accept.join(','), autocomplete: 'off', 'aria-describedby': `${id}-hint ${id}-error`,
    onChange: () => { if (input.files.length) take(input.files[0]); },
  });
  const area = h('div', { class: 'dropzone__area' }, icon('image', 24),
    h('span', { class: 'dropzone__cta', 'aria-hidden': 'true' }, `Izberite ali spustite ${takesPdf ? 'datoteko' : 'sliko'}`),
    h('span', { class: 'field__hint', id: `${id}-hint` }, hint), input);
  const slot = h('div', { hidden: true });
  const status = h('div', { class: 'dropzone__progress', hidden: true });
  const statusText = h('span', { role: 'status' });
  const bar = h('progress', { max: '1', 'aria-label': 'Napredek branja slike' });
  status.append(statusText, bar);
  const error = h('p', { class: 'field__error', id: `${id}-error`, 'aria-live': 'polite' });

  const node = h('div', { class: 'dropzone field' }, h('label', { class: 'field__label', for: id }, label), area, slot, status, error,
    privacyNote(`${takesPdf ? 'Datoteka' : 'Slika'} ne zapusti vaše naprave – prebere jo vaš brskalnik.`));

  function release() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
  }
  function take(file) {
    node.setError(null);
    // Some systems report no type for PDF files.
    const type = file.type || (/\.pdf$/i.test(file.name) ? 'application/pdf' : '');
    if (!accept.includes(type)) {
      input.value = '';
      return node.setError(`Te vrste datoteke ne znamo prebrati. Izberite sliko JPG, PNG ali WebP${takesPdf ? ' oziroma dokument PDF' : ''}.`);
    }
    if (file.size > maxBytes) {
      input.value = '';
      return node.setError(`${takesPdf ? 'Datoteka' : 'Slika'} je prevelika. Največja velikost je ${Math.round(maxBytes / 1024 / 1024)} MB.`);
    }
    release();
    const isPdf = type === 'application/pdf';
    if (!isPdf) previewUrl = URL.createObjectURL(file);
    const remove = button({ label: 'Odstrani', ariaLabel: `Odstrani ${takesPdf ? 'datoteko' : 'sliko'}: ${label}`, variant: 'danger', icon: 'trash', small: true, onClick: () => { node.reset(); input.focus(); onRemove?.(); } });
    render(slot, h('div', { class: 'dropzone__preview' }, isPdf ? badge({ label: 'PDF' }) : h('img', { src: previewUrl, alt: 'Predogled izbrane slike' }),
      h('div', null, h('div', { class: 'dropzone__file' }, file.name), remove)));
    slot.hidden = false;
    area.hidden = true;
    remove.focus();
    onFile(file);
  }

  area.addEventListener('dragenter', () => { depth += 1; area.classList.add('is-over'); });
  area.addEventListener('dragleave', () => { depth -= 1; if (depth <= 0) area.classList.remove('is-over'); });
  area.addEventListener('dragover', (e) => e.preventDefault());
  area.addEventListener('drop', (e) => {
    e.preventDefault();
    depth = 0;
    area.classList.remove('is-over');
    if (e.dataTransfer.files.length) take(e.dataTransfer.files[0]);
  });

  node.input = input;
  node.setError = (msg) => { error.textContent = msg || ''; };
  node.setProgress = (ratio, text) => {
    status.hidden = ratio === null;
    bar.hidden = false;
    if (ratio !== null) bar.value = ratio;
    if (text !== undefined && statusText.textContent !== text) statusText.textContent = text;
  };
  node.setStatus = (text) => {
    status.hidden = !text;
    bar.hidden = true;
    statusText.textContent = text ?? '';
  };
  node.reset = () => {
    release();
    input.value = '';
    render(slot);
    slot.hidden = true;
    area.hidden = false;
    node.setProgress(null, '');
    node.setError(null);
  };
  node.destroy = release;
  return node;
}
