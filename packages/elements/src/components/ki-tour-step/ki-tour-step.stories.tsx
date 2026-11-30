import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';

const meta = {
  title: 'Elements/ki-tour-step',
  component: 'ki-tour-step',
  parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;

export const Playground: StoryObj = {
  render: () => (
    <div style={{ minBlockSize: 'var(--ki-size-surface-sm)' }}>
      <ki-button id="tour-import" size="sm" type="button">
        Import
      </ki-button>
      <ki-tour open>
        <ki-tour-step for="tour-import" heading="Import data">
          Choose a CSV.
        </ki-tour-step>
      </ki-tour>
    </div>
  ),
};
