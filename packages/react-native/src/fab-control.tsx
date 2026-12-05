import type { ComponentProps, ReactNode, Ref } from 'react';
import { Platform, View } from 'react-native';
import type { PressableProps, ViewStyle } from 'react-native';

import { CompositeAction } from './composite-action.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import type { KiFabProps } from './generated/ki-fab.js';
import { disabledAndroidFocus } from './navigation-accessibility.js';
import { OverlayContent } from './overlay-content.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { OverlaySafeArea } from './overlay-safe-area.js';
import { useComponentTheme } from './theme-context.js';

interface FabControlProps {
  label: string;
  caption?: string | undefined;
  iconName?: string | undefined;
  icon?: ReactNode;
  size: NonNullable<KiFabProps['size']>;
  variant: NonNullable<KiFabProps['variant']>;
  extended?: boolean;
  onActivate: () => void;
  role?: PressableProps['accessibilityRole'];
  expanded?: boolean;
  disabled?: boolean;
  outline?: string;
  paintOverride?: ComponentProps<typeof CompositeAction>['paint'] | undefined;
  controlRef?: Ref<OverlayFocusTarget> | undefined;
}

export function FabControl({
  label,
  caption,
  iconName,
  icon,
  size,
  variant,
  extended,
  onActivate,
  role,
  expanded,
  disabled,
  outline,
  paintOverride,
  controlRef,
}: FabControlProps) {
  const { tokens } = useComponentTheme('ki-fab');
  const prefix = variant === 'secondary' ? 'ki-fab' : (`ki-fab-${variant}` as const);
  const geometry = size === 'md' ? 'ki-fab' : (`ki-fab-${size}` as const);
  const type = size === 'md' ? 'ki-fab' : 'ki-fab-lg';
  const face = Math.max(tokens[`${geometry}-size`], tokens['ki-fab-coarse-min-size']);
  const legacyAndroid = Platform.OS === 'android' && Platform.Version < 28;
  const hideCaption = caption !== undefined && label === '';
  const style = {
    alignSelf: expanded ? 'flex-end' : 'flex-start',
    minWidth: face,
    minHeight: face,
    paddingStart: extended
      ? tokens['ki-fab-padding-inline-start']
      : tokens['ki-layout-spacing-zero'],
    paddingEnd: extended ? tokens['ki-fab-padding-inline-end'] : tokens['ki-layout-spacing-zero'],
    paddingVertical: tokens['ki-fab-padding-block'],
    gap: tokens['ki-fab-gap'],
    borderWidth: outline || legacyAndroid ? tokens['ki-control-border-width'] : undefined,
    borderColor: outline ?? (legacyAndroid ? tokens['ki-outline-control'] : undefined),
    boxShadow: legacyAndroid ? undefined : [...tokens['ki-fab-shadow']],
  } satisfies ViewStyle;

  return (
    <CompositeAction
      controlRef={controlRef}
      label={label}
      onActivate={onActivate}
      disabled={disabled ?? false}
      screenReaderFocusable={disabledAndroidFocus(disabled === true).screenReaderFocusable}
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
              size={tokens[`${geometry}-icon-size`]}
              ink={ink}
              strokeWidth={tokens['ki-glyph-stroke-width']}
            />
          ) : null}
          {extended && (
            <View
              style={{ flexShrink: 1 }}
              accessibilityElementsHidden={hideCaption}
              importantForAccessibility={hideCaption ? 'no-hide-descendants' : undefined}
            >
              <OverlayContent
                style={{
                  color: ink,
                  fontFamily: tokens['ki-fab-font-family'],
                  fontSize: tokens[`${type}-font-size`],
                  fontWeight: tokens[`${type}-font-weight`],
                  lineHeight: tokens[`${type}-line-height`],
                }}
              >
                {caption ?? label}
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
  children,
}: {
  position: KiFabProps['position'];
  bottomInset?: number | undefined;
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
    <OverlaySafeArea pointerEvents="box-none" style={style}>
      {children}
    </OverlaySafeArea>
  ) : (
    <View pointerEvents="box-none" style={style}>
      {children}
    </View>
  );
}
