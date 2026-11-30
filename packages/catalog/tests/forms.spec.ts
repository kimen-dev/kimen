import { describe, expect, it, vi } from 'vitest';
import { type ActionEvent, type Catalog, catalogData, renderUiSpec } from '../src/index.js';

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
