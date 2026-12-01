import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';
import type { JSX } from '../../components';

const meta = {
  title: 'Elements/ki-test-results',
  component: 'ki-test-results',
  args: {
    runner: 'vitest',
    suites: [{ name: 'Scales', tests: [{ name: 'rounds ticks', status: 'passed', duration: 12 }] }],
  },
} satisfies Meta<JSX.KiTestResults>;

export default meta;
type Story = StoryObj<JSX.KiTestResults>;

export const Playground: Story = { render: (args) => h('ki-test-results', args) };
export const Failure: Story = {
  args: {
    suites: [
      {
        name: 'Chart scales',
        tests: [{ name: 'caps the axis', status: 'failed', error: 'Expected 8, received 10' }],
      },
    ],
  },
  render: (args) => h('ki-test-results', args),
};
