import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import smallLib from '@size-limit/preset-small-lib';
import sizeLimit from 'size-limit';
import type { PluginCheck } from 'size-limit';
import { expect, it } from 'vitest';

import lightbox from '../src/components/ki-lightbox/component.json';
import { RUNTIME_CHUNK } from './component-chunk-names.mjs';
import { renderCompositeEntry } from './run-size-limit.mjs';

it('keeps the lightbox marginal bundle within its budget after sharing image logic', async () => {
  const project = fileURLToPath(new URL('../', import.meta.url));
  const scratch = await mkdtemp(join(tmpdir(), 'kimen-lightbox-size-'));
  try {
    const entry = join(scratch, 'ki-lightbox-composite.ts');
    await writeFile(
      entry,
      renderCompositeEntry({ members: ['ki-lightbox', 'ki-lightbox-item'] }, project),
    );
    const check: PluginCheck = {
      files: [entry],
      ignore: [`./${RUNTIME_CHUNK}`],
      modifyRolldownConfig(config) {
        const current = config as { output: object };
        return {
          ...current,
          output: {
            ...current.output,
            // Keep temporary directory and worktree names out of the byte count.
            paths: () => `./${RUNTIME_CHUNK}`,
          },
        };
      },
    };
    await sizeLimit([smallLib], { checks: [check] });
    expect(check.size).toBeLessThanOrEqual(lightbox.sizeBudget.marginal.brotli);
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
});
