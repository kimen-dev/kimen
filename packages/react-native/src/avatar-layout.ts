import type { KiAvatarProps } from './generated/ki-avatar.js';
import type { NativeTokens } from './generated/theme-types.js';
import type { KimenTheme } from './theme-context.js';

export function avatarSize(
  size: NonNullable<KiAvatarProps['size']>,
): NonNullable<KiAvatarProps['size']> {
  return ['xxs', 'xs', 'sm', 'lg', 'xl'].includes(size) ? size : 'md';
}

/** Allow roughly 1.8 em of circular space for a pair of initials, including portrait fallback. */
export function avatarExtent(
  size: NonNullable<KiAvatarProps['size']>,
  theme: KimenTheme & { tokens: NativeTokens },
): number {
  const { tokens, fontScale } = theme;
  const font = tokens[`ki-avatar-${size}-font-size`] * fontScale;
  return Math.max(tokens[`ki-avatar-${size}-size`], Math.ceil(1.8 * font));
}
