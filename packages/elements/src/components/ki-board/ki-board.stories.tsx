import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';
import type { KiBoardMoveDetail } from './ki-board';

const meta: Meta = {
  title: 'Elements/ki-board',
  component: 'ki-board',
};
export default meta;
type Story = StoryObj;

function confirmMove(event: CustomEvent<KiBoardMoveDetail>): void {
  if (!(event.currentTarget instanceof HTMLElement)) return;
  const { id, to, index } = event.detail;
  const card = event.currentTarget.querySelector(`ki-board-card[card-id="${CSS.escape(id)}"]`);
  const column = event.currentTarget.querySelector(
    `ki-board-column[column-id="${CSS.escape(to)}"]`,
  );
  if (!card || !column) return;
  const reference = Array.from(column.children).filter((child) => child !== card)[index] ?? null;
  column.insertBefore(card, reference);
}

const board = (overLimit: boolean) => (
  <ki-board label="Sprint" onKi-card-move={confirmMove}>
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
