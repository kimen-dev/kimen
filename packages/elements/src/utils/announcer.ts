const ATTRIBUTE = 'data-ki-announcer';

/**
 * Speaks a message politely through one shared, visually hidden live region
 * on the page. A component whose host carries a structural role cannot hold
 * the region itself, so it announces here instead.
 */
export function announce(message: string): void {
  if (typeof document === 'undefined') return;
  let region = document.body.querySelector<HTMLElement>(`:scope > [${ATTRIBUTE}]`);
  if (!region) {
    region = document.createElement('span');
    region.setAttribute(ATTRIBUTE, '');
    region.setAttribute('role', 'status');
    region.setAttribute('aria-live', 'polite');
    region.setAttribute('aria-atomic', 'true');
    Object.assign(region.style, {
      position: 'fixed',
      insetBlockStart: '0',
      insetInlineStart: '0',
      inlineSize: '1px',
      blockSize: '1px',
      overflow: 'hidden',
      clipPath: 'inset(50%)',
      whiteSpace: 'nowrap',
      pointerEvents: 'none',
    });
    document.body.append(region);
  }
  region.textContent = message;
}
