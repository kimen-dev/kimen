import { expect, it } from 'vitest';

import { renderStage } from './fixtures/render-stage.js';

it('keeps continuous streams populated up to a nonintegral final period', () => {
  const { stage, svg } = renderStage(
    {
      schedule: () => ({ duration: 4, steps: [[0, 'Follow the stream.']] }),
      build(writer) {
        writer.path({ id: 'route', d: 'M0 40H120' });
        writer.stream(0.5, 'route', { count: 4, period: 1.4, duration: 2.4, continuous: true });
      },
    },
    null,
  );
  const dots = () => [...svg.querySelectorAll<SVGElement>('[part^="stream-"]')];
  stage.render(2.899);
  const positions = dots().map((dot) => dot.getAttribute('transform'));
  expect(positions).toHaveLength(4);
  expect(new Set(positions).size).toBe(4);
  expect(dots().every((dot) => Number(dot.style.opacity) > 0)).toBe(true);
  stage.render(3.4);
  expect(dots().every((dot) => dot.style.opacity === '0')).toBe(true);
  stage.render(2.899);
  expect(dots().map((dot) => dot.getAttribute('transform'))).toEqual(positions);
});
