// @spec:265-scenes-things
import { expect, it } from 'vitest';

import { sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/lens.js';
import reference from '../browser-tests/fixtures/references/lens/request-field/spec.json';
import { paintedStage } from './fixtures/painted-stage.js';

function input(variant: string) {
  if (variant === 'card') return reference.data;
  return variant === 'maximum'
    ? { finding: 'A'.repeat(60), note: 'B'.repeat(60) }
    : { finding: 'X' };
}

it.each(['minimum', 'card', 'maximum'])(
  'S20 paints the %s geometry at deterministic times',
  (variant) => {
    const data = input(variant);
    const timing = sceneSchedule(definition.descriptor, data);
    const say = timing.steps.map(([, line]) => line);
    expect(validateScene(definition.descriptor, { type: 'lens', data, say }).ok).toBe(true);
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
    expect(svg.find('field')?.children).toHaveLength(240);
    expect(svg.find('lens')?.style['opacity']).toBe('0');
    expect(svg.find('co-ground')?.style['opacity']).toBe('0');
    stage.render(4.199);
    expect(svg.find('lens')?.style['opacity']).toBe('1');
    expect(svg.find('lens')?.getAttribute('transform')).toBe('translate(110 40)');
    stage.render(5.649);
    const target = svg.find('field')?.children[154];
    expect(target?.style['stroke']).toBe('none');
    stage.render(6.399);
    expect(target?.style['stroke']).toBe('var(--_scene-surface)');
    expect(target?.style['strokeWidth']).toBe('var(--ki-scene-stroke-connector)');
    expect(svg.find('co')?.style['opacity']).toBe('0');
    const overlays = svg.find('lens')?.children.slice(2);
    expect(overlays?.map(({ localName }) => localName)).toEqual([
      'circle',
      'path',
      'circle',
      'path',
    ]);
    expect(overlays?.slice(0, 2).map((mark) => mark.style['stroke'])).toEqual(
      Array(2).fill('var(--_scene-surface)'),
    );
    expect(overlays?.slice(2).map((mark) => mark.style['stroke'])).toEqual(
      Array(2).fill('var(--_scene-accent)'),
    );
    stage.render(stage.duration);
    expect(svg.find('lens')?.getAttribute('transform')).toBe('translate(229 103)');
    expect(svg.find('co')?.style['opacity']).toBe('1');
    expect(svg.find('co-ground')?.style['opacity']).toBe('1');
    expect(svg.find('co-ground')?.children[0]?.style['fill']).toBe('var(--_scene-surface)');
    const field = svg.find('field');
    expect(field?.children[154]?.style['fill']).toBe('var(--_scene-accent)');
    expect(svg.find('lens')?.children[1]?.children[1]?.getAttribute('href')).toBe(
      `#${field?.getAttribute('id') ?? ''}`,
    );
  },
);

it('S21 rejects every independent invalid input field and caption count', () => {
  const result = validateScene(definition.descriptor, {
    type: 'lens',
    data: { finding: 7, note: 'A'.repeat(61) },
    say: ['Only one.'],
  });
  expect(result.ok).toBe(false);
  expect(result.issues.map((issue) => issue.path)).toEqual(['data.finding', 'data.note', 'say']);
});
