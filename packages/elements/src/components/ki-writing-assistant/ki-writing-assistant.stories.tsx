import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';
import type { JSX } from '../../components';

const meta = {
  title: 'Elements/ki-writing-assistant',
  component: 'ki-writing-assistant',
  args: { suggestion: 'The release includes charts and tables.' },
} satisfies Meta<JSX.KiWritingAssistant>;

export default meta;
type Story = StoryObj<JSX.KiWritingAssistant>;

export const Playground: Story = {
  render: (args) => (
    <div>
      <ki-textarea id="playground-draft" label="Working draft" value="Charts are ready." />
      <ki-writing-assistant {...args} target="playground-draft" />
    </div>
  ),
};
export const Reviewing: Story = {
  args: { suggestion: 'The release includes charts and tables.' },
  render: (args) => (
    <div>
      <ki-textarea
        id="writing-story"
        label="Release summary"
        value="Charts and tables are ready."
      />
      <ki-writing-assistant {...args} target="writing-story" />
    </div>
  ),
};
