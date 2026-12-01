// @spec:265-scenes-things
import { afterEach, beforeAll, expect, it } from 'vitest';

import { defineCustomElement } from '../dist/components/ki-scene-anatomy.js';
import input from './fixtures/references/anatomy/http-request/spec.json';
import { caption, changed } from './fixture.js';
import { mountThings, sceneStage } from './things-fixture.js';

beforeAll(defineCustomElement);
afterEach(() => {
  document.body.replaceChildren();
});

it('S2 refits already-painted code when the resolved mono family changes', async () => {
  const parent = document.createElement('section');
  parent.style.setProperty('--ki-scene-font-mono', 'serif');
  document.body.append(parent);
  const code = 'i'.repeat(43);
  const scene = await mountThings(
    'ki-scene-anatomy',
    { ...input, data: { ...input.data, block: [code, 'Second line'] } },
    parent,
  );
  await scene.seek(10.799);
  const row = () => sceneStage(scene).querySelector<SVGTextElement>('[part="h1"] text');
  expect(row()?.textContent).toBe(code);
  const visibleCaption = caption(scene);

  parent.style.setProperty('--ki-scene-font-mono', 'monospace');
  await changed(() => row()?.textContent.endsWith('…') === true);
  expect(row()?.getComputedTextLength()).toBeLessThanOrEqual(190);
  expect(caption(scene)).toBe(visibleCaption);

  parent.style.setProperty('--ki-scene-font-mono', 'serif');
  await changed(() => row()?.textContent === code);
  expect(caption(scene)).toBe(visibleCaption);
});
