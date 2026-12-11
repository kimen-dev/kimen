import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';
import type { KiSparkline } from './ki-sparkline';

type Args = Pick<KiSparkline, 'label' | 'values' | 'tone' | 'area' | 'type'>;

export default {
  title: 'Elements/ki-sparkline',
  component: 'ki-sparkline',
  args: {
    label: 'Runs, last 7 days',
    values: '8,9,10,9,12,13,16',
    tone: 'primary',
    area: true,
    type: 'line',
  },
} satisfies Meta<Args>;

export const Playground: StoryObj<Args> = {
  render: (args) =>
    h('ki-stat', { label: 'Runs', value: 16 }, h('ki-sparkline', { slot: 'chart', ...args })),
};
