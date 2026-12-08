import { useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import { Animated, Easing, Text, View } from 'react-native';

import { ActivityRing, useAnnouncement } from './activity.js';
import { resolveKiSpinnerProps } from './generated/ki-spinner.js';
import type { KiSpinnerProps } from './generated/ki-spinner.js';
import { useComponentTheme } from './theme-context.js';

export type { KiSpinnerProps } from './generated/ki-spinner.js';

function Dot({ position }: { readonly position: number }): ReactElement {
  const { tokens, reducedMotion } = useComponentTheme('ki-spinner');
  const scale = useRef(new Animated.Value(1)).current;
  const {
    'ki-spinner-dot-duration': duration,
    'ki-spinner-dot-easing': easing,
    'ki-spinner-dot-delay': stagger,
    'ki-spinner-dot-scale-min': minimum,
  } = tokens;

  useEffect(() => {
    scale.setValue(1);
    if (reducedMotion) return;
    const pulse = (toValue: number) =>
      Animated.timing(scale, {
        toValue,
        duration: duration / 2,
        easing: Easing.bezier(...easing),
        useNativeDriver: true,
        isInteraction: false,
      });
    const cycle = Animated.sequence([
      Animated.delay(stagger * position),
      Animated.loop(Animated.sequence([pulse(minimum), pulse(1)])),
    ]);
    cycle.start();
    return () => {
      cycle.stop();
    };
  }, [duration, easing, minimum, position, reducedMotion, scale, stagger]);

  return (
    <Animated.View
      style={{
        width: tokens['ki-spinner-dot-size'],
        height: tokens['ki-spinner-dot-size'],
        backgroundColor: tokens['ki-spinner-label-fg'],
        borderRadius: tokens['ki-spinner-radius'],
        transform: [{ scale }],
      }}
    />
  );
}

/** Shows an indeterminate wait and announces its accessible label. */
export function KiSpinner(props: KiSpinnerProps): ReactElement {
  const { label, showLabel, size, variant, testID } = resolveKiSpinnerProps(props);
  const { direction, reducedMotion, boldText, tokens } = useComponentTheme('ki-spinner');
  useAnnouncement(label);
  const sizes: Partial<Record<string, number>> = {
    sm: tokens['ki-spinner-size-sm'],
    md: tokens['ki-spinner-size'],
    lg: tokens['ki-spinner-size-lg'],
  };

  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
      focusable={false}
      style={{
        direction,
        alignItems: 'center',
        flexDirection: 'row',
        gap: tokens['ki-spinner-label-gap'],
      }}
    >
      {variant === 'dots' ? (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ flexDirection: 'row', gap: tokens['ki-spinner-dot-gap'] }}
        >
          <Dot position={0} />
          <Dot position={1} />
          <Dot position={2} />
        </View>
      ) : (
        <ActivityRing
          size={sizes[size] ?? tokens['ki-spinner-size']}
          stroke={size === 'lg' ? tokens['ki-spinner-stroke-lg'] : tokens['ki-spinner-stroke']}
          track={tokens['ki-spinner-track']}
          indicator={tokens['ki-spinner-indicator']}
          duration={
            reducedMotion
              ? tokens['ki-spinner-ring-duration-reduced']
              : tokens['ki-spinner-ring-duration']
          }
          easing={tokens['ki-spinner-ring-easing']}
        />
      )}
      {showLabel && (
        <Text
          style={{
            color: tokens['ki-spinner-label-fg'],
            backgroundColor: tokens['ki-spinner-label-bg'],
            fontFamily: tokens['ki-spinner-label-font-family'],
            fontSize: tokens['ki-spinner-label-font-size'],
            fontWeight:
              tokens[
                boldText ? 'ki-typography-weight-body-bold' : 'ki-typography-weight-body-normal'
              ],
            lineHeight: tokens['ki-spinner-label-line-height'],
            flexShrink: 1,
          }}
        >
          {label}
        </Text>
      )}
    </View>
  );
}
