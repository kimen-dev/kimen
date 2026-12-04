import { overlayParent } from '../../utils/overlay-dismissal';
import { shadowFocusTarget } from '../../utils/shadow-focus';

export function resolveEntryFocusTarget(
  host: HTMLElement,
  dialog: HTMLDialogElement,
  bodyFirst = false,
): HTMLElement | null {
  const focusable = resolveFocusableTargets(host, dialog, bodyFirst);
  const chosen = focusable.find(hasAutofocus) ?? focusable[0] ?? null;
  if (!chosen) {
    return null;
  }
  // If the chosen action hosts its real control in a shadow root, focus that
  // control directly — focusing the host is a no-op unless it delegates
  // focus. The host stays the target for the Tab-wrap set; entry focus lands
  // on the real control.
  return shadowFocusTarget(chosen) ?? chosen;
}

/**
 * Every focusable action inside the dialog, in document order — walking the
 * whole light-DOM subtree (not just direct children) so container-wrapped
 * actions are found, and treating a custom element whose shadow root holds a
 * focusable control (e.g. `ki-button`, `ki-alert`) as a single focus target.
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
    if (isDisabledOrHidden(el)) {
      continue;
    }
    const control = shadowFocusTarget(el) ?? (isNativeFocusable(el) ? el : null);
    if (control && reachesVisibleDialog(control, dialog)) {
      const inFooter = bodyFirst && el.closest('[slot="footer"]')?.parentElement === host;
      (inFooter ? footer : targets).push(el);
    }
  }
  return targets.concat(footer);
}

function reachesVisibleDialog(element: Element, dialog: HTMLDialogElement): boolean {
  // A light-DOM child can stay under the host after it loses its slot.
  for (let node: Element | null = element; node; node = overlayParent(node)) {
    if (node.matches('[hidden], [inert]')) return false;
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
    !isDisabledOrHidden(element) &&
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

function hasAutofocus(element: HTMLElement): boolean {
  const autofocus = (element as { autofocus?: unknown }).autofocus;
  return element.hasAttribute('autofocus') || autofocus === true;
}

function isDisabledOrHidden(element: HTMLElement): boolean {
  return [
    element.hidden,
    element.getAttribute('aria-hidden') === 'true',
    element.getAttribute('tabindex') === '-1',
    element.hasAttribute('disabled'),
    (element as { disabled?: unknown }).disabled === true,
  ].some((flag) => flag === true);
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
  return isNativePlayer(element) || element.hasAttribute('tabindex');
}
