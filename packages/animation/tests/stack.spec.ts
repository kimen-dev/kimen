// @spec:265-scenes-things
import { expect, it } from 'vitest';

import { sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/stack.js';
import { sceneEase } from '../src/player/scene-theme.js';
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

it.each([2, 6])(
  'S8 emphasizes the layer carrying the request or response with %i layers',
  (count) => {
    const data = input(count === 2 ? 'minimum' : 'maximum');
    const { svg, stage } = paintedStage(definition, data, {
      ease: sceneEase('cubic-bezier(0.65, 0, 0.35, 1)'),
    });
    const start = stage.steps[2]?.[0] ?? 0;
    const end = stage.steps[3]?.[0] ?? 0;
    const passed = [new Set<number>(), new Set<number>()] as const;
    for (let time = start + 0.1; time < stage.duration; time += 0.025) {
      stage.render(time);
      const y = Number(
        /translate\(104 ([^)]+)\)/u.exec(svg.find('tk')?.getAttribute('transform') ?? '')?.[1],
      );
      const layers = data.layers.map((_, index) => {
        const group = svg.find(`l${String(index)}`);
        const box = group?.children[0];
        const top =
          Number(box?.getAttribute('y')) +
          Number(/translate\(-90 ([^)]+)\)/u.exec(group?.getAttribute('transform') ?? '')?.[1]);
        return {
          top,
          bottom: top + Number(box?.getAttribute('height')),
          paint: box?.style['fill'],
        };
      });
      const carrying = layers.findIndex(({ top, bottom }) => y >= top && y <= bottom);
      if (carrying < 0) continue;
      passed[time < end ? 0 : 1].add(carrying);
      expect(
        layers
          .map(({ paint }, index) => [index, paint])
          .filter(([, paint]) => paint === 'var(--_scene-accent-soft)')
          .map(([index]) => index),
        String(time),
      ).toEqual([carrying]);
    }
    expect(passed.map((layers) => layers.size)).toEqual([count, count]);
  },
);
