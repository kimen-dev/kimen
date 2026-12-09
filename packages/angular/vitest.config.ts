import { join } from 'node:path';

import { defineConfig } from 'vitest/config';

const cacheRoot = process.env['KIMEN_WORKTREE_CACHE_ROOT'] ?? process.env['KIMEN_CACHE_ROOT'];
const cacheDir = cacheRoot ? join(cacheRoot, 'vite/angular-wrapper') : undefined;

// happy-dom suffices: the accessors read and write host element properties
// and listen to the re-dispatched native events. The TestBed suites (outputs
// and forms) render the built package; the value-accessor suite exercises
// the accessor class alone.
export default defineConfig({
  ...(cacheDir ? { cacheDir } : {}),
  test: {
    name: 'angular-wrapper',
    environment: 'happy-dom',
    include: ['tests/**/*.spec.ts'],
  },
});
