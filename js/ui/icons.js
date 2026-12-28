import { svg } from './dom.js';

/** 24×24 stroke icons. */
const PATHS = {
  lock: ['M6 11h12a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1z', 'M8 11V8a4 4 0 0 1 8 0v3'],
  trash: ['M4 7h16', 'M9 7V4h6v3', 'M6.5 7l.8 13h9.4l.8-13', 'M10 11v5', 'M14 11v5'],
  arrowRight: ['M5 12h14', 'M13 6l6 6-6 6'],
  chevronDown: ['M6 9l6 6 6-6'],
  external: ['M8 6h10v10', 'M18 6L7 17'],
  plus: ['M12 5v14', 'M5 12h14'],
  minus: ['M5 12h14'],
  check: ['M5 12.5l4.5 4.5L19 7'],
  info: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 11v5', 'M12 8v.01'],
  warning: ['M12 4l9 16H3z', 'M12 10v4', 'M12 17v.01'],
  image: ['M4 5h16v14H4z', 'M4 16l5-5 4 4 2-2 5 5', 'M15.5 9v.01'],
  calendar: ['M4 6h16v14H4z', 'M4 10h16', 'M8 3v4', 'M16 3v4'],
  print: ['M7 9V4h10v5', 'M7 17H4V9h16v8h-3', 'M7 14h10v6H7z'],
  server: ['M4 5h16v6H4z', 'M4 13h16v6H4z', 'M3 21L21 3'],
  code: ['M8 7l-5 5 5 5', 'M16 7l5 5-5 5'],
  users: ['M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', 'M2.5 20a6.5 6.5 0 0 1 13 0', 'M16 4.2a3.5 3.5 0 0 1 0 6.6', 'M18.5 14.2a6.5 6.5 0 0 1 3 5.8'],
};

/**
 * Decorative icon (hidden from assistive technology; always pair it with text or an aria-label).
 * @param {keyof typeof PATHS} name
 * @param {number} [size] pixels
 */
export function icon(name, size = 20) {
  return svg('svg', {
    viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor',
    'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', focusable: 'false',
  }, PATHS[name].map((d) => svg('path', { d })));
}
