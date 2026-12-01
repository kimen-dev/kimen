// @spec:264-kimen-animation-foundation
import { afterEach, expect, it } from 'vitest';
import { page } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Exercise the compiled opt-in element.
import { defineCustomElement } from '../../animation/dist/components/ki-scene-process.js';
import { animationCatalog } from '../src/animation.js';
import { createLiveSurface } from '../src/index.js';

afterEach(() => {
  document.body.replaceChildren();
});
it('S16 applies true, false and omitted controls and preserves the prior valid caption on rejection', async () => {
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
  expect(live.apply({ ops: [{ op: 'insert', node }] }).ok).toBe(true);
  const scene = surface.querySelector('ki-scene-process');
  const controls = page.getByRole('group', { name: 'Playback controls' });
  await expect.element(controls).toBeVisible();
  expect(live.apply({ ops: [{ op: 'set', id: 'scene', props: { controls: false } }] }).ok).toBe(
    true,
  );
  await expect.element(controls).not.toBeVisible();
  expect(scene?.getAttribute('controls')).toBe('false');
  expect(scene && Reflect.get(scene, 'controls')).toBe(false);
  expect(live.apply({ ops: [{ op: 'set', id: 'scene', props: { controls: null } }] }).ok).toBe(
    true,
  );
  await expect.element(controls).toBeVisible();
  expect(scene?.hasAttribute('controls')).toBe(false);
  expect(scene && Reflect.get(scene, 'controls')).toBe(true);
  const rejected = live.apply({ ops: [{ op: 'set', id: 'scene', props: { spec: '{}' } }] });
  expect(rejected.ok).toBe(false);
  expect(surface.querySelector('ki-scene-process')).toBe(scene);
  await expect.element(page.getByText('Code is ready')).toBeVisible();
});
