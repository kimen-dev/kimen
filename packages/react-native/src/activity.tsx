import { useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import type { NativeBezier } from './generated/theme-types.js';

export function announceNative(label: string): void {
  if (Platform.OS === 'ios') {
    AccessibilityInfo.announceForAccessibilityWithOptions(label, { queue: true });
  } else {
    AccessibilityInfo.announceForAccessibility(label);
  }
}

export function useAnnouncement(label: string | undefined): void {
  const previous = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (label === previous.current) return;
    previous.current = label;
    if (!label) return;
    announceNative(label);
  }, [label]);
}

interface RingProps {
  readonly size: number;
  readonly stroke: number;
  readonly track: string;
  readonly indicator: string;
  readonly duration: number;
  readonly animated?: boolean;
  readonly roundCaps?: boolean;
  readonly easing: NativeBezier;
}

export function ActivityRing({
  size,
  stroke,
  track,
  indicator,
  duration,
  easing,
  animated = true,
  roundCaps = false,
}: RingProps): ReactElement {
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    progress.setValue(0);
    if (!animated) return;
    const animation = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration,
        easing: Easing.bezier(...easing),
        useNativeDriver: true,
        isInteraction: false,
      }),
    );
    animation.start();
    return () => {
      animation.stop();
    };
  }, [progress, duration, easing, animated]);
  const center = size / 2;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        transform: [
          { rotate: progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) },
        ],
      }}
    >
      <Svg width={size} height={size}>
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={track}
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={indicator}
          strokeLinecap={roundCaps ? 'round' : 'butt'}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={[circumference / 4, circumference]}
        />
      </Svg>
    </Animated.View>
  );
}

/** A determinate capacity mark using the same geometry as circular progress. */
export function DeterminateRing({
  size,
  stroke,
  track,
  indicator,
  ratio,
}: Pick<RingProps, 'size' | 'stroke' | 'track' | 'indicator'> & { ratio: number }) {
  const center = size / 2;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  return (
    <Svg width={size} height={size} accessible={false}>
      <Circle cx={center} cy={center} r={radius} stroke={track} strokeWidth={stroke} fill="none" />
      {ratio > 0 && (
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={indicator}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={[circumference * ratio, circumference]}
          transform={`rotate(-90 ${String(center)} ${String(center)})`}
        />
      )}
    </Svg>
  );
}
