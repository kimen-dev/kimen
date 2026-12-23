export type OverlayDismissalReason = 'outside-pointer' | 'escape';

export interface OverlayDismissalOptions {
  /** Optional additional boundary treated as inside for outside pointer events. */
  outsidePointer?: true | Element;
  escape?: boolean;
  onDismiss?: (reason: OverlayDismissalReason) => void;
}

interface Layer extends OverlayDismissalOptions {
  surface: HTMLElement;
  trigger?: Element;
  roots?: ShadowRoot[];
}

const layers: Layer[] = [];
const dismissedPointers = new WeakSet<Event>();

export function overlayParent(element: Element): Element | null {
  const parent = element.parentNode;
  return (
    element.assignedSlot ??
    element.parentElement ??
    (parent instanceof ShadowRoot ? parent.host : null)
  );
}

export function isWithinOverlay(element: Element, surface: Element): boolean {
  for (let node: Element | null = element; node; node = overlayParent(node)) {
    if (node === surface) return true;
  }
  return false;
}

export function topOverlayModal(doc: Document): Element | undefined {
  return layers.find(({ surface }) => surface.ownerDocument === doc && surface.matches(':modal'))
    ?.surface;
}

export function overlayModalForPath(path: EventTarget[], doc: Document): Element | undefined {
  return (
    path.find((node): node is Element => node instanceof Element && node.matches(':modal')) ??
    topOverlayModal(doc)
  );
}

export function overlayTrigger(surface: Element): Element | undefined {
  return layers.find(({ surface: popup }) => popup === surface)?.trigger;
}

function dismiss(event: Event): void {
  const root = event.currentTarget as Document | ShadowRoot;
  const doc = root instanceof Document ? root : root.ownerDocument;
  const keyboard = event instanceof KeyboardEvent;
  if (
    keyboard
      ? event.key !== 'Escape' || event.defaultPrevented || event.isComposing
      : dismissedPointers.has(event)
  )
    return;

  const path = event.composedPath();
  const modal = overlayModalForPath(path, doc);
  for (const { surface, trigger, roots, outsidePointer, escape, onDismiss } of layers) {
    if (
      surface.ownerDocument !== doc ||
      !surface.matches(':popover-open') ||
      (modal && !isWithinOverlay(surface, modal))
    )
      continue;
    if (keyboard) {
      if (!escape) continue;
      event.preventDefault();
      onDismiss?.('escape');
      return;
    }
    if (
      path.includes(surface) ||
      (trigger && path.includes(trigger)) ||
      (outsidePointer instanceof Element && path.includes(outsidePointer)) ||
      roots?.some((shadow) => path.includes(shadow.host) && !path.includes(shadow))
    )
      return;
    if (outsidePointer) {
      dismissedPointers.add(event);
      onDismiss?.('outside-pointer');
      return;
    }
  }
}

/** Whether a popover inside this surface is waiting for the next Escape. */
export function hasEscapeLayerWithin(surface: Element): boolean {
  return layers.some(
    (layer) =>
      layer.escape &&
      layer.surface.matches(':popover-open') &&
      isWithinOverlay(layer.surface, surface),
  );
}

/** A native modal blocks dismissal of the popovers behind it. */
export function registerOverlayModal(surface: HTMLDialogElement): () => void {
  const layer = { surface };
  layers.unshift(layer);
  return () => {
    removeLayer(layer);
  };
}

export function watchOverlayDismissal(
  surface: HTMLElement,
  trigger: Element,
  options: OverlayDismissalOptions,
): () => void {
  const doc = surface.ownerDocument;
  const roots: ShadowRoot[] = [];
  // Let an enclosing closed root see the full pointer path before it is retargeted.
  for (const boundary of [surface, trigger, options.outsidePointer]) {
    if (!(boundary instanceof Element)) continue;
    let root = boundary.getRootNode();
    while (root instanceof ShadowRoot) {
      if (root.mode === 'closed' && !roots.includes(root)) roots.push(root);
      root = root.host.getRootNode();
    }
  }
  const layer = { surface, trigger, roots, ...options };
  const index = layers.findIndex((entry) => entry.surface === surface);
  // A re-anchor keeps its place in the top layer.
  if (index < 0) layers.unshift(layer);
  else layers[index] = layer;
  doc.addEventListener('keydown', dismiss);
  doc.addEventListener('pointerdown', dismiss);
  for (const root of roots) root.addEventListener('pointerdown', dismiss);

  return () => {
    removeLayer(layer);
    if (!layers.some((entry) => entry.trigger && entry.surface.ownerDocument === doc)) {
      doc.removeEventListener('keydown', dismiss);
      doc.removeEventListener('pointerdown', dismiss);
    }
    for (const root of roots) {
      if (!layers.some((entry) => entry.roots?.includes(root)))
        root.removeEventListener('pointerdown', dismiss);
    }
  };
}

function removeLayer(layer: Layer): void {
  const index = layers.indexOf(layer);
  if (index >= 0) layers.splice(index, 1);
}
