import { expect, it } from 'vitest';
import { avatarPresentation } from './ki-avatar.presentation';

it('prefers the portrait, then initials, then the generic figure', () => {
  expect(avatarPresentation('/ana.png', 'AG', false)).toEqual(['/ana.png', undefined]);
  expect(avatarPresentation('/ana.png', 'AG', true)).toEqual([undefined, 'AG']);
  expect(avatarPresentation('', undefined, false)).toEqual([undefined, undefined]);
});
