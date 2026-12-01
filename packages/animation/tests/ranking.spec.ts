// @spec:267-scenes-compare
import { expect, it } from 'vitest';

import sample from '../browser-tests/fixtures/references/ranking/five-rows/playback.json';
import missingData from '../browser-tests/fixtures/references/ranking/five-rows/spec.json';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/ranking.js';
import { testStage } from './fixtures/stage.js';

it('S14 changes five scores before moving the leading row and settles at the authored positions', () => {
  const { stage, svg } = testStage(definition, sample.data);
  const rows = [...svg.querySelectorAll('[part^="v"]')];
  const scores = () => rows.map((row) => row.textContent);
  stage.render(2.399);
  expect(scores()).toEqual(['42', '38', '33', '30', '25']);
  stage.render(4.599);
  expect(scores()).toEqual(['45', '41', '33', '48', '34']);
  expect(rows[3]?.getAttribute('transform')).toBe('translate(0 0)');
  stage.render(6.799);
  expect(rows[3]?.getAttribute('transform')).toBe('translate(0 -168)');
  expect(Number(svg.querySelector('[part="b3"]')?.getAttribute('width'))).toBeCloseTo(364.8);
});

it.each([2, 5])('S14 fits %i rows and keeps ties in input order', (count) => {
  const data = {
    rows: sample.data.rows.slice(0, count),
    values: {
      before: Array(count).fill(0) as number[],
      after: Array(count).fill(999999) as number[],
    },
  };
  const { stage, svg } = testStage(definition, data);
  stage.render(stage.duration);
  const bars = [...svg.querySelectorAll('[part^="b"]')];
  expect(bars).toHaveLength(count);
  for (const mark of bars) {
    expect(mark.getAttribute('transform')).toBe('translate(0 0)');
    expect(Number(mark.getAttribute('width'))).toBeCloseTo(364.8);
    expect(Number(mark.getAttribute('y')) + Number(mark.getAttribute('height'))).toBeLessThan(360);
  }
});

it('S15 rejects negative scores, unmatched scores and missing narration together', () => {
  const data = { ...sample.data, values: { before: [9, -1], after: [2, 3, 4, 5, 6] } };
  const { issues } = validateScene(definition.descriptor, { ...sample, data, say: [] });
  expect(issues.map(({ code, path }) => [code, path])).toEqual([
    ['minimum', 'data.values.before[1]'],
    ['score-count', 'data.values.before'],
    ['caption-count', 'say'],
  ]);
});

it('S15 rejects input without its authored values', () => {
  expect(validateScene(definition.descriptor, missingData).issues).toContainEqual(
    expect.objectContaining({ code: 'required', path: 'data.values' }),
  );
});
