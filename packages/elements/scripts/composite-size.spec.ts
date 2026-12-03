import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import {
  createSizeLimitConfig,
  renderCompositeEntry,
  renderSizeLimitConfig,
} from './run-size-limit.mjs';

it('keeps excluded runtime imports independent of the composite entry location', async () => {
  const root = await mkdtemp(join(tmpdir(), 'kimen-composite-size-test-'));
  const elements = fileURLToPath(new URL('../', import.meta.url));
  const dist = join(root, 'test-package/dist/components');
  const group = { id: 'ki-test', members: ['ki-alpha', 'ki-beta'] };
  const measure = async (directory: string) => {
    await mkdir(directory, { recursive: true });
    const entry = join(directory, 'ki-test-composite.ts');
    const configPath = join(directory, 'size-limit.mjs');
    await writeFile(entry, renderCompositeEntry(group, join(root, 'test-package')));
    const config = createSizeLimitConfig({
      components: group.members.map((tag) => ({ tag, budgetGroup: group.id })),
      groups: [group],
      onlyTag: 'ki-alpha',
      projectRoot: join(root, 'test-package'),
      compositeEntries: { [group.id]: entry },
    }).slice(0, 1);
    await writeFile(configPath, renderSizeLimitConfig(config));
    const result = spawnSync(
      join(elements, 'node_modules/.bin/size-limit'),
      ['--config', configPath, '--json'],
      { cwd: elements, encoding: 'utf8' },
    );
    expect(result.status, result.stderr).toBe(0);
    const checks = JSON.parse(result.stdout) as { size: number }[];
    expect(checks[0]?.size).toBeGreaterThan(0);
    return checks[0]?.size;
  };

  try {
    await mkdir(dist, { recursive: true });
    await writeFile(join(dist, 'stencil-client.js'), 'export const runtime = 42;');
    for (const tag of group.members) {
      await writeFile(
        join(dist, `${tag}.js`),
        `
        import { runtime } from './stencil-client.js';
        export function defineCustomElement() { globalThis['${tag}'] = runtime }
      `,
      );
    }
    const besideRuntime = await measure(dist);
    const farAway = await measure(join(root, 'some/deep/otherwise-unrelated/temporary/directory'));
    expect(farAway).toBe(besideRuntime);
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});
