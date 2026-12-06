import { selectNativeTheme } from '@kimen/react-native/theme/onmars';

import { paint } from './support.js';

export const increasedTheme: typeof selectNativeTheme = (settings) =>
  selectNativeTheme({ ...settings, increasedContrast: true, reducedMotion: true });

export function brushColor(brush: unknown): string {
  const packed = paint(brush);
  if (typeof packed !== 'number') throw new Error('Expected native SVG ink');
  const argb = (packed >>> 0).toString(16).padStart(8, '0');
  return `#${argb.slice(2)}${argb.slice(0, 2)}`;
}
