import { randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

// eslint-disable-next-line @nx/enforce-module-boundaries -- serve the same emitted Elements builds in isolated browser fixtures
import { loaderBrowserPlugin } from '../elements/scripts/loader-browser-plugin.mjs';

const cacheRoot = process.env['KIMEN_WORKTREE_CACHE_ROOT'] ?? process.env['KIMEN_CACHE_ROOT'];
const reactModules = process.env['KIMEN_REACT_TEST_NODE_MODULES'];
const reactMajor = process.env['KIMEN_REACT_TEST_MAJOR'] ?? '19';
if (reactMajor !== '19' && (reactMajor !== '18' || !reactModules)) {
  throw new Error(
    'React wrapper tests require a React 18 module directory or the workspace React 19',
  );
}
const cacheDir = cacheRoot ? join(cacheRoot, `vite/react-wrapper-${reactMajor}`) : undefined;
const coldCacheExample = 'tests/react-guide-cold-cache.browser.spec.tsx';
const engine = process.env['KIMEN_BROWSER_ENGINE'] ?? 'chromium';
if (engine !== 'chromium' && engine !== 'firefox' && engine !== 'webkit') {
  throw new Error(`Unsupported React wrapper browser: ${engine}`);
}

// Run one real browser per invocation and run structural scenarios in Node.
export default defineConfig({
  ...(cacheDir ? { cacheDir } : {}),
  define: {
    __KIMEN_EXPECTED_REACT_MAJOR__: JSON.stringify(reactMajor),
  },
  ...(reactModules
    ? {
        resolve: {
          alias: {
            react: join(reactModules, 'react'),
            'react-dom': join(reactModules, 'react-dom'),
          },
        },
      }
    : {}),
  optimizeDeps: {
    include: ['@stencil/core/internal/client', 'react', 'react-dom', 'react-dom/client'],
  },
  test: {
    projects: [
      {
        plugins: [loaderBrowserPlugin()],
        test: {
          name: 'react-wrapper-browser',
          include: ['tests/**/*.browser.spec.{ts,tsx}'],
          exclude: [coldCacheExample],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(
              engine === 'chromium' ? { launchOptions: { channel: engine } } : {},
            ),
            screenshotFailures: false,
            instances: [{ browser: engine, fileParallelism: false }],
          },
        },
      },
      {
        extends: './tests/examples/vitest-browser.config.ts',
        cacheDir: join(cacheRoot ?? tmpdir(), 'vite', 'react-guide', randomUUID()),
        test: {
          name: 'react-guide-cold-cache-browser',
          include: [coldCacheExample],
          browser: { screenshotFailures: false },
        },
      },
      {
        test: {
          name: 'react-wrapper-node',
          environment: 'node',
          include: ['tests/**/*.spec.ts'],
          exclude: ['tests/**/*.browser.spec.{ts,tsx}', '**/node_modules/**'],
        },
      },
    ],
  },
});
