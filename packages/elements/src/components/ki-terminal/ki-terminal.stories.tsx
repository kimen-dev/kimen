import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';
import type { KiTerminal } from './ki-terminal';

type Args = Pick<KiTerminal, 'command' | 'duration' | 'exitCode' | 'output' | 'status'>;

export default {
  title: 'Elements/ki-terminal',
  component: 'ki-terminal',
} satisfies Meta<Args>;

export const Success: StoryObj<Args> = {
  args: {
    command: 'npm run build',
    status: 'success',
    exitCode: 0,
    duration: 8400,
    output: 'Compiling\nBuilt the application.',
  },
  render: (args) => h('ki-terminal', args),
};
export const Running: StoryObj<Args> = {
  args: { command: 'npm test', output: 'Running tests…' },
  render: (args) => h('ki-terminal', args),
};
export const Error: StoryObj<Args> = {
  args: {
    command: 'npm test',
    status: 'error',
    exitCode: 1,
    output: '\u001b[31mOne test failed.\u001b[0m',
  },
  render: (args) => h('ki-terminal', args),
};
