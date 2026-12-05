import { isOutsideRect } from '#kimen-shared/ki-dialog-backdrop';
import { useEffect, useRef } from 'react';
import type { ReactNode, Ref, RefObject } from 'react';
import {
  DeviceInfo,
  Dimensions,
  Modal,
  Platform,
  Pressable,
  View,
  useWindowDimensions,
} from 'react-native';
import type { GestureResponderEvent } from 'react-native';

import type { OverlayFocusTarget, OverlayOpenerRef } from './overlay-focus.js';
import { useOverlayFocus } from './overlay-focus.js';
import { OverlaySafeArea } from './overlay-safe-area.js';
import { useThemeContext } from './theme-context.js';

// UIKit intersects the modal's mask with the application's supported orientations.
const iosOrientations = ['portrait', 'portrait-upside-down', 'landscape'] as const;

interface OverlayModalProps {
  present: boolean;
  interactive?: boolean;
  onEscape: () => void;
  onScrim?: (() => void) | undefined;
  scrim?: boolean;
  moveFocus?: boolean;
  focusReady?: boolean;
  label?: string | undefined;
  openerRef?: OverlayOpenerRef | undefined;
  onShow?: (() => void) | undefined;
  onClosed?: (() => void) | undefined;
  onDismissed?: (() => void) | undefined;
  initialFocus?: (() => void) | undefined;
  restoreFocus?: (() => void) | undefined;
  children: (
    entry: RefObject<OverlayFocusTarget | null>,
    panel: Ref<OverlayFocusTarget>,
  ) => ReactNode;
}

/** Present on an OS modal window, with the scrim and safe content as siblings. */
export function OverlayModal({
  present,
  interactive = true,
  onEscape,
  onScrim,
  scrim = true,
  moveFocus = true,
  focusReady = true,
  label,
  children,
  ...focusOptions
}: OverlayModalProps) {
  const {
    value: { direction, tokens },
    safeAreaInsets,
  } = useThemeContext();
  const { height } = useWindowDimensions();
  // DeviceInfo exposes Android's edge-to-edge flag alongside display metrics.
  const translucent =
    Platform.OS === 'android' &&
    (safeAreaInsets !== undefined || DeviceInfo.getConstants().isEdgeToEdge === true);
  const missingInsets = translucent && safeAreaInsets === undefined;
  const paddingBottom = missingInsets
    ? Math.max(tokens['ki-layout-spacing-14xl'], Dimensions.get('screen').height - height)
    : undefined;
  useEffect(() => {
    if (__DEV__ && present && missingInsets) {
      console.warn(
        '[Kimen] Android edge-to-edge modal is using fallback padding. Pass safeAreaInsets to KimenThemeProvider for the full window.',
      );
    }
  }, [missingInsets, present]);
  const focus = useOverlayFocus({
    present,
    moveFocus,
    ready: focusReady,
    ...focusOptions,
  });
  const root = useRef<OverlayFocusTarget>(null);
  const panel = useRef<OverlayFocusTarget>(null);
  const zero = tokens['ki-layout-spacing-zero'];

  function dismissFromScrim(event: GestureResponderEvent) {
    if (!onScrim) return;
    const surface = root.current;
    const content = panel.current;
    if (!surface || !content) return;
    const { locationX, locationY } = event.nativeEvent;
    content.measureLayout(surface, (left, top, width, height) => {
      if (panel.current !== content) return;
      if (
        isOutsideRect(locationX, locationY, {
          left,
          top,
          right: left + width,
          bottom: top + height,
        })
      ) {
        onScrim();
      }
    });
  }

  return (
    <Modal
      visible={present}
      transparent
      statusBarTranslucent={translucent}
      navigationBarTranslucent={translucent}
      animationType="none"
      presentationStyle="overFullScreen"
      supportedOrientations={Platform.OS === 'ios' ? iosOrientations : undefined}
      allowSwipeDismissal={false}
      onShow={focus.onShow}
      onDismiss={focus.onDismiss}
      onRequestClose={onEscape}
    >
      <View
        ref={root}
        collapsable={false}
        accessibilityViewIsModal
        accessibilityLabel={label}
        pointerEvents={interactive ? undefined : 'none'}
        accessibilityElementsHidden={!interactive}
        importantForAccessibility={interactive ? 'yes' : 'no-hide-descendants'}
        onAccessibilityEscape={onEscape}
        style={{
          flex: 1,
          direction,
          backgroundColor: scrim ? tokens['ki-overlay-med-em'] : undefined,
        }}
      >
        {onScrim && (
          <Pressable
            testID="kimen-overlay-scrim"
            accessible={false}
            focusable={false}
            importantForAccessibility="no-hide-descendants"
            onPress={dismissFromScrim}
            style={{ position: 'absolute', top: zero, bottom: zero, start: zero, end: zero }}
          />
        )}
        <OverlaySafeArea pointerEvents="box-none" style={{ flex: 1, paddingBottom }}>
          {children(focus.target, panel)}
        </OverlaySafeArea>
      </View>
    </Modal>
  );
}
