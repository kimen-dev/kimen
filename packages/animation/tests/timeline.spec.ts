// @spec:268-scenes-compose-time
import { expect, it } from 'vitest';

import { examples } from '../browser-tests/fixtures/compose-time.js';
import { sceneParts, sceneSchedule } from '../src/contracts/scene-definition.js';
import { validateScene } from '../src/contracts/scene-validation.js';
import { stepEnd } from '../src/player/player-clock.js';
import { definition } from '../src/scenes/timeline.js';
import { paintScene } from './fixtures/stage.js';

const { min, card, max, invalid } = examples.timeline;

it.each([min, card, max])('S16 derives held geometry for %j', (input) => {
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
  stage.render(1.999);
  expect(part('m0').style.opacity).toBe('0');
  expect(part('ph').getAttribute('transform')).toBe('translate(0 0)');
  stage.render(stage.duration);
  const x = (index: number) => Number(part(`m${String(index)}`).getAttribute('cx'));
  const last = data.events.length - 1;
  expect(x(last)).toBeLessThan(600);
  const years = data.events.map(({ year }) => Number(year));
  for (let index = 1; index < last; index++) {
    expect((x(index) - x(0)) / (x(last) - x(0))).toBeCloseTo(
      ((years[index] ?? 0) - (years[0] ?? 0)) / ((years[last] ?? 0) - (years[0] ?? 0)),
    );
  }
  const counts =
    data.events.length === 2 ? [0, 1, 2] : data.events.length === 5 ? [0, 2, 4, 5] : [0, 2, 4, 6];
  const startYear = Math.min(...years, ...data.ticks.map(Number));
  const span = Math.max(...years, ...data.ticks.map(Number)) - startYear;
  const scale = 550 / (span + Math.max(2, span / 12));
  for (const [cue, shown] of counts.entries()) {
    stage.render(stepEnd({ steps, duration }, cue));
    for (const [index, year] of years.entries()) {
      const expected = 50 + (year - startYear) * scale;
      const suffix = String(index);
      expect(x(index)).toBeCloseTo(expected);
      expect(part(`m${suffix}`).style.opacity).toBe(index < shown ? '1' : '0');
      expect(part(`k${suffix}`).style.strokeDashoffset).toBe(index < shown ? '0' : '1');
      expect(
        Number(
          part(`k${suffix}`)
            .getAttribute('d')
            ?.match(/^M([\d.]+)/u)?.[1],
        ),
      ).toBeCloseTo(expected);
      expect(part(`date${suffix}`).style.opacity).toBe(index < shown ? '1' : '0');
      expect(part(`event${suffix}`).style.opacity).toBe(index < shown ? '1' : '0');
    }
    const prev = years[shown - 1] ?? startYear;
    const next = years[shown] ?? prev + Math.max(2, span / 12);
    const move = shown > 0 ? (prev - startYear + Math.min(1, (next - prev) / 2)) * scale : 0;
    expect(
      Number(
        part('ph')
          .getAttribute('transform')
          ?.match(/^translate\(([\d.]+)/u)?.[1],
      ),
    ).toBeCloseTo(move);
    expect(part('era').style.opacity).toBe(shown >= last ? '1' : '0');
  }
  expect(Number(part('era').getAttribute('x'))).toBeCloseTo(x(last - 1));
  if (data.events.length === 5) expect(x(4)).toBeCloseTo(557.6923);
});

it('S17 rejects independent issues with their data paths', () => {
  const result = validateScene(definition.descriptor, invalid);
  expect(result.ok).toBe(false);
  expect(result.issues.map(({ code, path }) => [code, path])).toEqual([
    ['year', 'data.ticks[1]'],
    ['event-order', 'data.events[1].year'],
    ['caption-count', 'say'],
  ]);
});

it('S16 anchors displaced ticks and late era starts to the underlying years', () => {
  const { stage, part } = paintScene(definition, max.data);
  const position = (year: number) => 50 + (year - 1900) * (550 / (110 + 110 / 12));
  stage.render(stage.duration);
  for (const [index, year] of max.data.ticks.entries()) {
    const id = String(index);
    const labelX = Number(
      part(`y${id}`)
        .children.find(({ localName }) => localName === 'text')
        ?.getAttribute('x'),
    );
    if (Math.abs(labelX - position(Number(year))) < 0.001) continue;
    const leader = part(`tick${id}`).getAttribute('d');
    const [fromX, , toX] = (leader?.match(/[\d.]+/gu) ?? []).map(Number);
    expect(fromX).toBeCloseTo(position(Number(year)), 4);
    expect(toX).toBeCloseTo(labelX, 4);
  }
  expect(Number(part('era').getAttribute('x'))).toBeCloseTo(position(2009), 4);
  expect(part('era-leader').style.strokeDashoffset).toBe('0');
  expect(part('era-t').children.find(({ localName }) => localName === 'text')?.textContent).toBe(
    max.data.era,
  );
});
