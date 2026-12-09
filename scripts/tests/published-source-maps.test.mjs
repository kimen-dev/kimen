// @spec:151-release-automation
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import { releasePackages } from '../release/release-plan.mjs';
import { builtPackageOutputs } from '../release/stage-package.mjs';

const execFileAsync = promisify(execFile);
const workspaceRoot = fileURLToPath(new URL('../../', import.meta.url));
const SOURCE_MAP_LINK = /^\/\/[#@]\s*sourceMappingURL=|\/\*[#@]\s*sourceMappingURL=/mu;
const LINKABLE = /\.(?:[cm]?js|d\.[cm]?ts|css)$/u;
const SCRIPT = /\.[cm]?js$/u;

// Issue #827, extended to every package by the founder on 2026-12-09: no
// published package ships a source map, since no consumer reads one. The maps
// were 4.6 MB of the unpacked Elements package, 1.7 MB of Animation's and
// 1.7 MB of the catalog's. Stencil still writes a map beside each module of
// Elements and Animation, which this repository's coverage, the MCP bundle's
// notice inventory (scripts/lib/bundled-package-inventory.mjs) and an
// Animation budget test read; package.json `files` leaves them out.
test('S13 no release package ships a source map, and no packed module links one', async (t) => {
  const cache = await mkdtemp(join(tmpdir(), 'kimen-published-maps-'));
  t.after(() => rm(cache, { force: true, recursive: true }));
  for (const map of [
    'packages/elements/dist/components/ki-button.js.map',
    'packages/animation/dist/components/scene-player.js.map',
  ]) {
    assert.ok(existsSync(join(workspaceRoot, map)), `the build still writes ${map}`);
  }

  for (const [name, manifest] of releasePackages) {
    await t.test(name, async () => {
      const source = join(workspaceRoot, dirname(manifest));
      // Angular publishes the directory ng-packagr writes.
      const directory = Object.hasOwn(builtPackageOutputs, name)
        ? join(source, builtPackageOutputs[name])
        : source;
      // The file list npm itself would put in the tarball, without writing one.
      const { stdout } = await execFileAsync(
        'npm',
        ['pack', '--dry-run', '--json', '--ignore-scripts'],
        {
          cwd: directory,
          env: { ...process.env, npm_config_cache: cache, NPM_CONFIG_CACHE: cache },
          maxBuffer: 64 * 1024 * 1024,
        },
      );
      const [packed] = JSON.parse(stdout);
      const paths = packed.files.map(({ path }) => path);

      assert.ok(
        paths.some((path) => SCRIPT.test(path)),
        `${name} packs its built modules`,
      );
      assert.deepEqual(
        paths.filter((path) => path.endsWith('.map')),
        [],
      );
      const linking = [];
      for (const path of paths.filter((file) => LINKABLE.test(file))) {
        if (SOURCE_MAP_LINK.test(await readFile(join(directory, path), 'utf8'))) {
          linking.push(path);
        }
      }
      assert.deepEqual(
        linking,
        [],
        'a link would send consumer devtools after a map the package leaves out',
      );
    });
  }
});
