// @spec:005-ki-select
import type { Components } from '@kimen/elements/components';
import { KiSelect as SelectElement } from '@kimen/elements/components/ki-select.js';
import { createElement, version } from 'react';
import { flushSync, version as domVersion } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { KiOption } from '../src/ki-option';
import type { KiSelectEvents } from '../src/ki-select';
import { createComponent } from '../src/runtime';

declare const __KIMEN_EXPECTED_REACT_MAJOR__: string;

const BeforeUpgradeSelect = createComponent<
  SelectElement,
  KiSelectEvents,
  Components.KiSelect,
  'label'
>({
  tagName: 'ki-select',
  elementClass: SelectElement,
  events: {},
  defineCustomElement: () => undefined,
});

const placeholder = 'Choose a country';
const options = [
  <KiOption key="all" value="">
    All
  </KiOption>,
  <KiOption key="fr" value="fr">
    France
  </KiOption>,
];
let form: HTMLFormElement | undefined;
let root: ReturnType<typeof createRoot> | undefined;

function renderSelects(
  Select: typeof BeforeUpgradeSelect,
  children: boolean,
  explicit = true,
  includeLate = false,
) {
  if (!form) {
    form = document.createElement('form');
    document.body.append(form);
    root = createRoot(form);
  }
  flushSync(() =>
    root?.render(
      <>
        <Select
          id="property"
          data-select-fixture-name="property"
          label="Property"
          name="property"
          placeholder={placeholder}
          ref={includeLate ? authorBeforeUpgrade : undefined}
          {...(explicit ? { value: '' } : {})}
        >
          {children && options}
        </Select>
        <Select
          id="omitted"
          data-select-fixture-name="omitted"
          label="Omitted"
          name="omitted"
          placeholder={placeholder}
          ref={includeLate ? authorBeforeUpgrade : undefined}
        >
          {children && options}
        </Select>
        {createElement(
          'ki-select',
          { name: 'attribute', label: 'Attribute', placeholder, ref: authorEmpty },
          children && options,
        )}
        {includeLate && (
          <Select
            id="late"
            data-select-fixture-name="late"
            label="Late options"
            name="late"
            placeholder={placeholder}
            ref={authorBeforeUpgrade}
            value=""
          />
        )}
      </>,
    ),
  );
  return form;
}

function authorBeforeUpgrade(node: HTMLElement | null): void {
  // Give the unregistered hosts real markup for the surrounding field. The
  // ref runs before the wrapper's layout effect writes properties such as id.
  // The value alone is supplied through the wrapper before upgrade.
  if (!node) return;
  const name = node.dataset['selectFixtureName'];
  if (!name) throw new Error('missing pre-upgrade fixture name');
  node.setAttribute('label', name);
  node.setAttribute('name', name);
  node.setAttribute('placeholder', placeholder);
}

function authorEmpty(node: HTMLElement | null): void {
  node?.setAttribute('value', '');
}

function labels(form: HTMLFormElement): (string | undefined)[] {
  return Array.from(
    form.querySelectorAll('ki-select'),
    (node) => node.shadowRoot?.querySelector('[part="value"]')?.textContent,
  );
}

afterEach(() => {
  root?.unmount();
  form?.remove();
  root = undefined;
  form = undefined;
});

it(`S34 preserves the React ${version} property through custom element upgrade`, async () => {
  expect(version.split('.')[0]).toBe(__KIMEN_EXPECTED_REACT_MAJOR__);
  expect(domVersion.split('.')[0]).toBe(__KIMEN_EXPECTED_REACT_MAJOR__);
  expect(customElements.get('ki-select')).toBeUndefined();
  const form = renderSelects(BeforeUpgradeSelect, true, true, true);
  const property = form.querySelector('ki-select[name="property"]');
  if (!property) throw new Error('missing unregistered property fixture');
  expect(property.shadowRoot).toBeNull();

  await import('../src/ki-select');
  await expect.poll(() => labels(form)).toEqual(['All', placeholder, 'All', placeholder]);
  expect(new FormData(form).get('property')).toBe('');
  expect(new FormData(form).has('omitted')).toBe(false);
  expect(new FormData(form).get('attribute')).toBe('');
  expect(property.hasAttribute('value')).toBe(false);

  const late = form.querySelector('ki-select[name="late"]');
  expect(new FormData(form).has('late')).toBe(false);
  const option = document.createElement('ki-option');
  option.setAttribute('value', '');
  option.textContent = 'All';
  late?.append(option);
  await expect.poll(() => labels(form)).toEqual(['All', placeholder, 'All', 'All']);
  expect(new FormData(form).get('late')).toBe('');
});

it.each([false, true])(
  `S34 selects an explicit empty React ${version} property (late options: %s)`,
  async (late) => {
    const { KiSelect } = await import('../src/ki-select');
    const form = renderSelects(KiSelect, !late);
    const changed = vi.fn();
    form.addEventListener('change', changed);
    form.addEventListener('input', changed);
    if (late) {
      await expect.poll(() => labels(form)).toEqual([placeholder, placeholder, placeholder]);
      expect([...new FormData(form)]).toEqual([]);
      const property = form.querySelector<SelectElement>('ki-select[name="property"]');
      if (!property) throw new Error('missing property fixture');
      property.value = 'fr';
      renderSelects(KiSelect, false);
      expect(property.value).toBe('');
      renderSelects(KiSelect, true);
    }
    await expect.poll(() => labels(form)).toEqual(['All', placeholder, 'All']);
    expect([...new FormData(form)]).toEqual([
      ['property', ''],
      ['attribute', ''],
    ]);
    expect(form.querySelector('ki-select[name="property"]')?.hasAttribute('value')).toBe(false);

    form.reset();
    await expect.poll(() => labels(form)).toEqual(['All', 'All', 'All']);
    expect([...new FormData(form)]).toEqual([
      ['property', ''],
      ['omitted', ''],
      ['attribute', ''],
    ]);

    renderSelects(KiSelect, true, false);
    renderSelects(KiSelect, true);
    await expect.poll(() => labels(form)).toEqual(['All', 'All', 'All']);

    const property = form.querySelector('ki-select[name="property"]');
    property?.setAttribute('value', 'fr');
    await expect.poll(() => labels(form)[0]).toBe('France');
    renderSelects(KiSelect, true);
    await expect.poll(() => labels(form)[0]).toBe('All');
    expect(property?.getAttribute('value')).toBe('fr');
    form.reset();
    await expect.poll(() => labels(form)[0]).toBe('France');
    expect(changed).not.toHaveBeenCalled();
  },
);
