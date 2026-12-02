import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Animated, Easing, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { resolveKiStatusProps } from './generated/ki-status.js';
import type { KiStatusProps } from './generated/ki-status.js';
import { useComponentTheme } from './theme-context.js';

export type { KiStatusProps } from './generated/ki-status.js';

type Paint = Pick<ViewStyle, 'backgroundColor' | 'boxShadow'>;

/** Paints an optional named presence dot with a theme-controlled separator. */
export function KiStatus(props: KiStatusProps): ReactElement {
  const { label, ring, tone } = resolveKiStatusProps(props);
  const { tokens, reducedMotion } = useComponentTheme('ki-status');
  const appearance = ['danger', 'info', 'success', 'warning'].includes(tone) ? tone : 'neutral';
  const zero = tokens['ki-layout-spacing-zero'];
  const extent = tokens['ki-status-size'];
  const radius = tokens['ki-status-radius'];
  const fill = tokens[`ki-status-${appearance}-color`];
  const shadow = tokens['ki-status-shadow'];
  const ringWidth = tokens['ki-status-ring-width'];
  const ringColor = tokens['ki-status-ring-color'];
  const duration = tokens['ki-motion-duration-fast'];
  const easing = tokens['ki-motion-easing-standard'];
  const alpha = useRef(new Animated.Value(1)).current;
  const [outgoing, setOutgoing] = useState<Paint>();
  const paint = useMemo<Paint>(
    () => ({
      backgroundColor: fill,
      boxShadow: ring
        ? [
            {
              offsetX: zero,
              offsetY: zero,
              blurRadius: zero,
              spreadDistance: ringWidth,
              color: ringColor,
            },
          ]
        : shadow,
    }),
    [fill, ring, ringColor, ringWidth, shadow, zero],
  );
  const previous = useRef(paint);

  useLayoutEffect(() => {
    const prior = previous.current;
    previous.current = paint;
    if (reducedMotion) {
      setOutgoing(undefined);
    } else if (prior !== paint) {
      alpha.setValue(1);
      setOutgoing(prior);
    }
  }, [alpha, paint, reducedMotion]);

  useEffect(() => {
    if (reducedMotion || !outgoing) return;
    const fade = Animated.timing(alpha, {
      toValue: 0,
      duration,
      easing: Easing.bezier(...easing),
      useNativeDriver: true,
      isInteraction: false,
    });
    fade.start(({ finished }) => {
      if (finished) setOutgoing((layer) => (layer === outgoing ? undefined : layer));
    });
    return () => {
      fade.stop();
    };
  }, [alpha, duration, easing, outgoing, reducedMotion]);

  return (
    <View
      accessible={Boolean(label)}
      accessibilityRole={label ? 'image' : undefined}
      accessibilityLabel={label}
      accessibilityElementsHidden={!label}
      importantForAccessibility={label ? 'yes' : 'no-hide-descendants'}
      focusable={false}
      pointerEvents="none"
      style={{
        width: extent,
        height: extent,
        borderRadius: radius,
        ...paint,
      }}
    >
      {!reducedMotion && outgoing && (
        <Animated.View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            ...outgoing,
            position: 'absolute',
            width: extent,
            height: extent,
            borderRadius: radius,
            opacity: alpha,
          }}
        />
      )}
    </View>
  );
}
