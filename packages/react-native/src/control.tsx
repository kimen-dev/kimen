import { use, useEffect, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Platform, Pressable, View } from 'react-native';
import type { AccessibilityRole, AccessibilityState, ViewProps, ViewStyle } from 'react-native';

import { ActivityRing, useAnnouncement } from './activity.js';
import type { KiButtonProps } from './generated/ki-button.js';
import { GroupedControl } from './grouped-control.js';
import type { ControlPaint } from './grouped-control.js';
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
  readonly state?: AccessibilityState;
  readonly disabled?: boolean;
  readonly loading?: boolean;
  readonly loadingLabel?: string;
  readonly toggle?: boolean;
  readonly selected?: boolean;
  readonly iconOnly?: boolean;
  readonly counter?: ReactNode;
  readonly onActivate: () => void;
  readonly paint?: ControlPaint | undefined;
  readonly disclosure?:
    | Pick<ViewProps, 'accessibilityActions' | 'onAccessibilityAction'>
    | undefined;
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
  paint: paintOverride,
  disclosure,
  children,
}: ControlProps): ReactElement {
  const { tokens, direction, reducedMotion } = useComponentTheme('ki-button', 'ki-spinner');
  const group = use(GroupedControl);
  const joined = group?.joined;
  const [pressed, setPressed] = useState(false);
  const [focused, setFocused] = useState(false);
  const pending = !!loading && !disabled;
  const blocked = !!disabled || pending;
  useAnnouncement(pending ? loadingLabel : undefined);
  // iOS sets an accessibility trait. On Android, disabling the view clears focus.
  const accessibilityState = {
    ...state,
    disabled: Platform.OS === 'ios' ? blocked : !!disabled,
    busy: pending,
  };
  let disclosureKey: number | undefined;
  if (accessibilityState.expanded !== undefined && Platform.OS === 'android') {
    // Android keeps its native expanded tag when the state prop loses that field.
    if (disabled) delete accessibilityState.expanded;
    else disclosureKey = 1;
  }

  const palette = `ki-button-${variant === 'outline' ? 'secondary' : variant}-${tone}` as const;
  const interacting = pressed && !blocked;
  // Outline and toggle controls retain their own selection palette.
  const active = interacting && !toggle && variant !== 'outline';
  const paint = disabled ? 'disabled' : active ? 'active' : 'rest';
  const outlineRest = variant === 'outline' && !disabled;
  const prefix = iconOnly ? 'ki-icon-button' : 'ki-button';
  const selectedVariant = variant === 'tertiary' ? 'secondary' : variant;
  const selectedPaint = selected && !disabled;
  const colorPair =
    paintOverride ??
    group?.paint?.(role, state, disabled) ??
    (selectedPaint
      ? (`${prefix}-${selectedVariant}-selected` as const)
      : outlineRest
        ? 'ki-button-outline-rest'
        : (`${palette}-${paint}` as const));
  const ink = tokens[`${colorPair}-fg`];
  const backgroundColor = tokens[`${colorPair}-bg`];
  const borderColor = outlineRest
    ? selectedPaint
      ? tokens[`${prefix}-outline-selected-border`]
      : tokens['ki-button-outline-rest-border']
    : tokens[`${palette}-${paint}-border`];
  const shape = tokens[`ki-button-${size}-radius`];
  const radius = toggle
    ? tokens[`${prefix}-toggle-${selectedPaint ? 'selected-radius' : 'radius'}`]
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
  const targetSize = Math.max(controlSize, touchTarget);
  const hitWidth = iconOnly ? targetSize : touchTarget;
  const paintedHeight = joined ? targetSize : controlSize;
  const inlineSize = tokens['ki-button-inline-size'];
  const stretches = typeof inlineSize === 'string' && inlineSize.endsWith('%');
  const width = stretches ? (inlineSize as `${number}%`) : undefined;
  const overlay = !active
    ? undefined
    : variant === 'primary'
      ? tokens['ki-button-primary-active-overlay']
      : tone === 'neutral' && (variant === 'secondary' || variant === 'tertiary')
        ? tokens['ki-button-secondary-active-overlay']
        : undefined;
  const shadow = variant === 'outline' ? undefined : tokens[`ki-button-${variant}-${paint}-shadow`];

  function activate(): void {
    if (!blocked) onActivate();
  }

  return (
    <Pressable
      key={disclosureKey}
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={accessibilityState}
      accessibilityRespondsToUserInteraction={!disabled}
      {...(!blocked && disclosure)}
      onAccessibilityTap={activate}
      // Keep Pressability's responder so blocked touches stay inside this control.
      focusable={!disabled}
      {...group?.focus}
      onFocus={() => {
        setFocused(true);
      }}
      onBlur={() => {
        setFocused(false);
      }}
      onPress={blocked ? undefined : activate}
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
        flexGrow: joined ? 1 : undefined,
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
          ...group?.corners,
          borderWidth: tokens['ki-button-border-width'],
          borderStartWidth: group?.startBorder,
          boxShadow: shadow,
          ...(focused && !disabled
            ? {
                outlineColor: tokens['ki-button-focus-ring-color'],
                outlineWidth: tokens['ki-button-focus-ring-width'],
                outlineOffset: tokens['ki-button-focus-ring-offset'],
              }
            : {}),
          minHeight: paintedHeight,
          width: iconOnly ? paintedHeight : undefined,
          flexGrow: joined ? 1 : undefined,
          position: 'relative',
          overflow: 'visible',
          justifyContent: 'center',
          transform:
            interacting && !reducedMotion && !joined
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
              ...group?.corners,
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
      {/* Android hit-tests descendants of disabled views. Cover the entire touch surface. */}
      {blocked && <View collapsable={false} style={{ position: 'absolute', inset: 0 }} />}
    </Pressable>
  );
}
