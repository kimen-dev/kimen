import { execFileSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { nativeRoot, workspace } from './shared-logic.mjs';

const require = createRequire(import.meta.url);
const fixtures = [
  'tests/native-differential-parity.test.tsx',
  'tests/native-differential-matrix.test.tsx',
  'tests/native-differential-timeline.test.tsx',
];
function readFixture(name) {
  return JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8'));
}

const { revision, differences: scenarios } = readFixture('native-parity-allowlist');
const matrix = readFixture('native-parity-matrix-allowlist');
const differences = [
  ...scenarios,
  ...matrix.flatMap(({ examples, ...rule }) => examples.map((example) => ({ example, ...rule }))),
];

function run(file, args, cwd, env = process.env) {
  execFileSync(file, args, { cwd, env, stdio: 'inherit' });
}

function observe(root, destination) {
  mkdirSync(destination);
  const config = require('../jest.config.cjs');
  config.moduleNameMapper['^@kimen/react-native/(.*)$'] = join(root, 'dist/$1.js');
  run(
    process.execPath,
    [
      require.resolve('jest/bin/jest'),
      '--runInBand',
      '--config',
      JSON.stringify(config),
      '--runTestsByPath',
      ...fixtures,
    ],
    nativeRoot,
    { ...process.env, KIMEN_NATIVE_PARITY_CAPTURE: destination },
  );
  const observations = {};
  for (const file of readdirSync(destination)) {
    const results = JSON.parse(readFileSync(join(destination, file), 'utf8'));
    for (const [example, result] of Object.entries(results)) {
      if (Object.hasOwn(observations, example)) throw new Error(`Duplicate example ${example}`);
      observations[example] = result;
    }
  }
  if (Object.keys(observations).length === 0) throw new Error('Empty native parity corpus');
  return observations;
}

const specs = join(workspace, 'specs');
const specPaths = new Map(readdirSync(specs).map((name) => [name.slice(0, 3), name]));
for (const { scenario, reason } of differences) {
  const [spec, id] = scenario.split('/');
  const path = specPaths.get(spec);
  if (
    !path ||
    !reason?.trim() ||
    !readFileSync(join(specs, path, 'feature.feature'), 'utf8').includes(`# ${id}\n`)
  )
    throw new Error(`Undocumented parity difference for ${scenario}`);
}

// The build entry compares argv with its module URL, which Node resolves through symlinks.
const scratch = realpathSync(mkdtempSync(join(tmpdir(), 'kimen-native-parity-')));
try {
  const archive = join(scratch, 'main.tar');
  run('git', ['archive', '--output', archive, revision], workspace);
  run('tar', ['-xf', archive], scratch);
  for (const dir of ['.', 'packages/react-native', 'packages/catalog']) {
    symlinkSync(join(workspace, dir, 'node_modules'), join(scratch, dir, 'node_modules'), 'dir');
  }
  run(process.execPath, ['packages/elements/scripts/generate-icons.mjs'], scratch);

  const baseline = join(scratch, 'packages/react-native');
  run(process.execPath, [join(baseline, 'scripts/build.mjs')], workspace);
  const main = observe(baseline, join(scratch, 'main-observations'));
  // The Native test target already has a build. Gallery can be reading its
  // chunks at the same time, so compare those bytes without rebuilding them.
  const current = observe(nativeRoot, join(scratch, 'branch-observations'));
  const pending = new Map(
    differences.map((change) => [`${change.example}/${change.field}`, change]),
  );
  if (pending.size !== differences.length) throw new Error('Duplicate parity allowance');

  for (const example of new Set([...Object.keys(main), ...Object.keys(current)])) {
    if (!Object.hasOwn(main, example) || !Object.hasOwn(current, example))
      throw new Error(`Missing observation for ${example}`);
    for (const field of new Set([
      ...Object.keys(main[example]),
      ...Object.keys(current[example]),
    ])) {
      const before = main[example][field];
      const after = current[example][field];
      if (isDeepStrictEqual(before, after)) continue;
      const key = `${example}/${field}`;
      const allowed = pending.get(key);
      if (
        allowed &&
        /^\d{3}\/S[1-9]\d*$/u.test(allowed.scenario) &&
        isDeepStrictEqual(before, allowed.before) &&
        isDeepStrictEqual(after, allowed.after)
      ) {
        pending.delete(key);
      } else {
        console.error(JSON.stringify({ example, field, before, after }));
        process.exitCode = 1;
      }
    }
  }
  for (const key of pending.keys()) {
    console.error(`Stale parity allowance: ${key}`);
    process.exitCode = 1;
  }
  console.log(
    `Compared ${Object.keys(main).length} native examples against ${revision.slice(0, 8)}.`,
  );
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
