import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const runner = new URL('../gates/run-consumer-browser-fixtures.mjs', import.meta.url);

test('consumer browser evidence fails on an empty or skipped suite and accepts a passing fixture', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'kimen-consumer-browser-fixtures-'));
  t.after(() => rm(root, { force: true, recursive: true }));
  const driver = join(root, 'run.mjs');
  await writeFile(
    driver,
    `import { runBrowserFixtures } from ${JSON.stringify(runner.href)};
    runBrowserFixtures(process.argv[2]).catch((error) => {
      console.error(error.message); process.exitCode = 1;
    });`,
  );
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  for (const [label, body, status] of [
    ['empty', '', 1],
    ['skipped', "test.skip('skipped fixture', () => {});", 1],
    ['passing', "test('passing fixture', () => {});", 0],
    [
      'mixed',
      "test('passing fixture', () => {}); test('failing fixture', () => { throw new Error('red'); });",
      1,
    ],
  ]) {
    const fixture = join(root, `${label}.mjs`);
    await writeFile(fixture, `import test from 'node:test';\n${body}`);
    const result = spawnSync(process.execPath, [driver, fixture], { encoding: 'utf8', env });
    assert.equal(result.status, status, `${label}\n${result.stdout}\n${result.stderr}`);
    if (label === 'empty' || label === 'skipped')
      assert.match(result.stderr, /no consumer browser fixture passed/u);
    if (label === 'mixed') assert.match(result.stderr, /consumer browser fixtures failed/u);
  }
});
