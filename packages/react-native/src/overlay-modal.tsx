import { isOutsideRect } from '#kimen-shared/ki-dialog-backdrop';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode, Ref, RefObject } from 'react';
import { Modal, Platform, Pressable, View } from 'react-native';
import type { GestureResponderEvent, ModalProps } from 'react-native';

import type { OverlayFocusTarget, OverlayOpenerRef } from './overlay-focus.js';
import { useSingleOverlayFocus } from './overlay-single-focus.js';
import { estimateAndroidInsets, useOverlayInsets } from './overlay-insets.js';
import { OverlaySafeArea } from './overlay-safe-area.js';
import { useThemeContext } from './theme-context.js';

// UIKit intersects the modal's mask with the application's supported orientations.
const iosOrientations = ['portrait', 'portrait-upside-down', 'landscape'] as const;

export interface OverlayModalProps {
  present: boolean;
  presentation?: Pick<ModalProps, 'supportedOrientations'>;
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

/** Present once on a native window. Reopened overlays with distinct decisions use KeyedOverlayModal. */
export function OverlayModal({
  present,
  moveFocus = true,
  focusReady = true,
  ...props
}: OverlayModalProps) {
  const focus = useSingleOverlayFocus({ ...props, present, moveFocus, ready: focusReady });
  return (
    <OverlayModalWindow
      {...props}
      visible={present}
      entry={focus.target}
      onShow={focus.onShow}
      onDismiss={focus.onDismiss}
    />
  );
}

interface ModalWindowProps extends Partial<OverlayModalProps> {
  visible: boolean;
  entry: OverlayOpenerRef;
  onDismiss: () => void;
}

export function OverlayModalWindow({
  visible,
  presentation,
  entry,
  onShow,
  onDismiss,
  onEscape,
  onScrim,
  interactive = true,
  scrim = true,
  label,
  children,
}: ModalWindowProps) {
  const { direction, tokens } = useThemeContext().value;
  const { insets, estimated, window } = useOverlayInsets();
  // Changing either prop recreates the native dialog on fitted Android hosts.
  const [translucent] = useState(() => Platform.OS === 'android' && insets !== undefined);
  const needsEstimate = translucent && !insets;
  // Fitted modals already receive system clearance in their own window.
  const modalInsets =
    Platform.OS === 'android' && !translucent
      ? null
      : needsEstimate
        ? estimateAndroidInsets(window)
        : insets;
  useEffect(() => {
    if (__DEV__ && visible && (estimated || needsEstimate)) {
      console.warn(
        '[Kimen] Android edge-to-edge modal is using estimated system-bar padding. Pass the full safeAreaInsets snapshot to KimenThemeProvider for exact display cutout bounds.',
      );
    }
  }, [estimated, needsEstimate, visible]);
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
      visible={visible}
      transparent
      statusBarTranslucent={translucent}
      navigationBarTranslucent={translucent}
      animationType="none"
      presentationStyle="overFullScreen"
      supportedOrientations={
        presentation?.supportedOrientations ?? (Platform.OS === 'ios' ? iosOrientations : undefined)
      }
      allowSwipeDismissal={false}
      onShow={onShow}
      onDismiss={onDismiss}
      onRequestClose={onEscape}
    >
      {children && (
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
          <OverlaySafeArea insets={modalInsets} pointerEvents="box-none" style={{ flex: 1 }}>
            {children(entry, panel)}
          </OverlaySafeArea>
        </View>
      )}
    </Modal>
  );
}
