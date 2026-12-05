// @spec:217-ki-form
import { createLiveSurface, type LiveActionEvent } from '@kimen/catalog';
import { afterEach, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { createKimenSurfaceResource } from '../src/index.js';
import { type Fixture, initializeResult, toolResult } from '../tests/spec-messages.js';
import { expectFocused } from './focus.js';

interface FormOwner extends HTMLElement {
  getFormData(): Promise<FormData>;
  validate(focus?: boolean): Promise<boolean>;
}

const title = 'Kimen forms surface';
const dispose: (() => void)[] = [];
const start = '2026-12-01T09:00:00Z';
const later = '2026-12-01T10:00:00Z';
const slots = JSON.stringify([
  { start: '2026-12-01T08:30:00Z', available: false },
  { start, available: true },
  { start: later, available: true },
]);
const time = {
  component: 'ki-time-slot-picker',
  id: 'time',
  props: {
    label: 'Appointment',
    name: 'appointment',
    locale: 'en-GB',
    'slots-json': slots,
    required: true,
  },
};
const city = {
  component: 'ki-input',
  id: 'city',
  props: { name: 'city', label: 'City', required: true },
};

afterEach(() => {
  for (const teardown of dispose.splice(0)) teardown();
});

async function embed() {
  const iframe = document.createElement('iframe');
  iframe.title = title;
  iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin');
  iframe.style.inlineSize = '640px';
  iframe.style.blockSize = '560px';
  const received: Fixture[] = [];
  const send = (message: Fixture) => {
    iframe.contentWindow?.postMessage(message, window.location.origin);
  };
  const receive = (event: MessageEvent<Fixture>) => {
    if (event.source !== iframe.contentWindow) return;
    received.push(event.data);
    const id = event.data['id'];
    if (event.data['method'] === 'ui/initialize' && typeof id === 'number') {
      send(initializeResult(id));
    }
  };
  window.addEventListener('message', receive);
  dispose.push(() => {
    window.removeEventListener('message', receive);
    iframe.remove();
  });
  iframe.srcdoc = createKimenSurfaceResource('forms').text;
  document.body.append(iframe);
  await expect
    .poll(() => received.map((message) => message['method']))
    .toContain('ui/notifications/initialized');
  const doc = iframe.contentDocument;
  if (!doc?.defaultView) throw new Error('Surface document missing');
  return {
    doc,
    view: doc.defaultView,
    frame: page.frameLocator(page.getByTitle(title)),
    send,
    calls: () => received.filter((message) => message['method'] === 'tools/call'),
  };
}

it.each(['click', 'Enter in City', 'Enter in Boxes'])(
  'S1, S5: %s collects once over MCP Apps in the standard sandbox',
  async (gesture) => {
    const host = await embed();
    host.send(
      toolResult({
        version: 1,
        actions: ['save'],
        root: {
          component: 'ki-form',
          id: 'address',
          action: 'save',
          collect: { destination: 'city', count: 'boxes' },
          props: { 'field-grid': true },
          slots: {
            '': [
              city,
              {
                component: 'ki-number-input',
                id: 'boxes',
                props: { name: 'boxes', label: 'Boxes', value: 2 },
              },
            ],
          },
        },
      }),
    );
    const cityField = host.frame.getByRole('textbox', { name: /City/ });
    const submit = host.frame.getByRole('button', { name: 'Submit' });
    await expect.element(cityField).toBeVisible();
    await expect
      .poll(() => {
        const grid = host.doc.querySelector('ki-form')?.shadowRoot?.querySelector('.form-fields');
        if (!grid) return 0;
        const style = host.view.getComputedStyle(grid);
        return Number.parseFloat(style.columnGap) > 0
          ? style.gridTemplateColumns.split(' ').length
          : 0;
      })
      .toBe(2);
    if (gesture === 'Enter in City') {
      (cityField.element() as HTMLElement).focus();
      await userEvent.keyboard('{Enter}');
      await expect.element(host.frame.getByText('Check the following fields')).toBeVisible();
    } else await submit.click();
    await expectFocused(cityField);
    expect(host.calls()).toHaveLength(0);

    await cityField.fill('Madrid');
    if (gesture === 'click') await submit.click();
    else {
      const field =
        gesture === 'Enter in City'
          ? cityField
          : host.frame.getByRole('spinbutton', { name: 'Boxes' });
      (field.element() as HTMLElement).focus();
      await expectFocused(field);
      await userEvent.keyboard('{Enter}');
    }
    await expect.poll(host.calls).toHaveLength(1);
    expect(host.calls()[0]?.['params']).toMatchObject({
      arguments: { action: 'save', id: 'address', data: { destination: 'Madrid', count: 2 } },
    });
  },
);

it.each(['ki-form', 'ki-wizard-step'] as const)(
  'keeps live children parented to %s through insert-before, replace and remove',
  async (tag) => {
    const { doc, frame } = await embed();
    const surface = doc.createElement('main');
    doc.body.append(surface);
    const live = createLiveSurface({ surface });
    expect(
      live.apply({
        ops: [
          {
            op: 'insert',
            node: {
              component: tag,
              id: 'parent',
              props: tag === 'ki-form' ? { heading: 'Address' } : { label: 'Address' },
              slots: { '': [{ ...city, props: { ...city.props, value: 'Madrid' } }] },
            },
          },
        ],
      }).ok,
    ).toBe(true);
    await expect.element(frame.getByRole('textbox', { name: /City/ })).toHaveValue('Madrid');
    const owner = surface.querySelector<FormOwner>(tag);
    if (!owner) throw new Error('Missing form owner');
    const original = owner.querySelector('ki-input');
    expect(original?.parentElement).toBe(owner);
    expect(owner.shadowRoot).toBeTruthy();
    expect([...(await owner.getFormData())]).toEqual([['city', 'Madrid']]);
    expect(
      live.apply({
        ops: [
          {
            op: 'insert',
            parent: 'parent',
            before: 'city',
            node: {
              component: 'ki-input',
              id: 'street',
              props: { name: 'street', label: 'Street', value: 'Sol' },
            },
          },
          {
            op: 'replace',
            id: 'city',
            node: { ...city, props: { ...city.props, value: 'Lisbon' } },
          },
        ],
      }).ok,
    ).toBe(true);
    await expect.element(frame.getByRole('textbox', { name: /City/ })).toHaveValue('Lisbon');
    await expect.element(frame.getByRole('textbox', { name: /Street/ })).toHaveValue('Sol');
    expect([...(await owner.getFormData())]).toEqual([
      ['street', 'Sol'],
      ['city', 'Lisbon'],
    ]);
    expect(live.apply({ ops: [{ op: 'remove', id: 'street' }] }).ok).toBe(true);
    expect([...(await owner.getFormData())]).toEqual([['city', 'Lisbon']]);
    expect(owner.querySelector('ki-input')?.parentElement).toBe(owner);
  },
);

it('tracks an actual time selection before Confirm and only dispatches on Confirm', async () => {
  const { doc, frame } = await embed();
  const surface = doc.createElement('main');
  doc.body.append(surface);
  const onAction = vi.fn<(event: LiveActionEvent) => void>();
  const live = createLiveSurface({ surface, actions: ['save'], onAction });
  expect(live.apply({ ops: [{ op: 'insert', node: { ...time, action: 'save' } }] }).ok).toBe(true);
  await frame.getByRole('button', { name: '09:00', exact: true }).click();
  expect(onAction).not.toHaveBeenCalled();
  expect(
    live.apply({
      ops: [{ op: 'set', id: 'time', props: { value: later } }],
    }).diagnostics[0],
  ).toMatchObject({ rule: 'user-state-conflict' });
  await frame.getByRole('button', { name: 'Confirm' }).click();
  expect(onAction).toHaveBeenCalledOnce();
  expect(onAction.mock.calls[0]?.[0].action).toBe('save');
  expect(onAction.mock.calls[0]?.[0].data['value']).toBe(start);
});

it('clears live color and time attributes and their required form state', async () => {
  const { doc, frame } = await embed();
  const surface = doc.createElement('main');
  doc.body.append(surface);
  const live = createLiveSurface({ surface });
  expect(
    live.apply({
      ops: [
        {
          op: 'insert',
          node: {
            component: 'ki-form',
            id: 'form',
            slots: {
              '': [
                {
                  component: 'ki-color-picker',
                  id: 'color',
                  props: {
                    label: 'Accent',
                    name: 'accent',
                    inline: true,
                    required: true,
                    value: '#1a9a8a',
                    swatches: '#1a9a8a',
                  },
                },
                {
                  ...time,
                  props: { ...time.props, value: start, 'time-zones': 'UTC,Europe/Madrid' },
                },
              ],
            },
          },
        },
      ],
    }).ok,
  ).toBe(true);
  await expect.element(frame.getByRole('button', { name: '#1a9a8a' })).toBeVisible();
  await expect.element(frame.getByRole('combobox', { name: 'Time zone' })).toBeVisible();
  const form = surface.querySelector<FormOwner>('ki-form');
  if (!form) throw new Error('Missing form');
  expect([...(await form.getFormData())]).toEqual([
    ['accent', '#1a9a8a'],
    ['appointment', start],
  ]);
  expect(
    live.apply({
      ops: [
        { op: 'set', id: 'color', props: { value: null, swatches: null } },
        { op: 'set', id: 'time', props: { value: null, 'time-zones': null } },
      ],
    }).ok,
  ).toBe(true);
  await expect.element(frame.getByRole('button', { name: '#1a9a8a' })).not.toBeInTheDocument();
  await expect.element(frame.getByRole('combobox', { name: 'Time zone' })).not.toBeInTheDocument();
  expect([...(await form.getFormData())]).toEqual([]);
  expect(await form.validate(false)).toBe(false);
});

it('focuses an available time first for both the form summary and standalone collect', async () => {
  const { doc, frame } = await embed();
  const surface = doc.createElement('main');
  doc.body.append(surface);
  const onAction = vi.fn<(event: LiveActionEvent) => void>();
  const live = createLiveSurface({ surface, actions: ['save'], onAction });
  expect(
    live.apply({
      ops: [
        { op: 'insert', node: { component: 'ki-form', id: 'form', slots: { '': [time, city] } } },
        {
          op: 'insert',
          node: {
            component: 'ki-button',
            action: 'save',
            collect: { city: 'city', time: 'time' },
            slots: { '': ['Send'] },
          },
        },
      ],
    }).ok,
  ).toBe(true);
  const available = frame.getByRole('button', { name: '09:00', exact: true });
  await frame.getByRole('button', { name: 'Submit' }).click();
  await expectFocused(available);
  await frame.getByRole('button', { name: 'City', exact: true }).click();
  await expectFocused(frame.getByRole('textbox', { name: /City/ }));
  await frame.getByRole('button', { name: 'Appointment', exact: true }).click();
  await expectFocused(available);
  await frame.getByRole('button', { name: 'Send' }).click();
  await expectFocused(available);
  expect(onAction).not.toHaveBeenCalled();
});
