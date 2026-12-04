import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';

import { defineBrowserCommand } from '@vitest/browser-playwright';
import type { BrowserContextOptions, Page } from 'playwright';
import type { Plugin } from 'vitest/config';

import {
  SENTINEL_INERT,
  SSR_ARTIFACT,
  SSR_FIXTURE_PATH,
  SSR_SCRIPT_PATH,
  type SsrMode,
} from './ssr-fixtures.ts';

const fixtureUrl = new URL(`../../../${SSR_ARTIFACT}`, import.meta.url);
const tokenCss = new URL('../../tokens/dist/css/', import.meta.url);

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

export function ssrFixturePlugin(): Plugin {
  let artifact: { html: string; script: string };
  try {
    artifact = JSON.parse(readFileSync(fixtureUrl, 'utf8')) as typeof artifact;
  } catch (error) {
    throw new Error('Run ssr-probe.mjs --prepare-browser before enabling the SSR pilot', {
      cause: error,
    });
  }
  const assets = new Map([
    [SSR_FIXTURE_PATH, { body: artifact.html, mime: 'text/html' }],
    [SSR_SCRIPT_PATH, { body: artifact.script, mime: 'text/javascript' }],
    [
      '/__kimen_ssr__/core.css',
      {
        body: readFileSync(new URL('core.css', tokenCss), 'utf8'),
        mime: 'text/css',
      },
    ],
    [
      '/__kimen_ssr__/badge.css',
      {
        body: readFileSync(new URL('ki-badge.css', tokenCss), 'utf8'),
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

      let releaseScripts: (() => void) | undefined;
      if (mode === 'delayed') {
        const released = new Promise<void>((resolve) => {
          releaseScripts = resolve;
        });
        await fixture.route(scriptUrl, async (route) => {
          await released;
          await route.continue();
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
        const link = fixture.getByRole('link', { name: 'Read details' });
        const before = mode === 'normal' ? undefined : await checkBadge(fixture);

        if (before && (await sentinel.textContent()) !== SENTINEL_INERT) {
          throw new Error('The sentinel ran before scripts were enabled');
        }
        if (mode === 'delayed') {
          const originalHost = await host.elementHandle();
          const originalPart = await part.elementHandle();
          if ((await host.getAttribute('s-id')) === null) {
            throw new Error('The badge upgraded before the native action');
          }
          await link.click();
          // The held module keeps the load event pending after a same-document navigation.
          await fixture.waitForURL(`${url.href}#details`, { waitUntil: 'commit' });
          releaseScripts?.();
          await waitForBadgeUpgrade(fixture);
          return {
            ...(await checkBadge(fixture)),
            sentinel: await sentinel.textContent(),
            destination: new URL(fixture.url()).hash,
            sameHost: await host.evaluate((node, previous) => node === previous, originalHost),
            samePart: await part.evaluate((node, previous) => node === previous, originalPart),
            sameAppearance: isDeepStrictEqual(before?.appearance, await badgeAppearance(fixture)),
            errors,
          };
        }

        if (mode === 'normal') {
          await waitForBadgeUpgrade(fixture);
        }
        const previous = fixture.getByRole('button', { name: 'Previous control' });
        const next = fixture.getByRole('button', { name: 'Next control' });
        await previous.focus();
        await fixture.keyboard.press('Tab');
        return {
          ...(before ?? (await checkBadge(fixture))),
          sentinel: await sentinel.textContent(),
          skippedBadgeOnTab: await next.evaluate((button) => document.activeElement === button),
          errors,
        };
      } finally {
        releaseScripts?.();
      }
    },
  );
});
