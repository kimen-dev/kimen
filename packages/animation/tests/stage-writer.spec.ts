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
          labelFamily: 'mono',
        });
        writer.callout({
          id: 'label',
          x: 20,
          y: 90,
          d: 'M80 80H30',
          text: 'Start here',
          width: 75,
          size: 12,
          family: 'mono',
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

it('fits one scaled row into a positive height that is shorter than the requested line', () => {
  const { stage, svg } = paintedStage(
    {
      schedule: () => ({ duration: 6, steps: [[0, 'Inspect the row.']] }),
      build(writer) {
        writer.text({ id: 'row', x: 20, y: 30, width: 100, height: 13, size: 12, text: 'Code' });
      },
    },
    null,
    { fontScale: 1.15 },
  );
  stage.render(1);
  const row = svg.find('row')?.children.find(({ localName }) => localName === 'text');
  expect(row?.textContent).toBe('Code');
  expect(Number(row?.getAttribute('font-size')) * 1.1).toBeLessThanOrEqual(13);
});

it('highlights a path interval using eased position in either traversal direction', () => {
  const { stage, svg } = paintedStage(
    {
      schedule: () => ({ duration: 6, steps: [[0, 'Follow the marker.']] }),
      build(writer) {
        writer.box({ id: 'layer', x: 0, y: 20, width: 40, height: 30 });
        writer.path({ id: 'route', d: 'M20 0V100' });
        writer.token({ id: 'tk' });
        const highlight = [{ target: 'layer', from: 0.2, to: 0.5 }];
        writer.travel(0, 'tk', 'route', { duration: 2, highlight });
        writer.travel(3, 'tk', 'route', { duration: 2, reverse: true, highlight });
      },
    },
    null,
    { ease: (progress) => progress * progress },
  );
  const rect = svg.find('layer')?.children[0];
  stage.render(1);
  expect(svg.find('tk')?.getAttribute('transform')).toBe('translate(20 25)');
  expect(rect?.style['fill']).toBe('var(--_scene-accent-soft)');
  stage.render(2);
  expect(rect?.style['fill']).toBe('var(--_scene-node)');
  stage.render(4.6);
  expect(rect?.style['fill']).toBe('var(--_scene-accent-soft)');
  stage.render(5);
  expect(rect?.style['fill']).toBe('var(--_scene-node)');
});
