// @spec:292-animation-text-fit
import { afterEach, beforeAll, expect, it } from 'vitest';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import base from '../../tokens/dist/css/tokens.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import fontUrl from '../../tokens/fonts/InstrumentSansVariable.woff2?url';
import { defineCustomElement } from '../dist/components/ki-scene-part-whole.js';
import { holdFrame } from './fixture.js';
import example from './fixtures/references/part-whole/four-parts/spec.json';
import { mountScene, stageOf } from './compose-time-fixture.js';

beforeAll(defineCustomElement);
afterEach(() => {
  document.body.replaceChildren();
});

it('S3 warns about a fitted label while keeping the stage and controls available', async () => {
  const style = document.createElement('style');
  style.textContent =
    base +
    `@font-face { font-family: "Instrument Sans"; src: url("${fontUrl}"); font-weight: 400 700; }`;
  document.body.append(style);
  const spec = structuredClone(example);
  const part = spec.data.parts[3];
  if (!part) throw new Error('Missing fourth share');
  part.label = 'Images and downloaded asset processing';
  const scene = await mountScene('part-whole', spec);
  await holdFrame(scene, 4.399);
  const warning = scene.shadowRoot?.querySelector('[role="status"]');
  const label = stageOf(scene).querySelector('[part="n3"] text')?.textContent;
  expect(warning?.textContent).toContain('data.parts[3].label');
  expect(warning?.textContent).toContain('downloaded asset processing');
  expect(label).toMatch(/…$/u);
  expect(scene.shadowRoot?.querySelector('[part="controls"]')).toBeTruthy();
  expect(scene.shadowRoot?.querySelector('[role="alert"]')).toBeNull();
});
