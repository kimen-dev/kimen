import { isValidElement, useLayoutEffect, useState } from 'react';
import type { ReactNode } from 'react';

import { CompositeSheet } from './composite-sheet.js';
import { nativeName, readAccessibilityProp } from './accessibility-props.js';
import type { NativeAccessibilityProps } from './accessibility-props.js';
import type { KiMenuProps, KiMenuSelectDetail } from './generated/ki-menu.js';
import { MenuActions } from './menu-selection.js';
import type { OverlayClosingRef } from './overlay-closing.js';
import type { OverlayTrigger } from './overlay-trigger.js';
import type { OverlayOpenerRef } from './overlay-focus.js';
import { useComponentTheme } from './theme-context.js';
import { useSheetEntryFocus } from './sheet-entry-focus.js';

export interface MenuSurfaceProps {
  testID?: string | undefined;
  anchor: ReactNode;
  triggerName?: string | undefined;
  Trigger?: typeof OverlayTrigger | undefined;
  label?: string | undefined;
  closeLabel: string;
  placement: NonNullable<KiMenuProps['placement']>;
  open: boolean;
  setOpen: (open: boolean) => void;
  firstAction: boolean;
  initialFocus?: (() => void) | undefined;
  portal?: KiMenuProps['portal'];
  onSelect: KiMenuProps['onKiSelect'];
  header?: (closing: OverlayClosingRef) => ReactNode;
  children: (
    entry: OverlayOpenerRef,
    report: (detail: KiMenuSelectDetail, close: boolean) => void,
  ) => ReactNode;
}

export function MenuSurface({
  testID,
  anchor,
  triggerName,
  Trigger,
  label,
  closeLabel,
  placement,
  open,
  setOpen,
  firstAction,
  initialFocus,
  portal,
  onSelect,
  header,
  children,
}: MenuSurfaceProps) {
  const { tokens } = useComponentTheme('ki-menu');
  const moveFocus = useSheetEntryFocus(open);
  const [notification, setNotification] = useState<KiMenuSelectDetail>();
  useLayoutEffect(() => {
    if (notification) {
      setNotification(undefined);
      onSelect?.(notification);
    }
  }, [notification, onSelect]);

  return (
    <CompositeSheet
      testID={testID}
      label={
        label ??
        triggerName ??
        (isValidElement<NativeAccessibilityProps>(anchor)
          ? readAccessibilityProp(anchor.props, nativeName)
          : undefined)
      }
      open={open}
      moveFocus={moveFocus}
      setOpen={setOpen}
      trigger={anchor}
      triggerName={triggerName}
      Trigger={Trigger}
      role="menu"
      placement={placement}
      closeLabel={closeLabel}
      scrim={!anchor}
      ink={tokens['ki-menu-fg']}
      initialFocus={initialFocus}
      portal={portal}
      childEntry={firstAction}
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
      {(entry, closeSheet, closing) => {
        const report = (detail: KiMenuSelectDetail, close: boolean) => {
          if (close) closeSheet();
          setNotification(detail);
        };
        return (
          <>
            {header?.(closing)}
            <MenuActions.Provider value={report}>{children(entry, report)}</MenuActions.Provider>
          </>
        );
      }}
    </CompositeSheet>
  );
}
