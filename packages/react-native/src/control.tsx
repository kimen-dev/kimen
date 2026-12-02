import { useEffect, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import type { AccessibilityRole, AccessibilityState, ViewStyle } from 'react-native';

import { ActivityRing, useAnnouncement } from './activity.js';
import type { KiButtonProps } from './generated/ki-button.js';
import { GlyphPresentationContext } from './glyph-presentation.js';
import { useComponentTheme } from './theme-context.js';

type Variant = NonNullable<KiButtonProps['variant']>;
type Size = NonNullable<KiButtonProps['size']>;
type Tone = NonNullable<KiButtonProps['tone']>;

export function controlVariant(variant: Variant, tag: string, theme: string): Variant {
  const valid = ['primary', 'secondary', 'tertiary', 'quaternary', 'ghost', 'outline'];
  if (variant === 'tertiary' && __DEV__) {
    console.warn(
      `[Kimen] ${tag} variant="tertiary" is deprecated. Use variant="secondary" instead.`,
    );
  }
  if (variant === 'tertiary' && theme === 'onmars') return 'secondary';
  return valid.includes(variant) ? variant : 'secondary';
}

export function controlSize(size: Size): Size {
  return ['xs', 'sm', 'md', 'lg', 'xl'].includes(size) ? size : 'md';
}

export function controlTone(tone: Tone): Tone {
  return ['danger', 'success', 'neutral'].includes(tone) ? tone : 'neutral';
}

export function useSelection(
  selected: boolean,
  toggle: boolean,
  onKiChange: KiButtonProps['onKiChange'],
): { selected: boolean; activate: () => void } {
  const [value, setValue] = useState(selected);
  useEffect(() => {
    setValue(selected);
  }, [selected]);
  return {
    selected: toggle && value,
    activate: () => {
      if (!toggle) return;
      const next = !value;
      setValue(next);
      onKiChange?.({ selected: next });
    },
  };
}

interface ControlProps {
  readonly variant: Variant;
  readonly tone: Tone;
  readonly size: Size;
  readonly role: AccessibilityRole;
  readonly hint?: string | undefined;
  readonly label?: string | undefined;
  readonly state: AccessibilityState;
  readonly disabled: boolean;
  readonly loading: boolean;
  readonly loadingLabel: string;
  readonly toggle: boolean;
  readonly selected: boolean;
  readonly iconOnly?: boolean;
  readonly counter?: ReactNode;
  readonly onActivate: () => void;
  readonly children: (ink: string) => ReactNode;
}

function alignment(value: string): ViewStyle['justifyContent'] {
  if (value === 'start' || value === 'flex-start') return 'flex-start';
  if (value === 'end' || value === 'flex-end') return 'flex-end';
  return 'center';
}

export function Control({
  variant,
  tone,
  size,
  role,
  hint,
  label,
  state,
  disabled,
  loading,
  loadingLabel,
  toggle,
  selected,
  iconOnly = false,
  counter,
  onActivate,
  children,
}: ControlProps): ReactElement {
  const { tokens, direction, reducedMotion } = useComponentTheme('ki-button', 'ki-spinner');
  const [pressed, setPressed] = useState(false);
  const [focused, setFocused] = useState(false);
  const pending = loading && !disabled;
  const blocked = disabled || pending;
  useAnnouncement(pending ? loadingLabel : undefined);

  const palette = `ki-button-${variant === 'outline' ? 'secondary' : variant}-${tone}` as const;
  const outlineRest = variant === 'outline' && !disabled;
  const prefix = iconOnly ? 'ki-icon-button' : 'ki-button';
  const baseInk = outlineRest
    ? tokens['ki-button-outline-rest-fg']
    : tokens[`${palette}-${disabled ? 'disabled' : 'rest'}-fg`];
  const baseSurface = outlineRest
    ? tokens['ki-button-outline-rest-bg']
    : tokens[`${palette}-${disabled ? 'disabled' : 'rest'}-bg`];
  const shape = tokens[`ki-button-${size}-radius`];
  const selectedVariant = variant === 'tertiary' ? 'secondary' : variant;
  const activeSelection = selected && !disabled;
  const ink = activeSelection ? tokens[`${prefix}-${selectedVariant}-selected-fg`] : baseInk;
  const backgroundColor = activeSelection
    ? tokens[`${prefix}-${selectedVariant}-selected-bg`]
    : baseSurface;
  const borderColor =
    activeSelection && variant === 'outline'
      ? tokens[`${prefix}-outline-selected-border`]
      : outlineRest
        ? tokens['ki-button-outline-rest-border']
        : tokens[`${palette}-${disabled ? 'disabled' : 'rest'}-border`];
  const radius = toggle
    ? tokens[`${prefix}-toggle-${activeSelection ? 'selected-radius' : 'radius'}`]
    : shape;
  const iconSize = tokens[`${prefix}-${size}-icon-size`];
  const spinnerSize = tokens[`${prefix}-${size}-spinner-size`];
  const logicalSize = iconOnly
    ? tokens[`ki-icon-button-${size}-size`]
    : tokens[`ki-button-${size}-height`];
  const densityOffset = tokens['ki-density-control-offset'];
  const touchTarget = tokens['ki-control-size-touch'];
  const controlSize = Math.max(
    tokens['ki-density-target-min'],
    iconOnly ? Math.min(logicalSize, logicalSize + densityOffset) : logicalSize + densityOffset,
  );
  const hitWidth = iconOnly ? Math.max(controlSize, touchTarget) : touchTarget;
  const inlineSize = tokens['ki-button-inline-size'];
  const stretches = typeof inlineSize === 'string' && inlineSize.endsWith('%');
  const width = stretches ? (inlineSize as `${number}%`) : undefined;
  const activeInk =
    variant === 'primary'
      ? tokens['ki-button-primary-active-overlay']
      : variant === 'secondary' || variant === 'tertiary'
        ? tokens['ki-button-secondary-active-overlay']
        : tokens['ki-surface-pressed-overlay-inverse'];
  const overlay = pressed && !blocked ? activeInk : undefined;
  const shadow =
    variant === 'outline'
      ? undefined
      : tokens[`ki-button-${variant}-${disabled ? 'disabled' : 'rest'}-shadow`];

  function activate(): void {
    if (!blocked) onActivate();
  }

  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ ...state, disabled: blocked, busy: pending }}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'activate') activate();
      }}
      focusable={!disabled}
      disabled={disabled ? true : undefined}
      onFocus={() => {
        setFocused(true);
      }}
      onBlur={() => {
        setFocused(false);
      }}
      onPress={activate}
      onPressIn={() => {
        setPressed(!blocked);
      }}
      onPressOut={() => {
        setPressed(false);
      }}
      style={{
        direction,
        minWidth: hitWidth,
        minHeight: touchTarget,
        alignSelf: width ? 'stretch' : 'flex-start',
        justifyContent: 'center',
        alignItems: iconOnly ? 'center' : 'stretch',
        width: iconOnly ? undefined : width,
      }}
    >
      <View
        style={{
          backgroundColor,
          borderColor,
          borderRadius: radius,
          borderWidth: tokens['ki-button-border-width'],
          boxShadow: shadow,
          ...(focused && !disabled
            ? {
                outlineColor: tokens['ki-button-focus-ring-color'],
                outlineWidth: tokens['ki-button-focus-ring-width'],
                outlineOffset: tokens['ki-button-focus-ring-offset'],
              }
            : {}),
          minHeight: controlSize,
          width: iconOnly ? controlSize : undefined,
          position: 'relative',
          overflow: 'visible',
          justifyContent: 'center',
          transform:
            pressed && !blocked && !reducedMotion
              ? [{ scale: tokens['ki-motion-scale-pressed'] }]
              : undefined,
        }}
      >
        {overlay && (
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: tokens['ki-layout-spacing-zero'],
              bottom: tokens['ki-layout-spacing-zero'],
              start: tokens['ki-layout-spacing-zero'],
              end: tokens['ki-layout-spacing-zero'],
              backgroundColor: overlay,
              borderRadius: radius,
            }}
          />
        )}
        <GlyphPresentationContext.Provider value={{ size: iconSize, color: ink }}>
          <View
            style={{
              alignItems: 'center',
              justifyContent: iconOnly ? 'center' : alignment(tokens['ki-button-justify-content']),
              flexDirection: 'row',
              paddingStart: iconOnly ? undefined : tokens[`ki-button-${size}-padding-inline`],
              paddingEnd: iconOnly ? undefined : tokens[`ki-button-${size}-padding-inline`],
              paddingVertical: iconOnly ? undefined : tokens['ki-button-padding-block'],
              gap: tokens[`ki-button-${size}-gap`],
              opacity: pending ? tokens['ki-layout-spacing-zero'] : undefined,
            }}
          >
            {children(ink)}
          </View>
        </GlyphPresentationContext.Provider>
        {pending && (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: tokens['ki-layout-spacing-zero'],
              bottom: tokens['ki-layout-spacing-zero'],
              start: tokens['ki-layout-spacing-zero'],
              end: tokens['ki-layout-spacing-zero'],
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ActivityRing
              size={spinnerSize}
              stroke={tokens['ki-button-spinner-stroke-width']}
              track={tokens['ki-spinner-track']}
              indicator={ink}
              duration={
                reducedMotion
                  ? tokens['ki-spinner-ring-duration-reduced']
                  : tokens['ki-button-spinner-duration']
              }
              easing={tokens['ki-spinner-ring-easing']}
              animated={!reducedMotion}
            />
          </View>
        )}
        {counter != null && (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: tokens['ki-layout-spacing-zero'],
              end: tokens['ki-layout-spacing-zero'],
            }}
          >
            {counter}
          </View>
        )}
      </View>
    </Pressable>
  );
}
