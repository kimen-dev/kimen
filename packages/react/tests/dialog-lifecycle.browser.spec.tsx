// @spec:012-ki-dialog
import { createRef, type ComponentRef } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { KiDialog } from '../src/ki-dialog';
import { KiPopover } from '../src/ki-popover';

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

it('S19 a nested popover and dialog keep their events with their own wrappers', async () => {
  const outer = createRef<ComponentRef<typeof KiDialog>>();
  const inner = createRef<ComponentRef<typeof KiDialog>>();
  const parentOpened = vi.fn();
  const parentClosed = vi.fn();
  const childOpened = vi.fn();
  const childClosed = vi.fn<(event: Event) => void>();
  flushSync(() => {
    root.render(
      <KiDialog
        ref={outer}
        heading="Outer decision"
        open
        onKiOpen={parentOpened}
        onKiClose={parentClosed}
      >
        <button type="button" id="dialog-popover-anchor">
          Help
        </button>
        <KiPopover for="dialog-popover-anchor">Review help</KiPopover>
        <KiDialog
          ref={inner}
          heading="Inner decision"
          onKiOpen={childOpened}
          onKiClose={childClosed}
        />
      </KiDialog>,
    );
  });
  await expect.poll(() => parentOpened.mock.calls.length).toBe(1);
  const host = outer.current;
  const child = inner.current;
  const popover = fixture.querySelector('ki-popover');
  if (!host || !child || !popover) throw new Error('Missing nested overlays');
  await expect.poll(() => popover.shadowRoot?.querySelector('[part~="surface"]')).toBeTruthy();
  await expect.poll(() => child.shadowRoot?.querySelector('dialog')).toBeTruthy();
  const bubbled = vi.fn<(event: Event) => void>();
  host.addEventListener('ki-open', bubbled);
  host.addEventListener('ki-close', bubbled);
  fixture.querySelector('button')?.click();
  await expect.poll(() => bubbled.mock.calls[0]?.[0].target).toBe(popover);

  await child.show();
  await expect.poll(() => childOpened.mock.calls.length).toBe(1);
  expect(bubbled.mock.calls.map(([event]) => event.target)).toEqual([popover, child]);
  const closed = new Promise((resolve) => {
    child.addEventListener('ki-close', resolve, { once: true });
  });
  await child.close();
  await closed;
  expect(childClosed.mock.calls[0]?.[0].target).toBe(child);
  expect(bubbled.mock.calls[2]?.[0].target).toBe(child);
  expect(parentOpened).toHaveBeenCalledTimes(1);
  expect(parentClosed).not.toHaveBeenCalled();
  expect(host.open).toBe(true);
});

it.each([
  { hadCallback: false, openFirst: true },
  { hadCallback: true, openFirst: true },
  { hadCallback: false, openFirst: false },
  { hadCallback: true, openFirst: false },
])(
  'S19 a reopen announces the committed props (previous callback: $hadCallback, open first: $openFirst)',
  async ({ hadCallback, openFirst }) => {
    const ref = createRef<ComponentRef<typeof KiDialog>>();
    const old = vi.fn();
    const reopened = vi.fn(() => ({
      heading: ref.current?.heading,
      description: ref.current?.description,
    }));
    flushSync(() => {
      root.render(
        <KiDialog
          heading="Review A"
          description="Decision A"
          ref={ref}
          open
          {...(hadCallback ? { onKiOpen: old } : {})}
        />,
      );
    });
    await expect.poll(() => ref.current?.shadowRoot?.querySelector('dialog')?.open).toBe(true);
    flushSync(() => {
      root.render(
        <KiDialog
          heading="Review A"
          description="Decision A"
          ref={ref}
          open={false}
          {...(hadCallback ? { onKiOpen: old } : {})}
        />,
      );
    });
    await expect.poll(() => ref.current?.shadowRoot?.querySelector('dialog')?.open).toBe(false);
    old.mockClear();

    flushSync(() => {
      root.render(
        openFirst ? (
          <KiDialog
            open
            heading="Review B"
            description="Decision B"
            ref={ref}
            onKiOpen={reopened}
          />
        ) : (
          <KiDialog
            heading="Review B"
            description="Decision B"
            open
            ref={ref}
            onKiOpen={reopened}
          />
        ),
      );
    });
    expect(old).not.toHaveBeenCalled();
    expect(reopened).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ detail: { openingId: 2 } }),
    );
    expect(reopened).toHaveReturnedWith({ heading: 'Review B', description: 'Decision B' });
  },
);
