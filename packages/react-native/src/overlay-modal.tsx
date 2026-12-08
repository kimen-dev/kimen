import { isOutsideRect } from '#kimen-shared/ki-dialog-backdrop';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { ReactNode, Ref, RefObject } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import type { GestureResponderEvent, ModalProps } from 'react-native';

import { OverlayEscape, useOverlayEscape } from './overlay-escape.js';
import type { OverlayFocusTarget, OverlayOpenerRef } from './overlay-focus.js';
import { useSingleOverlayFocus } from './overlay-single-focus.js';
import { estimateAndroidInsets, useOverlayInsets } from './overlay-insets.js';
import { NativeInsetProbe, noInsets } from './overlay-layer-insets.js';
import type { OverlayEdges } from './overlay-layer-insets.js';
import { OverlaySafeArea } from './overlay-safe-area.js';
import { Theme, useThemeContext } from './theme-context.js';
import type { NativeSafeAreaInsets } from './theme-context.js';

// UIKit intersects the modal's mask with the application's supported orientations.
const iosOrientations = ['portrait', 'portrait-upside-down', 'landscape'] as const;

export interface OverlayModalProps {
  present: boolean;
  /** Identifier for UI automation, set on the overlay's outermost view. */
  testID?: string | undefined;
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
  portal?: ((content: ReactNode) => ReactNode) | undefined;
  /** Which safe-area edges the layer pads; see OverlayEdges. Defaults to all. */
  edges?: OverlayEdges | undefined;
  children: (
    entry: RefObject<OverlayFocusTarget | null>,
    panel: Ref<OverlayFocusTarget>,
    insets: NativeSafeAreaInsets,
  ) => ReactNode;
}

function MountedOverlay({
  onMount,
  children,
}: {
  onMount?: (() => void) | undefined;
  children: ReactNode;
}) {
  const notifyMounted = useEffectEvent(() => onMount?.());
  useEffect(() => {
    notifyMounted();
  }, []);
  return children;
}

/** Present once on a native window. Reopened overlays with distinct decisions use KeyedOverlayModal. */
export function OverlayModal({
  present,
  moveFocus = true,
  focusReady = true,
  ...props
}: OverlayModalProps) {
  const focus = useSingleOverlayFocus({
    ...props,
    present,
    moveFocus,
    nativeModal: !props.portal,
    ready: focusReady,
  });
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
  translucent?: boolean | undefined;
}

export function useModalTranslucency() {
  const { insets } = useOverlayInsets();
  // Changing either prop recreates the native dialog on fitted Android hosts.
  const [translucent] = useState(() => Platform.OS === 'android' && insets !== undefined);
  return translucent;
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
  portal,
  translucent: configuredTranslucency,
  children,
  testID,
  edges: requestedEdges = 'all',
}: ModalWindowProps) {
  const theme = useThemeContext();
  const { direction, tokens } = theme.value;
  const { insets, estimated, window } = useOverlayInsets();
  const [initialTranslucency] = useState(() => Platform.OS === 'android' && insets !== undefined);
  const translucent = configuredTranslucency ?? initialTranslucency;
  const needsEstimate = translucent && !insets;
  // Fitted modals already receive system clearance in their own window.
  const modalInsets =
    Platform.OS === 'android' && !translucent
      ? null
      : needsEstimate
        ? estimateAndroidInsets(window)
        : insets;
  const provided = portal ? insets : modalInsets;
  // UIKit gives a portal no measurable window, so it keeps the native safe area.
  const edges = portal && !provided && Platform.OS === 'ios' ? 'all' : requestedEdges;
  const measureNative = edges !== 'all' && !provided && Platform.OS === 'ios';
  const [nativeInsets, setNativeInsets] = useState<NativeSafeAreaInsets>();
  const layerInsets = provided ?? (measureNative ? nativeInsets : undefined) ?? noInsets;
  useEffect(() => {
    if (__DEV__ && visible && (estimated || needsEstimate)) {
      console.warn(
        '[Kimen] Android edge-to-edge modal is using estimated system-bar padding. Pass the full safeAreaInsets snapshot to KimenThemeProvider for exact display cutout bounds.',
      );
    }
  }, [estimated, needsEstimate, visible]);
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
      onEscape?.();
    }
  }
  useOverlayEscape(Boolean(portal && visible && interactive), dismissFromEscape);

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
      testID={testID}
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
        // The web dialog's backdrop: it darkens the page in both schemes.
        backgroundColor: scrim ? tokens['ki-overlay-high-em'] : undefined,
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
      {edges === 'all' ? (
        <OverlaySafeArea insets={provided} pointerEvents="box-none" style={{ flex: 1 }}>
          <OverlayEscape.Provider value={nestedDismissals}>
            {children?.(entry, panel, layerInsets)}
          </OverlayEscape.Provider>
        </OverlaySafeArea>
      ) : (
        <>
          {measureNative && <NativeInsetProbe direction={direction} onInsets={setNativeInsets} />}
          <View
            pointerEvents="box-none"
            style={{
              flex: 1,
              paddingTop: edges === 'block' ? layerInsets.top : undefined,
              paddingBottom: edges === 'block' ? layerInsets.bottom : undefined,
            }}
          >
            <OverlayEscape.Provider value={nestedDismissals}>
              {children?.(entry, panel, layerInsets)}
            </OverlayEscape.Provider>
          </View>
        </>
      )}
    </View>
  );
  if (portal) {
    return visible
      ? portal(
          <Theme.Provider value={theme}>
            <MountedOverlay onMount={onShow}>{content}</MountedOverlay>
          </Theme.Provider>,
        )
      : null;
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
      onRequestClose={dismissFromEscape}
    >
      {children && content}
    </Modal>
  );
}
