/** App-wide constants. The only place to change them. */
export const APP_NAME = 'Olajšave';
export const APP_TAGLINE = 'izračuni za starše';
export const APP_VERSION = '0.1.0';
/** Date of the last content update, ISO format. */
export const APP_UPDATED = '2026-12-28';
/** Public source code address. Links to the source are shown only when this is set. */
export const REPO_URL = 'https://github.com/maticn/olajsave';
/** Who made the site; shown as a small signature in the footer. */
export const MAKER_URL = 'https://www.makro.si/';
/**
 * Hosts (and their subdomains) the app may link to. Nothing is ever loaded from them.
 * Pinned in tests/privacy.test.js; checked again whenever a link is created (js/ui/dom.js).
 */
export const LINK_HOSTS = ['pisrs.si', 'gov.si', 'zzzs.si', 'uradni-list.si', 'csd-slovenije.si', 'durs.si', 'stat.si', 'github.com', 'makro.si'];
