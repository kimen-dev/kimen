// @spec:267-scenes-compare
import { expect, it } from 'vitest';

import sample from '../browser-tests/fixtures/references/venn/two-sets/spec.json';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/venn.js';
import { testStage } from './fixtures/stage.js';

it.each([2, 6])('S26 brings the sets together and fits %i labels in each region', (count) => {
  const labels = Array.from(
    { length: count },
    (_, index) => `Long label for item ${String(index + 1)}`,
  );
  const data =
    count === 2
      ? sample.data
      : {
          ...sample.data,
          a: { ...sample.data.a, items: labels },
          b: { ...sample.data.b, items: labels },
          shared: labels,
        };
  const { stage, svg } = testStage(definition, data);
  stage.render(2.399);
  expect(svg.querySelector('[part="a-outline"]')?.getAttribute('transform')).toBe(
    'translate(-60 0)',
  );
  expect(svg.querySelector<SVGElement>('[part="i0"]')?.style.opacity).toBe('0');
  stage.render(8.4);
  expect(svg.querySelector('[part="a-outline"]')?.getAttribute('transform')).toBe('translate(0 0)');
  for (const prefix of ['a', 'b', 'i']) {
    const labels = Array.from({ length: count }, (_, index) =>
      svg.querySelector(`[part="${prefix}${String(index)}"] text`),
    );
    const ys = labels.map((label) => Number(label?.getAttribute('y')));
    expect(Math.min(...ys)).toBeGreaterThan(115);
    expect(Math.max(...ys)).toBeLessThan(235);
    expect(new Set(ys).size).toBe(count);
  }
  expect(svg.querySelector('[part="co"] text')?.textContent).toBe('Design system');
});

it('S27 rejects a third set, too few exclusive items and missing captions', () => {
  const data = { ...sample.data, a: { ...sample.data.a, items: ['One'] }, c: sample.data.b };
  const { issues } = validateScene(definition.descriptor, { ...sample, data, say: [] });
  expect(issues.map(({ code, path }) => [code, path])).toEqual([
    ['unknown-field', 'data.c'],
    ['list-length', 'data.a.items'],
    ['caption-count', 'say'],
  ]);
});

it('S26 reserves room above the baseline for the first shared label at maximum count', () => {
  const members = Array.from({ length: 6 }, () => 'A visibly long shared member');
  const { stage, svg } = testStage(definition, { ...sample.data, shared: members });
  stage.render(8.4);
  const label = svg.querySelector('[part="i0"] text');
  const center = Number(label?.getAttribute('x'));
  const baseline = Number(label?.getAttribute('y'));
  const size = Number(label?.getAttribute('font-size'));
  const halfWidth = ((label?.textContent.length ?? 0) * size) / 4;
  expect(Math.hypot(370 - center + halfWidth, 178 - baseline + size)).toBeLessThan(95);
});

it('S28 keeps the full card label in the lens with wider fallback font metrics', () => {
  const { stage, svg } = testStage(definition, sample.data, {
    advance: 0.67,
    padding: 0.24,
    ascent: 1.1,
    descent: 0.4,
  });
  stage.render(6.199);
  const label = svg.querySelector<SVGTextElement>('[part="i1"] text');
  expect(label?.textContent).toBe('Components');
  expect(label?.getAttribute('x')).toBe('320');
  expect(label?.getAttribute('y')).toBe('194');
});

it('S26 fits all rendered bounds at six labels with a padded font bounding box', () => {
  const items = Array.from(
    { length: 6 },
    () => 'A long comparison label with enough words to reach the limit',
  );
  const data = {
    ...sample.data,
    a: { name: 'Design', items },
    b: { name: 'Code', items },
    shared: items,
  };
  const { stage, svg } = testStage(definition, data, { padding: 0.24, ascent: 1.1, descent: 0.4 });
  stage.render(8.4);
  for (const [region, centers] of [
    ['a', [270]],
    ['b', [370]],
    ['i', [270, 370]],
  ] as const) {
    const labels = svg.querySelectorAll<SVGTextElement>(`[part^="${region}"] text`);
    expect(labels).toHaveLength(6);
    for (const label of labels) {
      const { x, y, width, height } = label.getBBox();
      for (const center of centers)
        for (const edge of [x, x + width])
          for (const end of [y, y + height])
            expect(Math.hypot(edge - center, end - 178), label.textContent).toBeLessThanOrEqual(95);
      if (region === 'a') expect(x + width).toBeLessThanOrEqual(275);
      if (region === 'b') expect(x).toBeGreaterThanOrEqual(365);
    }
  }
});
