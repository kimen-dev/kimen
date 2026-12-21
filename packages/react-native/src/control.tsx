import { composeRefs } from './compose-refs.js';
import { use, useMemo, useEffect, useState } from 'react';
import type { ComponentRef, ReactElement, ReactNode, Ref, RefObject } from 'react';
import { Platform, Pressable, View, processColor } from 'react-native';
import type {
  AccessibilityRole,
  AccessibilityState,
  NativeSyntheticEvent,
  ViewStyle,
} from 'react-native';
import { useNativeFocus } from './native-focus.js';
import type { OverlayFocusTarget } from './overlay-focus.js';

import type { DisclosureHandlers } from './clearable-disclosure.js';
import { ActivityRing } from './activity.js';
import type { KiButtonProps } from './generated/ki-button.js';
import { GroupedControl } from './grouped-control.js';
import { GlyphPresentationContext } from './glyph-presentation.js';
import { usePointerHover } from './pointer-hover.js';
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
  controlled = false,
  onKiActivate?: KiButtonProps['onKiActivate'],
): { selected: boolean; activate: () => void } {
  const [value, setValue] = useState(selected);
  useEffect(() => {
    setValue(selected);
  }, [selected, controlled]);
  const current = controlled ? selected : value;
  return {
    selected: toggle && current,
    activate: () => {
      if (!toggle) return;
      const next = !current;
      onKiActivate?.({ current, proposed: next });
      if (controlled) return;
      setValue(next);
      onKiChange?.({ selected: next });
    },
  };
}

interface ControlProps {
  readonly testID?: string | undefined;
  readonly variant: Variant;
  readonly tone: Tone;
  readonly size: Size;
  readonly role: AccessibilityRole;
  readonly target?: RefObject<ComponentRef<typeof View> | null> | undefined;
  readonly hint?: string | undefined;
  readonly label?: string | undefined;
  readonly disclosure?: DisclosureHandlers | undefined;
  readonly controlRef?: Ref<OverlayFocusTarget> | undefined;
  readonly state?: AccessibilityState;
  readonly disabled?: boolean;
  readonly loading?: boolean;
  readonly toggle?: boolean;
  readonly selected?: boolean;
  readonly iconOnly?: boolean;
  readonly counter?: ReactNode;
  readonly onActivate: () => void;
  readonly children: (ink: string, background: string) => ReactNode;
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
  target,
  hint,
  label,
  disclosure,
  controlRef,
  state,
  disabled,
  loading,
  toggle,
  selected,
  iconOnly,
  counter,
  onActivate,
  children,
  testID,
}: ControlProps): ReactElement {
  const pending = !!loading && !disabled;
  // Only the loading ring reads the spinner group, so an idle control works
  // on a screen that does not supply it.
  const { tokens, direction, reducedMotion } = useComponentTheme(
    'ki-button',
    ...(pending ? (['ki-spinner'] as const) : []),
  );
  const group = use(GroupedControl);
  const joined = group?.joined;
  const [pressed, setPressed] = useState(false);
  const [keyPressed, setKeyPressed] = useState(false);
  const [badge, setBadge] = useState({ width: 0, height: 0 });
  const { focused, focusEvents } = useNativeFocus();
  const { hovered, pointer } = usePointerHover();
  const blocked = pending || !!disabled;

  const palette = `ki-button-${variant === 'outline' ? 'secondary' : variant}-${tone}` as const;
  const interacting = (pressed || keyPressed) && !blocked;
  // Outline and toggle controls retain their own selection palette.
  const active = interacting && !toggle && variant !== 'outline';
  const showHover = hovered && !blocked && !interacting && !selected;
  const paint = disabled ? 'disabled' : active ? 'active' : showHover ? 'hover' : 'rest';
  const fallbackPaint = disabled ? 'disabled' : active ? 'active' : 'rest';
  const basePalette = `${palette}-${fallbackPaint}` as const;
  const outlineRest = variant === 'outline' && !disabled;
  const prefix = iconOnly ? 'ki-icon-button' : 'ki-button';
  const outlinePaint = `${prefix}-outline-${showHover ? 'hover' : 'rest'}` as const;
  const selectedVariant = variant === 'tertiary' ? 'secondary' : variant;
  const selectedPaint = selected && !disabled;
  const groupedPaint = group?.paint?.(role, state, disabled);
  const colorPair =
    groupedPaint ??
    (selectedPaint
      ? (`${prefix}-${selectedVariant}-selected` as const)
      : outlineRest
        ? outlinePaint
        : (`${palette}-${paint}` as const));
  let ink = tokens[`${colorPair}-fg`] ?? tokens[`${basePalette}-fg`];
  const backgroundColor = tokens[`${colorPair}-bg`] ?? tokens[`${basePalette}-bg`];
  let outlineColor = tokens['ki-button-focus-ring-color'];
  let borderColor = outlineRest
    ? selectedPaint
      ? tokens[`${prefix}-outline-selected-border`]
      : tokens[`${outlinePaint}-border`]
    : (tokens[`${palette}-${paint}-border`] ?? tokens[`${basePalette}-border`]);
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
  const zero = tokens['ki-layout-spacing-zero'];
  const targetPadding = (targetSize - controlSize) / 2;
  const clearance = Math.max(zero, (controlSize - iconSize) / 2);
  const badgeTop = counter == null ? zero : Math.max(zero, badge.height - clearance);
  const badgeEnd = counter == null ? zero : Math.max(zero, badge.width - clearance);
  const inlineSize = tokens['ki-button-inline-size'];
  const stretches = typeof inlineSize === 'string' && inlineSize.endsWith('%');
  const width = stretches ? (inlineSize as `${number}%`) : undefined;
  const hoverOverlay = outlineRest
    ? undefined
    : toggle
      ? tokens[`${prefix}-toggle-unselected-hover-overlay`]
      : variant === 'primary' ||
          ((variant === 'secondary' || variant === 'tertiary') && tone === 'neutral')
        ? tokens[`ki-button-${variant}-hover-overlay`]
        : undefined;
  const overlay = !active
    ? showHover
      ? hoverOverlay
      : undefined
    : variant === 'primary'
      ? tokens['ki-button-primary-active-overlay']
      : tone === 'neutral' && (variant === 'secondary' || variant === 'tertiary')
        ? tokens['ki-button-secondary-active-overlay']
        : undefined;
  const shadow =
    variant === 'outline'
      ? undefined
      : (tokens[`ki-button-${variant}-${paint}-shadow`] ??
        tokens[`ki-button-${variant}-${fallbackPaint}-shadow`]);
  const glow = focused && !disabled ? tokens['ki-button-focus-ring-shadow'] : undefined;
  // Android 7–8 can draw elevation shadows but ignores outset box shadows.
  const legacyShadow = Platform.OS === 'android' && Platform.Version < 28;
  const elevation = legacyShadow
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
    : undefined;
  let pressCue: ReactElement | undefined;
  let backing: string | undefined;
  if (group?.resolveInk) {
    const restingFill =
      active && !selectedPaint && groupedPaint === undefined
        ? tokens[`${palette}-rest-bg`]
        : backgroundColor;
    const insetShadow =
      (Platform.OS !== 'android' || Platform.Version >= 29) &&
      shadow?.some((layer) => layer.inset) === true;
    [ink, borderColor, outlineColor, pressCue, backing] = group.resolveInk(
      [ink, backgroundColor, borderColor, outlineColor],
      overlay,
      interacting ? [restingFill, radius] : undefined,
      insetShadow,
    );
  }

  const faceShadow = backing === undefined ? shadow : undefined;
  const focusedShadow = glow ? [...(faceShadow ?? []), ...glow] : faceShadow;

  function activate(): void {
    if (!blocked) onActivate();
  }

  // Android owns the native click on key release. Key events add feedback only.
  function updateKey(
    { nativeEvent: { key } }: NativeSyntheticEvent<{ key: string }>,
    down: boolean,
  ) {
    if (key === 'Enter' || key === ' ') setKeyPressed(down && !blocked);
  }

  const bindTarget = useMemo(() => composeRefs(target, controlRef), [controlRef, target]);

  const body = (
    <>
      {pressCue}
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
          {children(ink, backing ?? backgroundColor)}
        </View>
      </GlyphPresentationContext.Provider>
    </>
  );

  const control = (
    <Pressable
      ref={bindTarget}
      testID={testID}
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityHint={hint}
      // iOS sets an accessibility trait. On Android, disabling the view clears focus.
      accessibilityState={{
        ...state,
        expanded: state?.expanded,
        selected: state?.selected,
        disabled: Platform.OS === 'ios' ? blocked : !!disabled,
        busy: pending,
      }}
      accessibilityRespondsToUserInteraction={!disabled}
      onAccessibilityTap={activate}
      // Keep Pressability's responder so blocked touches stay inside this control.
      focusable={!disabled}
      {...disclosure}
      {...group?.host}
      {...pointer}
      {...focusEvents}
      onBlur={() => {
        focusEvents.onBlur();
        setKeyPressed(false);
      }}
      {...(Platform.OS === 'android' && {
        onKeyDown: (event: NativeSyntheticEvent<{ key: string }>) => {
          updateKey(event, true);
        },
        onKeyUp: (event: NativeSyntheticEvent<{ key: string }>) => {
          updateKey(event, false);
        },
      })}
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
        flexDirection: joined ? 'row' : undefined,
        flexGrow: joined ? 1 : undefined,
        flexShrink: joined ? 1 : undefined,
        alignSelf: joined || width ? 'stretch' : 'flex-start',
        justifyContent: 'center',
        alignItems: joined ? 'stretch' : iconOnly ? 'center' : 'stretch',
        paddingVertical: joined ? targetPadding : undefined,
        paddingTop: badgeTop > zero ? badgeTop + (joined ? targetPadding : zero) : undefined,
        paddingEnd: badgeEnd > zero ? badgeEnd : undefined,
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
          boxShadow: legacyShadow ? undefined : focusedShadow,
          elevation,
          ...(focused && !disabled
            ? {
                outlineColor,
                outlineWidth: tokens['ki-button-focus-ring-width'],
                outlineOffset: tokens['ki-button-focus-ring-offset'],
              }
            : {}),
          minHeight: controlSize,
          width: iconOnly ? (joined ? targetSize : controlSize) : undefined,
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
        {(overlay !== undefined || backing !== undefined) && (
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
              backgroundColor: backing === undefined ? overlay : undefined,
              boxShadow: backing === undefined ? undefined : shadow,
              borderRadius: radius,
              ...group?.corners,
            }}
          />
        )}
        {backing === undefined ? (
          body
        ) : (
          <View
            style={{
              flexGrow: 1,
              justifyContent: 'center',
              borderRadius: radius,
              backgroundColor: backing,
            }}
          >
            {body}
          </View>
        )}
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
        {legacyShadow &&
          glow?.map((layer, index) => (
            <View
              key={index}
              pointerEvents="none"
              style={{
                position: 'absolute',
                inset: -layer.spreadDistance,
                borderRadius: radius + layer.spreadDistance,
                borderWidth: layer.spreadDistance,
                borderColor: layer.color,
              }}
            />
          ))}
        {counter != null && (
          <View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            onLayout={({
              nativeEvent: {
                layout: { width, height },
              },
            }) => {
              setBadge((previous) =>
                previous.width === width && previous.height === height
                  ? previous
                  : { width, height },
              );
            }}
            style={{
              position: 'absolute',
              top: -badgeTop,
              end: -badgeEnd,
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
  return (
    group?.decorate?.(control, {
      activate,
      checked: state?.checked,
      pressed: interacting,
      radius,
    }) ?? control
  );
}
