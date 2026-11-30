import type { VisualGallery } from '../../../browser-tests/visual/galleries';
import type { KiDataTableColumn } from './ki-data-table.model';

export const deploymentColumns = [
  { key: 'name', label: 'Service', sortable: true },
  { key: 'environment', label: 'Environment', meta: true },
  { key: 'status', label: 'Status', type: 'status' },
  { key: 'owner', label: 'Owner', type: 'person' },
  { key: 'duration', label: 'Duration', type: 'number', sortable: true, unit: 's' },
  { key: 'trend', label: 'Latency', type: 'trend' },
] satisfies KiDataTableColumn[];

export const deployments = [
  {
    id: 'api',
    name: 'Billing API',
    environment: 'Production',
    status: 'Passed',
    owner: 'Ana García',
    duration: 142,
    trend: [3, 5, 4, 7],
  },
  {
    id: 'search',
    name: 'Search index',
    environment: 'Production',
    status: 'Failed',
    owner: 'Leo Martín',
    duration: 418,
    trend: [7, 5, 2, 4],
  },
  {
    id: 'auth',
    name: 'Auth service',
    environment: 'Staging',
    status: 'Running',
    owner: 'Sara Ruiz',
    duration: 63,
    trend: [2, 4, 3, 3],
  },
  {
    id: 'web',
    name: 'Web app',
    environment: 'Production',
    status: 'Passed',
    owner: 'Iván López',
    duration: 211,
    trend: [3, 2, 2, 2],
  },
  {
    id: 'notify',
    name: 'Notifications',
    environment: 'Staging',
    status: 'Queued',
    owner: 'Marta Gil',
    duration: 0,
    trend: [],
  },
  {
    id: 'gateway',
    name: 'MCP gateway',
    environment: 'Production',
    status: 'Passed',
    owner: 'Ana García',
    duration: 96,
    trend: [4, 3, 4, 5],
  },
];

export const filter = {
  key: 'status',
  label: 'Filter by status',
  options: ['Passed', 'Failed', 'Running', 'Queued'],
};
export const tones = {
  Passed: 'success',
  Failed: 'danger',
  Running: 'info',
  Queued: 'neutral',
} as const;

export default {
  width: 720,
  html: `<div style="display:grid;gap:var(--ki-layout-spacing-3xl);min-inline-size:0">
    <ki-data-table caption="Deployments" selectable activatable sticky-header page-size="4"
      columns='${JSON.stringify(deploymentColumns)}' rows='${JSON.stringify(deployments)}'
      filter='${JSON.stringify(filter)}' tones='${JSON.stringify(tones)}'
      row-actions='["Inspect","Re-run"]' bulk-actions='["Re-run","Cancel"]'>
      <ki-button slot="toolbar" variant="quaternary" size="sm" type="button">Export</ki-button>
    </ki-data-table>
    <ki-data-table caption="Recent imports" density="compact" loading
      columns='[{"key":"file","label":"File"},{"key":"records","label":"Records","type":"number"}]'
      rows='[{"id":"catalog","file":"Catalog","records":1024}]'></ki-data-table>
    <ki-data-table caption="Queued deployments" empty-label="No queued deployments"
      columns='[{"key":"file","label":"Service"}]' rows='[]'></ki-data-table>
  </div>`,
  prepare(wrapper) {
    const table = wrapper.querySelector('ki-data-table');
    const checkbox = table?.shadowRoot?.querySelectorAll('ki-checkbox')[1];
    if (!checkbox) throw new Error('Expected the first deployment checkbox');
    checkbox.click();
    return Promise.resolve();
  },
} satisfies VisualGallery;
