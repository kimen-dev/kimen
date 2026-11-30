import { h } from '@stencil/core';
import type { Meta, StoryObj } from '@stencil/storybook-plugin';
import { deploymentColumns, deployments, filter, tones } from './gallery';
import type { KiDataTable } from './ki-data-table';

type Args = Pick<KiDataTable, 'density' | 'selectable' | 'stickyHeader' | 'loading' | 'pageSize'>;

const meta = {
  title: 'Elements/ki-data-table',
  component: 'ki-data-table',
  args: { density: 'default', selectable: true, stickyHeader: true, loading: false, pageSize: 5 },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<Args>;

export const Deployments: Story = {
  render: (args) => (
    <ki-data-table
      {...args}
      caption="Deployments"
      searchLabel="Search deployments"
      activatable
      columns={deploymentColumns}
      rows={deployments}
      filter={filter}
      tones={tones}
      rowActions={['Inspect', 'Re-run']}
      bulkActions={['Re-run', 'Cancel']}
    >
      <ki-button slot="toolbar" size="sm" variant="quaternary" type="button">
        Export
      </ki-button>
    </ki-data-table>
  ),
};

export const CompactLoading: Story = {
  args: { density: 'compact', loading: true },
  render: (args) => (
    <ki-data-table
      {...args}
      caption="Deployments"
      columns={deploymentColumns}
      rows={deployments.slice(0, 1)}
      tones={tones}
    />
  ),
};

export const Empty: Story = {
  render: (args) => (
    <ki-data-table
      {...args}
      caption="Queued deployments"
      emptyLabel="No queued deployments"
      columns={deploymentColumns}
      rows={[]}
    />
  ),
};
