import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const frontendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const localesDir = path.join(frontendDir, 'src', 'locales');
const publicLocalesDir = path.join(frontendDir, 'public', 'locales');

const supported = ['en', 'es', 'de', 'tr'];

function loadLocale(locale, baseDir = localesDir) {
  return JSON.parse(readFileSync(path.join(baseDir, `${locale}.json`), 'utf8'));
}

test('all supported locales expose the same translation keys', () => {
  const referenceKeys = Object.keys(loadLocale('en')).sort();

  for (const locale of supported) {
    const messages = loadLocale(locale);
    assert.deepEqual(
      Object.keys(messages).sort(),
      referenceKeys,
      `${locale}.json must match the English key set`
    );

    for (const [key, value] of Object.entries(messages)) {
      assert.equal(typeof value, 'string', `${locale}.${key} must be a string`);
      assert.ok(value.trim().length > 0, `${locale}.${key} must not be empty`);
    }
  }
});

test('locale greetings are translated rather than copied from English', () => {
  const english = loadLocale('en');

  for (const locale of ['es', 'de', 'tr']) {
    const messages = loadLocale(locale);
    assert.notEqual(
      messages.greeting,
      english.greeting,
      `${locale}.greeting should be translated`
    );
  }
});

test('public locale assets stay in sync with the source locale files', () => {
  for (const locale of supported) {
    assert.deepEqual(
      loadLocale(locale, publicLocalesDir),
      loadLocale(locale),
      `public/locales/${locale}.json must match src/locales/${locale}.json`
    );
  }
});
