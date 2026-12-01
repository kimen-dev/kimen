// @spec:270-scenes-mechanisms-b
import { expect, it } from 'vitest';
import { sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { renderStage } from './fixtures/render-stage.js';

import { definition } from '../src/scenes/flow-volume.js';
import input from '../browser-tests/fixtures/references/flow-volume/card/spec.json';

const scene = (data: Parameters<typeof definition.build>[1]) =>
  renderStage(
    {
      schedule: (value) => sceneSchedule(definition.descriptor, value),
      build: (writer, value, timing) => {
        definition.build(writer, value, timing);
      },
    },
    data,
  );

it('admits the authored flow-volume example with chronologically valid beats', () => {
  expect(validateScene(definition.descriptor, input).issues).toEqual([]);
  const schedule = sceneSchedule(definition.descriptor, input.data);
  expect(schedule.duration).toBeGreaterThanOrEqual(6);
  expect(schedule.duration).toBeLessThanOrEqual(11);
  schedule.steps.forEach(([start], index) => {
    const length = (schedule.steps[index + 1]?.[0] ?? schedule.duration) - start;
    expect(length).toBeGreaterThanOrEqual(1.6 - 0.00001);
    expect(length).toBeLessThanOrEqual(3 + 0.00001);
  });
});

function allocations(rows: number, columns: number) {
  const links = Array.from({ length: rows }, (_, i) =>
    Array.from({ length: columns }, (_, j) => 1 + i * columns + j),
  );
  return {
    sources: links.map((row) => `Source ${String(row.reduce((sum, amount) => sum + amount, 0))}`),
    outcomes: Array.from(
      { length: columns },
      (_, j) => `Destination ${String(links.reduce((sum, row) => sum + (row[j] ?? 0), 0))}`,
    ),
    links,
  };
}

it.each([
  [2, 2],
  [3, 2],
  [2, 6],
  [6, 2],
  [6, 6],
])('S23 aligns both ends of each proportional ribbon in the %i × %i frame', (rows, columns) => {
  const sample = rows === 3 && columns === 2;
  const data = sample ? input.data : allocations(rows, columns);
  const links =
    'links' in data
      ? data.links
      : [
          [80, 420],
          [25, 275],
          [15, 185],
        ];
  const { stage, svg } = scene(data);
  expect(validateScene(definition.descriptor, { ...input, data }).issues).toEqual([]);
  const part = (id: string) => svg.querySelector<SVGElement>(`[part="${id}"]`);
  const bar = (side: string, index: number) =>
    ['y', 'height'].map((attr) => Number(part(`${side}${String(index)}`)?.getAttribute(attr)));
  const from = data.sources.map((_, i) => bar('l', i)[0] ?? 0);
  const to = data.outcomes.map((_, j) => bar('r', j)[0] ?? 0);
  const total = links.flat().reduce((sum, amount) => sum + amount, 0);
  const scale = 220 / total;
  const clipWidth = (id: string) => {
    const url = part(id)?.getAttribute('clip-path') ?? '';
    return Number(svg.querySelector(`[id="${url.slice(5, -1)}"] rect`)?.getAttribute('width'));
  };
  stage.render(1.999);
  expect(part('rt0')?.style.opacity).toBe('0');
  expect(clipWidth('f0-0')).toBe(0);
  stage.render(stage.duration);
  expect(clipWidth('f0-0')).toBeGreaterThan(0);
  const finalTransform = part('f0-0')?.getAttribute('transform');
  stage.render(7.2);
  expect(part('f0-0')?.getAttribute('transform')).toBe(finalTransform);
  stage.render(stage.duration);
  expect(svg.querySelectorAll('rect[part^="l"]')).toHaveLength(rows);
  expect(svg.querySelectorAll('rect[part^="r"]')).toHaveLength(columns);
  links.forEach((row, i) => {
    row.forEach((amount, j) => {
      const path = part(`f${String(i)}-${String(j)}`);
      const [leftX, topLeft, , , , , rightX, topRight, bottomRight, , , , , , bottomLeft] = (
        path?.getAttribute('d')?.match(/\d+(?:\.\d+)?/gu) ?? []
      ).map(Number);
      const height = amount * scale;
      expect(path?.style.strokeWidth).toBe('');
      expect(leftX).toBe(146);
      expect(rightX).toBe(494);
      expect(topLeft).toBeCloseTo(from[i] ?? NaN, 5);
      expect(topRight).toBeCloseTo(to[j] ?? NaN, 5);
      expect(bottomLeft).toBeCloseTo((topLeft ?? NaN) + height, 5);
      expect(bottomRight).toBeCloseTo((topRight ?? NaN) + height, 5);
      from[i] = bottomLeft ?? NaN;
      to[j] = bottomRight ?? NaN;
    });
  });
  for (const [side, ends] of [
    ['l', from],
    ['r', to],
  ] as const) {
    ends.forEach((end, i) => {
      const [y, height] = bar(side, i);
      expect(end).toBeCloseTo((y ?? NaN) + (height ?? NaN), 5);
    });
  }
});

it('S24 reports mismatched allocation along with bad amounts and narration', () => {
  const result = validateScene(definition.descriptor, {
    type: 'flow-volume',
    data: {
      sources: ['One 6', 'Two 4'],
      outcomes: ['Bad', 'Done 8'],
      links: [[0, 2]],
    },
    say: [],
  });
  expect(result.issues.map(({ code }) => code)).toEqual([
    'list-length',
    'flow-amount',
    'flow-rows',
    'flow-row-total',
    'caption-count',
  ]);
});

it('S24 reports unequal total and mismatched incoming bands together', () => {
  const data = allocations(2, 6);
  data.outcomes[0] = 'Destination 100';
  expect(validateScene(definition.descriptor, { ...input, data })).toMatchObject({
    ok: false,
    issues: [
      { code: 'flow-total', path: 'data.outcomes' },
      { code: 'flow-column-total', path: 'data.outcomes[0]' },
    ],
  });
});

it('S24 rejects an amount with a spaced negative sign', () => {
  expect(
    validateScene(definition.descriptor, {
      ...input,
      data: {
        ...input.data,
        sources: ['Search - 500', ...input.data.sources.slice(1)],
        links: [
          [80, 420],
          [25, 275],
          [15, 185],
        ],
      },
    }),
  ).toMatchObject({
    ok: false,
    issues: [{ code: 'flow-amount', path: 'data.sources[0]' }],
  });
});
