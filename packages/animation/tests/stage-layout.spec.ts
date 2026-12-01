import { expect, it } from 'vitest';
import type { StageDefinition } from '../src/engine/stage.js';
import { renderStage } from './fixtures/render-stage.js';

const definition: StageDefinition<null> = {
  schedule: () => ({ duration: 3, steps: [[0, 'Start.']] }),
  build(stage) {
    stage.line({ id: 'band', d: 'M0 40H120', ink: 'series-2', cap: 'butt' });
    stage.rect({ id: 'mark', x: 5, y: 5, width: 100, height: 20, radius: 6, ink: 'series-4' });
    stage.text({
      id: 'label',
      x: 80,
      y: 80,
      size: 15,
      width: 100,
      anchor: 'end',
      family: 'mono',
      text: 'Named',
    });
    stage.num({
      id: 'value',
      x: 270,
      y: 80,
      size: 20,
      width: 80,
      height: 20,
      value: 7,
      anchor: 'start',
      template: 'Count {n} {n}',
    });
    stage.stream(0, 'band', { duration: 2, count: 2, period: 1, radius: 4 });
  },
};

it('uses authored band and mark roles, butt caps and theme-scaled corners', () => {
  const { svg, stage } = renderStage(definition, null);
  stage.render(1);
  const band = svg.querySelector<SVGElement>('[part="band"]');
  expect(band?.style.stroke).toBe('var(--_scene-series-2)');
  expect(band?.style.strokeLinecap).toBe('butt');
  const mark = svg.querySelector<SVGElement>('[part="mark"]');
  expect(mark?.style.fill).toBe('var(--_scene-series-4)');
  expect(mark?.getAttribute('rx')).toBe('3');
  expect(svg.querySelector('[part^="stream-"] circle')?.getAttribute('r')).toBe('4');
});

it('keeps the physical anchor in RTL and bounds repeated number templates', () => {
  const { svg, stage } = renderStage(definition, null, 'rtl');
  stage.render(1);
  const label = svg.querySelector<SVGElement>('[part="label"] text');
  expect(label?.style.fontFamily).toContain('--ki-scene-font-mono');
  expect(label?.getAttribute('text-anchor')).toBe('start');
  const value = svg.querySelector('[part="value"]');
  expect(value?.getAttribute('text-anchor')).toBe('end');
  expect(value?.textContent).toBe('Count 7…');
});
