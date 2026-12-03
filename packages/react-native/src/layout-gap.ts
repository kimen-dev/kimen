import { layoutGapToken } from '#kimen-shared/layout-gap';
import type { KiLayoutGap } from '#kimen-shared/layout-gap';
import type { NativeTokens } from './generated/theme-types.js';

export function resolveLayoutGap(
  tokens: NativeTokens,
  gap: KiLayoutGap,
  fallback: KiLayoutGap,
): number {
  return tokens[`ki-layout-spacing-${layoutGapToken(gap, fallback) ? gap : fallback}`];
}
