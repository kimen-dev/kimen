// @spec:018-project-integrity-hardening#S6
// @spec:067-merge-friendly-checks
// @spec:068-component-discovery
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  chmod,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  realpath,
  rm,
  writeFile,
} from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, matchesGlob } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repositoryRoot = fileURLToPath(new URL('../../', import.meta.url));
const browserGate = join(repositoryRoot, 'scripts/gates/gates-browser.sh');
const browserConfig = join(repositoryRoot, 'packages/elements/vitest.browser.config.ts');
const elementsConfig = join(repositoryRoot, 'packages/elements/vitest.config.ts');
const nodeConfig = join(repositoryRoot, 'packages/elements/vitest.node.config.ts');
const suiteGate = join(repositoryRoot, 'scripts/gates/gates-suite.sh');
const temporaryRoot = await realpath(tmpdir());

test('the Next gate rejects an empty Node test file', async () => {
  const fixture = await mkdtemp(join(temporaryRoot, 'next-empty-tests-'));
  const path = join(fixture, 'next.browser.spec.mjs');
  const reporter = join(repositoryRoot, 'scripts/lib/required-node-browser-tests.mjs');
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const run = (...selection) =>
    spawnSync(
      process.execPath,
      [
        '--test',
        `--test-reporter=${reporter}`,
        '--test-reporter-destination=stderr',
        ...selection,
        './next.browser.spec.mjs',
      ],
      {
        cwd: fixture,
        encoding: 'utf8',
        env,
      },
    );
  try {
    const runner = await readFile(
      join(repositoryRoot, 'packages/react/scripts/test-next-browser.mjs'),
      'utf8',
    );
    assert.match(runner, /--test-reporter=/u);
    await writeFile(path, '');
    const empty = run();
    assert.equal(empty.status, 1, empty.stderr);
    assert.match(empty.stderr, /ran zero tests/u);
    await writeFile(path, "import { test } from 'node:test';\ntest('SSR scenario', () => {});\n");
    const executed = run();
    assert.equal(executed.status, 0, executed.stderr);
    assert.equal(run('--test-name-pattern=missing title').status, 1);
    await writeFile(
      path,
      "import { test } from 'node:test';\ntest('SSR scenario', () => {});\ntest.skip('compiled matrix', () => {});\n",
    );
    assert.match(run().stderr, /compiled matrix/u);
    assert.equal(run().status, 1);
  } finally {
    await rm(fixture, { recursive: true, force: true });
  }
});

const executableScript = [
  'import { chromium, firefox, webkit } from',
  "  './packages/elements/node_modules/playwright/index.mjs';",
  'const engines = { chromium, firefox, webkit };',
  'process.stdout.write(engines[process.argv[1]].executablePath());',
].join('\n');

function executablePath(engine, browsersPath) {
  const result = spawnSync(
    process.execPath,
    ['--input-type=module', '--eval', executableScript, engine],
    {
      cwd: repositoryRoot,
      encoding: 'utf8',
      env: { ...process.env, PLAYWRIGHT_BROWSERS_PATH: browsersPath },
    },
  );
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

async function browserFixture(t, { preparedEngine } = {}) {
  const root = await mkdtemp(join(temporaryRoot, 'kimen-browser-gate-'));
  const bin = join(root, 'bin');
  const browsers = join(root, 'browsers');
  const cacheRoot = join(root, 'cache');
  const commandLog = join(root, 'commands.log');
  const home = join(root, 'home');
  t.after(() => rm(root, { force: true, recursive: true }));
  await Promise.all([
    mkdir(bin, { recursive: true }),
    mkdir(browsers, { recursive: true }),
    mkdir(home, { recursive: true }),
  ]);

  const fakePnpm = join(bin, 'pnpm');
  await writeFile(
    fakePnpm,
    [
      '#!/usr/bin/env bash',
      'printf "%s|%s\\n" "${KIMEN_BROWSER_ENGINE:-unset}" "$*" >>"$KIMEN_TEST_COMMAND_LOG"',
      'if [[ "${KIMEN_TEST_FAIL_BOTH:-}" == 1 ]]; then',
      '  case "$*" in',
      '    *"@kimen/elements:test-browser"*) echo "Elements probe failed"; exit 21 ;;',
      '    *"@kimen/animation:test-browser"*) echo "Animation probe failed"; exit 22 ;;',
      '  esac',
      'fi',
      'if [[ "$*" == *"@kimen/mcp-server:test-browser"* ]]; then',
      '  [[ "$KIMEN_REQUIRE_ANIMATION_BROWSER" == 1 && "$KIMEN_SKIP_ANIMATION_BROWSER" == 0 ]] || exit 17',
      '  [[ -x "$KIMEN_CHROMIUM_PATH" && "$KIMEN_CHROMIUM_PATH" == "$PLAYWRIGHT_BROWSERS_PATH/"* ]] || exit 18',
      'fi',
      'exit 0',
      '',
    ].join('\n'),
  );
  await chmod(fakePnpm, 0o755);

  if (preparedEngine) {
    const executable = executablePath(preparedEngine, browsers);
    await mkdir(dirname(executable), { recursive: true });
    await writeFile(executable, '#!/usr/bin/env bash\nexit 0\n');
    await chmod(executable, 0o755);
  }

  return {
    browsers,
    cacheRoot,
    commandLog,
    environment: {
      HOME: home,
      KIMEN_CACHE_ROOT: cacheRoot,
      KIMEN_TEST_COMMAND_LOG: commandLog,
      PATH: `${bin}:${process.env.PATH}`,
      PLAYWRIGHT_BROWSERS_PATH: browsers,
    },
  };
}

function runBrowserGate(fixture, engine, environment = {}) {
  return spawnSync('bash', [browserGate, engine], {
    cwd: repositoryRoot,
    encoding: 'utf8',
    env: { ...fixture.environment, ...environment },
  });
}

async function readBrowserEvidence(fixture) {
  const directory = join(fixture.cacheRoot, 'worktrees');
  const namespaces = await readdir(directory);
  assert.equal(namespaces.length, 1);
  return readFile(join(directory, namespaces[0], 'gate-evidence/current-run.tsv'), 'utf8');
}

function loggedCommands(log) {
  return log
    .trim()
    .split('\n')
    .map((line) =>
      line
        .replace(/ --reporter=default --reporter=\S+$/u, '')
        .replace(' --exclude=**/ssr-*.browser.spec.ts', '')
        .replace(/ --$/u, ''),
    );
}

const diagnostic = (result) => `${result.stdout}\n${result.stderr}`;

function inspectVitestConfig(configPath, environment = {}) {
  const configUrl = pathToFileURL(configPath).href;
  const result = spawnSync(
    process.execPath,
    [
      '--input-type=module',
      '--eval',
      `const config = await (await import(${JSON.stringify(configUrl)})).default;
process.stdout.write(JSON.stringify({ cacheDir: config.cacheDir, name: config.test?.name, include: config.test?.include, exclude: config.test?.exclude }));`,
    ],
    {
      cwd: repositoryRoot,
      encoding: 'utf8',
      env: { ...process.env, ...environment },
    },
  );
  assert.equal(result.status, 0, diagnostic(result));
  return JSON.parse(result.stdout);
}

function inspectBrowserInstances(environment = {}) {
  const configUrl = pathToFileURL(browserConfig).href;
  const result = spawnSync(
    process.execPath,
    [
      '--input-type=module',
      '--eval',
      `const config = await (await import(${JSON.stringify(configUrl)})).default;
process.stdout.write(JSON.stringify(config.test?.browser?.instances ?? []));`,
    ],
    {
      cwd: repositoryRoot,
      encoding: 'utf8',
      env: { ...process.env, ...environment },
    },
  );
  assert.equal(result.status, 0, diagnostic(result));
  return JSON.parse(result.stdout);
}

test('S6 browser config accepts exactly one validated engine per invocation', async () => {
  const source = await readFile(browserConfig, 'utf8');

  assert.match(source, /KIMEN_BROWSER_ENGINE/);
  assert.match(source, /chromium.*firefox.*webkit/s);
  assert.match(source, /const launchOptions = browserLaunchOptions\(browser\)/u);
  assert.doesNotMatch(source, /KIMEN_BROWSER_MATRIX/);
});

test('S6 browser setups isolate shared input and page-level capability emulation', () => {
  const instances = inspectBrowserInstances({ KIMEN_BROWSER_ENGINE: 'chromium' });
  assert.deepEqual(
    instances.map(({ name }) => name),
    [
      'chromium-light',
      'chromium-dark',
      'chromium-reduced-motion',
      'chromium-pointer-capability',
      'chromium-lightbox-touch',
      'chromium-overlay-arrow-1',
      'chromium-overlay-arrow-1.25',
      'chromium-overlay-arrow-1.5',
      'chromium-overlay-arrow-2',
    ],
  );
  for (const instance of instances) {
    assert.equal(
      instance.fileParallelism,
      false,
      `${instance.name} shares one Playwright page, so its files must not compete for input`,
    );
  }

  const light = instances.find(({ name }) => name === 'chromium-light');
  const pointerCapability = instances.find(({ name }) => name === 'chromium-pointer-capability');
  assert.ok(light, 'missing ordinary light-browser setup');
  assert.ok(pointerCapability, 'missing isolated pointer-capability setup');
  const overlayArrowSpec = 'browser-tests/overlay-arrow-seam.browser.spec.ts';
  assert.ok(light.exclude?.includes(overlayArrowSpec));
  for (const instance of instances.filter(({ name }) =>
    name.startsWith('chromium-overlay-arrow-'),
  )) {
    assert.deepEqual(instance.include, [overlayArrowSpec]);
  }
  const inputDeviceSpecs = [
    'browser-tests/pointer-capability.browser.spec.ts',
    'src/components/ki-icon/ki-icon.browser.spec.ts',
    'src/components/ki-segment/ki-segment.browser.spec.ts',
    'browser-tests/touch-field-text.browser.spec.ts',
    'browser-tests/touch-size-field-text.browser.spec.ts',
    // A component's own `<tag>.pointer.browser.spec.ts` joins by name.
    'browser-tests/**/*.pointer.browser.spec.{ts,tsx}',
    'src/components/ki-*/**/*.pointer.browser.spec.{ts,tsx}',
  ];
  for (const spec of inputDeviceSpecs) {
    assert.ok(
      light.exclude?.includes(spec),
      `page-level pointer emulation in ${spec} must not contaminate ordinary hover contracts`,
    );
  }
  assert.deepEqual(pointerCapability.include, inputDeviceSpecs);
});

test('S1 component-local specs join the appropriate suite without a shared registration edit', () => {
  const environment = { KIMEN_BROWSER_ENGINE: 'chromium', KIMEN_RUN_VISUALS: '1' };
  const browser = inspectVitestConfig(browserConfig, environment);
  const unit = inspectVitestConfig(elementsConfig, environment);
  const instances = inspectBrowserInstances(environment);
  const matches = ({ include, exclude }, file) =>
    include?.some((pattern) => matchesGlob(file, pattern)) &&
    !exclude?.some((pattern) => matchesGlob(file, pattern));
  const suitesFor = (filename) => {
    const file = `src/components/ki-example/ki-example${filename}`;
    return [unit, ...instances.map((instance) => ({ include: browser.include, ...instance }))]
      .filter((suite) => matches(suite, file))
      .map((suite) => suite.name);
  };

  assert.deepEqual(suitesFor('.browser.spec.ts'), ['chromium-light']);
  assert.deepEqual(suitesFor('.visual.browser.spec.ts'), ['chromium-light']);
  assert.deepEqual(suitesFor('.visual.dark.browser.spec.ts'), ['chromium-dark']);
  assert.deepEqual(suitesFor('.motion.browser.spec.ts'), ['chromium-reduced-motion']);
  assert.deepEqual(suitesFor('.logic.spec.ts'), ['elements-unit']);
});

test('085 S10 checks real fragment navigation on every release engine', async () => {
  const source = await readFile(
    new URL(
      '../../packages/elements/src/components/ki-details/ki-details.browser.spec.ts',
      import.meta.url,
    ),
    'utf8',
  );
  const fragment =
    /it\('S10 reveals a closed native disclosure during fragment navigation'[\s\S]*?^\}\);/mu.exec(
      source,
    )?.[0];
  assert.ok(fragment, 'the component must exercise its real navigation');
  assert.match(fragment, /getByRole\('link'/u);
  assert.doesNotMatch(fragment, /markBrowserNotApplicable|server\.browser|\.skip/u);
  assert.match(source, /S10 native fragment navigation reveals a slotted answer/u);
});

test('085 S10 checks native text search separately from element fragment navigation', async () => {
  const [source, fixture, config, guide] = await Promise.all([
    readFile(
      join(
        repositoryRoot,
        'packages/elements/src/components/ki-details/ki-details.browser.spec.ts',
      ),
      'utf8',
    ),
    readFile(
      join(repositoryRoot, 'packages/elements/browser-tests/fixtures/details-text-search.html'),
      'utf8',
    ).catch((error) => {
      if (error.code === 'ENOENT') return '';
      throw error;
    }),
    readFile(browserConfig, 'utf8'),
    readFile(join(repositoryRoot, 'docs/releasing.md'), 'utf8'),
  ]);
  assert.match(source, /S10 reveals the matching \$kind answer during native text search/u);
  assert.match(fixture, /href="#:~:text=/u);
  assert.match(fixture, /answer\.setAttribute\('hidden', 'until-found'\)/u);
  assert.match(fixture, /addEventListener\('beforematch'/u);
  assert.match(fixture, /addEventListener\('ki-toggle'/u);
  assert.match(config, /verifyDetailsTextSearch: defineBrowserCommand/u);
  assert.match(guide, /085 S10.*Find/u);
});

test('235 S4 records the pinned trusted touch driver limit and a physical swipe on both devices', async () => {
  const fromElements = createRequire(join(repositoryRoot, 'packages/elements/package.json'));
  const fromPlaywright = createRequire(fromElements.resolve('playwright/package.json'));
  const core = dirname(fromPlaywright.resolve('playwright-core/package.json'));
  const types = await readFile(join(core, 'types/types.d.ts'), 'utf8');
  const touchscreen = /^export interface Touchscreen \{([\s\S]*?)^\}/mu.exec(types)?.[1];
  assert.ok(touchscreen);
  assert.deepEqual(
    [...touchscreen.matchAll(/^ {2}(\w+)\(/gmu)].map(([, method]) => method),
    ['tap'],
  );
  assert.match(types, /CDP sessions are only supported on Chromium-based browsers/u);

  const guide = await readFile(join(repositoryRoot, 'docs/releasing.md'), 'utf8');
  const checklist = guide
    .split(/^## /mu)
    .find((section) => section.startsWith('Founder’s device checklist\n'));
  assert.ok(checklist, 'missing device checklist');
  assert.match(checklist, /235 S4/u);
  assert.match(checklist, /Firefox on Android/u);
  assert.match(checklist, /Safari on iOS/u);
  assert.match(checklist, /one finger[\s\S]*Wide coastal view/u);
});

test('235 S4 registers trusted mouse and touch swipe outcomes in the browser suite', async () => {
  const lightbox = new URL('../../packages/elements/src/components/ki-lightbox/', import.meta.url);
  const [mouse, touch] = await Promise.all(
    ['ki-lightbox.browser.spec.ts', 'ki-lightbox.touch.browser.spec.ts'].map((file) =>
      readFile(new URL(file, lightbox), 'utf8'),
    ),
  );
  assert.match(mouse, /^it\('S4: a trusted mouse swipe[\s\S]*?browser\.pressAndReleasePointer/imu);
  assert.match(touch, /^it\('S4: a trusted touch swipe[\s\S]*?markBrowserNotApplicable/imu);
  assert.doesNotMatch(mouse, /emulateHoverCapability|swipeWithCoarsePointer/u);
  assert.doesNotMatch(touch, /navigator\.userAgent|emulateHoverCapability/u);
});

test('S6 WebKit schedules 123 S14 and 124 S17/S27 independently of palette repainting', async () => {
  const webkit = inspectBrowserInstances({ KIMEN_BROWSER_ENGINE: 'webkit' });
  assert.equal(
    webkit.some(({ exclude }) => exclude?.includes('browser-tests/forced-colors.browser.spec.ts')),
    false,
  );
  const elements = new URL('../../packages/elements/', import.meta.url);
  for (const [component, scenarios] of [
    ['ki-carousel', ['14']],
    ['ki-date-picker', ['17', '27']],
  ]) {
    const source = await readFile(
      new URL(`src/components/${component}/${component}.browser.spec.ts`, elements),
      'utf8',
    );
    assert.doesNotMatch(source, /browserCheckApplies\('forced-colors'\)/u);
    for (const id of scenarios) {
      assert.match(
        source,
        new RegExp(`it\\('S${id}[^\\n]+\\n[\\s\\S]*?requireForcedColorsQuery\\(`, 'u'),
      );
    }
  }
  const palette = await readFile(
    new URL('browser-tests/forced-colors.browser.spec.ts', elements),
    'utf8',
  );
  assert.match(palette, /\? 'forced-palette'\s*:\s*'forced-colors-query'/u);
  assert.match(palette, /markBrowserNotApplicable\(test, paletteUnavailable\)/u);
  const registry = JSON.parse(
    await readFile(new URL('browser-tests/browser-exclusions.json', elements), 'utf8'),
  );
  const paletteFile = 'packages/elements/browser-tests/forced-colors.browser.spec.ts';
  assert.ok(registry['forced-palette'].scenarios[paletteFile].length > 0);
  assert.deepEqual(
    registry['forced-colors-query'].scenarios[paletteFile],
    registry['forced-palette'].scenarios[paletteFile],
  );
  const queryOnlyFiles = [
    'packages/elements/src/components/ki-carousel/ki-carousel.browser.spec.ts',
    'packages/elements/src/components/ki-date-picker/ki-date-picker.browser.spec.ts',
  ];
  for (const [file, ids] of [
    [queryOnlyFiles[0], ['14']],
    [queryOnlyFiles[1], ['17', '27']],
  ]) {
    for (const id of ids) {
      const covered = (rule) =>
        registry[rule].scenarios[file]?.some((name) => name.startsWith(`S${id} `));
      assert.ok(covered('forced-colors-query'));
      assert.ok(!covered('forced-palette'));
    }
  }
});

test('S6 pointer projects run each engine’s supported pointer assertions', () => {
  for (const engine of ['chromium', 'firefox', 'webkit']) {
    const instances = inspectBrowserInstances({ KIMEN_BROWSER_ENGINE: engine });
    const pointer = instances.find(({ name }) => name === `${engine}-pointer-capability`);
    assert.ok(pointer.include.includes('browser-tests/pointer-capability.browser.spec.ts'));
    assert.ok(pointer.include.includes('src/components/ki-icon/ki-icon.browser.spec.ts'));
    assert.equal(
      pointer.include.some((pattern) => pattern.includes('*.pointer')),
      engine === 'chromium',
    );
  }
});

test('AI label S15 keeps its registered hover scenario when the device has no hover', async () => {
  const source = await readFile(
    join(
      repositoryRoot,
      'packages/elements/src/components/ki-ai-label/ki-ai-label.browser.spec.ts',
    ),
    'utf8',
  );
  assert.match(
    source,
    /^it\('S15 paints the same hover layer as the filled secondary button'[\s\S]*?markBrowserNotApplicable\(test, 'requires-hover'\)/mu,
  );
});

test('S6 local non-Linux visual specs are counted and CI or opt-in preserves them', async () => {
  const configUrl = pathToFileURL(browserConfig).href;
  const specEntries = await Promise.all(
    ['browser-tests', 'src/components'].map((directory) =>
      readdir(join(repositoryRoot, 'packages/elements', directory), {
        recursive: true,
        withFileTypes: true,
      }),
    ),
  );
  const visualSpecNames = specEntries
    .flat()
    .filter((entry) => entry.isFile() && /\.visual\..*browser\.spec\.tsx?$/u.test(entry.name));
  assert.ok(visualSpecNames.length > 0);

  for (const [platform, ci, override, skipped] of [
    ['darwin', '', '', true],
    ['darwin', 'true', '', false],
    ['darwin', '', '1', false],
    ['linux', '', '', false],
  ]) {
    const result = spawnSync(
      process.execPath,
      [
        '--input-type=module',
        '--eval',
        `
      await import('./packages/elements/node_modules/vitest/dist/config.js');
      await import('./packages/elements/node_modules/@vitest/browser-playwright/dist/index.js');
      Object.defineProperty(process, 'platform', { value: ${JSON.stringify(platform)} });
      const { default: config } = await import(${JSON.stringify(configUrl)});
      process.stdout.write(JSON.stringify(config.test.browser.instances));
    `,
      ],
      {
        cwd: repositoryRoot,
        encoding: 'utf8',
        env: { ...process.env, CI: ci, KIMEN_RUN_VISUALS: override },
      },
    );
    assert.equal(result.status, 0, diagnostic(result));
    const instances = JSON.parse(result.stdout);
    for (const instance of instances.slice(0, 3)) {
      assert.equal(
        instance.exclude?.some((pattern) => pattern.includes('.visual.')) ?? false,
        skipped,
      );
    }
    if (skipped) {
      assert.match(
        result.stderr,
        new RegExp(`visual specs run only on Linux: ${visualSpecNames.length} skipped`, 'u'),
      );
      assert.match(result.stderr, /KIMEN_RUN_VISUALS=1/u);
    } else {
      assert.doesNotMatch(result.stderr, /visual specs run only on Linux/u);
    }
  }
});

test('S6 Vitest configs isolate writable caches by suite and browser engine', () => {
  const cacheRoot = join(temporaryRoot, 'kimen-vitest-cache-contract');
  const commonEnvironment = {
    KIMEN_CACHE_ROOT: cacheRoot,
    KIMEN_WORKTREE_CACHE_ROOT: undefined,
  };
  const unit = inspectVitestConfig(elementsConfig, commonEnvironment);
  const node = inspectVitestConfig(nodeConfig, commonEnvironment);
  const chromium = inspectVitestConfig(browserConfig, {
    ...commonEnvironment,
    KIMEN_BROWSER_ENGINE: 'chromium',
  });
  const firefox = inspectVitestConfig(browserConfig, {
    ...commonEnvironment,
    KIMEN_BROWSER_ENGINE: 'firefox',
  });

  const cache = ({ cacheDir, name }) => ({ cacheDir, name });
  assert.deepEqual(cache(unit), {
    cacheDir: join(cacheRoot, 'vite/elements-unit'),
    name: 'elements-unit',
  });
  assert.deepEqual(cache(node), {
    cacheDir: join(cacheRoot, 'vite/elements-node'),
    name: 'elements-node',
  });
  assert.deepEqual(cache(chromium), {
    cacheDir: join(cacheRoot, 'vite/elements-browser-chromium'),
    name: 'elements-browser-chromium',
  });
  assert.deepEqual(cache(firefox), {
    cacheDir: join(cacheRoot, 'vite/elements-browser-firefox'),
    name: 'elements-browser-firefox',
  });
  const worktreeRoot = join(cacheRoot, 'worktree');
  for (const [config, expected] of [
    [elementsConfig, 'elements-unit'],
    [nodeConfig, 'elements-node'],
    [browserConfig, 'elements-browser-chromium'],
  ]) {
    const observed = inspectVitestConfig(config, {
      KIMEN_CACHE_ROOT: cacheRoot,
      KIMEN_WORKTREE_CACHE_ROOT: worktreeRoot,
      KIMEN_BROWSER_ENGINE: 'chromium',
    });
    assert.equal(observed.cacheDir, join(worktreeRoot, 'vite', expected));
  }
});

test('S6 browser gate rejects an engine outside the supported matrix', async (t) => {
  const fixture = await browserFixture(t);
  const result = runBrowserGate(fixture, 'safari');

  assert.notEqual(result.status, 0);
  assert.match(diagnostic(result), /engine.*chromium.*firefox.*webkit/i);
});

test('S6 browser gate fails clearly when its isolated exact binary is absent', async (t) => {
  const fixture = await browserFixture(t);
  const result = runBrowserGate(fixture, 'webkit');
  const commands = await readFile(fixture.commandLog, 'utf8');

  assert.notEqual(result.status, 0);
  assert.match(diagnostic(result), /missing prepared webkit executable/i);
  assert.match(diagnostic(result), /PLAYWRIGHT_BROWSERS_PATH/);
  assert.match(commands, /exec tsc -p packages\/elements\/scripts\/tsconfig\.json/);
  assert.doesNotMatch(commands, /exec nx .*test-browser/);
});

test('S6 browser gate typechecks then runs only the requested prepared engine', async (t) => {
  const fixture = await browserFixture(t, { preparedEngine: 'firefox' });
  const result = runBrowserGate(fixture, 'firefox');
  const commands = loggedCommands(await readFile(fixture.commandLog, 'utf8'));
  const evidence = await readBrowserEvidence(fixture);

  assert.equal(result.status, 0, diagnostic(result));
  assert.deepEqual(commands, [
    'firefox|exec tsc -p packages/elements/scripts/tsconfig.json --noEmit --pretty false',
    'firefox|exec nx run @kimen/elements:test-browser --skipNxCache',
    'firefox|exec nx run @kimen/elements:test-browser --skipNxCache -- --project=firefox-light ssr-',
    'firefox|exec nx run @kimen/react:test-next-browser --skipNxCache',
    'firefox|exec nx run @kimen/animation:test-browser --skipNxCache',
  ]);
  assert.match(evidence, /^browser\tconfig-typecheck\tgreen$/m);
  assert.match(evidence, /^browser\ttest-browser:firefox\tgreen$/m);
});

// CI splits the browser gate across parallel jobs. Every shard typechecks the
// configs and resolves its engine; the elements suite runs its share of the
// files; the smaller Chromium-only suites run once, in the last shard. Unset,
// the gate is the whole suite in one invocation, as before.
test('S6 browser gate runs one shard of the elements suite when asked', async (t) => {
  const fixture = await browserFixture(t, { preparedEngine: 'chromium' });
  const first = runBrowserGate(fixture, 'chromium', { KIMEN_BROWSER_SHARD: '1/2' });
  const commands = loggedCommands(await readFile(fixture.commandLog, 'utf8'));
  const evidence = await readBrowserEvidence(fixture);

  assert.equal(first.status, 0, diagnostic(first));
  assert.deepEqual(commands, [
    'chromium|exec tsc -p packages/elements/scripts/tsconfig.json --noEmit --pretty false',
    'chromium|exec nx run @kimen/elements:test-browser --skipNxCache -- --shard=1/2',
  ]);
  assert.match(evidence, /^browser\ttest-browser:chromium:1\/2\tgreen$/m);
});

test('S6 the last browser shard also runs the Chromium-only suites, once', async (t) => {
  const fixture = await browserFixture(t, { preparedEngine: 'chromium' });
  const last = runBrowserGate(fixture, 'chromium', { KIMEN_BROWSER_SHARD: '2/2' });
  const commands = loggedCommands(await readFile(fixture.commandLog, 'utf8'));

  assert.equal(last.status, 0, diagnostic(last));
  assert.deepEqual(commands, [
    'chromium|exec tsc -p packages/elements/scripts/tsconfig.json --noEmit --pretty false',
    'chromium|exec nx run @kimen/elements:test-browser --skipNxCache -- --shard=2/2',
    'chromium|exec nx run @kimen/elements:test-browser --skipNxCache -- --project=chromium-light ssr-',
    'chromium|exec nx run @kimen/react:test-next-browser --skipNxCache',
    'chromium|exec node scripts/gates/run-consumer-browser-fixtures.mjs',
    'chromium|exec nx run-many -t test-browser-wrapper --skipNxCache',
    'chromium|exec nx run @kimen/animation:test-browser --skipNxCache',
    'chromium|exec nx run @kimen/catalog:test-browser --skipNxCache',
    'chromium|exec nx run @kimen/adapter-mcp-apps:test-browser --skipNxCache',
    'chromium|exec nx run @kimen/mcp-server:test-browser --skipNxCache --parallel=1',
  ]);
});

test('S6 browser gate rejects a shard that names no part of the suite', async (t) => {
  for (const shard of ['0/2', '3/2', '2', '1/0', 'a/b', '1/2 ', '-1/2']) {
    const fixture = await browserFixture(t, { preparedEngine: 'chromium' });
    const result = runBrowserGate(fixture, 'chromium', { KIMEN_BROWSER_SHARD: shard });

    assert.notEqual(result.status, 0, `${JSON.stringify(shard)} was accepted`);
    assert.match(diagnostic(result), /KIMEN_BROWSER_SHARD/);
    await assert.rejects(readFile(fixture.commandLog, 'utf8'), /ENOENT/u);
  }
});

test('S6 local suite is exactly reusable core plus explicit Chromium', async () => {
  const source = await readFile(suiteGate, 'utf8');

  assert.match(source, /run_gate core bash scripts\/gates\/gates-core\.sh/);
  assert.match(source, /run_gate test-browser bash scripts\/gates\/gates-browser\.sh chromium/);
  assert.doesNotMatch(source, /KIMEN_BROWSER_MATRIX/);
});

// The affected scope (scripts/gates/select-affected.mjs). A suite runs when
// the project that owns it is affected; CI asks the gate for each shard's
// suites first (--plan) and prepares a browser only when there are some.
function planBrowserGate(fixture, environment = {}) {
  const result = spawnSync('bash', [browserGate, 'chromium', '--plan'], {
    cwd: repositoryRoot,
    encoding: 'utf8',
    env: { ...fixture.environment, ...environment },
  });
  assert.equal(result.status, 0, diagnostic(result));
  return result.stdout;
}

test('S6 every suite is planned for every shard of the complete gate', async (t) => {
  const fixture = await browserFixture(t);

  assert.equal(
    planBrowserGate(fixture),
    'suites=elements,animation,next-ssr,wrappers,catalog,adapter-mcp-apps,mcp-server\n',
  );
  for (const shard of ['1/4', '2/4', '3/4']) {
    assert.equal(planBrowserGate(fixture, { KIMEN_BROWSER_SHARD: shard }), 'suites=elements\n');
  }
  assert.equal(
    planBrowserGate(fixture, { KIMEN_BROWSER_SHARD: '4/4' }),
    'suites=elements,animation,next-ssr,wrappers,catalog,adapter-mcp-apps,mcp-server\n',
  );
  await assert.rejects(readFile(fixture.commandLog, 'utf8'), /ENOENT/u);
});

test('S6 the affected scope plans only the suites of affected projects', async (t) => {
  const fixture = await browserFixture(t);
  const plan = (projects, shard) =>
    planBrowserGate(fixture, {
      KIMEN_GATE_SCOPE: 'affected',
      KIMEN_AFFECTED_PROJECTS: projects,
      KIMEN_BROWSER_SHARD: shard,
    });

  // Documentation, a plugin, the static site, one server manifest.
  for (const shard of ['1/4', '4/4']) {
    assert.equal(plan('', shard), 'suites=\n');
    assert.equal(
      plan('@kimen/mcp-server,@kimen/docs', shard),
      shard === '4/4' ? 'suites=mcp-server\n' : 'suites=\n',
    );
  }
  // Catalog and A2UI changes use one harness. Run it once in the last shard.
  for (const projects of [
    '@kimen/catalog',
    '@kimen/adapter-a2ui',
    '@kimen/catalog,@kimen/adapter-a2ui',
  ]) {
    assert.equal(plan(projects, '1/4'), 'suites=\n');
    assert.equal(plan(projects, '4/4'), 'suites=catalog\n');
  }
  // A component or a token: elements and everything that depends on it.
  const elements = '@kimen/elements,@kimen/react,@kimen/vue,@kimen/adapter-mcp-apps';
  assert.equal(plan(elements, '2/4'), 'suites=elements\n');
  assert.equal(plan(elements, '4/4'), 'suites=elements,next-ssr,wrappers,adapter-mcp-apps\n');
  // A wrapper alone.
  assert.equal(plan('@kimen/vue', '4/4'), 'suites=wrappers\n');
});

test('S6: a fixture-only change selects the Next smoke on the final shard', async (t) => {
  const fixture = await browserFixture(t);
  const affected = {
    KIMEN_GATE_SCOPE: 'affected',
    KIMEN_AFFECTED_PROJECTS: '@kimen/next-browser-fixture',
  };
  assert.equal(planBrowserGate(fixture, { ...affected, KIMEN_BROWSER_SHARD: '1/2' }), 'suites=\n');
  assert.equal(
    planBrowserGate(fixture, { ...affected, KIMEN_BROWSER_SHARD: '2/2' }),
    'suites=next-ssr\n',
  );
});

test('S6 an affected shard with no suite passes without touching a browser', async (t) => {
  const fixture = await browserFixture(t);
  const result = runBrowserGate(fixture, 'chromium', {
    KIMEN_GATE_SCOPE: 'affected',
    KIMEN_AFFECTED_PROJECTS: '@kimen/docs',
    KIMEN_BROWSER_SHARD: '4/4',
  });
  const evidence = await readBrowserEvidence(fixture);

  assert.equal(result.status, 0, diagnostic(result));
  assert.match(result.stdout, /no browser suite is affected/u);
  await assert.rejects(readFile(fixture.commandLog, 'utf8'), /ENOENT/u);
  // Nothing ran, so nothing is green: the run records no browser evidence.
  assert.equal(evidence, '');
});

test('S6 an affected last shard runs exactly the suites of affected projects', async (t) => {
  const fixture = await browserFixture(t, { preparedEngine: 'chromium' });
  const result = runBrowserGate(fixture, 'chromium', {
    KIMEN_GATE_SCOPE: 'affected',
    KIMEN_AFFECTED_PROJECTS: '@kimen/catalog,@kimen/vue',
    KIMEN_BROWSER_SHARD: '4/4',
  });
  const commands = loggedCommands(await readFile(fixture.commandLog, 'utf8'));
  const evidence = await readBrowserEvidence(fixture);

  assert.equal(result.status, 0, diagnostic(result));
  assert.deepEqual(commands, [
    'chromium|exec tsc -p packages/elements/scripts/tsconfig.json --noEmit --pretty false',
    'chromium|exec nx run-many -t test-browser-wrapper --skipNxCache --projects=@kimen/vue',
    'chromium|exec nx run @kimen/catalog:test-browser --skipNxCache',
  ]);
  assert.match(evidence, /^browser\ttest-browser:chromium:4\/4\tskipped$/m);
  assert.match(evidence, /^browser\ttest-browser-catalog:chromium\tgreen$/m);
});

test('S6 the affected scope needs its project list and a known scope name', async (t) => {
  const fixture = await browserFixture(t);
  for (const environment of [
    { KIMEN_GATE_SCOPE: 'affected' },
    { KIMEN_GATE_SCOPE: 'partial', KIMEN_AFFECTED_PROJECTS: '' },
  ]) {
    const result = spawnSync('bash', [browserGate, 'chromium', '--plan'], {
      cwd: repositoryRoot,
      encoding: 'utf8',
      env: { ...fixture.environment, ...environment },
    });
    assert.notEqual(result.status, 0, JSON.stringify(environment));
    assert.match(diagnostic(result), /KIMEN_AFFECTED_PROJECTS|KIMEN_GATE_SCOPE/u);
  }
});

// The gate names the projects that own browser suites; a new browser target
// anywhere in the workspace must be added to it, or the affected scope would
// never run it.
test('S6 every workspace browser target belongs to a suite the gate runs', async () => {
  const gate = await readFile(browserGate, 'utf8');
  const owners = new Set();
  for (const directory of ['packages', 'tools']) {
    for (const entry of await readdir(join(repositoryRoot, directory), { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      let manifest;
      try {
        manifest = JSON.parse(
          await readFile(join(repositoryRoot, directory, entry.name, 'package.json'), 'utf8'),
        );
      } catch {
        continue;
      }
      const targets = [
        ...Object.keys(manifest.scripts ?? {}),
        ...Object.keys(manifest.nx?.targets ?? {}),
      ];
      if (targets.some((target) => /^test-browser(?:-wrapper)?$/u.test(target))) {
        owners.add(manifest.name);
      }
    }
  }
  assert.deepEqual([...owners].sort(), [
    '@kimen/adapter-mcp-apps',
    '@kimen/animation',
    '@kimen/catalog',
    '@kimen/elements',
    '@kimen/mcp-server',
    '@kimen/react',
    '@kimen/vue',
  ]);
  assert.match(gate, /^WRAPPER_PROJECTS=\(@kimen\/react @kimen\/vue\)$/mu);
  for (const owner of [
    '@kimen/elements',
    '@kimen/catalog',
    '@kimen/adapter-mcp-apps',
    '@kimen/mcp-server',
  ]) {
    assert.match(gate, new RegExp(`^ *affected ${owner} && SUITES\\+=`, 'mu'), owner);
  }
});

test('Animation is selected once for a token-only change on each engine', () => {
  for (const engine of ['chromium', 'firefox', 'webkit']) {
    for (const [shard, suites] of [
      ['1/2', ''],
      ['2/2', 'animation'],
    ]) {
      const result = spawnSync('bash', [browserGate, engine, '--plan'], {
        cwd: repositoryRoot,
        encoding: 'utf8',
        env: {
          ...process.env,
          KIMEN_GATE_SCOPE: 'affected',
          KIMEN_BROWSER_SHARD: shard,
          KIMEN_AFFECTED_PROJECTS: '@kimen/tokens',
        },
      });
      assert.equal(result.status, 0, diagnostic(result));
      assert.equal(result.stdout, `suites=${suites}\n`);
    }
  }
});

test('the MCP browser suite runs in required mode with the exact prepared Chromium', async (t) => {
  const fixture = await browserFixture(t, { preparedEngine: 'chromium' });
  const result = runBrowserGate(fixture, 'chromium', {
    KIMEN_GATE_SCOPE: 'affected',
    KIMEN_AFFECTED_PROJECTS: '@kimen/mcp-server',
    KIMEN_SKIP_ANIMATION_BROWSER: '1',
  });
  assert.equal(result.status, 0, diagnostic(result));
  assert.match(
    await readBrowserEvidence(fixture),
    /^browser\ttest-browser-mcp-server:chromium\tgreen$/m,
  );
  const commands = loggedCommands(await readFile(fixture.commandLog, 'utf8'));
  assert.equal(
    commands.at(-1),
    'chromium|exec nx run @kimen/mcp-server:test-browser --skipNxCache --parallel=1',
  );
  assert.equal(commands.length, 2);
});

test('S6 an audit records independent Elements and Animation browser failures', async (t) => {
  const fixture = await browserFixture(t, { preparedEngine: 'firefox' });
  const result = runBrowserGate(fixture, 'firefox', {
    KIMEN_RELEASE_AUDIT: '1',
    KIMEN_TEST_FAIL_BOTH: '1',
  });
  assert.equal(result.status, 1, diagnostic(result));
  assert.match(result.stdout, /Elements probe failed[\s\S]*Animation probe failed/u);
  const evidence = await readBrowserEvidence(fixture);
  assert.match(evidence, /^browser\ttest-browser:firefox\tred$/mu);
  assert.match(evidence, /^browser\ttest-browser-animation:firefox\tred$/mu);
});

test('S6 MCP export belongs to the Chromium target even when Core inherits an opt-in', async () => {
  const packageRoot = join(repositoryRoot, 'packages/mcp-server');
  const specs = ['tests/animation-browser.spec.ts', 'tests/consumer-view.browser.spec.ts'];
  const environment = {
    KIMEN_REQUIRE_ANIMATION_BROWSER: '1',
    KIMEN_SKIP_ANIMATION_BROWSER: '0',
  };
  const unit = inspectVitestConfig(join(packageRoot, 'vitest.config.ts'), environment);
  const discovers = ({ include, exclude }, file) =>
    include.some((pattern) => matchesGlob(file, pattern)) &&
    !exclude?.some((pattern) => matchesGlob(file, pattern));

  assert.ok(discovers(unit, 'tests/animation-tools.spec.ts'), 'Core keeps browser-free tool tests');
  for (const spec of specs) {
    assert.equal(discovers(unit, spec), false, `Core must never collect ${spec}`);
  }

  const manifest = JSON.parse(await readFile(join(packageRoot, 'package.json'), 'utf8'));
  assert.equal(manifest.scripts.test, 'vitest run');
  assert.equal(manifest.scripts['test-browser'], 'vitest run --config vitest.browser.config.ts');
  const browser = inspectVitestConfig(join(packageRoot, 'vitest.browser.config.ts'), environment);
  assert.deepEqual(browser.include, specs);
  for (const spec of specs) assert.ok(discovers(browser, spec));
});

test('Message keeps the no-hover assertion registered when hover is available', async () => {
  const source = await readFile(
    new URL(
      '../../packages/elements/src/components/ki-message/ki-message.actions.browser.spec.ts',
      import.meta.url,
    ),
    'utf8',
  );
  assert.match(
    source,
    /^it\('keeps both reply toolbars visible on a device without hover'[\s\S]*?markBrowserNotApplicable/mu,
  );
  assert.doesNotMatch(source, /^if \(matchMedia\('\(hover: none\)'\)\.matches\)/mu);
});

test('Time Slot Picker registers its hover overlay assertion on every pointer', async () => {
  const source = await readFile(
    new URL(
      '../../packages/elements/src/components/ki-time-slot-picker/ki-time-slot-picker.browser.spec.ts',
      import.meta.url,
    ),
    'utf8',
  );
  assert.match(
    source,
    /^it\('keeps the selected slot surface under its hover overlay'[\s\S]*?markBrowserNotApplicable/mu,
  );
  assert.doesNotMatch(source, /^if \(matchMedia\('\(hover: hover\)'\)\.matches\)/mu);
});

test('235 S4 points the device checklist at the Open Gallery story with its actual labels', async () => {
  const lightbox = new URL('../../packages/elements/src/components/ki-lightbox/', import.meta.url);
  const [guide, story, gallery] = await Promise.all([
    readFile(join(repositoryRoot, 'docs/releasing.md'), 'utf8'),
    readFile(new URL('ki-lightbox.stories.tsx', lightbox), 'utf8'),
    readFile(new URL('gallery.ts', lightbox), 'utf8'),
  ]);
  assert.match(
    guide,
    /\[Open Gallery\]\(https:\/\/kimen\.dev\/storybook\/iframe\.html\?id=elements-ki-lightbox--open-gallery\)/u,
  );
  const labels = [...gallery.matchAll(/alt: '([^']+)'/gu)].map(([, label]) => label);
  assert.equal(labels.length, 3);
  assert.match(story, /OpenGallery: Story = \{ render: \(\) => viewer\(true, swipeImages\) \}/u);
  const checklist = guide.split('## Founder’s device checklist')[1].split('For Details')[0];
  for (const label of labels) assert.ok(checklist.includes(label));
  assert.ok(checklist.includes('`2 of 3`'));
});

test('085 S10 searches ordinary and until-found answers in separate collapsed runs', async () => {
  const [fixture, spec, config] = await Promise.all([
    readFile(
      join(repositoryRoot, 'packages/elements/browser-tests/fixtures/details-text-search.html'),
      'utf8',
    ),
    readFile(
      join(
        repositoryRoot,
        'packages/elements/src/components/ki-details/ki-details.browser.spec.ts',
      ),
      'utf8',
    ),
    readFile(browserConfig, 'utf8'),
  ]);
  assert.match(fixture, /<p>Guests inherit workspace permissions<\/p>/u);
  assert.match(fixture, /searchParams\.get\('answer'\) === 'marked'/u);
  assert.match(fixture, /answer\.setAttribute\('hidden', 'until-found'\)/u);
  assert.match(spec, /kind: 'ordinary', hidden: null, beforematch: \[\]/u);
  assert.match(spec, /kind: 'marked', hidden: 'until-found', beforematch: \[true\]/u);
  assert.match(spec, /verifyDetailsTextSearch\(kind\)/u);
  assert.match(spec, /toggles: \[true\],\s+open: true,\s+reflected: true/u);
  assert.match(config, /kind === 'marked' && !capability\.beforematch/u);
});

test('235 S4 checks one change against a shared three-image gallery', async () => {
  const lightbox = new URL('../../packages/elements/src/components/ki-lightbox/', import.meta.url);
  const [gallery, spec, story] = await Promise.all(
    [
      'gallery.ts',
      '../../../browser-tests/ki-lightbox-swipe.fixture.ts',
      'ki-lightbox.stories.tsx',
    ].map((file) => readFile(new URL(file, lightbox), 'utf8')),
  );
  const swipeImages = /export const swipeImages = \[([\s\S]*?)\] as const/u.exec(gallery);
  assert.ok(swipeImages);
  assert.equal([...swipeImages[1].matchAll(/alt:/gu)].length, 3);
  assert.match(story, /OpenGallery[\s\S]*swipeImages/u);
  assert.match(spec, /addEventListener\('ki-image-change'/u);
  assert.match(spec, /expect\(changes\)\.toEqual\(\[1\]\)/u);
  assert.match(spec, /2 of 3/u);
});

test('235 S4 isolates the trusted touch case from the ordinary light page in each engine', () => {
  const touchPath = 'src/components/ki-lightbox/ki-lightbox.touch.browser.spec.ts';
  for (const engine of ['chromium', 'firefox', 'webkit']) {
    const instances = inspectBrowserInstances({ KIMEN_BROWSER_ENGINE: engine });
    const isolated = instances.find(({ name }) => name === `${engine}-lightbox-touch`);
    assert.deepEqual(isolated?.include, [touchPath]);
    const ordinary = instances.find(({ name }) => name === `${engine}-light`);
    assert.ok(ordinary?.exclude.includes(touchPath));
  }
});

test('S14 the last shard requires a separate SSR run and verifies discovery', async (t) => {
  const fixture = await browserFixture(t, { preparedEngine: 'chromium' });
  const result = runBrowserGate(fixture, 'chromium', { KIMEN_BROWSER_SHARD: '2/2' });
  assert.equal(result.status, 0, diagnostic(result));
  assert.match(await readBrowserEvidence(fixture), /browser\ttest-browser-ssr:chromium\tgreen/u);
  const commands = await readFile(fixture.commandLog, 'utf8');
  assert.match(commands, /--project=chromium-light ssr-.*--reporter=.*required-browser-tests/u);
});

test('S14 a green runner without executed acceptance tests fails discovery', async () => {
  const { default: Reporter, verifyBrowserDiscovery } = await import(
    '../lib/required-browser-tests.mjs'
  );
  const spec = (file, results) => ({
    id: file,
    relativeModuleId: `browser-tests/${file}.browser.spec.ts`,
    children: {
      allTests: () =>
        results.map(([name, state]) => ({ id: name, name, result: () => ({ state }) })),
    },
  });
  const badge = spec('ssr-badge', [['badge pilot', 'passed']]);
  const styles = spec('ssr-slot-styles', [['projection styles', 'passed']]);
  const forms = spec('ssr-forms', [['native form ownership', 'passed']]);
  const cases = ['disabled form', 'delayed form', 'normal form', 'open dialog', 'date invoker'];
  const upgrade = spec(
    'ssr-upgrade',
    cases.map((name) => [name, 'passed']),
  );
  const complete = [badge, upgrade, forms, styles];
  const reporter = new Reporter();
  reporter.onTestRunStart([]);
  for (const module of complete) reporter.onTestModuleCollected(module);
  const verify = (modules) => verifyBrowserDiscovery(modules, true, [], reporter.registrations);
  assert.match(verifyBrowserDiscovery([]), /ran zero tests/u);
  assert.match(verify([badge, forms, styles]), /ssr-upgrade/u);
  assert.equal(verify(complete), undefined);
  for (const name of cases) {
    const skipped = spec(
      'ssr-upgrade',
      cases.map((title) => [title, title === name ? 'skipped' : 'passed']),
    );
    const missing = spec(
      'ssr-upgrade',
      cases.filter((title) => title !== name).map((title) => [title, 'passed']),
    );
    assert.ok(verify([badge, skipped, forms, styles])?.includes(name));
    assert.ok(verify([badge, missing, forms, styles])?.includes(name));
  }
  assert.match(
    verifyBrowserDiscovery(complete, true, [], new Map()),
    /registered zero SSR scenarios/u,
  );
});

test('a browser file must finish the scenarios it registered for execution', async () => {
  const { verifyBrowserDiscovery } = await import('../lib/required-browser-tests.mjs');
  const project = {};
  const run = { name: 'performed', options: { mode: 'run' }, result: () => ({ state: 'passed' }) };
  const lost = {
    name: 'never reached',
    options: { mode: 'run' },
    result: () => ({ state: 'pending' }),
  };
  const module = {
    project,
    moduleId: '/browser-tests/controls.ts',
    relativeModuleId: 'browser-tests/controls.ts',
    children: { allTests: () => [run, lost] },
  };
  assert.match(verifyBrowserDiscovery([module]), /never reached/u);
  assert.match(
    verifyBrowserDiscovery([module, { ...module, children: { allTests: () => [] } }]),
    /registered zero tests/u,
  );
  const missing = { project, moduleId: '/browser-tests/missing.ts' };
  assert.match(verifyBrowserDiscovery([module], false, [missing]), /missing\.ts/u);
  const capabilitySkip = {
    ...lost,
    options: { mode: 'skip' },
    result: () => ({ state: 'skipped' }),
  };
  assert.equal(
    verifyBrowserDiscovery([{ ...module, children: { allTests: () => [run, capabilitySkip] } }]),
    undefined,
  );
  const only = (test) => [{ ...module, children: { allTests: () => [test] } }];
  assert.match(verifyBrowserDiscovery(only(capabilitySkip)), /project ran zero tests/u);
  const declaredExclusion = {
    ...capabilitySkip,
    options: { mode: 'run' },
    attempts: () => [{}],
  };
  assert.equal(verifyBrowserDiscovery(only(declaredExclusion)), undefined);
});

test('S18 the Next smoke launches Chromium with the same full executable preflight validates', async () => {
  const next = await readFile(
    join(repositoryRoot, 'packages/react/tests/next.browser.spec.mjs'),
    'utf8',
  );
  assert.match(next, /engine\.launch\(browserLaunchOptions\(engineName\)\)/u);
  const { browserLaunchOptions } = await import('../lib/elements-playwright.mjs');
  const executable = '/prepared/chromium';
  const launch = async (options) => {
    if (options?.channel !== 'chromium') throw new Error('Chromium Headless Shell is absent');
    return executable;
  };
  assert.equal(await launch(browserLaunchOptions('chromium')), executable);
  assert.equal(browserLaunchOptions('firefox'), undefined);
  assert.equal(browserLaunchOptions('webkit'), undefined);
});

test('235 S4 dispatches a swipe from a fresh page without hover setup', async () => {
  const { default: config } = await import(pathToFileURL(browserConfig).href);
  const swipe = config.test.browser.commands.swipeWithCoarsePointer;
  const selector = 'ki-lightbox [part="stage"]';
  const types = [];
  let detached = false;
  let sessions = 0;
  const target = {
    count: async () => 1,
    first: () => target,
    scrollIntoViewIfNeeded: async () => undefined,
    boundingBox: async () => ({ x: 20, y: 30, width: 240, height: 100 }),
  };
  const page = {
    frames: () => [
      {
        locator: (actual) => {
          assert.equal(actual, selector);
          return target;
        },
      },
    ],
    viewportSize: () => ({ width: 600, height: 400 }),
    context: () => ({
      newCDPSession: async (targetPage) => {
        assert.equal(targetPage, page);
        sessions += 1;
        return {
          send: async (method, { type }) => {
            assert.equal(method, 'Input.dispatchTouchEvent');
            types.push(type);
          },
          detach: async () => {
            detached = true;
          },
        };
      },
    }),
  };
  await swipe({ page }, selector);
  assert.equal(sessions, 1);
  assert.deepEqual(types, ['touchStart', ...Array(12).fill('touchMove'), 'touchEnd']);
  assert.equal(detached, true);
});
