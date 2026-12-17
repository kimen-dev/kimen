import type { OverlayPositioner } from './anchored-overlay';
import { type OverlayPlacement, resolveOverlayPosition } from './anchored-overlay-position';
import { overlayPlacementKey, trackOverlayPosition } from './anchored-overlay-tracker';

type AnchorName = `--${string}`;

interface OverlayPositionOptions {
  placement: OverlayPlacement;
  /** Gap in CSS pixels, optionally resolved once the popup is visible. */
  offset?: number | ((popup: HTMLElement) => number);
  /** Space reserved at the viewport edges for the popup's outer focus ring. */
  viewportInset?: (popup: HTMLElement) => number;
  /** Optional CSS anchor-name supplied by the component. */
  anchorName?: AnchorName;
  /** The native popover invoker when CSS uses the implicit anchor. */
  source?: HTMLElement;
  /** The component supplies its own measurement on each frame. */
  externalFrames?: boolean;
  /** The resolved side and trigger centre relative to the popup's edges. */
  onPosition?: (
    placement: OverlayPlacement,
    inlineCenter: number,
    blockCenter: number,
    anchor: DOMRectReadOnly,
  ) => void;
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
  triggerRect: DOMRectReadOnly,
  offset: number,
  viewportInset: number,
): void {
  const dir = viewport.getComputedStyle(anchor).direction === 'rtl' ? 'rtl' : 'ltr';
  const popupRect = popup.getBoundingClientRect();
  const { clientWidth: width, clientHeight: height } = popup.ownerDocument.documentElement;
  const { x, y, effectivePlacement } = resolveOverlayPosition({
    placement: options.placement,
    offset,
    dir,
    triggerRect,
    popupRect,
    viewport: { width, height },
    viewportInset,
  });
  const name = options.anchorName;
  const source = options.source;
  const cssAnchor = name
    ? measureCssAnchor(popup, name)
    : source === anchor
      ? triggerRect
      : source?.getBoundingClientRect();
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
      triggerRect,
    );
  }
}

/** Bind measured placement only for surfaces that need it. */
export function anchoredOverlayPosition(options: OverlayPositionOptions): OverlayPositioner {
  return (popup, trigger, view, onMove, onDisconnect) => {
    const originalLeft = popup.style.left;
    const originalTop = popup.style.top;
    const readGap = () =>
      typeof options.offset === 'function' ? options.offset(popup) : (options.offset ?? 0);
    const readInset = () => options.viewportInset?.(popup) ?? 0;
    const tracker = trackOverlayPosition(
      popup,
      trigger,
      view,
      onMove,
      onDisconnect,
      () => overlayPlacementKey(popup, trigger, view, readGap(), readInset()),
      options.externalFrames,
    );
    return {
      update(bounds = trigger.getBoundingClientRect()) {
        movePopup(popup, trigger, view, options, bounds, readGap(), readInset());
      },
      sample: tracker.sample,
      cleanup() {
        tracker.stop();
        popup.style.left = originalLeft;
        popup.style.top = originalTop;
      },
    };
  };
}
