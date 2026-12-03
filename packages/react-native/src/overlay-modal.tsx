import { isOutsideRect } from '#kimen-shared/ki-dialog-backdrop';
import { useLayoutEffect, useRef } from 'react';
import type { ReactNode, Ref, RefObject } from 'react';
import { Modal, Pressable, View } from 'react-native';
import type { GestureResponderEvent } from 'react-native';

import type { OverlayInteractionProps } from './overlay-closing.js';
import { overlayInteractionProps } from './overlay-closing.js';
import type { OverlayFocusTarget, OverlayOpenerRef } from './overlay-focus.js';
import { useOverlayFocus } from './overlay-focus.js';
import { OverlaySafeArea } from './overlay-safe-area.js';
import { useThemeContext } from './theme-context.js';

interface OverlayModalProps {
  present: boolean;
  interaction?: OverlayInteractionProps | undefined;
  interactive?: boolean;
  onEscape: () => void;
  onScrim?: (() => void) | undefined;
  scrim?: boolean;
  scrimColor?: string | undefined;
  moveFocus?: boolean;
  focusReady?: boolean;
  label?: string | undefined;
  openerRef?: OverlayOpenerRef | undefined;
  onClosed?: (() => void) | undefined;
  onPresentationChange?: ((presented: boolean) => void) | undefined;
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
  interaction,
  interactive = true,
  onEscape,
  onScrim,
  scrim = true,
  scrimColor,
  moveFocus = true,
  focusReady = true,
  label,
  openerRef,
  onClosed,
  onPresentationChange,
  initialFocus,
  restoreFocus,
  children,
}: OverlayModalProps) {
  const { direction, tokens } = useThemeContext().value;
  const focus = useOverlayFocus({
    present,
    moveFocus,
    ready: focusReady,
    openerRef,
    initialFocus,
    restoreFocus,
    onClosed,
  });
  const root = useRef<OverlayFocusTarget>(null);
  const panel = useRef<OverlayFocusTarget>(null);
  const zero = tokens['ki-layout-spacing-zero'];
  useLayoutEffect(() => {
    if (!present) onPresentationChange?.(false);
  }, [onPresentationChange, present]);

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
      animationType="none"
      presentationStyle="overFullScreen"
      allowSwipeDismissal={false}
      onShow={() => {
        focus.onShow();
        if (present) onPresentationChange?.(true);
      }}
      onDismiss={focus.onDismiss}
      onRequestClose={onEscape}
    >
      <View
        ref={root}
        collapsable={false}
        accessibilityViewIsModal
        accessibilityLabel={label}
        importantForAccessibility="yes"
        onAccessibilityEscape={onEscape}
        {...(interactive ? interaction : overlayInteractionProps(false))}
        style={{
          flex: 1,
          direction,
          backgroundColor: scrim ? (scrimColor ?? tokens['ki-overlay-med-em']) : undefined,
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
        <OverlaySafeArea pointerEvents="box-none" style={{ flex: 1 }}>
          {children(focus.target, panel)}
        </OverlaySafeArea>
      </View>
    </Modal>
  );
}
