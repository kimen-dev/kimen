import { expect } from 'vitest';
import type { Locator } from 'vitest/browser';

// DOM matchers read document.activeElement, which is retargeted to the host
// when focus is inside a shadow root.
export async function expectFocused(locator: Locator): Promise<void> {
  await expect.poll(() => locator.query()?.matches(':focus')).toBe(true);
}

// A blocked submission leaves Firefox's validation bubble over the page until
// the invalid control loses focus, and removing the focused control does not
// blur it: the bubble then swallows the next test's clicks wherever it covers
// the page. Call this before tearing a fixture down.

/** Blurs the focused element, down through open shadow roots. */
export function releaseFocus(): void {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement;
  }
  if (active instanceof HTMLElement) {
    active.blur();
  }
}
