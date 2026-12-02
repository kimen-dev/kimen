// @spec:268-scenes-compose-time
import { expect, it } from 'vitest';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import base from '../../tokens/dist/css/tokens.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import fontUrl from '../../tokens/fonts/InstrumentSansVariable.woff2?url';
import { defineCustomElement } from '../dist/components/ki-scene-part-whole.js';
import { definition } from '../src/scenes/part-whole.js';
import { holdFrame } from './fixture.js';
import example from './fixtures/references/part-whole/four-parts/spec.json';
import { mountScene, runComposeTimeBrowserSuite, stageOf } from './compose-time-fixture.js';

runComposeTimeBrowserSuite({
  id: 'part-whole',
  descriptor: definition.descriptor,
  define: defineCustomElement,
  scenarios: ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7'],
  override: { target: 'w', peer: 's0', token: '--ki-scene-series-1', property: 'fill' },
});

it('S43 paints the complete Images label from the shipped example', async () => {
  const style = document.createElement('style');
  style.textContent =
    base +
    `@font-face { font-family: "Instrument Sans"; src: url("${fontUrl}"); font-weight: 400 700; }`;
  document.body.append(style);
  const scene = await mountScene('part-whole', example);
  await holdFrame(scene, 4.399);
  const text = stageOf(scene).querySelector<SVGTextElement>('[part="n3"] text');
  expect(text?.textContent).toBe('Images');
  expect(getComputedStyle(text?.parentElement ?? scene).opacity).toBe('1');
});
