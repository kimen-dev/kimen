import { isValidElement, useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import type { ComponentType } from 'react';
import type { ViewStyle } from 'react-native';
import type { OverlayPlacement } from '#kimen-shared/anchored-overlay-position';

import { useMeasuredFrame } from './overlay-anchor.js';
import type { OverlayClosingRef } from './overlay-closing.js';
import { useOverlayClosing } from './overlay-closing.js';
import type { CompositeSheetPanelProps } from './composite-sheet-panel.js';
import type { OverlayFocusTarget, OverlayOpenerRef } from './overlay-focus.js';
import { useOverlayMotion } from './overlay-motion.js';
import { OverlayTrigger } from './overlay-trigger.js';
import { useSheetEntryFocus } from './sheet-entry-focus.js';
import { useThemeContext } from './theme-context.js';

export interface SheetAnchor {
  container: OverlayOpenerRef;
  control: OverlayOpenerRef;
}

export interface CompositeSheetProps {
  open: boolean;
  setOpen: (open: boolean) => void;
  role: 'menu' | 'dialog';
  label?: string | undefined;
  closeLabel: string;
  ink: string;
  trigger?: ReactNode;
  measuredAnchor?: SheetAnchor;
  placement?: OverlayPlacement;
  openerRef?: OverlayOpenerRef | undefined;
  scrim?: boolean;
  lightDismiss?: boolean;
  onClosed?: (() => void) | undefined;
  initialFocus?: (() => void) | undefined;
  childEntry?: boolean;
  children: (
    entry: RefObject<OverlayFocusTarget | null>,
    close: () => void,
    closing: OverlayClosingRef,
  ) => ReactNode;
  surface: ViewStyle & { backgroundColor: string; maxWidth: number; maxHeight?: number };
}

export function useCompositeSheet(
  options: CompositeSheetProps,
  Panel: ComponentType<CompositeSheetPanelProps>,
) {
  const { open, setOpen, label, trigger, openerRef, measuredAnchor } = options;
  const moveFocus = useSheetEntryFocus(open);
  const { reducedMotion, tokens } = useThemeContext().value;
  const { present, opacity } = useOverlayMotion(
    open,
    reducedMotion,
    tokens['ki-motion-duration-fast'],
    tokens['ki-motion-easing-standard'],
  );
  const authoredTrigger = isValidElement<{ accessibilityLabel?: string }>(trigger);
  const external = authoredTrigger || measuredAnchor !== undefined;
  const ownRef = useRef<OverlayFocusTarget>(null);
  const [anchorReady, setAnchorReady] = useState(false);
  const awaitingAnchor = useRef(false);
  const settleAnchor = useCallback(() => {
    if (!awaitingAnchor.current) return;
    awaitingAnchor.current = false;
    setAnchorReady(true);
  }, []);
  const anchor = useMeasuredFrame(external && present, settleAnchor, measuredAnchor?.container);
  const measureTrigger = anchor.measure;
  useLayoutEffect(() => {
    measureTrigger();
  }, [measureTrigger, trigger, measuredAnchor]);
  useLayoutEffect(() => {
    if (!present) {
      setAnchorReady(false);
      awaitingAnchor.current = false;
    }
  }, [present]);
  const closing = useOverlayClosing(open);
  const close = () => {
    if (closing.current) return;
    closing.current = true;
    setOpen(false);
  };
  const name = label ?? (authoredTrigger ? trigger.props.accessibilityLabel : undefined);

  return (
    <>
      {authoredTrigger && !measuredAnchor && (
        <OverlayTrigger
          anchorRef={anchor.ref}
          triggerRef={ownRef}
          onLayout={anchor.measure}
          expanded={open}
          onActivate={() => {
            if (open) close();
            else setOpen(true);
          }}
        >
          {trigger}
        </OverlayTrigger>
      )}
      <Panel
        options={options}
        anchor={anchor.frame}
        anchorReady={anchorReady}
        external={external}
        present={present}
        opacity={opacity}
        moveFocus={moveFocus}
        openerRef={openerRef ?? measuredAnchor?.control ?? ownRef}
        name={name}
        onShow={() => {
          if (!external) return;
          awaitingAnchor.current = true;
          measureTrigger();
        }}
        close={close}
        closing={closing}
      />
    </>
  );
}
