import { fileURLToPath } from 'node:url';
import { configDefaults, defineConfig } from 'vitest/config';
import browserConfig, { ssrFixtures } from './packages/elements/vitest.browser.config.ts';
import unitConfig from './packages/elements/vitest.config.ts';

// Keep both suites: the node unit project kills mutants in the pure helpers
// straight from Stryker's instrumented source; Chromium exercises every
// component behavior (slot assignment, focus, timers, native form and dialog
// APIs) against dist/components, rebuilt from that source in each sandbox.
const root = fileURLToPath(new URL('./packages/elements/', import.meta.url));
const browserTest = browserConfig.test;
if (!browserTest?.browser) throw new Error('Elements mutation requires the browser test config');

export default defineConfig(async () => ({
  cacheDir: 'reports/cache/vite/mutation-elements',
  test: {
    projects: [
      {
        ...(await unitConfig),
        root,
        cacheDir: '../../reports/cache/vite/mutation-elements-unit',
      },
      {
        ...browserConfig,
        // The SSR acceptance specs are outside the component mutation projects.
        plugins: (browserConfig.plugins ?? []).filter((plugin) => plugin !== ssrFixtures),
        root,
        cacheDir: '../../reports/cache/vite/mutation-elements-browser',
        test: {
          ...browserTest,
          // Include the base component behavior contracts. This glob leaves out
          // screenshot galleries (.visual, .visual.dark), *.motion behavior
          // contracts, pointer-capability, flows, axe-settle and tokens-theming.
          // Adding those suites to mutation is a follow-up.
          include: [
            'browser-tests/ki-+([a-z-]).browser.spec.ts',
            'src/components/ki-*/ki-+([a-z0-9-]).browser.spec.ts',
          ],
          // Server-rendered fixtures need the hydrate build and the SSR fixture
          // plugin, which the sandbox leaves out (see plugins above).
          exclude: [...configDefaults.exclude, 'browser-tests/*-ssr.browser.spec.ts'],
          // A missing sandbox output shows as Vite's error overlay over the
          // test page; fail with its message instead of a click timeout.
          setupFiles: [
            ...[browserTest.setupFiles ?? []].flat(),
            './browser-tests/mutation-vite-overlay.ts',
          ],
          browser: {
            ...browserTest.browser,
            instances: [{ browser: 'chromium' as const, fileParallelism: false }],
          },
        },
      },
    ],
  },
}));
