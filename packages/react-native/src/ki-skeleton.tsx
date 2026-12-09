import { normalizeSkeletonLines } from '#kimen-shared/normalize-lines';
import { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import type { DimensionValue, ViewStyle } from 'react-native';

import { resolveKiSkeletonProps } from './generated/ki-skeleton.js';
import type { KiSkeletonProps } from './generated/ki-skeleton.js';
import { gradientPaint } from './gradient-paint.js';
import { useComponentTheme } from './theme-context.js';

export type { KiSkeletonProps } from './generated/ki-skeleton.js';

const CSS_PX_PER_REM = 16;

function length(value: string | undefined): DimensionValue | undefined {
  const match = value?.trim().match(/^(\d+(?:\.\d+)?|\.\d+)(px|rem|%)?$/u);
  if (!match) return undefined;
  const amount = Number(match[1]);
  if (!Number.isFinite(amount)) return undefined;
  if (match[2] === '%') return `${String(amount)}%` as `${number}%`;
  return match[2] === 'rem' ? amount * CSS_PX_PER_REM : amount;
}

interface ShapeProps {
  readonly style: ViewStyle;
  readonly motion?: Animated.Value | undefined;
}

function Shape({ style, motion }: ShapeProps): ReactElement {
  const { direction, increasedContrast, tokens } = useComponentTheme('ki-skeleton');
  const zero = tokens['ki-layout-spacing-zero'];
  const [width, setWidth] = useState(zero);
  const travel = direction === 'rtl' ? -width : width;
  const translateX = motion?.interpolate({ inputRange: [0, 1], outputRange: [-travel, travel] });
  const highlight = tokens['ki-skeleton-highlight'];
  return (
    <View
      onLayout={
        motion
          ? ({ nativeEvent }) => {
              setWidth(nativeEvent.layout.width);
            }
          : undefined
      }
      style={{
        ...style,
        overflow: 'hidden',
        backgroundColor: tokens['ki-skeleton-bg'],
        experimental_backgroundImage: increasedContrast
          ? undefined
          : gradientPaint(tokens['ki-skeleton-bg-image'], highlight),
        borderColor: increasedContrast ? tokens['ki-text-high-em'] : undefined,
        borderWidth: increasedContrast ? tokens['ki-focus-ring-width'] : undefined,
      }}
    >
      {translateX && (
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              transform: [{ translateX }],
              experimental_backgroundImage: gradientPaint(
                tokens['ki-skeleton-shimmer-image'],
                highlight,
              ),
            },
          ]}
        />
      )}
    </View>
  );
}

/** Reserves loading space with decorative lines, a circle or a rectangle. */
export function KiSkeleton(props: KiSkeletonProps): ReactElement {
  const { animated, blockSize, inlineSize, lines, shape, size, testID } =
    resolveKiSkeletonProps(props);
  const { direction, increasedContrast, reducedMotion, tokens } = useComponentTheme('ki-skeleton');
  const motion = useRef(new Animated.Value(0)).current;
  const shouldMove = animated && !increasedContrast && !reducedMotion;
  const duration = tokens['ki-skeleton-shimmer-duration'];
  const easing = tokens['ki-skeleton-shimmer-easing'];
  useEffect(() => {
    if (!shouldMove) return;
    motion.setValue(0);
    const sweep = Animated.loop(
      Animated.timing(motion, {
        toValue: 1,
        duration,
        easing: Easing.bezier(...easing),
        useNativeDriver: true,
        isInteraction: false,
      }),
      { iterations: 3 },
    );
    sweep.start();
    return () => {
      sweep.stop();
    };
  }, [duration, easing, motion, shouldMove]);

  const circle = shape === 'circle';
  const rectangle = shape === 'rect';
  const count = circle || rectangle ? 1 : normalizeSkeletonLines(lines);
  const shared = size ?? (circle ? (inlineSize ?? blockSize) : undefined);
  const inline = length(inlineSize ?? shared);
  const block = length(blockSize ?? shared);
  const diameter = tokens['ki-skeleton-circle-size'];
  const short = `${String(tokens['ki-skeleton-last-line-scale'] * 100)}%` as `${number}%`;
  const circleRatio = circle && inline === block;
  const height = circleRatio
    ? undefined
    : (block ??
      (circle
        ? diameter
        : rectangle
          ? tokens['ki-skeleton-rect-size']
          : tokens['ki-skeleton-line-size']));

  return (
    <View
      testID={testID}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      focusable={false}
      pointerEvents="none"
      style={{
        direction,
        alignSelf: circle || inline !== undefined ? 'flex-start' : 'stretch',
        width: inline ?? (circle ? diameter : undefined),
        gap: tokens['ki-skeleton-line-gap'],
      }}
    >
      {Array.from({ length: count }, (_, index) => (
        <Shape
          key={index}
          motion={shouldMove ? motion : undefined}
          style={{
            alignSelf: count > 1 && index === count - 1 ? 'flex-start' : 'stretch',
            width: count > 1 && index === count - 1 ? short : undefined,
            height,
            aspectRatio: circleRatio ? 1 : undefined,
            borderRadius: circle
              ? tokens['ki-skeleton-circle-radius']
              : tokens['ki-skeleton-radius'],
          }}
        />
      ))}
    </View>
  );
}
