// @spec:309-web-ssr-progressive-enhancement
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

const runner = fileURLToPath(new URL('../scripts/test-next-browser.mjs', import.meta.url));

it('S18: the guide uses the frozen workspace install and the supported browser gate', async () => {
  const guide = await readFile(new URL('../../../docs/guides/web-ssr.md', import.meta.url), 'utf8');
  expect(guide).toMatch(/^pnpm install --offline --frozen-lockfile$/mu);
  expect(guide).toMatch(/^bash scripts\/gates\/gates-browser\.sh chromium$/mu);
  expect(guide).not.toContain('--prepare-dependencies');
});

it('S18: a frozen workspace install supplies Next without an npm cache or package override', async () => {
  const cache = await mkdtemp(`${tmpdir()}/kimen-next-empty-cache-`);
  try {
    const env: NodeJS.ProcessEnv = {
      ...process.env,
      npm_config_cache: cache,
      NPM_CONFIG_CACHE: cache,
      npm_config_offline: 'true',
    };
    delete env['CI'];
    delete env['KIMEN_NEXT_PACKAGE'];
    const result = spawnSync(process.execPath, [runner, '--build-only'], {
      env,
      encoding: 'utf8',
      timeout: 60_000,
    });
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain('Next.js 16.4.6');
  } finally {
    await rm(cache, { force: true, recursive: true });
  }
}, 70_000);
