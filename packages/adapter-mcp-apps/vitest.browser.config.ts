import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';

import { defineBrowserCommand, playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

// Reuse the repository's existing axe install in the elements test harness.
const requireElements = createRequire(new URL('../elements/package.json', import.meta.url));

const cacheRoot = process.env['KIMEN_WORKTREE_CACHE_ROOT'] ?? process.env['KIMEN_CACHE_ROOT'];
const cacheDir = cacheRoot ? join(cacheRoot, 'vite/adapter-mcp-apps-browser') : undefined;

// The packaged surface document is only proven where it runs: inside a
// sandboxed frame of a real engine, driven by nothing but `postMessage`
// (spec 030 S16–S19). happy-dom cannot say whether a custom element is
// registered, whether its shadow tree is styled by the tokens, or whether the
// document's own content policy lets it work at all. Same Playwright channel
// selection as the elements, wrapper and catalog harnesses.
const requestedEngine = process.env['KIMEN_MCP_APPS_BROWSER_ENGINE'];
const engine =
  requestedEngine === 'firefox' || requestedEngine === 'webkit' ? requestedEngine : 'chromium';

export default defineConfig({
  ...(cacheDir ? { cacheDir } : {}),
  optimizeDeps: {
    // The host double imports the adapter's public entry, which reaches the
    // catalog validator; the reference host (spec 040 S15) is the SDK's own
    // AppBridge. Pre-bundled up front so a cold cache never reloads a running
    // spec.
    include: ['@kimen/catalog > zod', '@modelcontextprotocol/ext-apps/app-bridge'],
  },
  test: {
    name: 'adapter-mcp-apps-browser',
    include: ['browser-tests/**/*.browser.spec.ts'],
    // Spec 165 S7 embeds a subset document that no profile publishes.
    globalSetup: [
      'browser-tests/subset-documents.global-setup.mjs',
      'browser-tests/consumer-catalog.global-setup.mjs',
    ],
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(engine === 'chromium' ? { launchOptions: { channel: engine } } : {}),
      screenshotFailures: false,
      instances: [{ browser: engine, fileParallelism: false }],
      commands: {
        applyBlockTheme: defineBrowserCommand(
          async ({ page }, frameName: string, theme: string) => {
            const frame = page.frame({ name: frameName });
            if (frame === null) throw new Error(`Missing browser fixture ${frameName}`);
            const css = await readFile(
              requireElements.resolve('@kimen/tokens/css/material3'),
              'utf8',
            );
            await frame.evaluate(
              ({ css, theme }) => {
                const sheet = new CSSStyleSheet();
                sheet.replaceSync(css);
                document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
                document.documentElement.setAttribute('data-ki-theme', theme);
              },
              { css, theme },
            );
          },
        ),
        scanBlockAccessibility: defineBrowserCommand(async ({ page }, frameName: string) => {
          const frame = page.frame({ name: frameName });
          if (frame === null) throw new Error(`Missing browser fixture ${frameName}`);
          await frame.evaluate(
            await readFile(requireElements.resolve('axe-core/axe.min.js'), 'utf8'),
          );
          // Card entrance opacity lowers the apparent contrast of the fields
          // inside it. Audit the resting colors, as the elements contract does.
          await page.emulateMedia({ reducedMotion: 'reduce' });
          try {
            return await frame.evaluate(async () => {
              const { axe } = window as Window & {
                axe?: {
                  run(): Promise<{ violations: { id: string; nodes: { target: unknown }[] }[] }>;
                };
              };
              if (axe === undefined) throw new Error('axe did not load');
              const { violations } = await axe.run();
              return violations.map(({ id, nodes }) => ({
                id,
                targets: nodes.map(({ target }) => target),
              }));
            });
          } finally {
            await page.emulateMedia({ reducedMotion: 'no-preference' });
          }
        }),
        // `null` restores the suite baseline (no-preference), never the
        // machine's own Reduce Motion setting: the elements harness rule.
        emulateReducedMotion: defineBrowserCommand(
          async ({ page }, reducedMotion: 'reduce' | 'no-preference' | null) => {
            await page.emulateMedia({ reducedMotion: reducedMotion ?? 'no-preference' });
          },
        ),
      },
    },
  },
});
