import { overlayParent } from '../../utils/overlay-dismissal';
import { shadowFocusTarget } from '../../utils/shadow-focus';

type FocusTarget = HTMLElement | SVGElement;

function isSvgElement(element: Element): element is SVGElement {
  return element.namespaceURI === 'http://www.w3.org/2000/svg';
}

export function resolveEntryFocusTarget(
  host: HTMLElement,
  dialog: HTMLDialogElement,
  bodyFirst = false,
): FocusTarget | null {
  const children = [...host.children];
  const isFooter = (element: Element) => element.getAttribute('slot') === 'footer';
  const focusable = bodyFirst
    ? focusScope(
        children.filter((element) => !isFooter(element)),
        dialog,
      ).concat(focusScope(children.filter(isFooter), dialog))
    : focusScope(children, dialog);
  return (
    focusable.find((target) => {
      const root = target.getRootNode();
      return (
        hasAutofocus(target) ||
        (root instanceof ShadowRoot && host.contains(root.host) && hasAutofocus(root.host))
      );
    }) ??
    focusable[0] ??
    null
  );
}

/** Flat keyboard order of the native dialog, including its internal actions. */
export function resolveFocusableTargets(dialog: HTMLDialogElement): FocusTarget[] {
  return focusScope(dialog.children, dialog);
}

/** Find the next sequential stop on the given side of a programmatic focus origin. */
export function findStopInDirection(
  active: Element,
  targets: readonly FocusTarget[],
  backward: boolean,
): FocusTarget | undefined {
  const direction = backward ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING;
  const matches = (target: FocusTarget) => (composedPosition(active, target) & direction) !== 0;
  return (backward ? [...targets].reverse() : targets).find(matches);
}

function composedPosition(active: Element, target: Element): number {
  // Compare rendered branches first, even if both endpoints share a light DOM tree.
  const activePath = orderPath(active);
  const targetPath = orderPath(
    target instanceof HTMLAreaElement && traversesAreasAtTheImage(target)
      ? (imageForArea(target) ?? target)
      : target,
  );
  while (activePath.length && activePath.at(-1) === targetPath.at(-1)) {
    activePath.pop();
    targetPath.pop();
  }
  const left = activePath.at(-1);
  const right = targetPath.at(-1);
  if (!left) return Node.DOCUMENT_POSITION_FOLLOWING;
  if (!right) return Node.DOCUMENT_POSITION_PRECEDING;
  const order = left.compareDocumentPosition(right);
  return order & Node.DOCUMENT_POSITION_DISCONNECTED ? 0 : order;
}

function orderPath(start: Element): Element[] {
  const path: Element[] = [];
  for (let node: Element | null = start; node; node = overlayParent(node)) path.push(node);
  return path;
}

function traversesAreasAtTheImage(element: Element): boolean {
  // Gecko traverses map areas from the image's layout frame. Blink and
  // WebKit visit the area at its position in DOM focus order.
  return /\bGecko\//u.test(element.ownerDocument.defaultView?.navigator.userAgent ?? '');
}

function focusScope(nodes: Iterable<Node>, dialog: HTMLDialogElement): FocusTarget[] {
  const areasAtImage = traversesAreasAtTheImage(dialog);
  const entries: { priority: number; targets: FocusTarget[] }[] = [];
  function visit(element: Node, fromImage = false): void {
    if (!(element instanceof Element) || element.hasAttribute('inert')) return;
    if (element === dialog || element.matches(':modal, [data-media-wrap]')) return;
    if (element instanceof HTMLAreaElement && areasAtImage !== fromImage) return;
    const shadow = element.shadowRoot;
    const slot = element instanceof HTMLSlotElement ? element : undefined;
    const ownsScope = shadow ?? slot;
    const canFocus = element instanceof HTMLElement || isSvgElement(element);
    const tabIndex = canFocus ? element.tabIndex : -1;
    if (ownsScope && element.hasAttribute('tabindex') && tabIndex < 0) return;

    const targets: FocusTarget[] = [];
    if (
      canFocus &&
      !shadow?.delegatesFocus &&
      !isUnavailable(element) &&
      isNativeFocusable(element) &&
      isDialogFocusTarget(element, dialog)
    ) {
      targets.push(element);
    }

    // Positive tabindex is ordered within each scope. A slot or shadow host
    // keeps its scope together at its own position in the containing scope.
    const assigned = slot?.assignedNodes();
    if (ownsScope) {
      targets.push(
        ...focusScope(assigned?.length ? assigned : (shadow ?? element).children, dialog),
      );
    }
    if (targets.length) {
      entries.push({
        priority: tabIndex > 0 ? tabIndex : Number.POSITIVE_INFINITY,
        targets,
      });
    }
    if (areasAtImage && element instanceof HTMLImageElement && element.useMap.startsWith('#')) {
      const name = element.useMap.slice(1);
      const tree = element.getRootNode() as Document | ShadowRoot;
      const map = tree.querySelector<HTMLMapElement>(`map[name="${CSS.escape(name)}"]`);
      // The image anchors the map's focusable shapes in this scope.
      for (const area of map?.areas ?? []) {
        if (imageForArea(area) === element) visit(area, true);
      }
    }
    if (!ownsScope) for (const child of element.children) visit(child);
  }

  for (const node of nodes) visit(node);
  return entries.sort((a, b) => a.priority - b.priority).flatMap(({ targets }) => targets);
}

export function resolveDialogFocusTarget(
  element: HTMLElement | null,
  dialog: HTMLDialogElement,
): HTMLElement | null {
  if (!element || isUnavailable(element)) return null;
  if (isNativeFocusable(element) && isDialogFocusTarget(element, dialog)) return element;

  const control = shadowFocusTarget(element);
  return control && !isUnavailable(control) && isDialogFocusTarget(control, dialog)
    ? control
    : null;
}

function isDialogFocusTarget(control: FocusTarget, dialog: HTMLDialogElement): boolean {
  const rendered = control.localName === 'area' ? imageForArea(control) : control;
  return (
    rendered !== null &&
    !control.matches(':disabled') &&
    // Offscreen content skipped by content-visibility:auto stays in the Tab order.
    rendered.checkVisibility({ checkVisibilityCSS: true }) &&
    // Older WebKit builds can report an unslotted element as visible (264733).
    rendered.getClientRects().length > 0 &&
    reachesDialog(control, dialog) &&
    (rendered === control || reachesDialog(rendered, dialog))
  );
}

function imageForArea(area: Element): HTMLImageElement | null {
  const name = area.closest('map')?.name;
  if (!name) return null;
  const tree = area.getRootNode() as Document | ShadowRoot;
  // Blink neither exposes nor focuses image-map areas within a shadow tree.
  if (
    tree instanceof ShadowRoot &&
    area.ownerDocument.defaultView?.navigator.userAgent.includes('Chrome/')
  )
    return null;
  return tree.querySelector<HTMLImageElement>(`img[usemap="${CSS.escape(`#${name}`)}"]`);
}

function reachesDialog(element: Element, dialog: HTMLDialogElement): boolean {
  // Inert controls still have boxes. Follow slot assignment until the modal,
  // which escapes inertness inherited from outside it.
  for (let node: Element | null = element; node; node = overlayParent(node)) {
    if (node.hasAttribute('inert')) return false;
    if (node === dialog) return true;
  }
  return false;
}

/** Focus stops rendered through a slot, including content forwarded by another component. */
export function resolveSlotFocusableTargets(slot: HTMLSlotElement): HTMLElement[] {
  const targets: HTMLElement[] = [];
  for (const root of slot.assignedElements({ flatten: true }) as HTMLElement[]) {
    if (isFocusable(root)) targets.push(root);
    for (const element of root.querySelectorAll<HTMLElement>('*')) {
      if (isFocusable(element)) targets.push(element);
    }
  }
  return targets;
}

function isFocusable(element: HTMLElement): boolean {
  return (
    !element.hidden &&
    !isUnavailable(element) &&
    (isNativeFocusable(element) || shadowFocusTarget(element) !== null)
  );
}

/**
 * A native media player: one focus stop for the page, yet it holds further
 * Tab stops of its own (its controls) that the page cannot see —
 * `document.activeElement` stays the media element across all of them.
 */
export function isNativePlayer(element: Element): element is HTMLMediaElement {
  return (
    (element.localName === 'video' || element.localName === 'audio') &&
    element.hasAttribute('controls')
  );
}

function hasAutofocus(element: Element): boolean {
  const autofocus = (element as { autofocus?: unknown }).autofocus;
  return element.hasAttribute('autofocus') || autofocus === true;
}

function isUnavailable(element: FocusTarget): boolean {
  return (
    element.getAttribute('aria-hidden') === 'true' ||
    (element.hasAttribute('tabindex') && element.tabIndex < 0) ||
    element.hasAttribute('disabled') ||
    (element as { disabled?: unknown }).disabled === true
  );
}

function isNativeFocusable(element: FocusTarget): boolean {
  const name = element.localName;
  if (name === 'input') {
    // A hidden input matches the native-focusable selector but cannot receive
    // focus; treating it as a target would send entry focus to a no-op and
    // strand the dialog (codex review).
    return element.getAttribute('type') !== 'hidden';
  }
  // Callers already reject negative tabindex and unavailable controls.
  if (element.hasAttribute('tabindex')) return true;
  if (isSvgElement(element)) {
    return (
      name === 'a' &&
      (element.hasAttribute('href') ||
        element.hasAttributeNS('http://www.w3.org/1999/xlink', 'href'))
    );
  }
  if (name === 'button' || name === 'select' || name === 'textarea') {
    return true;
  }
  if (name === 'a' || name === 'area') {
    return element.hasAttribute('href');
  }
  return isNativePlayer(element) || element.tabIndex >= 0;
}
