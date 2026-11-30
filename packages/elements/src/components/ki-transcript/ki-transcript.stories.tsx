import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';
import type { JSX } from '../../components';

const meta = {
  title: 'Elements/ki-transcript',
  component: 'ki-transcript',
  args: {
    searchable: true,
    segments: [{ start: 0, end: 4, speaker: 'Ana', text: 'Ready to start?' }],
  },
} satisfies Meta<JSX.KiTranscript>;

export default meta;
type Story = StoryObj<JSX.KiTranscript>;

export const Playground: Story = { render: (args) => h('ki-transcript', args) };
export const Searchable: Story = {
  args: {
    searchable: true,
    segments: [{ start: 0, end: 4, speaker: 'Ana', text: 'Ready to start?' }],
  },
  render: (args) => h('ki-transcript', args),
};
