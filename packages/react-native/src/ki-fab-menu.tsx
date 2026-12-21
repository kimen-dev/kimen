import '#kimen-glyph/plus';
import '#kimen-glyph/x';
import { FAB_MENU_MAX_ACTIONS, FAB_MENU_MIN_ACTIONS } from '#kimen-shared/ki-fab-menu-actions';
import { Children, isValidElement, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import type { LayoutChangeEvent } from 'react-native';

import { FabControl, FabPosition } from './fab-control.js';
import { ActionFocusOrder, useDirectionalFocus } from './directional-focus.js';
import { FabMenuEntry, FabMenuSelection } from './fab-menu-selection.js';
import { surfaceOutlineInk } from './form-contrast.js';
import type { KiFabMenuProps, KiFabMenuSelectDetail } from './generated/ki-fab-menu.js';
import { resolveKiFabMenuProps } from './generated/ki-fab-menu.js';
import { KiFabMenuItem } from './ki-fab-menu-item.js';
import type { KiFabMenuItemProps } from './ki-fab-menu-item.js';
import { useMeasuredFrame, usePanelLayout } from './overlay-anchor.js';
import { OverlayClosing, useOverlayClosing } from './overlay-closing.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { focusOverlayTarget } from './overlay-focus.js';
import { OverlayModal } from './overlay-modal.js';
import { useOverlayMotion } from './overlay-motion.js';
import { useOverlayValue } from './overlay-value.js';
import { useLocalizer } from './locale-text.js';
import { Theme, useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiFabMenuProps, KiFabMenuSelectDetail } from './generated/ki-fab-menu.js';

export function KiFabMenu(props: KiFabMenuProps) {
  const {
    bottomInset,
    children,
    closeLabel,
    iconName,
    label,
    onKiClose,
    onKiOpen,
    onKiSelect,
    open: requested,
    portal,
    position,
    provided,
    scrim,
    variant,
    testID,
  } = resolveKiFabMenuProps(props);
  const text = useLocalizer('ki-fab-menu');
  const { direction, reducedMotion, tokens } = useComponentTheme('ki-fab-menu', 'ki-fab');
  const theme = useThemeContext();
  const scrimColor = tokens['ki-fab-menu-scrim-bg'];
  const modalTheme = useMemo(
    () => ({
      ...theme,
      value: {
        ...theme.value,
        tokens: { ...theme.value.tokens, 'ki-overlay-high-em': scrimColor },
      },
    }),
    [theme, scrimColor],
  );
  const [visible, setOpen] = useOverlayValue(requested, provided.open);
  const [selection, setSelection] = useState<KiFabMenuSelectDetail>();
  const actions = Children.toArray(children)
    .filter(
      (child): child is ReactElement<KiFabMenuItemProps> =>
        isValidElement(child) && child.type === KiFabMenuItem,
    )
    .slice(0, FAB_MENU_MAX_ACTIONS);
  const available = actions.length >= FAB_MENU_MIN_ACTIONS;
  const open = visible && available;
  const { present, opacity } = useOverlayMotion(
    open,
    reducedMotion,
    tokens['ki-motion-duration-fast'],
    tokens['ki-motion-easing-standard'],
  );
  const [presented, setPresented] = useState(false);
  const { ref: openerRef, frame: opener, measure: measureOpener } = useMeasuredFrame(present);
  const { ref: stackRef, frame: viewport, measure: measureViewport } = useMeasuredFrame(present);
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [stackLayout, setStackLayout] = useState<{
    width: number;
    height: number;
    windowWidth: number;
    windowHeight: number;
  }>();
  const { panel, onLayout: measurePanel } = usePanelLayout(present);
  const measureStack = () => {
    measureOpener();
    measureViewport();
  };
  const onStackLayout = ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
    setStackLayout({ width: layout.width, height: layout.height, windowWidth, windowHeight });
    measureStack();
  };
  const [restoreOnClose, setRestoreOnClose] = useState(!open || !portal);
  const opening = useRef(!open);
  const requestedEntry = useRef(false);
  const wasOpen = useRef(open);
  const delayedEntry = useRef(visible && !available);
  const closeRef = useRef<OverlayFocusTarget>(null);
  const firstAction = useRef<OverlayFocusTarget>(null);
  const focusOrder = useDirectionalFocus();
  const closing = useOverlayClosing(open);
  const zero = tokens['ki-layout-spacing-zero'];
  const offset = tokens['ki-fab-offset'];
  const ios = Platform.OS === 'ios';
  const inset = Math.max(zero, bottomInset ?? zero);
  // The modal and window can report a resize in either order. The modal's own
  // size drives placement, bounded by the new window during a pending shrink.
  const width = Math.min(
    stackLayout?.width ?? viewport?.width ?? windowWidth,
    windowWidth < (stackLayout?.windowWidth ?? windowWidth) ? windowWidth : Infinity,
  );
  const height = Math.min(
    stackLayout?.height ?? viewport?.height ?? windowHeight,
    windowHeight < (stackLayout?.windowHeight ?? windowHeight) ? windowHeight : Infinity,
  );
  const anchored = opener !== undefined && viewport !== undefined;
  const end = anchored
    ? direction === 'rtl'
      ? opener.x - viewport.x
      : viewport.x + width - opener.x - opener.width
    : offset;
  const closeEnd = anchored ? Math.max(zero, Math.min(end, width - opener.width)) : zero;
  // Keep the action list at its natural width. Shift it back inside the viewport if it would clip.
  const panelEnd =
    anchored && panel ? Math.min(closeEnd, Math.max(zero, width - panel.width)) : zero;
  const actionPadding = tokens['ki-layout-spacing-md'];
  const top = anchored ? opener.y - viewport.y : zero;
  const bottom = anchored ? height - top - opener.height : inset;
  const roomBelow = bottom - inset;
  // If neither side fits a touch target, let the stack use the usable viewport.
  const anchorVertically =
    anchored && Math.max(top, roomBelow) >= tokens['ki-layout-touch-target'] + 2 * actionPadding;
  const opensBelow = anchorVertically && roomBelow > top;
  const paddingBottom =
    anchored && anchorVertically && !opensBelow
      ? Math.min(Math.max(inset, bottom), Math.max(zero, height - opener.height))
      : inset;
  // Decorations grow into spare space. Only the scrollport shrinks when actions need room.
  const spacing = { flexBasis: zero, flexGrow: 1 };

  function close() {
    if (closing.current) return;
    closing.current = true;
    setOpen(false);
  }

  useLayoutEffect(() => {
    if (!present) {
      setPresented(false);
      setStackLayout(undefined);
    }
  }, [present]);

  useLayoutEffect(() => {
    if (!visible) delayedEntry.current = false;
    else if (!available && wasOpen.current) setOpen(false);
    else if (!available) delayedEntry.current = true;
  }, [available, setOpen, visible]);

  useLayoutEffect(() => {
    const previous = wasOpen.current;
    wasOpen.current = open;
    // Pending entries report availability. Loaded openings report after the
    // first-action focus request from the presented surface.
    if (open && !previous && delayedEntry.current) onKiOpen?.();
  }, [open, onKiOpen]);

  useLayoutEffect(() => {
    if (selection) {
      setSelection(undefined);
      onKiSelect?.(selection);
    }
  }, [onKiSelect, selection]);

  useLayoutEffect(() => {
    // A logical opening can reuse the native modal while its exit animation is running.
    if (!open) {
      opening.current = true;
      requestedEntry.current = false;
      setRestoreOnClose(true);
      return;
    }
    if (!presented || requestedEntry.current) return;
    requestedEntry.current = true;
    if (opening.current || delayedEntry.current || !portal) {
      focusOverlayTarget(
        opening.current || delayedEntry.current
          ? (firstAction.current ?? closeRef.current)
          : closeRef.current,
      );
    }
    if (opening.current && !delayedEntry.current) onKiOpen?.();
  }, [open, presented, onKiOpen, portal]);

  return (
    <Theme.Provider value={modalTheme}>
      <FabPosition position={position} bottomInset={bottomInset}>
        <View
          onLayout={measureOpener}
          pointerEvents={present ? 'none' : undefined}
          importantForAccessibility={present ? 'no-hide-descendants' : undefined}
          accessibilityElementsHidden={present}
          style={{ alignSelf: 'flex-start', opacity: present ? zero : undefined }}
        >
          <FabControl
            testID={testID}
            controlRef={openerRef}
            label={label}
            iconName={iconName}
            size="md"
            variant={variant}
            paintOverride={
              variant === 'secondary'
                ? {
                    fill: tokens['ki-fab-menu-trigger-bg'],
                    ink: tokens['ki-fab-menu-trigger-fg'],
                    hoverFill: tokens['ki-fab-menu-trigger-hover-bg'],
                    hoverOverlay: tokens['ki-fab-menu-trigger-hover-overlay'],
                    pressedFill: tokens['ki-fab-menu-trigger-active-bg'],
                    pressedOverlay: tokens['ki-fab-menu-trigger-active-overlay'],
                  }
                : undefined
            }
            expanded={false}
            disabled={present || !available}
            onActivate={() => {
              setOpen(true);
            }}
          />
        </View>
      </FabPosition>
      <OverlayModal
        present={present}
        interactive={open}
        focusReady={open}
        moveFocus={restoreOnClose}
        portal={portal}
        label={label}
        openerRef={openerRef}
        presentation={{ supportedOrientations: ['portrait', 'portrait-upside-down', 'landscape'] }}
        onShow={() => {
          measureStack();
          setPresented(true);
        }}
        scrim={scrim}
        onEscape={close}
        onDismissed={onKiClose}
      >
        {() =>
          present && (
            <OverlayClosing.Provider value={closing}>
              {scrim && (
                <Pressable
                  testID="kimen-overlay-scrim"
                  accessible={false}
                  focusable={false}
                  importantForAccessibility="no-hide-descendants"
                  onPress={close}
                  style={StyleSheet.absoluteFill}
                />
              )}
              <Animated.View
                ref={stackRef}
                collapsable={false}
                onLayout={onStackLayout}
                pointerEvents="box-none"
                style={{
                  flex: 1,
                  flexDirection: opensBelow ? 'column-reverse' : 'column',
                  justifyContent: 'flex-end',
                  alignItems: 'flex-end',
                  direction,
                  // The inner view carries host padding within the OS safe area.
                  paddingStart: anchored ? zero : offset,
                  paddingEnd: anchored ? zero : offset,
                  paddingTop: opensBelow ? Math.max(zero, top) : undefined,
                  paddingBottom,
                  opacity,
                }}
              >
                <ScrollView
                  onLayout={measurePanel}
                  role="menu"
                  accessibilityLabel={label}
                  accessible={!ios}
                  importantForAccessibility="yes"
                  keyboardShouldPersistTaps="handled"
                  style={{
                    flexGrow: 0,
                    flexShrink: 1,
                    maxWidth: Math.min(
                      tokens['ki-anchored-surface-max-width'],
                      Math.max(zero, width - (anchored ? zero : 2 * offset)),
                    ),
                    transform: anchored
                      ? [{ translateX: direction === 'rtl' ? panelEnd : -panelEnd }]
                      : undefined,
                    backgroundColor: tokens['ki-surface-s0'],
                    borderRadius: tokens['ki-corner-anchored-panel'],
                  }}
                  contentContainerStyle={{
                    gap: tokens['ki-fab-menu-gap'],
                    padding: actionPadding,
                  }}
                >
                  {ios && (
                    // A VoiceOver entry beside the actions leaves each action traversable.
                    <View
                      accessible
                      role="menu"
                      accessibilityLabel={label}
                      pointerEvents="none"
                      style={{
                        position: 'absolute',
                        top: zero,
                        start: zero,
                        end: zero,
                        height: tokens['ki-layout-spacing-md'],
                      }}
                    />
                  )}
                  <FabMenuSelection.Provider
                    value={(detail) => {
                      close();
                      setSelection(detail);
                    }}
                  >
                    {actions.map((action, index) => (
                      <FabMenuEntry.Provider
                        key={action.key}
                        value={index === 0 ? firstAction : null}
                      >
                        <ActionFocusOrder.Provider
                          value={{
                            key: String(index),
                            record: focusOrder.record,
                            navigation: {
                              nextFocusUp: focusOrder.targets.get(
                                String((index + actions.length - 1) % actions.length),
                              ),
                              nextFocusDown: focusOrder.targets.get(
                                String((index + 1) % actions.length),
                              ),
                            },
                          }}
                        >
                          {action}
                        </ActionFocusOrder.Provider>
                      </FabMenuEntry.Provider>
                    ))}
                  </FabMenuSelection.Provider>
                </ScrollView>
                <View style={{ ...spacing, maxHeight: tokens['ki-fab-menu-trigger-gap'] }} />
                <FabControl
                  controlRef={closeRef}
                  label={text('closeLabel', closeLabel)}
                  iconName="x"
                  size="md"
                  variant="primary"
                  expanded
                  endInset={closeEnd}
                  outline={surfaceOutlineInk(tokens, scrim ? scrimColor : tokens['ki-surface-s0'])}
                  onActivate={close}
                />
                <View style={{ ...spacing, maxHeight: anchored ? zero : offset }} />
              </Animated.View>
            </OverlayClosing.Provider>
          )
        }
      </OverlayModal>
    </Theme.Provider>
  );
}
