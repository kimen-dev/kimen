import '#kimen-glyph/plus';
import '#kimen-glyph/x';
import { FAB_MENU_MAX_ACTIONS, FAB_MENU_MIN_ACTIONS } from '#kimen-shared/ki-fab-menu-actions';
import { Children, isValidElement, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Animated, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { FabControl, FabPosition } from './fab-control.js';
import { ActionFocusOrder, useDirectionalFocus } from './directional-focus.js';
import { FabMenuEntry, FabMenuSelection } from './fab-menu-selection.js';
import { surfaceOutlineInk } from './form-contrast.js';
import type { KiFabMenuProps, KiFabMenuSelectDetail } from './generated/ki-fab-menu.js';
import { resolveKiFabMenuProps } from './generated/ki-fab-menu.js';
import { KiFabMenuItem } from './ki-fab-menu-item.js';
import type { KiFabMenuItemProps } from './ki-fab-menu-item.js';
import { OverlayClosing, useOverlayClosing } from './overlay-closing.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { focusOverlayControl } from './overlay-focus.js';
import { OverlayModal } from './overlay-modal.js';
import { useOverlayMotion } from './overlay-motion.js';
import { useOverlayValue } from './overlay-value.js';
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
  } = resolveKiFabMenuProps(props);
  const { direction, reducedMotion, tokens } = useComponentTheme('ki-fab-menu', 'ki-fab');
  const theme = useThemeContext();
  const scrimColor = tokens['ki-fab-menu-scrim-bg'];
  const modalTheme = useMemo(
    () => ({
      ...theme,
      value: {
        ...theme.value,
        tokens: { ...theme.value.tokens, 'ki-overlay-med-em': scrimColor },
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
  const [restoreOnClose, setRestoreOnClose] = useState(!open || !portal);
  const opening = useRef(!open);
  const requestedEntry = useRef(false);
  const openerRef = useRef<OverlayFocusTarget>(null);
  const closeRef = useRef<OverlayFocusTarget>(null);
  const firstAction = useRef<OverlayFocusTarget>(null);
  const focusOrder = useDirectionalFocus();
  const closing = useOverlayClosing(open);
  const zero = tokens['ki-layout-spacing-zero'];
  const offset = tokens['ki-fab-offset'];
  const ios = Platform.OS === 'ios';
  // Decorations grow into spare space. Only the scrollport shrinks when actions need room.
  const spacing = { flexBasis: zero, flexGrow: 1 };

  function close() {
    if (closing.current) return;
    closing.current = true;
    setOpen(false);
  }

  useLayoutEffect(() => {
    if (!present) setPresented(false);
  }, [present]);

  useLayoutEffect(() => {
    if (!available && visible) setOpen(false);
  }, [available, setOpen, visible]);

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
    if (opening.current || !portal) {
      focusOverlayControl(
        opening.current ? (firstAction.current ?? closeRef.current) : closeRef.current,
      );
    }
    if (opening.current) onKiOpen?.();
  }, [open, presented, onKiOpen, portal]);

  return (
    <Theme.Provider value={modalTheme}>
      <FabPosition position={position} bottomInset={bottomInset}>
        <View
          pointerEvents={present ? 'none' : undefined}
          importantForAccessibility={present ? 'no-hide-descendants' : undefined}
          accessibilityElementsHidden={present}
          style={{ alignSelf: 'flex-start', opacity: present ? zero : undefined }}
        >
          <FabControl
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
        onShow={() => {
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
                pointerEvents="box-none"
                style={{
                  flex: 1,
                  flexDirection: 'column',
                  justifyContent: 'flex-end',
                  alignItems: 'flex-end',
                  direction,
                  // The inner view carries host padding within the OS safe area.
                  paddingHorizontal: offset,
                  paddingBottom: Math.max(zero, bottomInset ?? zero),
                  opacity,
                }}
              >
                <ScrollView
                  role="menu"
                  accessibilityLabel={label}
                  accessible={!ios}
                  importantForAccessibility="yes"
                  keyboardShouldPersistTaps="handled"
                  style={{
                    flexGrow: 0,
                    flexShrink: 1,
                    maxWidth: tokens['ki-anchored-surface-max-width'],
                    backgroundColor: tokens['ki-surface-s0'],
                    borderRadius: tokens['ki-corner-anchored-panel'],
                  }}
                  contentContainerStyle={{
                    gap: tokens['ki-fab-menu-gap'],
                    padding: tokens['ki-layout-spacing-md'],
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
                  label={closeLabel}
                  iconName="x"
                  size="md"
                  variant="primary"
                  expanded
                  outline={surfaceOutlineInk(tokens, scrim ? scrimColor : tokens['ki-surface-s0'])}
                  onActivate={close}
                />
                <View style={{ ...spacing, maxHeight: offset }} />
              </Animated.View>
            </OverlayClosing.Provider>
          )
        }
      </OverlayModal>
    </Theme.Provider>
  );
}
