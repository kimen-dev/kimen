import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';
import gallery from './gallery';

const meta = {
  title: 'Elements/ki-conversation-list',
  component: 'ki-conversation-list',
} satisfies Meta;

export default meta;

export const States: StoryObj = {
  render: () => <div innerHTML={gallery.html} />,
};
