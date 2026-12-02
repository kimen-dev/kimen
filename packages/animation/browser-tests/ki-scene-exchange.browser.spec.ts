// @spec:269-scenes-mechanisms-a
import { afterEach, beforeAll, beforeEach, it } from 'vitest';

import { defineCustomElement } from '../dist/components/ki-scene-exchange.js';
import { definition } from '../src/scenes/exchange.js';
import input from './fixtures/references/exchange/three-messages/spec.json';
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
const arabic = 'شرح مفصل لمسار الرسالة بين المشاركين في المراحل';

beforeAll(defineCustomElement);
beforeEach(() => {
  stylesheet(tokenCss);
});
afterEach(() => {
  document.body.replaceChildren();
});

it('S13 plays the authored captions in order', () => checkPlayback(fixture), playbackTestTimeout);
it.each([2, 6])('S14 contains the text and draws the parts with %i items', async (count) => {
  const data = {
    actors: input.data.actors
      .slice(0, count === 2 ? 2 : 3)
      .map(() => ({ label: long, note: long })),
    messages: Array.from({ length: count }, () => long),
  };
  await checkBounds(
    fixture,
    data,
    Array.from({ length: count }, (_, index) => `m${String(index + 1)}t`),
  );
});
it.each([2, 6])('S14 keeps all %i long RTL message labels at double font scale', async (count) => {
  const data = {
    actors: input.data.actors.slice(0, count === 2 ? 2 : 3),
    messages: Array.from({ length: count }, () => arabic),
  };
  await checkBounds(
    fixture,
    data,
    data.messages.map((_, index) => `m${String(index + 1)}t`),
    true,
  );
});
it('S15 reports all errors and clears the previous stage', () =>
  checkInvalid(fixture, { actors: [{ label: '' }], messages: [4] }));
it('S16 shows the same step ends in reduced motion', () => checkReduced(fixture));
it('S17 advances by keyboard and keeps visible focus', () => checkKeyboard(fixture));
it('S18 repaints one part through its token', () =>
  checkPart(fixture, 'a0', 'a1', 2.199, ' rect', 'node'));
