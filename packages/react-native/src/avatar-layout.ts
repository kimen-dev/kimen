import type { KiAvatarProps } from './generated/ki-avatar.js';

export function avatarSize(
  size: NonNullable<KiAvatarProps['size']>,
): NonNullable<KiAvatarProps['size']> {
  return ['xxs', 'xs', 'sm', 'lg', 'xl'].includes(size) ? size : 'md';
}
