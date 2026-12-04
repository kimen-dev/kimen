import { useState } from 'react';
import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import type { ViewProps } from 'react-native';

import { useThemeContext } from './theme-context.js';

const fixedHeaderFraction = 0.4;

interface DialogScrollBodyProps {
  fullscreen?: boolean;
  header: (onLayout: ViewProps['onLayout']) => ReactNode;
  children: ReactNode;
}

/** Keep fullscreen actions in view unless the measured header crowds the body. */
export function DialogScrollBody({ fullscreen = true, header, children }: DialogScrollBodyProps) {
  const { tokens } = useThemeContext().value;
  const [viewportHeight, setViewportHeight] = useState<number>();
  const [headerHeight, setHeaderHeight] = useState(0);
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
      {!scrollHeader && renderedHeader}
      <ScrollView
        keyboardShouldPersistTaps="handled"
        style={{ flexGrow: fullscreen ? 1 : 0, flexShrink: 1 }}
      >
        {scrollHeader && renderedHeader}
        <View
          style={{
            paddingHorizontal: tokens['ki-dialog-body-padding-inline'],
            paddingTop: tokens['ki-dialog-body-padding-block-start'],
            paddingBottom: tokens['ki-dialog-body-padding-block-end'],
          }}
        >
          {children}
        </View>
      </ScrollView>
    </View>
  );
}
