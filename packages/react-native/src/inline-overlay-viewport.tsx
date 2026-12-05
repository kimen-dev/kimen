import type { Ref } from 'react';
import { View } from 'react-native';

import type { Frame } from './overlay-anchor.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { OverlaySafeArea } from './overlay-safe-area.js';

export function InlineOverlayViewport({
  anchor,
  window,
  direction,
  viewportRef,
  onLayout,
}: {
  anchor: Frame;
  window: Pick<Frame, 'width' | 'height'>;
  direction: 'ltr' | 'rtl';
  viewportRef: Ref<OverlayFocusTarget>;
  onLayout: () => void;
}) {
  return (
    <OverlaySafeArea
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        position: 'absolute',
        start: direction === 'rtl' ? anchor.x + anchor.width - window.width : -anchor.x,
        top: -anchor.y,
        width: window.width,
        height: window.height,
      }}
    >
      <View
        ref={viewportRef}
        onLayout={onLayout}
        collapsable={false}
        testID="kimen-inline-overlay-viewport"
        style={{ flex: 1 }}
      />
    </OverlaySafeArea>
  );
}
