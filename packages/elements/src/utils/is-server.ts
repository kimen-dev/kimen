import { Build } from '@stencil/core';

/** Whether this component is running in Stencil's server renderer. */
export const isServer = !Build.isBrowser;

/** Read inherited markup direction before layout is available. */
export function isRtl(host: HTMLElement): boolean {
  return isServer
    ? host.closest('[dir]')?.getAttribute('dir')?.toLowerCase() === 'rtl'
    : getComputedStyle(host).direction === 'rtl';
}
