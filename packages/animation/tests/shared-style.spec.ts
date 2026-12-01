import { expect, it } from 'vitest';

import { sharedSceneStylesheet } from '../stencil.config.js';

it('shares only the native shadow stylesheet across scene tags', () => {
  const prefix = '/packages/animation/src/player/scene.css';
  const process = `${prefix}?tag=ki-scene-process&encapsulation=shadow`;
  const versus = `${prefix}?tag=ki-scene-versus&encapsulation=shadow`;
  expect(sharedSceneStylesheet(versus)).toBe(process);
  expect(sharedSceneStylesheet(process)).toBeUndefined();
  expect(
    sharedSceneStylesheet(`${prefix}?tag=ki-scene-versus&encapsulation=scoped`),
  ).toBeUndefined();
  expect(
    sharedSceneStylesheet(
      '/packages/animation/src/other.css?tag=ki-scene-versus&encapsulation=shadow',
    ),
  ).toBeUndefined();
});

it('resolves a second scene to the player’s existing shadow stylesheet module', () => {
  const resolve = (source: string) => sharedSceneStylesheet(source) ?? source;
  const first = '../../player/scene.css?tag=ki-scene-process&encapsulation=shadow';
  const shadow = '../../player/scene.css?tag=ki-scene-sampling&encapsulation=shadow';
  const scoped = '../../player/scene.css?tag=ki-scene-sampling&encapsulation=scoped';
  const other = './another.css?tag=ki-scene-sampling&encapsulation=shadow';
  expect(resolve(shadow)).toBe(first);
  expect(resolve(first)).toBe(first);
  expect(resolve(scoped)).toBe(scoped);
  expect(resolve(other)).toBe(other);
});
