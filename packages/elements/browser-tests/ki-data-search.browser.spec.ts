// @spec:185-ki-data-table
// @spec:224-ki-filter-bar
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { installKimen, mount, uninstallKimen, unmountAll } from './modes';

beforeAll(installKimen);
afterEach(unmountAll);
afterAll(uninstallKimen);

it.each(['ki-data-table', 'ki-filter-bar'])(
  'keeps native clear paint out of %s search',
  async (tag) => {
    await mount(`<${tag}></${tag}>`);
    const search = page.getByRole('searchbox');
    await search.fill('billing');
    await expect.element(search).toHaveValue('billing');
    await expect.element(search).toHaveAttribute('type', 'search');
    const input = search.element();
    const root = input.getRootNode();
    if (!(root instanceof ShadowRoot)) throw new Error('Expected the search field shadow root');
    if (CSS.supports('selector(::-webkit-search-cancel-button)')) {
      const before = await page.screenshot({ element: input, save: false });
      const override = document.createElement('style');
      override.textContent = 'input::-webkit-search-cancel-button { display: none; }';
      root.append(override);
      const withoutNativeClear = await page.screenshot({ element: input, save: false });
      expect(before === withoutNativeClear, 'search paint without the browser clear icon').toBe(
        true,
      );
    }
  },
);
