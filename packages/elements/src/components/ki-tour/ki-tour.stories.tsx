import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';

const meta = {
  title: 'Elements/ki-tour',
  component: 'ki-tour',
  parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;

export const Playground: StoryObj = {
  render: () => (
    <div style={{ minBlockSize: 'var(--ki-size-surface-sm)' }}>
      <ki-button id="new-run" type="button" size="sm">
        New run
      </ki-button>
      <ki-button id="import-data" type="button" size="sm" variant="outline">
        Import data
      </ki-button>
      <ki-button id="share-data" type="button" size="sm" variant="outline">
        Share
      </ki-button>
      <ki-tour open current={1}>
        <ki-tour-step for="new-run" heading="Start a run">
          Create a new run.
        </ki-tour-step>
        <ki-tour-step for="import-data" heading="Bring your own data">
          Import a CSV or connect a database.
        </ki-tour-step>
        <ki-tour-step for="share-data" heading="Share what you learned">
          Invite your workspace to view the run.
        </ki-tour-step>
      </ki-tour>
    </div>
  ),
};
