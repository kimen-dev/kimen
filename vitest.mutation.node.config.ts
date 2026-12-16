import { fileURLToPath } from 'node:url';

import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  cacheDir: 'reports/cache/vite/mutation-node',
  resolve: {
    // Stryker copies source but omits package dist output.
    alias: {
      '@kimen/catalog': fileURLToPath(new URL('./packages/catalog/src/index.ts', import.meta.url)),
      '../dist/theme-checker-data.mjs': fileURLToPath(
        new URL('./scripts/mutation-tests/fixtures/theme-checker-data.mjs', import.meta.url),
      ),
    },
  },
  test: {
    name: 'node-mutation',
    include: ['scripts/mutation-tests/**/*.spec.mjs', 'packages/animation/tests/*.spec.ts'],
    // Stryker's sandbox has no package dist, and this spec mocks modules a
    // story imports from dist: it failed the daily initial test run on
    // 2026-12-14. It mutates nothing (stories are not core) and the
    // animation suite runs it on every pull request.
    exclude: [...configDefaults.exclude, 'packages/animation/tests/custom-story.spec.ts'],
    environment: 'node',
  },
});
