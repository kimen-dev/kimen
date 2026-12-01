// @spec:264-kimen-animation-foundation
import { animationCatalog } from '@kimen/catalog/animation';
import { expect, it } from 'vitest';

import { createA2uiAdapter, KIMEN_A2UI_CATALOG_ID } from '../src/index.js';

const animationId = 'https://kimen.dev/a2ui/catalogs/kimen/animation-v1.json';
const spec = {
  type: 'process',
  data: { items: [{ label: 'Code' }, { label: 'Build' }] },
  say: ['Code is ready', 'The code gets built', 'Done'],
};
const scene = (input: unknown) => ({
  id: 'scene',
  component: 'KiSceneProcess',
  '@catalogId': animationId,
  props: { spec: input, autoplay: false },
});
const create = {
  version: '1.0',
  createSurface: {
    surfaceId: 'mixed',
    catalogId: KIMEN_A2UI_CATALOG_ID,
    components: [
      { id: 'root', component: 'KiCard', slots: { default: ['scene'] } },
      scene(JSON.stringify(spec)),
    ],
  },
};

it('S13 resolves a mixed 1.0 surface only for an opted-in host', () => {
  const surface = document.createElement('main');
  expect(createA2uiAdapter({ surface }).apply(create).ok).toBe(false);
  const optedIn = createA2uiAdapter({ surface, catalog: animationCatalog });
  expect(optedIn.apply(create).ok).toBe(true);
  expect(surface.querySelector('ki-card > ki-scene-process')?.getAttribute('spec')).toBe(
    JSON.stringify(spec),
  );
});

it('S16 rejects a binding and aggregates the four errors without replacing the mounted scene', () => {
  const surface = document.createElement('main');
  const adapter = createA2uiAdapter({ surface, catalog: animationCatalog });
  expect(adapter.apply(create).ok).toBe(true);
  const mounted = surface.querySelector('ki-scene-process');
  const update = (input: unknown) =>
    adapter.apply({
      version: '1.0',
      updateComponents: { surfaceId: 'mixed', components: [scene(input)] },
    });
  const errors = update(
    JSON.stringify({
      type: 'process',
      data: { color: 'red', items: [{ label: 7 }] },
      say: ['Hello'],
    }),
  );
  expect(errors.ok).toBe(false);
  for (const path of ['data.color', 'data.items', 'data.items[0].label', 'say']) {
    expect(errors.diagnostics[0]?.message).toContain(path);
  }
  expect(update({ '@path': '/scene' }).diagnostics[0]?.message).toContain('literal');
  expect(surface.querySelector('ki-scene-process')).toBe(mounted);
  expect(mounted?.getAttribute('spec')).toBe(JSON.stringify(spec));
});
