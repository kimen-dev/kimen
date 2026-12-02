// @spec:264-kimen-animation-foundation
// @spec:274-animation-explainer
// @spec:292-animation-text-fit
import { expect, it } from 'vitest';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only authored scene examples.
import { examples } from '../../animation/browser-tests/fixtures/compose-time.js';
import { animationCatalog, sceneCatalog, validateSceneSpec } from '../src/animation.js';
import { catalogData, createLiveSurface, validateUiSpec } from '../src/index.js';

const valid = {
  type: 'process',
  data: { items: [{ label: 'Code' }, { label: 'Build' }] },
  say: ['Code is ready', 'The code gets built', 'Done'],
};
const invalid = { ...valid, data: { color: 'red', items: [{ label: 7 }] }, say: ['Only one'] };
const scene = (spec: unknown) => ({
  component: 'ki-scene-process',
  id: 'scene',
  props: { spec: JSON.stringify(spec) },
});
const tree = (spec: unknown) => ({
  version: 1,
  root: {
    component: 'ki-card',
    id: 'card',
    slots: { '': [scene(spec)] },
  },
});

it('S12 exposes a separate catalog and projects every independent issue', () => {
  expect(Object.hasOwn(catalogData.components, 'ki-scene-process')).toBe(false);
  expect(sceneCatalog['process']?.schema).toMatchObject({
    properties: { type: { const: 'process' } },
  });
  expect(validateSceneSpec(valid)).toEqual({ ok: true, errors: [], warnings: [] });
  expect(validateSceneSpec(invalid)).toMatchObject({
    ok: false,
    errors: [
      'data.color is not a field of process',
      'data.items needs 2 to 6 items (got 1)',
      'data.items[0].label must be text',
      'say needs 3 lines, one per step (got 1)',
    ],
  });
});

it('S16 scopes nested issues to the card and preserves the mounted process', () => {
  const validated = validateUiSpec(tree(invalid), { catalog: animationCatalog });
  expect(validated.issues.map(({ path }) => path)).toEqual([
    'root.slots.[0].props.spec.data.color',
    'root.slots.[0].props.spec.data.items',
    'root.slots.[0].props.spec.data.items[0].label',
    'root.slots.[0].props.spec.say',
  ]);
  const surface = document.createElement('main');
  const live = createLiveSurface({ catalog: animationCatalog, surface });
  expect(live.apply({ ops: [{ op: 'insert', node: tree(valid).root }] }).ok).toBe(true);
  const mounted = surface.querySelector('ki-scene-process');
  expect(mounted).not.toBeNull();
  const changed = live.apply({
    ops: [{ op: 'set', id: 'scene', props: { spec: JSON.stringify(invalid) } }],
  });
  expect(changed.ok).toBe(false);
  expect(surface.querySelector('ki-scene-process')).toBe(mounted);
  expect(mounted?.getAttribute('spec')).toBe(JSON.stringify(valid));
});

it.each(Object.keys(examples) as (keyof typeof examples)[])(
  'publishes the %s contract and rejects its invalid input through the opt-in catalog',
  (id) => {
    const { card, min, max, invalid } = examples[id];
    const tag = `ki-scene-${id}`;
    expect(catalogData.components).not.toHaveProperty(tag);
    expect(animationCatalog.components).toHaveProperty(tag);
    expect(sceneCatalog[id]?.schema).toMatchObject({ properties: { type: { const: id } } });
    for (const spec of [card, min, max])
      expect(validateSceneSpec(spec)).toMatchObject({ ok: true, errors: [] });
    const standalone = validateSceneSpec(invalid);
    expect(standalone.ok).toBe(false);
    expect(standalone.errors).toHaveLength(3);
    const result = validateUiSpec(
      {
        version: 1,
        root: { id: 'scene', component: tag, props: { spec: JSON.stringify(invalid) } },
      },
      { catalog: animationCatalog },
    );
    expect(result.issues).toHaveLength(3);
    expect(result.issues.every(({ path }) => path.startsWith('root.props.spec.'))).toBe(true);
  },
);

it('S7 aggregates explainer validation issues at their guarded spec paths', () => {
  const frame = { aspect: '16:9', fps: 30 };
  const piece = { title: 'Release', frame, scenes: [valid, { ...valid, transition: 'fade' }] };
  const spec = (content: unknown) => ({
    version: 1,
    root: { component: 'ki-explainer', props: { spec: JSON.stringify(content) } },
  });
  expect(validateUiSpec(spec(piece)).ok).toBe(false);
  expect(validateUiSpec(spec(piece), { catalog: animationCatalog }).ok).toBe(true);
  const unknown = { type: 'unknown', data: 7, say: [null], color: 'blue' };
  const bad = { ...piece, scenes: [valid, invalid, unknown] };
  expect(
    validateUiSpec(spec(bad), { catalog: animationCatalog }).issues.map(({ path }) => path),
  ).toEqual([
    'root.props.spec.scenes[1].data.color',
    'root.props.spec.scenes[1].data.items',
    'root.props.spec.scenes[1].data.items[0].label',
    'root.props.spec.scenes[1].say',
    'root.props.spec.scenes[2].type',
    'root.props.spec.scenes[2].color',
    'root.props.spec.scenes[2].data',
    'root.props.spec.scenes[2].say[0]',
  ]);
});

it('S1 reports the cut suffix of an Images label and still validates', () => {
  const card = examples['part-whole'].card;
  expect(validateSceneSpec(card)).toEqual({ ok: true, errors: [], warnings: [] });
  const shares = ['41.2%', '35%', '15%', '8.8%'];
  const spec = {
    ...card,
    data: {
      ...card.data,
      parts: card.data.parts.map((part, index) => ({
        ...part,
        share: shares[index] ?? part.share,
      })),
    },
  };
  expect(validateSceneSpec(spec)).toMatchObject({
    ok: true,
    errors: [],
    warnings: [
      {
        code: 'text-fit',
        path: 'data.parts[3].label',
        part: 'n3',
        text: 'Images',
        rendered: 'Imag…',
        cut: 'es',
        capacity: { lines: 1, approximateGraphemes: 5 },
      },
    ],
  });
});
