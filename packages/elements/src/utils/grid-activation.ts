type PressEvent = KeyboardEvent | PointerEvent;

interface GridActivation {
  press: (event: PressEvent) => void;
  requestRedraw: () => void;
  deferRedraw(): boolean;
  disconnect(): void;
}

function pressId(event: PressEvent): number | string {
  return 'pointerId' in event ? event.pointerId : event.code || event.key;
}

/** Keep an asynchronous grid update out of a native press and its resulting click. */
export function createGridActivation(redraw: () => void): GridActivation {
  const presses = new Set<number | string>();
  let listeners: AbortController | undefined;
  let frame: number | undefined;
  let pending = false;

  const holding = () => presses.size > 0 || frame !== undefined;
  const flush = () => {
    if (pending && !holding()) redraw();
  };

  function stopListening(): void {
    listeners?.abort();
    listeners = undefined;
  }

  function afterRelease(): void {
    stopListening();
    // The browser may dispatch a click after pointerup or the Space keyup.
    frame ??= requestAnimationFrame(() => {
      frame = undefined;
      flush();
    });
  }

  function release(event: PressEvent): void {
    if (event.isTrusted && presses.delete(pressId(event)) && presses.size === 0) afterRelease();
  }

  function cancel(): void {
    presses.clear();
    afterRelease();
  }

  return {
    press(event: PressEvent): void {
      if (!event.isTrusted || event.defaultPrevented) return;
      if ('pointerId' in event) {
        if (event.button !== 0) return;
      } else if (
        event.repeat ||
        event.isComposing ||
        (event.key !== ' ' && event.key !== 'Enter')
      ) {
        return;
      }
      presses.add(pressId(event));
      if (listeners) return;
      listeners = new AbortController();
      const { signal } = listeners;
      window.addEventListener('pointerup', release, { capture: true, signal });
      window.addEventListener('pointercancel', release, { capture: true, signal });
      window.addEventListener('keyup', release, { capture: true, signal });
      window.addEventListener('blur', cancel, { signal });
    },

    requestRedraw(): void {
      pending = true;
      flush();
    },

    deferRedraw(): boolean {
      if (pending && holding()) return true;
      pending = false;
      return false;
    },

    disconnect(): void {
      stopListening();
      presses.clear();
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = undefined;
      pending = false;
    },
  };
}
