// @spec:264-kimen-animation-foundation
import { afterEach, expect, it } from 'vitest';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Exercise the compiled opt-in element.
import { defineCustomElement } from '../../animation/dist/components/ki-scene-process.js';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Exercise the real named slot.
import { defineCustomElement as defineCard } from '../../elements/dist/components/ki-card.js';
import { animationCatalog } from '../src/animation.js';
import { createLiveSurface } from '../src/index.js';

afterEach(() => {
  document.body.replaceChildren();
});
it('S16 applies true, false and omitted controls and preserves the prior valid caption on rejection', async () => {
  defineCard();
  defineCustomElement();
  const surface = document.createElement('main');
  document.body.append(surface);
  const live = createLiveSurface({ catalog: animationCatalog, surface });
  const sceneSpec = JSON.stringify({
    type: 'process',
    data: { items: [{ label: 'Code' }, { label: 'Build' }] },
    say: ['Code is ready', 'The code gets built', 'Done'],
  });
  const node = {
    component: 'ki-scene-process',
    id: 'scene',
    props: { autoplay: false, controls: true, spec: sceneSpec },
  };
  const card = { component: 'ki-card', id: 'card', slots: { header: [node] } };
  expect(live.apply({ ops: [{ op: 'insert', node: card }] }).ok).toBe(true);
  const scene = surface.querySelector('ki-scene-process');
  if (!scene) throw new Error('Missing mounted scene');
  const controls = () => scene.shadowRoot?.querySelector<HTMLElement>('[part="controls"]');
  const display = () => {
    const group = controls();
    return group && getComputedStyle(group).display;
  };
  await expect.poll(display).toBe('flex');
  expect(Reflect.get(scene, 'controls')).toBe(true);
  expect(live.apply({ ops: [{ op: 'set', id: 'scene', props: { controls: false } }] }).ok).toBe(
    true,
  );
  await expect.poll(display).toBe('none');
  expect(controls()?.hidden).toBe(true);
  expect(scene.getAttribute('controls')).toBe('false');
  expect(Reflect.get(scene, 'controls')).toBe(false);
  expect(live.apply({ ops: [{ op: 'set', id: 'scene', props: { controls: null } }] }).ok).toBe(
    true,
  );
  await expect.poll(display).toBe('flex');
  expect(scene.hasAttribute('controls')).toBe(false);
  expect(Reflect.get(scene, 'controls')).toBe(true);
  const invalid = JSON.stringify({
    type: 'process',
    data: { color: 'red', items: [{ label: 7 }] },
    say: ['Only one'],
  });
  const rejected = live.apply({
    ops: [
      {
        op: 'replace',
        id: 'card',
        node: {
          ...card,
          slots: { header: [{ ...node, props: { ...node.props, spec: invalid } }] },
        },
      },
    ],
  });
  expect(rejected.ok).toBe(false);
  expect(rejected.diagnostics.map(({ path }) => path)).toEqual([
    'ops[0].node.slots.header[0].props.spec.data.color',
    'ops[0].node.slots.header[0].props.spec.data.items',
    'ops[0].node.slots.header[0].props.spec.data.items[0].label',
    'ops[0].node.slots.header[0].props.spec.say',
  ]);
  expect(surface.querySelector('ki-card > ki-scene-process')).toBe(scene);
  expect(scene.getAttribute('spec')).toBe(sceneSpec);
  const caption = scene.shadowRoot?.querySelector('[part="caption"]');
  expect(caption?.textContent).toBe('Code is ready');
  expect(caption?.getBoundingClientRect().width).toBeGreaterThan(0);
});
