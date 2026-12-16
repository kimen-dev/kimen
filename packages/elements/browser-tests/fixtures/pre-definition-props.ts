import { onTestFinished } from 'vitest';

import { chartExamples } from '../../src/components/ki-chart/chart-example';
import { deploymentColumns, deployments } from '../../src/components/ki-data-table/gallery';

type Tag = keyof HTMLElementTagNameMap;
type Read = (host: HTMLElement) => boolean;
interface Fixture {
  setup(host: HTMLElement): Record<string, unknown> | Promise<Record<string, unknown>>;
  read?: Read;
  companions?: readonly Tag[];
  afterMount?: Read;
}

function example<K extends Tag>(
  _tag: K,
  props: Partial<HTMLElementTagNameMap[K]>,
  read?: Read,
  prepare?: (host: HTMLElement) => void,
): Fixture {
  return {
    setup(host) {
      prepare?.(host);
      return props;
    },
    ...(read && { read }),
  };
}

const contains =
  (...strings: string[]): Read =>
  (host) =>
    strings.every((text) => host.shadowRoot?.textContent.includes(text));
const has =
  (selector: string): Read =>
  (host) =>
    Boolean(host.shadowRoot?.querySelector(selector));
const attributes = (values: Record<string, string>) => (host: HTMLElement) => {
  for (const [name, value] of Object.entries(values)) host.setAttribute(name, value);
};

const emailSchema = {
  type: 'object',
  properties: { email: { type: 'string', title: 'Email', format: 'email' } },
  required: ['email'],
} as const;

const sourceSchema = {
  type: 'object',
  properties: { source: { type: 'string', title: 'Source' } },
  required: ['source'],
} as const;

const chart = (props: Partial<HTMLKiChartElement>, read?: Read) => example('ki-chart', props, read);
const chartHasData = has('[part="plot"] svg');
const hills = new URL('../../src/components/ki-image/fixtures/hills.svg?no-inline', import.meta.url)
  .href;

// Values come from the component galleries, stories, docs and browser specs.
// A fixture can supply related props together when they share one rendered state.
export const upgradeFixtures: Partial<Record<string, Fixture[]>> = {
  'ki-board': [
    example(
      'ki-board',
      {
        columns: [{ id: 'todo', label: 'To do' }],
        cards: [{ id: 'plan', title: 'Plan', column: 'todo' }],
      },
      has('ki-board-column ki-board-card'),
    ),
  ],
  'ki-calendar': [
    example(
      'ki-calendar',
      {
        events: [{ id: 'review', title: 'Design review', start: '2026-11-18T14:30' }],
      },
      contains('Design review'),
      attributes({ date: '2026-11-18' }),
    ),
  ],
  'ki-chart': [
    chart(
      {
        ...chartExamples['bar-list'],
        type: 'bar-list',
        allowedUrlOrigins: ['https://example.com'],
        data: {
          rows: [
            {
              name: 'Search across the documentation and examples',
              value: 12840,
              url: 'https://example.com/#examples',
            },
          ],
        },
      },
      has('a[href="https://example.com/#examples"]'),
    ),
    chart({ ...chartExamples.histogram, type: 'histogram' }, chartHasData),
    chart({ ...chartExamples.combo, type: 'combo' }, chartHasData),
    chart({ ...chartExamples.radar, type: 'radar' }, chartHasData),
    chart({ ...chartExamples.sankey, type: 'sankey' }, chartHasData),
    chart({ ...chartExamples.scatter, type: 'scatter', size: { field: 'duration' } }, chartHasData),
    chart({ ...chartExamples.tracker, type: 'tracker' }, contains('Operational', 'Degraded')),
    chart(
      {
        ...chartExamples.bar,
        type: 'bar',
        data: { source: 'weekly-runs' },
        resolveSource: () => chartExamples.single.data.rows,
      },
      chartHasData,
    ),
  ],
  'ki-checkbox-group': [
    {
      setup(host: HTMLElement): { value: string[] } {
        host.innerHTML = '<ki-checkbox value="mentions">Mentions</ki-checkbox>';
        return { value: ['mentions'] };
      },
      companions: ['ki-checkbox'],
      afterMount: (host) => host.querySelector('ki-checkbox')?.checked === true,
    },
  ],
  'ki-code-block': [example('ki-code-block', { writeClipboard: () => Promise.resolve() })],
  'ki-combobox': [
    example(
      'ki-combobox',
      { value: ['bug', 'search'] },
      contains('bug', 'search'),
      attributes({ multiple: '', 'allow-custom': '', label: 'Labels' }),
    ),
  ],
  'ki-command-palette': [
    example(
      'ki-command-palette',
      {
        commands: [{ id: 'deploy', label: 'Deploy Billing API' }],
      },
      contains('Deploy Billing API'),
      attributes({ open: '' }),
    ),
  ],
  'ki-context-meter': [
    example(
      'ki-context-meter',
      { segments: [{ label: 'Files', value: 52100 }] },
      contains('Files'),
      attributes({ used: '128000', max: '200000' }),
    ),
  ],
  'ki-conversation-list': [
    example(
      'ki-conversation-list',
      {
        items: [{ id: 'release', title: 'Release notes', updated: 1, pinned: true }],
      },
      contains('Release notes'),
    ),
  ],
  'ki-copy-button': [
    example(
      'ki-copy-button',
      { writeClipboard: () => Promise.resolve() },
      undefined,
      attributes({ value: 'invite' }),
    ),
  ],
  'ki-data-table': [
    example(
      'ki-data-table',
      {
        columns: deploymentColumns,
        rows: deployments,
        rowActions: ['Inspect', 'Re-run'],
        bulkActions: ['Re-run', 'Cancel'],
      },
      contains('Billing API', 'Inspect', 'Cancel'),
      attributes({ selectable: '' }),
    ),
  ],
  'ki-file-card': [
    {
      async setup(host: HTMLElement): Promise<{ thumbnailBlob: Blob }> {
        host.setAttribute('name', 'weekly-report.md');
        const canvas = host.ownerDocument.createElement('canvas');
        canvas.width = canvas.height = 1;
        const thumbnailBlob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob((blob) => {
            if (blob) resolve(blob);
            else reject(new Error('Could not encode preview'));
          });
        });
        return { thumbnailBlob };
      },
      read: has('img[src^="blob:"]'),
    },
  ],
  'ki-file-tree': [example('ki-file-tree', { files: [{ path: 'main.ts' }] }, contains('main.ts'))],
  'ki-file-upload': [
    example(
      'ki-file-upload',
      {
        files: [{ name: 'incidents-q3.csv', size: 1900000, status: 'uploading', progress: 62 }],
      },
      contains('incidents-q3.csv'),
    ),
  ],
  'ki-filter-bar': [
    example(
      'ki-filter-bar',
      {
        filters: [
          {
            key: 'status',
            label: 'Status',
            options: [{ value: 'failed', label: 'Failed' }],
            multiple: true,
          },
        ],
        timeRanges: [
          { value: 'all', label: 'Any time' },
          { value: 'week', label: 'Last week' },
        ],
        value: { status: ['failed'], search: '', timeRange: 'week' },
      },
      contains('Status: Failed', 'Last week'),
    ),
  ],
  'ki-form': [
    example(
      'ki-form',
      { schema: emailSchema, value: { email: 'alex@example.org' } },
      (host) => host.shadowRoot?.querySelector('ki-input')?.value === 'alex@example.org',
    ),
  ],
  'ki-json-viewer': [
    example(
      'ki-json-viewer',
      { value: { tool: 'search', count: 3 } },
      contains('tool', 'search'),
      attributes({ expand: '2' }),
    ),
  ],
  'ki-lightbox': [
    example(
      'ki-lightbox',
      {
        items: [
          { id: 'hills', src: hills, alt: 'Low green hills', caption: 'View from the ridge' },
        ],
      },
      contains('View from the ridge'),
      attributes({ open: '' }),
    ),
  ],
  'ki-list': [
    {
      setup(host: HTMLElement): { value: string[] } {
        host.setAttribute('selection', 'multiple');
        host.innerHTML = '<ki-list-item value="email">Email</ki-list-item>';
        return { value: ['email'] };
      },
      companions: ['ki-list-item'],
      afterMount: (host) => Boolean(host.querySelector('ki-list-item[aria-selected="true"]')),
    },
  ],
  'ki-meter': [
    example(
      'ki-meter',
      {
        thresholds: [{ at: 90, tone: 'warning', status: 'Near the monthly limit' }],
      },
      contains('Near the monthly limit'),
      attributes({ value: '92', max: '100' }),
    ),
  ],
  'ki-notification-center': [
    example(
      'ki-notification-center',
      {
        items: [
          { id: 'mention', title: 'Ana mentioned you', group: 'Today', read: false, mention: true },
        ],
      },
      contains('Ana mentioned you'),
      attributes({ open: '' }),
    ),
  ],
  'ki-plan': [
    example(
      'ki-plan',
      { steps: [{ text: 'Read', state: 'done' }] },
      (host) => host.shadowRoot?.querySelector('ki-plan-step')?.text === 'Read',
    ),
  ],
  // Mention triggers and the suggestions composer affect interaction.
  'ki-prompt-input': [example('ki-prompt-input', { triggers: [] })],
  'ki-sidebar': [
    {
      setup(host: HTMLElement): { preference: { storageKey: string } } {
        const storageKey = 'pre-definition-props';
        const key = `kimen.sidebar:${storageKey}`;
        const storage = host.ownerDocument.defaultView?.localStorage;
        const previous = storage?.getItem(key);
        storage?.setItem(key, 'true');
        onTestFinished(() => {
          if (previous == null) storage?.removeItem(key);
          else storage?.setItem(key, previous);
        });
        host.setAttribute('collapsible', '');
        return { preference: { storageKey } };
      },
      read: has('[part="toggle"][aria-expanded="false"]'),
    },
  ],
  'ki-sparkline': [
    example(
      'ki-sparkline',
      { values: [5, 8, 7, 9] },
      has('svg[role="img"]'),
      attributes({ label: 'Runs, last seven days' }),
    ),
  ],
  'ki-stack-trace': [
    example(
      'ki-stack-trace',
      { resolveFrameHref: () => '/source/save.ts#L34' },
      (host) => host.shadowRoot?.querySelector('ki-link')?.href === '/source/save.ts#L34',
      attributes({ trace: 'at save (src/actions/save.ts:34:2)' }),
    ),
  ],
  'ki-stat': [
    example(
      'ki-stat',
      { format: { style: 'currency', currency: 'USD' }, deltaFormat: { style: 'percent' } },
      contains('$84.00', '12%'),
      attributes({ value: '84', delta: '-0.12', lang: 'en-US' }),
    ),
  ],
  'ki-suggestions': [
    {
      setup(host: HTMLElement): { composer: HTMLTextAreaElement } {
        const composer = host.ownerDocument.createElement('textarea');
        host.ownerDocument.body.append(composer);
        return { composer };
      },
    },
  ],
  'ki-terminal': [
    example('ki-terminal', { lines: ['starting', 'compiled'] }, contains('starting\ncompiled')),
  ],
  'ki-test-results': [
    example(
      'ki-test-results',
      {
        suites: [
          {
            name: 'Chart',
            tests: [
              {
                name: 'Failing test',
                status: 'failed',
                error: { message: 'Assertion failed', stack: 'at check (chart.ts:4:2)' },
              },
            ],
          },
        ],
        resolveFrameHref: () => '/source/chart.ts#L4',
      },
      contains('Failing test', 'Assertion failed'),
    ),
  ],
  'ki-time-slot-picker': [
    example(
      'ki-time-slot-picker',
      {
        slots: [{ start: '2026-12-01T09:00:00Z', available: true }],
      },
      contains('09:00'),
      attributes({ 'time-zone': 'UTC', locale: 'en-GB' }),
    ),
  ],
  'ki-tour': [
    example(
      'ki-tour',
      {
        steps: [{ target: 'create', heading: 'Create a run', body: 'Start a new run.' }],
      },
      contains('Create a run'),
      (host) => {
        const target = host.ownerDocument.createElement('button');
        target.id = 'create';
        target.textContent = 'New run';
        host.ownerDocument.body.append(target);
        host.setAttribute('open', '');
      },
    ),
  ],
  'ki-transcript': [
    example(
      'ki-transcript',
      {
        segments: [{ start: 0, end: 4, speaker: 'Ana', text: 'Ready to start?' }],
      },
      contains('Ready to start?'),
    ),
  ],
  'ki-user-menu': [
    example(
      'ki-user-menu',
      { avatar: 'AG' },
      has('button[aria-label$=", AG"]'),
      attributes({ name: 'Ada Lovelace' }),
    ),
  ],
  'ki-wizard': [
    example(
      'ki-wizard',
      {
        steps: [
          { id: 'data', label: 'Data source', schema: sourceSchema },
          { id: 'review', label: 'Review' },
        ],
      },
      contains('Data source', 'Review'),
    ),
  ],
  'ki-wizard-step': [
    example(
      'ki-wizard-step',
      { schema: sourceSchema },
      (host) => host.shadowRoot?.querySelector('ki-input')?.label === 'Source',
    ),
  ],
  'ki-workflow': [
    example(
      'ki-workflow',
      {
        nodes: [
          { id: 'ticket', type: 'Trigger', title: 'New ticket', x: 0, y: 0 },
          {
            id: 'classify',
            type: 'Agent',
            title: 'Classify ticket',
            x: 240,
            y: 64,
            status: 'running',
          },
        ],
        edges: [{ from: 'ticket', to: 'classify', label: 'Urgent', state: 'active' }],
      },
      contains('New ticket', 'Classify ticket', 'Urgent'),
      attributes({ 'list-view': '' }),
    ),
  ],
  'ki-writing-assistant': [
    example(
      'ki-writing-assistant',
      {
        actions: [],
        versions: ['Charts are ready.', 'Charts and tables are ready.'],
      },
      contains('2 of 2'),
      (host) => {
        const editor = host.ownerDocument.createElement('textarea');
        editor.id = 'draft';
        editor.value = 'Charts and tables are ready.';
        host.ownerDocument.body.append(editor);
        host.setAttribute('for', editor.id);
      },
    ),
  ],
};
