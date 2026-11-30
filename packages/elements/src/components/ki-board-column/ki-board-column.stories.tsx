import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';

const meta: Meta = {
  title: 'Elements/ki-board-column',
  component: 'ki-board-column',
};
export default meta;
type Story = StoryObj;

const board = (overLimit: boolean) => (
  <ki-board label="Sprint">
    <ki-board-column columnId="todo" label="To do" addable>
      <ki-board-card cardId="plan" heading="Plan the release">
        <ki-badge slot="labels" size="xs">
          Docs
        </ki-badge>
      </ki-board-card>
    </ki-board-column>
    <ki-board-column columnId="doing" label="Doing" wipLimit={1}>
      <ki-board-card cardId="build" heading="Build the release" />
      {overLimit && <ki-board-card cardId="check" heading="Check the packages" />}
    </ki-board-column>
    <ki-board-column columnId="done" label="Done" />
  </ki-board>
);

export const Playground: Story = { render: () => board(false) };
export const OverLimit: Story = { render: () => board(true) };
export const Empty: Story = {
  render: () => (
    <ki-board label="Sprint">
      <ki-board-column label="To do" />
    </ki-board>
  ),
};
