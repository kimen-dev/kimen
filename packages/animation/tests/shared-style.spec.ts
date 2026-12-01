import { expect, it } from 'vitest';

import { sharedSceneStyle } from '../stencil.config.js';

it('resolves a second scene to the player’s existing shadow stylesheet module', () => {
  const first = '../../player/scene.css?tag=ki-scene-process&encapsulation=shadow';
  const shadow = '../../player/scene.css?tag=ki-scene-sampling&encapsulation=shadow';
  const scoped = '../../player/scene.css?tag=ki-scene-sampling&encapsulation=scoped';
  const other = './another.css?tag=ki-scene-sampling&encapsulation=shadow';
  expect(sharedSceneStyle(shadow)).toBe(first);
  expect(sharedSceneStyle(first)).toBe(first);
  expect(sharedSceneStyle(scoped)).toBe(scoped);
  expect(sharedSceneStyle(other)).toBe(other);
});
