import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { expect, it } from 'vitest';
import { patchScopedStyles, scopedStyles } from './scoped-styles.mjs';

const require = createRequire(import.meta.url);
const runtimePath = require.resolve('@stencil/core/internal/client');

it('registers scoped styles as sheets with their slot fallback rules', async () => {
  const source = await readFile(runtimePath, 'utf8');
  const patched = patchScopedStyles(source);
  expect(
    patched.match(/registerStyle\(scopeId2, style \+ \(supportsConstructableStylesheets/gu),
  ).toHaveLength(2);
  expect(patched.match(/& 4 \? SLOT_FB_CSS : ""\), !!\([^)]+ & 3\)\);/gu)).toHaveLength(2);
  expect(patched.split('\n')).toHaveLength(source.split('\n').length);
  expect(scopedStyles.transform(source, runtimePath)).toEqual({ code: patched, map: null });
});

it('leaves other modules alone and refuses a changed Stencil call shape', () => {
  expect(scopedStyles.transform('const value = 2;', '/src/ki-form.tsx')).toBeNull();
  expect(() => patchScopedStyles('const runtime = {};')).toThrow(
    'Expected two Stencil style registration sites',
  );
});
