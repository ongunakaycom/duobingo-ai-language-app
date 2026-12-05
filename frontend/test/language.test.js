import test from 'node:test';
import assert from 'node:assert/strict';
import { createPinia, setActivePinia } from 'pinia';

const storage = new Map();

globalThis.localStorage = {
  getItem: (key) => (storage.has(key) ? storage.get(key) : null),
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: (key) => storage.delete(key),
  clear: () => storage.clear(),
};

const { useLanguageStore } = await import('../src/store/language.js');

test('language store defaults to English when no preference is stored', () => {
  storage.clear();
  setActivePinia(createPinia());

  const store = useLanguageStore();

  assert.equal(store.current, 'en');
});

test('language store reads an existing preference from localStorage', () => {
  storage.clear();
  storage.set('lang', 'es');
  setActivePinia(createPinia());

  const store = useLanguageStore();

  assert.equal(store.current, 'es');
});

test('setLanguage updates state and persists the preference', () => {
  storage.clear();
  setActivePinia(createPinia());

  const store = useLanguageStore();
  store.setLanguage('tr');

  assert.equal(store.current, 'tr');
  assert.equal(storage.get('lang'), 'tr');
});
