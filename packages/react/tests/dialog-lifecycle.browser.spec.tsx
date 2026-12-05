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

it.each(['omitted', 'undefined'] as const)(
  'S15 S17 releases React control of open and restores configuration defaults (%s)',
  async (release) => {
    const ref = createRef<ComponentRef<typeof KiDialog>>();
    const released =
      release === 'undefined'
        ? { open: undefined, closeOnBackdrop: undefined, fullscreen: undefined }
        : {};
    flushSync(() => {
      root.render(
        <KiDialog ref={ref} heading="Review changes" open closeOnBackdrop fullscreen="always" />,
      );
    });
    const dialog = ref.current;
    if (!dialog) throw new Error('Missing dialog');
    await expect
      .poll(() => dialog.shadowRoot?.querySelector('dialog')?.matches(':modal'))
      .toBe(true);

    flushSync(() => {
      root.render(<KiDialog ref={ref} heading="Review changes" open={false} />);
      root.render(<KiDialog ref={ref} heading="Review changes" {...released} />);
    });
    expect(dialog.open).toBe(true);
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(dialog.closeOnBackdrop).toBe(false);
    expect(dialog.fullscreen).toBe('never');

    await dialog.close();
    flushSync(() => {
      root.render(<KiDialog ref={ref} heading="Read the update" {...released} />);
    });
    expect(dialog.open).toBe(false);
    await dialog.show();
    expect(dialog.shadowRoot?.querySelector('dialog')?.matches(':modal')).toBe(true);
  },
);

it.each(['omitted', 'undefined'] as const)(
  'S15 S17 withdraws a pending React opening when open is released (%s)',
  async (release) => {
    const ref = createRef<ComponentRef<typeof KiDialog>>();
    const opened = vi.fn();
    const released = release === 'undefined' ? { open: undefined } : {};
    const render = (visibility: { open?: boolean | undefined }) => {
      flushSync(() => {
        root.render(
          <KiDialog ref={ref} heading="Review changes" onKiOpen={opened} {...visibility} />,
        );
      });
    };
    render({ open: false });
    const dialog = ref.current;
    if (!dialog) throw new Error('Missing dialog');
    await expect.poll(() => dialog.shadowRoot?.querySelector('dialog')).toBeTruthy();

    render({ open: true });
    expect(dialog.open).toBe(true);
    render(released);
    await new Promise<number>((resolve) => {
      requestAnimationFrame(resolve);
    });
    expect(dialog.open).toBe(false);
    expect(dialog.hasAttribute('open')).toBe(false);
    expect(dialog.shadowRoot?.querySelector('dialog')?.matches(':modal')).toBe(false);
    expect(opened).not.toHaveBeenCalled();

    render({ open: true });
    const explicit = dialog.show();
    render(released);
    await explicit;
    expect(dialog.open).toBe(true);
    expect(opened).toHaveBeenCalledTimes(1);

    render({ open: false });
    render(released);
    expect(dialog.open).toBe(true);
    expect(dialog.shadowRoot?.querySelector('dialog')?.matches(':modal')).toBe(true);
  },
);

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
    const veto = vi.fn((event: Event) => {
      event.preventDefault();
    });
    const reopened = vi.fn(() => {
      const shadow = ref.current?.shadowRoot;
      const native = shadow?.querySelector('dialog');
      if (!shadow || !native) throw new Error('Missing native dialog at open');
      native.dispatchEvent(new Event('cancel', { cancelable: true }));
      return {
        heading: ref.current?.heading,
        description: ref.current?.description,
        name: shadow.getElementById(native.getAttribute('aria-labelledby') ?? '')?.textContent,
        describedBy: shadow.getElementById(native.getAttribute('aria-describedby') ?? '')
          ?.textContent,
        fullscreen: native.hasAttribute('data-fullscreen'),
      };
    });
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
            fullscreen="always"
            ref={ref}
            onKiOpen={reopened}
            onKiClose={veto}
          />
        ) : (
          <KiDialog
            heading="Review B"
            description="Decision B"
            fullscreen="always"
            open
            ref={ref}
            onKiOpen={reopened}
            onKiClose={veto}
          />
        ),
      );
    });
    expect(old).not.toHaveBeenCalled();
    await expect.poll(() => reopened.mock.calls.length).toBe(1);
    expect(reopened).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ detail: { openingId: 2 } }),
    );
    expect(reopened).toHaveReturnedWith({
      heading: 'Review B',
      description: 'Decision B',
      name: 'Review B',
      describedBy: 'Decision B',
      fullscreen: true,
    });
    expect(veto).toHaveBeenCalledWith(
      expect.objectContaining({
        cancelable: true,
        detail: { reason: 'escape', openingId: 2, phase: 'request' },
      }),
    );
    expect(ref.current?.shadowRoot?.querySelector('dialog')?.open).toBe(true);
  },
);

it.each([true, false])(
  'S25 reconciles the parent’s open prop after an accepted fullscreen dismissal (parent keeps open: %s)',
  async (keepOpen) => {
    const ref = createRef<ComponentRef<typeof KiDialog>>();
    const opened = vi.fn();
    const closed = vi.fn();
    const render = (heading: string, stayOpen: boolean) => {
      root.render(
        <KiDialog
          ref={ref}
          heading={heading}
          fullscreen="always"
          open={stayOpen}
          onKiOpen={opened}
          onKiClose={closed}
        />,
      );
    };

    flushSync(() => {
      render('Review decision', true);
    });
    await expect.poll(() => opened.mock.calls.length).toBe(1);
    const panel = ref.current?.shadowRoot?.querySelector('dialog');
    if (!panel) throw new Error('Missing native dialog');
    panel.dispatchEvent(new Event('cancel', { cancelable: true }));
    await expect.poll(() => ref.current?.open).toBe(false);

    flushSync(() => {
      render('Updated heading', keepOpen);
    });
    await expect.poll(() => panel.matches(':modal')).toBe(keepOpen);
    await expect.poll(() => opened.mock.calls.length).toBe(keepOpen ? 2 : 1);
    expect(ref.current?.heading).toBe('Updated heading');
    expect(closed).toHaveBeenCalledTimes(1);
  },
);

it('S25 accepts a fullscreen close when the host rerenders inside the request', async () => {
  const ref = createRef<ComponentRef<typeof KiDialog>>();
  const opened = vi.fn();
  const onKiClose = vi.fn(() => {
    flushSync(() => {
      render('Updated heading');
    });
  });
  function render(heading: string) {
    root.render(
      <KiDialog
        ref={ref}
        heading={heading}
        open
        fullscreen="always"
        onKiOpen={opened}
        onKiClose={onKiClose}
      />,
    );
  }
  flushSync(() => {
    render('Review decision');
  });
  await expect.poll(() => opened.mock.calls.length).toBe(1);
  const dialog = ref.current;
  const panel = dialog?.shadowRoot?.querySelector('dialog');
  if (!dialog || !panel) throw new Error('Missing native dialog');
  const closed = new Promise((resolve) => {
    panel.addEventListener('close', resolve, { once: true });
  });

  panel.dispatchEvent(new Event('cancel', { cancelable: true }));
  expect(dialog.heading).toBe('Updated heading');
  expect(dialog.open).toBe(false);
  await closed;
  expect(panel.matches(':modal')).toBe(false);
  expect(onKiClose).toHaveBeenCalledTimes(1);
  expect(opened).toHaveBeenCalledTimes(1);
});
