function addAncestors(element: Element, nodes: Set<Node>): void {
  let node: Node | null = element;
  while (node && !nodes.has(node)) {
    nodes.add(node);
    if (node instanceof Element && node.assignedSlot) {
      addAncestors(node.assignedSlot, nodes);
    }
    node = node instanceof ShadowRoot ? node.host : node.parentNode;
  }
}

function boundsChanged(bounds: DOMRectReadOnly, previous?: DOMRectReadOnly): boolean {
  return (
    bounds.x !== previous?.x ||
    bounds.y !== previous.y ||
    bounds.width !== previous.width ||
    bounds.height !== previous.height
  );
}

/** Placement inputs that can change without resizing either layout box. */
export function overlayPlacementKey(
  popup: HTMLElement,
  trigger: Element,
  view: Window,
  gap: number,
  inset = 0,
): string {
  const { direction, transform, scale, rotate } = view.getComputedStyle(popup);
  const { clientWidth, clientHeight } = popup.ownerDocument.documentElement;
  return [
    gap,
    inset,
    view.getComputedStyle(trigger).direction,
    direction,
    transform,
    scale,
    rotate,
    clientWidth,
    clientHeight,
  ].join('|');
}

/** Watch the two ancestor chains so moving an external trigger also repositions the popup. */
export function trackOverlayPosition(
  popup: HTMLElement,
  trigger: Element,
  view: Window,
  update: (bounds: DOMRectReadOnly) => void,
  detached: () => void,
  readPlacementKey?: () => string,
  externalFrames = false,
): { stop: () => void; sample: (bounds: DOMRectReadOnly) => void } {
  const managed = readPlacementKey !== undefined;
  let frame: number | undefined;
  let movement: IntersectionObserver | undefined;
  let needsUpdate = false;
  let previousBounds: DOMRectReadOnly | undefined;
  let previousKey: string | undefined;
  let stopped = false;

  // A root fitted to the trigger turns motion into an intersection change,
  // including reflow that leaves the trigger, panel and viewport sizes intact.
  function watchMovement(bounds = trigger.getBoundingClientRect(), threshold = 1): void {
    previousBounds = bounds;
    movement?.disconnect();
    const root = trigger.ownerDocument;
    const { clientWidth, clientHeight } = root.documentElement;
    const rootMargin = [
      -bounds.top,
      bounds.right - clientWidth,
      bounds.bottom - clientHeight,
      -bounds.left,
    ]
      .map((inset) => `${String(inset)}px`)
      .join(' ');
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry || observer !== movement) return;
        if (boundsChanged(entry.boundingClientRect, bounds)) {
          schedule();
        } else if (threshold === 0 && entry.intersectionRatio > 0) {
          watchMovement();
        } else if (threshold === 1 && entry.intersectionRatio < 1) {
          // A clipped trigger can start below a full intersection. Use its
          // actual ratio, or wait for visibility if it is entirely clipped.
          watchMovement(bounds, entry.intersectionRatio);
        }
      },
      threshold === 0 ? { root, threshold: Number.EPSILON } : { root, rootMargin, threshold },
    );
    movement = observer;
    observer.observe(trigger);
  }

  function schedule(): void {
    needsUpdate = true;
    requestFrame();
  }

  function sample(bounds: DOMRectReadOnly): void {
    if (stopped) return;
    const key = readPlacementKey?.();
    if (needsUpdate || boundsChanged(bounds, previousBounds) || key !== previousKey) {
      needsUpdate = false;
      if (!managed) watchMovement(bounds);
      previousBounds = bounds;
      previousKey = key;
      update(bounds);
    }
  }

  function requestFrame(): void {
    if (stopped || externalFrames) return;
    frame ??= view.requestAnimationFrame(() => {
      frame = undefined;
      if (
        !trigger.isConnected ||
        !popup.isConnected ||
        trigger.ownerDocument !== popup.ownerDocument
      ) {
        detached();
        return;
      }
      if (managed && !popup.matches(':popover-open')) return;
      sample(trigger.getBoundingClientRect());
      if (managed) requestFrame();
    });
  }

  const sizes = new ResizeObserver(schedule);
  sizes.observe(popup, { box: 'border-box' });
  view.addEventListener('resize', schedule);

  let ancestors = new Set<Node>();
  const tree = managed
    ? undefined
    : new MutationObserver((records) => {
        // A probe, a changing option list or another sibling is not a reparent.
        const moved = records.some((record) =>
          Array.from(record.removedNodes).some((node) => ancestors.has(node)),
        );
        if (!moved) return;
        if (
          !trigger.isConnected ||
          !popup.isConnected ||
          trigger.ownerDocument !== popup.ownerDocument
        ) {
          detached();
          return;
        }
        watchAncestors();
        watchMovement();
        schedule();
      });

  function unwatchAncestors(): void {
    tree?.disconnect();
    for (const node of ancestors) {
      if (node instanceof ShadowRoot) {
        node.removeEventListener('scroll', schedule, true);
      }
    }
  }

  function watchAncestors(): void {
    unwatchAncestors();
    ancestors = new Set();
    addAncestors(trigger, ancestors);
    addAncestors(popup, ancestors);
    for (const node of ancestors) {
      // Scroll doesn't compose out of a shadow root.
      if (node instanceof ShadowRoot) {
        node.addEventListener('scroll', schedule, { capture: true, passive: true });
      }
      tree?.observe(node, { childList: true });
    }
  }

  if (managed && !externalFrames) {
    // Positioning takes one anchor snapshot per open frame. Popup and viewport
    // resizes can still change placement even when the anchor stays stationary.
    previousBounds = trigger.getBoundingClientRect();
    popup.addEventListener('toggle', requestFrame);
    requestFrame();
  } else if (!managed) {
    sizes.observe(trigger);
    view.addEventListener('scroll', schedule, { capture: true, passive: true });
    watchAncestors();
    watchMovement();
  }
  function stop(): void {
    stopped = true;
    unwatchAncestors();
    movement?.disconnect();
    movement = undefined;
    sizes.disconnect();
    popup.removeEventListener('toggle', requestFrame);
    view.removeEventListener('resize', schedule);
    view.removeEventListener('scroll', schedule, true);
    if (frame !== undefined) {
      view.cancelAnimationFrame(frame);
    }
  }
  return { stop, sample };
}
