import '#kimen-glyph/plus';
import '#kimen-glyph/x';
import { FAB_MENU_MAX_ACTIONS, FAB_MENU_MIN_ACTIONS } from '#kimen-shared/ki-fab-menu-actions';
import { Children, isValidElement, useLayoutEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { CompositeSheet } from './composite-sheet.js';
import { FabControl, FabPosition } from './fab-control.js';
import { FabMenuSelection } from './fab-menu-selection.js';
import type { KiFabMenuProps, KiFabMenuSelectDetail } from './generated/ki-fab-menu.js';
import { resolveKiFabMenuProps } from './generated/ki-fab-menu.js';
import { KiFabMenuItem } from './ki-fab-menu-item.js';
import { useMeasuredFrame } from './overlay-anchor.js';
import { useOverlayValue } from './overlay-value.js';
import { useComponentTheme } from './theme-context.js';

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
    position,
    provided,
    scrim,
    variant,
  } = resolveKiFabMenuProps(props);
  const { tokens } = useComponentTheme('ki-fab-menu', 'ki-fab');
  const [visible, setOpen] = useOverlayValue(requested, provided.open);
  const [selection, setSelection] = useState<KiFabMenuSelectDetail>();
  const actions = Children.toArray(children)
    .filter((node) => isValidElement(node) && node.type === KiFabMenuItem)
    .slice(0, FAB_MENU_MAX_ACTIONS);
  const available = actions.length >= FAB_MENU_MIN_ACTIONS;
  const open = visible && available;
  const trigger = useMeasuredFrame(available);
  const stackGap = tokens['ki-fab-menu-gap'];
  const bottomClearance =
    position === 'fixed'
      ? tokens['ki-fab-offset'] +
        (bottomInset ?? tokens['ki-layout-spacing-zero']) +
        Math.max(tokens['ki-fab-size'], tokens['ki-fab-coarse-min-size']) +
        stackGap
      : undefined;
  const wasOpen = useRef(open);

  useLayoutEffect(() => {
    if (!available && visible) setOpen(false);
  }, [available, setOpen, visible]);

  useLayoutEffect(() => {
    const previous = wasOpen.current;
    wasOpen.current = open;
    if (open && !previous) onKiOpen?.();
    if (selection) {
      setSelection(undefined);
      onKiSelect?.(selection);
    }
  }, [open, onKiOpen, onKiSelect, selection]);

  return (
    <>
      {available && (
        <FabPosition position={position} bottomInset={bottomInset}>
          <FabControl
            controlRef={trigger.ref}
            onLayout={trigger.measure}
            label={open ? closeLabel : label}
            iconName={open ? 'x' : iconName}
            size="md"
            variant={variant}
            {...(open && {
              openPaint: {
                fill: tokens['ki-fab-menu-trigger-bg'],
                ink: tokens['ki-fab-menu-trigger-fg'],
                pressedFill: tokens['ki-fab-menu-trigger-active-bg'],
                pressedOverlay: tokens['ki-fab-menu-trigger-active-overlay'],
              },
            })}
            expanded={open}
            onActivate={() => {
              if (!open) trigger.measure();
              setOpen(!open);
            }}
          />
        </FabPosition>
      )}
      <CompositeSheet
        open={open}
        setOpen={setOpen}
        role="menu"
        label={label}
        closeLabel={closeLabel}
        ink={tokens['ki-text-high-em']}
        openerRef={trigger.ref}
        stackAnchor={{ frame: trigger.frame, gap: stackGap, bottomClearance }}
        scrim={scrim}
        scrimColor={tokens['ki-fab-menu-scrim-bg']}
        lightDismiss={scrim}
        onClosed={onKiClose}
        surface={{
          alignSelf: 'flex-end',
          padding: tokens['ki-layout-spacing-md'],
          maxWidth: tokens['ki-anchored-surface-max-width'],
          backgroundColor: tokens['ki-surface-s0'],
          borderRadius: tokens['ki-corner-anchored-panel'],
        }}
      >
        {(_entry, close) => (
          <View style={{ gap: tokens['ki-fab-menu-gap'] }}>
            <FabMenuSelection.Provider
              value={(detail) => {
                close();
                setSelection(detail);
              }}
            >
              {actions}
            </FabMenuSelection.Provider>
          </View>
        )}
      </CompositeSheet>
    </>
  );
}
