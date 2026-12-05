// @spec:012-ki-dialog
import { afterEach, expect, it, vi } from 'vitest';
import { createApp, h } from 'vue';
import { KiDialog } from '../src/ki-dialog';
import { KiPopover } from '../src/ki-popover';

let fixture: HTMLElement | undefined;
let app: ReturnType<typeof createApp> | undefined;

afterEach(() => {
  app?.unmount();
  fixture?.remove();
});

it('S19 a nested popover and dialog bubble without notifying the parent wrapper', async () => {
  fixture = document.createElement('main');
  document.body.append(fixture);
  const parentOpened = vi.fn<(event: Event) => void>();
  const parentClosed = vi.fn<(event: Event) => void>();
  const childOpened = vi.fn<(event: Event) => void>();
  const childClosed = vi.fn<(event: Event) => void>();
  app = createApp({
    render: () =>
      h(
        KiDialog,
        { open: true, heading: 'Outer', 'onKi-open': parentOpened, 'onKi-close': parentClosed },
        () => [
          h('button', { id: 'vue-popover-anchor', type: 'button' }, 'Help'),
          h(KiPopover, { for: 'vue-popover-anchor' }, () => 'Review help'),
          h(KiDialog, { heading: 'Inner', 'onKi-open': childOpened, 'onKi-close': childClosed }),
        ],
      ),
  });
  app.mount(fixture);
  const [parent, child] = fixture.querySelectorAll('ki-dialog');
  const popover = fixture.querySelector('ki-popover');
  if (!parent || !child || !popover) throw new Error('Missing nested overlays');
  await expect.poll(() => parentOpened.mock.calls.length).toBe(1);
  await expect.poll(() => popover.shadowRoot?.querySelector('[part~="surface"]')).toBeTruthy();
  await expect.poll(() => child.shadowRoot?.querySelector('dialog')).toBeTruthy();

  const bubbled = vi.fn<(event: Event) => void>();
  parent.addEventListener('ki-open', bubbled);
  parent.addEventListener('ki-close', bubbled);
  fixture.querySelector('button')?.click();
  await expect.poll(() => bubbled.mock.calls[0]?.[0].target).toBe(popover);
  await child.show();
  await expect.poll(() => childOpened.mock.calls[0]?.[0].target).toBe(child);
  await child.close();
  await expect.poll(() => childClosed.mock.calls[0]?.[0].target).toBe(child);

  expect(bubbled.mock.calls.map(([event]) => [event.type, event.target])).toEqual([
    ['ki-open', popover],
    ['ki-open', child],
    ['ki-close', child],
  ]);
  expect(parentOpened).toHaveBeenCalledTimes(1);
  expect(parentClosed).not.toHaveBeenCalled();
  expect(parent.open).toBe(true);
});
