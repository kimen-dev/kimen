import { afterEach, expect, it, vi } from 'vitest';
import { KiLightbox } from './ki-lightbox';

vi.mock('@stencil/core', () => ({
  Build: { isBrowser: true },
  Component: () => vi.fn(),
  Element: () => vi.fn(),
  Event: () => vi.fn(),
  Listen: () => vi.fn(),
  Method: () => vi.fn(),
  Prop: () => vi.fn(),
  State: () => vi.fn(),
  Watch: () => vi.fn(),
}));

afterEach(() => vi.unstubAllGlobals());

it('allows a new opening while the previous dialog close notification is queued', async () => {
  const viewer = new KiLightbox();
  viewer.items = [
    { src: '/dunes.webp', alt: 'Dunes' },
    { src: '/coast.webp', alt: 'Coast' },
  ];
  viewer.open = true;
  const dialog = {
    open: true,
    close() {
      this.open = false;
      return Promise.resolve();
    },
  };
  Reflect.set(viewer, 'dialog', dialog);
  const frames: FrameRequestCallback[] = [];
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => frames.push(callback));
  const notifyClose = Reflect.get(viewer, 'closed') as (event: unknown) => void;

  await viewer.hide();
  expect(viewer.open).toBe(false);
  await viewer.show(1);
  notifyClose({ target: dialog, stopPropagation: vi.fn() });
  // The new outer state has not rendered into the inner dialog yet.
  for (const frame of frames) frame(0);

  expect(viewer.index).toBe(1);
  expect(viewer.open).toBe(true);
});

it('does not let a queued native close dismiss the next opening', async () => {
  const viewer = new KiLightbox();
  viewer.items = [
    { src: '/dunes.webp', alt: 'Dunes' },
    { src: '/coast.webp', alt: 'Coast' },
  ];
  viewer.open = true;
  const dialog = { open: false };
  Reflect.set(viewer, 'dialog', dialog);
  const notifyClose = Reflect.get(viewer, 'closed') as (event: unknown) => void;

  await viewer.show(1);
  notifyClose({ target: dialog, stopPropagation: vi.fn() });

  expect(viewer.index).toBe(1);
  expect(viewer.open).toBe(true);
});
