import { useRef } from 'react';
import type { ReactNode } from 'react';

import { AnchoredPopoverModal } from './anchored-popover-modal.js';
import { anchorPosition, useMeasuredFrame, usePanelLayout } from './overlay-anchor.js';
import { prepareOverlayDisclosure } from './overlay-disclosure.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { insetWindow, useOverlayInsets } from './overlay-insets.js';
import { useOverlayMotion } from './overlay-motion.js';
import { OverlayTrigger } from './overlay-trigger.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export function CitationPopover({
  open,
  setOpen,
  label,
  closeLabel,
  trigger,
  children,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  label: string;
  closeLabel: string;
  trigger: ReactNode;
  children: ReactNode;
}) {
  const { direction, reducedMotion, tokens } = useComponentTheme('ki-popover');
  const { disclosureLabels } = useThemeContext();
  const opener = useRef<OverlayFocusTarget>(null);
  const { window, insets } = useOverlayInsets();
  const { opacity, present } = useOverlayMotion(
    open,
    reducedMotion,
    tokens['ki-motion-duration-fast'],
    tokens['ki-motion-easing-standard'],
  );
  const anchor = useMeasuredFrame(present);
  const viewport = useMeasuredFrame(present);
  const { panel, onLayout } = usePanelLayout(present);
  const position =
    anchor.frame && panel && viewport.frame
      ? anchorPosition(
          anchor.frame,
          panel,
          viewport.frame,
          'top',
          direction,
          tokens['ki-popover-gap'],
        )
      : undefined;
  const bounds = viewport.frame ?? insetWindow(window, insets, direction);
  return (
    <>
      <OverlayTrigger
        anchorRef={anchor.ref}
        triggerRef={opener}
        onLayout={anchor.measure}
        onActivate={() => {
          setOpen(!open);
        }}
        prepare={(control, pilot) =>
          prepareOverlayDisclosure(control, pilot, open, setOpen, disclosureLabels, label)
        }
      >
        {trigger}
      </OverlayTrigger>
      <AnchoredPopoverModal
        present={present}
        usablePosition={Boolean(position)}
        close={() => {
          setOpen(false);
        }}
        closeLabel={closeLabel}
        label={label}
        opener={opener}
        viewport={viewport}
        onLayout={onLayout}
        surfaceStyle={{
          backgroundColor: tokens['ki-popover-bg'],
          borderColor: tokens['ki-popover-border'],
          borderWidth: tokens['ki-popover-border-width'],
          borderRadius: tokens['ki-popover-radius'],
          boxShadow: [...tokens['ki-popover-shadow']],
          position: 'absolute',
          direction,
          opacity: position ? opacity : tokens['ki-layout-spacing-zero'],
          top: position?.y,
          start: position?.start,
          maxWidth: Math.min(bounds.width, tokens['ki-popover-max-width']),
          maxHeight: bounds.height,
        }}
        paddingHorizontal={tokens['ki-popover-padding']}
        paddingVertical={tokens['ki-popover-padding']}
        ink={tokens['ki-popover-fg']}
      >
        {children}
      </AnchoredPopoverModal>
    </>
  );
}
