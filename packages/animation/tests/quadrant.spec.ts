// @spec:267-scenes-compare
import { expect, it } from 'vitest';

import sample from '../browser-tests/fixtures/references/quadrant/six-items/playback.json';
import missingData from '../browser-tests/fixtures/references/quadrant/six-items/spec.json';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/quadrant.js';
import { testStage } from './fixtures/stage.js';

it('S32 lands the six items at the authored positions', () => {
  const { stage, svg } = testStage(definition, sample.data);
  stage.render(3.799);
  expect(svg.querySelector<SVGElement>('[part="d0"]')?.style.opacity).toBe('0');
  expect(svg.querySelector('[part="d0"]')?.getAttribute('transform')).toBe('translate(185 60)');
  stage.render(5.999);
  const marks = [...svg.querySelectorAll('circle[part]')];
  expect(marks.map((mark) => [mark.getAttribute('cx'), mark.getAttribute('cy')])).toEqual([
    ['150', '112'],
    ['220', '142'],
    ['450', '98'],
    ['500', '140'],
    ['170', '236'],
    ['470', '250'],
  ]);
});

it.each([2, 6])('S32 packs %i explicitly placed points into one quadrant', (count) => {
  const data = {
    ...sample.data,
    items: sample.data.items.slice(0, count),
    placements: Array(count).fill(3) as number[],
  };
  const { stage, svg } = testStage(definition, data);
  stage.render(8.2);
  const marks = [...svg.querySelectorAll('circle[part]')];
  expect(marks).toHaveLength(count);
  expect(new Set(marks.map((mark) => mark.getAttribute('cy'))).size).toBe(count);
  for (const mark of marks) {
    expect(Number(mark.getAttribute('cx'))).toBeGreaterThan(335);
    expect(Number(mark.getAttribute('cx'))).toBeLessThan(570);
    expect(Number(mark.getAttribute('cy'))).toBeGreaterThan(172);
    expect(Number(mark.getAttribute('cy'))).toBeLessThan(280);
  }
});

it('S33 rejects the wrong quadrant count and out-of-range and unmatched placements', () => {
  const data = { ...sample.data, quadrants: sample.data.quadrants.slice(1), placements: [0, 4] };
  const { issues } = validateScene(definition.descriptor, { ...sample, data });
  expect(issues.map(({ code, path }) => [code, path])).toEqual([
    ['list-length', 'data.quadrants'],
    ['enum', 'data.placements[1]'],
    ['placement-count', 'data.placements'],
  ]);
});

it('S33 rejects input without its authored placements', () => {
  expect(validateScene(definition.descriptor, missingData).issues).toContainEqual(
    expect.objectContaining({ code: 'required', path: 'data.placements' }),
  );
});
