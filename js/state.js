/**
 * In-memory state, one store per feature. Nothing here is ever written anywhere:
 * the data lives in plain objects and disappears when the page is closed or reloaded.
 *
 *   const store = createStore('porodniska', () => ({ dueDate: null, months: {} }));
 *   store.get();                                   // current state, treat as read-only
 *   store.set({ dueDate: '2027-03-15' });          // shallow merge
 *   store.set((s) => ({ months: { ...s.months, '2026-01': 2100 } }));
 *   const off = store.subscribe((state) => …);     // call off() in your unmount
 *
 * Create the store at module level; it then survives moving between routes.
 */

/**
 * Dispatched on `document` after "Izbriši vse vnose" has reset every store.
 * js/app.js then unmounts and mounts the current view again, so views need no listener
 * of their own; use the event for data kept outside a store and to abort running work.
 */
export const RESET_EVENT = 'app:reset';

const stores = new Map();

/**
 * @template {object} T
 * @param {string} name unique per feature; a second call with the same name returns the same store
 * @param {() => T} createInitial must return a fresh object each time
 * @returns {{get: () => T, set: (patch: Partial<T> | ((state: T) => Partial<T>)) => void,
 *            reset: () => void, subscribe: (fn: (state: T) => void) => () => void}}
 */
export function createStore(name, createInitial) {
  if (stores.has(name)) return stores.get(name);
  let state = createInitial();
  const listeners = new Set();
  const notify = () => [...listeners].forEach((fn) => fn(state));
  const store = {
    get: () => state,
    set(patch) {
      state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
      notify();
    },
    reset() {
      state = createInitial();
      notify();
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
  stores.set(name, store);
  return store;
}

/** Resets every store, then dispatches RESET_EVENT on `document`. */
export function resetAll() {
  stores.forEach((store) => store.reset());
  if (typeof document !== 'undefined') document.dispatchEvent(new CustomEvent(RESET_EVENT));
}
