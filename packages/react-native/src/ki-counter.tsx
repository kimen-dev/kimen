import { formatCount } from '#kimen-shared/ki-counter-count';
import { useLayoutEffect } from 'react';
import type { ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { resolveKiCounterProps } from './generated/ki-counter.js';
import type { KiCounterProps } from './generated/ki-counter.js';
import { useMeasuredFrame } from './overlay-anchor.js';
import { separatorPaint } from './separator-paint.js';
import { useComponentTheme } from './theme-context.js';

export type { KiCounterProps } from './generated/ki-counter.js';

function CounterAnchor({
  anchorRef,
  direction,
  children,
}: {
  anchorRef: NonNullable<KiCounterProps['anchorRef']>;
  direction: 'ltr' | 'rtl';
  children: ReactElement;
}): ReactElement {
  const anchor = useMeasuredFrame(true, undefined, anchorRef);
  const viewport = useMeasuredFrame(true);
  function reposition() {
    anchor.measure();
    viewport.measure();
  }
  useLayoutEffect(reposition);

  const trigger = anchor.frame;
  const host = viewport.frame;
  const visible =
    trigger &&
    host &&
    trigger.x < host.x + host.width &&
    trigger.x + trigger.width > host.x &&
    trigger.y < host.y + host.height &&
    trigger.y + trigger.height > host.y;
  return (
    <View
      ref={viewport.ref}
      collapsable={false}
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { direction }]}
      onLayout={reposition}
    >
      {visible && (
        <View
          style={{
            position: 'absolute',
            top: trigger.y - host.y,
            end:
              direction === 'rtl'
                ? trigger.x - host.x
                : host.x + host.width - trigger.x - trigger.width,
          }}
        >
          {children}
        </View>
      )}
    </View>
  );
}

/** Draws a decorative count or presence dot. Give its meaning to the host. */
export function KiCounter(props: KiCounterProps): ReactElement | null {
  const { anchorRef, dot, max, tone, value, testID } = resolveKiCounterProps(props);
  const { tokens, boldText, direction } = useComponentTheme('ki-counter');
  const count = dot ? undefined : formatCount(value, max);
  if (!dot && count === undefined) return null;
  const appearance =
    ['neutral', 'primary', 'success'].includes(tone) && tone !== 'danger'
      ? (`${tone}-` as const)
      : '';
  const size = tokens[dot ? 'ki-counter-dot-size' : 'ki-counter-size'];
  const zero = tokens['ki-layout-spacing-zero'];
  const padding = dot ? undefined : tokens['ki-counter-padding-inline'];
  const radius = tokens['ki-counter-radius'];
  const separator = separatorPaint(
    zero,
    radius,
    tokens['ki-counter-ring-width'],
    tokens['ki-counter-ring'],
  );

  const counter = (
    <View
      testID={testID}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      focusable={false}
      pointerEvents="none"
      style={{
        alignSelf: 'flex-start',
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: size,
        minHeight: size,
        paddingStart: padding,
        paddingEnd: padding,
        borderRadius: radius,
        backgroundColor: tokens[`ki-counter-${appearance}bg`],
        boxShadow: separator.boxShadow,
      }}
    >
      {separator.border && <View pointerEvents="none" style={separator.border} />}
      {count !== undefined && (
        <Text
          allowFontScaling
          numberOfLines={1}
          style={{
            color: tokens[`ki-counter-${appearance}fg`],
            fontFamily: tokens['ki-counter-font-family'],
            fontVariant: ['tabular-nums'],
            fontSize: tokens['ki-counter-font-size'],
            fontWeight: boldText
              ? tokens['ki-typography-weight-body-bold']
              : tokens['ki-counter-font-weight'],
          }}
        >
          {count}
        </Text>
      )}
    </View>
  );
  return anchorRef ? (
    <CounterAnchor {...{ anchorRef, direction }}>{counter}</CounterAnchor>
  ) : (
    counter
  );
}
