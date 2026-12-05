// @spec:309-web-ssr-progressive-enhancement
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

test('S15: the release workflow runs the paired SSR measurements', async () => {
  const release = await readFile(
    new URL('../../.github/workflows/release.yml', import.meta.url),
    'utf8',
  );
  assert.match(release, /run: node packages\/elements\/scripts\/ssr-probe\.mjs --release\s*$/mu);
  assert.doesNotMatch(release, /--test-name-pattern[^\n]*paired release/u);
});

test('S15: regular CI runs the paired build for changed inputs and unknown ranges', async (t) => {
  const ci = await readFile(new URL('../../.github/workflows/ci.yml', import.meta.url), 'utf8');
  const step = ci
    .split(/^ {6}- /mu)
    .find((part) => part.startsWith('name: Verify paired SSR client budget\n'));
  const body = step?.split('\n        run: |\n')[1];
  assert.ok(body, 'regular CI must have a paired SSR gate');
  assert.match(body, /--test-name-pattern 'paired release measurements'/u);

  const repository = await mkdtemp(join(tmpdir(), 'kimen-ssr-ci-'));
  t.after(() => rm(repository, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: repository, encoding: 'utf8' }).trim();
  const commit = () => {
    git('add', '.');
    git(
      '-c',
      'user.name=Kimen',
      '-c',
      'user.email=kimen@example.test',
      '-c',
      'commit.gpgsign=false',
      '-c',
      'core.hooksPath=/dev/null',
      'commit',
      '-qm',
      'Fixture change',
    );
    return git('rev-parse', 'HEAD');
  };
  git('init', '-q');
  await writeFile(join(repository, 'README.md'), 'Original');
  const base = commit();
  await writeFile(join(repository, 'README.md'), 'Docs change');
  const docs = commit();
  await mkdir(join(repository, 'packages/elements'), { recursive: true });
  await writeFile(join(repository, 'packages/elements/stencil.config.ts'), 'export {};');
  const buildInput = commit();

  const run = (base, head) => {
    const result = spawnSync('bash', ['-ec', `node() { printf 'paired test\\n'; }\n${body}`], {
      cwd: repository,
      encoding: 'utf8',
      env: { ...process.env, KIMEN_BASE_SHA: base, KIMEN_HEAD_SHA: head },
    });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  };
  assert.doesNotMatch(run(base, docs), /paired test/u);
  assert.match(run(docs, buildInput), /paired test/u);
  assert.match(run('', ''), /paired test/u);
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
