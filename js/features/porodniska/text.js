/** Wording shared by the form and the result. */
import { formatDate, formatMonth } from '../../ui/format.js';
import { splitMonth, weekday } from '../../calc/porodniska.js';

/** "2027-02" → "februar 2027"; variants as in formatMonth. */
export function monthText(key, variant) {
  const { year, monthIndex } = splitMonth(key);
  return formatMonth(year, monthIndex, variant);
}

/** ["a", "b", "c"] → "a, b ali c" */
export const joinWords = (items, last = 'ali') => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} ${last} ${items.at(-1)}`);

const WEEKDAYS = ['nedelja', 'ponedeljek', 'torek', 'sreda', 'četrtek', 'petek', 'sobota'];
/** "nedelja, 28. 2. 2027" */
export const dateWithWeekday = (iso) => `${WEEKDAYS[weekday(iso)]}, ${formatDate(iso)}`;

const dayOf = (iso) => Number(iso.slice(8, 10));
const dayMonth = (iso) => `${dayOf(iso)}.\u00a0${Number(iso.slice(5, 7))}.`;

/** Two days of one month: "med 1. in 20. 2.", or "natanko 1. 2." when they are the same. */
export const dayRange = (first, last) => (first === last ? `natanko ${dayMonth(first)}` : `med ${dayOf(first)}. in ${dayMonth(last)}`);
/** The same for table cells: "1.–20. 2." */
export const shortDayRange = (first, last) => (first === last ? dayMonth(first) : `${dayOf(first)}.–${dayMonth(last)}`);
