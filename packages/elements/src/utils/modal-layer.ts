import { overlayModalForPath, registerOverlayModal } from './overlay-dismissal';
import { lockPageScroll } from './scroll-lock';

/** Safari can report the key that ends a composition as non-composing. */
export function isComposingKey(event: KeyboardEvent): boolean {
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- the only signal Safari gives
  return event.isComposing || event.keyCode === 229;
}

/** A platform popover the browser closes itself, before the modal around it. */
export function hasOpenAutoPopover(root: Element | ShadowRoot): boolean {
  for (const element of root.querySelectorAll<HTMLElement>('*')) {
    if (element.popover && element.popover !== 'manual' && element.matches(':popover-open'))
      return true;
    if (element.shadowRoot && hasOpenAutoPopover(element.shadowRoot)) return true;
  }
  return false;
}

/**
 * What a modal holds while it is open: its place in the overlay stack, the page
 * scroll and the Escape key.
 *
 * Escape is taken in keydown. Left to the browser's close watcher it arrives as
 * `cancel`, which Chrome stops letting a page prevent when the key repeats
 * without another activation, and a vetoed close would go through. The
 * listener sits on the window so that everything inside the modal, and the
 * popovers that dismiss from the document, answer the key first.
 */
export function holdModal(
  dialog: HTMLDialogElement,
  host: Element,
  onEscape: () => void,
): () => void {
  const doc = dialog.ownerDocument;
  const view = doc.defaultView;
  const escape = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    const path = event.composedPath();
    if (overlayModalForPath(path, doc) !== dialog) return;
    const target = path[0];
    // The browser clears a filled search field with this key, and stops there.
    if (target instanceof HTMLInputElement && target.type === 'search' && target.value) return;
    const composing = isComposingKey(event);
    if (!composing && hasOpenAutoPopover(host)) return;
    event.preventDefault();
    if (!composing && !event.repeat) onEscape();
  };
  const unregister = registerOverlayModal(dialog);
  const unlock = lockPageScroll(doc);
  view?.addEventListener('keydown', escape);
  return () => {
    view?.removeEventListener('keydown', escape);
    unlock();
    unregister();
  };
}
