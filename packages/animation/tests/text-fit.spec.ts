import { expect, it } from 'vitest';

import { fitText } from '../src/engine/metrics.js';

it('wraps a word together with its closing punctuation', () => {
  const request = "What's the weather in Madrid tomorrow?";
  const measure = (value: string) => ({ width: value.length, lineHeight: 1 });
  expect(fitText(request, request.length - 1, 2, 2, 'en', measure)).toEqual([
    "What's the weather in Madrid",
    'tomorrow?',
  ]);
});
