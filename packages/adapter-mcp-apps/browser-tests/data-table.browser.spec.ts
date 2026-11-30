// @spec:185-ki-data-table
import { type ActionEvent, renderUiSpec } from '@kimen/catalog';
import { afterEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { createKimenSurfaceResource } from '../src/index.js';

const frameTitle = 'DataTable surface';
const props = {
  caption: 'Deployments',
  columns: '[{"key":"service","label":"Service","type":"text"}]',
  rows: '[{"id":"api","service":"Billing API"}]',
  selectable: true,
  activatable: true,
};
let frame: HTMLIFrameElement | undefined;

afterEach(() => {
  frame?.remove();
});

async function surfacePage(): Promise<HTMLElement> {
  const iframe = document.createElement('iframe');
  frame = iframe;
  iframe.title = frameTitle;
  iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms');
  iframe.srcdoc = createKimenSurfaceResource('data-table').text;
  document.body.append(iframe);
  await expect.poll(() => !!iframe.contentWindow?.customElements.get('ki-data-table')).toBe(true);
  const target = iframe.contentDocument?.createElement('main');
  if (!target) throw new Error('Expected the packaged surface document');
  iframe.contentDocument?.body.replaceChildren(target);
  return target;
}

it('S16 a guarded spec renders a real grid and reports its declared selection and activation', async () => {
  const surface = await surfacePage();
  const onAction = vi.fn<(event: ActionEvent) => void>();
  const outcome = renderUiSpec(
    {
      version: 1,
      actions: ['inspect', 'selected'],
      root: {
        component: 'ki-data-table',
        props,
        action: { 'ki-row-activate': 'inspect', 'ki-selection-change': 'selected' },
      },
    },
    { surface, onAction },
  );
  expect(outcome.ok).toBe(true);
  const grid = page
    .frameLocator(page.getByTitle(frameTitle))
    .getByRole('grid', { name: 'Deployments' });
  const header = grid.getByRole('rowheader', { name: 'Billing API', exact: true });
  await grid.getByRole('checkbox', { name: 'Select Billing API', exact: true }).click();
  await header.getByRole('button', { name: 'Billing API', exact: true }).click();
  expect(onAction.mock.calls.map(([event]) => [event.action, event.data])).toEqual([
    ['selected', { keys: ['api'] }],
    ['inspect', { key: 'api' }],
  ]);
});

it('S17 an unknown column type is rejected before attaching a grid', async () => {
  const surface = await surfacePage();
  const outcome = renderUiSpec(
    {
      version: 1,
      root: {
        component: 'ki-data-table',
        props: { ...props, columns: '[{"key":"service","label":"Service","type":"markup"}]' },
      },
    },
    { surface },
  );
  expect(outcome.ok).toBe(false);
  expect(surface.querySelector('ki-data-table')).toBeNull();
});
