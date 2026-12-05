import { existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { defineBrowserCommand } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

// Reuse Playwright commands and media emulation from the component harness.
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser harness.
import elements from '../elements/vitest.browser.config.js';

const root = fileURLToPath(new URL('./browser-tests', import.meta.url));
const engine = process.env['KIMEN_BROWSER_ENGINE'] ?? 'chromium';
if (engine !== 'chromium' && engine !== 'firefox' && engine !== 'webkit')
  throw new Error('Unsupported Animation browser engine');
const cache = process.env['KIMEN_WORKTREE_CACHE_ROOT'] ?? process.env['KIMEN_CACHE_ROOT'];
const screenshot = (file: string, name: string, browser: string, platform: string): string =>
  join(root, '__screenshots__', basename(file), `${name}-${browser}-${platform}.png`);
const browser = elements.test?.browser;
const requireElements = createRequire(new URL('../elements/package.json', import.meta.url));

export default defineConfig({
  ...(cache ? { cacheDir: join(cache, `vite/animation-browser-${engine}`) } : {}),
  ...(elements.plugins ? { plugins: elements.plugins } : {}),
  // The shared gallery inventory reaches Elements' axe helper through its
  // fixtures. Resolve it from Elements so a cold visual run can prebundle it.
  resolve: { alias: { 'axe-core': requireElements.resolve('axe-core') } },
  optimizeDeps: {
    include: [...(elements.optimizeDeps?.include ?? []), 'axe-core'],
  },
  test: {
    name: `animation-browser-${engine}`,
    include: ['browser-tests/**/*.browser.spec.ts'],
    exclude: [
      ...(process.platform === 'linux' || process.env['KIMEN_RUN_VISUALS'] === '1'
        ? []
        : ['**/*.visual*.browser.spec.ts']),
      // These files compare authored Chromium captures. Mixed files
      // register their portable assertions in all three engines.
      ...(engine === 'chromium'
        ? []
        : [
            'browser-tests/code-ai-reference.browser.spec.ts',
            'browser-tests/compare-references.browser.spec.ts',
            'browser-tests/compose-time-reference.browser.spec.ts',
            'browser-tests/mechanisms-reference.browser.spec.ts',
            'browser-tests/quantities-reference.browser.spec.ts',
            'browser-tests/scene-mechanisms-reference.browser.spec.ts',
            'browser-tests/video-systems-reference.browser.spec.ts',
          ]),
    ],
    browser: {
      ...browser,
      enabled: true,
      instances: [{ browser: engine, fileParallelism: false }],
      expect: {
        toMatchScreenshot: {
          resolveScreenshotPath: ({ arg, browserName, platform, testFileName }) =>
            screenshot(testFileName, arg, browserName, platform),
        },
      },
      commands: {
        ...browser?.commands,
        captureScenePng: defineBrowserCommand(async ({ iframe }) =>
          (await iframe.locator('ki-scene-process').screenshot({ scale: 'css' })).toString(
            'base64',
          ),
        ),
        referenceGateArmed: defineBrowserCommand(
          async () => process.env['KIMEN_REQUIRE_ANIMATION_BASELINES'] === '1',
        ),
        visualGateStatus: defineBrowserCommand(async ({ project, testPath }, name: string) => {
          if (!testPath) throw new Error('Missing Animation visual spec path');
          const directory = join(root, '__screenshots__', basename(testPath));
          const required = process.env['KIMEN_REQUIRE_RELEASE_VISUALS'] === '1';
          return {
            armed:
              process.env['KIMEN_REQUIRE_ANIMATION_BASELINES'] === '1' &&
              (required ||
                (existsSync(directory) &&
                  readdirSync(directory).some((file) => file.endsWith('-linux.png')))),
            baselineExists: existsSync(
              screenshot(testPath, name, project.config.browser.name, process.platform),
            ),
            required,
            updateMode: project.serializedConfig.snapshotOptions.updateSnapshot,
          };
        }),
      },
    },
  },
});
