import { expect } from 'vitest';
import type { Locator } from 'vitest/browser';

// The frame's activeElement is retargeted to a host for shadow controls.
export async function expectFocused(locator: Locator): Promise<void> {
  await expect.poll(() => locator.query()?.matches(':focus')).toBe(true);
}
