import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { Page } from 'playwright';

import type * as Hydrate from './hydrate-entry.mjs';
import { SSR_WORKSPACE_ROOT } from './ssr-fixture-inputs.ts';

const fixtureUrl = 'http://ssr.test/';
const stylesheetPath = '/tokens/';
const hydrateUrl = new URL('../dist/hydrate/index.mjs', import.meta.url).href;

/** Serve documents to the browser's HTML parser without a listener or authored scripts. */
export async function firstPaintDocuments(page: Page) {
  const renderer: typeof Hydrate = await import(/* @vite-ignore */ hydrateUrl);
  let document = '';
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.href === fixtureUrl) {
      await route.fulfill({ contentType: 'text/html; charset=utf-8', body: document });
    } else if (
      url.origin === new URL(fixtureUrl).origin &&
      /^\/tokens\/[a-z\d-]+\.css$/u.test(url.pathname)
    ) {
      const file = join(
        SSR_WORKSPACE_ROOT,
        'packages/tokens/dist/css',
        url.pathname.slice(stylesheetPath.length),
      );
      await route.fulfill({ contentType: 'text/css; charset=utf-8', body: await readFile(file) });
    } else {
      await route.abort();
    }
  });

  async function load(html: string) {
    document = html;
    await page.goto(fixtureUrl, { waitUntil: 'load' });
  }

  return {
    load,
    renderToString: renderer.renderToString,
    async render(input: string, shadow: 'declarative-shadow-dom' | 'scoped') {
      const result = await renderer.renderToString(input, {
        fullDocument: true,
        removeUnusedStyles: false,
        serializeShadowRoot: shadow,
      });
      const links = renderer
        .tokenStylesheets(result.components.map(({ tag }) => tag))
        .map(
          (specifier) =>
            `<link rel="stylesheet" href="${stylesheetPath}${specifier.split('/').at(-1)}.css">`,
        )
        .join('');
      if (!result.html) throw new Error('Expected a first-paint document');
      await load(result.html.replace(/<\/head>(?=\s*<body\b)/u, links + '</head>'));
    },
  };
}
