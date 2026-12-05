import { isOutsideRect } from '#kimen-shared/ki-dialog-backdrop';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { ReactNode, Ref, RefObject } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import type { GestureResponderEvent } from 'react-native';

import { OverlayEscape, useOverlayEscape } from './overlay-escape.js';
import type { OverlayFocusTarget, OverlayOpenerRef } from './overlay-focus.js';
import { useOverlayFocus } from './overlay-focus.js';
import { OverlaySafeArea } from './overlay-safe-area.js';
import { Theme, useThemeContext } from './theme-context.js';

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
  portal?: ((content: ReactNode) => ReactNode) | undefined;
  children: (
    entry: RefObject<OverlayFocusTarget | null>,
    panel: Ref<OverlayFocusTarget>,
  ) => ReactNode;
}

function MountedOverlay({ onMount, children }: { onMount: () => void; children: ReactNode }) {
  const notifyMounted = useEffectEvent(onMount);
  useEffect(() => {
    notifyMounted();
  }, []);
  return children;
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
  portal,
  children,
  ...focusOptions
}: OverlayModalProps) {
  const theme = useThemeContext();
  const {
    value: { direction, tokens },
    safeAreaInsets,
  } = theme;
  // Pair host insets with a full-window modal so fitted Android windows are never inset twice.
  const translucent = Platform.OS === 'android' && safeAreaInsets !== undefined;
  const focus = useOverlayFocus({
    present,
    moveFocus,
    nativeModal: !portal,
    ready: focusReady,
    ...focusOptions,
  });
  const root = useRef<OverlayFocusTarget>(null);
  const panel = useRef<OverlayFocusTarget>(null);
  const [nestedDismissals] = useState(() => new Set<() => void>());
  const zero = tokens['ki-layout-spacing-zero'];

  function dismissFromEscape() {
    if (!interactive) return;
    let active: (() => void) | undefined;
    for (const dismiss of nestedDismissals) active = dismiss;
    if (active) {
      nestedDismissals.delete(active);
      active();
    } else {
      onEscape();
    }
  }
  useOverlayEscape(Boolean(portal && present && interactive), dismissFromEscape);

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

  const content = (
    <View
      ref={root}
      collapsable={false}
      accessibilityViewIsModal={!portal}
      accessibilityLabel={portal ? undefined : label}
      pointerEvents={interactive ? (portal ? 'box-none' : undefined) : 'none'}
      accessibilityElementsHidden={!interactive}
      importantForAccessibility={interactive ? (portal ? 'auto' : 'yes') : 'no-hide-descendants'}
      onAccessibilityEscape={dismissFromEscape}
      style={{
        flex: 1,
        ...(portal ? StyleSheet.absoluteFill : undefined),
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
        <OverlayEscape.Provider value={nestedDismissals}>
          {children(focus.target, panel)}
        </OverlayEscape.Provider>
      </OverlaySafeArea>
    </View>
  );
  if (portal) {
    return present
      ? portal(
          <Theme.Provider value={theme}>
            <MountedOverlay onMount={focus.onShow}>{content}</MountedOverlay>
          </Theme.Provider>,
        )
      : null;
  }
  return (
    <Modal
      visible={present}
      transparent
      statusBarTranslucent={translucent}
      navigationBarTranslucent={translucent}
      animationType="none"
      presentationStyle="overFullScreen"
      allowSwipeDismissal={false}
      onShow={focus.onShow}
      onDismiss={focus.onDismiss}
      onRequestClose={dismissFromEscape}
    >
      {content}
    </Modal>
  );
}
