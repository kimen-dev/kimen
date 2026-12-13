// The core gate's two scopes. With no scope it is complete (local readiness,
// release, the nightly run); the affected scope CI sets for a change that
// touches no shared infrastructure narrows lint, budgets and unit tests to the
// listed projects and paths, and leaves every repository-wide gate whole.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  chmod,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const repository = fileURLToPath(new URL('../../', import.meta.url));

async function fixture(t) {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'kimen-core-scope-')));
  t.after(() => rm(root, { force: true, recursive: true }));
  const bin = join(root, 'bin');
  const gates = join(root, 'scripts/gates');
  const home = join(root, 'home');
  const log = join(root, 'commands.log');
  await Promise.all(
    [bin, gates, home, join(root, '.agents/skills/frontend-qa'), join(root, '.claude')].map(
      (path) => mkdir(path, { recursive: true }),
    ),
  );
  await writeFile(join(root, '.agents/skills/frontend-qa/SKILL.md'), '# QA\n');
  await symlink('../.agents/skills', join(root, '.claude/skills'));
  await Promise.all(
    ['gates-core.sh', 'cache-env.sh', 'lib.sh'].map((name) =>
      symlink(join(repository, 'scripts/gates', name), join(gates, name)),
    ),
  );
  for (const name of [
    'constitution-check.sh',
    'check-spec-contracts.sh',
    'check-traceability.sh',
    'semgrep-scan.sh',
  ]) {
    await writeFile(
      join(gates, name),
      `#!/usr/bin/env bash\nprintf '${name}\\n' >>"$KIMEN_TEST_COMMAND_LOG"\n`,
    );
  }
  await writeFile(
    join(gates, 'check-generated-sync.mjs'),
    "import { appendFileSync } from 'node:fs';\nappendFileSync(process.env.KIMEN_TEST_COMMAND_LOG, `sync ${process.argv[2]}\\n`);\n",
  );
  await writeFile(
    join(gates, 'check-design-provenance.mjs'),
    "import { appendFileSync } from 'node:fs';\nappendFileSync(process.env.KIMEN_TEST_COMMAND_LOG, 'design-provenance\\n');\n",
  );
  const nativeScripts = join(root, 'packages/react-native/scripts');
  await mkdir(nativeScripts, { recursive: true });
  await writeFile(
    join(nativeScripts, 'check-foundation.mjs'),
    "import { appendFileSync } from 'node:fs';\nappendFileSync(process.env.KIMEN_TEST_COMMAND_LOG, `native ${process.argv[2] ?? 'contract'}\\n`);\n",
  );
  const pnpm = join(bin, 'pnpm');
  await writeFile(
    pnpm,
    [
      '#!/usr/bin/env bash',
      'printf "pnpm %s\\n" "$*" >>"$KIMEN_TEST_COMMAND_LOG"',
      'if [ "$*" = "exec nx graph --file=.nx/graph.json" ]; then',
      '  mkdir -p .nx && printf "{}" >.nx/graph.json',
      'fi',
      '',
    ].join('\n'),
  );
  await chmod(pnpm, 0o755);
  await writeFile(join(root, '.gitignore'), '/commands.log\n/reports/\n/.nx/\n/home/\n/bin/\n');

  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  git('init', '-q');
  git('add', '.');
  git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.test', 'commit', '-qm', 'base');
  return {
    root,
    async run(environment = {}, args = []) {
      const evidencePath = join(root, 'evidence.tsv');
      await rm(evidencePath, { force: true });
      const result = spawnSync('bash', ['scripts/gates/gates-core.sh', ...args], {
        cwd: root,
        encoding: 'utf8',
        env: {
          HOME: home,
          PATH: `${bin}:${process.env.PATH}`,
          KIMEN_TEST_COMMAND_LOG: log,
          KIMEN_GATE_EVIDENCE_FILE: evidencePath,
          ...environment,
        },
      });
      // A gate that refuses its environment runs nothing, so writes no log.
      const logged = await readFile(log, 'utf8').catch(() => '');
      const commands = logged.trim() === '' ? [] : logged.trim().split('\n');
      await rm(log, { force: true });
      const evidence = await readFile(evidencePath, 'utf8').catch(() => '');
      return { ...result, commands, evidence };
    },
  };
}

const diagnostic = (result) => `${result.stdout}\n${result.stderr}`;

// What both scopes run, in order, with the build whole.
const repositoryWide = [
  'constitution-check.sh',
  'check-spec-contracts.sh',
  'check-traceability.sh',
  'pnpm run check:workflows',
  'semgrep-scan.sh',
  'pnpm exec nx graph --file=.nx/graph.json',
  'pnpm run format:check',
  'pnpm exec nx run-many -t build',
  'sync tokens',
  'sync surfaces',
  'sync catalog',
  'sync wrappers',
  'design-provenance',
  'pnpm run check:api',
  'pnpm run check:tokens',
  'pnpm run check:component-inventory',
];
const consumerFixtures = 'pnpm exec node --test scripts/tests/consumer-contract.test.mjs';

const groups = ['generated-sync', 'static', 'budgets', 'infra', 'test'];

test('every declared core gate runs once in the serial suite and in exactly one group', async (t) => {
  const core = await fixture(t);
  const source = await readFile(new URL('../gates/gates-core.sh', import.meta.url), 'utf8');
  const declared = new Set(
    [...source.matchAll(/\b(?:run_core_gate|run_affected_gate) ([a-z0-9-]+) /gu)].map(
      ([, gate]) => gate,
    ),
  );
  const gateIds = (evidence) =>
    [...evidence.matchAll(/^core\t([^\t]+)\tgreen$/gmu)].map(([, gate]) => gate);
  const serial = await core.run();
  assert.equal(serial.status, 0, diagnostic(serial));
  const grouped = [];
  for (const group of groups) {
    const result = await core.run({}, ['--group', group]);
    assert.equal(result.status, 0, diagnostic(result));
    const gates = gateIds(result.evidence);
    assert.ok(gates.length > 0, `${group} is empty`);
    grouped.push(...gates);
  }
  assert.deepEqual(grouped.toSorted(), gateIds(serial.evidence).toSorted());
  assert.deepEqual(grouped.toSorted(), [...declared].sort());
  assert.notEqual((await core.run({}, ['--group', 'unknown'])).status, 0);
});

test('built CI groups retain affected scope and record an explicit empty project gate', async (t) => {
  const core = await fixture(t);
  const environment = {
    KIMEN_GATE_SCOPE: 'affected',
    KIMEN_AFFECTED_PROJECTS: '@kimen/catalog',
    KIMEN_AFFECTED_LINT_PATHS: 'packages/catalog',
  };
  const affected = await core.run(environment, ['--built', '--group', 'budgets']);
  assert.equal(affected.status, 0, diagnostic(affected));
  assert.deepEqual(affected.commands, [
    'pnpm exec nx run-many -t size --projects=@kimen/catalog --excludeTaskDependencies',
  ]);
  assert.equal(affected.evidence, 'core\tbudgets\taffected\n');

  const empty = await core.run({ ...environment, KIMEN_AFFECTED_PROJECTS: '' }, [
    '--built',
    '--group',
    'test',
  ]);
  assert.equal(empty.status, 0, diagnostic(empty));
  assert.deepEqual(empty.commands, []);
  assert.equal(empty.evidence, 'core\ttest\tskipped\n');
  assert.match(empty.stdout, /SKIPPED \(nothing affected\)/u);
});

test('the producer checks native generated sources when Native is affected', async (t) => {
  const core = await fixture(t);
  const run = (projects) =>
    core.run(
      {
        KIMEN_GATE_SCOPE: 'affected',
        KIMEN_AFFECTED_PROJECTS: projects,
        KIMEN_AFFECTED_LINT_PATHS: '',
      },
      ['--group', 'generated-sync'],
    );
  const common = ['sync tokens', 'sync surfaces', 'sync catalog', 'sync wrappers'];
  const native = await run('@kimen/react-native');
  assert.equal(native.status, 0, diagnostic(native));
  assert.deepEqual(native.commands, [...common, 'sync native']);
  const other = await run('@kimen/tokens');
  assert.equal(other.status, 0, diagnostic(other));
  assert.deepEqual(other.commands, common);
});

test('workspace verification runs native Jest once and consumes its traceability report', async (t) => {
  const core = await fixture(t);
  const result = await core.run();
  assert.equal(result.status, 0, diagnostic(result));
  const pkg = JSON.parse(
    await readFile(new URL('../../packages/react-native/package.json', import.meta.url), 'utf8'),
  );
  const traceabilityRuns = result.commands.filter((line) => line === 'native traceability').length;
  const workspaceRuns = /(?:test-native|check-foundation\.mjs traceability)/u.test(pkg.scripts.test)
    ? 1
    : 0;
  assert.equal(traceabilityRuns + workspaceRuns, 1);
  assert.match(pkg.scripts.test, /check-foundation\.mjs traceability/u);
  assert.equal(pkg.nx.targets.test.cache, false);
  assert.ok(result.commands.includes('pnpm exec nx run-many -t test'));
});

test('with no scope the core gate is complete', async (t) => {
  const core = await fixture(t);
  const result = await core.run();

  assert.equal(result.status, 0, diagnostic(result));
  assert.deepEqual(result.commands, [
    ...repositoryWide.toSpliced(repositoryWide.indexOf('sync wrappers') + 1, 0, 'sync native'),
    'native contract',
    'native shared',
    'pnpm run packaging',
    'pnpm run lint',
    'pnpm run lint:styles',
    'pnpm run typecheck',
    'pnpm run deadcode',
    'pnpm --filter @kimen/tokens contrast',
    'pnpm exec nx run-many -t size',
    'pnpm run test:infra',
    'pnpm run test:mutation-specs',
    consumerFixtures,
    'pnpm run check:capabilities',
    'pnpm exec nx run-many -t test',
  ]);
  assert.match(result.stdout, /^CORE QUALITY GREEN$/mu);
});

test('the affected scope narrows lint, budgets and unit tests and nothing else', async (t) => {
  const core = await fixture(t);
  const result = await core.run({
    KIMEN_GATE_SCOPE: 'affected',
    KIMEN_AFFECTED_PROJECTS: '@kimen/catalog,@kimen/emitter',
    KIMEN_AFFECTED_LINT_PATHS: 'packages/catalog,packages/emitter,scripts',
  });

  assert.equal(result.status, 0, diagnostic(result));
  assert.deepEqual(result.commands, [
    ...repositoryWide,
    'pnpm run packaging',
    'pnpm run lint:eslint --no-error-on-unmatched-pattern packages/catalog packages/emitter scripts',
    'pnpm run lint:styles',
    'pnpm run typecheck',
    'pnpm run deadcode',
    'pnpm --filter @kimen/tokens contrast',
    'pnpm exec nx run-many -t size --projects=@kimen/catalog,@kimen/emitter',
    'pnpm run test:infra',
    'pnpm run test:mutation-specs',
    consumerFixtures,
    'pnpm run check:capabilities',
    'pnpm exec nx run-many -t test --projects=@kimen/catalog,@kimen/emitter',
  ]);
  assert.match(
    result.stdout,
    /CORE QUALITY GREEN \(affected scope: @kimen\/catalog,@kimen\/emitter\)/u,
  );
});

test('an affected Animation project runs the full packaging gate once', async (t) => {
  const core = await fixture(t);
  const result = await core.run({
    KIMEN_GATE_SCOPE: 'affected',
    KIMEN_AFFECTED_PROJECTS: '@kimen/animation',
    KIMEN_AFFECTED_LINT_PATHS: 'packages/animation',
  });

  assert.equal(result.status, 0, diagnostic(result));
  assert.deepEqual(
    result.commands.filter((line) => line.includes('packaging')),
    ['pnpm run packaging'],
  );
});

// Nx reads an empty --projects as every project: an empty list skips the gate.
test('an affected scope with nothing affected skips the project gates', async (t) => {
  const core = await fixture(t);
  const result = await core.run({
    KIMEN_GATE_SCOPE: 'affected',
    KIMEN_AFFECTED_PROJECTS: '',
    KIMEN_AFFECTED_LINT_PATHS: '',
  });

  assert.equal(result.status, 0, diagnostic(result));
  assert.deepEqual(result.commands, [
    ...repositoryWide,
    'pnpm run packaging',
    'pnpm run lint:styles',
    'pnpm run typecheck',
    'pnpm run deadcode',
    'pnpm --filter @kimen/tokens contrast',
    'pnpm run test:infra',
    'pnpm run test:mutation-specs',
    consumerFixtures,
    'pnpm run check:capabilities',
  ]);
  for (const gate of ['lint', 'budgets', 'test']) {
    assert.match(result.stdout, new RegExp(`── CORE ${gate}: SKIPPED`, 'u'));
  }
});

test('the affected scope must name its lists, and only two scopes exist', async (t) => {
  const core = await fixture(t);
  for (const environment of [
    { KIMEN_GATE_SCOPE: 'affected', KIMEN_AFFECTED_PROJECTS: '' },
    { KIMEN_GATE_SCOPE: 'affected', KIMEN_AFFECTED_LINT_PATHS: '' },
    { KIMEN_GATE_SCOPE: 'everything' },
  ]) {
    const result = await core.run(environment);
    assert.notEqual(result.status, 0, JSON.stringify(environment));
    assert.match(result.stderr, /KIMEN_AFFECTED_|KIMEN_GATE_SCOPE/u);
    assert.deepEqual(result.commands, []);
  }
});

test('affected native scope runs contract and shared-source checks and the native test target', async (t) => {
  const core = await fixture(t);
  const result = await core.run({
    KIMEN_GATE_SCOPE: 'affected',
    KIMEN_AFFECTED_PROJECTS: '@kimen/react-native',
    KIMEN_AFFECTED_LINT_PATHS: 'packages/react-native',
  });
  assert.equal(result.status, 0, diagnostic(result));
  assert.deepEqual(
    result.commands.filter((line) => /^(?:sync native|native )/u.test(line)),
    ['sync native', 'native contract', 'native shared'],
  );
  assert.ok(
    result.commands.includes('pnpm exec nx run-many -t test --projects=@kimen/react-native'),
  );
});

test('native-affecting file changes keep Jest in the affected project set', async () => {
  const { selectAffected } = await import('../gates/select-affected.mjs');
  const native = '@kimen/react-native';
  const roots = new Map([
    [native, 'packages/react-native'],
    ['@kimen/tokens', 'packages/tokens'],
  ]);
  for (const file of [
    'packages/react-native/src/ki-button.tsx',
    'packages/react-native/native-components.json',
    'packages/react-native/shared-modules.json',
    'packages/react-native/scripts/tokens/generate-theme.mjs',
    'specs/277-react-native-foundation/spec.md',
    'specs/277-react-native-foundation/feature.feature',
    'specs/277-react-native-foundation/plan.md',
    'specs/002-ki-button/feature.feature',
    'specs/046-button-loading/spec.md',
    'packages/tokens/tokens/semantic.tokens.json',
  ]) {
    assert.ok(selectAffected({ files: [file], roots, affected: [] }).projects.includes(native));
  }
  assert.deepEqual(
    selectAffected({ files: ['packages/elements/README.md'], roots, affected: [] }).projects,
    [],
  );
});

test('a spec 294-only or native README-only change requires the native Jest target', async () => {
  const { selectAffected } = await import('../gates/select-affected.mjs');
  const native = '@kimen/react-native';
  const roots = new Map([[native, 'packages/react-native']]);
  for (const file of [
    'specs/294-react-native-genui-renderer/feature.feature',
    'packages/react-native/README.md',
  ]) {
    const files = [file];
    for (const affected of [[], [native]]) {
      assert.deepEqual(selectAffected({ files, roots, affected }).projects, [native]);
    }
    assert.equal(selectAffected({ files, roots: new Map(), affected: [] }).scope, 'full');
  }
});

test('published examples and URL policy edits select the Elements sweep without a build cycle', {
  timeout: 30_000,
}, async (t) => {
  const options = {
    cwd: repository,
    encoding: 'utf8',
    env: { ...process.env, NX_DAEMON: 'false', NX_TUI: 'false' },
  };
  const project = '@kimen/elements';
  const directory = await mkdtemp(join(tmpdir(), 'kimen-ssr-graph-'));
  t.after(() => rm(directory, { force: true, recursive: true }));
  const graphPath = join(directory, 'graph.json');
  execFileSync('pnpm', ['exec', 'nx', 'graph', `--file=${graphPath}`], options);
  const { graph } = JSON.parse(await readFile(graphPath, 'utf8'));
  assert.ok(graph.dependencies[project].every(({ target }) => target !== '@kimen/react'));
  const inputs = [
    'packages/react/src/slot-url-policy.ts',
    'docs/guides/web-ssr.md',
    'site/docs/src/content/docs/guides/react.mdx',
    'plugins/kimen/skills/kimen-genui/references/react.md',
  ];
  assert.deepEqual(
    inputs.map((file) => {
      const affected = JSON.parse(
        execFileSync(
          'pnpm',
          ['exec', 'nx', 'show', 'projects', '--affected', `--files=${file}`, '--json'],
          options,
        ),
      );
      const input = spawnSync(
        'pnpm',
        ['exec', 'nx', 'show', 'target', 'inputs', `${project}:size`, '--check', file],
        options,
      );
      return [file, affected.includes(project), input.status === 0];
    }),
    inputs.map((file) => [file, true, true]),
  );
});

test('the real Nx graph keeps native as a build dependent and excludes it from README verification', {
  timeout: 30_000,
}, async (t) => {
  const { projectRoots, selectAffected } = await import('../gates/select-affected.mjs');
  const directory = await mkdtemp(join(tmpdir(), 'kimen-real-affected-'));
  t.after(() => rm(directory, { force: true, recursive: true }));
  const nx = (...args) =>
    execFileSync('pnpm', ['exec', 'nx', ...args], {
      cwd: repository,
      encoding: 'utf8',
      env: { ...process.env, NX_DAEMON: 'false', NX_TUI: 'false' },
    });
  const graphPath = join(directory, 'graph.json');
  nx('graph', `--file=${graphPath}`);
  const roots = projectRoots(JSON.parse(await readFile(graphPath, 'utf8')));
  const native = '@kimen/react-native';
  for (const [file, runsNative] of [
    ['packages/elements/README.md', false],
    ['packages/elements/src/utils/url-scheme.ts', true],
  ]) {
    const affected = JSON.parse(nx('show', 'projects', '--affected', `--files=${file}`, '--json'));
    assert.ok(affected.includes(native), 'Nx should still see the native build dependency');
    const selected = selectAffected({ files: [file], roots, affected });
    assert.ok(selected.projects.includes('@kimen/elements'));
    assert.equal(selected.projects.includes(native), runsNative, file);
  }
});
