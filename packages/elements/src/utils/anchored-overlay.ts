import { focusThroughShadow } from './shadow-focus';

type DismissReason = 'outside-pointer' | 'escape' | 'disconnect';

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

interface AnchoredOverlayOptions {
  /** Omit to let component CSS own placement (including its sizing and flip policy). */
  position?: OverlayPositioner;
  /** Native invoker used for implicit CSS anchoring and sequential focus order. */
  source?: HTMLElement;
  /** An optional additional boundary treated as inside for outside pointer events. */
  outsidePointer?: true | Element;
  escape?: 'bubble' | 'capture';
  /** Stack-aware dismissal for surfaces whose focus and visibility cooperate. */
  watchDismissal?: typeof watchOverlayDismissal;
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

interface OverlayLayer {
  surface: HTMLElement;
  order: number;
  closedRoots?: Set<ShadowRoot> | undefined;
  trigger?: Element;
  outsidePointer?: true | Element | undefined;
  escape?: boolean;
}

const layers = new WeakMap<Document, OverlayLayer[]>();
const handledPointers = new WeakSet<PointerEvent>();
let nextOrder = 0;

/** Follow slots and shadow hosts as well as ordinary parents. */
export function* overlayAncestors(element: Element): Generator<Element> {
  let current: Element | null = element;
  while (current) {
    yield current;
    const root: ParentNode | null = current.parentNode;
    current =
      current.assignedSlot ??
      current.parentElement ??
      (root instanceof ShadowRoot ? root.host : null);
  }
}

export function isWithinOverlay(element: Element, surface: Element): boolean {
  for (const ancestor of overlayAncestors(element)) {
    if (ancestor === surface) return true;
  }
  return false;
}

export function overlayActiveElement(doc: Document): Element | null {
  let active = doc.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active;
}

/** Locate the active modal, including native dialogs in an open shadow tree. */
export function activeOverlayModal(doc: Document): Element | undefined {
  const active = overlayActiveElement(doc);
  if (active) {
    for (const ancestor of overlayAncestors(active)) {
      if (ancestor.matches(':modal')) return ancestor;
    }
  }
  const stack = layers.get(doc) ?? [];
  for (let index = stack.length - 1; index >= 0; index--) {
    const surface = stack[index]?.surface;
    if (surface?.matches(':modal')) return surface;
  }
  return doc.querySelector(':modal') ?? undefined;
}

/** A popup's trigger remains a return target if its formerly focused row is removed. */
export function overlayFocusFallback(element: Element): HTMLElement | undefined {
  const stack = layers.get(element.ownerDocument) ?? [];
  for (let index = stack.length - 1; index >= 0; index--) {
    const layer = stack[index];
    if (layer?.trigger instanceof HTMLElement && isWithinOverlay(element, layer.surface)) {
      return layer.trigger;
    }
  }
  return undefined;
}

function registerLayer(layer: OverlayLayer): () => void {
  const doc = layer.surface.ownerDocument;
  const stack = layers.get(doc) ?? [];
  if (!layers.has(doc)) layers.set(doc, stack);
  const index = stack.findIndex(({ order }) => order > layer.order);
  stack.splice(index === -1 ? stack.length : index, 0, layer);
  return () => {
    const index = stack.indexOf(layer);
    if (index !== -1) stack.splice(index, 1);
    if (!stack.length) layers.delete(doc);
  };
}

/** A native modal is a boundary for dismissing any popover behind it. */
export function registerOverlayModal(surface: HTMLDialogElement): () => void {
  return registerLayer({ surface, order: nextOrder++ });
}

function dismissalLayer(
  doc: Document,
  event: PointerEvent | KeyboardEvent,
  reason: 'outside-pointer' | 'escape',
): OverlayLayer | undefined {
  const modal = activeOverlayModal(doc);
  const stack = layers.get(doc) ?? [];
  for (let index = stack.length - 1; index >= 0; index--) {
    const layer = stack[index];
    if (!layer?.surface.matches(':popover-open')) continue;
    if (modal && !isWithinOverlay(layer.surface, modal)) continue;
    if (reason === 'escape') {
      if (layer.escape) return layer;
    } else {
      const path = event.composedPath();
      if (
        path.includes(layer.surface) ||
        (layer.trigger && path.includes(layer.trigger)) ||
        (layer.outsidePointer instanceof Element && path.includes(layer.outsidePointer)) ||
        (event.currentTarget === doc &&
          Array.from(layer.closedRoots ?? []).some((root) => path.includes(root.host)))
      )
        return undefined;
      if (layer.outsidePointer) return layer;
    }
  }
  return undefined;
}

const layerOrders = new WeakMap<HTMLElement, number>();

/** Register the popup's position and scope in the dismissal stack. */
export function watchOverlayDismissal(
  popup: HTMLElement,
  trigger: Element,
  options: AnchoredOverlayOptions,
): () => void {
  const doc = popup.ownerDocument;
  const events = new AbortController();
  const listener = { signal: events.signal };
  const closedRoots = new Set<ShadowRoot>();
  if (options.outsidePointer) {
    for (const node of overlayAncestors(popup)) {
      const root = node.getRootNode();
      if (root instanceof ShadowRoot && root.mode === 'closed') closedRoots.add(root);
    }
  }
  const order =
    (popup.matches(':popover-open') ? layerOrders.get(popup) : undefined) ?? nextOrder++;
  layerOrders.set(popup, order);
  const layer: OverlayLayer = {
    order,
    closedRoots,
    surface: popup,
    trigger,
    outsidePointer: options.outsidePointer,
    escape: options.escape !== undefined,
  };
  const unregister = registerLayer(layer);

  if (options.outsidePointer) {
    const pointerDown = (event: PointerEvent): void => {
      if (!handledPointers.has(event) && dismissalLayer(doc, event, 'outside-pointer') === layer) {
        handledPointers.add(event);
        options.onDismiss?.('outside-pointer');
      }
    };
    doc.addEventListener('pointerdown', pointerDown, listener);
    // A closed root can inspect the complete path before the document sees it retargeted.
    for (const root of closedRoots) {
      root.addEventListener('pointerdown', pointerDown as EventListener, listener);
    }
  }

  if (options.escape) {
    doc.addEventListener(
      'keydown',
      (event) => {
        if (
          event.key === 'Escape' &&
          !event.defaultPrevented &&
          !event.isComposing &&
          dismissalLayer(doc, event, 'escape') === layer
        ) {
          event.preventDefault();
          options.onDismiss?.('escape');
        }
      },
      listener,
    );
  }

  return () => {
    events.abort();
    unregister();
  };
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
    if (this.active?.popup === popup) {
      this.active.cleanup();
    } else {
      this.hide();
    }

    const stopDismissal = options.watchDismissal?.(popup, trigger, options);
    const events = new AbortController();
    const onDismiss = options.onDismiss;
    const boundary = options.outsidePointer === true ? trigger : options.outsidePointer;
    if (!stopDismissal && boundary && onDismiss) {
      doc.addEventListener(
        'pointerdown',
        (event) => {
          const path = event.composedPath();
          if (!path.includes(boundary) && !path.includes(trigger) && !path.includes(popup)) {
            onDismiss('outside-pointer');
          }
        },
        { signal: events.signal },
      );
    }

    if (!stopDismissal && options.escape && onDismiss) {
      const capture = options.escape === 'capture';
      doc.addEventListener(
        'keydown',
        (event) => {
          if (event.key === 'Escape' && (capture || !event.defaultPrevented)) {
            event.preventDefault();
            event.stopPropagation();
            onDismiss('escape');
          }
        },
        { capture, signal: events.signal },
      );
    }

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
        events.abort();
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
