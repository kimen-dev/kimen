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

const legacyId = 'https://kimen.dev/a2ui/catalogs/kimen/v1-v0.9.1.json';
const create = (version: string, id = version === '1.0' ? catalogId : legacyId) => ({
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
const input = { id: 'editor', component: 'KiInput', props: { label: 'Destination' } };
const dialog = {
  id: 'terms',
  component: 'KiDialog',
  props: { heading: 'Shipping terms' },
  slots: { default: [{ text: 'Ships weekly' }], footer: ['footer_label'] },
};
const footer = { id: 'footer_label', component: 'P', slots: { default: [{ text: 'Terms' }] } };
const progress = {
  id: 'status',
  component: 'KiProgress',
  props: { label: 'Uploads', value: 30, shape: 'circular' },
};
const root = {
  id: 'root',
  component: 'KiStack',
  slots: { default: ['editor', 'terms', 'status'] },
};

it.each(['1.0', 'v0.9.1', 'v0.9'])('S2 advertises and renders the extension in %s', (version) => {
  const capability = A2UI_RENDERER_CAPABILITIES[version === '1.0' ? 0 : 1];
  expect(Object.values(capability?.value ?? {})[0]?.supportedCatalogIds).toContain(
    version === '1.0' ? catalogId : legacyId,
  );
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
    { id: 'status', component: 'KiImage', props: { src: 'javascript:example()', alt: 'Photo' } },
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
  const adapter = createA2uiAdapter({
    surface,
    onAction,
    actions: ['approve-shipment', 'deny-shipment'],
  });
  expect(adapter.apply(create('1.0')).ok).toBe(true);
  expect(
    adapter.apply(
      update('1.0', [
        {
          id: 'root',
          component: 'KiConfirmation',
          props: {
            action: 'ship',
            heading: 'Ship now?',
            approveLabel: 'Ship',
            denyLabel: 'Wait',
          },
          events: {
            kiApprove: { event: { name: 'approve-shipment', context: { decision: 'ship' } } },
            kiDeny: { event: { name: 'deny-shipment', context: { decision: 'wait' } } },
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
      name: 'deny-shipment',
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
    degradations: [{ componentType: 'KiProgress', reason: 'unmapped-type' }],
  });
  expect(surface.querySelector('ki-progress')).toBeNull();
  expect(surface.textContent).toBe('Unsupported component');
});

it('S2 resolves dialog command references within the extension surface', () => {
  const adapter = createA2uiAdapter({ surface });
  expect(adapter.apply(create('1.0')).ok).toBe(true);
  expect(
    adapter.apply(
      update('1.0', [
        { ...root, slots: { default: ['opener', dialog.id] } },
        {
          id: 'opener',
          component: 'KiButton',
          props: { command: 'show-modal', commandfor: dialog.id },
          slots: { default: [{ text: 'Read terms' }] },
        },
        { ...dialog, slots: { default: [{ text: 'Terms' }] } },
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
        { ...root, slots: { default: [input.id, 'status_label'] } },
        { ...input, props: { ...input.props, value: { '@path': '/destination' } } },
        {
          id: 'status_label',
          component: 'P',
          slots: { default: [{ text: { '@path': '/status' } }] },
        },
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
    component: 'KiChip',
    events: { kiActivate: { event: { name: 'choose' } } },
  }));
  expect(
    adapter.apply(
      update('1.0', [
        { id: 'root', component: 'KiChipGroup', slots: { default: ['first', 'second'] } },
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
          { ...root, slots: { default: { componentId: 'row', path: '/rows' } } },
          { id: 'row', component: 'P', slots: { default: [{ text: { '@path': 'status' } }] } },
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

it('S4 counts the complete spec including claimed actions against the live byte budget', () => {
  const name = 'x'.repeat(250);
  const adapter = createA2uiAdapter({ surface, budgets: { maxBytes: 400 } });
  expect(adapter.apply(create('1.0')).ok).toBe(true);
  expect(
    adapter.apply(
      update('1.0', [
        {
          id: 'root',
          component: 'KiButton',
          slots: { default: [{ text: 'Send' }] },
          action: { event: { name } },
        },
      ]),
    ),
  ).toMatchObject({ ok: false, diagnostics: [{ rule: 'size-budget' }] });
  expect(surface.firstElementChild).toBeNull();
});

it('S6 applies all changed text slots within a one-node budget', () => {
  const adapter = createA2uiAdapter({ surface, budgets: { maxNodes: 1 } });
  expect(adapter.apply(create('1.0')).ok).toBe(true);
  expect(
    adapter.apply(
      data('1.0', '/', { heading: 'Old heading', body: 'Old body', footer: 'Old footer' }),
    ).ok,
  ).toBe(true);
  expect(
    adapter.apply(
      update('1.0', [
        {
          id: 'root',
          component: 'KiCard',
          slots: {
            header: [{ text: { '@path': '/heading' } }],
            default: [{ text: { '@path': '/body' } }],
            footer: [{ text: { '@path': '/footer' } }],
          },
        },
      ]),
    ).ok,
  ).toBe(true);
  const card = surface.firstElementChild;
  expect(
    adapter.apply(
      data('1.0', '/', { heading: 'New heading', body: 'New body', footer: 'New footer' }),
    ).ok,
  ).toBe(true);
  expect(surface.firstElementChild).toBe(card);
  expect(card?.textContent).toBe('New headingNew bodyNew footer');
});

it.each([true, false])('S6 protects an edited template on reorder (stable IDs: %s)', (keyed) => {
  const onAction = vi.fn<(event: A2uiActionMessage) => void>();
  const adapter = createA2uiAdapter({ surface, onAction });
  const a = { ...(keyed ? { id: 'depot-a' } : {}), label: 'Depot A' };
  const b = { ...(keyed ? { id: 'depot-b' } : {}), label: 'Depot B' };
  expect(adapter.apply(create('1.0')).ok).toBe(true);
  expect(adapter.apply(data('1.0', '/rows', [a, b])).ok).toBe(true);
  expect(
    adapter.apply(
      update('1.0', [
        { ...root, slots: { default: { componentId: 'editor', path: '/rows' } } },
        {
          ...input,
          props: { label: { '@path': 'label' } },
          action: { event: { name: 'commit', context: { record: { '@path': 'label' } } } },
        },
      ]),
    ).ok,
  ).toBe(true);
  const field = surface.querySelector<HTMLElement & { value: string }>('ki-input');
  if (field === null) throw new Error('editor did not render');
  field.value = 'Draft for A';
  field.dispatchEvent(new Event('input'));
  const reordered = adapter.apply(data('1.0', '/rows', [b, a]));
  expect(reordered).toMatchObject({ ok: false, diagnostics: [{ rule: 'user-state-conflict' }] });
  field.dispatchEvent(new Event('change'));
  expect(onAction.mock.calls[0]?.[0].action.context).toMatchObject({
    record: 'Depot A',
    value: 'Draft for A',
  });
  field.value = '';
  expect(adapter.apply(data('1.0', '/rows', [b, a])).ok).toBe(true);
  expect(
    [...surface.querySelectorAll('ki-input')].map((editor) => editor.getAttribute('label')),
  ).toEqual(['Depot B', 'Depot A']);
});

it('S4 rejects a function absent from the default catalog before buffering it', () => {
  const adapter = createA2uiAdapter({ surface });
  expect(adapter.apply(create('1.0')).ok).toBe(true);
  const button = {
    id: 'unattached',
    component: 'KiButton',
    slots: { default: [{ text: { '@call': 'formatString', args: { value: 'Submit' } } }] },
  };
  expect(adapter.apply(update('1.0', [button]))).toMatchObject({ ok: false });
  expect(
    adapter.apply(
      update('1.0', [
        {
          ...button,
          id: 'root',
          slots: {
            default: [
              {
                text: {
                  '@call': 'formatString',
                  catalogId: A2UI_V1_BASIC_CATALOG_IDS[0],
                  args: { value: 'Submit' },
                },
              },
            ],
          },
        },
      ]),
    ).ok,
  ).toBe(true);
  expect(surface.textContent).toBe('Submit');
});

it.each(['1.0', 'v0.9.1'])('S4 rejects disconnected bad literals and syntax in %s', (version) => {
  const adapter = createA2uiAdapter({ surface });
  expect(adapter.apply(create(version)).ok).toBe(true);
  const call = version === '1.0' ? '@call' : 'call';
  const binding = version === '1.0' ? '@path' : 'path';
  for (const component of [
    { ...progress, props: { ...progress.props, shape: 'other' } },
    { ...progress, props: { ...progress.props, value: '30' } },
    { ...progress, props: { ...progress.props, value: { [call]: 'missing' } } },
    { ...progress, props: { ...progress.props, value: { [binding]: 30 } } },
    { ...input, action: { event: { name: '' } } },
    { id: 'photo', component: 'KiImage', props: { src: 'javascript:example()', alt: 'Photo' } },
  ]) {
    expect(adapter.apply(update(version, [component])), JSON.stringify(component)).toMatchObject({
      ok: false,
    });
  }
  expect(
    adapter.apply(
      update(version, [
        { ...progress, props: { ...progress.props, value: { [binding]: '/count' } } },
      ]),
    ).ok,
  ).toBe(true);
});

it.each(['1.0', 'v0.9.1'])('S8 preserves guarded accessibility fields in %s', (version) => {
  const adapter = createA2uiAdapter({ surface });
  const key = version === '1.0' ? '@accessibility' : 'accessibility';
  const button = { id: 'root', component: 'KiButton', slots: { default: [{ text: 'Submit' }] } };
  expect(adapter.apply(create(version)).ok).toBe(true);
  expect(adapter.apply(update(version, [{ ...button, [key]: { label: 17 } }])).ok).toBe(false);
  expect(
    adapter.apply(
      update(version, [
        { ...button, [key]: { label: 'Send form', description: 'Sends the draft' } },
      ]),
    ).ok,
  ).toBe(true);
  expect(surface.firstElementChild?.getAttribute('aria-label')).toBe('Send form');
  expect(surface.firstElementChild?.getAttribute('aria-description')).toBe('Sends the draft');
  expect(surface.textContent).toBe('Submit');
});

it('S7 leaves inert model keys alone while rejecting forbidden pointers', () => {
  const adapter = createA2uiAdapter({ surface });
  expect(adapter.apply(create('1.0', A2UI_V1_BASIC_CATALOG_IDS[0])).ok).toBe(true);
  expect(
    adapter.apply(
      update('1.0', [{ id: 'root', component: 'Text', text: { '@path': '/shipment/status' } }]),
    ).ok,
  ).toBe(true);
  expect(
    adapter.apply(data('1.0', '/', { shipment: { status: 'Ready', constructor: 'unused' } })).ok,
  ).toBe(true);
  expect(surface.textContent).toBe('Ready');
  expect(adapter.apply(data('1.0', '/shipment/constructor', 'other')).ok).toBe(false);
});

it('S2 advertises only the extension document matching each dialect', () => {
  const preferred = 'https://kimen.dev/a2ui/catalogs/kimen/v1.json';
  const legacy = 'https://kimen.dev/a2ui/catalogs/kimen/v1-v0.9.1.json';
  expect(A2UI_RENDERER_CAPABILITIES[0]?.value['1.0']?.supportedCatalogIds).toContain(preferred);
  expect(A2UI_RENDERER_CAPABILITIES[0]?.value['1.0']?.supportedCatalogIds).not.toContain(legacy);
  expect(A2UI_RENDERER_CAPABILITIES[1]?.value['v0.9']?.supportedCatalogIds).toContain(legacy);
  expect(A2UI_RENDERER_CAPABILITIES[1]?.value['v0.9']?.supportedCatalogIds).not.toContain(
    preferred,
  );
});

it('S3 enforces 1.0 instance IDs and maps identifier-shaped properties to attributes', () => {
  const adapter = createA2uiAdapter({ surface });
  expect(adapter.apply(create('1.0')).ok).toBe(true);
  expect(adapter.apply(update('1.0', [{ ...progress, id: 'invalid-id' }])).ok).toBe(false);
  expect(adapter.apply(update('1.0', [{ ...root, slots: { default: ['invalid-id'] } }])).ok).toBe(
    false,
  );
  expect(
    adapter.apply(
      update('1.0', [
        { ...root, slots: { default: ['editor'] } },
        { ...input, props: { ...input.props, helpText: 'Required' } },
      ]),
    ).ok,
  ).toBe(true);
  expect(surface.querySelector('ki-input')?.getAttribute('help-text')).toBe('Required');
});

it.each([
  ['1.0', '@path'],
  ['v0.9.1', 'path'],
])('S4 rejects a bound URL on %s and keeps the accepted value', (version, pathKey) => {
  const adapter = createA2uiAdapter({ surface });
  expect(adapter.apply(create(version)).ok).toBe(true);
  expect(adapter.apply(data(version, '/photo', '/photo.png')).ok).toBe(true);
  expect(
    adapter.apply(
      update(version, [
        {
          id: 'root',
          component: 'KiImage',
          props: { src: { [pathKey]: '/photo' }, alt: 'Photo' },
        },
      ]),
    ).ok,
  ).toBe(true);
  const image = surface.firstElementChild;
  expect(adapter.apply(data(version, '/photo', 'javascript:example()'))).toMatchObject({
    ok: false,
    diagnostics: [{ rule: 'url-scheme' }],
  });
  expect(image?.getAttribute('src')).toBe('/photo.png');
  expect(surface.firstElementChild).toBe(image);
});
