// @spec:265-scenes-things
import { expect, it } from 'vitest';

import { sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/anatomy.js';
import reference from '../browser-tests/fixtures/references/anatomy/http-request/spec.json';
import { paintedStage } from './fixtures/painted-stage.js';

it.each([
  ['minimum', 2, 2],
  ['minimum block and maximum body', 2, 6],
  ['maximum block and minimum body', 6, 2],
  ['card', 2, 4],
  ['maximum', 6, 6],
])('S2 paints the %s geometry at deterministic times', (variant, block, body) => {
  const data =
    variant === 'card'
      ? reference.data
      : {
          ...reference.data,
          block: Array<string>(block).fill('Context'),
          body: Array<string>(body).fill('Value'),
        };
  const timing = sceneSchedule(definition.descriptor, data);
  const say = timing.steps.map(([, line]) => line);
  const validated = validateScene<Parameters<typeof definition.build>[1]>(definition.descriptor, {
    type: 'anatomy',
    data,
    say,
  });
  expect(validated.issues).toEqual([]);
  if (!validated.ok) throw new Error('Invalid Anatomy fixture');
  expect(timing.duration).toBeGreaterThanOrEqual(6);
  expect(timing.duration).toBeLessThanOrEqual(11);
  for (const [index, [time]] of timing.steps.entries()) {
    const length = (timing.steps[index + 1]?.[0] ?? timing.duration) - time;
    expect(length).toBeGreaterThanOrEqual(1.6 - 1e-9);
    expect(length).toBeLessThanOrEqual(3);
  }
  const { svg, stage } = paintedStage(definition, validated.value.data, { fontScale: 1.15 });
  const firstEnd = (stage.steps[1]?.[0] ?? 0) - 0.001;
  stage.render(firstEnd);
  for (const [prefix, values] of [
    ['h', data.block],
    ['b', data.body],
  ] as const) {
    for (const [index, value] of values.entries()) {
      const row = svg
        .find(`${prefix}${String(index + 1)}`)
        ?.children.find(({ localName }) => localName === 'text');
      expect(row?.textContent).toBe(value);
      expect(Number(row?.getAttribute('y'))).toBeLessThan(300);
    }
  }
  expect(svg.find('cm')?.style['opacity']).toBe('0');
  stage.render(3.599);
  expect(svg.find('cm')?.style['opacity']).toBe('1');
  expect(svg.find('cr')?.style['opacity']).toBe('0');
  stage.render(stage.duration);
  expect(svg.find('cm')?.children.at(-1)?.style['fill']).toBe('var(--_scene-ink-muted)');
});

it('S3 rejects every independent invalid input field and caption count', () => {
  const result = validateScene(definition.descriptor, {
    type: 'anatomy',
    data: {
      parts: Array<string>(5).fill('Zone'),
      chips: ['POST'],
      block: [7],
      body: Array<string>(7).fill('Value'),
    },
    say: ['Only one.'],
  });
  expect(result.ok).toBe(false);
  expect(result.issues.map((issue) => issue.path)).toEqual([
    'data.parts',
    'data.chips',
    'data.block',
    'data.block[0]',
    'data.body',
    'say',
  ]);
});
