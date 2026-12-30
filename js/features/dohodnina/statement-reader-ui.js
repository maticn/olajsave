/** "Preberi z izpiska": picks a file, shows progress, and asks for confirmation before anything is used. */
import { h, render } from '../../ui/dom.js';
import { formatEUR } from '../../ui/format.js';
import { announce, badge, button, checkbox, dropzone, moneyInput, notice } from '../../ui/components.js';
import { track } from '../../analytics.js';
import { groupOfCode, reviewRows, statementFromRows } from './model.js';

const FILE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const COLUMNS = [['income', 'Dohodek'], ['contributions', 'Prispevki'], ['prepayment', 'Akontacija']];
const MANUAL = 'Zneske lahko vpišete ročno.';

const loadReader = () => import('../../ingest/statement-reader.js');

const NOT_LOADED = ['Programa za branje ni bilo mogoče prenesti',
  `Verjetno ni internetne povezave. Program se s te strani prenese ob prvem branju. Preverite povezavo in poskusite znova. Vaš dokument ni bil nikamor poslan. ${MANUAL}`];

/**
 * @param {object} o
 * @param {string} o.owner whose statement, e.g. "Mati"
 * @param {() => number} o.getYear selected tax year
 * @param {(statement: object) => void} o.onConfirm called only after the user has confirmed the amounts
 * @param {() => Promise<{readStatement: Function}>} [o.load] replaceable for testing
 * @returns {HTMLElement & {destroy: () => void}}
 */
export function statementReader({ owner, getYear, onConfirm, load = loadReader }) {
  let running = null;
  const review = h('div', { class: 'stack' });
  const zone = dropzone({
    label: `Preberi z izpiska (${owner.toLowerCase()})`, hint: 'Povzetek obračuna dohodkov: slika (JPG, PNG, WebP) ali PDF',
    accept: FILE_TYPES, onFile: read, onRemove: stop,
  });
  const node = h('div', { class: 'stack' }, zone, review);

  function stop() {
    running?.abort();
    running = null;
    render(review);
  }

  function showProblem(title, text) {
    track('statement_read', { outcome: 'failed' });
    zone.setProgress(null, '');
    render(review, notice({ tone: 'warning', title }, text));
    announce(`${title}. ${text}`);
  }

  async function read(file) {
    stop();
    const controller = new AbortController();
    running = controller;
    const { signal } = controller;
    zone.setProgress(0, 'Pripravljamo branje …');
    let readStatement;
    try {
      ({ readStatement } = await load());
    } catch {
      if (!signal.aborted) showProblem(...NOT_LOADED);
      return;
    }
    if (signal.aborted) return;
    try {
      const result = await readStatement(file, {
        signal, onProgress: (fraction, label) => { if (!signal.aborted) zone.setProgress(fraction, label); },
      });
      if (signal.aborted) return;
      // The reader loads its larger parts only when needed; those can fail to arrive too.
      if (result.checks.some((c) => c.code === 'reader-error')) return showProblem(...NOT_LOADED);
      if (result.status === 'failed' || result.rows.length === 0) {
        const why = result.checks.map((c) => c.message).join(' ');
        showProblem('Zneskov nismo mogli prebrati', why || `Poskusite z ostrejšo sliko ali izvirnim PDF-jem. ${MANUAL}`);
        return;
      }
      track('statement_read', { outcome: 'success' });
      zone.setProgress(null, '');
      // Only the amounts go on; the text of the document and the file are not kept.
      showReview({ year: result.year, totals: { ...result.totals }, notes: result.checks.map((c) => c.message), rows: reviewRows(result.rows, result.totals) });
    } catch {
      if (!signal.aborted) showProblem('Dokumenta ni bilo mogoče prebrati', `Pri branju je prišlo do napake. Poskusite z drugo sliko ali izvirnim PDF-jem. Vaš dokument ni bil nikamor poslan. ${MANUAL}`);
    }
  }

  function showReview({ year, totals: printedTotals, notes, rows }) {
    const used = rows.filter((r) => groupOfCode(r.code));
    const skipped = rows.filter((r) => !groupOfCode(r.code));
    const inputs = new Map();
    const totals = h('div', { class: 'small', 'aria-live': 'polite' });

    function renderTotals() {
      render(totals, COLUMNS.map(([key, label]) => {
        const printed = printedTotals[key];
        if (printed === null) return null;
        const added = rows.reduce((s, r) => s + (r[key] ?? 0), 0);
        const ok = Math.abs(added - printed) < 0.025;
        return h('p', { class: ok ? 'muted' : null }, `${label}: vsota vrstic ${formatEUR(added)}, na izpisku SKUPAJ ${formatEUR(printed)} – `, ok ? 'se ujema.' : h('strong', null, 'se ne ujema, preverite.'));
      }));
    }

    const rowEditor = (row) => {
      const columns = row.costs > 0 ? [...COLUMNS, ['costs', 'Normirani stroški']] : COLUMNS;
      const fields = columns.map(([key, label]) => {
        const input = moneyInput({ label, value: row[key], onChange: (v) => { row[key] = v; renderTotals(); } });
        inputs.set(`${rows.indexOf(row)}-${key}`, input);
        return input;
      });
      return h('div', { class: 'stack' },
        h('div', { class: 'row' }, h('h4', null, `${row.code} ${row.label}`), row.outsideBase && badge({ label: 'Ni v davčni osnovi' }), !row.outsideBase && row.confidence === 'low' && badge({ label: 'Nezanesljivo, preverite', tone: 'example' })),
        h('div', { class: 'field-grid' }, fields));
    };

    function apply() {
      let firstBad = null;
      used.forEach((row) => ['income', 'contributions', 'prepayment', 'costs'].forEach((key) => {
        const input = inputs.get(`${rows.indexOf(row)}-${key}`);
        if (!input) return;
        const unreadable = input.input.value.trim() !== '' && row[key] === null;
        const missing = key === 'income' && row[key] === null;
        if (unreadable || missing) {
          input.setError('Vpišite znesek.');
          firstBad ??= input;
        }
      }));
      if (firstBad) return firstBad.input.focus();
      if (acknowledge && !acknowledge.getValue()) {
        ackError.textContent = 'Najprej potrdite, da ste to prebrali.';
        return acknowledge.input.focus();
      }
      const statement = statementFromRows(used);
      stop();
      zone.reset();
      onConfirm(statement);
    }

    // Rows that would be dropped must not go unnoticed.
    const ackError = h('p', { class: 'field__error', 'aria-live': 'polite' });
    const acknowledge = skipped.length > 0 && checkbox({ label: 'Razumem, da izračun teh vrstic ne upošteva.', onChange: () => { ackError.textContent = ''; } });
    const heading = h('h3', { tabindex: '-1' }, 'Preverite prebrane zneske');
    render(review, h('div', { class: 'stack' },
      heading,
      h('p', { class: 'small' }, `Primerjajte jih z izpiskom (${owner.toLowerCase()}). Dokler jih ne potrdite, jih v izračunu ne upoštevamo.`),
      year !== null && year !== getYear() && notice({ tone: 'warning', title: `Izpisek je za leto ${year}` }, `Izračun je nastavljen na leto ${getYear()}. Preverite, ali ste izbrali pravi dokument.`),
      notes.length > 0 && notice({ tone: 'warning', title: 'Na kaj bodite pozorni' }, h('ul', { class: 'stack' }, notes.map((text) => h('li', null, text)))),
      used.map(rowEditor),
      skipped.length > 0 && notice({ tone: 'warning', title: 'Teh vrstic ne upoštevamo' },
        `${skipped.map((r) => `${r.code} ${r.label} (${formatEUR(r.income)})`).join('; ')}. Če gre za obdavčljiv dohodek, bo izračun nepopoln.`),
      acknowledge && h('div', null, acknowledge, ackError),
      totals,
      h('div', { class: 'row' },
        used.length > 0 && button({ label: 'Uporabi te zneske', variant: 'primary', icon: 'check', onClick: apply }),
        button({ label: 'Zavrzi', onClick: () => { stop(); zone.reset(); zone.input.focus(); } }))));
    renderTotals();
    announce('Izpisek je prebran. Preverite zneske.');
    heading.focus();
  }

  // Resetting first also lets go of the chosen file and its preview.
  node.destroy = () => { stop(); zone.reset(); zone.destroy(); };
  return node;
}
