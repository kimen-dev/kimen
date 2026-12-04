// A control collapses its label box while the default slot is empty. The
// state must hold from the first frame and follow every edit:
// - slotchange fires only after the first render inserts the slot, so the
//   light DOM is read directly before it, or a labelled control would paint
//   one frame without its label and then grow;
// - slotchange reports a change of the assigned nodes, never of their text:
//   an assigned text node edited in place (Lit, Angular, `node.data = …`)
//   fires none, so a light-DOM observer covers those edits.

/** Whether the default slot holds an element or text that is not only whitespace. */
function defaultSlotFilled(host: HTMLElement): boolean {
  const slot = host.shadowRoot?.querySelector<HTMLSlotElement>('slot:not([name])');
  const nodes = slot
    ? slot.assignedNodes({ flatten: typeof MutationObserver !== 'undefined' })
    : [...host.childNodes].filter((node) => !(node as Element).slot);
  return nodes.some(
    (node) =>
      node.nodeType === Node.ELEMENT_NODE ||
      (node.nodeType === Node.TEXT_NODE && Boolean(node.textContent?.trim())),
  );
}

/** Report whether the default slot is filled, now and on every change. Returns the cleanup. */
export function watchDefaultSlot(host: HTMLElement, report: (filled: boolean) => void): () => void {
  const sync = (): void => {
    report(defaultSlotFilled(host));
  };
  sync();
  if (typeof MutationObserver === 'undefined') return () => undefined;
  const observer = new MutationObserver(sync);
  observer.observe(host, { characterData: true, childList: true, subtree: true });
  host.shadowRoot?.addEventListener('slotchange', sync);
  return () => {
    observer.disconnect();
    host.shadowRoot?.removeEventListener('slotchange', sync);
  };
}
