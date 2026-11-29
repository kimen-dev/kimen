import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';
import type { JSX } from '../../components';
import { connectChipGroupDemos, recipientsDemo, sortByDemo } from '../../examples/chip-group';

const meta = {
  title: 'Elements/ki-chip-group',
  component: 'ki-chip-group',
} satisfies Meta<JSX.KiChipGroup>;

export default meta;

export const Recipients: StoryObj<JSX.KiChipGroup> = {
  parameters: { docs: { source: { code: recipientsDemo } } },
  render: () => <div innerHTML={recipientsDemo} />,
  play: ({ canvasElement }) => {
    connectChipGroupDemos(canvasElement);
  },
};

export const Reorderable: StoryObj<JSX.KiChipGroup> = {
  name: 'Sort by',
  parameters: { docs: { source: { code: sortByDemo } } },
  render: () => <div innerHTML={sortByDemo} />,
  play: ({ canvasElement }) => {
    connectChipGroupDemos(canvasElement);
  },
};
