import { expect, it } from 'vitest';

import type { StageDefinition } from '../src/engine/stage.js';
import { createStageSurface } from './fixtures/stage-surface.js';

const definition: StageDefinition<null> = {
  schedule: () => ({ duration: 2, steps: [[0, 'Show the scale']] }),
  build(stage) {
    stage.onHud(() => {
      stage.text({
        id: 'scale',
        text: '1 m',
        x: 28,
        y: 314,
        width: 580,
        size: 36,
        family: 'display',
      });
      stage.text({ id: 'object', text: 'A person', x: 28, y: 340, width: 580, size: 15 });
      stage.spaceScaledLabels('scale', 'object', 4);
    });
  },
};

it.each([
  { fontScale: 1, objectTop: 318, y: 0 },
  { fontScale: 3, objectTop: 318, y: -12 },
  { fontScale: 3, objectTop: 334, y: 0 },
  // At 320px the group boxes touch, but the rendered text overlaps by 4.25px.
  { fontScale: 3, objectTop: 326, ascentMismatch: 4.25, y: -12.5 },
])(
  'fits measured label boxes at type scale $fontScale and lower edge $objectTop',
  ({ fontScale, objectTop, ascentMismatch = 0, y }) => {
    const screenScale = 0.5;
    const bounds = (part: string | undefined) =>
      part === 'scale' ? { y: 280, height: 46 } : { y: objectTop, height: 22 };
    const { stage, svg } = createStageSurface(definition, null, {
      fontScale,
      screenScale,
      bounds,
      clientBounds(part) {
        const box = bounds(part);
        return {
          y: box.y * screenScale,
          height: box.height * screenScale + (part === 'scale' ? ascentMismatch : 0),
        };
      },
    });
    stage.render(1.5);
    expect(svg.find('scale')?.getAttribute('transform')).toBe(`translate(0 ${String(y)})`);
    expect(svg.find('object')?.getAttribute('transform')).toBe('translate(0 0)');
    stage.render(0.5);
    expect(svg.find('scale')?.getAttribute('transform')).toBe(`translate(0 ${String(y)})`);
  },
);
