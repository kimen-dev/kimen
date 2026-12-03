// @spec:120-ki-rating
import '../../../icons/circle.js';
import '../../../icons/heart.js';
import '../../../icons/octagon.js';
import '../../../icons/star.js';
import '../../../icons/thumbs-up.js';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { resolveRatingIcon as resolveIcon } from './ki-rating.glyph';

function resolveRatingIcon(name: string | null, singular: string | null, plural: string | null) {
  return resolveIcon(
    name,
    singular,
    plural,
    process.env.NODE_ENV === 'development'
      ? (message) => {
          console.warn(message);
        }
      : undefined,
  );
}
import { ratingMax, ratingStep, ratingValue } from './ki-rating.scale';

describe('rating glyph diagnostics', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('S18 falls back to star and names each missing import once in development', () => {
    vi.stubEnv('NODE_ENV', 'development');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    expect(resolveRatingIcon('zap', '{value} bolt', '{value} bolts')).toBe('star');
    expect(resolveRatingIcon('zap', '{value} bolt', '{value} bolts')).toBe('star');
    expect(resolveRatingIcon('diamond', '{value} diamond', '{value} diamonds')).toBe('star');

    expect(warn).toHaveBeenCalledTimes(2);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('@kimen/elements/icons/zap'));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('@kimen/elements/icons/diamond'));
  });

  it.each([
    ['heart', '{value} STAR', '{value} hearts'],
    ['thumbs-up', '{value} thumb', '{value} stars'],
    ['octagon', null, '{value} octagons'],
  ])('S19 warns when a label for %s still names stars in development', (name, singular, plural) => {
    vi.stubEnv('NODE_ENV', 'development');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    expect(resolveRatingIcon(name, singular, plural)).toBe(name);
    expect(resolveRatingIcon(name, singular, plural)).toBe(name);

    expect(warn).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining(`option-singular-label and option-label to name "${name}"`),
    );
  });

  it('falls back to star for an empty icon name without a warning in development', () => {
    vi.stubEnv('NODE_ENV', 'development');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    expect(resolveRatingIcon('', '{value} star', '{value} stars')).toBe('star');
    expect(resolveRatingIcon('', null, null)).toBe('star');

    expect(warn).not.toHaveBeenCalled();
  });

  it('accepts matching labels, including the default star labels', () => {
    vi.stubEnv('NODE_ENV', 'development');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    expect(resolveRatingIcon('star', '{value} star', '{value} stars')).toBe('star');
    expect(resolveRatingIcon('circle', '{value} circle', '{value} circles')).toBe('circle');

    expect(warn).not.toHaveBeenCalled();
  });

  it('keeps the star fallback and emits neither warning in production', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    expect(resolveRatingIcon('square', '{value} star', '{value} stars')).toBe('star');

    expect(warn).not.toHaveBeenCalled();
  });
});

describe('rating scale', () => {
  it.each([
    [5.9, 5],
    [0, 1],
    [200, 10],
    [Number.POSITIVE_INFINITY, 5],
    [Number.NaN, 5],
  ])('resolves a maximum of %s to %s', (requested, expected) => {
    expect(ratingMax(requested)).toBe(expected);
  });

  it.each([
    [0.5, 0.5],
    [1, 1],
    [0.25, 1],
    [Number.NaN, 1],
  ])('resolves a precision of %s to %s', (requested, expected) => {
    expect(ratingStep(requested)).toBe(expected);
  });

  it.each([
    [4.2, 5, 0, 4.2],
    [4.3, 5, 0.5, 4.5],
    [2.2, 5, 1, 2],
    [Number.NaN, 5, 0.5, 0],
    [-2, 5, 1, 0],
    [6, 5, 0, 5],
  ] as const)(
    'resolves value %s on a %s-point scale with step %s to %s',
    (value, max, step, expected) => {
      expect(ratingValue(value, max, step)).toBe(expected);
    },
  );
});
