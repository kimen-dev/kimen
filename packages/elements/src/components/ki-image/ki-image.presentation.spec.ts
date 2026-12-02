import { expect, it } from 'vitest';

import {
  imagePresentation,
  isCurrentImageAttempt,
  refusedImageSource,
} from './ki-image.presentation';

it('selects only authored, named or decorative media and preserves the unavailable name', () => {
  expect(imagePresentation('/image', ' Map ', false, false, 'Unavailable')).toEqual({
    alt: 'Map',
    fallbackName: 'Unavailable: Map',
    showImage: 'Map',
  });
  expect(imagePresentation('/image', ' ', false, false, 'Unavailable').showImage).toBe('');
  expect(imagePresentation('/image', undefined, true, false, 'Unavailable').showImage).toBe(true);
  expect(imagePresentation('/image', 'Map', false, true, 'Unavailable').showImage).toBe(false);
});

it('refuses disallowed schemes and ignores stale or duplicate failures', () => {
  expect(refusedImageSource(' java\tscript:bad')).toBe(true);
  expect(refusedImageSource('https://example.test/image')).toBe(false);
  expect(isCurrentImageAttempt(false, false)).toBe(false);
  expect(isCurrentImageAttempt(true, true)).toBe(false);
  expect(isCurrentImageAttempt(true, false)).toBe(true);
});
