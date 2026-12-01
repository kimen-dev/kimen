import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';
import gallery from './gallery';

const meta = { title: 'Elements/ki-plan-step', component: 'ki-plan-step' } satisfies Meta;

export default meta;

export const States: StoryObj = {
  render: () => <div innerHTML={gallery.html} />,
};
