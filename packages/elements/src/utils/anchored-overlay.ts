import {
  type OverlayDismissalOptions,
  type OverlayDismissalReason,
  watchOverlayDismissal,
} from './overlay-dismissal';
import { focusThroughShadow } from './shadow-focus';

type DismissReason = OverlayDismissalReason | 'disconnect';

interface PositionSession {
  update: () => void;
  cleanup: () => void;
}

export type OverlayPositioner = (
  popup: HTMLElement,
  trigger: Element,
  view: Window,
  onMove: () => void,
  onDisconnect: () => void,
) => PositionSession;

interface AnchoredOverlayOptions extends Omit<OverlayDismissalOptions, 'onDismiss'> {
  /** Omit to let component CSS own placement (including its sizing and flip policy). */
  position?: OverlayPositioner;
  /** Native invoker used for implicit CSS anchoring and sequential focus order. */
  source?: HTMLElement;
  onDismiss?: (reason: DismissReason) => void;
}

/** Resolve a literal ID in the host's tree, including a containing shadow root. */
export function resolveOverlayAnchor(host: Element, anchor: Element | string): Element | null {
  if (typeof anchor !== 'string') {
    return anchor;
  }
  const root = host.getRootNode();
  return root instanceof Document || root instanceof DocumentFragment
    ? root.getElementById(anchor)
    : null;
}

/** Stencil's DOM declarations predate the Popover API's source option. */
function showOverlayPopover(popup: HTMLElement, source: HTMLElement): void {
  (popup as HTMLElement & { showPopover(options: { source: HTMLElement }): void }).showPopover({
    source,
  });
}

/** Mirror component state into a connected manual popover. */
export function setOverlayOpen(popup: HTMLElement | undefined, open: boolean): void {
  if (
    !popup?.isConnected ||
    typeof popup.showPopover !== 'function' ||
    popup.matches(':popover-open') === open
  ) {
    return;
  }
  if (open) {
    popup.showPopover();
    return;
  }
  popup.hidePopover();
}

export function isOutsideOverlay(event: PointerEvent, boundary: Element): boolean {
  return !event.composedPath().includes(boundary);
}

interface ActiveOverlay {
  popup: HTMLElement;
  trigger: Element;
  options: AnchoredOverlayOptions;
  position: PositionSession | undefined;
  cleanup: () => void;
}

const DEFAULT_OPTIONS: AnchoredOverlayOptions = {};

/** One positioning and dismissal session for an anchored popover. */
export class AnchoredOverlay {
  private active: ActiveOverlay | undefined;

  show(popup: HTMLElement | undefined, trigger: Element, options = DEFAULT_OPTIONS): boolean {
    const doc = trigger.ownerDocument;
    const view = doc.defaultView;
    if (
      !popup?.isConnected ||
      !trigger.isConnected ||
      popup.ownerDocument !== doc ||
      !view ||
      typeof popup.showPopover !== 'function'
    ) {
      return false;
    }

    if (
      this.active?.popup === popup &&
      this.active.trigger === trigger &&
      this.active.options === options
    ) {
      this.reposition();
      return true;
    }
    if (this.active?.popup !== popup) this.hide();
    const onDismiss = options.onDismiss;
    const stopDismissal =
      onDismiss && (options.escape || options.outsidePointer)
        ? watchOverlayDismissal(popup, trigger, options)
        : undefined;
    this.active?.cleanup();

    const position = options.position?.(
      popup,
      trigger,
      view,
      () => {
        this.reposition();
      },
      () => {
        this.hide();
        onDismiss?.('disconnect');
      },
    );

    this.active = {
      popup,
      trigger,
      options,
      position,
      cleanup: () => {
        stopDismissal?.();
        position?.cleanup();
      },
    };
    if (options.source && !popup.matches(':popover-open')) {
      showOverlayPopover(popup, options.source);
    }
    this.reposition();
    return true;
  }

  /** Open the top layer if necessary and refresh managed geometry. */
  reposition(): void {
    const active = this.active;
    if (!active?.popup.isConnected) {
      return;
    }
    setOverlayOpen(active.popup, true);
    active.position?.update();
  }

  /** Close without stealing focus unless the component requests a destination. */
  hide(focusTarget?: HTMLElement | true): void {
    const active = this.active;
    if (!active) {
      return;
    }
    this.active = undefined;
    active.cleanup();
    setOverlayOpen(active.popup, false);
    if (focusTarget) {
      const target = focusTarget === true ? active.trigger : focusTarget;
      if (target instanceof HTMLElement && target.isConnected) {
        focusThroughShadow(target);
      }
    }
  }
}
