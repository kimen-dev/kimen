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
