// @spec:185-ki-data-table
import { expect, it, vi } from 'vitest';
import type { ActionData } from '../src/action-detail.js';
import { catalogData } from '../src/index.js';
import { wireAction } from '../src/render.js';

const reports = [
  ['ki-chart', 'ki-select', { category: 42, series: false, value: 18.5 }],
  ['ki-conversation-list', 'ki-open-conversation', { id: 'release' }],
  ['ki-checkpoint', 'ki-restore', { id: 'before' }],
  ['ki-voice-input', 'ki-record-request', { action: 'start', maxDuration: 60 }],
  ['ki-voice-input', 'ki-record-request', { action: 'stop', maxDuration: 60 }],
  ['ki-transcript', 'ki-seek', { time: 12.5 }],
  ['ki-writing-assistant', 'ki-writing-action', { id: 'rewrite', value: 'Draft', requestId: 1 }],
  [
    'ki-writing-assistant',
    'ki-writing-action',
    { id: 'tone', option: 'formal', value: 'Draft', requestId: 2 },
  ],
  ['ki-board', 'ki-card-move', { id: 'ship', from: 'todo', to: 'done', index: 0 }],
  ['ki-calendar', 'ki-event-activate', { id: 'sync' }],
  ['ki-workflow', 'ki-node-activate', { id: 'classify' }],
  ['ki-artifact', 'ki-version-change', { heading: 'Report', kind: 'text', version: 2 }],
  ['ki-artifact', 'ki-download', { heading: 'Report', kind: 'text', version: 2 }],
  ['ki-artifact', 'ki-open', { heading: 'Report', kind: 'text', version: 2 }],
] as const;

it.each(reports)('S20 forwards only bounded %s %s fields (%j)', (tag, name, detail) => {
  const entry = catalogData.components[tag];
  const element = document.createElement(tag);
  const dispatch = vi.fn<(data: ActionData, detail?: ActionData) => void>();
  wireAction(
    element,
    entry,
    () => ({ inert: 'Authored prop' }),
    { [name]: 'report' },
    () => dispatch,
  );
  element.dispatchEvent(new CustomEvent(name, { detail: { ...detail, extra: { nested: true } } }));
  expect(dispatch).toHaveBeenCalledExactlyOnceWith(detail, detail);
});

it.each([
  { id: 'revise', option: false, value: 'Draft', requestId: 1 },
  { id: 'revise', value: 'x'.repeat(1_025), requestId: 1 },
  { id: 'revise', value: 'Draft', requestId: Infinity },
  {
    id: 'revise',
    get option() {
      throw new Error('Accessor should stay inert');
    },
    value: 'Draft',
    requestId: 1,
  },
])('S20 withholds malformed or oversized writing reports', (detail) => {
  const entry = catalogData.components['ki-writing-assistant'];
  const element = document.createElement('ki-writing-assistant');
  const dispatch = vi.fn();
  wireAction(
    element,
    entry,
    () => ({}),
    'report',
    () => dispatch,
  );
  element.dispatchEvent(new CustomEvent('ki-writing-action', { detail }));
  expect(dispatch).not.toHaveBeenCalled();
});

it('S20 keeps prop-derived action data for an event without a field declaration', () => {
  const entry = catalogData.components['ki-artifact'];
  const element = document.createElement('ki-artifact');
  const dispatch = vi.fn();
  wireAction(
    element,
    entry,
    () => ({ heading: 'Report' }),
    { 'ki-copy': 'copy' },
    () => dispatch,
  );
  element.dispatchEvent(new CustomEvent('ki-copy'));
  expect(dispatch).toHaveBeenCalledExactlyOnceWith({ heading: 'Report' });
});
