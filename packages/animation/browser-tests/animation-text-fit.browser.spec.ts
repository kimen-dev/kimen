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

function withLabel(label: string) {
  const style = document.createElement('style');
  style.textContent =
    base +
    `@font-face { font-family: "Instrument Sans"; src: url("${fontUrl}"); font-weight: 400 700; }`;
  document.body.append(style);
  const spec = structuredClone(example);
  const part = spec.data.parts[3];
  if (!part) throw new Error('Missing fourth share');
  part.label = label;
  return spec;
}

it('S3 keeps author diagnostics out of ordinary playback', async () => {
  const scene = await mountScene('part-whole', withLabel('Images and downloaded asset processing'));
  await holdFrame(scene, 4.399);
  expect(stageOf(scene).querySelector('[part="n3"] text')?.textContent).toMatch(/…$/u);
  expect(scene.shadowRoot?.querySelector('[role="status"], [role="alert"]')).toBeNull();
});

it('S4 fits the kerned ToToTo label in the browser with the shipped font', async () => {
  const spec = withLabel('ToToTo');
  await document.fonts.load('600 14px "Instrument Sans"', 'ToToTo');
  const scene = await mountScene('part-whole', spec);
  await holdFrame(scene, 4.399);
  const label = stageOf(scene).querySelector<SVGTextElement>('[part="n3"] text');
  expect(label?.textContent).toBe('ToToTo');
  expect(label?.getComputedTextLength()).toBeLessThan(50);
});
