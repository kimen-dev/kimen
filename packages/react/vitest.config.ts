import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { defineBrowserCommand, playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Serve the built Elements fixture to browser tests.
import { loaderBrowserPlugin } from '../elements/scripts/loader-browser-plugin.mjs';

const cacheRoot = process.env['KIMEN_WORKTREE_CACHE_ROOT'] ?? process.env['KIMEN_CACHE_ROOT'];
const peerPath = process.env['KIMEN_REACT_TEST_PEER_ROOT'];
const peerRoot = peerPath ? realpathSync(peerPath) : undefined;
const peer = peerRoot ? createRequire(join(peerRoot, 'package.json')) : undefined;
if (peer) {
  for (const name of ['react', 'react-dom']) {
    const { version } = peer(`${name}/package.json`) as { version: string };
    if (!version.startsWith('18.')) throw new Error(`The browser peer fixture requires ${name} 18`);
  }
}
const peerImports = [
  ['react', /^react$/u],
  ['react/jsx-runtime', /^react\/jsx-runtime$/u],
  ['react/jsx-dev-runtime', /^react\/jsx-dev-runtime$/u],
  ['react-dom', /^react-dom$/u],
  ['react-dom/client', /^react-dom\/client$/u],
  // Node's resolver selects server.node for the bare server subpath.
  ['react-dom/server.browser', /^react-dom\/server$/u],
] as const;
const peerViteConfig =
  peer && peerRoot
    ? {
        resolve: {
          alias: peerImports.map(([specifier, find]) => ({
            find,
            replacement: peer.resolve(specifier),
          })),
        },
        server: {
          fs: { allow: [fileURLToPath(new URL('../..', import.meta.url)), peerRoot] },
        },
      }
    : {};
const reactMajor = peer ? '18' : '19';
const define = { __KIMEN_EXPECTED_REACT_MAJOR__: JSON.stringify(reactMajor) };
const cacheDir = cacheRoot ? join(cacheRoot, 'vite', `react-wrapper-${reactMajor}`) : undefined;
const hydrationFixture = fileURLToPath(
  new URL('./tests/fixtures/render-hydration.mjs', import.meta.url),
);
const coldCacheExample = 'tests/react-guide-cold-cache.browser.spec.tsx';
const engine = process.env['KIMEN_BROWSER_ENGINE'] ?? 'chromium';
if (engine !== 'chromium' && engine !== 'firefox' && engine !== 'webkit') {
  throw new Error(`Unsupported React wrapper browser: ${engine}`);
}

// Run one real browser per invocation and run structural scenarios in Node.
export default defineConfig({
  ...(cacheDir ? { cacheDir } : {}),
  ...peerViteConfig,
  define,
  optimizeDeps: {
    include: [
      '@stencil/core/internal/client',
      'react',
      'react-dom',
      'react-dom/client',
      'react-dom/server',
    ],
  },
  test: {
    projects: [
      {
        plugins: [loaderBrowserPlugin()],
        ...(cacheDir ? { cacheDir } : {}),
        ...peerViteConfig,
        define,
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
              renderHydrationFixture: defineBrowserCommand(() => {
                const output = execFileSync(process.execPath, [hydrationFixture], {
                  encoding: 'utf8',
                });
                return JSON.parse(output) as { version: string; markup: string };
              }),
            },
            instances: [{ browser: engine, fileParallelism: false }],
          },
        },
      },
      {
        extends: './tests/examples/vitest-browser.config.ts',
        ...peerViteConfig,
        define,
        cacheDir: join(cacheRoot ?? tmpdir(), 'vite', 'react-guide', reactMajor, randomUUID()),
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
