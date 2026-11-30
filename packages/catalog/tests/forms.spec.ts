import { describe, expect, it, vi } from 'vitest';
import {
  type ActionEvent,
  type Catalog,
  catalogData,
  createLiveSurface,
  renderUiSpec,
  validateUiSpec,
} from '../src/index.js';

const catalog: Catalog = catalogData;
const city = {
  component: 'ki-input',
  id: 'city',
  props: { label: 'City', name: 'city', required: true },
};
const authoredForm = {
  component: 'ki-form',
  action: 'confirm',
  collect: { destination: 'city' },
  props: { heading: 'Address' },
  slots: { '': [city] },
};
const authoredWizard = {
  component: 'ki-wizard',
  action: 'confirm',
  collect: { destination: 'city' },
  props: { label: 'Set up delivery' },
  slots: {
    '': [
      {
        component: 'ki-wizard-step',
        props: { label: 'Address', 'step-id': 'address' },
        slots: { '': [city] },
      },
      { component: 'ki-wizard-step', props: { label: 'Review', 'step-id': 'review' } },
    ],
  },
};
const start = '2026-12-01T09:00:00Z';
const slotJSON = JSON.stringify([{ start, available: true }]);

function render(root: unknown) {
  const surface = document.createElement('main');
  const onAction = vi.fn<(event: ActionEvent) => void>();
  const result = renderUiSpec({ version: 1, root, actions: ['confirm'] }, { surface, onAction });
  return { surface, onAction, result };
}

describe('guarded form catalog entries', () => {
  it.each([
    [authoredForm, 'ki-submit'],
    [authoredWizard, 'ki-finish'],
  ] as const)(
    'renders $component and reuses collect with the declared activation',
    (root, event) => {
      const { surface, onAction, result } = render(root);
      expect(result.ok).toBe(true);
      expect(catalog.components[root.component]?.activationEvent).toBe(event);
      const field = surface.querySelector('ki-input');
      expect(field).not.toBeNull();
      Object.defineProperty(field, 'value', { value: 'Madrid' });
      const data = new FormData();
      data.set('private', 'excluded');
      surface.firstElementChild?.dispatchEvent(
        new CustomEvent(event, {
          bubbles: true,
          detail: { formData: data },
        }),
      );
      expect(onAction).toHaveBeenCalledOnce();
      expect(onAction.mock.calls[0]?.[0].data).toEqual({ ...root.props, destination: 'Madrid' });
    },
  );

  it.each([
    ['ki-color-picker', { label: 'Accent' }, 'ki-change', '#1a9a8a'],
    ['ki-time-slot-picker', { label: 'Time', 'slots-json': slotJSON }, 'ki-confirm', start],
  ] as const)('renders %s and dispatches its selected value', (component, props, event, value) => {
    const { surface, onAction, result } = render({ component, action: 'confirm', props });
    expect(result.ok).toBe(true);
    const host = surface.firstElementChild;
    expect(host?.localName).toBe(component);
    expect(catalog.components[component]?.activationEvent).toBe(event);
    host?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(onAction).not.toHaveBeenCalled();
    Object.defineProperty(host, 'value', { value });
    host?.dispatchEvent(new CustomEvent(event, { bubbles: true, detail: { value } }));
    expect(onAction).toHaveBeenCalledExactlyOnceWith({
      action: 'confirm',
      path: 'root',
      data: { ...props, value },
    });
  });

  it.each([
    { ...authoredForm, collect: { destination: 'unknown' } },
    { ...authoredWizard, props: {} },
    { component: 'ki-wizard-step', props: { 'step-id': 'review' } },
    { component: 'ki-color-picker', props: { label: 'Accent', format: 'cmyk' } },
    {
      component: 'ki-time-slot-picker',
      props: { label: 'Time', 'slots-json': slotJSON, duration: 0 },
    },
  ])('rejects invalid $component specifications before rendering', (root) => {
    const { surface, onAction, result } = render(root);
    expect(result.ok).toBe(false);
    expect(surface.childNodes).toHaveLength(0);
    expect(onAction).not.toHaveBeenCalled();
  });
});

describe('time-picker schedules and selection', () => {
  const spec = (slots: string) => ({
    version: 1,
    root: {
      component: 'ki-time-slot-picker',
      props: { label: 'Time', required: true, 'slots-json': slots },
    },
  });

  it.each([
    '{',
    '{}',
    '[{"start":"tomorrow","available":true}]',
    '[{"start":"2026-02-30T09:00:00Z","available":true}]',
    '[{"start":"2026-12-01T09:00:00","available":true}]',
    '[{"start":"2026-12-01T09:00:00Z","available":"yes"}]',
    '[{"start":"2026-12-01T09:00:00Z","end":"2026-12-01T09:00:00Z","available":true}]',
    '[{"start":"2026-12-01T09:00:00Z","end":"2026-12-01T08:00:00Z","available":true}]',
    '[{"start":"2026-12-01T09:00:00Z","available":true},{"start":"2026-12-01T10:00:00+01:00","available":false}]',
  ])('rejects unusable schedule %s at the validation boundary', (slots) => {
    const result = validateUiSpec(spec(slots));
    expect(result.issues).toEqual([
      expect.objectContaining({ code: 'invalid-prop-type', path: 'root.props.slots-json' }),
    ]);
  });

  it.each(['[]', slotJSON])('accepts a valid schedule %s', (slots) => {
    expect(validateUiSpec(spec(slots)).issues).toEqual([]);
  });

  it('protects an unconfirmed selection without triggering an action', () => {
    const surface = document.createElement('main');
    const onAction = vi.fn();
    const live = createLiveSurface({ surface, actions: ['confirm'], onAction });
    const node = { ...spec(slotJSON).root, id: 'time', action: 'confirm' };
    expect(live.apply({ ops: [{ op: 'insert', node }] }).ok).toBe(true);
    const picker = surface.querySelector<HTMLElement & { value: string }>('ki-time-slot-picker');
    if (!picker) throw new Error('Missing time slot picker');
    picker.value = start;
    picker.dispatchEvent(new CustomEvent('ki-change', { bubbles: true, detail: { value: start } }));
    expect(onAction).not.toHaveBeenCalled();
    const result = live.apply({
      ops: [{ op: 'set', id: 'time', props: { value: '2026-12-01T10:00:00Z' } }],
    });
    expect(result.diagnostics[0]).toMatchObject({ rule: 'user-state-conflict' });
    picker.dispatchEvent(
      new CustomEvent('ki-confirm', { bubbles: true, detail: { value: start } }),
    );
    expect(onAction).toHaveBeenCalledOnce();
  });
});
