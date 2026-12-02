// @spec:264-kimen-animation-foundation
// @spec:272-scenes-code-ai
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
  const errors = update(invalidSpec);
  expect(errors.ok).toBe(false);
  expect(errors.diagnostics).toMatchObject(sceneIssues('scene'));
  expect(update({ '@path': '/scene' }).diagnostics[0]?.message).toContain('literal');
  expect(surface.querySelector('ki-scene-process')).toBe(mounted);
  expect(mounted?.getAttribute('spec')).toBe(JSON.stringify(spec));
});

const invalidSpec = JSON.stringify({
  type: 'process',
  data: { color: 'red', items: [{ label: 7 }] },
  say: ['Hello'],
});
const sceneIssues = (id: string) =>
  (
    [
      ['unknown-field', 'data.color'],
      ['list-length', 'data.items'],
      ['type', 'data.items[0].label'],
      ['caption-count', 'say'],
    ] as const
  ).map(([rule, field]) => ({ rule, path: `/components/${id}/props/spec/${field}` }));

it('S21 aggregates nested scene issues across a rejected update and inline create', () => {
  const valid = [scene(JSON.stringify(spec)), { ...scene(JSON.stringify(spec)), id: 'later' }];
  const invalid = [scene(invalidSpec), { ...scene(invalidSpec), id: 'later' }];
  const root = { id: 'root', component: 'KiCard', slots: { default: ['scene', 'later'] } };
  const creation = (components: typeof valid) => ({
    ...create,
    createSurface: { ...create.createSurface, components: [root, ...components] },
  });
  const errors = [...sceneIssues('scene'), ...sceneIssues('later')];
  const surface = document.createElement('main');
  const adapter = createA2uiAdapter({ surface, catalog: animationCatalog });
  const rejected = adapter.apply(creation(invalid));
  expect(rejected.ok).toBe(false);
  expect(rejected.diagnostics).toMatchObject(errors);
  expect(surface.childElementCount).toBe(0);
  expect(adapter.apply(creation(valid)).ok).toBe(true);
  const mounted = Array.from(surface.querySelectorAll('ki-scene-process'));
  expect(mounted).toHaveLength(2);
  const update = adapter.apply({
    version: '1.0',
    updateComponents: { surfaceId: 'mixed', components: invalid },
  });
  expect(update.ok).toBe(false);
  expect(update.diagnostics).toMatchObject(errors);
  expect(Array.from(surface.querySelectorAll('ki-scene-process'))).toEqual(mounted);
  expect(mounted.map((node) => node.getAttribute('spec'))).toEqual([
    JSON.stringify(spec),
    JSON.stringify(spec),
  ]);
});

it('S38 accepts the localized Call stack data through the Animation catalog', () => {
  const surface = document.createElement('main');
  const adapter = createA2uiAdapter({ surface, catalog: animationCatalog });
  const sceneSpec = JSON.stringify({
    type: 'call-stack',
    data: {
      code: ['inicio()', 'return 1'],
      frames: ['inicio()', 'valor()'],
      stackTitle: 'Pila',
      returns: ['1'],
      returnsLabel: 'Retornos',
      result: 'Resultado 1',
    },
    say: ['Inicio', 'Llamada', 'Retorno', 'Fin'],
  });
  expect(
    adapter.apply({
      ...create,
      createSurface: {
        ...create.createSurface,
        components: [
          { id: 'root', component: 'KiCard', slots: { default: ['scene'] } },
          { ...scene(sceneSpec), component: 'KiSceneCallStack' },
        ],
      },
    }).ok,
  ).toBe(true);
  expect(surface.querySelector('ki-scene-call-stack')?.getAttribute('spec')).toBe(sceneSpec);
});
