// @spec:185-ki-data-table
// @spec:224-ki-filter-bar
import { afterAll, beforeAll, expect, it } from 'vitest';
import { commands, page } from 'vitest/browser';
import { installKimen, mount, uninstallKimen, unmountAll } from './modes';

const { emulateHoverCapability } = commands as unknown as {
  emulateHoverCapability: (value: 'none' | null) => Promise<boolean>;
};

beforeAll(installKimen);
afterAll(async () => {
  unmountAll();
  await emulateHoverCapability(null);
  await uninstallKimen();
});

it('paints typed data search at 13px with a fine pointer and 16px on touch', async () => {
  const fixture = await mount('<ki-data-table></ki-data-table><ki-filter-bar></ki-filter-bar>');
  expect(matchMedia('(pointer: fine)').matches).toBe(true);
  const searches = page.elementLocator(fixture).getByRole('searchbox');
  for (const search of searches.all()) await search.fill('billing');
  const textSizes = () => searches.elements().map((input) => getComputedStyle(input).fontSize);
  expect(textSizes()).toEqual(['13px', '13px']);

  expect(await emulateHoverCapability('none')).toBe(true);
  await expect.poll(() => matchMedia('(pointer: coarse)').matches).toBe(true);
  expect(textSizes()).toEqual(['16px', '16px']);
});
