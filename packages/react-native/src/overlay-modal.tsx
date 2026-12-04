import { isOutsideRect } from '#kimen-shared/ki-dialog-backdrop';
import { useRef } from 'react';
import type { ReactNode, Ref, RefObject } from 'react';
import { Modal, Platform, Pressable, View } from 'react-native';
import type { GestureResponderEvent } from 'react-native';

import type {
  OverlayFocusRestoration,
  OverlayFocusTarget,
  OverlayOpenerRef,
} from './overlay-focus.js';
import { useOverlayFocus } from './overlay-focus.js';
import { OverlaySafeArea } from './overlay-safe-area.js';
import { useThemeContext } from './theme-context.js';

interface OverlayModalProps {
  present: boolean;
  presentationId?: number;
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
  restoration?: OverlayFocusRestoration | undefined;
  children: (
    entry: RefObject<OverlayFocusTarget | null>,
    panel: Ref<OverlayFocusTarget>,
  ) => ReactNode;
}

/** Present on an OS modal window, with the scrim and safe content as siblings. */
export function OverlayModal({
  present,
  presentationId,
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
  // Pair host insets with a full-window modal so fitted Android windows are never inset twice.
  const translucent = Platform.OS === 'android' && safeAreaInsets !== undefined;
  const focus = useOverlayFocus({
    present,
    ...(presentationId !== undefined && { presentationId }),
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

  const ids =
    presentationId !== undefined && focus.retained.includes(presentationId)
      ? focus.retained
      : [...focus.retained, presentationId];
  return ids.map((id) => {
    const current = id === presentationId;
    return (
      <Modal
        key={id ?? 'overlay'}
        visible={current && present}
        transparent
        statusBarTranslucent={translucent}
        navigationBarTranslucent={translucent}
        animationType="none"
        presentationStyle="overFullScreen"
        allowSwipeDismissal={false}
        onShow={current ? focus.onShow : undefined}
        onDismiss={() => {
          focus.dismiss(id);
        }}
        onRequestClose={current ? onEscape : undefined}
      >
        {current && (present || presentationId === undefined) && (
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
            <OverlaySafeArea pointerEvents="box-none" style={{ flex: 1 }}>
              {children(focus.target, panel)}
            </OverlaySafeArea>
          </View>
        )}
      </Modal>
    );
  });
}
