import assert from 'node:assert/strict';
import { isAbsolute } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

// @spec:018-project-integrity-hardening

const loadConfig = async (relativePath) => {
  const module = await import(new URL(`../../${relativePath}`, import.meta.url));
  return typeof module.default === 'function' ? await module.default() : await module.default;
};

const assertCommonMutationPolicy = (config, configFile) => {
  assert.equal(config.testRunner, 'vitest');
  assert.equal(config.coverageAnalysis, 'perTest');
  assert.deepEqual(config.thresholds, { high: 70, low: 70, break: 70 });
  assert.deepEqual(config.reporters, ['clear-text', 'json']);
  assert.equal(config.plugins[0], '@stryker-mutator/vitest-runner');
  assert.deepEqual(config.ignorePatterns, [
    // /.agents and /.claude keep the tracked directory symlinks of agent
    // tooling out of Stryker sandboxes: fs.copyFile follows a link into a
    // directory and fails (ENOTSUP on macOS, EISDIR on Linux), which broke
    // mutation runs. Agent tooling is classified out of mutation scope anyway.
    '/.agents',
    '/.claude',
    '/.nx',
    '/.stryker-tmp',
    '/packages/*/dist',
    '/packages/elements/loader',
    '/reports',
    '/storybook-static',
    '/site-dist',
  ]);
  assert.equal(config.incremental, true);
  assert.equal(config.allowEmpty, false);
  assert.equal(config.vitest.configFile, configFile);
  assert.equal(
    Object.hasOwn(config, 'testFiles'),
    false,
    'Vitest 4 receives project includes; Stryker must not pass glob text as literal file filters',
  );

  for (const dynamicOption of [
    'mutate',
    'incrementalFile',
    'jsonReporter',
    'tempDirName',
    'force',
  ]) {
    assert.equal(
      Object.hasOwn(config, dynamicOption),
      false,
      `${dynamicOption} is derived by mutation-changed, not frozen in a runner config`,
    );
  }
};

test('@spec:018 S3 node mutation config is strict, incremental and independently scoped', async () => {
  const config = await loadConfig('stryker.node.config.mjs');

  assertCommonMutationPolicy(config, 'vitest.mutation.node.config.ts');
  assert.deepEqual(config.plugins, ['@stryker-mutator/vitest-runner']);
  assert.equal(Object.hasOwn(config, 'ignorers'), false);
  assert.equal(config.vitest.related, false);
  assert.equal(config.vitest.dir, '.');
  assert.equal(Object.hasOwn(config, 'buildCommand'), false);
});

test('@spec:018 S3 elements mutation config rebuilds Stencil and never relies on related mode', async () => {
  const config = await loadConfig('stryker.elements.config.mjs');

  assertCommonMutationPolicy(config, 'vitest.mutation.elements.config.ts');
  assert.equal(config.vitest.related, false);
  assert.equal(
    config.vitest.dir,
    '.',
    'the standalone config owns its root-relative include; narrowing --dir duplicates the package prefix in Stryker sandboxes',
  );
  assert.equal(config.buildCommand, 'bash scripts/gates/build-mutation-elements.sh');
  assert.equal(
    config.vitest.pool,
    'forks',
    'in worker threads a spec that sets process.env.TZ cannot move Date to that zone',
  );
});

test('elements mutation config leaves the bodies of @Prop() getters to Stencil', async () => {
  // Stencil cannot compile a @Prop() getter whose body is a mutant switch,
  // and the weekly elements run failed at its build from 2026-11-22 on. The
  // ignorer's behaviour is pinned by stryker-stencil-prop-getters.spec.mjs.
  const config = await loadConfig('stryker.elements.config.mjs');
  const ignorerPath = fileURLToPath(
    new URL('../lib/stryker-stencil-prop-getters.mjs', import.meta.url),
  );

  assert.deepEqual(
    config.plugins,
    ['@stryker-mutator/vitest-runner', ignorerPath],
    'Stryker resolves a relative plugin path against the working directory',
  );
  const { strykerPlugins } = await import(pathToFileURL(ignorerPath).href);
  assert.deepEqual(
    strykerPlugins.map(({ kind, name }) => [kind, name]),
    [['Ignore', 'stencil-prop-getter']],
  );
  assert.deepEqual(config.ignorers, ['stencil-prop-getter']);
});

test('@spec:018 S3 mutation Vitest config keeps the gate scripts and the elements helpers in separate node suites', async () => {
  const config = await loadConfig('vitest.mutation.config.ts');
  const projects = config.test?.projects;

  assert.ok(Array.isArray(projects));
  assert.equal(projects.length, 2);

  const nodeProject = projects.find((project) => project.test?.name === 'node-mutation');
  const elementsProject = projects.find((project) => project.test?.name === 'elements-mutation');

  assert.deepEqual(nodeProject?.test?.include, ['scripts/mutation-tests/**/*.spec.mjs']);
  assert.equal(nodeProject?.test?.environment, 'node');
  assert.deepEqual(nodeProject?.test?.setupFiles ?? [], []);

  assert.deepEqual(elementsProject?.test?.include, ['packages/elements/src/**/*.spec.ts']);
  assert.equal(
    elementsProject?.test?.environment,
    'node',
    'no simulated DOM: component behavior is mutated through the Chromium project only',
  );
  assert.deepEqual(elementsProject?.test?.setupFiles ?? [], []);
  assert.equal(elementsProject?.test?.browser?.enabled ?? false, false);
});

test('@spec:018 S3 each Stryker runner has an independently scoped Vitest configuration', async () => {
  const nodeConfig = await loadConfig('vitest.mutation.node.config.ts');
  const elementsConfig = await loadConfig('vitest.mutation.elements.config.ts');

  assert.deepEqual(
    [nodeConfig.cacheDir, elementsConfig.cacheDir],
    ['reports/cache/vite/mutation-node', 'reports/cache/vite/mutation-elements'],
  );
  for (const cacheDir of [nodeConfig.cacheDir, elementsConfig.cacheDir]) {
    assert.equal(isAbsolute(cacheDir), false, 'Stryker cache must resolve inside each sandbox');
    assert.doesNotMatch(cacheDir, /node_modules/);
  }

  assert.equal(nodeConfig.test?.name, 'node-mutation');
  assert.deepEqual(nodeConfig.test?.include, [
    'scripts/mutation-tests/**/*.spec.mjs',
    'packages/animation/tests/*.spec.ts',
  ]);
  assert.equal(nodeConfig.test?.environment, 'node');

  const [unit, browser] = elementsConfig.test.projects;
  assert.equal(unit.cacheDir, '../../reports/cache/vite/mutation-elements-unit');
  assert.equal(browser.cacheDir, '../../reports/cache/vite/mutation-elements-browser');
  assert.equal(elementsConfig.test.projects.length, 2);
  assert.equal(unit.test.name, 'elements-unit');
  assert.deepEqual(unit.test.include, ['src/**/*.spec.ts']);
  assert.equal(unit.test.environment, 'node');
  assert.deepEqual(unit.test.setupFiles ?? [], []);
  assert.deepEqual(browser.test.include, [
    'browser-tests/ki-+([a-z-]).browser.spec.ts',
    'src/components/ki-*/ki-+([a-z0-9-]).browser.spec.ts',
  ]);
  assert.equal(browser.test.browser.enabled, true);
  assert.ok(browser.test.browser.instances.every((instance) => instance.browser === 'chromium'));
  // ki-calendar-ssr matches the include glob, but its server-rendered fixture
  // needs the SSR plugin and hydrate build the sandbox leaves out.
  assert.ok(browser.test.exclude.includes('browser-tests/*-ssr.browser.spec.ts'));
  assert.ok(browser.test.exclude.includes('**/node_modules/**'));
  assert.ok(browser.test.setupFiles.includes('./browser-tests/mutation-vite-overlay.ts'));
});

// From 2026-11 to 2026-12-18 every elements run died in its initial test run:
// the sandbox built a hand-picked subset of the outputs the browser specs
// load (no locale packs, no animation scenes the browser config registers),
// Vite's overlay covered the page, and Stryker's 5-minute dry run limit cut
// the rest short.
test('the elements sandbox builds every output the browser specs load', async () => {
  const { readFile } = await import('node:fs/promises');
  const script = await readFile(
    new URL('../gates/build-mutation-elements.sh', import.meta.url),
    'utf8',
  );
  const steps = script.split('\n').filter((line) => line && !line.startsWith('#'));

  assert.ok(steps.includes('export KIMEN_MUTATION_SANDBOX=1'), 'generators keep committed outputs');
  for (const step of [
    'pnpm --filter @kimen/tokens build',
    'node packages/elements/scripts/generate-icons.mjs',
    'pnpm --filter @kimen/elements exec stencil build',
    'node packages/elements/scripts/generate-locales.mjs',
    'node packages/elements/scripts/write-loader.mjs',
    'pnpm --filter @kimen/animation build',
  ]) {
    assert.ok(steps.includes(step), `the sandbox build runs ${step}`);
  }
  assert.ok(
    !steps.includes('pnpm --filter @kimen/elements build'),
    'the package build regenerates committed sources by concatenating instrumented ones',
  );

  const config = await loadConfig('stryker.elements.config.mjs');
  assert.ok(config.dryRunTimeoutMinutes >= 30, 'the full browser dry run outlasts the default');
  assert.equal(config.ignoreStatic, true, 'a static mutant reruns every browser spec');
});

test('no node-mutation spec reaches a package dist, which the Stryker sandbox leaves out', async () => {
  // ignorePatterns keep packages/*/dist out of the sandbox. A spec that mocks
  // or imports a dist module fails the initial test run there, as
  // custom-story.spec.ts did on 2026-12-14, so the node config excludes it.
  const { readdir, readFile } = await import('node:fs/promises');
  const nodeConfig = await loadConfig('vitest.mutation.node.config.ts');
  const directory = new URL('../../packages/animation/tests/', import.meta.url);
  const specs = (await readdir(directory)).filter((name) => name.endsWith('.spec.ts'));
  const reachDist = [];
  for (const name of specs) {
    const source = await readFile(new URL(name, directory), 'utf8');
    if (/(?:vi\.mock\(|from |import\()\s*['"](?:\.\.\/)+dist\//u.test(source)) {
      reachDist.push(`packages/animation/tests/${name}`);
    }
  }

  assert.ok(reachDist.includes('packages/animation/tests/custom-story.spec.ts'));
  assert.deepEqual(
    reachDist.filter((path) => !nodeConfig.test.exclude.includes(path)),
    [],
    'exclude these specs in vitest.mutation.node.config.ts',
  );
  assert.ok(nodeConfig.test.exclude.includes('**/node_modules/**'));
});

test('@spec:018 S3 every tracked directory symlink stays out of both Stryker sandboxes', async () => {
  // Stryker copies tracked files into its sandbox with fs.copyFile, which
  // follows a symlink and fails on a directory (EISDIR on Linux, ENOTSUP on
  // macOS) before any mutant runs. The daily run broke this way once
  // .agents/skills gained links into plugins/kimen/skills.
  const { spawnSync } = await import('node:child_process');
  const { statSync } = await import('node:fs');
  const repositoryRoot = new URL('../../', import.meta.url);
  const listing = spawnSync('git', ['ls-files', '-s', '-z'], {
    cwd: repositoryRoot,
    encoding: 'utf8',
    // The full index now exceeds spawnSync's default output buffer.
    maxBuffer: 8 * 1024 * 1024,
  });
  if (listing.error) throw listing.error;
  assert.equal(listing.status, 0, listing.stderr);
  const directoryLinks = listing.stdout
    .split('\0')
    .filter((entry) => entry.startsWith('120000 '))
    .map((entry) => entry.slice(entry.indexOf('\t') + 1))
    .filter((path) => statSync(new URL(path, repositoryRoot)).isDirectory());
  assert.ok(directoryLinks.length > 0, 'the repository tracks directory symlinks');

  for (const configFile of ['stryker.node.config.mjs', 'stryker.elements.config.mjs']) {
    const { ignorePatterns } = await loadConfig(configFile);
    const uncovered = directoryLinks.filter(
      (path) =>
        !ignorePatterns.some((pattern) => {
          const prefix = pattern.replace(/^\//u, '');
          return path === prefix || path.startsWith(`${prefix}/`);
        }),
    );
    assert.deepEqual(uncovered, [], `${configFile} copies directory symlinks into its sandbox`);
  }
});
