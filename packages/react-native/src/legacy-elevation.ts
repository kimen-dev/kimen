import { Platform, processColor } from 'react-native';

import type { NativeBoxShadow } from './generated/theme-types.js';

/** Android 7–8 paints elevation in place of unsupported outset box shadows. */
export function legacyElevation(shadow: readonly NativeBoxShadow[]): number | undefined {
  if (Platform.OS !== 'android' || Platform.Version >= 28) return undefined;
  let elevation: number | undefined;
  for (const layer of shadow) {
    const ink = processColor(layer.color);
    if (layer.inset || typeof ink !== 'number' || ink >>> 24 === 0) continue;
    elevation = Math.max(
      elevation ?? 0,
      Math.abs(layer.offsetX),
      Math.abs(layer.offsetY),
      layer.blurRadius,
      layer.spreadDistance,
    );
  }
  return elevation;
}
