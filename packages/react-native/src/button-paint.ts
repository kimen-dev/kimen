import { Platform, processColor } from 'react-native';
import type { KiButtonProps } from './generated/ki-button.js';
import type { NativeBoxShadow, NativeTokens } from './generated/theme-types.js';

type Variant = NonNullable<KiButtonProps['variant']>;
type Tone = NonNullable<KiButtonProps['tone']>;
type Size = NonNullable<KiButtonProps['size']>;
type Paint = 'rest' | 'hover' | 'active' | 'disabled';

type Palette = `ki-button-${Exclude<Variant, 'outline'>}-${Tone}`;
interface ButtonSurfacePaint {
  readonly palette: Palette;
  readonly fallbackPalette: `${Palette}-${Exclude<Paint, 'hover'>}`;
  readonly ink: string;
  readonly backgroundColor: string;
  readonly borderColor: string;
  readonly radius: number;
  readonly height: number;
  readonly shadow: readonly NativeBoxShadow[] | undefined;
  readonly hoverOverlay: string | undefined;
  readonly activeOverlay: string | undefined;
}

/** Resolve the same button surface and interaction palette for native actions. */
export function buttonPaint(
  tokens: NativeTokens,
  variant: Variant,
  tone: Tone,
  size: Size,
  paint: Paint,
  fallback: Exclude<Paint, 'hover'>,
): ButtonSurfacePaint {
  const palette = `ki-button-${variant === 'outline' ? 'secondary' : variant}-${tone}` as const;
  const fallbackPalette = `${palette}-${fallback}` as const;
  const secondary = tone === 'neutral' && (variant === 'secondary' || variant === 'tertiary');
  return {
    palette,
    fallbackPalette,
    ink: tokens[`${palette}-${paint}-fg`] ?? tokens[`${fallbackPalette}-fg`],
    backgroundColor: tokens[`${palette}-${paint}-bg`] ?? tokens[`${fallbackPalette}-bg`],
    borderColor: tokens[`${palette}-${paint}-border`] ?? tokens[`${fallbackPalette}-border`],
    radius: tokens[`ki-button-${size}-radius`],
    height: Math.max(
      tokens['ki-density-target-min'],
      tokens[`ki-button-${size}-height`] + tokens['ki-density-control-offset'],
    ),
    shadow:
      variant === 'outline'
        ? undefined
        : (tokens[`ki-button-${variant}-${paint}-shadow`] ??
          tokens[`ki-button-${variant}-${fallback}-shadow`]),
    hoverOverlay:
      variant === 'primary' || secondary ? tokens[`ki-button-${variant}-hover-overlay`] : undefined,
    activeOverlay:
      variant === 'primary'
        ? tokens['ki-button-primary-active-overlay']
        : secondary
          ? tokens['ki-button-secondary-active-overlay']
          : undefined,
  };
}

/** Android 7–8 can draw elevation shadows but ignores outset box shadows. */
export function buttonShadow(
  tokens: NativeTokens,
  shadow: readonly NativeBoxShadow[] | undefined,
): { boxShadow: readonly NativeBoxShadow[] | undefined; elevation: number | undefined } {
  const legacy = Platform.OS === 'android' && Platform.Version < 28;
  return {
    boxShadow: legacy ? undefined : shadow,
    elevation: legacy
      ? shadow?.reduce<number | undefined>((depth, layer) => {
          if (layer.inset) return depth;
          const color = processColor(layer.color);
          if (typeof color !== 'number' || color >>> 24 === 0) return depth;
          return Math.max(
            depth ?? tokens['ki-layout-spacing-zero'],
            Math.abs(layer.offsetX),
            Math.abs(layer.offsetY),
            layer.blurRadius,
            layer.spreadDistance,
          );
        }, undefined)
      : undefined,
  };
}
