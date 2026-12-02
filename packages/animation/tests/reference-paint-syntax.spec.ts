import { expect, it } from 'vitest';

import { referencePaintSyntax } from '../browser-tests/reference-paint-syntax.js';

it('restores recorded borders without corrupting the resolved token paint', () => {
  // Stage records remove commas. Chromium's computed token color still has them.
  const resolved = 'rgba(24, 22, 19, 0.16)';
  expect(referencePaintSyntax('rgba(24 22 19 0.16)')).toBe(resolved);
  expect(referencePaintSyntax(resolved)).toBe(resolved);
  const modern = 'color(srgb 0.094 0.086 0.075 / 0.16)';
  expect(referencePaintSyntax(modern)).toBe(modern);
});
