import {
  clampValue,
  linearActivityFraction,
  normalizeMax,
  resolveShape,
} from '#kimen-shared/ki-progress-math';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { ActivityRing } from './activity.js';
import type { KiProgressProps } from './generated/ki-progress.js';
import { resolveKiProgressProps } from './generated/ki-progress.js';
import { useComponentTheme } from './theme-context.js';

export type { KiProgressProps } from './generated/ki-progress.js';

export function KiProgress(props: KiProgressProps) {
  const {
    indeterminate,
    label,
    max: rawMax,
    shape,
    value: rawValue,
    testID,
  } = resolveKiProgressProps(props);
  const { direction, reducedMotion, tokens } = useComponentTheme('ki-progress');
  const max = normalizeMax(rawMax);
  const value = clampValue(rawValue, max);
  const ratio = value / max;
  const circular = resolveShape(shape) === 'circular';
  const size = tokens['ki-progress-circular-size'];
  const stroke = tokens['ki-progress-circular-track-width'];
  const duration = tokens['ki-progress-indeterminate-duration'];
  const easing = tokens['ki-motion-easing-standard'];
  const track = tokens['ki-progress-track-color'];
  const ink = tokens['ki-progress-indicator-color'];
  const center = size / 2;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const [trackWidth, setTrackWidth] = useState(0);
  const phase = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    phase.setValue(0);
    if (!indeterminate || circular || reducedMotion) return;
    const animation = Animated.loop(
      Animated.timing(phase, {
        toValue: 1,
        duration,
        easing: (value) => Easing.linear(value),
        useNativeDriver: true,
        isInteraction: false,
      }),
    );
    animation.start();
    return () => {
      animation.stop();
    };
  }, [indeterminate, circular, reducedMotion, duration, phase]);

  const travel = trackWidth * (direction === 'rtl' ? -1 : 1);
  const translateX = phase.interpolate({
    inputRange: [0, 1],
    outputRange: [-travel * linearActivityFraction, travel],
  });
  const fraction = indeterminate ? linearActivityFraction : ratio;
  const fillWidth = `${String(fraction * 100)}%` as const;
  const thickness = tokens['ki-progress-linear-thickness'];
  const borderRadius = tokens['ki-progress-linear-radius'];

  return (
    <View
      testID={testID}
      accessible={Platform.OS === 'ios'}
      importantForAccessibility="yes"
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={indeterminate ? undefined : { min: 0, max, now: value }}
      focusable={false}
      pointerEvents="none"
      style={{ direction, alignSelf: circular ? 'flex-start' : 'stretch' }}
    >
      {circular ? (
        indeterminate ? (
          <ActivityRing
            size={size}
            stroke={stroke}
            track={track}
            indicator={ink}
            duration={duration}
            easing={easing}
            animated={!reducedMotion}
            roundCaps
          />
        ) : (
          <Svg width={size} height={size} accessible={false}>
            <Circle
              cx={center}
              cy={center}
              r={radius}
              stroke={track}
              strokeWidth={stroke}
              fill="none"
            />
            {ratio > 0 && (
              <Circle
                cx={center}
                cy={center}
                r={radius}
                stroke={ink}
                strokeLinecap="round"
                strokeWidth={stroke}
                fill="none"
                strokeDasharray={[circumference * ratio, circumference]}
                transform={`rotate(-90 ${String(center)} ${String(center)})`}
              />
            )}
          </Svg>
        )
      ) : (
        <View
          onLayout={({ nativeEvent }) => {
            setTrackWidth(nativeEvent.layout.width);
          }}
          style={{
            height: thickness,
            overflow: 'hidden',
            backgroundColor: track,
            borderRadius,
            alignItems: indeterminate && reducedMotion ? 'center' : 'flex-start',
          }}
        >
          <Animated.View
            testID="kimen-progress-fill"
            style={{
              width: fillWidth,
              height: thickness,
              borderRadius,
              backgroundColor: ink,
              transform: indeterminate && !reducedMotion ? [{ translateX }] : undefined,
            }}
          />
        </View>
      )}
    </View>
  );
}
