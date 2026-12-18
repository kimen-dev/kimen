import assert from 'node:assert/strict';
import test from 'node:test';

import { coverageOptions } from '../../packages/elements/vitest.coverage.config.ts';

// The weekly coverage floor measures what ships. Test fixtures that live in
// src (specs, stories and each component's visual gallery) must fall out, or
// their uncovered helpers pull the floor down (94.35% functions on 2026-12-16,
// with 160 gallery.ts files counted as production code).
test('the coverage floor counts shipped sources only, never test fixtures', () => {
  const { include, exclude, excludeAfterRemap } = coverageOptions('elements-browser-chromium', [
    'dist/components/*.js',
  ]);

  assert.deepEqual(include, ['src/**/*.{ts,tsx}', 'dist/components/*.js']);
  assert.equal(excludeAfterRemap, true);
  for (const fixture of [
    'src/**/*.spec.{ts,tsx}',
    'src/**/*.stories.{ts,tsx}',
    'src/**/gallery.ts',
  ]) {
    assert.ok(exclude.includes(fixture), `${fixture} is a test fixture`);
  }
});
