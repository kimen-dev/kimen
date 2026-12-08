import { useState } from 'react';
import type { ReactNode } from 'react';
import { Animated, View } from 'react-native';
import type { ViewProps } from 'react-native';

import { useThemeContext } from './theme-context.js';

const fixedHeaderFraction = 0.4;

interface DialogScrollBodyProps {
  fullscreen?: boolean;
  backgroundColor: string;
  /** Inner corner radius of a rounded surface, so the header does not square it. */
  radius?: number | undefined;
  header: (onLayout: ViewProps['onLayout']) => ReactNode;
  children: ReactNode;
  afterScroll?: (scrollingHeader: Animated.Value | undefined) => ReactNode;
}

/** Keep fullscreen actions in view unless the measured header crowds the body. */
export function DialogScrollBody({
  fullscreen = true,
  backgroundColor,
  radius,
  header,
  children,
  afterScroll,
}: DialogScrollBodyProps) {
  const { tokens } = useThemeContext().value;
  const [viewportHeight, setViewportHeight] = useState(Infinity);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [scrollOffset] = useState(() => new Animated.Value(0));
  const pinnedOffset = scrollOffset.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
    extrapolateLeft: 'clamp',
  });
  const scrollHeader = fullscreen && headerHeight > fixedHeaderFraction * viewportHeight;
  return (
    <>
      <Animated.ScrollView
        keyboardShouldPersistTaps="handled"
        removeClippedSubviews={false}
        onLayout={({ nativeEvent }) => {
          setViewportHeight(nativeEvent.layout.height);
        }}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollOffset } } }], {
          useNativeDriver: true,
        })}
        scrollEventThrottle={16}
        style={fullscreen ? { flex: 1 } : { flexGrow: 0, flexShrink: 1 }}
      >
        {/* The heading and actions stay mounted when the pin changes. */}
        <Animated.View
          style={{
            backgroundColor,
            borderTopStartRadius: radius,
            borderTopEndRadius: radius,
            zIndex: Number(!scrollHeader),
            transform: scrollHeader ? undefined : [{ translateY: pinnedOffset }],
          }}
        >
          {header(({ nativeEvent }) => {
            setHeaderHeight(nativeEvent.layout.height);
          })}
        </Animated.View>
        <View
          style={{
            paddingHorizontal: tokens['ki-dialog-body-padding-inline'],
            paddingTop: tokens['ki-dialog-body-padding-block-start'],
            paddingBottom: tokens['ki-dialog-body-padding-block-end'],
          }}
        >
          {children}
        </View>
      </Animated.ScrollView>
      {afterScroll?.(scrollHeader ? scrollOffset : undefined)}
    </>
  );
}
