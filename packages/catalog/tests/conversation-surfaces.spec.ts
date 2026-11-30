import { expect, it, vi } from 'vitest';
import { catalogData, renderUiSpec, validateUiSpec } from '../src/index.js';

const entries = [
  [
    'ki-conversation-list',
    { current: 'one', items: '[{"id":"one","title":"Report","updated":0}]' },
    { items: [] },
    'ki-open-conversation',
  ],
  [
    'ki-checkpoint',
    { label: 'Before editing', 'checkpoint-id': 'before', restorable: true },
    { time: '14:02' },
    'ki-restore',
  ],
  ['ki-context-meter', { used: 40, max: 100 }, { used: '40', max: 100 }, 'ki-compact'],
  ['ki-plan', { heading: 'Report', state: 'proposed' }, { state: 'failed' }, 'ki-plan-action'],
  ['ki-plan-step', { text: 'Read logs', state: 'done' }, { state: 'running' }, undefined],
  [
    'ki-file-card',
    { name: 'Report.csv', action: 'remove' },
    { name: 'Report.csv', action: 'share' },
    'ki-file-action',
  ],
  [
    'ki-prompt-input',
    { label: 'Ask', triggers: '[{"char":"@","label":"Files"}]' },
    { label: 'Ask', triggers: 2 },
    undefined,
  ],
] as const;

it.each(entries)(
  'renders guarded %s specs and rejects an invalid prop',
  (component, props, invalid, event) => {
    const surface = document.createElement('main');
    const onAction = vi.fn();
    const root = { component, props, ...(event ? { action: 'report' } : {}) };
    const actions = event ? ['report'] : [];
    expect(renderUiSpec({ version: 1, root, actions }, { surface, onAction }).ok).toBe(true);
    const element = surface.querySelector(component);
    expect(element).not.toBeNull();
    if (event) {
      element?.dispatchEvent(new CustomEvent(event, { bubbles: true }));
      expect(onAction).toHaveBeenCalledOnce();
    }
    expect(validateUiSpec({ version: 1, root: { component, props: invalid } }).ok).toBe(false);
  },
);

it('keeps suggestion requests in the application and Send and Stop in the guarded catalog', () => {
  expect(Object.keys(catalogData.components['ki-prompt-input'].events).sort()).toEqual([
    'ki-stop',
    'ki-submit',
  ]);
});
