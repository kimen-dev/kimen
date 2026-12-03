import { expect, it } from 'vitest';

import {
  imageFallbackName,
  isCurrentImageAttempt,
  refusedImageSource,
  showImageSource,
} from './ki-image.presentation';

it('selects only authored, named or decorative media and preserves the unavailable name', () => {
  expect(imageFallbackName('Unavailable', 'Map')).toBe('Unavailable: Map');
  expect(imageFallbackName('Unavailable', '')).toBe('Unavailable');
  expect(showImageSource('/image', 'Map', false)).toBe('Map');
  expect(showImageSource('/image', '', false)).toBe('');
  expect(showImageSource('/image', true, false)).toBe(true);
  expect(showImageSource('/image', 'Map', true)).toBe(false);
  expect(showImageSource(' ', 'Map', false)).toBe('');
});

it('refuses disallowed schemes and ignores stale or duplicate failures', () => {
  expect(refusedImageSource(' java\tscript:bad')).toBe(true);
  expect(refusedImageSource('https://example.test/image')).toBe(false);
  expect(isCurrentImageAttempt(false, false)).toBe(false);
  expect(isCurrentImageAttempt(true, true)).toBe(false);
  expect(isCurrentImageAttempt(true, false)).toBe(true);
});
