import { randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { defineBrowserCommand, playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

const cacheRoot = process.env['KIMEN_WORKTREE_CACHE_ROOT'] ?? process.env['KIMEN_CACHE_ROOT'];
const cacheDir = cacheRoot ? join(cacheRoot, 'vite/react-wrapper') : undefined;
const coldCacheExample = 'tests/react-guide-cold-cache.browser.spec.tsx';
const engine = process.env['KIMEN_BROWSER_ENGINE'] ?? 'chromium';
if (engine !== 'chromium' && engine !== 'firefox' && engine !== 'webkit') {
  throw new Error(`Unsupported React wrapper browser: ${engine}`);
}

// Run one real browser per invocation and run structural scenarios in Node.
export default defineConfig({
  ...(cacheDir ? { cacheDir } : {}),
  optimizeDeps: {
    include: ['@stencil/core/internal/client', 'react', 'react-dom/client'],
  },
  test: {
    projects: [
      {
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
            commands: {
              emulateReducedMotion: defineBrowserCommand(
                async ({ page }, value: 'reduce' | null) => {
                  await page.emulateMedia({ reducedMotion: value ?? 'no-preference' });
                },
              ),
            },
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
