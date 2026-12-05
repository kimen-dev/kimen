// @spec:311-native-genui-consumer-entries
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createGenUiStream, KiGenUiStreamView, KiGenUiView } from '@kimen/react-native/genui';
import { KiBadge } from '@kimen/react-native/ki-badge';
import { tokens as badge } from '@kimen/react-native/theme/onmars/ki-badge';
import { createCatalog } from '../../catalog/dist/register.js';
import {
  definition,
  DeliveryCard,
  DeliverySurface,
  options,
  PickupCard,
  registration,
  tag,
} from './fixtures/genui-consumer.js';
import { renderThemed, themed } from './support.js';

const destination = 'https://docs.example/delivery';
const actions = ['confirm-delivery'];
const delivery = {
  component: tag,
  props: { heading: 'Delivery window', destination, icon: 'parcel' },
  slots: { '': ['Orders leave on business days.'], label: ['Confirm delivery'] },
  action: 'confirm-delivery',
};
const spec = { version: 1, actions, root: delivery };
const groups = [badge];

it('S1 renders mapped props and slots in the app native view', async () => {
  await render(<DeliverySurface spec={spec} />);
  expect(screen.getByRole('header', { name: 'Delivery window' })).toBeVisible();
  expect(screen.getByText('Orders leave on business days.')).toBeVisible();
  expect(screen.getByText('parcel')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Confirm delivery' })).toHaveProp(
    'accessibilityHint',
    destination,
  );
});

it.each([
  ['missing registry entry', {}],
  ['missing consumer mapping', { [tag]: { component: PickupCard, themeGroups: [] } }],
])('S2 requires explicit opt-in on both surface types (%s)', async (_, registry) => {
  const absent = { ...options, registry };
  const onDiagnostic = jest.fn();
  await renderThemed(<KiGenUiView spec={spec} options={absent} onDiagnostic={onDiagnostic} />, {
    groups,
  });
  const rejection = { rule: 'unsupported-native-tag', value: tag };
  expect(onDiagnostic).toHaveBeenCalledWith(
    expect.objectContaining({ ...rejection, path: 'root.component' }),
  );
  expect(screen.toJSON()).toBeNull();
  expect(createGenUiStream({ ...absent, actions }).push(delivery)).toMatchObject({
    ok: false,
    diagnostics: [{ ...rejection, path: 'stream[0].component' }],
  });
});

it.each([
  ['a different entry', { ...registration.consumer, catalogEntry: definition }],
  ['an omitted mapping', { ...registration.consumer, props: { heading: 'title' } }],
  ['an unknown slot', { ...registration.consumer, slots: { '': 'children', other: 'label' } }],
  ['a duplicate target', { ...registration.consumer, events: { 'delivery-confirm': 'label' } }],
  [
    'a reserved target',
    { ...registration.consumer, props: { ...registration.consumer.props, heading: 'key' } },
  ],
])('S3 rejects %s before mounting any native view', async (_, consumer) => {
  const component = jest.fn(DeliveryCard);
  const parent = jest.fn(DeliveryCard);
  const parentTag = 'example-delivery-group';
  const catalogEntry = { ...registration.consumer.catalogEntry, tag: parentTag };
  const registry = {
    [tag]: { ...registration, component, consumer },
    [parentTag]: {
      ...registration,
      component: parent,
      consumer: { ...registration.consumer, catalogEntry },
    },
  };
  const catalog = {
    ...options.catalog,
    components: { ...options.catalog.components, [parentTag]: catalogEntry },
  };
  const broken = { ...options, catalog, registry };
  const onDiagnostic = jest.fn();
  const validParent = { component: parentTag, props: { heading: 'Delivery group' } };
  expect(createGenUiStream(broken).push(validParent).ok).toBe(true);
  const root = { ...validParent, slots: { '': [delivery] } };
  await renderThemed(
    <KiGenUiView spec={{ ...spec, root }} options={broken} onDiagnostic={onDiagnostic} />,
    { groups },
  );
  const rejection = { rule: 'incompatible-native-registration', value: tag };
  expect(onDiagnostic).toHaveBeenCalledWith(
    expect.objectContaining({ ...rejection, path: 'root.slots.[0].component' }),
  );
  expect(component).not.toHaveBeenCalled();
  expect(parent).not.toHaveBeenCalled();
  expect(createGenUiStream({ ...broken, actions }).push(root)).toMatchObject({
    ok: false,
    diagnostics: expect.arrayContaining([
      expect.objectContaining({ ...rejection, path: 'stream[0].slots.[0].component' }),
    ]),
  });
});

it('S3 rejects a catalog entry paired under a different tag', async () => {
  const catalogEntry = { ...registration.consumer.catalogEntry, tag: 'example-pickup-card' };
  const settings = {
    ...options,
    catalog: { ...options.catalog, components: { [tag]: catalogEntry } },
    registry: { [tag]: { ...registration, consumer: { ...registration.consumer, catalogEntry } } },
  };
  const onDiagnostic = jest.fn();
  await renderThemed(<KiGenUiView spec={spec} options={settings} onDiagnostic={onDiagnostic} />, {
    groups,
  });
  const rejection = { rule: 'incompatible-native-registration', value: tag };
  expect(screen.toJSON()).toBeNull();
  expect(onDiagnostic).toHaveBeenCalledWith(expect.objectContaining(rejection));
  expect(createGenUiStream({ ...settings, actions }).push(delivery)).toMatchObject({
    ok: false,
    diagnostics: [rejection],
  });
});

it('S4 rejects missing theme groups before full or buffered content can mount', async () => {
  const component = jest.fn(DeliveryCard);
  const settings = { ...options, registry: { [tag]: { ...registration, component } } };
  const onDiagnostic = jest.fn();
  await renderThemed(<KiGenUiView spec={spec} options={settings} onDiagnostic={onDiagnostic} />, {
    groups: [],
  });
  const rejection = { rule: 'missing-native-theme-group', value: 'ki-badge' };
  expect(onDiagnostic).toHaveBeenCalledWith(expect.objectContaining(rejection));
  expect(component).not.toHaveBeenCalled();

  const stream = createGenUiStream({ ...settings, actions });
  expect(stream.push(delivery).ok).toBe(true);
  await renderThemed(<KiGenUiStreamView stream={stream} onDiagnostic={onDiagnostic} />, {
    groups: [],
  });
  expect(onDiagnostic).toHaveBeenCalledWith(
    expect.objectContaining({ ...rejection, path: 'stream[0].component' }),
  );
  expect(component).not.toHaveBeenCalled();
  expect(stream.push(delivery).ok).toBe(false);

  const connected = createGenUiStream({ ...settings, actions });
  onDiagnostic.mockClear();
  await renderThemed(<KiGenUiStreamView stream={connected} onDiagnostic={onDiagnostic} />, {
    groups: [],
  });
  await act(() => {
    expect(connected.push(delivery)).toMatchObject({ ok: false, diagnostics: [rejection] });
  });
  expect(onDiagnostic).toHaveBeenCalledWith(
    expect.objectContaining({ ...rejection, path: 'stream[0].component' }),
  );
  expect(component).not.toHaveBeenCalled();
});

it('S4 diagnoses a missing provider for consumer slot text with semantic tokens alone', async () => {
  const component = jest.fn(DeliveryCard);
  const settings = {
    ...options,
    registry: { [tag]: { ...registration, component, themeGroups: [] } },
  };
  const onDiagnostic = jest.fn();
  await render(<KiGenUiView spec={spec} options={settings} onDiagnostic={onDiagnostic} />);
  expect(component).not.toHaveBeenCalled();
  expect(onDiagnostic).toHaveBeenCalledWith(
    expect.objectContaining({ rule: 'missing-native-theme-provider', value: tag }),
  );
});

it('S5 projects only declared action detail and applies the shared burst limit', async () => {
  const onAction = jest.fn();
  const onDiagnostic = jest.fn();
  await renderThemed(
    <KiGenUiView
      spec={spec}
      options={{
        ...options,
        budgets: { maxActionBurst: 1, actionRefillMs: Number.POSITIVE_INFINITY },
      }}
      onAction={onAction}
      onDiagnostic={onDiagnostic}
    />,
    { groups },
  );
  const control = screen.getByRole('button', { name: 'Confirm delivery' });
  await fireEvent.press(control);
  await fireEvent.press(control);
  expect(onAction).toHaveBeenCalledTimes(1);
  expect(onAction).toHaveBeenCalledWith({
    action: 'confirm-delivery',
    path: 'root',
    data: { quantity: 2 },
    detail: { quantity: 2 },
  });
  expect(onDiagnostic).toHaveBeenCalledWith(
    expect.objectContaining({ rule: 'action-rate-budget' }),
  );
});

it.each([
  [
    'url-scheme',
    { ...delivery, props: { ...delivery.props, destination: 'javascript:example()' } },
  ],
  [
    'url-origin',
    { ...delivery, props: { ...delivery.props, destination: 'https://outside.example/delivery' } },
  ],
  ['undeclared-action', { ...delivery, action: 'other-action' }],
  ['undeclared-event', { ...delivery, action: { 'other-event': 'confirm-delivery' } }],
  [
    'node-count-budget',
    {
      ...delivery,
      slots: {
        '': [
          { component: tag, props: { heading: 'Departure' } },
          { component: tag, props: { heading: 'Arrival' } },
        ],
      },
    },
  ],
])('S6 applies %s to a consumer view on both surface types', async (rule, root) => {
  const onDiagnostic = jest.fn();
  const guarded = {
    ...options,
    allowedUrlOrigins: ['https://docs.example'],
    budgets: { maxNodes: 2 },
  };
  const view = (node: unknown) => (
    <KiGenUiView spec={{ ...spec, root: node }} options={guarded} onDiagnostic={onDiagnostic} />
  );
  const rendered = await renderThemed(view(delivery), { groups });
  expect(screen.getByRole('header', { name: 'Delivery window' })).toBeVisible();
  expect(createGenUiStream({ ...guarded, actions }).push(delivery).ok).toBe(true);
  await rendered.rerender(themed(view(root), { groups }));
  expect(screen.toJSON()).toBeNull();
  expect(onDiagnostic).toHaveBeenCalledWith(expect.objectContaining({ rule }));
  expect(createGenUiStream({ ...guarded, actions }).push(root)).toMatchObject({
    ok: false,
    diagnostics: expect.arrayContaining([expect.objectContaining({ rule })]),
  });
});

it('S7 accepts a canonical badge and rejects a widened color in the same mixed tree', async () => {
  const result = createCatalog({
    components: {
      [tag]: definition,
      'ki-badge': {
        ...definition,
        tag: 'ki-badge',
        props: {
          tone: { type: 'enum', values: ['neutral', 'extra'], description: 'Badge color.' },
        },
        slots: {},
        events: {},
        actionDetails: {},
      },
    },
  });
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  const catalogEntry = result.catalog.components[tag];
  if (!catalogEntry) throw new Error('Missing delivery catalog entry.');
  const component = jest.fn(DeliveryCard);
  const settings = {
    catalog: result.catalog,
    registry: {
      [tag]: {
        ...registration,
        component,
        consumer: { ...registration.consumer, catalogEntry },
      },
      'ki-badge': { component: KiBadge, themeGroups: ['ki-badge'] as const },
    },
  };
  const root = (tone: string) => ({
    ...delivery,
    slots: { '': [{ component: 'ki-badge', props: { tone } }] },
  });
  const onDiagnostic = jest.fn();
  const view = (tone: string) => (
    <KiGenUiView
      spec={{ ...spec, root: root(tone) }}
      options={settings}
      onDiagnostic={onDiagnostic}
    />
  );
  const rendered = await renderThemed(view('neutral'), { groups });
  expect(screen.getByRole('header', { name: 'Delivery window' })).toBeVisible();
  expect(createGenUiStream({ ...settings, actions }).push(root('neutral')).ok).toBe(true);
  component.mockClear();
  await rendered.rerender(themed(view('extra'), { groups }));
  expect(onDiagnostic).toHaveBeenCalledWith(
    expect.objectContaining({ path: 'root.slots.[0].props.tone', value: 'extra' }),
  );
  expect(createGenUiStream({ ...settings, actions }).push(root('extra')).ok).toBe(false);
  expect(component).not.toHaveBeenCalled();
});

it('S8 preserves accepted content and halts a stream when the node budget is spent', async () => {
  const stream = createGenUiStream({ ...options, actions, budgets: { maxNodes: 1 } });
  const onAction = jest.fn();
  const onDiagnostic = jest.fn();
  await renderThemed(
    <KiGenUiStreamView stream={stream} onAction={onAction} onDiagnostic={onDiagnostic} />,
    { groups },
  );
  await act(() => {
    expect(stream.push(delivery).ok).toBe(true);
  });
  const control = screen.getByRole('button', { name: 'Confirm delivery' });
  await fireEvent.press(control);
  expect(onAction).toHaveBeenCalledWith(
    expect.objectContaining({ action: 'confirm-delivery', path: 'stream[0]' }),
  );
  await act(() => {
    expect(stream.push({ ...delivery, props: { heading: 'Second delivery' } }).ok).toBe(false);
  });
  expect(screen.getByText('Delivery window')).toBeVisible();
  expect(screen.queryByText('Second delivery')).toBeNull();
  expect(onDiagnostic).toHaveBeenCalledWith(expect.objectContaining({ rule: 'node-count-budget' }));
  expect(stream.push(delivery).ok).toBe(false);
});

it('S8 keeps the stream registration fixed from preflight through mounting', async () => {
  const props: Record<string, string> = { ...registration.consumer.props };
  const stream = createGenUiStream({
    ...options,
    registry: { [tag]: { ...registration, consumer: { ...registration.consumer, props } } },
    actions,
  });
  expect(stream.push(delivery).ok).toBe(true);
  props.heading = 'unmappedTitle';
  await renderThemed(<KiGenUiStreamView stream={stream} />, { groups });
  expect(screen.getByText('Delivery window')).toBeVisible();
});
