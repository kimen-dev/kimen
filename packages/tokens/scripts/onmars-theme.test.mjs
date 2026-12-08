// @spec:171-theme-checker
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { checkTheme } from '../theme-checker/checker.mjs';

test('S16: the shipped onmars theme checks clean, and every exception keeps its reason', () => {
  const css = readFileSync(new URL('../dist/css/tokens.css', import.meta.url), 'utf8');
  const exceptions = JSON.parse(
    readFileSync(new URL('../theme-checker/onmars-exceptions.json', import.meta.url), 'utf8'),
  );
  assert.deepEqual(checkTheme(css, { theme: 'onmars' }), []);
  const declared = new Map(
    [...css.matchAll(/^\s*(--ki-[\w-]+):\s*([^;]+);/gmu)].map(([, name, value]) => [
      name,
      value.trim(),
    ]),
  );
  for (const { reason, token, value } of exceptions) {
    assert.ok(reason.trim(), `Missing exception reason for ${token}`);
    // An exception that no longer matches the shipped value is stale.
    assert.equal(declared.get(token), value, `${token} no longer ships ${value}`);
  }
});

test('S16: an approved exception covers only its shipped value', () => {
  const warnings = checkTheme(':root { --ki-toolbar-shadow: var(--ki-elevation-e2); }', {
    theme: 'onmars',
  });
  assert.deepEqual(
    warnings.map(({ code, token }) => `${code} ${token}`),
    ['onmars-shadow --ki-toolbar-shadow'],
  );
});
