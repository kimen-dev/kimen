type Child = Pick<Element, 'localName' | 'getAttribute'>;

export function isAnchorChild(child: Child, slots: readonly string[]): boolean {
  return (
    child.localName === 'a' &&
    child.getAttribute('href') !== null &&
    slots.includes(child.getAttribute('slot') ?? '')
  );
}

export function anchorChild(host: HTMLElement, slot?: string): HTMLAnchorElement | undefined;
export function anchorChild<T extends Child>(children: Iterable<T>, slot?: string): T | undefined;
export function anchorChild(
  hostOrChildren: HTMLElement | Iterable<Child>,
  slot = '',
): Child | undefined {
  const children = 'children' in hostOrChildren ? hostOrChildren.children : hostOrChildren;
  for (const child of children) {
    if (isAnchorChild(child, [slot])) return child;
  }
  return undefined;
}

export function observeAnchorChildren(host: HTMLElement, update: () => void): MutationObserver {
  const observer = new MutationObserver((records) => {
    if (records.some(({ target }) => target === host || target.parentNode === host)) update();
  });
  observer.observe(host, { childList: true, subtree: true, attributeFilter: ['href', 'slot'] });
  update();
  return observer;
}
