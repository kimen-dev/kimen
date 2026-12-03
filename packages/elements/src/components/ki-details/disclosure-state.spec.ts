import { expect, it, vi } from 'vitest';
import { closeOpenDisclosures, reconcileOpenDisclosure } from './disclosure-state';

const closed = { isOpen: () => false, close: vi.fn() };

it('closes later initially open disclosures without notifying closed members', () => {
  const close = vi.fn();
  const open = { isOpen: () => true, close };
  reconcileOpenDisclosure(open, [closed, open], true);
  expect(close).toHaveBeenCalledExactlyOnceWith(true);
  expect(closed.close).not.toHaveBeenCalled();
});

it('closes only open peers when a user opens a disclosure', () => {
  const close = vi.fn();
  closeOpenDisclosures([closed, { isOpen: () => true, close }]);
  expect(close).toHaveBeenCalledExactlyOnceWith(false);
  expect(closed.close).not.toHaveBeenCalled();
});
