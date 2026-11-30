import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const rows = ['breadcrumb-item', 'sidebar-item', 'mobile-nav-item', 'list-item', 'tree-item'];

function containsHasInsideHost(css) {
  // Skip comments and quoted values, and balance nested selector functions.
  const tokens =
    /\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|:host\(|:has\(|[()]/giu;
  let depth = 0;
  for (const [token] of css.matchAll(tokens)) {
    if (depth > 0 && token.toLowerCase() === ':has(') return true;
    if (token.toLowerCase() === ':host(' || (depth > 0 && token === '(')) depth++;
    if (depth > 0 && token === ')') depth--;
  }
  return false;
}

for (const row of rows) {
  const stylesheet = `ki-${row}.css`;
  test(`${stylesheet} avoids :has() inside :host()`, () => {
    const url = new URL(
      `../../packages/elements/src/components/ki-${row}/${stylesheet}`,
      import.meta.url,
    );
    assert.equal(containsHasInsideHost(readFileSync(url, 'utf8')), false);
  });
}
