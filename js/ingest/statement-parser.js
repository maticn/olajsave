/**
 * Turns positioned words of a yearly employer statement ("Povzetek obračuna dohodkov") into rows
 * of amounts. Pure code: no DOM, no I/O. The document variants are described in
 * docs/zakonodaja/izpisek-delodajalca.md.
 *
 * All sums are done in cents. Nothing is corrected silently: whatever does not add up is
 * reported in `checks` and the affected rows get confidence 'low'.
 *
 * The page text is used only here and is not part of the result.
 */
import { LIMITS } from './limits.js';

/**
 * @typedef {{text: string, x0: number, y0: number, x1: number, y1: number, page: number, confidence?: number}} Word
 *   y grows downwards; confidence is 0–100 and present only for recognised (OCR) text
 */

/** Income codes with short official names. Codes not listed here are accepted, but marked as uncertain. */
const CODES = {
  1101: 'Plače in nadomestila plače',
  1102: 'Bonitete',
  1103: 'Regres za letni dopust',
  1104: 'Jubilejne nagrade, odpravnine in solidarnostne pomoči',
  1105: 'Premije za prostovoljno dodatno pokojninsko zavarovanje',
  1106: 'Pokojnine iz obveznega zavarovanja',
  1107: 'Nadomestila iz obveznega pokojninskega in invalidskega zavarovanja',
  1108: 'Nadomestila iz obveznega socialnega zavarovanja',
  1109: 'Drugi dohodki iz delovnega razmerja',
  1110: 'Dohodek za vodenje družbe',
  1111: 'Plačilo za poslovno uspešnost',
  1112: 'Zimski regres',
  1211: 'Študentsko delo',
  1212: 'Študentsko delo',
  1230: 'Drugo pogodbeno delo',
  4100: 'Dohodek iz oddajanja premoženja v najem',
  5400: 'Obresti',
  5500: 'Obresti',
  5700: 'Dividende',
};

/** Words that occur in the description of one code only; used to catch a misread code. */
const CODE_HINTS = {
  1101: /\bplac[ae]\b/,
  1102: /bonitet/,
  1103: /letni\s+dopust/,
  1104: /jubilejn|solidarnost/,
  1105: /premij/,
  1108: /obveznega\s+socialnega/,
  1109: /drugi\s+dohodki\s+iz\s+delovn/,
  1110: /vodenj/,
  1111: /\bposlovno\b.{0,12}\buspesnost/,
  1112: /zimski\s+regres/,
};

const FIELDS = {
  income: 'Dohodek',
  notIncluded: 'Dohodek, ki se ne všteva v davčno osnovo',
  exempt: 'Oproščen dohodek',
  costs: 'Normirani stroški',
  contributions: 'Prispevki za socialno varnost',
  prepayment: 'Akontacija dohodnine',
  foreign: 'Odbitek davka, plačanega v tujini',
};

/** Known column orders, used when part of the table heading is unreadable. */
const LAYOUTS = [
  ['income', 'notIncluded', 'exempt', 'costs', 'contributions', 'prepayment'],
  ['income', 'costs', 'contributions', 'prepayment', 'foreign'],
  ['income', 'costs', 'contributions', 'prepayment'],
  ['income', 'contributions', 'prepayment', 'foreign'],
  ['income', 'contributions', 'prepayment'],
];

const RE = {
  statement: /pov[zs2]etek\s+obracuna|obracuna?\s+dohodkov/,
  noticeNo: /obvestilo\s+st/,
  assessment: /informativni\s+izracun\s+dohodnine/,
  excluded: /obvestilo\s+st\S*\s*2\b|ne\s+gre\s+v\s+letno\s+odmero|\bne\s+vstevajo/,
  year: /31\s*[.,]\s*12\s*[.,]\s*(2[0o]\s?[0-9ol]{2})\b/,
  yearAlt: /za\s+leto\s*:?\s*(20\d\d)\b/,
  nonresident: /\bnerezident/,
  resident: /\brezident/,
  /** Specks at the page edge may be read as a short word or two in front. */
  total: /^(\W*\w{0,3}\W+){0,2}s[kl]upaj\b|^\W*s[kl]upaj\b/,
  /** What is left of SKUPAJ when a table line cuts through it. */
  brokenTotal: /^\W*(s[kl][ul]?|\w{0,4}paj)\b/,
  grandTotal: /sestevek/,
  code: /^([1-9]\d{3})(?![.,]?\d)/,
};

const OCR_MIN_CONFIDENCE = 60;
const TOLERANCE_CENTS = 2;

/* ---------- Text and numbers ---------- */

/** Lower case, no diacritics, single spaces. */
export function normalise(text) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[|[\]]/g, ' ').replace(/\s+/g, ' ').trim();
}

const DIGIT_LOOKALIKES = { O: '0', o: '0', Q: '0', D: '0', I: '1', l: '1', i: '1', '!': '1', S: '5', s: '5', B: '8', Z: '2', z: '2' };
const toDigits = (s) => s.replace(/[OoQDIli!SsBZz]/g, (c) => DIGIT_LOOKALIKES[c]);

/** Strips table lines, currency and quotes, and repairs letters inside what is mostly a number. */
function cleanNumeric(text) {
  const s = text.replace(/€|EUR$/g, '').replace(/^[^\w\-–−.,]+|[^\w.,]+$/g, '').replace(/^_+|_+$/g, '').replace(/[–−]/g, '-');
  const digits = (s.match(/\d/g) ?? []).length;
  const letters = (s.match(/[a-z]/gi) ?? []).length;
  if (!letters) return { text: s, repaired: false };
  if (digits <= letters || !/[.,]/.test(s)) return { text: '', repaired: false };
  return { text: toDigits(s), repaired: true };
}

/**
 * Reads one printed Slovenian amount.
 * @param {string} text
 * @returns {{cents: number, certain: boolean, loose?: boolean}|null} `certain` is false when a separator had to be
 *   guessed; `loose` marks plain digits, which may not be an amount at all
 */
export function parsePrintedAmount(text) {
  const cleaned = cleanNumeric(String(text).trim());
  let s = cleaned.text.replace(/(\d)[ \u00a0\u202f](?=\d{3}(?:\D|$))/g, '$1.').replace(/\s+/g, '');
  const sign = s.startsWith('-') ? -1 : 1;
  s = s.replace(/^[-.,]+/, '').replace(/[.,]+$/, '');
  if (!/^\d[\d.,]*$/.test(s)) return null;
  const make = (whole, fraction, certain, extra) => {
    const cents = Number(whole.replace(/\D/g, '')) * 100 + Number(fraction.padEnd(2, '0'));
    return { cents: cents === 0 ? 0 : sign * cents, certain: certain && !cleaned.repaired, ...extra };
  };
  let m;
  if ((m = /^(\d{1,3}(?:\.\d{3})+|\d+),(\d\d)$/.exec(s))) return make(m[1], m[2], true);
  if ((m = /^(\d{1,3}(?:\.\d{3})+|\d+),(\d)$/.exec(s))) return make(m[1], m[2], false);
  if ((m = /^(\d{1,3}(?:[.,]\d{3})+|\d+)[.,](\d\d)$/.exec(s))) return make(m[1], m[2], false);
  if (/^\d{1,3}([.,]\d{3})+$/.test(s)) return make(s, '0', false);
  // Statements always print two decimals, so bare digits are an amount with a lost comma.
  if (/^\d{1,9}$/.test(s)) return make(s.slice(0, -2) || '0', s.slice(-2).padStart(2, '0'), false, { loose: true });
  return null;
}

const euros = (cents) => (cents === null || cents === undefined ? null : cents / 100);

function display(cents) {
  const [whole, fraction] = (Math.abs(cents) / 100).toFixed(2).split('.');
  return `${cents < 0 ? '-' : ''}${whole.replace(/\B(?=(\d{3})+$)/g, '.')},${fraction} €`;
}

function readCode(text) {
  const s = text.replace(/^[^\w]+|[^\w]+$/g, '');
  const direct = RE.code.exec(s);
  if (direct) return /^20[2-4]\d$/.test(direct[1]) ? null : direct[1];
  if (s.length !== 4 || !/\d/.test(s)) return null;
  const fixed = toDigits(s);
  return CODES[fixed] ? fixed : null;
}

/** Whether a garbled word at the start of a row can be this code with one character lost or added. */
function resemblesCode(text, code) {
  const s = toDigits(text.replace(/[^\w!]/g, ''));
  const [longer, shorter] = s.length > code.length ? [s, code] : [code, s];
  if (longer.length - shorter.length > 1) return false;
  return [...longer].some((_, i) => longer.slice(0, i) + longer.slice(i + 1) === shorter);
}

/* ---------- Geometry ---------- */

const median = (list) => {
  const s = [...list].sort((a, b) => a - b);
  return s.length ? s[s.length >> 1] : 0;
};
const middle = (w) => (w.y0 + w.y1) / 2;
const centre = (w) => (w.x0 + w.x1) / 2;

const NEIGHBOURS = 50;

/** Groups the words of one page into lines, allowing for a slight remaining tilt. */
function toLines(words) {
  if (!words.length) return [];
  const height = median(words.map((w) => w.y1 - w.y0)) || 1;
  const slopes = [];
  // The next word on the right is close by in height, so only a window of the sorted list is searched.
  const byHeight = [...words].sort((a, b) => middle(a) - middle(b));
  for (let i = 0; i < byHeight.length; i++) {
    const a = byHeight[i];
    let next = null;
    for (let j = Math.max(0, i - NEIGHBOURS); j < Math.min(byHeight.length, i + NEIGHBOURS); j++) {
      const b = byHeight[j];
      const overlap = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
      if (b.x0 < a.x1 || overlap < 0.5 * Math.min(a.y1 - a.y0, b.y1 - b.y0)) continue;
      if (!next || b.x0 < next.x0) next = b;
    }
    if (next && centre(next) - centre(a) > 3 * height) slopes.push((middle(next) - middle(a)) / (centre(next) - centre(a)));
  }
  const measured = slopes.length >= 5 ? median(slopes) : 0;
  const slope = Math.abs(measured) > 0.003 ? measured : 0;

  const lines = [];
  const level = (w) => middle(w) - slope * centre(w);
  for (const word of [...words].sort((a, b) => level(a) - level(b))) {
    const y = level(word);
    const line = lines.at(-1); // words come sorted, so no earlier line can match
    if (line && Math.abs(line.y - y) < 0.5 * height) {
      line.words.push(word);
      line.y += (y - line.y) / line.words.length;
    } else lines.push({ y, height, page: word.page, words: [word] });
  }
  for (const line of lines) {
    line.words.sort((a, b) => a.x0 - b.x0);
    line.text = line.words.map((w) => w.text).join(' ');
    line.norm = normalise(line.text);
    line.isTotal = RE.total.test(line.norm.slice(0, 40)) && !RE.grandTotal.test(line.norm);
  }
  return lines.sort((a, b) => a.y - b.y);
}

/** Finds the amounts of a line, joining the pieces of a number that was split at a space. */
function amountsOf(line) {
  const tokens = [];
  for (const word of line.words) {
    // Two neighbouring cells read as one word.
    const glued = word.text.match(/\d{1,3}(?:\.\d{3})*,\d\d(?=\d)|\d{1,3}(?:\.\d{3})*,\d\d$/g);
    if (glued?.length === 2 && glued.join('') === word.text && !parsePrintedAmount(word.text)) {
      const cut = word.x0 + ((word.x1 - word.x0) * glued[0].length) / word.text.length;
      tokens.push({ ...word, text: glued[0], x1: cut - 0.1, glued: true }, { ...word, text: glued[1], x0: cut + 0.1, glued: true });
      continue;
    }
    const text = cleanNumeric(word.text).text;
    const last = tokens.at(-1);
    const gap = last ? word.x0 - last.x1 : Infinity;
    const joinsGroup = last && /^-?\d{1,3}(\.\d{3})*$/.test(last.text) && /^\d{3}(\.\d{3})*([.,]\d{1,2})?$/.test(text) && gap < 0.6 * line.height;
    const joinsDecimals = last && gap < 0.8 * line.height
      && ((/^-?\d[\d.]*[.,]$/.test(last.text) && /^\d{2,3}([.,]\d{1,2})?$/.test(text)) || (/^-?\d[\d.]*$/.test(last.text) && /^[.,]\d{2,3}([.,]\d{1,2})?$/.test(text)));
    if (joinsGroup || joinsDecimals) {
      last.text += (joinsGroup ? '.' : '') + text;
      last.x1 = word.x1;
      last.confidence = Math.min(last.confidence ?? 100, word.confidence ?? 100);
    } else tokens.push({ ...word });
  }
  const amounts = [];
  for (const token of tokens) {
    const parsed = parsePrintedAmount(token.text);
    if (parsed) amounts.push({ ...parsed, certain: parsed.certain && !token.glued, x0: token.x0, x1: token.x1, confidence: token.confidence ?? 100 });
  }
  return amounts;
}

/** Assigns ordered items to ordered slots (each slot at most once) with the smallest total distance. */
function matchOrdered(items, slots) {
  const n = items.length;
  const m = slots.length;
  if (n > m) return null;
  const cost = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(Infinity));
  cost[0].fill(0);
  for (let i = 1; i <= n; i++) {
    for (let j = i; j <= m; j++) cost[i][j] = Math.min(cost[i][j - 1], cost[i - 1][j - 1] + Math.abs(items[i - 1] - slots[j - 1]));
  }
  const result = new Array(n);
  for (let i = n, j = m; i > 0; j--) {
    if (cost[i][j] !== cost[i][j - 1]) result[--i] = j - 1;
  }
  return result;
}

/* ---------- Table heading ---------- */

/** Finds the headings of the amount columns: [{field, x}] from left to right. */
function findAnchors(lines) {
  const words = lines.flatMap((l) => l.words.map((w) => ({ ...w, norm: normalise(w.text).replace(/[^a-z0-9]/g, ''), line: l })));
  const found = (re) => words.filter((w) => re.test(w.norm)).sort((a, b) => a.x0 - b.x0);
  const anchors = [];
  const add = (field, word) => {
    if (!word) return;
    // Use the middle of the phrase the word belongs to, not of the word alone.
    const line = word.line.words;
    let from = line.findIndex((w) => w.x0 === word.x0);
    let to = from;
    const near = 0.9 * word.line.height;
    while (from > 0 && line[from].x0 - line[from - 1].x1 < near) from--;
    while (to < line.length - 1 && line[to + 1].x0 - line[to].x1 < near) to++;
    const phrase = { x0: line[from].x0, x1: line[to].x1 };
    const wide = words.some((w) => w.line === word.line && w !== word && w.x0 >= phrase.x0 && w.x1 <= phrase.x1 && KEYWORD.test(w.norm));
    anchors.push({ field, x: wide ? centre(word) : centre(phrase) });
  };
  add('contributions', found(/^pr[il1]sp[ea]vk/)[0] ?? found(/^(socialno|varnost)$/)[0]);
  add('prepayment', found(/^akontac/)[0]);
  add('costs', found(/^norm[il1]ran/)[0] ?? found(/^stro[s5]k[il1]$/)[0]);
  add('foreign', found(/^tuj[il1]n/)[0]);
  add('exempt', found(/^opro[s5]cen/)[0] ?? found(/^zdoh/)[0]);
  // "ki se (ne) všteva v davčno osnovo": either word may be unreadable in one of the two headings.
  const [vsteva, osnovo] = [found(/^v[s5]teva$/), found(/^osnovo$/)];
  const included = osnovo.length > vsteva.length ? osnovo : vsteva;
  const hasExempt = anchors.some((a) => a.field === 'exempt');
  if (included.length) {
    const rest = anchors.map((a) => a.x);
    // Only the heading left of all others can be the taxable income.
    const amountHeads = included.filter((w) => rest.every((x) => centre(w) < x));
    if (amountHeads.length > 1) {
      add('income', amountHeads[0]);
      add('notIncluded', amountHeads[1]);
    } else if (amountHeads.length === 1 && !hasExempt) add('income', amountHeads[0]);
  } else add('income', found(/^dohodek$/)[0]);
  return anchors.sort((a, b) => a.x - b.x);
}
const KEYWORD = /^(pr[il1]sp[ea]vk|akontac|norm[il1]ran|tuj[il1]n|opro[s5]cen|v[s5]teva$|osnovo$)/;
const HEADING = /pr[il1]spevk|akontac|norm[il1]ran|oproscen|v[s5]teva\b|vrsta\s+dohodka|oznaka/;

/* ---------- Table body ---------- */

/** Groups amounts of all rows into columns by horizontal overlap. */
function findColumns(tableLines) {
  const boxes = tableLines.flatMap((l) => l.amounts).filter((a) => !a.loose).sort((a, b) => a.x0 - b.x0);
  const columns = [];
  for (const box of boxes) {
    const last = columns.at(-1);
    if (last && box.x0 < last.x1) last.x1 = Math.max(last.x1, box.x1);
    else columns.push({ x0: box.x0, x1: box.x1 });
  }
  return columns;
}

/**
 * The newest form is the only one with columns for income outside the tax base. When one of its
 * other headings was not read, its position follows from the headings on both sides.
 */
function completeAnchors(anchors) {
  const full = LAYOUTS[0];
  const known = new Map(anchors.map((a) => [a.field, a.x]));
  const missing = full.findIndex((field) => !known.has(field));
  if (known.size !== full.length - 1 || !(known.has('notIncluded') || known.has('exempt')) || missing < 1 || missing === full.length - 1) return anchors;
  known.set(full[missing], (known.get(full[missing - 1]) + known.get(full[missing + 1])) / 2);
  return full.every((field) => known.has(field)) ? full.map((field) => ({ field, x: known.get(field) })) : anchors;
}

/** Decides which field each column holds. Returns {fields, sure}. */
function labelColumns(columns, found) {
  const anchors = completeAnchors(found);
  const x = columns.map(centre);
  const exact = LAYOUTS.some((l) => l.join() === anchors.map((a) => a.field).join());
  if (exact && columns.length <= anchors.length) {
    return { fields: matchOrdered(x, anchors.map((a) => a.x)).map((i) => anchors[i].field), sure: true };
  }
  // Part of the heading is missing: keep the layouts that agree with what was read.
  const at = matchOrdered(anchors.map((a) => a.x), x);
  if (at?.length) {
    const candidates = LAYOUTS.filter((l) => l.length === columns.length && anchors.every((a, i) => l[at[i]] === a.field));
    if (candidates.length) return { fields: candidates[0], sure: candidates.length === 1 && anchors.length >= 2 };
  }
  const names = new Set(anchors.map((a) => a.field));
  if (columns.length <= anchors.length && names.has('income')) {
    return { fields: matchOrdered(x, anchors.map((a) => a.x)).map((i) => anchors[i].field), sure: false };
  }
  return null;
}

/** Reads one table: the lines of a section, from its title to the next one. */
function readTable(lines) {
  const height = median(lines.map((l) => l.height)) || 1;
  const candidates = lines.map((line, index) => {
    let position = 0;
    let code = null;
    for (; position < Math.min(3, line.words.length) && !code; position++) code = readCode(line.words[position].text);
    const word = line.words[position - 1];
    const amounts = amountsOf(code ? { ...line, words: line.words.slice(position) } : line);
    return { ...line, index, code, codeWord: code ? word : null, amounts };
  });
  const near = (a, b) => a.page === b.page && Math.abs(a.y - b.y) < 2.6 * height;
  const solid = (l) => l.amounts.some((a) => !a.loose);

  // Code lines that carry amounts, or have them on an unlabelled line right next to them.
  const codeLines = candidates.filter((l) => l.code && (solid(l) || candidates.some((o) => !o.code && !o.isTotal && solid(o) && near(o, l))));
  if (!codeLines.length) return null;
  // A post code in an address can look like an income code; the table starts below the heading.
  const headingStart = candidates.findIndex((l) => HEADING.test(l.norm) && !RE.statement.test(l.norm));
  const below = codeLines.filter((l) => l.index > headingStart);
  const body = below.length ? below : codeLines;
  const first = body[0];
  const heading = headingStart >= 0 && headingStart < first.index ? candidates.slice(headingStart, first.index) : [];
  const after = candidates.filter((l) => l.index > body.at(-1).index);
  const totalLine = after.find((l) => l.isTotal) ?? after.find((l) => solid(l) && RE.brokenTotal.test(l.norm)) ?? null;
  const total = totalLine && !solid(totalLine) ? candidates.find((l) => l !== totalLine && !l.code && solid(l) && near(l, totalLine)) ?? totalLine : totalLine;

  const rows = body.map((line) => ({ line, code: line.code, amounts: [...line.amounts], text: [line], codeKnown: true }));
  const loners = [];
  const distance = (a, b) => (near(a, b) ? Math.abs(a.y - b.y) : Infinity);
  const nearest = (list, line) => list.reduce((best, r) => (distance(r.line, line) < (best ? distance(best.line, line) : Infinity) ? r : best), null);
  const others = candidates.slice(first.index, totalLine ? totalLine.index : undefined).filter((l) => !l.code && l !== total);
  for (const line of others.filter(solid)) {
    const owner = nearest(rows, line);
    if (owner && !solid(owner.line) && owner.amounts.every((x) => x.loose)) {
      owner.amounts = line.amounts;
      owner.text.push(line);
    } else loners.push({ line, code: null, amounts: line.amounts, text: [line], codeKnown: false });
  }
  for (const line of others.filter((l) => !solid(l))) nearest([...rows, ...loners], line)?.text.push(line);
  let orphans = 0;
  for (const row of loners) {
    // The code was not readable; the description may still give it away.
    const description = normalise(row.text.sort((x, y) => x.index - y.index)
      .flatMap((l) => l.words.filter((w) => !/\d/.test(w.text) && !(l === row.line && row.line.words.indexOf(w) < 2 && w.text.length <= 5))).map((w) => w.text).join(' '));
    row.code = Object.keys(CODE_HINTS).find((c) => CODE_HINTS[c].test(description));
    if (row.code) {
      row.line.codeWord = row.line.words.slice(0, 3).find((w) => resemblesCode(w.text, row.code)) ?? null;
      row.codeKnown = Boolean(row.line.codeWord);
      rows.push(row);
    } else if (row.amounts.filter((x) => !x.loose).length >= 2) orphans++;
  }
  rows.sort((a, b) => a.line.index - b.line.index);

  const tableLines = [...rows, ...(total ? [total] : [])];
  const columns = findColumns(tableLines);
  const anchors = findAnchors(heading);
  let labels = labelColumns(columns, anchors);
  const layoutKnown = Boolean(labels);
  if (!labels) labels = { fields: LAYOUTS.findLast((l) => l.length === columns.length) ?? null, sure: false };

  const place = (amounts) => {
    const cells = {};
    let clash = false;
    if (!labels.fields) return { cells, clash: true };
    for (const amount of amounts) {
      const index = columns.findIndex((c) => amount.x1 > c.x0 && amount.x0 < c.x1);
      if (index < 0) continue;
      const field = labels.fields[index];
      if (cells[field]) clash = true;
      else cells[field] = amount;
    }
    return { cells, clash };
  };

  return {
    rows: rows.map((r) => {
      const { cells, clash } = place(r.amounts);
      const left = columns[0]?.x0 ?? Infinity;
      const printed = r.text.sort((a, b) => a.index - b.index)
        .flatMap((l) => l.words.filter((w) => w !== r.line.codeWord && w.x1 < left)).map((w) => w.text).join(' ').slice(0, 160)
        .replace(/^[^\p{L}]+|[^\p{L}).]+$/gu, '');
      const hint = Object.keys(CODE_HINTS).filter((c) => CODE_HINTS[c].test(normalise(printed)));
      return {
        code: r.code, printed, cells, clash, codeKnown: r.codeKnown,
        labelConflict: Boolean(CODE_HINTS[r.code]) && hint.length > 0 && !hint.includes(r.code),
        codeConfidence: hint.includes(r.code) ? 100 : r.line.codeWord?.confidence ?? 100,
      };
    }),
    total: total ? place(total.amounts) : null,
    fields: labels.fields ?? [],
    layoutKnown,
    layoutSure: labels.sure,
    orphans,
  };
}

/* ---------- Sections ---------- */

const hasCodeAndAmount = (line) => Boolean(readCode(line.words[0].text)) && amountsOf(line).some((a) => !a.loose);

/** Splits the document at every new statement title or "obvestilo št." line. */
function toSections(lines) {
  const sections = [];
  let current = { lines: [], hasTable: false };
  for (const line of lines) {
    const starts = RE.statement.test(line.norm) || RE.noticeNo.test(line.norm);
    if (starts && current.hasTable) {
      sections.push(current);
      current = { lines: [], hasTable: false };
    }
    if (line.isTotal || hasCodeAndAmount(line)) current.hasTable = true;
    current.lines.push(line);
  }
  sections.push(current);
  for (const section of sections) {
    const end = section.lines.findIndex((l) => hasCodeAndAmount(l) || l.isTotal);
    // The title may be broken into several lines, so it is tested as one text.
    const title = section.lines.slice(0, end < 0 ? undefined : end).map((l) => l.norm).join(' ');
    section.excluded = RE.excluded.test(title);
  }
  return sections;
}

function findYear(text) {
  const match = RE.year.exec(text) ?? RE.yearAlt.exec(text);
  if (!match) return null;
  const year = Number(match[1].replace(/\s/g, '').replace(/o/g, '0').replace(/l/g, '1'));
  return year >= 2000 && year < 2100 ? year : null;
}

/* ---------- Plausibility ---------- */

/** Flat health contribution per year (OZP) in euros; it may be part of the contributions column. */
const FLAT_HEALTH = { 2024: 420, 2025: 442, 2026: 475 };

/** Bounds of employee contributions for a yearly base in euros. */
export function contributionRange(year, base) {
  const flat = year < 2024 ? 0 : FLAT_HEALTH[Math.min(year, 2026)];
  const low = year <= 2025 ? 0.221 : 0.231;
  const high = year <= 2024 ? 0.221 : 0.231;
  return { min: (low - 0.002) * base, max: (high + 0.002) * base + flat };
}
const WAGE_CODES = ['1101', '1102', '1109', '1110', '1111'];

/* ---------- Entry point ---------- */

export function failedResult(method, code, message) {
  return {
    status: 'failed', method, year: null, rows: [], totals: { income: null, contributions: null, prepayment: null },
    checks: [{ code, message }],
  };
}

/**
 * @param {Word[]} words
 * @param {{method?: 'pdf-text'|'ocr'}} [options]
 */
export function parseStatement(words, { method = 'pdf-text' } = {}) {
  const isOcr = method === 'ocr';
  const usable = words.slice(0, LIMITS.words).filter((w) => w.text.length <= LIMITS.wordLength && /[\p{L}\p{N}–-]/u.test(w.text));
  const pages = [...new Set(usable.map((w) => w.page))].sort((a, b) => a - b);
  const lines = pages.flatMap((p) => toLines(usable.filter((w) => w.page === p)));
  const allText = lines.map((l) => l.norm).join(' ');
  const checks = [];
  const check = (code, message) => { if (!checks.some((c) => c.code === code && c.message === message)) checks.push({ code, message }); };

  const isStatement = RE.statement.test(allText);
  if (!isStatement && RE.assessment.test(allText)) {
    return failedResult(method, 'other-document', 'To je videti kot informativni izračun dohodnine, ne letni izpisek delodajalca. Naložite »Povzetek obračuna dohodkov« ali zneske vpišite ročno.');
  }

  const sections = toSections(lines);
  const tables = [];
  const excluded = sections.some((s) => s.excluded);
  const seen = new Set();
  let duplicate = false;
  for (const section of sections) {
    if (section.excluded) continue;
    const table = readTable(section.lines);
    if (!table || !table.rows.some((r) => Object.keys(r.cells).length)) continue;
    const key = JSON.stringify(table.rows.map((r) => [r.code, Object.entries(r.cells).map(([f, a]) => [f, a.cents])]));
    if (seen.has(key)) duplicate = true;
    else {
      seen.add(key);
      tables.push(table);
    }
  }
  if (!tables.length) {
    if (excluded) {
      return failedResult(method, 'notice-2', 'Na dokumentu so samo dohodki, ki se ne vštevajo v letno dohodnino. Naložite še stran z dohodki, ki se vštevajo v davčno osnovo (obvestilo št. 1).');
    }
    return failedResult(method, 'not-recognised', isOcr
      ? 'Na sliki nismo našli tabele z dohodki. Slikajte celo stran naravnost od zgoraj in pri dobri svetlobi ali pa zneske vpišite ročno.'
      : 'V dokumentu nismo našli tabele z dohodki. Preverite, ali je to »Povzetek obračuna dohodkov«, ali pa zneske vpišite ročno.');
  }

  let clean = true;
  const problem = (code, message) => { clean = false; check(code, message); };

  const rows = [];
  const totals = { income: null, contributions: null, prepayment: null };
  let foreign = 0;
  let negative = false;
  for (const table of tables) {
    if (!table.layoutKnown) problem('unknown-layout', 'Oblike izpiska ne poznamo, zato smo pomen stolpcev uganili. Preverite vse zneske.');
    else if (!table.layoutSure) problem('partial-heading', 'Naslovov stolpcev nismo v celoti prebrali. Preverite, ali so zneski v pravih stolpcih.');
    if (table.orphans) problem('row-without-code', 'Ene od vrstic nismo prebrali, ker šifra dohodka ni čitljiva. Primerjajte vrstice z izpiskom.');

    const verdict = {};
    for (const field of table.fields) {
      const printed = table.total?.cells[field];
      if (!printed) continue;
      const sum = table.rows.reduce((s, r) => s + (r.cells[field]?.cents ?? 0), 0);
      verdict[field] = Math.abs(sum - printed.cents) <= TOLERANCE_CENTS;
      if (!verdict[field]) {
        problem('sum-mismatch', `Stolpec »${FIELDS[field]}«: seštevek vrstic je ${display(sum)}, na izpisku pa piše ${display(printed.cents)}. Preverite zneske v tem stolpcu.`);
      }
    }
    if (!table.total || !Object.keys(table.total.cells).length) problem('no-total', 'Vrstice »SKUPAJ« nismo našli, zato seštevkov nismo mogli preveriti. Primerjajte zneske z izpiskom.');
    for (const field of ['income', 'contributions', 'prepayment']) {
      const cents = table.total?.cells[field]?.cents;
      if (cents !== undefined) totals[field] = (totals[field] ?? 0) + cents;
    }

    for (const row of table.rows) {
      const { cells } = row;
      const amountOk = Object.entries(cells).every(([field, a]) => verdict[field] ?? (a.certain && a.confidence >= OCR_MIN_CONFIDENCE && !(isOcr && !table.total)));
      if (row.labelConflict) problem('code-mismatch', `Pri šifri ${row.code} je na izpisku naveden drugačen opis (»${row.printed}«). Preverite šifro.`);
      if (!row.codeKnown) problem('code-guessed', `Šifre ene od vrstic nismo prebrali; po opisu smo sklepali, da je ${row.code}. Preverite jo.`);
      if (!cells.income && !cells.notIncluded && !cells.exempt) problem('missing-income', `V vrstici ${row.code} nismo prebrali dohodka. Dopišite ga z izpiska.`);
      if (Object.values(cells).some((a) => a.cents < 0)) negative = true;
      const codeOk = row.codeKnown && !row.labelConflict && Boolean(CODES[row.code]) && row.codeConfidence >= 40;
      const high = amountOk && codeOk && !row.clash && table.layoutSure && Object.keys(cells).length > 0;
      if (!high) clean = false;
      const excludedCents = cells.notIncluded || cells.exempt ? (cells.notIncluded?.cents ?? 0) + (cells.exempt?.cents ?? 0) : null;
      foreign += cells.foreign?.cents ?? 0;
      rows.push({
        code: row.code, label: CODES[row.code] ?? row.printed,
        income: euros(cells.income?.cents), exempt: euros(excludedCents), costs: euros(cells.costs?.cents),
        contributions: euros(cells.contributions?.cents), prepayment: euros(cells.prepayment?.cents),
        confidence: high ? 'high' : 'low',
      });
    }
  }
  totals.income = euros(totals.income);
  totals.contributions = euros(totals.contributions);
  totals.prepayment = euros(totals.prepayment);

  const year = findYear(allText);
  if (!year) problem('year-missing', 'Leta na izpisku nismo prebrali. Preverite, ali je izpisek za pravo leto.');
  if (!isStatement) problem('title-missing', 'Naslova »Povzetek obračuna dohodkov« nismo našli. Preverite, ali ste naložili pravi dokument.');
  if (negative) problem('negative', 'Na izpisku je negativen znesek. Preverite ga in po potrebi vprašajte delodajalca.');

  const sum = (field, codes) => rows.filter((r) => !codes || codes.includes(r.code)).reduce((s, r) => s + (r[field] ?? 0), 0);
  const income = sum('income');
  const prepayment = sum('prepayment');
  if (income > 0 && prepayment >= income) problem('prepayment-high', 'Akontacija dohodnine ni nižja od dohodka, kar ni mogoče. Preverite oba zneska.');
  else if (prepayment > income / 2) check('prepayment-high', 'Akontacija dohodnine presega polovico dohodka. Preverite oba zneska.');
  const wages = sum('income', WAGE_CODES);
  const paid = sum('contributions', WAGE_CODES);
  if (income > 0 && sum('contributions') >= income) problem('contributions-high', 'Prispevki niso nižji od dohodka, kar ni mogoče. Preverite oba zneska.');
  else if (year && wages > 0) {
    const range = contributionRange(year, wages);
    if (paid < range.min || paid > range.max) {
      check('contributions-rate', `Prispevki so ${paid < range.min ? 'nižji' : 'višji'}, kot je običajno za takšen dohodek. To je lahko pravilno (na primer pri krajšem delovnem času ali delu leta), vseeno pa primerjajte znesek z izpiskom.`);
    }
  }

  if (isOcr) {
    const confidence = median(usable.filter((w) => /\d/.test(w.text)).map((w) => w.confidence ?? 100));
    if (confidence < 70) problem('low-quality', 'Slika je slabo čitljiva. Natančno preverite vse zneske ali naložite ostrejšo sliko.');
  }
  if (RE.nonresident.test(allText) && !RE.resident.test(allText)) {
    check('nonresident', 'Izpisek je za nerezidenta Slovenije. Olajšave za otroke za nerezidente veljajo le v posebnih primerih.');
  }
  if (excluded) check('notice-2', 'Zneskov z obvestila št. 2 (neobdavčeni dohodki) nismo upoštevali, ker se ne vštevajo v letno dohodnino.');
  if (duplicate) check('duplicate', 'Isti izpisek je v dokumentu večkrat; upoštevali smo ga enkrat.');
  if (tables.length > 1) check('multiple-statements', 'V dokumentu je več izpiskov. Zneske smo združili; preverite, ali vsi pripadajo isti osebi in istemu letu.');
  if (foreign > 0) check('foreign-tax', `Na izpisku je tudi davek, plačan v tujini (${display(foreign)}). Izračun ga ne upošteva.`);
  if (!clean && !checks.length) check('check-amounts', 'Nekaterih zneskov nismo zanesljivo prebrali. Označene vrstice primerjajte z izpiskom.');

  return { status: clean ? 'ok' : 'partial', method, year, rows, totals, checks };
}
