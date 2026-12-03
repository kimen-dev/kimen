import { Platform } from 'react-native';
import type { ViewStyle } from 'react-native';

interface SeparatorPaint {
  readonly boxShadow?: ViewStyle['boxShadow'];
  readonly border?: ViewStyle;
}

/** Paints an outer ring or a single boundary between rows. */
export function separatorPaint(
  zero: number,
  radius: number,
  width: number,
  color: string,
  placement: 'around' | 'block-end' = 'around',
): SeparatorPaint {
  // A row boundary occupies a single block-end edge on every supported version.
  if (placement === 'block-end') {
    return { border: { height: width, borderBottomWidth: width, borderBottomColor: color } };
  }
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
