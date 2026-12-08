import { useLayoutEffect, useState } from 'react';
import { View } from 'react-native';

import type { CompositeSheetProps } from './composite-sheet.js';
import { DeferredSheetLayout } from './deferred-sheet-layout.js';
import { OverlayClosing } from './overlay-closing.js';
import type { OverlayClosingRef } from './overlay-closing.js';
import type { OverlayOpenerRef } from './overlay-focus.js';
import { OverlayModal } from './overlay-modal.js';
import { useOverlayMotion } from './overlay-motion.js';
import { useThemeContext } from './theme-context.js';
import { EdgeLayer } from './overlay-layer-insets.js';

interface CompositeSheetWindowProps {
  options: CompositeSheetProps;
  anchorRef: OverlayOpenerRef;
  anchorLayout: number;
  opener: OverlayOpenerRef;
  external: boolean;
  close: () => void;
  closing: OverlayClosingRef;
  onMount: () => void;
}

export function CompositeSheetWindow({
  options,
  anchorRef,
  anchorLayout,
  opener,
  external,
  close,
  closing,
  onMount,
}: CompositeSheetWindowProps) {
  const {
    open,
    moveFocus = true,
    label,
    scrim = true,
    lightDismiss = true,
    onClosed,
    initialFocus,
    portal,
  } = options;
  const {
    value: { reducedMotion, tokens },
  } = useThemeContext();
  const { present, opacity } = useOverlayMotion(
    open,
    reducedMotion,
    tokens['ki-motion-duration-fast'],
    tokens['ki-motion-easing-standard'],
  );
  const [shown, setShown] = useState(false);
  const [content, setContent] = useState<'pending' | 'mounted' | 'positioned'>('pending');
  useLayoutEffect(() => {
    if (!present) setShown(false);
  }, [present]);
  useLayoutEffect(onMount, [onMount]);
  return (
    <OverlayModal
      testID={options.testID}
      present={present}
      interactive={open}
      focusReady={open && content === 'positioned'}
      moveFocus={moveFocus}
      openerRef={opener}
      label={label}
      initialFocus={initialFocus}
      portal={portal}
      scrim={scrim}
      onScrim={lightDismiss ? close : undefined}
      onEscape={close}
      // An anchored panel lines up with its field in window coordinates.
      layer={external ? EdgeLayer : undefined}
      onShow={() => {
        if (external) setShown(true);
      }}
      onClosed={onClosed}
    >
      {(entry, panelRef, insets) =>
        present && (
          <OverlayClosing.Provider value={closing}>
            {/* An anchored panel's window layer leaves the top and bottom insets to it. */}
            <View
              pointerEvents="box-none"
              style={{ flex: 1, paddingTop: insets?.top, paddingBottom: insets?.bottom }}
            >
              <DeferredSheetLayout
                options={options}
                anchorRef={anchorRef}
                anchorLayout={anchorLayout}
                shown={shown}
                external={external}
                opacity={opacity}
                name={label}
                close={close}
                closing={closing}
                entry={entry}
                panelRef={panelRef}
                onReady={setContent}
                fillSheet
              />
            </View>
          </OverlayClosing.Provider>
        )
      }
    </OverlayModal>
  );
}
