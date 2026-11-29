/** Whitespace-only text in a slot does not occupy a content region. */
export function slotHasContent(event: Event): boolean {
  const slot = event.currentTarget as HTMLSlotElement;
  return slot
    .assignedNodes({ flatten: true })
    .some((node) => node.nodeType === Node.ELEMENT_NODE || Boolean(node.textContent?.trim()));
}
