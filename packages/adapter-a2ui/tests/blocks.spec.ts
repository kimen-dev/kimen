// @spec:256-catalog-blocks
import { getBlock } from '@kimen/catalog';
import { afterEach, expect, it, vi } from 'vitest';

import { A2UI_BASIC_CATALOG_IDS, type A2uiActionMessage, createA2uiAdapter } from '../src/index.js';

afterEach(() => vi.unstubAllGlobals());

it('S6 applies a neutral block to a surface and reports its action in the A2UI version', () => {
  vi.stubGlobal(Symbol.for('kimen.icon-registry.v1'), new Map([['search', '<path />']]));
  const surface = document.createElement('div');
  document.body.append(surface);
  const onAction = vi.fn<(event: A2uiActionMessage) => void>();
  const adapter = createA2uiAdapter({ actions: ['clear-filters'], onAction, surface });
  expect(
    adapter.apply({
      createSurface: { catalogId: A2UI_BASIC_CATALOG_IDS[0], surfaceId: 'results' },
      version: 'v0.9.1',
    }).ok,
  ).toBe(true);
  const example = getBlock('states')?.example;
  expect(adapter.applySpec('results', example).ok).toBe(true);
  expect(surface.querySelector('h1')?.textContent).toBe('Search');
  surface.querySelector<HTMLElement>('ki-button')?.click();
  expect(onAction.mock.calls[0]?.[0]).toMatchObject({
    action: { name: 'clear-filters', surfaceId: 'results' },
    version: 'v0.9.1',
  });
  const rejected = adapter.applySpec('results', {
    actions: ['delete'],
    root: { ...example?.root, action: 'delete' },
    version: 1,
  });
  expect(rejected.diagnostics[0]?.rule).toBe('undeclared-action');
  expect(surface.querySelector('h1')?.textContent).toBe('Search');
  surface.remove();
});

it('keeps the active neutral page during a data update and resumes A2UI on a component update', () => {
  vi.stubGlobal(Symbol.for('kimen.icon-registry.v1'), new Map([['search', '<path />']]));
  const surface = document.createElement('div');
  const adapter = createA2uiAdapter({ actions: ['clear-filters'], surface });
  const version = 'v0.9.1';
  const surfaceId = 'results';
  const updateText = (text: unknown) =>
    adapter.apply({
      updateComponents: { components: [{ component: 'Text', id: 'root', text }], surfaceId },
      version,
    });
  expect(
    adapter.apply({
      createSurface: { catalogId: A2UI_BASIC_CATALOG_IDS[0], surfaceId },
      version,
    }).ok,
  ).toBe(true);
  expect(updateText('Earlier A2UI page').ok).toBe(true);
  expect(surface.textContent).toBe('Earlier A2UI page');
  expect(adapter.applySpec(surfaceId, getBlock('states')?.example).ok).toBe(true);
  const page = surface.firstElementChild;
  expect(
    adapter.apply({
      updateDataModel: { path: '/label', surfaceId, value: 'New model value' },
      version,
    }).ok,
  ).toBe(true);
  expect(surface.firstElementChild).toBe(page);
  expect(updateText({ path: '/label' }).ok).toBe(true);
  expect(surface.textContent).toBe('New model value');
});
