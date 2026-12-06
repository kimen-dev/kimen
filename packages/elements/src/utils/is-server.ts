import { Build } from '@stencil/core';

/** Whether this component is running in Stencil's server renderer. */
export const isServer = !Build.isBrowser;

/** Resolve direction when handling keyboard input in the browser. */
export function isRtl(host: HTMLElement): boolean {
  return getComputedStyle(host).direction === 'rtl';
}
