/**
 * Scrolls `scroller`, and only it, until `item` is whole inside it, clear of
 * the scroller's inline scroll padding. Not `scrollIntoView`, which also
 * scrolls the page to a scroller that is off screen; and focus alone is not
 * enough, because Chromium does not scroll a shadow-root scroller to a slotted
 * control that takes focus. The deltas are physical, so they hold in either
 * writing direction.
 */
export function revealInScroller(scroller: HTMLElement, item: Element): void {
  // Nothing to do unless the scroller measurably overflows (also covers
  // runtimes with no layout, where both sizes are absent).
  if (!(scroller.scrollWidth > scroller.clientWidth)) return;
  const room = Number.parseFloat(getComputedStyle(scroller).scrollPaddingInlineStart) || 0;
  const box = scroller.getBoundingClientRect();
  const target = item.getBoundingClientRect();
  const pastLeft = box.left + room - target.left;
  const pastRight = target.right - (box.right - room);
  if (pastLeft > 0) {
    scroller.scrollLeft -= Math.ceil(pastLeft);
  } else if (pastRight > 0) {
    scroller.scrollLeft += Math.ceil(pastRight);
  }
}
