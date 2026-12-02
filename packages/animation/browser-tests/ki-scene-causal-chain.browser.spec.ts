// @spec:269-scenes-mechanisms-a
import { afterEach, beforeAll, beforeEach, it } from 'vitest';

import { defineCustomElement } from '../dist/components/ki-scene-causal-chain.js';
import { definition } from '../src/scenes/causal-chain.js';
import input from './fixtures/references/causal-chain/four-causes/spec.json';
import {
  checkBounds,
  checkInvalid,
  checkKeyboard,
  checkPart,
  checkPlayback,
  checkReduced,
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

it('S19 plays the authored captions in order', () => checkPlayback(fixture), playbackTestTimeout);
it.each([2, 6])('S20 contains the text and draws the parts with %i items', async (count) => {
  const data = {
    ...input.data,
    causes: Array.from({ length: count }, () => long),
    links: Array.from({ length: count - 1 }, () => '−'),
    loop: 'B',
  };
  await checkBounds(
    fixture,
    data,
    Array.from({ length: count - 1 }, (_, index) => `p${String(index)}`),
  );
});
it('S21 reports all errors and clears the previous stage', () =>
  checkInvalid(fixture, { ...input.data, causes: ['One'], links: ['?', '+'], loop: 'X' }));
it('S22 shows the same step ends in reduced motion', () => checkReduced(fixture));
it('S23 advances by keyboard and keeps visible focus', () => checkKeyboard(fixture));
it('S24 repaints one part through its token', () =>
  checkPart(fixture, 'n0', 'n1', 2.199, ' rect', 'node'));
