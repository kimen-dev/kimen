import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';
import type { JSX } from '../../components';

const meta = {
  title: 'Elements/ki-voice-input',
  component: 'ki-voice-input',
  args: { capture: 'host' },
} satisfies Meta<JSX.KiVoiceInput>;

export default meta;
type Story = StoryObj<JSX.KiVoiceInput>;

export const Playground: Story = { render: (args) => h('ki-voice-input', args) };
export const Listening: Story = {
  args: { capture: 'host', state: 'listening', elapsed: 7, level: 0.62 },
  render: (args) => h('ki-voice-input', args),
};
export const Transcribing: Story = {
  args: { state: 'transcribing' },
  render: (args) => h('ki-voice-input', args),
};
