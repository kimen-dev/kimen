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
