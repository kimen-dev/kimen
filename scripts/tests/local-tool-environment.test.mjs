import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import test from 'node:test';

const root = new URL('../../', import.meta.url);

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
