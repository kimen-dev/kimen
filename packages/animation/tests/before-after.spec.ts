// @spec:267-scenes-compare
import { expect, it } from 'vitest';

import sample from '../browser-tests/fixtures/references/before-after/two-states/spec.json';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/before-after.js';
import { testStage } from './fixtures/stage.js';

it('S8 moves one subject through exactly two states in the same frame', () => {
  const { stage, svg } = testStage(definition, sample.data);
  const button = svg.querySelector('[part="btn"]');
  const layout = svg.querySelector('[part="ph"] rect');
  const read = () => ['x', 'y', 'width', 'height'].map((key) => button?.getAttribute(key));
  stage.render(2.399);
  expect(read()).toEqual(['240', '286', '72', '28']);
  stage.render(3.2);
  expect(Number(button?.getAttribute('width'))).toBeCloseTo(116);
  stage.render(7.8);
  expect(read()).toEqual(['240', '82', '160', '40']);
  expect(['x', 'y', 'width', 'height'].map((key) => layout?.getAttribute(key))).toEqual([
    '220',
    '24',
    '200',
    '312',
  ]);
  stage.render(2.399);
  expect(read()).toEqual(['240', '286', '72', '28']);
});

it('S9 rejects a third state, a blank subject and a wrong caption count together', () => {
  const data = { ...sample.data, subject: ' ', third: 'After again' };
  const { issues } = validateScene(definition.descriptor, {
    ...sample,
    data,
    say: sample.say.slice(1),
  });
  expect(issues.map(({ code, path }) => [code, path])).toEqual([
    ['unknown-field', 'data.third'],
    ['blank', 'data.subject'],
    ['caption-count', 'say'],
  ]);
});
