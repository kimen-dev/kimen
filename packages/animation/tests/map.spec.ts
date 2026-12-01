// @spec:265-scenes-things
import { expect, it } from 'vitest';

import { sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/map.js';
import reference from '../browser-tests/fixtures/references/map/three-places/spec.json';
import { paintedStage } from './fixtures/painted-stage.js';

function input(variant: string) {
  if (variant === 'card') return reference.data;
  const count = variant === 'minimum' ? 2 : 6;
  return {
    places: Array.from({ length: count }, (_, index) => `Site ${String(index + 1)}`),
    note: 'Schematic',
  };
}

it.each(['minimum', 'card', 'maximum'])(
  'S26 paints the %s geometry at deterministic times',
  (variant) => {
    const data = input(variant);
    const timing = sceneSchedule(definition.descriptor, data);
    const say = timing.steps.map(([, line]) => line);
    expect(validateScene(definition.descriptor, { type: 'map', data, say }).ok).toBe(true);
    expect(timing.duration).toBeGreaterThanOrEqual(6);
    expect(timing.duration).toBeLessThanOrEqual(11);
    for (const [index, [time]] of timing.steps.entries()) {
      const length = (timing.steps[index + 1]?.[0] ?? timing.duration) - time;
      expect(length).toBeGreaterThanOrEqual(1.6 - 1e-9);
      expect(length).toBeLessThanOrEqual(3);
    }
    const { svg, stage } = paintedStage(definition, data);
    const firstEnd = (stage.steps[1]?.[0] ?? 0) - 0.001;
    stage.render(firstEnd);
    expect(svg.find('n')?.getAttribute('cx')).toBe('236');
    expect(svg.find('s')?.getAttribute('cx')).toBe('452');
    expect(svg.find('tk')?.style['opacity']).toBe('0');
    stage.render(3.999);
    expect(svg.find('s')?.getAttribute('transform')).toContain('scale(1.2 1.2)');
    stage.render(stage.duration);
    expect(svg.find('tk')?.getAttribute('transform')).toBe('translate(452 262)');
    expect(svg.find('s')?.style['fill']).toBe('var(--_scene-accent)');
  },
);

it('S27 rejects every independent invalid input field and caption count', () => {
  const result = validateScene(definition.descriptor, {
    type: 'map',
    data: { places: [7], note: {} },
    say: ['Only one.'],
  });
  expect(result.ok).toBe(false);
  expect(result.issues.map((issue) => issue.path)).toEqual([
    'data.places',
    'data.places[0]',
    'data.note',
    'say',
  ]);
});

it('S26 describes position and routing without interpreting dot size as a quantity', () => {
  const descriptor = definition.descriptor;
  expect(descriptor.question).toBe('Where are the places, and which route connects them?');
  for (const count of [2, 3, 4, 5, 6]) {
    const data = { places: Array<string>(count).fill('Place') };
    expect(sceneSchedule(descriptor, data).steps[1]?.[1]).toBe('The dot sizes are illustrative.');
  }
});
