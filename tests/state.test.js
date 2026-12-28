import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore, resetAll } from '../js/state.js';

test('store merges, notifies, unsubscribes and resets', () => {
  const store = createStore('a', () => ({ x: 1, y: [] }));
  const seen = [];
  const off = store.subscribe((s) => seen.push(s.x));
  store.set({ x: 2 });
  store.set((s) => ({ x: s.x + 1 }));
  assert.deepEqual(store.get(), { x: 3, y: [] });
  assert.equal(createStore('a', () => ({})), store);
  resetAll();
  assert.deepEqual(store.get(), { x: 1, y: [] });
  off();
  store.set({ x: 9 });
  assert.deepEqual(seen, [2, 3, 1]);
});
