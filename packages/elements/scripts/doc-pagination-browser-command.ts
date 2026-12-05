import { fileURLToPath } from 'node:url';
import { defineBrowserCommand } from '@vitest/browser-playwright';
import type { DocPaginationMode } from '../browser-tests/doc-example-command.d.ts';

export const followDocPagination = defineBrowserCommand(
  async ({ page }, html: string, mode: DocPaginationMode) => {
    const browser = page.context().browser();
    if (!browser) throw new Error('The guide pagination needs a browser context');
    const context = await browser.newContext({
      javaScriptEnabled: mode !== 'script-free',
      viewport: { width: 900, height: 600 },
    });
    const fixture = new URL('/__kimen_guide_pagination__.html', page.url());
    const sheet = new URL('/__kimen_guide_tokens__.css', fixture);
    try {
      await context.route(sheet.href, (route) =>
        route.fulfill({
          contentType: 'text/css',
          path: fileURLToPath(new URL('../../tokens/dist/css/tokens.css', import.meta.url)),
        }),
      );
      await context.route(fixture.href, (route) =>
        route.fulfill({
          contentType: 'text/html',
          body: `<!doctype html><html lang="es"><meta charset="utf-8">
            <title>Páginas del catálogo</title><link rel="stylesheet" href="${sheet.pathname}">
            <main>${html}</main>
            <script type="module">
              import { defineCustomElement } from '/kimen-loader-fixture/dist/components/ki-pagination.js';
              defineCustomElement();
            </script>`,
        }),
      );
      await context.route(
        (url) => url.origin === fixture.origin && url.pathname === '/catalog',
        (route) => route.fulfill({ contentType: 'text/html', body: '<title>Catalog</title>' }),
      );

      const example = await context.newPage();
      await example.goto(fixture.href);
      const pagination = example.locator('ki-pagination');
      if (mode !== 'script-free') {
        await pagination.getByRole('navigation', { name: 'Páginas del catálogo' }).waitFor();
      }
      const template = mode === 'template';
      const previous = pagination.getByRole('link', {
        name: template ? 'Página anterior' : 'Anterior',
        exact: true,
      });
      const next = pagination.getByRole('link', {
        name: template ? 'Página siguiente' : 'Siguiente',
        exact: true,
      });
      const numbered = pagination.getByRole('link', { name: 'Página 3', exact: true });
      const authored = {
        language: await pagination.getAttribute('lang'),
        registered: await pagination.evaluate((host) => host.matches(':defined')),
        linkCount: await pagination.getByRole('link').count(),
        buttonCount: await pagination.getByRole('button').count(),
        previous: {
          rel: await previous.getAttribute('rel'),
          href: await previous.getAttribute('href'),
        },
        next: { rel: await next.getAttribute('rel'), href: await next.getAttribute('href') },
        numberedHref: await numbered.getAttribute('href'),
      };
      await next.press('Enter');
      await example.waitForURL((url) => url.pathname === '/catalog');
      return { ...authored, destination: example.url() };
    } finally {
      await context.close();
    }
  },
);
