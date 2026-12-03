import { Platform } from 'react-native';
import type { ViewStyle } from 'react-native';

interface SeparatorPaint {
  readonly boxShadow?: ViewStyle['boxShadow'];
  readonly border?: ViewStyle;
}

/** Paints an outer separator ring. */
export function separatorPaint(
  zero: number,
  radius: number,
  width: number,
  color: string,
): SeparatorPaint {
  // React Native paints outset box shadows on Android starting at API 28.
  if (Platform.OS === 'android' && Platform.Version < 28) {
    return {
      border: {
        position: 'absolute',
        top: -width,
        bottom: -width,
        start: -width,
        end: -width,
        borderWidth: width,
        borderRadius: radius + width,
        borderColor: color,
      },
    };
  }
  return {
    boxShadow: [{ offsetX: zero, offsetY: zero, blurRadius: zero, spreadDistance: width, color }],
  };
}

/** Paints a single block-end edge on every supported version. */
export function separatorBoundary(width: number, color: string): ViewStyle {
  return { height: width, borderBottomWidth: width, borderBottomColor: color };
}
