import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

import config from '../jest.config.cjs';

it('279 S7 runs the Yoga layout probe through the native package test target', () => {
  const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  expect(manifest.scripts['test-native']).toContain('tests/test-note-layout.sh');
});

it('reports a required Yoga prerequisite before starting Jest', () => {
  const script = fileURLToPath(new URL('../tests/test-note-layout.sh', import.meta.url));
  const result = spawnSync('bash', [script, '--version'], {
    env: { ...process.env, CXX: 'kimen-missing-cxx-fixture' },
    encoding: 'utf8',
  });
  expect(result.status).toBe(1);
  expect(result.stderr).toContain('Native Yoga layout probe is required');
  expect(result.stderr).toContain('C++20 compiler');
  expect(result.stdout).toBe('');
});

it('finding 8 resolves Babel helpers for transformed Elements sources without NODE_PATH', () => {
  const request = '@babel/runtime/helpers/interopRequireDefault';
  const fromNative = createRequire(new URL('../package.json', import.meta.url));
  const elements = new URL('../../elements/package.json', import.meta.url).href;
  const runtime = fromNative.resolve(request);
  const match = Object.entries(config.moduleNameMapper).find(([pattern]) =>
    new RegExp(pattern, 'u').test(request),
  );
  const mapped = match
    ? request
        .replaceAll(new RegExp(match[0], 'gu'), match[1])
        .replaceAll('<rootDir>', fileURLToPath(new URL('../', import.meta.url)))
    : request;
  const env = { ...process.env };
  delete env.NODE_PATH;
  const result = spawnSync(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      'import { createRequire } from "node:module"; process.stdout.write(createRequire(new URL(process.argv[1])).resolve(process.argv[2]));',
      elements,
      mapped,
    ],
    { env, encoding: 'utf8' },
  );
  expect(result.stderr).toBe('');
  expect(result.stdout).toBe(runtime);
});
