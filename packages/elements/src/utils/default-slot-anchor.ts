type AnchorCandidate = Pick<Element, 'getAttribute' | 'localName' | 'namespaceURI'>;

/** Find the authored destination among the host's direct children. */
export function defaultSlotAnchor(children: HTMLCollection): HTMLAnchorElement | undefined;
export function defaultSlotAnchor<T extends AnchorCandidate>(children: Iterable<T>): T | undefined;
export function defaultSlotAnchor(
  children: Iterable<AnchorCandidate>,
): AnchorCandidate | undefined {
  for (const child of children) {
    if (
      child.localName === 'a' &&
      child.namespaceURI === 'http://www.w3.org/1999/xhtml' &&
      child.getAttribute('href') !== null &&
      !child.getAttribute('slot')
    ) {
      return child;
    }
  }
  return undefined;
}

export function watchDefaultSlotAnchor(
  host: HTMLElement,
  update: (anchor: HTMLAnchorElement | undefined) => void,
): MutationObserver {
  const read = () => {
    update(defaultSlotAnchor(host.children));
  };
  const observer = new MutationObserver(read);
  observer.observe(host, {
    childList: true,
    subtree: true,
    attributeFilter: ['href', 'slot', 'aria-current'],
  });
  read();
  return observer;
}

export function isNativeAnchorCurrent(anchor: HTMLAnchorElement | undefined): boolean {
  return anchor?.matches('[aria-current]:not([aria-current="false"])') ?? false;
}

export function isNativeAnchorFocusVisible(
  anchor: HTMLAnchorElement | undefined,
  event?: FocusEvent,
): boolean {
  if (!anchor || (event && (event.type !== 'focusin' || event.target !== anchor))) return false;
  return anchor.matches(':focus-visible');
}
