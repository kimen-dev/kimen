import { overlayParent } from '../../utils/overlay-dismissal';
import { shadowFocusTarget } from '../../utils/shadow-focus';

export function resolveEntryFocusTarget(
  host: HTMLElement,
  dialog: HTMLDialogElement,
  bodyFirst = false,
): HTMLElement | null {
  const focusable = resolveFocusableTargets(host, dialog, bodyFirst);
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

/**
 * Every focusable action inside the dialog, in document order — walking the
 * whole light-DOM subtree (not just direct children) so container-wrapped
 * actions are found. A focusable host is a target itself. Other hosts can
 * contribute their actual shadow control (e.g. `ki-button`, `ki-alert`).
 * Native `<dialog>` traps Tab across these; this set is what the
 * boundary-wrap and the entry assist operate on.
 */
export function resolveFocusableTargets(
  host: HTMLElement,
  dialog: HTMLDialogElement,
  bodyFirst = false,
): HTMLElement[] {
  const targets: HTMLElement[] = [];
  const footer: HTMLElement[] = [];
  for (const el of host.querySelectorAll<HTMLElement>('*')) {
    const control = resolveDialogFocusTarget(el, dialog);
    if (control) {
      const inFooter = bodyFirst && el.closest('[slot="footer"]')?.parentElement === host;
      (inFooter ? footer : targets).push(control);
    }
  }
  return targets.concat(footer);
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

function isDialogFocusTarget(control: HTMLElement, dialog: HTMLDialogElement): boolean {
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

function imageForArea(area: HTMLElement): HTMLImageElement | null {
  const name = area.closest('map')?.name;
  if (!name) return null;
  const tree = area.getRootNode() as Document | ShadowRoot;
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
export function isNativePlayer(element: Element): boolean {
  return (
    (element.localName === 'video' || element.localName === 'audio') &&
    element.hasAttribute('controls')
  );
}

function hasAutofocus(element: Element): boolean {
  const autofocus = (element as { autofocus?: unknown }).autofocus;
  return element.hasAttribute('autofocus') || autofocus === true;
}

function isUnavailable(element: HTMLElement): boolean {
  return [
    element.getAttribute('aria-hidden') === 'true',
    element.hasAttribute('tabindex') && element.tabIndex < 0,
    element.hasAttribute('disabled'),
    (element as { disabled?: unknown }).disabled === true,
  ].some((flag) => flag);
}

function isNativeFocusable(element: HTMLElement): boolean {
  const name = element.localName;
  if (name === 'input') {
    // A hidden input matches the native-focusable selector but cannot receive
    // focus; treating it as a target would send entry focus to a no-op and
    // strand the dialog (codex review).
    return element.getAttribute('type') !== 'hidden';
  }
  if (name === 'button' || name === 'select' || name === 'textarea') {
    return true;
  }
  if (name === 'a' || name === 'area') {
    return element.hasAttribute('href');
  }
  return isNativePlayer(element) || element.tabIndex >= 0;
}
