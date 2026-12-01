import { expect, it, vi } from 'vitest';
import { type ActionEvent, catalogData, renderUiSpec, validateUiSpec } from '../src/index.js';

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
  ['ki-plan', { heading: 'Report', state: 'running' }, { state: 'failed' }, undefined],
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
    const onAction = vi.fn<(event: ActionEvent) => void>();
    const root = { component, props, ...(event ? { action: 'report' } : {}) };
    const actions = event ? ['report'] : [];
    expect(renderUiSpec({ version: 1, root, actions }, { surface, onAction }).ok).toBe(true);
    const element = surface.querySelector(component);
    expect(element).not.toBeNull();
    if (event) {
      const detail =
        event === 'ki-open-conversation'
          ? { id: 'one' }
          : event === 'ki-restore'
            ? { id: 'before' }
            : undefined;
      element?.dispatchEvent(new CustomEvent(event, { bubbles: true, detail }));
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

it('binds each plan decision to a different declared action', () => {
  const surface = document.createElement('main');
  const onAction = vi.fn<(event: ActionEvent) => void>();
  const props = {
    heading: 'Report',
    state: 'proposed',
    steps: '[{"text":"Read logs","state":"pending"}]',
  };
  const root = {
    component: 'ki-plan',
    props,
    action: { 'ki-plan-approve': 'approve', 'ki-plan-edit': 'edit', 'ki-plan-reject': 'reject' },
  };
  expect(
    renderUiSpec(
      { version: 1, root, actions: ['approve', 'edit', 'reject'] },
      { surface, onAction },
    ).ok,
  ).toBe(true);
  for (const event of Object.keys(root.action)) {
    surface.firstElementChild?.dispatchEvent(new CustomEvent(event, { bubbles: true }));
  }
  expect(onAction.mock.calls.map(([event]) => event)).toEqual(
    ['approve', 'edit', 'reject'].map((action) => ({ action, data: props, path: 'root' })),
  );
});

it.each([
  ['ki-checkpoint', { label: 'Before editing', restorable: true }, 'checkpoint-id'],
  [
    'ki-checkpoint',
    { label: 'Before editing', restorable: true, 'checkpoint-id': ' ' },
    'checkpoint-id',
  ],
  ['ki-plan', { state: 'proposed', steps: '[{"text":"Read logs","state":"finished"}]' }, 'steps'],
  [
    'ki-plan',
    { state: 'proposed', steps: '[{"text":"Read logs","state":"pending","detail":2}]' },
    'steps',
  ],
  ['ki-plan', { state: 'proposed', steps: '[]' }, 'steps'],
  ['ki-plan', { state: 'proposed' }, 'steps'],
])('rejects invalid decision targets for %s (%j)', (component, props, field) => {
  const root = { component, props };
  const report = validateUiSpec({ version: 1, root });
  expect(report.ok).toBe(false);
  expect(report.issues[0]?.path).toContain(`root.props.${field}`);
});
