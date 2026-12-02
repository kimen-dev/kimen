import type { ViewStyle } from 'react-native';

import type { NativeGradient } from './generated/theme-types.js';

/** Maps projected theme stops to the native view's linear-gradient paint. */
export function gradientPaint(
  image: NativeGradient | null,
  ink: string,
): ViewStyle['experimental_backgroundImage'] {
  if (!image) return undefined;
  return [
    {
      type: 'linear-gradient',
      direction: `${String(image.angle)}deg`,
      colorStops: image.stops.map(({ color, offset }) => ({
        color: color === 'currentColor' ? ink : color,
        positions: [`${String(offset * 100)}%`],
      })),
    },
  ];
}
