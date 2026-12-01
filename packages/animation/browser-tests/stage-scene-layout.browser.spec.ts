import { expect, it } from 'vitest';

import { layout } from '../src/engine/layout.js';
import { Stage, type StageDefinition } from '../src/engine/stage.js';
import { textMeasurer } from '../src/player/scene-theme.js';

it('measures aligned display text in its paint font and keeps all glyphs inside its bounds', () => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.style.setProperty('--ki-scene-font-display', 'monospace');
  document.body.append(svg);
  try {
    const text = 'W'.repeat(30);
    const definition: StageDefinition<null> = {
      schedule: () => ({ duration: 6, steps: [[0, 'Display text']] }),
      build(stage) {
        layout.text(stage, {
          id: 'label',
          x: 100,
          y: 120,
          text,
          family: 'display',
          align: 'left',
          size: 44,
          width: 300,
          height: 45,
          fit: 'shrink',
        });
      },
    };
    const stage = new Stage(svg, definition, null, {
      locale: 'ar',
      direction: 'rtl',
      fontScale: 1,
      radiusScale: 1,
      rise: 0,
      ease: (progress) => progress,
      measureText: textMeasurer(svg, 'rtl'),
    });
    stage.render(0);
    const label = svg.querySelector('text');
    if (!label) throw new Error('Missing Stage text');
    expect(label.textContent).toBe(text);
    expect(getComputedStyle(label).fontFamily).toBe('monospace');
    expect(label.getBBox().x).toBeCloseTo(100, 0);
    expect(label.getBBox().width).toBeLessThan(301);
  } finally {
    svg.remove();
  }
});
