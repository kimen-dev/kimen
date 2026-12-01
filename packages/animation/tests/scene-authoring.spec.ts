import { expect, it } from 'vitest';

import { sceneSchema } from '../src/contracts/scene-schema.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { fitFontSize } from '../src/engine/metrics.js';
import { createStageSurface } from './fixtures/stage-surface.js';

it('fits a glyph run in both dimensions without enlarging it', () => {
  const size = fitFontSize(100, 120, 35, { width: 400, lineHeight: 125 });
  expect(size).toBeCloseTo(28);
  expect(fitFontSize(100, 405, 130, { width: 400, lineHeight: 125 })).toBe(100);
});

it('reports a numeric relation alongside independent errors and documents it in schema', () => {
  const descriptor = {
    id: 'counts',
    name: 'Counts',
    question: 'How many?',
    family: 'quantities',
    use: 'To explain counts.',
    avoid: 'For a sequence.',
    fields: {
      selected: { kind: 'integer', required: true },
      total: { kind: 'integer', required: true },
    },
    parts: [],
    schedule: { profile: { duration: 2, steps: [[0, 'Count the items.']] } },
    rules: [
      {
        kind: 'number-max-offset',
        path: 'selected',
        source: 'total',
        offset: -1,
        code: 'selected-count',
        message: 'must be less than data.total',
      },
    ],
  } as const;
  const input = {
    type: 'counts',
    data: { selected: 2, total: 2 },
    say: [],
  };
  expect(validateScene(descriptor, input).issues).toEqual([
    { code: 'selected-count', path: 'data.selected', message: 'must be less than data.total' },
    { code: 'caption-count', path: 'say', message: 'needs 1 lines, one per step (got 0)' },
  ]);
  expect(sceneSchema(descriptor)['$comment']).toBe(
    'selected-count: data.selected must be less than data.total',
  );
  expect(
    validateScene(descriptor, {
      ...input,
      data: { selected: 1, total: 2 },
      say: ['Count the items.'],
    }).ok,
  ).toBe(true);
});

it('paints fractional figures, dashed connectors and a fixed outline', () => {
  const descriptor = {
    id: 'counts',
    name: 'Counts',
    question: 'How many?',
    family: 'quantities',
    use: 'To explain counts.',
    avoid: 'For a sequence.',
    fields: {},
    parts: [],
    schedule: { profile: { duration: 2, steps: [[0, 'Count the items.']] } },
  } as const;
  const { stage, svg } = createStageSurface(
    {
      descriptor,
      build(writer) {
        writer.num({
          id: 'value',
          x: 100,
          y: 80,
          size: 60,
          width: 120,
          height: 35,
          value: -1.25,
          significantDigits: 8,
        });
        writer.line({
          id: 'rail',
          d: 'M40 100H160',
          dashed: true,
          fixedStroke: true,
          hidden: true,
        });
        writer.draw(1, 'rail', { duration: 0.5 });
      },
    },
    null,
  );
  stage.render(0);
  expect(svg.find('rail')?.style.strokeOpacity).toBe('0');
  stage.render(2);
  expect(svg.find('rail')?.style.strokeOpacity).toBe('1');
  expect(svg.find('rail')?.getAttribute('vector-effect')).toBe('non-scaling-stroke');
  expect(svg.find('value')?.textContent).toBe('-1.25');
  expect(Number(svg.find('value')?.getAttribute('font-size'))).toBeLessThan(35);
});
