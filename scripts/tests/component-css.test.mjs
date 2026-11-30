import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { cssFilesBelow } from '../gates/check-tokens.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));

function hasNestedHostHas(css) {
  for (const match of css.matchAll(/:host(?:-context)?\(/giu)) {
    const start = match.index + match[0].length;
    let end = start;
    let depth = 1;
    while (end < css.length && depth > 0) {
      if (css[end] === '(') depth++;
      else if (css[end] === ')') depth--;
      end++;
    }
    if (/:has\(/iu.test(css.slice(start, end - 1))) return true;
  }
  return false;
}

for (const selector of [
  ':host([variant="neutral"]:has(a))',
  ':host(:not(:has(a)))',
  ':host-context(:has(a))',
]) {
  test(`rejects ${selector}`, () => {
    assert.equal(hasNestedHostHas(`${selector} { display: block; }`), true);
  });
}

test('allows :has() on a descendant of a host selector', () => {
  const selector = ':host(:not([layout="stacked"])) .has-icon:has([part="heading"])';
  assert.equal(hasNestedHostHas(`${selector} { display: block; }`), false);
});

test('component styles avoid :has() inside :host() and :host-context()', async () => {
  const files = await cssFilesBelow(join(root, 'packages/elements/src/components'));
  assert.ok(files.length > 0);
  const offenders = [];
  for (const file of files) {
    const css = (await readFile(file, 'utf8')).replace(/\/\*[\s\S]*?\*\//gu, '');
    if (hasNestedHostHas(css)) offenders.push(relative(root, file));
  }
  assert.deepEqual(offenders, [], 'Invalid selector drops its entire rule in Chromium');
});
