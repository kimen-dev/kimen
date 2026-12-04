import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

import { recognizeSelectEmptyWrites, selectValueWrites } from './select-value-writes.mjs';

const require = createRequire(import.meta.url);

describe('same-empty Select value writes in Stencil', () => {
  it('passes value writes to the Select hook before the unchanged Stencil comparison', async () => {
    const source = await readFile(require.resolve('@stencil/core/internal/client'), 'utf8');
    const rewritten = recognizeSelectEmptyWrites(source);
    expect(rewritten).toContain(
      'if (propName === "value") instance?.captureSelectValueRequest?.(newVal, oldVal); const didValueChange = newVal !== oldVal && !areBothNaN;',
    );
    expect(rewritten.split('\n')).toHaveLength(source.split('\n').length);
    expect(
      selectValueWrites.transform(
        source,
        `${require.resolve('@stencil/core/internal/client')}?app-data=conditional`,
      ),
    ).toEqual({ code: rewritten, map: null });
    expect(selectValueWrites.transform(source, '/r/ki-select.tsx')).toBeNull();
    expect(() =>
      recognizeSelectEmptyWrites(source.replaceAll('const didValueChange', 'const different')),
    ).toThrow('Stencil changed its property write path');
  });
});
