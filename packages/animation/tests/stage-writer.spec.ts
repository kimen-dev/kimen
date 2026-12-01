import { expect, it, vi } from 'vitest';

import { sampleStage } from './fixtures/stage-svg.js';

const schedule = () => ({ duration: 2, steps: [[0, 'Start']] as const });

it('fits and anchors display text with the requested font and ink', () => {
  const measureText = vi.fn((text: string, size: number) => ({
    width: text.length * size,
    lineHeight: size,
  }));
  const { svg, stage } = sampleStage(
    {
      schedule,
      build(stage) {
        stage.text({
          id: 'heading',
          x: 20,
          y: 40,
          width: 75,
          height: 24,
          size: 20,
          text: 'Chapter',
          family: 'display',
          anchor: 'start',
          ink: 'accent-text',
        });
      },
    },
    null,
    { measureText, direction: 'rtl' },
  );
  stage.render(0);
  expect(measureText).toHaveBeenCalledWith('Chapter', 20, 600, 'display');
  const text = svg
    .part('heading')
    .descendants()
    .find((node) => node.localName === 'text');
  expect(text?.getAttribute('text-anchor')).toBe('end');
  expect(text?.getAttribute('x')).toBe('20');
  expect(text?.textContent).toBe('Ch…');
  expect(text?.style['fontFamily']).toContain('--ki-scene-font-display');
  expect(text?.style['fill']).toBe('var(--_scene-accent-text)');
});

it('paints custom graphics with their own document and the sampled authored time', () => {
  const { svg, stage } = sampleStage(
    {
      schedule,
      build(stage) {
        stage.custom(
          'sample',
          (document) => document.createElementNS('http://www.w3.org/2000/svg', 'circle'),
          {},
          (write, _frame, seconds) => {
            write('cx', String(seconds));
          },
        );
      },
    },
    null,
  );
  stage.render(1.25);
  expect(svg.part('sample').getAttribute('cx')).toBe('1.25');
  stage.render(6);
  expect(svg.part('sample').getAttribute('cx')).toBe('2');
  stage.render(0.5);
  expect(svg.part('sample').getAttribute('cx')).toBe('0.5');
});

it('preserves a mark’s authored role and lets the active accent take it over', () => {
  const { svg, stage } = sampleStage(
    {
      schedule,
      build(stage) {
        stage.rect({
          id: 'track',
          x: 4,
          y: 0,
          width: 50,
          height: 26,
          radius: 13,
          tokenRadius: true,
          fill: 'connector',
        });
        stage.dot({ id: 'knob', x: 18, y: 13, fill: 'node' });
        stage.line({ id: 'rule', d: 'M0 0H10', ink: 'mark' });
        stage.highlight(1, 'track');
      },
    },
    null,
  );
  stage.render(0);
  expect(svg.part('track').style['fill']).toBe('var(--_scene-connector)');
  expect(svg.part('track').style['rx']).toContain('--ki-scene-radius-mark');
  expect(svg.part('knob').style['fill']).toBe('var(--_scene-node)');
  expect(svg.part('rule').style['stroke']).toBe('var(--_scene-mark)');
  stage.render(2);
  expect(svg.part('track').style['fill']).toBe('var(--_scene-accent)');
});
