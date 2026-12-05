import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Animated, View } from 'react-native';
import type { ViewProps } from 'react-native';

import { useThemeContext } from './theme-context.js';

const fixedHeaderFraction = 0.4;

interface DialogScrollBodyProps {
  fullscreen?: boolean;
  backgroundColor: string;
  header: (onLayout: ViewProps['onLayout']) => ReactNode;
  children: ReactNode;
}

/** Keep fullscreen actions in view unless the measured header crowds the body. */
export function DialogScrollBody({
  fullscreen = true,
  backgroundColor,
  header,
  children,
}: DialogScrollBodyProps) {
  const { tokens } = useThemeContext().value;
  const [viewportHeight, setViewportHeight] = useState<number>();
  const [headerHeight, setHeaderHeight] = useState(0);
  const scrollOffset = useRef(new Animated.Value(0)).current;
  const pinnedOffset = scrollOffset.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
    extrapolateLeft: 'clamp',
  });
  const scrollHeader =
    fullscreen &&
    viewportHeight !== undefined &&
    headerHeight > fixedHeaderFraction * viewportHeight;
  const renderedHeader = header(
    fullscreen
      ? ({ nativeEvent }) => {
          setHeaderHeight(nativeEvent.layout.height);
        }
      : undefined,
  );
  return (
    <View
      onLayout={
        fullscreen
          ? ({ nativeEvent }) => {
              setViewportHeight(nativeEvent.layout.height);
            }
          : undefined
      }
      style={{ flex: fullscreen ? 1 : undefined, flexShrink: 1 }}
    >
      <Animated.ScrollView
        keyboardShouldPersistTaps="handled"
        removeClippedSubviews={false}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollOffset } } }], {
          useNativeDriver: true,
        })}
        scrollEventThrottle={16}
        style={{ flexGrow: fullscreen ? 1 : 0, flexShrink: 1 }}
      >
        {/* Keep the native heading and actions mounted when the pin changes. */}
        <Animated.View
          style={{
            backgroundColor,
            zIndex: Number(!scrollHeader),
            transform: scrollHeader ? undefined : [{ translateY: pinnedOffset }],
          }}
        >
          {renderedHeader}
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
    </View>
  );
}
