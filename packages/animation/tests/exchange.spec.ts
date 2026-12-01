// @spec:269-scenes-mechanisms-a
import { expect, it } from 'vitest';

import { validateScene } from '../src/contracts/scene-validation.js';
import { definition } from '../src/scenes/exchange.js';
import input from '../browser-tests/fixtures/references/exchange/three-messages/spec.json';
import { sample } from './fixtures/stage-sample.js';

it.each([2, 3, 6])('S14 paints deterministic step ends with %i items', (count) => {
  const data = {
    actors: input.data.actors.slice(0, count === 2 ? 2 : 3),
    messages: Array.from({ length: count }, (_, index) => `Message ${String(index + 1)}`),
  };
  const scene = sample(definition, data);
  expect(scene.starts).toHaveLength(count === 6 ? 6 : count + 1);
  const first = scene.render((scene.starts[1] ?? 2) - 0.001);
  expect(first.find('m1t')?.style.opacity).toBe('0');
  const end = scene.render(scene.duration);
  expect(end.find(`m${String(count)}t`)?.children[0]?.textContent).toBe(`Message ${String(count)}`);
  expect(end.find(`v${String(data.actors.length - 1)}`)?.style.opacity).toBe('1');
  expect(end.find(`m${String(count + 1)}`)).toBeUndefined();
  const expectedPaths = {
    2: ['M180 130H460', 'M460 192H180'],
    3: ['M320 130H530', 'M110 192H530', 'M530 254H320'],
    6: [
      'M320 112H530',
      'M110 154H530',
      'M530 196H320',
      'M320 238H530',
      'M110 280H530',
      'M530 322H320',
    ],
  };
  data.actors.forEach((_, index) => {
    const center = count === 2 ? 180 + index * 280 : 110 + index * 210;
    expect(end.find(`v${String(index)}`)?.attributes.get('d')).toBe(`M${String(center)} 72V336`);
  });
  const arrows = data.messages.map((message, index) => {
    const id = `m${String(index + 1)}`;
    const text = end.find(`${id}t`)?.children[0];
    expect(text?.textContent).toBe(message);
    expect(Number(text?.attributes.get('y'))).toBe(
      count === 6 ? 102 + 42 * index : 120 + 62 * index,
    );
    return end.find(id)?.children[0]?.attributes.get('d');
  });
  expect(arrows).toEqual(expectedPaths[count as keyof typeof expectedPaths]);

  const starts = [...scene.starts, scene.duration];
  for (const [index, time] of scene.starts.entries()) {
    const length = (starts[index + 1] ?? time) - time;
    expect(length).toBeGreaterThanOrEqual(1.6 - 1e-8);
    expect(length).toBeLessThanOrEqual(3 + 1e-8);
  }
  expect(scene.duration).toBeGreaterThanOrEqual(6);
  expect(scene.duration).toBeLessThanOrEqual(11);
});

it('S15 aggregates independent validation errors', () => {
  expect(validateScene(definition.descriptor, input).ok).toBe(true);
  const result = validateScene(definition.descriptor, {
    type: input.type,
    data: { actors: [{ label: '' }], messages: [4] },
    say: [],
  });
  expect(result.ok).toBe(false);
  expect(result.issues.map(({ path }) => path)).toEqual([
    'data.actors',
    'data.actors[0].label',
    'data.messages',
    'data.messages[0]',
    'say',
  ]);
});

it('S14 retains the three-message fade choreography', () => {
  const arrow = sample(definition, input.data).render(4.2).find('m1')?.children[0];
  const emphasis = /([.\d]+)%/u.exec(arrow?.style.stroke ?? '')?.[1];
  expect(Number(emphasis)).toBeCloseTo(75);
});
