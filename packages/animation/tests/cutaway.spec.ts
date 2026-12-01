// @spec:265-scenes-things
import { expect, it } from 'vitest';

import { sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/cutaway.js';
import reference from '../browser-tests/fixtures/references/cutaway/four-entries/spec.json';
import { paintedStage } from './fixtures/painted-stage.js';

function input(variant: string) {
  if (variant === 'card') return reference.data;
  const count = variant === 'minimum' ? 2 : 6;
  return { ...reference.data, inner: [...Array<string>(count - 1).fill('Wrapper'), 'Value'] };
}

it.each(['minimum', 'card', 'maximum'])(
  'S14 paints the %s geometry at deterministic times',
  (variant) => {
    const data = input(variant);
    const timing = sceneSchedule(definition.descriptor, data);
    const say = timing.steps.map(([, line]) => line);
    expect(validateScene(definition.descriptor, { type: 'cutaway', data, say }).ok).toBe(true);
    expect(timing.duration).toBeGreaterThanOrEqual(6);
    expect(timing.duration).toBeLessThanOrEqual(11);
    for (const [index, [time]] of timing.steps.entries()) {
      const length = (timing.steps[index + 1]?.[0] ?? timing.duration) - time;
      expect(length).toBeGreaterThanOrEqual(1.6 - 1e-9);
      expect(length).toBeLessThanOrEqual(3);
    }
    const { svg, stage } = paintedStage(definition, data, { fontScale: 1.15 });
    const firstEnd = (stage.steps[1]?.[0] ?? 0) - 0.001;
    stage.render(firstEnd);
    expect(svg.find('facet')?.style['opacity']).toBe('1');
    expect(
      svg.find('facet')?.children.find(({ localName }) => localName === 'text')?.textContent,
    ).toBe(data.face);
    expect(svg.find('srt')?.style['opacity']).toBe('0');
    stage.render(4.399);
    expect(svg.find('facet')?.style['opacity']).toBe('0');
    const required = ['srt', 'btt', 'slt', 'inner0', 'inner1'].slice(0, data.inner.length - 1);
    for (const [index, part] of [...required, 'slv'].entries()) {
      expect(
        svg.find(part)?.children.find(({ localName }) => localName === 'text')?.textContent,
      ).toBe(data.inner[index]);
    }
    expect(svg.find('st')?.style['opacity']).toBe('1');
    expect(svg.find('slt')?.style['opacity']).toBe(data.inner.length >= 4 ? '1' : undefined);
    expect(svg.find('inner1')?.style['opacity']).toBe(data.inner.length === 6 ? '1' : undefined);
  },
);

it('S15 rejects every independent invalid input field and caption count', () => {
  const result = validateScene(definition.descriptor, {
    type: 'cutaway',
    data: { outside: 'Object', face: 7, inner: ['Only one'], side: [] },
    say: ['Only one.'],
  });
  expect(result.ok).toBe(false);
  expect(result.issues.map((issue) => issue.path)).toEqual([
    'data.face',
    'data.inner',
    'data.side',
    'say',
  ]);
});
