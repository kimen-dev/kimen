// @spec:268-scenes-compose-time
import { expect, it } from 'vitest';

import { examples } from '../browser-tests/fixtures/compose-time.js';
import { sceneParts, sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { stepEnd } from '../src/player/player-clock.js';
import { definition } from '../src/scenes/waterfall.js';
import { paintScene } from './fixtures/stage.js';

const { min, card, max, invalid } = examples.waterfall;

it.each([min, card, max])('S9 derives held geometry for %j', (input) => {
  expect(validateScene(definition.descriptor, input).issues).toEqual([]);
  const data = input.data;
  const { part, stage } = paintScene(definition, data);
  expect(stage.steps).toHaveLength(input.say.length);
  const { steps, duration } = sceneSchedule(definition.descriptor, data);
  expect(duration).toBeGreaterThanOrEqual(6);
  expect(duration).toBeLessThanOrEqual(11);
  steps.forEach(([start], index) => {
    const length = (steps[index + 1]?.[0] ?? duration) - start;
    expect(length).toBeGreaterThanOrEqual(1.6 - 1e-8);
    expect(length).toBeLessThanOrEqual(3);
  });
  expect(new Set(sceneParts(definition.descriptor)).size).toBeGreaterThan(0);
  stage.render(0.6);
  expect(part('b0').style.opacity).toBe('0.5');
  stage.render(1.799);
  expect(part('b0').style.opacity).toBe('1');
  expect(part('b1').style.opacity).toBe('0');
  stage.render(stage.duration);
  const levels = data.bars.length === 3 ? [50, 310, 310] : [110, 50, 80, 60, 70, 70];
  const baseline = data.bars.length === 3 ? 115 : 310;
  const n = (node: ReturnType<typeof part>, key: string) => Number(node.getAttribute(key));
  const counts = data.bars.length === 3 ? [1, 2, 3] : [1, 2, 3, 5, 6];
  for (const [cue, shown] of counts.entries()) {
    stage.render(stepEnd({ steps, duration }, cue));
    expect(part('ax').getAttribute('d')).toMatch(
      new RegExp(`^M30 ${String(baseline)}(?:\\.0+)?H600$`, 'u'),
    );
    data.bars.forEach(({ value }, index) => {
      const suffix = String(index);
      const bar = part(`b${suffix}`);
      const visible = index < shown;
      expect(bar.style.opacity).toBe(visible ? '1' : '0');
      if (!visible) return;
      const total = index === 0 || index === data.bars.length - 1;
      const from = total ? baseline : (levels[index - 1] ?? 0);
      const to = levels[index] ?? 0;
      expect(n(bar, 'y')).toBeCloseTo(Math.min(from, to));
      expect(n(bar, 'height')).toBeCloseTo(Math.abs(from - to));
      expect(
        part(`v${suffix}`).children.find(({ localName }) => localName === 'text')?.textContent,
      ).toBe(value);
      if (index < data.bars.length - 1) {
        const connector = part(`c${suffix}`);
        const [left, y, right] = (connector.getAttribute('d')?.match(/[\d.]+/gu) ?? []).map(Number);
        expect(left).toBeCloseTo(n(bar, 'x') + n(bar, 'width'));
        expect(y).toBeCloseTo(to);
        expect(right).toBeCloseTo(n(part(`b${String(index + 1)}`), 'x'));
        expect(connector.style.strokeOpacity).toBe('1');
      }
    });
  }
  const first = part('b0');
  const change = part('b1');
  const last = part(`b${String(data.bars.length - 1)}`);
  expect(last.style.fill).toBe('var(--_scene-accent)');
  expect(n(first, 'y') + n(first, 'height')).toBeCloseTo(
    data.bars.length === 3 ? n(last, 'y') : n(last, 'y') + n(last, 'height'),
  );
  if (data.bars.length === 3) {
    expect(change.style.fill).toBe('var(--_scene-negative)');
    expect(n(change, 'y')).toBeCloseTo(n(first, 'y'));
    expect(n(change, 'y') + n(change, 'height')).toBeCloseTo(n(last, 'y') + n(last, 'height'));
  } else {
    expect(n(first, 'x')).toBe(40);
    expect(change.style.fill).toBe('var(--_scene-positive)');
  }
});

it('S10 rejects independent issues with their data paths', () => {
  const result = validateScene(definition.descriptor, invalid);
  expect(result.ok).toBe(false);
  expect(result.issues.map(({ code, path }) => [code, path])).toEqual([
    ['signed-value', 'data.bars[1].value'],
    ['end-total', 'data.bars[2].value'],
    ['caption-count', 'say'],
  ]);
});

it('S9 distinguishes a subpixel signed delta from zero without moving the running level', () => {
  const input = {
    ...min,
    data: {
      bars: [
        { label: 'Start', value: '1000000000' },
        { label: 'Change', value: '+0.00000001' },
        { label: 'End', value: '1000000000.00000001' },
      ],
    },
  };
  expect(validateScene(definition.descriptor, input).ok).toBe(true);
  const { stage, part } = paintScene(definition, input.data);
  stage.render(stage.duration);
  expect(part('b1').localName).toBe('rect');
  expect(part('b1').style.fill).toBe('var(--_scene-positive)');
  expect(Number(part('b1').getAttribute('height'))).toBe(2);
  expect(part('c1').getAttribute('d')).toMatch(/ 50H/u);
});
