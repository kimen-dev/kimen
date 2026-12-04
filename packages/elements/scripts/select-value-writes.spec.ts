import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

import { recognizeSelectEmptyWrites, selectValueWrites } from './select-value-writes.mjs';

const require = createRequire(import.meta.url);

describe('same-empty Select value writes in Stencil', () => {
  it('patches both client builds and guards the upstream equality and construction paths', async () => {
    const source = await readFile(require.resolve('@stencil/core/internal/client'), 'utf8');
    const rewritten = recognizeSelectEmptyWrites(source);
    expect(rewritten).toContain(
      'oldVal === "" && propName === "value" && cmpMeta.$tagName$ === "ki-select"',
    );
    expect(rewritten).toContain('selectEmptyWrite && !(flags & 128) && !(flags & 8)');
    expect(rewritten).toContain('|| (selectEmptyWrite && (flags & 128))');
    expect(rewritten.split('\n')).toHaveLength(source.split('\n').length);
    expect(
      selectValueWrites.transform(
        source,
        `${require.resolve('@stencil/core/internal/client')}?app-data=conditional`,
      ),
    ).toEqual({ code: rewritten, map: null });
    expect(selectValueWrites.transform(source, '/r/ki-select.tsx')).toBeNull();
    expect(() =>
      recognizeSelectEmptyWrites(source.replace('const didValueChange', 'const different')),
    ).toThrow('Stencil changed its property write path');
  });
});
