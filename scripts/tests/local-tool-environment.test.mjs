import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import test from 'node:test';

const root = new URL('../../', import.meta.url);

test('S6 local preflight launches all engines and reports each unavailable browser', async (t) => {
  const fixture = await mkdtemp(join(await realpath(tmpdir()), 'kimen-sandbox-preflight-'));
  t.after(() => rm(fixture, { force: true, recursive: true }));
  const gates = join(fixture, 'scripts/gates');
  const lib = join(fixture, 'scripts/lib');
  const bin = join(fixture, 'bin');
  const browsers = join(fixture, 'browsers');
  await Promise.all([gates, lib, bin, browsers].map((path) => mkdir(path, { recursive: true })));
  const chromium = join(browsers, 'chrome');
  const launch = join(fixture, 'launch.json');
  await Promise.all([
    copyFile(
      new URL('scripts/gates/check-release-prerequisites.sh', root),
      join(gates, 'check-release-prerequisites.sh'),
    ),
    ...['cache-env.sh', 'check-release-toolchain.sh', 'semgrep-scan.sh'].map((name) =>
      writeFile(join(gates, name), 'exit 0\n'),
    ),
    writeFile(join(fixture, 'package.json'), '{"packageManager":"pnpm@12.24.0"}\n'),
    writeFile(join(bin, 'uname'), '#!/bin/sh\necho Linux\n', { mode: 0o755 }),
    writeFile(join(bin, 'corepack'), '#!/bin/sh\necho 12.24.0\n', { mode: 0o755 }),
    writeFile(chromium, '#!/bin/sh\nexit 0\n', { mode: 0o755 }),
    writeFile(
      join(lib, 'elements-playwright.mjs'),
      `
      import { appendFileSync } from 'node:fs';
      export function loadElementsPlaywright() {
        const stub = { executablePath: () => ${JSON.stringify(chromium)} };
        return {
          chromium: { ...stub, launch: (options) => {
            if (options.chromiumSandbox && process.env.FIXTURE_NO_USERNS) {
              throw new Error('fixture Chromium user namespaces unavailable');
            }
            return {
            newPage: async () => ({ goto: async (url) => {
              appendFileSync(${JSON.stringify(launch)}, JSON.stringify({ options, url }));
            } }),
            close: async () => {
              if (process.env.FIXTURE_CLOSE_FAILED) throw new Error('fixture Chromium exited before closing');
            },
          }; } },
          firefox: { ...stub, launch: async () => { throw new Error('fixture Firefox missing library'); } },
          webkit: { ...stub, launch: async () => { throw new Error('fixture WebKit missing library'); } },
        };
      }
      export function consumerBrowserLaunchOptions() { return { headless: true }; }
    `,
    ),
  ]);
  const result = spawnSync('bash', ['scripts/gates/check-release-prerequisites.sh'], {
    cwd: fixture,
    env: {
      ...process.env,
      PATH: `${bin}${delimiter}${process.env.PATH}`,
      TMPDIR: fixture,
      PLAYWRIGHT_BROWSERS_PATH: browsers,
    },
    encoding: 'utf8',
  });
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stderr, /firefox: not run.*fixture Firefox missing library/u);
  assert.match(result.stderr, /webkit: not run.*fixture WebKit missing library/u);
  const { options, url } = JSON.parse(await readFile(launch, 'utf8'));
  assert.equal(options.executablePath, await realpath(chromium));
  assert.equal(options.chromiumSandbox, undefined);
  assert.match(url, /^data:text\/html/u);
  const launchEnv = {
    ...process.env,
    PATH: `${bin}${delimiter}${process.env.PATH}`,
    FIXTURE_NO_USERNS: '1',
  };
  const supported = spawnSync(
    'bash',
    ['scripts/gates/check-release-prerequisites.sh', 'chromium'],
    {
      cwd: fixture,
      env: launchEnv,
      encoding: 'utf8',
    },
  );
  assert.equal(supported.status, 0, supported.stderr);
  assert.match(supported.stdout, /chromium: launched/u);
  const unsupported = spawnSync(
    'bash',
    ['scripts/gates/check-release-prerequisites.sh', 'mcp-export'],
    {
      cwd: fixture,
      env: launchEnv,
      encoding: 'utf8',
    },
  );
  assert.equal(unsupported.status, 1, unsupported.stderr);
  assert.match(unsupported.stderr, /mcp-export: not run.*user namespaces unavailable/u);
  const failedClose = spawnSync('bash', ['scripts/gates/check-release-prerequisites.sh'], {
    cwd: fixture,
    env: {
      ...process.env,
      PATH: `${bin}${delimiter}${process.env.PATH}`,
      FIXTURE_CLOSE_FAILED: '1',
    },
    encoding: 'utf8',
  });
  assert.equal(failedClose.status, 1);
  assert.match(failedClose.stderr, /chromium: not run.*fixture Chromium exited before closing/u);
  assert.match(failedClose.stderr, /firefox: not run.*fixture Firefox missing library/u);
  assert.match(failedClose.stderr, /webkit: not run.*fixture WebKit missing library/u);
});

test('the repository declares the Node floor required by the docs build', async () => {
  const manifest = JSON.parse(await readFile(new URL('package.json', root), 'utf8'));
  const docsRequire = createRequire(new URL('site/docs/package.json', root));
  const { engines } = docsRequire('astro/package.json');

  assert.equal(manifest.engines.node, engines.node);
});

test('Semgrep can write its config, log and cache under TMPDIR from the version probe onward', async (t) => {
  const fixture = await mkdtemp(join(tmpdir(), 'kimen-semgrep-'));
  t.after(() => rm(fixture, { force: true, recursive: true }));
  const scratch = join(fixture, 'scratch');
  await mkdir(scratch);
  await writeFile(join(fixture, 'uvx'), '#!/usr/bin/env bash\nexit 99\n', { mode: 0o755 });
  await writeFile(
    join(fixture, 'semgrep'),
    `#!/usr/bin/env bash
set -eu
for path in "$XDG_CONFIG_HOME" "$SEMGREP_SETTINGS_FILE" "$SEMGREP_LOG_FILE" "$SEMGREP_VERSION_CACHE_PATH"; do
  [[ "$path" == "$TMPDIR/"* ]]
done
test -d "$XDG_CONFIG_HOME"
touch "$SEMGREP_SETTINGS_FILE" "$SEMGREP_LOG_FILE" "$SEMGREP_VERSION_CACHE_PATH"
printf '%s\\n' "$1" >> "$TMPDIR/invocations"
if [[ "$1" == --version ]]; then printf '%s\\n' "$MOCK_SEMGREP_VERSION"; fi
`,
    { mode: 0o755 },
  );
  const gate = 'scripts/gates/semgrep-scan.sh';
  const source = await readFile(new URL(gate, root), 'utf8');
  const version = /^SEMGREP_VERSION='([^']+)'$/mu.exec(source)?.[1];
  assert.ok(version);
  const result = spawnSync('bash', [gate], {
    cwd: root,
    encoding: 'utf8',
    env: {
      ...process.env,
      PATH: `${fixture}${delimiter}${process.env.PATH}`,
      MOCK_SEMGREP_VERSION: version,
      TMPDIR: scratch,
      XDG_CONFIG_HOME: join(fixture, 'existing-config'),
      SEMGREP_SETTINGS_FILE: join(fixture, 'existing-settings.yaml'),
      SEMGREP_LOG_FILE: join(fixture, 'existing-semgrep.log'),
      SEMGREP_VERSION_CACHE_PATH: join(fixture, 'existing-version-cache'),
    },
  });

  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.equal(await readFile(join(scratch, 'invocations'), 'utf8'), '--version\nscan\n');
});

test('the uvx fallback reuses the writable cache from cache-env', async (t) => {
  const fixture = await mkdtemp(join(await realpath(tmpdir()), 'kimen-semgrep-uvx-'));
  t.after(() => rm(fixture, { force: true, recursive: true }));
  const scratch = join(fixture, 'scratch');
  const cache = join(fixture, 'cache');
  await mkdir(scratch);
  await writeFile(join(fixture, 'semgrep'), '#!/usr/bin/env bash\necho 0.0.0\n', { mode: 0o755 });
  await writeFile(
    join(fixture, 'uvx'),
    `#!/usr/bin/env bash
set -eu
[[ "$UV_CACHE_DIR" == "$XDG_CACHE_HOME/uv" && "$UV_CACHE_DIR" == "$KIMEN_CACHE_ROOT/"* ]]
test -d "$UV_CACHE_DIR"
printf '%s\\n' "$UV_CACHE_DIR" >> "$TMPDIR/uvx-caches"
printf '%s\\n' "$*" >> "$UV_CACHE_DIR/invocations"
`,
    { mode: 0o755 },
  );
  const env = {
    PATH: `${fixture}${delimiter}${process.env.PATH}`,
    HOME: process.env.HOME,
    TMPDIR: scratch,
    KIMEN_CACHE_ROOT: cache,
    UV_CACHE_DIR: join(fixture, 'unusable-home-cache'),
  };
  const gate = 'scripts/gates/semgrep-scan.sh';
  for (const command of [[gate], ['scripts/gates/cache-env.sh', '--', 'bash', gate]]) {
    const result = spawnSync('bash', command, { cwd: root, encoding: 'utf8', env });
    assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  }
  const caches = (await readFile(join(scratch, 'uvx-caches'), 'utf8')).trim().split('\n');
  assert.equal(caches.length, 2);
  assert.equal(caches[0], caches[1]);
  const invocations = (await readFile(join(caches[0], 'invocations'), 'utf8')).trim().split('\n');
  assert.equal(invocations.length, 2);
  assert.ok(
    invocations.every((line) =>
      /--from semgrep==[^ ]+ semgrep scan --config \.semgrep\//u.test(line),
    ),
  );
});

test('S6 an offline release refuses an unprepared Semgrep and never launches uvx', async (t) => {
  const fixture = await mkdtemp(join(await realpath(tmpdir()), 'kimen-semgrep-offline-'));
  t.after(() => rm(fixture, { force: true, recursive: true }));
  const marker = join(fixture, 'uvx-called');
  await writeFile(join(fixture, 'semgrep'), '#!/usr/bin/env bash\necho 0.0.0\n', { mode: 0o755 });
  await writeFile(join(fixture, 'uvx'), '#!/usr/bin/env bash\ntouch "$FIXTURE_UVX"\n', {
    mode: 0o755,
  });
  const environment = {
    ...process.env,
    PATH: `${fixture}${delimiter}${process.env.PATH}`,
    TMPDIR: fixture,
    KIMEN_CACHE_ROOT: join(fixture, 'cache'),
    KIMEN_OFFLINE_RELEASE: '1',
    FIXTURE_UVX: marker,
  };
  for (const flags of [[], ['--preflight']]) {
    const result = spawnSync('bash', ['scripts/gates/semgrep-scan.sh', ...flags], {
      cwd: root,
      encoding: 'utf8',
      env: environment,
    });
    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.match(result.stderr, /offline release requires prepared Semgrep/u);
    await assert.rejects(readFile(marker), { code: 'ENOENT' });
  }
});
