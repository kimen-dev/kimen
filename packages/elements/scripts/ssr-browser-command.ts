import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';

import { defineBrowserCommand } from '@vitest/browser-playwright';
import type { BrowserContextOptions, Page } from 'playwright';
import type { Plugin } from 'vitest/config';

import { SSR_WORKSPACE_ROOT, badgeInputHash, readBadgeArtifact } from './ssr-fixture-inputs.ts';
import {
  SENTINEL_INERT,
  SSR_ARTIFACT,
  SSR_FIXTURE_PATH,
  SSR_SCRIPT_PATH,
  type SsrMode,
} from './ssr-fixtures.ts';

export async function withIsolatedPage<T>(
  page: Page,
  options: BrowserContextOptions,
  run: (fixturePage: Page) => Promise<T>,
): Promise<T> {
  const browser = page.context().browser();
  if (browser === null) throw new Error('Expected a Playwright browser');
  const context = await browser.newContext(options);
  try {
    return await run(await context.newPage());
  } finally {
    await context.close();
  }
}

export function ssrFixturePlugin(workspace = SSR_WORKSPACE_ROOT): Plugin {
  const tokenCss = join(workspace, 'packages/tokens/dist/css');
  let serialized: string;
  try {
    serialized = readFileSync(join(workspace, SSR_ARTIFACT), 'utf8');
  } catch (error) {
    throw new Error('Run ssr-probe.mjs --prepare-browser before enabling the SSR pilot', {
      cause: error,
    });
  }
  const artifact = readBadgeArtifact(serialized, badgeInputHash(workspace));
  const assets = new Map([
    [SSR_FIXTURE_PATH, { body: artifact.html, mime: 'text/html' }],
    [SSR_SCRIPT_PATH, { body: artifact.script, mime: 'text/javascript' }],
    [
      '/__kimen_ssr__/core.css',
      {
        body: readFileSync(join(tokenCss, 'core.css'), 'utf8'),
        mime: 'text/css',
      },
    ],
    [
      '/__kimen_ssr__/badge.css',
      {
        body: readFileSync(join(tokenCss, 'ki-badge.css'), 'utf8'),
        mime: 'text/css',
      },
    ],
  ]);

  return {
    name: 'kimen-ssr-fixtures',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = request.url?.split('?', 1)[0] ?? '';
        const asset = assets.get(path);
        if (!asset) return next();
        response.setHeader('Cache-Control', 'no-store');
        response.setHeader('Content-Type', `${asset.mime}; charset=utf-8`);
        response.end(asset.body);
      });
    },
  };
}

async function badgeAppearance(page: Page) {
  return page.locator('ki-badge [part="badge"]').evaluate((part) => {
    const { display, backgroundColor, color, fontSize, blockSize } = getComputedStyle(part);
    return { display, backgroundColor, color, fontSize, blockSize };
  });
}

async function checkBadge(page: Page) {
  const part = page.locator('ki-badge [part="badge"]');
  await part.waitFor({ state: 'visible' });
  const appearance = await badgeAppearance(page);
  const accessibility = await page.locator('main').ariaSnapshot();
  return { appearance, accessibleText: accessibility.includes('Ready') };
}

async function waitForBadgeUpgrade(page: Page) {
  await page.waitForFunction(() => {
    const badge = document.querySelector('ki-badge');
    return customElements.get('ki-badge') !== undefined && badge?.hasAttribute('s-id') === false;
  });
}

interface BadgeFixtureWindow extends Window {
  __kimenSsrBadgeNodes?: { host: Element | null; part: Element | null };
}

async function assertBadgeInert(page: Page, stage: string) {
  const state = await page.evaluate(() => ({
    sentinel: document.getElementById('script-sentinel')?.textContent,
    registered: customElements.get('ki-badge') !== undefined,
    hasHydrationId: document.querySelector('ki-badge')?.hasAttribute('s-id'),
  }));
  if (state.sentinel !== SENTINEL_INERT || state.registered || !state.hasHydrationId) {
    throw new Error(`The sentinel or badge registration changed ${stage}`);
  }
}

export const ssrBadgePilot = defineBrowserCommand(async ({ page }, mode: SsrMode) => {
  const url = new URL(SSR_FIXTURE_PATH, page.url());
  const scriptUrl = new URL(SSR_SCRIPT_PATH, url).href;
  return withIsolatedPage(
    page,
    { javaScriptEnabled: mode !== 'disabled', colorScheme: 'light', reducedMotion: 'reduce' },
    async (fixture) => {
      const errors: string[] = [];
      fixture.on('pageerror', (error) => errors.push(error.message));
      fixture.on('console', (message) => {
        if (message.type() === 'error' || message.type() === 'warning') errors.push(message.text());
      });

      let finishScriptGate: ((load: boolean) => void) | undefined;
      if (mode === 'delayed') {
        const loadScript = new Promise<boolean>((resolve) => {
          finishScriptGate = resolve;
        });
        await fixture.route(scriptUrl, async (route) => {
          if (await loadScript) await route.continue();
          else await route.abort();
        });
      }

      try {
        const response = await fixture.goto(url.href, {
          waitUntil: mode === 'delayed' ? 'commit' : 'load',
        });
        if (!response?.ok()) throw new Error(`SSR fixture returned HTTP ${response?.status()}`);
        if (mode === 'delayed') {
          // Wait for CSS without waiting for the module held at the route.
          await fixture.waitForFunction(() =>
            Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')).every(
              (link) => link.sheet !== null,
            ),
          );
        }

        const host = fixture.locator('ki-badge');
        const part = fixture.locator('ki-badge [part="badge"]');
        const sentinel = fixture.locator('#script-sentinel');
        const before = mode === 'normal' ? undefined : await checkBadge(fixture);
        const original =
          mode === 'normal'
            ? undefined
            : {
                host: await host.elementHandle(),
                part: await part.elementHandle(),
              };

        if (mode !== 'normal') await assertBadgeInert(fixture, 'before interaction');
        if (mode === 'delayed') {
          await fixture.getByRole('link', { name: 'Read details' }).click();
          // The held module keeps the load event pending after a same-document navigation.
          await fixture.waitForURL(`${url.href}#details`, { waitUntil: 'commit' });
          await assertBadgeInert(fixture, 'after the native action');
          finishScriptGate?.(true);
        }

        if (mode !== 'disabled') await waitForBadgeUpgrade(fixture);

        const previous = fixture.getByRole('button', { name: 'Previous control' });
        const next = fixture.getByRole('button', { name: 'Next control' });
        await previous.focus();
        await fixture.keyboard.press('Tab');

        const identity =
          original === undefined
            ? await fixture.evaluate(() => {
                const initial = (window as BadgeFixtureWindow).__kimenSsrBadgeNodes;
                const host = document.querySelector('ki-badge');
                const part = host?.shadowRoot?.querySelector('[part="badge"]');
                return {
                  sameHost: host !== null && host === initial?.host,
                  samePart: part != null && part === initial?.part,
                };
              })
            : {
                sameHost: await host.evaluate((node, previous) => node === previous, original.host),
                samePart: await part.evaluate((node, previous) => node === previous, original.part),
              };
        const after = await checkBadge(fixture);
        return {
          ...after,
          ...identity,
          sentinel: await sentinel.textContent(),
          skippedBadgeOnTab: await next.evaluate((button) => document.activeElement === button),
          ...(mode === 'delayed'
            ? {
                destination: new URL(fixture.url()).hash,
                sameAppearance: isDeepStrictEqual(before?.appearance, after.appearance),
              }
            : {}),
          errors,
        };
      } finally {
        finishScriptGate?.(false);
      }
    },
  );
});
