// @spec:263-kimen-a2ui-catalog
import { beforeEach, expect, it, vi } from 'vitest';

import type { A2uiActionMessage } from '../src/index.js';

import {
  A2UI_BASIC_CATALOG_IDS,
  A2UI_RENDERER_CAPABILITIES,
  A2UI_V1_BASIC_CATALOG_IDS,
  createA2uiAdapter,
} from '../src/index.js';

const catalogId = 'https://kimen.dev/a2ui/catalogs/kimen/v1.json';
const surfaceId = 'shipment';
let surface: HTMLElement;

beforeEach(() => {
  document.body.replaceChildren();
  surface = document.createElement('main');
  document.body.append(surface);
});

const create = (version: string, id = catalogId) => ({
  version,
  createSurface: { surfaceId, catalogId: id },
});
const update = (version: string, components: readonly unknown[]) => ({
  version,
  updateComponents: { surfaceId, components },
});
const data = (version: string, path: string, value: unknown) => ({
  version,
  updateDataModel: { surfaceId, path, value },
});
const input = { id: 'editor', component: 'ki-input', props: { label: 'Destination' } };
const dialog = {
  id: 'terms',
  component: 'ki-dialog',
  props: { heading: 'Shipping terms' },
  slots: { '': [{ text: 'Ships weekly' }], footer: ['footer-label'] },
};
const footer = { id: 'footer-label', component: 'p', slots: { '': [{ text: 'Terms' }] } };
const progress = {
  id: 'status',
  component: 'ki-progress',
  props: { label: 'Uploads', value: 30, shape: 'circular' },
};
const root = {
  id: 'root',
  component: 'ki-stack',
  slots: { '': ['editor', 'terms', 'status'] },
};

it.each(['1.0', 'v0.9.1', 'v0.9'])('S2 advertises and renders the extension in %s', (version) => {
  for (const { value } of A2UI_RENDERER_CAPABILITIES) {
    expect(Object.values(value)[0]?.supportedCatalogIds).toContain(catalogId);
  }
  const adapter = createA2uiAdapter({ surface });
  expect(adapter.apply(create(version)).ok).toBe(true);
  expect(adapter.apply(update(version, [root, input, dialog, footer, progress]))).toMatchObject({
    ok: true,
    degradations: [],
  });
  expect(surface.querySelector('ki-input')?.getAttribute('label')).toBe('Destination');
  expect(surface.querySelector('ki-dialog')?.getAttribute('heading')).toBe('Shipping terms');
  expect(surface.querySelector('ki-dialog p[slot="footer"]')?.textContent).toBe('Terms');
  expect(surface.querySelector('ki-progress')?.getAttribute('value')).toBe('30');
  expect(surface.querySelector('ki-progress')?.getAttribute('shape')).toBe('circular');
});

it('S3 mixes basic and Kimen components by their 1.0 catalog IDs', () => {
  const adapter = createA2uiAdapter({ surface });
  const basic = A2UI_V1_BASIC_CATALOG_IDS[0] ?? '';
  expect(adapter.apply(create('1.0', basic)).ok).toBe(true);
  const component = { ...input, '@catalogId': catalogId };
  expect(
    adapter.apply(
      update('1.0', [
        { id: 'root', component: 'Column', children: [input.id, 'label'] },
        component,
        { id: 'label', component: 'Text', text: 'Basic text' },
      ]),
    ).ok,
  ).toBe(true);
  expect(surface.querySelector('ki-stack ki-input')).not.toBeNull();
  expect(surface.querySelector('ki-markdown')?.textContent).toBe('Basic text');
});

it.each([
  [{ id: 'unattached', component: 'Text' }, 'unknown-component'],
  [{ ...input, props: { ...input.props, bogus: 'x' } }, 'unknown-property'],
  [{ ...input, events: { click: { event: { name: 'changed' } } } }, 'undeclared-event'],
  [{ ...progress, props: { ...progress.props, shape: 'other' } }, 'invalid-prop-type'],
  [{ ...progress, props: {} }, 'missing-required-prop'],
  [
    { id: 'status', component: 'ki-image', props: { src: 'javascript:example()', alt: 'Photo' } },
    'url-scheme',
  ],
])('S4 rejects invalid extension data atomically (%j)', (component, rule) => {
  const adapter = createA2uiAdapter({ surface });
  expect(adapter.apply(create('1.0')).ok).toBe(true);
  expect(adapter.apply(update('1.0', [root, input, dialog, footer, progress])).ok).toBe(true);
  const previous = surface.firstElementChild;
  const rejected = adapter.apply(update('1.0', [component]));
  expect(rejected.ok).toBe(false);
  expect(rejected.diagnostics[0]?.rule).toBe(rule);
  expect(surface.firstElementChild).toBe(previous);
});

it('S4 does not evaluate accessor properties from the wire', () => {
  const adapter = createA2uiAdapter({ surface });
  expect(adapter.apply(create('1.0')).ok).toBe(true);
  const getter = vi.fn(() => 'Destination');
  const props: Record<string, unknown> = {};
  Object.defineProperty(props, 'label', { enumerable: true, get: getter });
  expect(adapter.apply(update('1.0', [{ ...input, id: 'root', props }]))).toMatchObject({
    ok: false,
  });
  expect(getter).not.toHaveBeenCalled();
  expect(surface.firstElementChild).toBeNull();
});

it('S5 routes bindings on distinct declared events back to the component', () => {
  const onAction = vi.fn<(event: A2uiActionMessage) => void>();
  const adapter = createA2uiAdapter({ surface, onAction, actions: ['decide'] });
  expect(adapter.apply(create('1.0')).ok).toBe(true);
  expect(
    adapter.apply(
      update('1.0', [
        {
          id: 'root',
          component: 'ki-confirmation',
          props: {
            action: 'ship',
            heading: 'Ship now?',
            'approve-label': 'Ship',
            'deny-label': 'Wait',
          },
          events: {
            'ki-approve': { event: { name: 'decide', context: { decision: 'ship' } } },
            'ki-deny': { event: { name: 'decide', context: { decision: 'wait' } } },
          },
        },
      ]),
    ).ok,
  ).toBe(true);
  expect(adapter.apply(data('1.0', '/unrelated', true)).ok).toBe(true);
  surface.firstElementChild?.dispatchEvent(new Event('ki-deny'));
  expect(onAction).toHaveBeenCalledOnce();
  expect(onAction.mock.calls[0]?.[0]).toMatchObject({
    action: {
      name: 'decide',
      sourceComponentId: 'root',
      context: { decision: 'wait' },
    },
    version: '1.0',
  });
});

it.each([
  ['1.0', '@path'],
  ['v0.9.1', 'path'],
])(
  'S6 applies model changes without replacing edited or focused controls in %s',
  (version, pathKey) => {
    const adapter = createA2uiAdapter({ surface });
    expect(adapter.apply(create(version)).ok).toBe(true);
    expect(adapter.apply(data(version, '/count', 30)).ok).toBe(true);
    const boundProgress = {
      ...progress,
      props: { ...progress.props, value: { [pathKey]: '/count' } },
    };
    expect(adapter.apply(update(version, [root, input, dialog, footer, boundProgress])).ok).toBe(
      true,
    );
    const field = surface.querySelector<HTMLElement & { value: string }>('ki-input');
    const overlay = surface.querySelector('ki-dialog');
    const indicator = surface.querySelector('ki-progress');
    if (field === null) throw new Error('editor did not render');
    field.tabIndex = 0;
    field.focus();
    field.value = 'unsent destination';
    field.dispatchEvent(new Event('input'));
    expect(document.activeElement).toBe(field);

    expect(adapter.apply(data(version, '/count', 60)).ok).toBe(true);
    expect(surface.querySelector('ki-progress')).toBe(indicator);
    expect(indicator?.getAttribute('value')).toBe('60');
    expect(surface.querySelector('ki-dialog')).toBe(overlay);
    expect(document.activeElement).toBe(field);
    expect(field.value).toBe('unsent destination');
    expect(adapter.apply(data(version, '/count', 'bad')).ok).toBe(false);
    expect(indicator?.getAttribute('value')).toBe('60');
  },
);

it.each([
  ['1.0', A2UI_V1_BASIC_CATALOG_IDS[0] ?? ''],
  ['v0.9.1', A2UI_BASIC_CATALOG_IDS[0] ?? ''],
])('S7 leaves extension-only types outside the %s basic catalog', (version, basic) => {
  const adapter = createA2uiAdapter({ surface });
  expect(adapter.apply(create(version, basic)).ok).toBe(true);
  expect(adapter.apply(update(version, [{ ...progress, id: 'root' }]))).toMatchObject({
    ok: true,
    degradations: [{ componentType: 'ki-progress', reason: 'unmapped-type' }],
  });
  expect(surface.querySelector('ki-progress')).toBeNull();
});

it('S2 resolves dialog command references within the extension surface', () => {
  const adapter = createA2uiAdapter({ surface });
  expect(adapter.apply(create('1.0')).ok).toBe(true);
  expect(
    adapter.apply(
      update('1.0', [
        { ...root, slots: { '': ['opener', dialog.id] } },
        {
          id: 'opener',
          component: 'ki-button',
          props: { command: 'show-modal', commandfor: dialog.id },
          slots: { '': [{ text: 'Read terms' }] },
        },
        { ...dialog, slots: { '': [{ text: 'Terms' }] } },
      ]),
    ).ok,
  ).toBe(true);
  const target = surface.querySelector('ki-dialog');
  expect(target?.id).toBeTruthy();
  expect(target?.id).not.toBe(dialog.id);
  expect(surface.querySelector('ki-button')?.getAttribute('commandfor')).toBe(target?.id);
});

it('S6 applies text-only slot changes and guards conflicting state writes', () => {
  const adapter = createA2uiAdapter({ surface });
  expect(adapter.apply(create('1.0')).ok).toBe(true);
  expect(adapter.apply(data('1.0', '/', { status: 'Packing', destination: 'Depot' })).ok).toBe(
    true,
  );
  expect(
    adapter.apply(
      update('1.0', [
        { ...root, slots: { '': [input.id, 'status-label'] } },
        { ...input, props: { ...input.props, value: { '@path': '/destination' } } },
        { id: 'status-label', component: 'p', slots: { '': [{ text: { '@path': '/status' } }] } },
      ]),
    ).ok,
  ).toBe(true);
  const control = surface.querySelector<HTMLElement & { value: string }>('ki-input');
  const label = surface.querySelector('p');
  if (control === null || label === null) throw new Error('surface did not render');
  control.value = 'Draft';
  control.dispatchEvent(new Event('input'));
  expect(adapter.apply(data('1.0', '/status', 'Dispatched')).ok).toBe(true);
  expect(surface.querySelector('p')).toBe(label);
  expect(label.textContent).toBe('Dispatched');
  const rejected = adapter.apply(data('1.0', '/', { status: 'Lost', destination: 'Other depot' }));
  expect(rejected.ok).toBe(false);
  expect(control.value).toBe('Draft');
  expect(label.textContent).toBe('Dispatched');
});

it('S5 routes an action by component identity after a local chip reorder', () => {
  const onAction = vi.fn<(event: A2uiActionMessage) => void>();
  const adapter = createA2uiAdapter({ surface, onAction });
  expect(adapter.apply(create('1.0')).ok).toBe(true);
  const chips = ['first', 'second'].map((id) => ({
    id,
    component: 'ki-chip',
    events: { 'ki-activate': { event: { name: 'choose' } } },
  }));
  expect(
    adapter.apply(
      update('1.0', [
        { id: 'root', component: 'ki-chip-group', slots: { '': ['first', 'second'] } },
        ...chips,
      ]),
    ).ok,
  ).toBe(true);
  const group = surface.querySelector('ki-chip-group');
  const first = group?.firstElementChild;
  if (group === null || first === undefined || first === null)
    throw new Error('chips did not render');
  group.append(first);
  group.dispatchEvent(new Event('ki-reorder'));
  first.dispatchEvent(new Event('ki-activate'));
  expect(onAction.mock.calls[0]?.[0].action.sourceComponentId).toBe('first');
});

it.each(['1.0', 'v0.9.1'])(
  'S2 sends an edited Kimen form value with its declared event in %s',
  (version) => {
    const onAction = vi.fn<(event: A2uiActionMessage) => void>();
    const adapter = createA2uiAdapter({ surface, onAction });
    expect(adapter.apply(create(version)).ok).toBe(true);
    expect(
      adapter.apply(
        update(version, [
          {
            ...input,
            id: 'root',
            action: { event: { name: 'destination-changed', context: { unit: 'warehouse' } } },
          },
        ]),
      ).ok,
    ).toBe(true);
    const control = surface.querySelector<HTMLElement & { value: string }>('ki-input');
    if (control === null) throw new Error('editor did not render');
    control.value = 'Terminal B';
    control.dispatchEvent(new Event('change'));
    expect(onAction.mock.calls[0]?.[0]).toMatchObject({
      version,
      action: { name: 'destination-changed', context: { value: 'Terminal B', unit: 'warehouse' } },
    });
  },
);

it('S3 uses explicit catalogs for every component when 1.0 omits the default', () => {
  const adapter = createA2uiAdapter({ surface });
  expect(
    adapter.apply({
      version: '1.0',
      createSurface: {
        surfaceId,
        components: [{ ...progress, id: 'root', '@catalogId': catalogId }],
      },
    }).ok,
  ).toBe(true);
  expect(surface.querySelector('ki-progress')?.getAttribute('value')).toBe('30');
});

it('S2 resolves extension slot templates and relative values through the data model', () => {
  const adapter = createA2uiAdapter({ surface });
  expect(
    adapter.apply({
      version: '1.0',
      createSurface: {
        surfaceId,
        catalogId,
        dataModel: { rows: [{ status: 'Packing' }, { status: 'Ready' }] },
        components: [
          { ...root, slots: { '': { componentId: 'row', path: '/rows' } } },
          { id: 'row', component: 'p', slots: { '': [{ text: { '@path': 'status' } }] } },
        ],
      },
    }).ok,
  ).toBe(true);
  const rows = [...surface.querySelectorAll('p')];
  expect(rows.map((row) => row.textContent)).toEqual(['Packing', 'Ready']);
  expect(adapter.apply(data('1.0', '/rows/0/status', 'Shipped')).ok).toBe(true);
  expect([...surface.querySelectorAll('p')][0]).toBe(rows[0]);
  expect(rows.map((row) => row.textContent)).toEqual(['Shipped', 'Ready']);
});
