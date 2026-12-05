// @spec:110-ki-sources
import { expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { additionalIdnaUrls, idnaUrls, networkPathSource } from './fixtures/idna-hosts.js';
import { sourcesFixture } from './sources-fixture.js';

const fixture = sourcesFixture();
// Reuse the WPT inputs to exercise each browser's own URL implementation.
const cases = [...idnaUrls.map(([input]) => input), ...additionalIdnaUrls, networkPathSource].map(
  (input, index) => {
    const number = String(index + 1);
    return { input, id: `idna-${number}`, title: `Source ${number} (${JSON.stringify(input)})` };
  },
);

function parseInBrowser(input: string, base: string): URL | null {
  try {
    return new URL(input, base);
  } catch {
    return null;
  }
}

it('S2 S4 renders the source links and hostnames accepted by the browser URL parser', async () => {
  const list = document.createElement('ki-sources');
  list.setAttribute('open', '');
  const sources = cases.map(({ input, id, title }) => {
    const source = document.createElement('ki-source');
    source.id = id;
    source.title = title;
    source.setAttribute('href', input);
    return source;
  });
  list.append(...sources);
  fixture.append(list);

  const expected = cases.flatMap(({ input, title }) => {
    const url = parseInBrowser(input, list.baseURI);
    return url ? [{ title, hostname: url.hostname, href: url.href }] : [];
  });

  await expect.element(page.getByRole('list')).toBeVisible();
  await expect
    .poll(() =>
      Array.from(list.shadowRoot?.querySelectorAll('[part="source"]') ?? [], (card) => ({
        title: card.querySelector('[part="title"]')?.textContent,
        hostname: card.querySelector('[part="domain"]')?.textContent,
        href: card instanceof HTMLAnchorElement ? card.href : undefined,
      })),
    )
    .toEqual(expected);
});
