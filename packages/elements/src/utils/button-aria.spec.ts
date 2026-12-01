import { expect, it } from 'vitest';

import { syncButtonAria } from './button-aria';

it('forwards a host name when the native control uses the host as its naming source', () => {
  const host = { ariaLabel: 'Send form' } as HTMLElement;
  const button = { ariaLabel: null } as HTMLElement;
  syncButtonAria(host, button, host.ariaLabel);
  expect(button.ariaLabel).toBe('Send form');
  syncButtonAria(host, button, null);
  expect(button.ariaLabel).toBeNull();
});
