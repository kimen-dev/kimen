// @spec:264-kimen-animation-foundation
import { animationCatalog } from '@kimen/catalog/animation';
import { afterEach, expect, it } from 'vitest';
import { page } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Test the shipped Animation bundle.
import { defineCustomElement } from '../../animation/dist/components/ki-scene-process.js';
import { createA2uiAdapter, KIMEN_A2UI_ANIMATION_V091_CATALOG_ID } from '../src/index.js';

const spec = {
  type: 'process',
  data: { items: [{ label: 'Code' }, { label: 'Build' }] },
  say: ['Code is ready', 'The code gets built', 'Done'],
};
afterEach(() => {
  document.body.replaceChildren();
});

it('S13 registers and plays the 0.9.1 Animation extension through the guard', async () => {
  defineCustomElement();
  const surface = document.createElement('main');
  document.body.append(surface);
  const adapter = createA2uiAdapter({ catalog: animationCatalog, surface });
  expect(
    adapter.apply({
      version: 'v0.9.1',
      createSurface: { surfaceId: 's', catalogId: KIMEN_A2UI_ANIMATION_V091_CATALOG_ID },
    }).ok,
  ).toBe(true);
  const component = {
    id: 'root',
    component: 'KiSceneProcess',
    props: { spec: JSON.stringify(spec), autoplay: false },
  };
  expect(
    adapter.apply({
      version: 'v0.9.1',
      updateComponents: { surfaceId: 's', components: [component] },
    }).ok,
  ).toBe(true);
  await expect.element(page.getByRole('img', { name: 'Process' })).toBeVisible();
  await page.getByRole('button', { name: 'Next step' }).click();
  await expect.element(page.getByText('The code gets built')).toBeVisible();
});
