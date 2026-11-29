// @spec:171-theme-checker
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { checkTheme } from '../theme-checker/check-theme.mjs';

test('S16: every shipped onmars violation has a matching reviewed exception', () => {
  const css = readFileSync(new URL('../dist/css/tokens.css', import.meta.url), 'utf8');
  const exceptions = JSON.parse(
    readFileSync(new URL('./onmars-approved-exceptions.json', import.meta.url), 'utf8'),
  );
  const lines = css.split('\n');
  const key = ({ code, token, value, fix }) => `${code} ${token}: ${value} | ${fix}`;
  const warnings = checkTheme(css, { theme: 'onmars' });
  assert.deepEqual(
    warnings.filter(({ code }) => !code.startsWith('onmars-')),
    [],
  );
  const findings = warnings.map(({ code, token, line, fix }) => {
    const value = lines[line - 1]
      .trim()
      .slice(token.length + 1)
      .split(';', 1)[0]
      .trim();
    return key({ code, token, value, fix });
  });

  for (const { reason, token } of exceptions) {
    assert.ok(reason.trim(), `Missing exception reason for ${token}`);
  }
  // Equality also tells the maintainer when a component lot removes an
  // existing exception. A change to its value or missing states needs review.
  assert.deepEqual(findings.sort(), exceptions.map(key).sort());
});
