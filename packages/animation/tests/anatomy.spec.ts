// @spec:265-scenes-things
import { expect, it } from 'vitest';

import { sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/anatomy.js';
import reference from '../browser-tests/fixtures/references/anatomy/http-request/spec.json';
import { paintedStage } from './fixtures/painted-stage.js';

function input(variant: string) {
  if (variant === 'card') return reference.data;
  const count = variant === 'minimum' ? 2 : 6;
  return {
    ...reference.data,
    block: Array<string>(count).fill('Context'),
    body: Array<string>(count).fill('Value'),
  };
}

it.each(['minimum', 'card', 'maximum'])(
  'S2 paints the %s geometry at deterministic times',
  (variant) => {
    const data = input(variant);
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
    const { svg, stage } = paintedStage(definition, validated.value.data);
    const firstEnd = (stage.steps[1]?.[0] ?? 0) - 0.001;
    stage.render(firstEnd);
    const first = svg.find('h1')?.children.at(-1);
    const last = svg.find(`b${String(data.body.length)}`)?.children.at(-1);
    expect(first?.getAttribute('y')).not.toBeNull();
    expect(Number(last?.getAttribute('y'))).toBeLessThan(300);
    expect(svg.find('cm')?.style['opacity']).toBe('0');
    stage.render(3.599);
    expect(svg.find('cm')?.style['opacity']).toBe('1');
    expect(svg.find('cr')?.style['opacity']).toBe('0');
    stage.render(stage.duration);
    expect(svg.find('cm')?.children.at(-1)?.style['fill']).toBe('var(--_scene-ink-muted)');
  },
);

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
