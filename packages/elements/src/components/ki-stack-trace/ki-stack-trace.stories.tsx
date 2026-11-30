import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';
import type { JSX } from '../../components';

const meta = {
  title: 'Elements/ki-stack-trace',
  component: 'ki-stack-trace',
  args: { trace: 'Error: broken\n    at run (src/task.ts:5:2)' },
} satisfies Meta<JSX.KiStackTrace>;

export default meta;
type Story = StoryObj<JSX.KiStackTrace>;

export const Playground: Story = { render: (args) => h('ki-stack-trace', args) };
export const RuntimeFrames: Story = {
  args: {
    trace: 'Error: broken\n    at run (src/task.ts:5:2)\n    at runTest (node:internal/task:2:1)',
  },
  render: (args) => h('ki-stack-trace', args),
};
