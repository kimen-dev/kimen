import { expect, it } from 'vitest';

import { testStage } from './fixtures/stage.js';

it('fits a single line without ellipsizing its preserved measurement', () => {
  const { stage, svg } = testStage(
    {
      schedule: () => ({ duration: 2, steps: [[0, 'Read the measurement']] }),
      build(writer) {
        writer.text({
          id: 'value',
          x: 100,
          y: 40,
          text: 'A very long legend  2 ms',
          preserve: { value: '  2 ms', side: 'end' },
          size: 12,
          width: 72,
        });
      },
    },
    {},
  );
  stage.render(1);
  expect(svg.querySelector('[part="value"] text')?.textContent).toBe('A ver…  2 ms');
});

it('pairs an authored text part with the accent fill during a highlight', () => {
  const { stage, svg } = testStage(
    {
      schedule: () => ({ duration: 2, steps: [[0, 'Read the label']] }),
      build(writer) {
        writer.text({
          id: 'label',
          x: 100,
          y: 40,
          text: 'Read',
          ink: 'on-ink',
          onAccent: true,
          size: 12,
          width: 72,
        });
        writer.highlight(0, 'label', { duration: 1 });
      },
    },
    {},
  );
  const text = svg.querySelector<SVGTextElement>('[part="label"] text');
  stage.render(0);
  expect(text?.style.fill).toBe('var(--_scene-on-ink)');
  stage.render(0.5);
  expect(text?.style.fill).toBe(
    'color-mix(in srgb, var(--_scene-on-accent) 50%, var(--_scene-on-ink))',
  );
  stage.render(1);
  expect(text?.style.fill).toBe('var(--_scene-on-accent)');
});

it('fits actual text bounds and tries a smaller size before shortening the label', () => {
  const { stage, svg } = testStage(
    {
      schedule: () => ({ duration: 2, steps: [[0, 'Read the label']] }),
      build(writer) {
        for (const [id, text] of [
          ['fit', '1234567890'],
          ['trim', '12345678901234567890'],
        ] as const) {
          writer.text({
            id,
            x: 50,
            y: 40,
            text,
            size: 10,
            width: 60,
            fitWithin: { contains: ({ width }) => width <= 52, scale: 0.85 },
          });
        }
      },
    },
    {},
    { padding: 0.5 },
  );
  stage.render(1);
  expect(svg.querySelector('[part="fit"] text')?.textContent).toBe('1234567890');
  expect(svg.querySelector('[part="fit"] text')?.getAttribute('font-size')).toBe('8.5');
  expect(svg.querySelector('[part="trim"] text')?.textContent).toBe('1234567…');
  expect(svg.querySelector('[part="trim"] text')?.getAttribute('font-size')).toBe('10');
  expect(svg.querySelector('[part="trim"] title')?.textContent).toBe('12345678901234567890');
});
