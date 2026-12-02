// @spec:274-animation-explainer
import { animationCatalog } from '@kimen/catalog/animation';
import { afterEach, expect, it } from 'vitest';
import { page } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only host token assets.
import tokens from '../../tokens/dist/css/tokens.css?raw';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Test the shipped Animation bundle.
import { defineCustomElement } from '../../animation/dist/components/ki-explainer.js';
import { createA2uiAdapter, KIMEN_A2UI_ANIMATION_V091_CATALOG_ID } from '../src/index.js';

afterEach(() => {
  document.body.replaceChildren();
});

it('S10 plays a guarded explainer in the Animation extension', async () => {
  defineCustomElement();
  const style = document.createElement('style');
  style.textContent = typeof tokens === 'string' ? tokens : '';
  document.body.append(style);
  const surface = document.createElement('main');
  document.body.append(surface);
  const adapter = createA2uiAdapter({ catalog: animationCatalog, surface });
  expect(
    adapter.apply({
      version: 'v0.9.1',
      createSurface: { surfaceId: 's', catalogId: KIMEN_A2UI_ANIMATION_V091_CATALOG_ID },
    }).ok,
  ).toBe(true);
  const scene = {
    type: 'process',
    data: { items: [{ label: 'Code' }, { label: 'Build' }] },
    say: ['Code is ready', 'The code gets built', 'Done'],
  };
  const spec = { title: 'Release', frame: { aspect: '16:9', fps: 30 }, scenes: [scene] };
  expect(
    adapter.apply({
      version: 'v0.9.1',
      updateComponents: {
        surfaceId: 's',
        components: [
          {
            id: 'root',
            component: 'KiExplainer',
            props: { spec: JSON.stringify(spec), autoplay: false },
          },
        ],
      },
    }).ok,
  ).toBe(true);
  await expect.element(page.getByRole('img', { name: 'Process' })).toBeVisible();
  await page.getByRole('button', { name: 'Next step' }).click();
  await expect.element(page.getByText('The code gets built')).toBeVisible();
});
