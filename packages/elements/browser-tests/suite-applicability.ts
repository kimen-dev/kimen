import { server } from 'vitest/browser';

/** Declare an assertion only in engines that expose the operation it exercises. */
export function browserCheckApplies(
  check: 'forced-colors' | 'reduced-transparency' | 'single-key-scroll',
): boolean {
  if (check === 'reduced-transparency') return server.browser === 'chromium';
  return server.browser !== 'webkit';
}
