import { type ActionEvent, renderUiSpec } from '@kimen/catalog';
import { afterEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { createKimenSurfaceResource } from '../src/index.js';

const FRAME_TITLE = 'Guarded filter and navigation';

afterEach(() => {
  document.querySelector(`iframe[title="${FRAME_TITLE}"]`)?.remove();
});

it('dispatches the live shell and filter states after operating the real components', async () => {
  const frame = document.createElement('iframe');
  frame.title = FRAME_TITLE;
  frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms');
  frame.style.inlineSize = '900px';
  frame.style.blockSize = '480px';
  frame.srcdoc = createKimenSurfaceResource('app-shell-filter-bar').text;
  document.body.append(frame);
  const view = frame.contentWindow as (Window & typeof globalThis) | null;
  if (!view) throw new Error('Surface frame did not open');
  await expect.poll(() => view.customElements.get('ki-app-shell')).toBeDefined();
  const surface = view.document.createElement('div');
  view.document.body.replaceChildren(surface);

  const onAction = vi.fn<(event: ActionEvent) => void>();
  expect(
    renderUiSpec(
      {
        version: 1,
        actions: ['collapse', 'filter'],
        root: {
          component: 'ki-app-shell',
          props: { collapsed: false },
          action: 'collapse',
          slots: {
            nav: [
              {
                component: 'ki-sidebar',
                props: { label: 'Routes', collapsible: true },
                slots: {
                  '': [
                    {
                      component: 'ki-sidebar-item',
                      props: { href: '/runs' },
                      slots: { '': ['Runs'] },
                    },
                  ],
                },
              },
            ],
            '': [
              {
                component: 'ki-filter-bar',
                action: 'filter',
                props: {
                  value: '{"search":"logs"}',
                  filters:
                    '[{"key":"status","label":"Status","options":[{"value":"failed","label":"Failed"}]}]',
                },
              },
            ],
          },
        },
      },
      { surface, onAction },
    ).ok,
  ).toBe(true);

  const ui = page.frameLocator(page.getByTitle(FRAME_TITLE));
  await expect
    .element(ui.getByRole('searchbox', { name: 'Search', exact: true }))
    .toHaveValue('logs');
  await ui.getByRole('button', { name: 'Collapse sidebar' }).click();
  await ui.getByRole('button', { name: 'Status', exact: true }).click();
  await ui.getByRole('menuitemradio', { name: 'Failed', exact: true }).click();

  expect(onAction.mock.calls.map(([event]) => event.action)).toEqual(['collapse', 'filter']);
  expect(onAction.mock.calls[0]?.[0].data['collapsed']).toBe(true);
  const payload = onAction.mock.calls[1]?.[0].data['value'];
  expect(payload).toBeTypeOf('string');
  expect(typeof payload === 'string' && JSON.parse(payload)).toEqual({
    search: 'logs',
    timeRange: '',
    status: 'failed',
  });
});
