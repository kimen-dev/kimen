import { describe, expect, it, vi } from 'vitest';
import { resolveSlotFocusableTargets } from '../ki-dialog/ki-dialog.focus';

describe('drawer focus across forwarded slots', () => {
  it('includes the projected navigation links and preserves their reading order', () => {
    const link = (href: string) => ({
      localName: 'a',
      getAttribute: () => null,
      hasAttribute: (name: string) => name === 'href',
      querySelectorAll: () => [],
      href,
    });
    const overview = link('/overview');
    const runs = link('/runs');
    const navigation = {
      localName: 'nav',
      getAttribute: () => null,
      hasAttribute: () => false,
      querySelectorAll: () => [overview, runs],
    };
    const assignedElements = vi.fn(({ flatten }: { flatten?: boolean }) =>
      flatten ? [navigation] : [],
    );
    const slot = { assignedElements } as unknown as HTMLSlotElement;

    expect(resolveSlotFocusableTargets(slot)).toEqual([overview, runs]);
    expect(assignedElements).toHaveBeenCalledWith({ flatten: true });
  });
});
