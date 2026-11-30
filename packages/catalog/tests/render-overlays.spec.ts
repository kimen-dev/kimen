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
  [palette, 'ki-command', 'ki-command', 'settings'],
  [account, 'ki-menu-item', 'ki-select', 'profile'],
  [notifications, 'ki-notification', 'ki-select', '{"value":"deploy","id":"deploy"}'],
] as const)(
  'renders guarded overlay children and dispatches the selected value',
  (root, child, event, value) => {
    const surface = document.createElement('main');
    const onAction = vi.fn<(event: ActionEvent) => void>();
    const result = renderUiSpec({ version: 1, actions: ['pick'], root }, { surface, onAction });
    expect(result.ok).toBe(true);
    expect(surface.querySelector(`${root.component} > ${child}`)).not.toBeNull();
    const element = surface.querySelector<HTMLElement & { value: string }>(root.component);
    if (!element) throw new Error('Overlay did not render.');
    element.value = value;
    element.dispatchEvent(new CustomEvent(event));
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onAction.mock.calls[0]?.[0]).toMatchObject({
      action: 'pick',
      data: { value },
      path: 'root',
    });
  },
);

it('renders a guarded tour with an ID reference and end action', () => {
  const surface = document.createElement('main');
  const onAction = vi.fn<(event: ActionEvent) => void>();
  const root = {
    component: 'div',
    slots: { '': [{ component: 'ki-button', id: 'import', slots: { '': ['Import'] } }, tour] },
  };
  expect(renderUiSpec({ version: 1, actions: ['pick'], root }, { surface, onAction }).ok).toBe(
    true,
  );
  const target = surface.querySelector('ki-button');
  const step = surface.querySelector('ki-tour-step');
  expect(target?.id).toBeTruthy();
  expect(step?.getAttribute('for')).toBe(target?.id);
  const element = surface.querySelector<HTMLElement & { value: string }>('ki-tour');
  if (!element) throw new Error('Overlay did not render.');
  element.value = 'finish';
  element.dispatchEvent(new CustomEvent('ki-tour-end', { detail: { current: 0 } }));
  expect(onAction).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      action: 'pick',
      data: { current: 0, value: 'finish' },
    }),
  );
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
