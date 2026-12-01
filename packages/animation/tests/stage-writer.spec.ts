import { expect, it, vi } from 'vitest';

import { paintedStage } from './fixtures/painted-stage.js';

it('fits and paints anchored mono labels on token-backed boxes and callouts', () => {
  const measureText = vi.fn((text: string, size: number) => ({
    width: text.length * size * 0.6,
    lineHeight: size * 1.1,
  }));
  const { stage, svg } = paintedStage(
    {
      schedule: () => ({ duration: 6, steps: [[0, 'Inspect the panel.']] }),
      build(writer) {
        writer.box({
          id: 'panel',
          x: 20,
          y: 30,
          width: 120,
          height: 40,
          label: '<slot>',
          fill: 'surface',
          labelSize: 13,
          font: 'mono',
        });
        writer.callout({
          id: 'label',
          x: 20,
          y: 90,
          d: 'M80 80H30',
          text: 'Start here',
          width: 75,
          size: 12,
          font: 'mono',
          anchor: 'start',
          arrow: false,
        });
        writer.point(0, 'label');
      },
    },
    null,
    { measureText, direction: 'rtl' },
  );
  stage.render(1);
  expect(svg.find('panel')?.children[0]?.style['fill']).toBe('var(--_scene-surface)');
  expect(svg.find('panel')?.children[1]?.getAttribute('font-size')).toBe('13');
  expect(svg.find('label')?.children.at(-1)?.getAttribute('text-anchor')).toBe('end');
  expect(svg.find('label')?.children.at(-1)?.style['fontFamily']).toContain('--ki-scene-font-mono');
  expect(measureText).toHaveBeenCalledWith('<slot>', 13, 600, 'mono');
  expect(svg.find('label-line')?.localName).toBe('path');
});

it('builds a custom graphic with the stage document and paints it at seek time', () => {
  const { stage, svg } = paintedStage(
    {
      schedule: () => ({ duration: 6, steps: [[0, 'Inspect the mark.']] }),
      build(writer) {
        writer.custom(
          'mark',
          (document) => document.createElementNS('http://www.w3.org/2000/svg', 'circle'),
          { opacity: 0 },
          (write, frame) => {
            write('cx', String(frame.x));
          },
        );
        writer.appear(0, 'mark', { rise: 0 });
        writer.move(1, 'mark', { x: 30, y: 0, duration: 2 });
      },
    },
    null,
  );
  stage.render(2);
  expect(svg.find('mark')?.getAttribute('cx')).toBe('15');
  stage.render(0);
  expect(svg.find('mark')?.style['opacity']).toBe('0');
});
