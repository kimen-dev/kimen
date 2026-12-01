// @spec:269-scenes-mechanisms-a
import { expect, it } from 'vitest';

import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/funnel.js';
import input from '../browser-tests/fixtures/references/funnel/four-stages/spec.json';
import { sample } from './fixtures/stage-sample.js';

it.each([2, 4, 6])('S26 paints deterministic step ends with %i items', (count) => {
  const values =
    count === 4 ? [10000, 2400, 900, 180] : Array.from({ length: count }, (_, i) => 100 - i * i);
  const data = {
    ...input.data,
    stages: values.map((value) => ({ label: 'Stage', value })),
    drops: values.slice(1).map(() => 'Loss'),
  };
  const scene = sample(definition, data);
  expect(scene.starts).toHaveLength(count === 6 ? 6 : count + 1);
  const first = scene.render((scene.starts[1] ?? 2) - 0.001);
  expect(first.find('v0')?.textContent).toBe(count === 4 ? '10,000' : '100');
  expect(first.find('v1')?.style.opacity).toBe('0');
  const end = scene.render(scene.duration);
  expect(end.find('b0')?.attributes.get('width')).toBe('380');
  expect(end.find(`v${String(count - 1)}`)?.textContent).toBe(
    count === 4 ? '180' : String(values.at(-1)),
  );
  expect(end.find(`l${String(count === 4 ? 0 : count - 2)}`)?.children[0]?.style.fill).toContain(
    'accent-text',
  );
  expect(end.find(`b${String(count)}`)).toBeUndefined();

  const starts = [...scene.starts, scene.duration];
  for (const [index, time] of scene.starts.entries()) {
    const length = (starts[index + 1] ?? time) - time;
    expect(length).toBeGreaterThanOrEqual(1.6 - 1e-8);
    expect(length).toBeLessThanOrEqual(3 + 1e-8);
  }
  expect(scene.duration).toBeGreaterThanOrEqual(6);
  expect(scene.duration).toBeLessThanOrEqual(11);
});

it('S27 aggregates independent validation errors', () => {
  expect(validateScene(definition.descriptor, input).ok).toBe(true);
  const result = validateScene(definition.descriptor, {
    type: input.type,
    data: {
      stages: [
        { label: '', value: -1 },
        { label: 'Two', value: 3 },
      ],
      drops: ['One', 'Two'],
    },
    say: [],
  });
  expect(result.ok).toBe(false);
  expect(result.issues.map(({ path }) => path)).toEqual([
    'data.stages[0].label',
    'data.stages[0].value',
    'data.drops',
    'data.stages[1].value',
    'say',
  ]);
});
