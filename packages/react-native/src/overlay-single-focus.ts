import { useLayoutEffect, useRef } from 'react';
import { Platform } from 'react-native';

import { focusOverlayField } from './overlay-focus.js';
import type { OverlayFocusOptions, OverlayFocusTarget, OverlayOpenerRef } from './overlay-focus.js';

interface Presentation {
  openerRef: OverlayFocusOptions['openerRef'];
  opener: OverlayFocusTarget | null | undefined;
  shown: boolean;
  entered: boolean;
}

/** Focus lifecycle for overlays that use one native window. */
export function useSingleOverlayFocus({
  present,
  moveFocus,
  nativeModal = true,
  ready,
  openerRef,
  initialFocus,
  restoreFocus,
  onShow,
  onClosed,
  onDismissed,
}: OverlayFocusOptions): {
  target: OverlayOpenerRef;
  onShow: () => void;
  onDismiss: () => void;
} {
  const target = useRef<OverlayFocusTarget>(null);
  const current = useRef<Presentation | undefined>(undefined);
  const latest = useRef<Presentation | undefined>(undefined);
  const pending = useRef<(() => void)[]>([]);
  const frames = useRef(new Set<number>());

  function enter() {
    const presentation = current.current;
    if (!presentation?.shown || presentation.entered || !ready || !moveFocus) return;
    presentation.entered = true;
    if (initialFocus) initialFocus();
    else focusOverlayField(target.current);
  }

  useLayoutEffect(() => {
    if (present) {
      if (!current.current) {
        const ref = moveFocus ? openerRef : undefined;
        latest.current = current.current = {
          openerRef: ref,
          opener: ref?.current,
          shown: false,
          entered: false,
        };
      }
      enter();
      return;
    }
    const presentation = current.current;
    if (!presentation) return;
    current.current = undefined;
    const finish = () => {
      if (latest.current === presentation) {
        if (presentation.openerRef?.current === presentation.opener)
          focusOverlayField(presentation.opener);
        if (latest.current === presentation) restoreFocus?.();
        if (latest.current === presentation) onClosed?.();
      }
      onDismissed?.();
    };
    if (nativeModal && Platform.OS === 'ios') {
      pending.current.push(finish);
    } else {
      const scheduled = frames.current;
      const frame = requestAnimationFrame(() => {
        scheduled.delete(frame);
        finish();
      });
      scheduled.add(frame);
    }
  });

  useLayoutEffect(() => {
    const scheduled = frames.current;
    const queued = pending.current;
    return () => {
      for (const frame of scheduled) cancelAnimationFrame(frame);
      scheduled.clear();
      queued.length = 0;
      current.current = latest.current = undefined;
    };
  }, []);

  return {
    target,
    onShow: () => {
      const presentation = current.current;
      if (!presentation || presentation.shown) return;
      presentation.shown = true;
      onShow?.();
      if (current.current === presentation) enter();
    },
    onDismiss: () => pending.current.shift()?.(),
  };
}
