// @spec:269-scenes-mechanisms-a
import { afterEach, beforeAll, beforeEach, expect, it } from 'vitest';

import { defineCustomElement } from '../dist/components/ki-scene-cycle.js';
import { definition } from '../src/scenes/cycle.js';
import { changed } from './fixture.js';
import input from './fixtures/references/cycle/four-stages/spec.json';
import {
  checkBounds,
  checkInvalid,
  checkKeyboard,
  checkPart,
  checkPlayback,
  checkReduced,
  mountScene,
  stage,
  stylesheet,
  tokenCss,
} from './mechanisms-browser.js';
import { playbackTestTimeout } from './playback.js';

const fixture = { descriptor: definition.descriptor, input, define: defineCustomElement };
const long = 'A detailed label with several words that need fitting';

beforeAll(defineCustomElement);
beforeEach(() => {
  stylesheet(tokenCss);
});
afterEach(() => {
  document.body.replaceChildren();
});

it('S7 plays the authored captions in order', () => checkPlayback(fixture), playbackTestTimeout);
it.each([2, 6])('S8 contains the text and draws the parts with %i items', async (count) => {
  const data = {
    ...input.data,
    stages: Array.from({ length: count }, () => long),
    lap: long.slice(0, 55) + ' {n}',
  };
  await checkBounds(
    fixture,
    data,
    Array.from({ length: count }, (_, index) => `n${String(index)}`),
  );
});
it('S9 reports all errors and clears the previous stage', () =>
  checkInvalid(fixture, { ...input.data, stages: ['Only one'], value: 101, lap: 'Lap' }));
it('S10 shows the same step ends in reduced motion', () => checkReduced(fixture));
it('S11 advances by keyboard and keeps visible focus', () => checkKeyboard(fixture));
it('S12 repaints one part through its token', () =>
  checkPart(fixture, 'n0', 'n1', 2.199, ' rect', 'node'));

it('refits a held value when its display font changes while paused', async () => {
  const scene = await mountScene('cycle', input);
  await scene.seek(9);
  const metric = () => stage(scene).querySelector<SVGTextElement>('[part="mv"]');
  const original = metric();
  stylesheet('ki-scene-cycle::part(mv) { letter-spacing: 44px; }');
  scene.style.setProperty('--ki-scene-font-display', 'monospace');
  await changed(() => metric() !== original);
  expect(metric()?.textContent).toBe(original?.textContent);
  expect(Number(metric()?.getAttribute('font-size'))).toBeLessThan(48);
  expect(metric()?.getBBox().width).toBeLessThanOrEqual(156.01);
});
