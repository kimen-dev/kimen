import type { OverlayPositioner } from './anchored-overlay';
import { type OverlayPlacement, resolveOverlayPosition } from './anchored-overlay-position';

type AnchorName = `--${string}`;

interface OverlayPositionOptions {
  placement: OverlayPlacement;
  /** Gap in CSS pixels, optionally resolved once the popup is visible. */
  offset?: number | ((popup: HTMLElement) => number);
  /** Optional CSS anchor-name supplied by the component. */
  anchorName?: AnchorName;
  /** The native popover invoker when CSS uses the implicit anchor. */
  source?: HTMLElement;
  /** The resolved side and trigger centre relative to the popup's edges. */
  onPosition?: (placement: OverlayPlacement, inlineCenter: number, blockCenter: number) => void;
}

/**
 * Measure the CSS anchor box in the top layer. Firefox can omit an ancestor's
 * transform from this box. An unavailable or out-of-scope anchor gives no box.
 */
export function measureCssAnchor(popup: HTMLElement, name: AnchorName): DOMRect | null {
  if (
    typeof CSS === 'undefined' ||
    !CSS.supports('top', 'anchor(top)') ||
    !CSS.supports('width', 'anchor-size(width)')
  ) {
    return null;
  }

  const probe = popup.ownerDocument.createElement('div');
  if (!popup.parentNode || typeof probe.showPopover !== 'function') {
    return null;
  }

  probe.setAttribute('popover', 'manual');
  probe.setAttribute('aria-hidden', 'true');
  probe.style.cssText = [
    'position:fixed',
    `position-anchor:${name}`,
    'inset:auto',
    'left:anchor(left)',
    'top:anchor(top)',
    'width:anchor-size(width)',
    'height:anchor-size(height)',
    'margin:0',
    'padding:0',
    'border:0',
    'box-sizing:border-box',
    'overflow:hidden',
    'visibility:hidden',
    'pointer-events:none',
  ].join(';');

  popup.parentNode.appendChild(probe);
  try {
    probe.showPopover();
    const rect = probe.getBoundingClientRect();
    probe.hidePopover();
    return rect.width > 0 && rect.height > 0 ? rect : null;
  } finally {
    probe.remove();
  }
}

function movePopup(
  popup: HTMLElement,
  anchor: Element,
  viewport: Window,
  options: OverlayPositionOptions,
): void {
  const dir = viewport.getComputedStyle(anchor).direction === 'rtl' ? 'rtl' : 'ltr';
  const triggerRect = anchor.getBoundingClientRect();
  const popupRect = popup.getBoundingClientRect();
  const { x, y, effectivePlacement } = resolveOverlayPosition({
    placement: options.placement,
    offset: typeof options.offset === 'function' ? options.offset(popup) : (options.offset ?? 0),
    dir,
    triggerRect,
    popupRect,
    viewport: { width: viewport.innerWidth, height: viewport.innerHeight },
  });
  const name = options.anchorName;
  const source = options.source;
  const cssAnchor = name ? measureCssAnchor(popup, name) : source?.getBoundingClientRect();
  if (cssAnchor) {
    const prefix = name ? `${name} ` : '';
    popup.style.left = `calc(anchor(${prefix}left) + ${String(x - cssAnchor.left)}px)`;
    popup.style.top = `calc(anchor(${prefix}top) + ${String(y - cssAnchor.top)}px)`;
  }
  // An invoker can be outside the popup's CSS anchor scope. Test the actual
  // positioned box so an unresolved implicit anchor cannot leave auto insets.
  const rect = source ? popup.getBoundingClientRect() : undefined;
  if (!cssAnchor || (rect && (Math.abs(rect.left - x) > 0.5 || Math.abs(rect.top - y) > 0.5))) {
    popup.style.left = `${String(x)}px`;
    popup.style.top = `${String(y)}px`;
  }
  const center = triggerRect.left + triggerRect.width / 2 - x;
  if (options.onPosition) {
    const popupDirection = viewport.getComputedStyle(popup).direction;
    options.onPosition(
      effectivePlacement,
      popupDirection === 'rtl' ? popupRect.width - center : center,
      triggerRect.top + triggerRect.height / 2 - y,
    );
  }
}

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

/** Watch the two ancestor chains so moving an external trigger also repositions the popup. */
export function trackOverlayPosition(
  popup: HTMLElement,
  trigger: Element,
  view: Window,
  update: () => void,
  detached: () => void,
): () => void {
  let frame: number | undefined;
  let movement: IntersectionObserver | undefined;
  let visibility: IntersectionObserver | undefined;
  let clippedFrame: number | undefined;
  let observedBounds: DOMRect;

  function stopClippedCheck(): void {
    if (clippedFrame !== undefined) view.cancelAnimationFrame(clippedFrame);
    clippedFrame = undefined;
  }

  function checkClippedPosition(): void {
    const { x, y } = trigger.getBoundingClientRect();
    if (x !== observedBounds.x || y !== observedBounds.y) schedule();
    clippedFrame = view.requestAnimationFrame(checkClippedPosition);
  }

  function watchVisibility(): void {
    if (visibility) return;
    // The fitted observer can miss movement along a clipping edge. Read
    // the anchor rectangle only while the real viewport sees part of it.
    visibility = new IntersectionObserver(
      ([entry]) => {
        if (!entry || !visibility) return;
        if (entry.intersectionRatio > 0 && entry.intersectionRatio < 1) {
          clippedFrame ??= view.requestAnimationFrame(checkClippedPosition);
        } else {
          stopClippedCheck();
        }
      },
      { root: trigger.ownerDocument, threshold: [Number.EPSILON, 1] },
    );
    visibility.observe(trigger);
  }

  // A root fitted to the trigger turns motion into an intersection change,
  // including reflow that leaves the trigger, panel and viewport sizes intact.
  function watchMovement(bounds = trigger.getBoundingClientRect(), threshold = 1): void {
    observedBounds = bounds;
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
        const { x, y } = entry.boundingClientRect;
        if (x !== bounds.x || y !== bounds.y) {
          schedule();
        } else if (threshold === 0 && entry.intersectionRatio > 0) {
          watchMovement();
        } else if (threshold === 1 && entry.intersectionRatio < 1) {
          // A clipped trigger can start below a full intersection. Use its
          // actual ratio, or wait for visibility if it is entirely clipped.
          watchVisibility();
          watchMovement(bounds, entry.intersectionRatio);
        }
      },
      threshold === 0 ? { root, threshold: Number.EPSILON } : { root, rootMargin, threshold },
    );
    movement = observer;
    observer.observe(trigger);
  }

  function schedule(): void {
    frame ??= view.requestAnimationFrame(() => {
      frame = undefined;
      watchMovement();
      update();
    });
  }

  const sizes = new ResizeObserver(schedule);
  sizes.observe(trigger);
  sizes.observe(popup);
  view.addEventListener('resize', schedule);
  view.addEventListener('scroll', schedule, { capture: true, passive: true });

  let ancestors = new Set<Node>();
  const tree = new MutationObserver((records) => {
    // A probe, a changing option list or another sibling is not a reparent.
    const moved = records.some((record) =>
      Array.from(record.removedNodes).some((node) => ancestors.has(node)),
    );
    if (!moved) {
      return;
    }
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
    update();
  });

  function unwatchAncestors(): void {
    tree.disconnect();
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
      tree.observe(node, { childList: true });
    }
  }

  watchAncestors();
  watchMovement();
  return () => {
    unwatchAncestors();
    movement?.disconnect();
    movement = undefined;
    visibility?.disconnect();
    visibility = undefined;
    stopClippedCheck();
    sizes.disconnect();
    view.removeEventListener('resize', schedule);
    view.removeEventListener('scroll', schedule, true);
    if (frame !== undefined) {
      view.cancelAnimationFrame(frame);
    }
  };
}

/** Bind measured placement only for surfaces that need it. */
export function anchoredOverlayPosition(options: OverlayPositionOptions): OverlayPositioner {
  return (popup, trigger, view, onMove, onDisconnect) => {
    const originalLeft = popup.style.left;
    const originalTop = popup.style.top;
    const stop = trackOverlayPosition(popup, trigger, view, onMove, onDisconnect);
    return {
      update() {
        movePopup(popup, trigger, view, options);
      },
      cleanup() {
        stop();
        popup.style.left = originalLeft;
        popup.style.top = originalTop;
      },
    };
  };
}
