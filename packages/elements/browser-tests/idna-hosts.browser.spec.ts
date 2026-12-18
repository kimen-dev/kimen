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

it.each([
  ['https://bücher.example/', 'xn--bcher-kva.example', 'https://xn--bcher-kva.example/'],
  ['https://xn--bcher-kva.example:443/', 'xn--bcher-kva.example', 'https://xn--bcher-kva.example/'],
  ['https://раypal.example/', 'xn--ypal-43d9g.example', 'https://xn--ypal-43d9g.example/'],
  ['https://[2001:0db8:0:0:0:0:0:1]:8443/', '[2001:db8::1]', 'https://[2001:db8::1]:8443/'],
])(
  'S2 S9 displays the canonical hostname and destination for %s',
  async (href, hostname, destination) => {
    const list = document.createElement('ki-sources');
    const source = document.createElement('ki-source');
    source.id = 'publication';
    source.title = 'Publication';
    source.setAttribute('href', href);
    list.append(source);
    fixture.append(list);

    await page.getByText('1 source', { exact: true }).click();
    const link = page.getByRole('link', { name: 'Publication', exact: true });
    await expect.element(link).toBeVisible();
    await expect.element(page.getByText(hostname, { exact: true })).toBeVisible();
    await expect.element(link).toHaveAccessibleDescription(hostname);
    expect((link.element() as HTMLAnchorElement).href).toBe(destination);
  },
);

it('S4 omits an internationalized source with an invalid joiner and keeps valid sources', async () => {
  fixture.innerHTML = `
    <ki-sources open>
      <ki-source id="valid" title="Publication" href="https://bücher.example/"></ki-source>
      <ki-source id="invalid" title="Invalid source" href="https://a\u200cb.example/"></ki-source>
    </ki-sources>`;

  await expect.element(page.getByText('1 source', { exact: true })).toBeVisible();
  await expect.element(page.getByRole('link', { name: 'Publication' })).toBeVisible();
  await expect.element(page.getByRole('link', { name: 'Invalid source' })).not.toBeInTheDocument();
});
