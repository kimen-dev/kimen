// @spec:268-scenes-compose-time
import { expect, it } from 'vitest';

import { examples } from '../browser-tests/fixtures/compose-time.js';
import { sceneParts, sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { stepEnd } from '../src/player/player-clock.js';
import { definition } from '../src/scenes/states.js';
import { paintScene } from './fixtures/stage.js';

const { min, card, max, invalid } = examples.states;

it.each([min, card, max])('S37 derives held geometry for %j', (input) => {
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
  const active = () =>
    data.states.flatMap((_, index) =>
      part(`s${String(index)}`).children[0]?.style.fill === 'var(--_scene-accent-soft)'
        ? [index]
        : [],
    );
  const held = [0, 1, 2, 3, data.states.length === 6 ? 5 : 3, 5];
  if (data.states.length === 2) held.splice(2, 1, 1);
  const number = (id: string, key: string) => Number(part(id).children[0]?.getAttribute(key));
  const center = (i: number) => number(`s${String(i)}`, 'x') + number(`s${String(i)}`, 'width') / 2;
  for (const index of steps.keys()) {
    stage.render(stepEnd({ steps, duration }, index));
    expect(active()).toEqual([held[index]]);
    for (const i of data.events.keys()) {
      const path = part(`a${String(i)}`).children[0];
      const start = center(i) + number(`s${String(i)}`, 'width') / 2;
      const end = number(`s${String(i + 1)}`, 'x');
      const [x, y, x2] = (path?.getAttribute('d')?.match(/[\d.]+/gu) ?? []).map(Number);
      expect(x).toBeCloseTo(start);
      expect(y).toBe(145);
      expect(x2).toBeCloseTo(end);
      expect(path?.getAttribute('marker-end')).toMatch(/^url\(#/u);
      expect(path?.style.strokeDashoffset).toBe('0');
    }
    const branches = [
      `M${String(center(0))} 170V273H${String(number('sc', 'x'))}`,
      `M${String(center(1))} 170V250`,
    ];
    branches.forEach((d, i) => {
      const path = part(`c${String(i)}`).children[0];
      expect(path?.getAttribute('d')).toBe(d);
      expect(path?.getAttribute('marker-end')).toMatch(/^url\(#/u);
      expect(path?.style.strokeOpacity).toBe('1');
    });
  }
  const end = part(`s${String(data.states.length - 1)}`).children[0];
  expect(Number(end?.getAttribute('x')) + Number(end?.getAttribute('width'))).toBeLessThanOrEqual(
    613,
  );
  if (data.states.length === 4) expect(end?.getAttribute('x')).toBe('495');
});

it('S38 rejects independent issues with their data paths', () => {
  const result = validateScene(definition.descriptor, invalid);
  expect(result.ok).toBe(false);
  expect(result.issues.map(({ code, path }) => [code, path])).toEqual([
    ['list-length', 'data.states'],
    ['event-count', 'data.events'],
    ['caption-count', 'say'],
  ]);
});

it('S37 uses connector paint on every inactive state and the exit', () => {
  const { stage, part } = paintScene(definition, card.data);
  stage.render(stage.duration);
  for (const id of ['s0', 's1', 's2', 'sc']) {
    expect(part(id).children[0]?.style.stroke).toBe('var(--_scene-connector)');
  }
  expect(part('s3').children[0]?.style.stroke).toBe('var(--_scene-accent)');
});
