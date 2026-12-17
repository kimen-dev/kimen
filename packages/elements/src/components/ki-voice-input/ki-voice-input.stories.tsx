import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';
import type { JSX } from '../../components';
import { connectVoiceInputDemos } from '../../examples/voice-input';

const meta = {
  title: 'Elements/ki-voice-input',
  component: 'ki-voice-input',
  args: { capture: 'host' },
} satisfies Meta<JSX.KiVoiceInput>;

export default meta;
type Story = StoryObj<JSX.KiVoiceInput>;

const play: NonNullable<Story['play']> = ({ canvasElement }) => {
  connectVoiceInputDemos(canvasElement);
};

export const Playground: Story = {
  render: (args) => h('ki-voice-input', args),
  play,
};
export const Listening: Story = {
  args: { capture: 'host', state: 'listening', elapsed: 7, level: 0.62 },
  render: (args) => h('ki-voice-input', args),
  play,
};
export const Transcribing: Story = {
  args: { state: 'transcribing' },
  render: (args) => h('ki-voice-input', args),
};
