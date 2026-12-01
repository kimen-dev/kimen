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
