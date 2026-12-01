// @spec:265-scenes-things
import { expect, it } from 'vitest';

import { sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/stack.js';
import reference from '../browser-tests/fixtures/references/stack/five-layers/spec.json';
import { paintedStage } from './fixtures/painted-stage.js';

function input(variant: string) {
  if (variant === 'card') return reference.data;
  const count = variant === 'minimum' ? 2 : 6;
  return {
    layers: Array.from({ length: count }, (_, index) => ({
      label: `Layer ${String(index + 1)}`,
      note: 'Depends on the layer below',
    })),
  };
}

it.each(['minimum', 'card', 'maximum'])(
  'S8 paints the %s geometry at deterministic times',
  (variant) => {
    const data = input(variant);
    const timing = sceneSchedule(definition.descriptor, data);
    const say = timing.steps.map(([, line]) => line);
    expect(validateScene(definition.descriptor, { type: 'stack', data, say }).ok).toBe(true);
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
    const last = `l${String(data.layers.length - 1)}`;
    const bottom = svg.find(last)?.children[0];
    expect(Number(bottom?.getAttribute('y')) + Number(bottom?.getAttribute('height'))).toBeLessThan(
      330,
    );
    const descendEnd = stage.steps[3]?.[0] ?? 7;
    stage.render(descendEnd - 0.001);
    const marker = svg.find('tk');
    expect(marker?.getAttribute('transform')).toContain('translate(104 ');
    const arrived = marker?.getAttribute('transform');
    stage.render(stage.duration);
    expect(marker?.getAttribute('transform')).not.toBe(arrived);
    expect(svg.find('l0')?.children[0]?.style['fill']).toBe('var(--_scene-accent-soft)');
  },
);

it('S9 rejects every independent invalid input field and caption count', () => {
  const result = validateScene(definition.descriptor, {
    type: 'stack',
    data: { layers: [{ label: 7 }] },
    say: ['Only one.'],
  });
  expect(result.ok).toBe(false);
  expect(result.issues.map((issue) => issue.path)).toEqual([
    'data.layers',
    'data.layers[0].label',
    'say',
  ]);
});
