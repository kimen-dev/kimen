import { useAuthoredField, useFormDisabled } from './form-controller.js';
import type { ComponentRef } from 'react';
import '#kimen-glyph/heart';
import '#kimen-glyph/star';
import { getIcon } from '#kimen-shared/icon-registry';
import { resolveRatingIcon } from '#kimen-shared/ki-rating-glyph';
import { ratingMax, ratingStep, ratingValue } from '#kimen-shared/ki-rating-scale';
import { changedRating, ratingArtwork, ratingLabel } from '#kimen-shared/ki-rating-selection';
import { useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { adjustableValue } from './adjustable-value.js';
import { accessibleGraphic } from './accessible-graphic.js';
import { resolveKiRatingProps } from './generated/ki-rating.js';
import { useLocalizer } from './locale-text.js';
import type { KiRatingProps } from './generated/ki-rating.js';
import { useComponentTheme } from './theme-context.js';

export type { KiRatingProps } from './generated/ki-rating.js';

export function KiRating(props: KiRatingProps): ReactElement {
  const options = resolveKiRatingProps(props);
  const localized = useLocalizer('ki-rating');
  const requiredMessage = localized('requiredMessage', options.requiredMessage);
  const { tokens, direction, typography } = useComponentTheme('ki-rating');
  const disabled = useFormDisabled(options.disabled);
  const targetRef = useRef<ComponentRef<typeof View>>(null);
  const initial = useRef(options.defaultValue ?? options.value);
  const [picked, setPicked] = useState(initial.current);
  const [focused, setFocused] = useState(false);
  const max = ratingMax(options.max);
  const step = ratingStep(options.precision);
  const value = ratingValue(
    options.controlled || options.provided.value ? options.value : picked,
    max,
    options.readonly ? 0 : step,
  );
  const artwork = options.readonly ? ratingValue(value, max, 0.5) : value;
  const icon = resolveRatingIcon(
    options.iconName,
    options.optionSingularLabel,
    options.optionLabel,
    __DEV__
      ? (message) => {
          console.warn(message);
        }
      : undefined,
    '@kimen/react-native',
  );
  const geometry = getIcon(icon) ?? getIcon('star');
  const target = Math.max(tokens['ki-control-size-touch'], tokens['ki-rating-target-size']);
  const size = tokens['ki-rating-size'];
  const off = tokens[disabled ? 'ki-rating-disabled-fg' : 'ki-rating-off-fg'];
  const on =
    tokens[
      disabled
        ? 'ki-rating-disabled-fg'
        : options.tone === 'primary'
          ? 'ki-rating-primary-on-fg'
          : 'ki-rating-on-fg'
    ];
  // As the other native formatting, decimals follow the device's locale.
  const number = (amount: number) => amount.toLocaleString();
  const score = ratingLabel(localized('scoreLabel', options.scoreLabel), value, max, number);

  const pending = useRef<{ value: number }>(null);
  const field = useAuthoredField(
    {
      name: options.name,
      label: options.label,
      target: targetRef,
      disabled,
      value: value > 0 ? value : undefined,
      invalid: options.required && !options.readonly && value === 0 ? requiredMessage : false,
      reset: () => {
        pending.current = null;
        if (!options.controlled && !options.provided.value) setPicked(initial.current);
      },
    },
    !options.readonly,
  );
  useLayoutEffect(() => {
    const detail = pending.current;
    pending.current = null;
    if (detail) options.onKiChange?.(detail);
  });

  function commit(candidate: number) {
    if (disabled || options.readonly) return;
    const proposed = ratingValue(candidate, max, step);
    options.onKiActivate?.({ current: value, proposed });
    if (options.controlled) return;
    const next = changedRating(value, proposed, false);
    if (next === undefined) return;
    field.clearError();
    const detail = { value: next };
    if (options.provided.value) options.onKiChange?.(detail);
    else {
      pending.current = detail;
      setPicked(next);
    }
  }

  function glyph(ink: string, filled: boolean) {
    return (
      geometry && (
        <SvgXml
          xml={`<svg viewBox="0 0 24 24">${geometry}</svg>`}
          fill={filled ? ink : tokens['ki-surface-transparent']}
          stroke={ink}
          strokeWidth={tokens['ki-control-border-width']}
          width={size}
          height={size}
        />
      )
    );
  }

  function mark(position: number) {
    const shape = ratingArtwork(position, artwork);
    return (
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{
          width: size,
          height: size,
          backgroundColor: tokens[shape === 'empty' ? 'ki-rating-off-bg' : 'ki-rating-on-bg'],
        }}
      >
        {glyph(shape === 'filled' ? on : off, shape === 'filled')}
        {shape === 'half' && (
          <View
            style={{
              position: 'absolute',
              start: tokens['ki-layout-spacing-zero'],
              top: tokens['ki-layout-spacing-zero'],
              width: size / 2,
              overflow: 'hidden',
            }}
          >
            {glyph(on, true)}
          </View>
        )}
      </View>
    );
  }

  const accessibility = options.readonly
    ? accessibleGraphic(
        [
          options.label,
          ratingLabel(localized('ratedLabel', options.ratedLabel), value, max, number),
        ]
          .filter(Boolean)
          .join(', '),
      )
    : {
        accessible: Platform.OS !== 'android' || !disabled,
        screenReaderFocusable: disabled && Platform.OS === 'android',
        importantForAccessibility: 'yes' as const,
        focusable: !disabled,
        accessibilityRole: 'adjustable' as const,
        accessibilityLabel: options.label,
        accessibilityHint: options.required && value === 0 ? requiredMessage : undefined,
        accessibilityState: { disabled: disabled },
        accessibilityValue: adjustableValue(
          { min: 0, max, now: value, text: score },
          { min: 0, max, step },
        ),
        accessibilityActions: disabled ? [] : [{ name: 'increment' }, { name: 'decrement' }],
      };

  return (
    <View testID={options.testID} style={{ direction, gap: tokens['ki-rating-label-gap'] }}>
      {!options.readonly && (
        <Text
          accessible={false}
          importantForAccessibility="no"
          style={{
            ...typography['body-1'],
            color: tokens[disabled ? 'ki-text-base-em' : 'ki-rating-label-fg'],
          }}
        >
          {options.label}
        </Text>
      )}
      <View
        ref={targetRef}
        onLayout={field.onLayout}
        {...accessibility}
        onFocus={() => {
          setFocused(true);
        }}
        onBlur={() => {
          setFocused(false);
        }}
        onAccessibilityAction={({ nativeEvent: { actionName } }) => {
          if (actionName === 'increment' && value < max) commit(value + step);
          if (actionName === 'decrement' && value > 0) commit(value - step);
        }}
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: tokens['ki-rating-gap'],
          outlineWidth: focused && !options.readonly ? tokens['ki-focus-ring-width'] : undefined,
          outlineOffset: focused && !options.readonly ? tokens['ki-focus-ring-offset'] : undefined,
          outlineColor: focused && !options.readonly ? tokens['ki-focus-ring-color'] : undefined,
        }}
      >
        {Array.from({ length: max }, (_, index) => {
          const position = index + 1;
          if (options.readonly) return <View key={position}>{mark(position)}</View>;
          return (
            <Pressable
              key={position}
              accessible={false}
              focusable={false}
              importantForAccessibility="no-hide-descendants"
              disabled={disabled}
              onPress={({ nativeEvent }) => {
                const earlier =
                  direction === 'rtl'
                    ? nativeEvent.locationX > target / 2
                    : nativeEvent.locationX < target / 2;
                commit(position - (step === 0.5 && earlier ? step : 0));
              }}
              style={({ pressed }) => ({
                width: target,
                minHeight: target,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: tokens['ki-rating-target-radius'],
                backgroundColor: pressed ? tokens['ki-surface-s2'] : undefined,
              })}
            >
              {mark(position)}
            </Pressable>
          );
        })}
        <Text
          accessible={false}
          importantForAccessibility="no"
          style={{
            ...typography['body-1'],
            color: tokens['ki-rating-score-fg'],
            marginStart: tokens['ki-rating-score-gap'],
          }}
        >
          {options.readonly ? number(value) : score}
        </Text>
      </View>
    </View>
  );
}
