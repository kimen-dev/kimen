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
      trimLabel: true,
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
  expect(value?.textContent).toContain('7');
  expect(value?.textContent).toContain('…');
  expect(value?.getAttribute('aria-label')).toBe('Count 7 {n}');
});

it('preserves the default rounding and only replaces the first number placeholder', () => {
  const { svg, stage } = renderStage(
    {
      ...definition,
      build(writer) {
        writer.num({
          id: 'value',
          x: 10,
          y: 10,
          value: -1.5,
          size: 12,
          percent: true,
          template: '{n} / {n}',
        });
      },
    },
    null,
  );
  stage.render(1);
  expect(svg.querySelector('[part="value"]')?.textContent).toBe('-1% / {n}');
});

it.each(['ltr', 'rtl'] as const)('keeps the quantity in a bounded %s template', (direction) => {
  const label =
    direction === 'ltr'
      ? 'A long description of permanent waiting items'
      : 'عدد العناصر المنتظرة طويلا في هذه القائمة الطويلة';
  const { svg, stage } = renderStage(
    {
      ...definition,
      build(writer) {
        writer.num({
          id: 'value',
          x: 12,
          y: 20,
          value: 1234,
          size: 14,
          width: 110,
          template: `${label} {n} ${label}`,
          trimLabel: true,
        });
      },
    },
    null,
    direction,
  );
  stage.render(1);
  const number = svg.querySelector('[part="value"]');
  expect(number?.textContent).toContain('1,234');
  expect(number?.textContent).toContain('…');
  expect(
    ((number?.textContent.length ?? 0) * Number(number?.getAttribute('font-size'))) / 2,
  ).toBeLessThanOrEqual(110);
  expect(number?.getAttribute('aria-label')).toBe(`${label} 1,234 ${label}`);
});

it('paints filled geometry independently of connector width and backs a dashed marker', () => {
  const { svg, stage } = renderStage(
    {
      ...definition,
      build(writer) {
        writer.shape({ id: 'ribbon', x: 0, y: 0, d: 'M0 0H120V20H0Z', ink: 'series-2' });
        writer.line({ id: 'limit', d: 'M20 0V20', dashed: true, backing: true, hidden: true });
        writer.draw(1, 'limit', { duration: 0.1 });
      },
    },
    null,
  );
  const path = svg.querySelector<SVGElement>('[part="ribbon"]');
  const [backing, ink] = svg.querySelectorAll<SVGElement>('[part="limit"] path');
  stage.render(0.9);
  expect(path?.style.fill).toBe('var(--_scene-series-2)');
  expect(path?.style.strokeWidth).toBe('');
  expect(backing?.style.strokeOpacity).toBe('0');
  expect(ink?.style.strokeOpacity).toBe('0');
  stage.render(1.2);
  expect(backing?.getAttribute('d')).toBe(ink?.getAttribute('d'));
  expect(backing?.style.stroke).toBe('var(--_scene-surface)');
  expect(backing?.style.strokeWidth).toBe('calc(var(--_scene-stroke-connector) * 3)');
  expect(ink?.style.strokeDasharray).not.toBe('');
  expect(backing?.style.strokeOpacity).toBe('1');
  expect(ink?.style.strokeOpacity).toBe('1');
});

it('can fit a quantity after a literal placeholder in an authored name', () => {
  const { svg, stage } = renderStage(
    {
      ...definition,
      build(writer) {
        writer.num({
          id: 'value',
          x: 10,
          y: 10,
          value: 500,
          size: 12,
          width: 110,
          template: ['Search {n} '],
        });
      },
    },
    null,
  );
  stage.render(1);
  expect(svg.querySelector('[part="value"]')?.textContent).toBe('Search {n} 500');
});
