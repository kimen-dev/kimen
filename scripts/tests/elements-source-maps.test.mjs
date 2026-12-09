// @spec:151-release-automation
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const elementsRoot = fileURLToPath(new URL('../../packages/elements/', import.meta.url));
const SOURCE_MAP_LINK = /^\/\/[#@]\s*sourceMappingURL=/mu;

// Issue #827: the component source maps were more than four of the fifteen
// unpacked megabytes, and no consumer reads them. The build keeps them beside
// the modules for this repository's coverage and the MCP bundle's notice
// inventory (scripts/lib/bundled-package-inventory.mjs).
test('S13 the packed Elements package ships no source map, and no packed module links one', async (t) => {
  const cache = await mkdtemp(join(tmpdir(), 'kimen-elements-maps-'));
  t.after(() => rm(cache, { force: true, recursive: true }));
  // The file list npm itself would put in the tarball, without writing one.
  const { stdout } = await execFileAsync(
    'npm',
    ['pack', '--dry-run', '--json', '--ignore-scripts'],
    {
      cwd: elementsRoot,
      env: { ...process.env, npm_config_cache: cache, NPM_CONFIG_CACHE: cache },
      maxBuffer: 32 * 1024 * 1024,
    },
  );
  const [packed] = JSON.parse(stdout);
  const paths = packed.files.map(({ path }) => path);

  assert.ok(paths.includes('dist/components/ki-button.js'), 'the package ships its components');
  assert.ok(
    existsSync(join(elementsRoot, 'dist/components/ki-button.js.map')),
    'the build still writes each component map beside its module',
  );
  assert.deepEqual(
    paths.filter((path) => path.endsWith('.map')),
    [],
  );
  const linking = [];
  for (const path of paths.filter((file) => /\.(?:[cm]?js|d\.[cm]?ts)$/u.test(file))) {
    if (SOURCE_MAP_LINK.test(await readFile(join(elementsRoot, path), 'utf8'))) linking.push(path);
  }
  assert.deepEqual(
    linking,
    [],
    'a link would send consumer devtools after a map the package leaves out',
  );
});
