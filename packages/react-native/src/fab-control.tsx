import type { ComponentProps, ReactNode, Ref } from 'react';
import { Platform, View } from 'react-native';
import type { PressableProps, ViewStyle } from 'react-native';

import { CompositeAction } from './composite-action.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import type { KiFabProps } from './generated/ki-fab.js';
import { OverlayContent } from './overlay-content.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { OverlaySafeArea } from './overlay-safe-area.js';
import { useComponentTheme } from './theme-context.js';

interface FabControlProps {
  label: string;
  iconName?: string | undefined;
  icon?: ReactNode;
  size: NonNullable<KiFabProps['size']>;
  variant: NonNullable<KiFabProps['variant']>;
  extended?: boolean;
  onActivate: () => void;
  role?: PressableProps['accessibilityRole'];
  expanded?: boolean;
  disabled?: boolean;
  bounds?: { width: number; height: number };
  paintOverride?: ComponentProps<typeof CompositeAction>['paint'] | undefined;
  controlRef?: Ref<OverlayFocusTarget> | undefined;
  onLayout?: PressableProps['onLayout'];
}

export function FabControl({
  label,
  iconName,
  icon,
  size,
  variant,
  extended,
  onActivate,
  role,
  expanded,
  disabled,
  bounds,
  paintOverride,
  controlRef,
  onLayout,
}: FabControlProps) {
  const { tokens } = useComponentTheme('ki-fab');
  const prefix = variant === 'secondary' ? 'ki-fab' : (`ki-fab-${variant}` as const);
  const geometry = size === 'md' ? 'ki-fab' : (`ki-fab-${size}` as const);
  const type = size === 'md' ? 'ki-fab' : 'ki-fab-lg';
  const face = Math.max(tokens[`${geometry}-size`], tokens['ki-fab-coarse-min-size']);
  const legacyAndroid = Platform.OS === 'android' && Platform.Version < 28;
  const outline = tokens['ki-control-border-width'];
  const extent = bounds ? Math.min(bounds.width, bounds.height) : Number.POSITIVE_INFINITY;
  const borderWidth = legacyAndroid
    ? Math.min(outline, extent / 2)
    : tokens['ki-layout-spacing-zero'];
  const glyphSize = Math.min(tokens[`${geometry}-icon-size`], extent - 2 * borderWidth);
  const blockPadding = tokens['ki-fab-padding-block'];
  const paddingVertical = bounds
    ? Math.min(blockPadding, (bounds.height - glyphSize - 2 * borderWidth) / 2)
    : blockPadding;
  const style = {
    alignSelf: 'flex-start',
    minWidth: face,
    minHeight: face,
    width: bounds?.width,
    height: bounds?.height,
    paddingStart: extended
      ? tokens['ki-fab-padding-inline-start']
      : tokens['ki-layout-spacing-zero'],
    paddingEnd: extended ? tokens['ki-fab-padding-inline-end'] : tokens['ki-layout-spacing-zero'],
    paddingVertical,
    gap: tokens['ki-fab-gap'],
    borderWidth: legacyAndroid ? borderWidth : undefined,
    borderColor: legacyAndroid ? tokens['ki-outline-control'] : undefined,
    boxShadow: legacyAndroid ? undefined : [...tokens['ki-fab-shadow']],
  } satisfies ViewStyle;

  return (
    <CompositeAction
      controlRef={controlRef}
      onLayout={onLayout}
      label={label}
      onActivate={onActivate}
      disabled={disabled ?? false}
      accessibilityRole={role ?? 'button'}
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      radius={tokens[`${geometry}-radius`]}
      paint={
        paintOverride ?? {
          fill: tokens[`${prefix}-bg`],
          ink: tokens[`${prefix}-fg`],
          pressedFill: tokens[`${prefix}-active-bg`],
          pressedOverlay: tokens[`${prefix}-active-overlay`],
        }
      }
      style={style}
    >
      {(ink) => (
        <>
          {icon != null ? (
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              pointerEvents="none"
            >
              <OverlayContent style={{ color: ink }}>{icon}</OverlayContent>
            </View>
          ) : iconName ? (
            <DecorativeGlyph
              name={iconName}
              size={glyphSize}
              ink={ink}
              strokeWidth={tokens['ki-glyph-stroke-width']}
            />
          ) : null}
          {extended && (
            <View style={{ flexShrink: 1 }}>
              <OverlayContent
                style={{
                  color: ink,
                  fontFamily: tokens['ki-fab-font-family'],
                  fontSize: tokens[`${type}-font-size`],
                  fontWeight: tokens[`${type}-font-weight`],
                  lineHeight: tokens[`${type}-line-height`],
                }}
              >
                {label}
              </OverlayContent>
            </View>
          )}
        </>
      )}
    </CompositeAction>
  );
}

export function FabPosition({
  position,
  bottomInset,
  onLayout,
  children,
}: {
  position: KiFabProps['position'];
  bottomInset?: number | undefined;
  onLayout?: PressableProps['onLayout'];
  children: ReactNode;
}) {
  const { direction, tokens } = useComponentTheme('ki-fab');
  if (position !== 'fixed') return children;
  const offset = tokens['ki-fab-offset'];
  const style = {
    position: 'absolute' as const,
    direction,
    end: offset,
    bottom: offset + (bottomInset ?? tokens['ki-layout-spacing-zero']),
  };
  return bottomInset === undefined ? (
    <OverlaySafeArea pointerEvents="box-none" style={style} onLayout={onLayout}>
      {children}
    </OverlaySafeArea>
  ) : (
    <View pointerEvents="box-none" style={style} onLayout={onLayout}>
      {children}
    </View>
  );
}
