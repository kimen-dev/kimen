import {
  normalizeIndicatorCount,
  normalizeIndicatorCurrent,
} from '#kimen-shared/ki-indicator-position';
import { useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import { Animated, Easing, View } from 'react-native';

import { accessibleGraphic } from './accessible-graphic.js';
import { resolveKiIndicatorProps } from './generated/ki-indicator.js';
import type { KiIndicatorProps } from './generated/ki-indicator.js';
import { useComponentTheme } from './theme-context.js';

export type { KiIndicatorProps } from './generated/ki-indicator.js';

function Dot({ current }: { readonly current: boolean }): ReactElement {
  const { reducedMotion, tokens } = useComponentTheme('ki-indicator');
  const target = current ? 1 : 0;
  const progress = useRef(new Animated.Value(target)).current;
  const duration = tokens['ki-indicator-motion-duration'];
  const easing = tokens['ki-indicator-motion-easing'];
  const zero = tokens['ki-layout-spacing-zero'];
  const height = tokens['ki-indicator-dot-current-block-size'];
  const border = (height - tokens['ki-indicator-dot-current-hole-block-size']) / 2;

  useEffect(() => {
    if (reducedMotion) {
      progress.setValue(target);
      return;
    }
    const transition = Animated.timing(progress, {
      toValue: target,
      duration,
      easing: Easing.bezier(...easing),
      useNativeDriver: false,
      isInteraction: false,
    });
    transition.start();
    return () => {
      transition.stop();
    };
  }, [duration, easing, progress, reducedMotion, target]);

  const mix = (rest: number, active: number) =>
    reducedMotion
      ? current
        ? active
        : rest
      : progress.interpolate({ inputRange: [0, 1], outputRange: [rest, active] });
  const transparent = tokens['ki-surface-transparent'];
  const fill = tokens['ki-indicator-dot-color'];
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      focusable={false}
      style={{
        width: mix(
          tokens['ki-indicator-dot-inline-size'],
          tokens['ki-indicator-dot-current-inline-size'],
        ),
        height: mix(tokens['ki-indicator-dot-block-size'], height),
        borderRadius: mix(
          tokens['ki-indicator-dot-radius'],
          tokens['ki-indicator-dot-current-radius'],
        ),
        borderWidth: mix(zero, border),
        borderColor: tokens['ki-indicator-dot-current-color'],
        backgroundColor: reducedMotion
          ? current
            ? transparent
            : fill
          : progress.interpolate({
              inputRange: [0, 1],
              outputRange: [fill, transparent],
            }),
      }}
    />
  );
}

/** Shows the current position in a bounded sequence as one accessible graphic. */
export function KiIndicator(props: KiIndicatorProps): ReactElement | null {
  const resolved = resolveKiIndicatorProps(props);
  const { direction, tokens } = useComponentTheme('ki-indicator');
  const count = normalizeIndicatorCount(resolved.count);
  if (count === 0) return null;
  const current = normalizeIndicatorCurrent(resolved.current, count);
  const position = `${String(current)} / ${String(count)}`;
  return (
    <View
      testID={resolved.testID}
      {...accessibleGraphic(resolved.label ? `${resolved.label}, ${position}` : position)}
      pointerEvents="none"
      style={{
        direction,
        flexDirection: 'row',
        alignItems: 'center',
        gap: tokens['ki-indicator-gap'],
      }}
    >
      {Array.from({ length: count }, (_, index) => (
        <Dot key={index} current={index + 1 === current} />
      ))}
    </View>
  );
}
