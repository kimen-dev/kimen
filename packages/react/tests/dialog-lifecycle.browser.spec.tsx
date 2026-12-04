// @spec:012-ki-dialog
import { createRef, type ComponentRef } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { KiDialog } from '../src/ki-dialog';

let fixture: HTMLElement;
let root: ReturnType<typeof createRoot>;

beforeEach(() => {
  fixture = document.createElement('main');
  document.body.append(fixture);
  root = createRoot(fixture);
});

afterEach(() => {
  root.unmount();
  fixture.remove();
});

it.each([false, true])(
  'S19 a reopen uses the callback from the same commit (previous callback: %s)',
  async (hadCallback) => {
    const ref = createRef<ComponentRef<typeof KiDialog>>();
    const old = vi.fn();
    const reopened = vi.fn();
    flushSync(() => {
      root.render(
        <KiDialog heading="Review A" ref={ref} open {...(hadCallback ? { onKiOpen: old } : {})} />,
      );
    });
    await expect.poll(() => ref.current?.shadowRoot?.querySelector('dialog')?.open).toBe(true);
    flushSync(() => {
      root.render(
        <KiDialog
          heading="Review A"
          ref={ref}
          open={false}
          {...(hadCallback ? { onKiOpen: old } : {})}
        />,
      );
    });
    await expect.poll(() => ref.current?.shadowRoot?.querySelector('dialog')?.open).toBe(false);
    old.mockClear();

    flushSync(() => {
      root.render(<KiDialog heading="Review B" ref={ref} open onKiOpen={reopened} />);
    });
    expect(old).not.toHaveBeenCalled();
    expect(reopened).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ detail: { openingId: 2 } }),
    );
  },
);
