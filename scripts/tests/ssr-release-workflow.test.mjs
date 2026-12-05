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

test('S15: Elements size checks the built SSR output without rebuilding the probe or packing', async () => {
  const elements = JSON.parse(
    await readFile(new URL('../../packages/elements/package.json', import.meta.url), 'utf8'),
  );
  const size = elements.scripts.size;
  const testCommands = size.split(' && ').filter((command) => command.startsWith('node --test '));
  assert.equal(testCommands.length, 2);
  for (const command of testCommands)
    assert.match(command, /--test-reporter=\S*required-node-browser-tests\.mjs/u);
  assert.match(testCommands[0], / scripts\/ssr-built\.test\.mjs\b/u);
  assert.match(size, /ssr-process\.test\.mjs/u);
  assert.match(size, /ssr-route-budget\.test\.mjs/u);
  assert.match(size, /node scripts\/ssr-size\.mjs/u);
  assert.match(
    size,
    /--test-name-pattern 'existing release build\|paired client enforcement' scripts\/ssr-probe\.test\.mjs/u,
  );
  assert.doesNotMatch(size, /(?:ssr-\*|ssr-probe\.mjs|ssr-packed)/u);
});
