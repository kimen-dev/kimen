import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';

const meta = {
  title: 'Elements/ki-time-slot-picker',
  component: 'ki-time-slot-picker',
} satisfies Meta;
export default meta;

export const Playground: StoryObj = {
  render: () =>
    h('ki-time-slot-picker', {
      label: 'Book a demo',
      locale: 'en-GB',
      timeZone: 'Europe/Madrid',
      timeZones: 'Europe/Madrid,UTC',
      slots: [
        { start: '2026-12-01T08:00:00Z', available: true },
        { start: '2026-12-01T08:30:00Z', available: false },
        { start: '2026-12-01T09:00:00Z', available: true },
        { start: '2026-12-01T09:30:00Z', available: true },
        { start: '2026-12-02T09:00:00Z', available: true },
        { start: '2026-12-03T09:00:00Z', available: false },
      ],
      value: '2026-12-01T09:00:00Z',
    }),
};
