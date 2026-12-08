import { cloneElement, isValidElement, lazy, Suspense, useCallback, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import type { ViewStyle } from 'react-native';
import type { OverlayPlacement } from '#kimen-shared/anchored-overlay-position';

import type { OverlayClosingRef } from './overlay-closing.js';
import { useOverlayClosing } from './overlay-closing.js';
import { prepareOverlayDisclosure } from './overlay-disclosure.js';
import { useOverlayEscape } from './overlay-escape.js';
import type { OverlayFocusTarget, OverlayOpenerRef } from './overlay-focus.js';
import { OverlayTrigger } from './overlay-trigger.js';
import { useThemeContext } from './theme-context.js';

export interface CompositeSheetProps {
  testID?: string | undefined;
  open: boolean;
  setOpen: (open: boolean) => void;
  role: 'menu' | 'dialog';
  moveFocus?: boolean | undefined;
  label?: string | undefined;
  closeLabel: string;
  ink: string;
  trigger?: ReactNode;
  triggerName?: string | undefined;
  Trigger?: typeof OverlayTrigger | undefined;
  placement?: OverlayPlacement;
  openerRef?: OverlayOpenerRef | undefined;
  scrim?: boolean;
  lightDismiss?: boolean;
  onClosed?: (() => void) | undefined;
  initialFocus?: (() => void) | undefined;
  portal?: ((content: ReactNode) => ReactNode) | undefined;
  childEntry?: boolean;
  children: (
    entry: RefObject<OverlayFocusTarget | null>,
    close: () => void,
    closing: OverlayClosingRef,
  ) => ReactNode;
  surface: ViewStyle & {
    backgroundColor: string;
    maxWidth: number;
    minWidth?: number;
    maxHeight?: number;
  };
}

const SheetWindow = lazy(async () => ({
  default: (await import('./composite-sheet-window.js')).CompositeSheetWindow,
}));

export function CompositeSheet(props: CompositeSheetProps) {
  const { open, setOpen, trigger, triggerName, Trigger = OverlayTrigger, openerRef } = props;
  const { disclosureLabels } = useThemeContext();
  const external = isValidElement(trigger);
  const triggerRef = useRef<OverlayFocusTarget>(null);
  const anchor = useRef<OverlayFocusTarget>(null);
  const [layout, setLayout] = useState(0);
  const [ready, setReady] = useState(false);
  const markReady = useCallback(() => {
    setReady(true);
  }, []);
  const closing = useOverlayClosing(open);
  const close = () => {
    if (closing.current) return;
    closing.current = true;
    setOpen(false);
  };
  useOverlayEscape(open && !ready, close);
  const toggle = () => {
    if (open) close();
    else setOpen(true);
  };
  return (
    <>
      {external && (
        <Trigger
          anchorRef={anchor}
          triggerRef={triggerRef}
          onLayout={() => {
            setLayout((previous) => previous + 1);
          }}
          prepare={(control, pilot) => {
            const disclosure = prepareOverlayDisclosure(
              control,
              pilot,
              open,
              toggle,
              disclosureLabels,
              triggerName,
            );
            return open && !ready
              ? cloneElement(disclosure, {
                  onAccessibilityEscape: () => {
                    control.props.onAccessibilityEscape?.();
                    close();
                  },
                })
              : disclosure;
          }}
          onActivate={toggle}
        >
          {trigger}
        </Trigger>
      )}
      {(open || ready) && (
        <Suspense fallback={null}>
          <SheetWindow
            options={props}
            anchorRef={anchor}
            anchorLayout={layout}
            opener={openerRef ?? triggerRef}
            external={external}
            close={close}
            closing={closing}
            onMount={markReady}
          />
        </Suspense>
      )}
    </>
  );
}
