import { expect, it, vi } from 'vitest';
import { KiCalendar } from './ki-calendar';

vi.mock('@stencil/core', () => ({
  Build: { isBrowser: true },
  Component: () => vi.fn(),
  Element: () => vi.fn(),
  Event: () => vi.fn(),
  Listen: () => vi.fn(),
  Prop: () => vi.fn(),
  State: () => vi.fn(),
}));

it('keeps the active view private so the trace recorder cannot mistake the calendar for a shadow root', () => {
  const calendar = new KiCalendar();
  // The recorder uses the presence of host and mode as its ShadowRoot check.
  Reflect.set(calendar, 'host', {});
  expect('host' in calendar && 'mode' in calendar).toBe(false);
});
