import { useLayoutEffect, useState } from 'react';
import type { ReactNode } from 'react';

import { DeferredCompositeSheet } from './deferred-composite-sheet.js';
import type { KiMenuProps, KiMenuSelectDetail } from './generated/ki-menu.js';
import { MenuActions } from './menu-selection.js';
import type { OverlayClosingRef } from './overlay-closing.js';
import type { OverlayOpenerRef } from './overlay-focus.js';
import { useComponentTheme } from './theme-context.js';

export interface MenuSurfaceProps {
  anchor: ReactNode;
  loading?: readonly string[] | undefined;
  label?: string | undefined;
  closeLabel: string;
  placement: NonNullable<KiMenuProps['placement']>;
  open: boolean;
  setOpen: (open: boolean) => void;
  firstAction: boolean;
  portal?: ((content: ReactNode) => ReactNode) | undefined;
  initialFocus?: (() => void) | undefined;
  onSelect: KiMenuProps['onKiSelect'];
  header?: (closing: OverlayClosingRef) => ReactNode;
  children: (entry: OverlayOpenerRef) => ReactNode;
}

export function useDeferredMenuSurface({
  anchor,
  loading,
  label,
  closeLabel,
  placement,
  open,
  setOpen,
  firstAction,
  portal,
  initialFocus,
  onSelect,
  header,
  children,
}: MenuSurfaceProps) {
  const { tokens } = useComponentTheme('ki-menu');
  const [notification, setNotification] = useState<KiMenuSelectDetail>();
  useLayoutEffect(() => {
    if (notification) {
      setNotification(undefined);
      onSelect?.(notification);
    }
  }, [notification, onSelect]);

  return (
    <DeferredCompositeSheet
      label={label}
      open={open}
      setOpen={setOpen}
      trigger={anchor}
      {...(loading && { loading })}
      role="menu"
      placement={placement}
      closeLabel={closeLabel}
      scrim={!anchor}
      ink={tokens['ki-menu-fg']}
      initialFocus={initialFocus}
      childEntry={firstAction}
      portal={portal}
      surface={{
        backgroundColor: tokens['ki-menu-bg'],
        maxWidth: tokens['ki-menu-max-inline-size'],
        maxHeight: tokens['ki-menu-max-block-size'],
        minWidth: tokens['ki-menu-min-inline-size'],
        borderColor: tokens['ki-menu-border'],
        borderWidth: tokens['ki-menu-border-width'],
        borderRadius: tokens['ki-menu-radius'],
        boxShadow: [...tokens['ki-menu-shadow']],
        padding: tokens['ki-menu-padding'],
      }}
    >
      {(entry, closeSheet, closing) => (
        <>
          {header?.(closing)}
          <MenuActions.Provider
            value={(detail, close) => {
              if (close) closeSheet();
              setNotification(detail);
            }}
          >
            {children(entry)}
          </MenuActions.Provider>
        </>
      )}
    </DeferredCompositeSheet>
  );
}
