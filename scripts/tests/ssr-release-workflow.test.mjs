// @spec:309-web-ssr-progressive-enhancement
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('S15: the release workflow runs the paired SSR measurements', async () => {
  const release = await readFile(
    new URL('../../.github/workflows/release.yml', import.meta.url),
    'utf8',
  );
  assert.match(release, /run: node packages\/elements\/scripts\/ssr-probe\.mjs --release\s*$/mu);
  assert.doesNotMatch(release, /--test-name-pattern[^\n]*paired release/u);
});
