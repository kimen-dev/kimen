import { use, useId, useLayoutEffect } from 'react';
import type { ComponentProps, ReactNode, Ref } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import type { PressableProps, ViewStyle } from 'react-native';

import { CompositeAction } from './composite-action.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import type { KiFabProps } from './generated/ki-fab.js';
import { disabledAndroidFocus } from './navigation-accessibility.js';
import { OverlayContent } from './overlay-content.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { useOverlayInsets } from './overlay-insets.js';
import { OverlaySafeArea } from './overlay-safe-area.js';
import { ToolbarCompanionFocus } from './toolbar-companion-focus.js';
import { useComponentTheme } from './theme-context.js';

interface FabControlProps {
  testID?: string | undefined;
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
  endInset?: number | undefined;
  paintOverride?: ComponentProps<typeof CompositeAction>['paint'] | undefined;
  controlRef?: Ref<OverlayFocusTarget> | undefined;
}

export function FabControl({
  testID,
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
  endInset,
  paintOverride,
  controlRef,
}: FabControlProps) {
  const { tokens, reducedMotion, increasedContrast } = useComponentTheme('ki-fab');
  const companion = use(ToolbarCompanionFocus);
  const identity = useId();
  useLayoutEffect(() => () => companion?.(identity, false), [companion, disabled, identity]);
  const prefix = variant === 'secondary' ? 'ki-fab' : (`ki-fab-${variant}` as const);
  const geometry = size === 'md' ? 'ki-fab' : (`ki-fab-${size}` as const);
  const type = size === 'md' ? 'ki-fab' : 'ki-fab-lg';
  const face = Math.max(tokens[`${geometry}-size`], tokens['ki-fab-coarse-min-size']);
  const legacyAndroid = Platform.OS === 'android' && Platform.Version < 28;
  const hideCaption = caption !== undefined && label === '';
  const style = {
    alignSelf: expanded ? 'flex-end' : 'flex-start',
    marginEnd: endInset,
    minWidth: face,
    minHeight: face,
    paddingStart: extended
      ? tokens['ki-fab-padding-inline-start']
      : tokens['ki-layout-spacing-zero'],
    paddingEnd: extended ? tokens['ki-fab-padding-inline-end'] : tokens['ki-layout-spacing-zero'],
    paddingVertical: tokens['ki-fab-padding-block'],
    gap: tokens['ki-fab-gap'],
    borderWidth:
      !disabled && (outline || increasedContrast || legacyAndroid)
        ? tokens['ki-control-border-width']
        : undefined,
    borderColor: disabled
      ? undefined
      : (outline ??
        (increasedContrast || legacyAndroid ? tokens['ki-outline-control'] : undefined)),
  } satisfies ViewStyle;

  return (
    <CompositeAction
      testID={testID}
      controlRef={controlRef}
      label={label}
      onActivate={onActivate}
      disabled={disabled ?? false}
      onFocus={() => {
        if (!disabled) companion?.(identity, true);
      }}
      onBlur={() => companion?.(identity, false)}
      screenReaderFocusable={disabledAndroidFocus(disabled === true).screenReaderFocusable}
      accessibilityRole={role ?? 'button'}
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      radius={tokens[`${geometry}-radius`]}
      paint={{
        fill: tokens[`${prefix}-bg`],
        ink: tokens[`${prefix}-fg`],
        hoverFill: tokens[`${prefix}-hover-bg`],
        hoverOverlay: tokens[`${prefix}-hover-overlay`],
        shadow: tokens['ki-fab-shadow'],
        hoverShadow: tokens['ki-fab-hover-shadow'],
        ...(reducedMotion ? {} : { pressedScale: tokens['ki-motion-scale-pressed'] }),
        pressedFill: tokens[`${prefix}-active-bg`],
        pressedOverlay: tokens[`${prefix}-active-overlay`],
        ...paintOverride,
        ...(disabled && {
          fill: tokens['ki-surface-disabled-low-em'],
          ink: tokens['ki-text-base-em'],
          shadow: [],
          hoverShadow: [],
          pressedOverlay: null,
        }),
      }}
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
  return position === 'fixed' ? (
    <FixedFabPosition bottomInset={bottomInset}>{children}</FixedFabPosition>
  ) : (
    children
  );
}

function FixedFabPosition({
  bottomInset,
  children,
}: {
  bottomInset: number | undefined;
  children: ReactNode;
}) {
  const { direction, tokens } = useComponentTheme('ki-fab');
  const { insets } = useOverlayInsets();
  const offset = tokens['ki-fab-offset'];
  return (
    <OverlaySafeArea
      insets={insets}
      bottomInset={bottomInset}
      pointerEvents="box-none"
      style={StyleSheet.absoluteFill}
      contentStyle={{ direction, justifyContent: 'flex-end', alignItems: 'flex-end' }}
    >
      <View pointerEvents="box-none" style={{ marginEnd: offset, marginBottom: offset }}>
        {children}
      </View>
    </OverlaySafeArea>
  );
}
