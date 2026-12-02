import { expect, it } from 'vitest';

import type { StageDefinition } from '../src/engine/stage.js';
import { testStage } from './fixtures/stage.js';

it('paints anchored chart values, a muted title box and an outlined accent region', () => {
  const definition: StageDefinition<null> = {
    schedule: () => ({ duration: 6, steps: [[0, 'First']] }),
    build(stage) {
      stage.box({
        id: 'title',
        x: 10,
        y: 10,
        width: 100,
        height: 40,
        label: 'Title',
        labelSize: 18,
        fill: 'node-muted',
      });
      stage.text({ id: 'label', x: 100, y: 100, text: 'Name', width: 70, size: 16, anchor: 'end' });
      stage.num({ id: 'value', x: 200, y: 200, value: 42, size: 16, anchor: 'end' });
      stage.shape({ id: 'region', x: 0, y: 0, d: 'M0 0H20V20Z', accent: true });
    },
  };
  const { svg, stage } = testStage(definition, null);
  stage.render(6);

  expect(svg.querySelector('[part="label"] text')?.getAttribute('text-anchor')).toBe('end');
  expect(svg.querySelector('[part="value"]')?.getAttribute('text-anchor')).toBe('end');
  expect(svg.querySelector('[part="value"]')?.textContent).toBe('42');
  expect(svg.querySelector('[part="title"] text')?.getAttribute('font-size')).toBe('18');
  expect(svg.querySelector<SVGRectElement>('[part="title"] rect')?.style.fill).toBe(
    'var(--_scene-node-muted)',
  );
  expect(svg.querySelector<SVGElement>('[part="region"]')?.style.fill).toBe(
    'var(--_scene-accent-soft)',
  );
  expect(svg.querySelector<SVGElement>('[part="region"]')?.style.stroke).toBe(
    'var(--_scene-accent)',
  );
});
