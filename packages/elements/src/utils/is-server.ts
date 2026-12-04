import { Build } from '@stencil/core';

/** Whether this component is running in Stencil's server renderer. */
export const isServer = !Build.isBrowser;
