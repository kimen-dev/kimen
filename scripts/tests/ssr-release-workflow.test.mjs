// @spec:309-web-ssr-progressive-enhancement
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('S15: the release workflow runs the paired SSR measurements', async () => {
  const release = await readFile(
    new URL('../../.github/workflows/release.yml', import.meta.url),
    'utf8',
  );
  assert.match(
    release,
    /--test-name-pattern 'paired release measurements' packages\/elements\/scripts\/ssr-probe\.test\.mjs/u,
  );
});
