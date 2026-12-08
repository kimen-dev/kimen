import type { ReactNode, RefObject } from 'react';
import { Animated, ScrollView, View } from 'react-native';
import type { LayoutChangeEvent, ViewStyle } from 'react-native';

import { OverlayAction } from './overlay-content.js';
import type { OverlayFocusTarget, OverlayOpenerRef } from './overlay-focus.js';
import { OverlayModal } from './overlay-modal.js';
import { EdgeLayer } from './overlay-layer-insets.js';

interface AnchoredPopoverModalProps {
  testID?: string | undefined;
  present: boolean;
  usablePosition: boolean;
  close: () => void;
  closeLabel: string;
  label?: string | undefined;
  opener: OverlayOpenerRef;
  closeRef?: OverlayOpenerRef;
  portal?: ((content: ReactNode) => ReactNode) | undefined;
  initialFocus?: (() => void) | undefined;
  onClosed?: (() => void) | undefined;
  onDismissed?: (() => void) | undefined;
  viewport: {
    ref: RefObject<OverlayFocusTarget | null>;
    measure: () => void;
  };
  onLayout: (event: LayoutChangeEvent) => void;
  surfaceStyle: Animated.WithAnimatedValue<ViewStyle>;
  paddingHorizontal: number;
  paddingVertical: number;
  ink: string;
  arrow?: ReactNode;
  children: ReactNode;
}

export function AnchoredPopoverModal({
  present,
  usablePosition,
  close,
  closeLabel,
  label,
  opener,
  closeRef,
  portal,
  initialFocus,
  onClosed,
  onDismissed,
  viewport,
  onLayout,
  surfaceStyle,
  paddingHorizontal,
  paddingVertical,
  ink,
  arrow,
  children,
  testID,
}: AnchoredPopoverModalProps) {
  return (
    <OverlayModal
      // The popover lines up with its trigger in window coordinates.
      layer={EdgeLayer}
      present={present}
      scrim={false}
      onScrim={close}
      onEscape={close}
      label={label}
      initialFocus={initialFocus}
      openerRef={opener}
      portal={portal}
      focusReady={usablePosition}
      onClosed={onClosed}
      onDismissed={onDismissed}
    >
      {(entry, surface, insets) => (
        // The window layer leaves the top and bottom insets to the popover.
        <View
          pointerEvents="box-none"
          style={{ flex: 1, paddingTop: insets?.top, paddingBottom: insets?.bottom }}
        >
          <View
            ref={viewport.ref}
            onLayout={viewport.measure}
            collapsable={false}
            pointerEvents="box-none"
            style={{ flex: 1 }}
          >
            <Animated.View
              ref={surface}
              testID={testID}
              collapsable={false}
              onLayout={onLayout}
              pointerEvents={usablePosition ? 'auto' : 'none'}
              accessibilityElementsHidden={!usablePosition}
              importantForAccessibility={usablePosition ? 'auto' : 'no-hide-descendants'}
              style={surfaceStyle}
            >
              {arrow}
              <ScrollView
                contentContainerStyle={{ paddingHorizontal, paddingVertical }}
                keyboardShouldPersistTaps="handled"
                style={{ flexShrink: 1 }}
              >
                <View role="dialog" accessibilityLabel={label}>
                  {children}
                </View>
              </ScrollView>
              <View style={{ alignSelf: 'flex-end', paddingHorizontal }}>
                <OverlayAction
                  controlRef={closeRef ?? entry}
                  label={closeLabel}
                  color={ink}
                  onPress={close}
                />
              </View>
            </Animated.View>
          </View>
        </View>
      )}
    </OverlayModal>
  );
}
