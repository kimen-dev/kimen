// @spec:309-web-ssr-progressive-enhancement
import { spawnSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

const runner = fileURLToPath(new URL('../scripts/test-next-browser.mjs', import.meta.url));

it('S18: the local browser runner tries the pinned cache and explains how to populate it', async () => {
  const bin = await mkdtemp(join(tmpdir(), 'kimen-next-npm-'));
  try {
    await writeFile(join(bin, 'npm'), '#!/bin/sh\nprintf "%s\\n" "$*"\nexit 42\n', { mode: 0o700 });
    const env: NodeJS.ProcessEnv = {
      ...process.env,
      PATH: [bin, process.env['PATH']].join(delimiter),
    };
    delete env['CI'];
    delete env['KIMEN_NEXT_PACKAGE'];
    const result = spawnSync(process.execPath, [runner, '--build-only'], { env, encoding: 'utf8' });
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('install --offline');
    expect(result.stdout).toContain('next@16.4.6 react@19.3.1 react-dom@19.3.1');
    expect(result.stderr).toContain('Pinned Next browser dependencies are unavailable');
    expect(result.stderr).toContain(
      'bash scripts/gates/cache-env.sh -- node packages/react/scripts/test-next-browser.mjs --prepare-dependencies',
    );
  } finally {
    await rm(bin, { force: true, recursive: true });
  }
});
