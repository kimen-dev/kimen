// @spec:301-catalog-host-options
import { expect, it } from 'vitest';
import { page } from 'vitest/browser';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Exercise the published reference components.
import { defineCustomElement as defineCitation } from '../../elements/dist/components/ki-citation.js';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Exercise the published reference components.
import { defineCustomElement as defineSource } from '../../elements/dist/components/ki-source.js';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Exercise the published reference components.
import { defineCustomElement as defineSources } from '../../elements/dist/components/ki-sources.js';
import { renderUiSpec } from '../src/index.js';

it('S9 resolves a guarded citation by the offered source-id and ref', async () => {
  defineCitation();
  defineSource();
  defineSources();
  const surface = document.createElement('section');
  document.body.append(surface);
  try {
    expect(
      renderUiSpec(
        {
          version: 1,
          root: {
            component: 'ki-card',
            slots: {
              '': [
                { component: 'ki-citation', props: { ref: 'methods' } },
                {
                  component: 'ki-sources',
                  slots: {
                    '': [
                      {
                        component: 'ki-source',
                        id: 'a-different-node-id',
                        props: {
                          'source-id': 'methods',
                          title: 'Methods',
                          href: 'https://example.org/methods',
                        },
                      },
                    ],
                  },
                },
              ],
            },
          },
        },
        { closedTree: true, surface },
      ).ok,
    ).toBe(true);
    await expect.element(page.getByRole('link', { name: 'Source 1: Methods' })).toBeVisible();
  } finally {
    surface.remove();
  }
});
