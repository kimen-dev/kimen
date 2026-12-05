import { expect } from 'vitest';
import type { Locator } from 'vitest/browser';
import { activeElementThroughShadow } from '../src/utils/shadow-focus';

// DOM matchers read document.activeElement, which is retargeted to the host
// when focus is inside a shadow root.
export async function expectFocused(subject: Element | Locator): Promise<void> {
  await expect
    .poll(() => {
      const target = 'query' in subject ? subject.query() : subject;
      return !!target && activeElementThroughShadow(target.ownerDocument) === target;
    })
    .toBe(true);
}

// A blocked submission leaves Firefox's validation bubble over the page until
// the invalid control loses focus, and removing the focused control does not
// blur it: the bubble then swallows the next test's clicks wherever it covers
// the page. Call this before tearing a fixture down.

/** Blurs the focused element, down through open shadow roots. */
export function releaseFocus(): void {
  const active = activeElementThroughShadow(document);
  if (active instanceof HTMLElement) {
    active.blur();
  }
}
