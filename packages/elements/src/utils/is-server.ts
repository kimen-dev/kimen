import { Build } from '@stencil/core';

/** Whether this component is running in Stencil's server renderer. */
export const isServer = !Build.isBrowser;

/** Read inherited markup direction before layout is available. */
export function isRtl(host: HTMLElement): boolean {
  const direction = isServer
    ? host.closest('[dir]')?.getAttribute('dir')
    : getComputedStyle(host).direction;
  return direction?.toLowerCase() === 'rtl';
}
