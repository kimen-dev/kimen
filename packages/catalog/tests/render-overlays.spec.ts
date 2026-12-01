import { expect, it, vi } from 'vitest';
import { type ActionEvent, renderUiSpec } from '../src/index.js';

const palette = {
  component: 'ki-command-palette',
  action: 'pick',
  slots: {
    '': [{ component: 'ki-command', props: { value: 'settings' }, slots: { '': ['Settings'] } }],
  },
};
const account = {
  component: 'ki-user-menu',
  action: 'pick',
  props: { name: 'Mars', theme: 'system' },
  slots: {
    '': [{ component: 'ki-menu-item', props: { value: 'profile' }, slots: { '': ['Profile'] } }],
  },
};
const notifications = {
  component: 'ki-notification-center',
  action: 'pick',
  slots: {
    '': [{ component: 'ki-notification', props: { value: 'deploy', heading: 'Deployment' } }],
  },
};
const tour = {
  component: 'ki-tour',
  action: 'pick',
  slots: {
    '': [
      {
        component: 'ki-tour-step',
        props: { for: 'import', heading: 'Import data' },
        slots: { '': ['Choose a CSV.'] },
      },
    ],
  },
};

it.each([
  [palette, 'ki-command', 'ki-command', { id: 'settings' }],
  [account, 'ki-menu-item', 'ki-select', { value: 'profile' }],
  [notifications, 'ki-notification', 'ki-select', { value: 'retry', id: 'deploy' }],
  [notifications, 'ki-notification', 'ki-select', { value: 'mark-all-read', readIds: ['deploy'] }],
] as const)(
  'renders guarded %j children and dispatches their projected selection',
  (root, child, event, detail) => {
    const surface = document.createElement('main');
    const onAction = vi.fn<(event: ActionEvent) => void>();
    const result = renderUiSpec({ version: 1, actions: ['pick'], root }, { surface, onAction });
    expect(result.ok).toBe(true);
    expect(surface.querySelector(`${root.component} > ${child}`)).not.toBeNull();
    surface
      .querySelector(root.component)
      ?.dispatchEvent(new CustomEvent(event, { detail: { ...detail, extra: 'ignored' } }));
    expect(onAction).toHaveBeenCalledTimes(1);
    const report = onAction.mock.calls[0]?.[0];
    expect(report).toMatchObject({ action: 'pick', path: 'root' });
    expect(report?.data).toEqual(detail);
    expect(report?.detail).toEqual(detail);
  },
);

it('renders a guarded tour with an ID reference and reports navigation and completion', () => {
  const surface = document.createElement('main');
  const onAction = vi.fn<(event: ActionEvent) => void>();
  const root = {
    component: 'div',
    slots: {
      '': [
        { component: 'ki-button', id: 'import', slots: { '': ['Import'] } },
        { ...tour, action: { 'ki-step-change': 'pick', 'ki-tour-end': 'end' } },
      ],
    },
  };
  expect(
    renderUiSpec({ version: 1, actions: ['pick', 'end'], root }, { surface, onAction }).ok,
  ).toBe(true);
  const target = surface.querySelector('ki-button');
  const step = surface.querySelector('ki-tour-step');
  expect(target?.id).toBeTruthy();
  expect(step?.getAttribute('for')).toBe(target?.id);
  const element = surface.querySelector('ki-tour');
  const navigation = { current: 0, target: target?.id };
  const completion = { current: 0, reason: 'finish' };
  element?.dispatchEvent(
    new CustomEvent('ki-step-change', { detail: { ...navigation, current: -1 } }),
  );
  element?.dispatchEvent(
    new CustomEvent('ki-tour-end', { detail: { ...completion, reason: 'unknown' } }),
  );
  expect(onAction).not.toHaveBeenCalled();
  element?.dispatchEvent(new CustomEvent('ki-step-change', { detail: navigation }));
  element?.dispatchEvent(new CustomEvent('ki-tour-end', { detail: completion }));
  expect(onAction).toHaveBeenCalledTimes(2);
  expect(onAction).toHaveBeenNthCalledWith(
    1,
    expect.objectContaining({
      action: 'pick',
      data: navigation,
      detail: navigation,
    }),
  );
  expect(onAction).toHaveBeenNthCalledWith(
    2,
    expect.objectContaining({
      action: 'end',
      data: completion,
      detail: completion,
    }),
  );
});

it.each([
  [palette, 'ki-command', { id: 'x'.repeat(1_025) }],
  [account, 'ki-select', { value: false }],
  [notifications, 'ki-select', { value: 'retry', id: 1 }],
  [notifications, 'ki-select', { value: 'mark-all-read', readIds: Array(101).fill('id') }],
] as const)('rejects invalid selection details for %j', (root, event, detail) => {
  const surface = document.createElement('main');
  const onAction = vi.fn<(event: ActionEvent) => void>();
  expect(renderUiSpec({ version: 1, actions: ['pick'], root }, { surface, onAction }).ok).toBe(
    true,
  );
  surface.querySelector(root.component)?.dispatchEvent(new CustomEvent(event, { detail }));
  expect(onAction).not.toHaveBeenCalled();
});

it.each([
  [{ ...palette, props: { 'global-shortcut': true } }, 'document-wide shortcut'],
  [{ ...account, props: { ...account.props, theme: 'sepia' } }, 'invalid scheme'],
  [{ ...account, props: { ...account.props, avatar: '/sensitive' } }, 'property-only avatar'],
  [
    { ...account, props: { ...account.props, 'avatar-src': 'data:text/plain,no' } },
    'invalid avatar URL',
  ],
  [{ ...notifications, props: { filter: 'bogus' } }, 'invalid feed filter'],
  [tour, 'missing local target'],
])('rejects invalid overlay input (%s)', (root) => {
  const surface = document.createElement('main');
  expect(renderUiSpec({ version: 1, actions: ['pick'], root }, { surface }).ok).toBe(false);
  expect(surface.childElementCount).toBe(0);
});

it.each([
  [palette, { component: 'ki-command', props: { value: 'blank' } }],
  [palette, { component: 'ki-command', props: { value: 'blank' }, slots: { '': ['  '] } }],
  [
    palette,
    {
      component: 'ki-command',
      props: { value: 'hidden', hidden: true },
      slots: { '': ['Hidden'] },
    },
  ],
  [palette, { component: 'ki-button', slots: { '': ['Ignored'] } }],
  [palette, 'Ignored text'],
  [account, { component: 'ki-menu-item', props: { value: 'pin', type: 'checkbox' } }],
  [account, { component: 'ki-menu-item', props: { value: 'view', type: 'radio' } }],
  [account, { component: 'ki-button', slots: { '': ['Ignored'] } }],
  [notifications, { component: 'ki-button', slots: { '': ['Ignored'] } }],
  [tour, { component: 'ki-button', slots: { '': ['Ignored'] } }],
])('rejects unusable children in %s', (overlay, child) => {
  const surface = document.createElement('main');
  const root = {
    component: 'div',
    slots: {
      '': [
        { component: 'ki-button', id: 'import', slots: { '': ['Import'] } },
        { ...overlay, slots: { '': [child] } },
      ],
    },
  };
  expect(renderUiSpec({ version: 1, actions: ['pick'], root }, { surface }).ok).toBe(false);
  expect(surface.childElementCount).toBe(0);
});
