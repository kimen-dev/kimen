import type { TextStyle, ViewStyle } from 'react-native';
import type { KiMenuItemProps } from './generated/ki-menu-item.js';
import type { NativeTokens } from './generated/theme-types.js';

export function menuItemPresentation(
  tokens: NativeTokens,
  tone: KiMenuItemProps['tone'],
): { paint: { fill: string; ink: string }; radius: number; style: ViewStyle } {
  const danger = tone === 'danger';
  return {
    paint: {
      fill: danger ? tokens['ki-menu-item-danger-bg'] : tokens['ki-menu-item-bg'],
      ink: danger ? tokens['ki-menu-item-danger-fg'] : tokens['ki-menu-item-fg'],
    },
    radius: tokens['ki-menu-item-radius'],
    style: {
      justifyContent: 'flex-start',
      minHeight: tokens['ki-menu-touch-target'],
      paddingHorizontal: tokens['ki-menu-inline-padding'],
      paddingVertical: tokens['ki-menu-item-padding'],
    },
  };
}

export function menuItemTextStyle(tokens: NativeTokens, ink: string): TextStyle {
  return {
    color: ink,
    fontFamily: tokens['ki-menu-font-family'],
    fontSize: tokens['ki-menu-font-size'],
    lineHeight: tokens['ki-menu-line-height'],
  };
}
