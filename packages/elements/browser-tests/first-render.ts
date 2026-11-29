/**
 * Resolves with the computed display of a shadow part as the component's
 * first render inserts it, before any slotchange can schedule a second
 * render. Mutation observers run before slotchange events in the same
 * microtask checkpoint, so this reads what the first frame paints. Call it
 * before the element is connected.
 */
export function partDisplayAtFirstRender(element: HTMLElement, part: string): Promise<string> {
  const root = element.shadowRoot;
  if (!root) throw new Error(`${element.localName} has no shadow root before it renders`);
  return new Promise((resolve) => {
    const observer = new MutationObserver(() => {
      const node = root.querySelector(`[part="${part}"]`);
      if (!node) return;
      observer.disconnect();
      resolve(getComputedStyle(node).display);
    });
    observer.observe(root, { childList: true, subtree: true });
  });
}
