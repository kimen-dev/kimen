// @spec:005-ki-select
// @spec:034-framework-wrappers
// @spec:002-ki-button
import type { Components } from '@kimen/elements/components';
import { KiSelect as SelectElement } from '@kimen/elements/components/ki-select.js';
import { createElement, useLayoutEffect, useRef, version } from 'react';
import { flushSync, version as domVersion } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- share the Select contract cases with Elements
import {
  pendingReleaseCase,
  updateChoices,
} from '../../elements/browser-tests/fixtures/select-value-cases.js';
// eslint-disable-next-line @nx/enforce-module-boundaries -- share the native form oracle across delivery tests
import {
  selectFormSnapshot,
  type ValidatingSelect,
} from '../../elements/browser-tests/fixtures/select-native-oracle.js';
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
  mutableProps: ['value'],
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

function ParentLayoutWrite({
  Select,
  initialValue,
  writtenValue,
}: {
  Select: typeof BeforeUpgradeSelect;
  initialValue: string | undefined;
  writtenValue: string;
}) {
  const field = useRef<SelectElement | null>(null);
  useLayoutEffect(() => {
    if (!field.current) throw new Error('missing parent layout-effect fixture');
    field.current.value = writtenValue;
  }, [writtenValue]);

  // Exercise the runtime write that JavaScript callers can make.
  const valueProp = { value: initialValue } as Pick<Components.KiSelect, 'value'>;
  return (
    <Select
      data-select-fixture-name="country"
      label="Country"
      name="country"
      placeholder={placeholder}
      {...valueProp}
      ref={(node) => {
        field.current = node;
        authorBeforeUpgrade(node);
      }}
    >
      {options}
    </Select>
  );
}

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
        {includeLate && <ParentLayoutWrite Select={Select} initialValue="" writtenValue="fr" />}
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

it(`S34 preserves ordered React ${version} properties through custom element upgrade`, async () => {
  expect(version.split('.')[0]).toBe(__KIMEN_EXPECTED_REACT_MAJOR__);
  expect(domVersion.split('.')[0]).toBe(__KIMEN_EXPECTED_REACT_MAJOR__);
  expect(customElements.get('ki-select')).toBeUndefined();
  const form = renderSelects(BeforeUpgradeSelect, true, true, true);
  const property = form.querySelector('ki-select[name="property"]');
  if (!property) throw new Error('missing unregistered property fixture');
  expect(property.shadowRoot).toBeNull();
  expect(form.querySelector<SelectElement>('ki-select[name="country"]')?.value).toBe('fr');

  await import('../src/ki-select');
  await expect.poll(() => labels(form)).toEqual(['All', placeholder, 'All', placeholder, 'France']);
  expect(new FormData(form).get('property')).toBe('');
  expect(new FormData(form).has('omitted')).toBe(false);
  expect(new FormData(form).get('attribute')).toBe('');
  expect(property.hasAttribute('value')).toBe(false);
  expect(new FormData(form).get('country')).toBe('fr');

  const late = form.querySelector('ki-select[name="late"]');
  expect(new FormData(form).has('late')).toBe(false);
  const option = document.createElement('ki-option');
  option.setAttribute('value', '');
  option.textContent = 'All';
  late?.append(option);
  await expect.poll(() => labels(form)).toEqual(['All', placeholder, 'All', 'All', 'France']);
  expect(new FormData(form).get('late')).toBe('');
});

it(`S15 S34 keeps the parent's newer React ${version} layout-effect write`, async () => {
  const { KiSelect } = await import('../src/ki-select');
  const form = renderSelects(KiSelect, true, true, true);
  const country = form.querySelector<SelectElement>('ki-select[name="country"]');
  expect(country?.value).toBe('fr');
  await expect.poll(() => labels(form).at(-1)).toBe('France');
  expect(new FormData(form).get('country')).toBe('fr');
});

it(`S34 keeps a React ${version} empty write after an undefined prop before render`, async () => {
  const { KiSelect } = await import('../src/ki-select');
  const fieldForm = document.createElement('form');
  const changed = vi.fn();
  fieldForm.addEventListener('input', changed);
  fieldForm.addEventListener('change', changed);
  document.body.append(fieldForm);
  form = fieldForm;
  root = createRoot(fieldForm);
  flushSync(() =>
    root?.render(<ParentLayoutWrite Select={KiSelect} initialValue={undefined} writtenValue="" />),
  );

  await expect.poll(() => labels(fieldForm)).toEqual(['All']);
  expect([...new FormData(fieldForm)]).toEqual([['country', '']]);
  expect(changed).not.toHaveBeenCalled();
});

it.each([false, true])(
  `S34 selects an explicit empty React ${version} property (late options: %s)`,
  async (late) => {
    expect(version.split('.')[0]).toBe(__KIMEN_EXPECTED_REACT_MAJOR__);
    expect(domVersion.split('.')[0]).toBe(__KIMEN_EXPECTED_REACT_MAJOR__);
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

    renderSelects(KiSelect, true, false);
    expect(property?.getAttribute('value')).toBe('fr');
    expect(labels(form)[0]).toBe('All');
    expect(new FormData(form).get('property')).toBe('');
    form.reset();
    await expect.poll(() => labels(form)[0]).toBe('France');
    expect(new FormData(form).get('property')).toBe('fr');
    expect(changed).not.toHaveBeenCalled();
  },
);

it.each(['fr', ''])(
  `S5 S25 S34 keeps the live React ${version} selection when a commit replaces the option for "%s"`,
  async (value) => {
    expect(version.split('.')[0]).toBe(__KIMEN_EXPECTED_REACT_MAJOR__);
    expect(domVersion.split('.')[0]).toBe(__KIMEN_EXPECTED_REACT_MAJOR__);
    const { KiSelect } = await import('../src/ki-select');
    const fieldForm = document.createElement('form');
    document.body.append(fieldForm);
    form = fieldForm;
    root = createRoot(fieldForm);
    const changed = vi.fn();
    fieldForm.addEventListener('input', changed);
    fieldForm.addEventListener('change', changed);
    const render = (key: string, label: string) => {
      flushSync(() =>
        root?.render(
          <KiSelect label="Country" name="country" placeholder={placeholder} value={value}>
            <KiOption key={key} value={value}>
              {label}
            </KiOption>
          </KiSelect>,
        ),
      );
    };

    render('initial', 'Original option');
    await expect.poll(() => labels(fieldForm)).toEqual(['Original option']);
    const original = fieldForm.querySelector('ki-option');
    expect(new FormData(fieldForm).get('country')).toBe(value);
    render('replacement', 'Replacement option');
    expect(fieldForm.querySelector('ki-option')).not.toBe(original);
    await expect.poll(() => labels(fieldForm)).toEqual(['Replacement option']);
    expect(new FormData(fieldForm).get('country')).toBe(value);
    expect(changed).not.toHaveBeenCalled();
  },
);

it(`S1 S8 S34 keeps the latest React ${version} value written during a Select commit`, async () => {
  expect(version.split('.')[0]).toBe(__KIMEN_EXPECTED_REACT_MAJOR__);
  expect(domVersion.split('.')[0]).toBe(__KIMEN_EXPECTED_REACT_MAJOR__);
  const { KiSelect } = await import('../src/ki-select');
  const fieldForm = document.createElement('form');
  document.body.append(fieldForm);
  form = fieldForm;
  root = createRoot(fieldForm);
  const render = (value: string) => {
    flushSync(() =>
      root?.render(
        <KiSelect label="Country" name="country" value={value}>
          <KiOption value="pt">Portugal</KiOption>
          <KiOption value="fr">France</KiOption>
          <KiOption value="es">Spain</KiOption>
        </KiSelect>,
      ),
    );
  };
  render('pt');
  await expect.poll(() => labels(fieldForm)).toEqual(['Portugal']);
  const field = fieldForm.querySelector('ki-select');
  const trigger = field?.shadowRoot?.querySelector<HTMLButtonElement>('[part="trigger"]');
  const row = field?.shadowRoot?.querySelectorAll<HTMLElement>('[role="option"]')[2];
  if (!field || !trigger || !row) throw new Error('missing reentrant Select fixture');
  const seen: [string, string, FormDataEntryValue | null][] = [];
  for (const [type, desired] of [
    ['input', 'fr'],
    ['change', 'es'],
  ] as const) {
    field.addEventListener(type, () => {
      render(desired);
      seen.push([type, field.value, new FormData(fieldForm).get('country')]);
    });
  }
  trigger.click();
  await expect.poll(() => trigger.getAttribute('aria-expanded')).toBe('true');
  row.click();
  expect(seen).toEqual([
    ['input', 'es', 'es'],
    ['change', 'es', 'es'],
  ]);
  expect(new FormData(fieldForm).get('country')).toBe('es');
  await expect.poll(() => labels(fieldForm)).toEqual(['Spain']);
});

it(`S1 S34 keeps a chosen empty duplicate through an unrelated React ${version} rerender`, async () => {
  expect(version.split('.')[0]).toBe(__KIMEN_EXPECTED_REACT_MAJOR__);
  expect(domVersion.split('.')[0]).toBe(__KIMEN_EXPECTED_REACT_MAJOR__);
  const { KiSelect } = await import('../src/ki-select');
  const fieldForm = document.createElement('form');
  document.body.append(fieldForm);
  form = fieldForm;
  root = createRoot(fieldForm);
  const render = (label: string, value: string) => {
    flushSync(() =>
      root?.render(
        <KiSelect label={label} name="country" value={value}>
          {options}
          <KiOption key="everywhere" value="">
            Everywhere
          </KiOption>
        </KiSelect>,
      ),
    );
  };
  render('Country', '');
  await expect.poll(() => labels(fieldForm)).toEqual(['All']);
  const field = fieldForm.querySelector<SelectElement>('ki-select');
  const trigger = field?.shadowRoot?.querySelector<HTMLButtonElement>('[part="trigger"]');
  const row = () => field?.shadowRoot?.querySelectorAll<HTMLElement>('[role="option"]')[2];
  if (!trigger || !field) throw new Error('missing duplicate-value fixture');
  trigger.click();
  await expect.poll(() => trigger.getAttribute('aria-expanded')).toBe('true');
  row()?.click();
  await expect.poll(() => labels(fieldForm)).toEqual(['Everywhere']);

  const input = vi.fn();
  const change = vi.fn();
  field.addEventListener('input', input);
  field.addEventListener('change', change);
  const write = vi.spyOn(field, 'value', 'set');
  const writeLabel = vi.spyOn(field, 'label', 'set');
  try {
    render('Destination', '');
    await expect
      .poll(() => field.shadowRoot?.querySelector('[part="label"]')?.textContent.trim())
      .toBe('Destination');
    expect(write).not.toHaveBeenCalled();
    expect(writeLabel).toHaveBeenCalledExactlyOnceWith('Destination');
    expect(labels(fieldForm)).toEqual(['Everywhere']);
    expect(row()?.getAttribute('aria-selected')).toBe('true');
    expect(new FormData(fieldForm).get('country')).toBe('');

    render('Destination', 'fr');
    expect(write).toHaveBeenCalledWith('fr');
    expect(writeLabel).toHaveBeenCalledExactlyOnceWith('Destination');
    await expect.poll(() => labels(fieldForm)).toEqual(['France']);
    expect(new FormData(fieldForm).get('country')).toBe('fr');
    expect(input).not.toHaveBeenCalled();
    expect(change).not.toHaveBeenCalled();
  } finally {
    writeLabel.mockRestore();
    write.mockRestore();
  }
});

it(`S7 restores a rejected KiInput edit on a React ${version} parent commit`, async () => {
  expect(version.split('.')[0]).toBe(__KIMEN_EXPECTED_REACT_MAJOR__);
  expect(domVersion.split('.')[0]).toBe(__KIMEN_EXPECTED_REACT_MAJOR__);
  const { KiInput } = await import('../src/ki-input');
  const fieldForm = document.createElement('form');
  document.body.append(fieldForm);
  form = fieldForm;
  root = createRoot(fieldForm);
  const render = (label: string, controlled = true) => {
    flushSync(() =>
      root?.render(
        <KiInput label={label} name="entry" {...(controlled ? { value: 'approved' } : {})} />,
      ),
    );
  };
  render('Before');
  const field = fieldForm.querySelector('ki-input');
  const input = () => field?.shadowRoot?.querySelector('input');
  await expect.poll(() => input()?.value).toBe('approved');
  const editor = input();
  if (!editor) throw new Error('missing KiInput editor');
  editor.value = 'rejected';
  editor.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
  expect(new FormData(fieldForm).get('entry')).toBe('rejected');

  render('After');
  await expect.poll(() => input()?.value).toBe('approved');
  expect(new FormData(fieldForm).get('entry')).toBe('approved');

  editor.value = 'local';
  editor.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
  render('Released', false);
  expect(field?.value).toBe('local');
  await expect.poll(() => input()?.value).toBe('local');
  expect(new FormData(fieldForm).get('entry')).toBe('local');
});

it(`S7 restores keyboard reachability and optional form submission after React ${version} removes RadioGroup flags`, async () => {
  expect(version.split('.')[0]).toBe(__KIMEN_EXPECTED_REACT_MAJOR__);
  expect(domVersion.split('.')[0]).toBe(__KIMEN_EXPECTED_REACT_MAJOR__);
  const { KiRadioGroup } = await import('../src/ki-radio-group');
  const { KiRadio } = await import('../src/ki-radio');
  const fieldForm = document.createElement('form');
  document.body.append(fieldForm);
  form = fieldForm;
  root = createRoot(fieldForm);
  const render = (supplied: boolean) => {
    flushSync(() =>
      root?.render(
        <>
          <button type="button">Before</button>
          <KiRadioGroup
            label="Country"
            name="country"
            {...(supplied ? { disabled: true, required: true } : {})}
          >
            <KiRadio value="es">Spain</KiRadio>
            <KiRadio value="fr">France</KiRadio>
          </KiRadioGroup>
        </>,
      ),
    );
  };
  render(true);
  const group = fieldForm.querySelector('ki-radio-group');
  const firstRadio = () => fieldForm.querySelector('ki-radio')?.shadowRoot?.querySelector('input');
  await expect.poll(() => firstRadio()?.disabled).toBe(true);
  const radio = firstRadio();
  if (!group || !radio) throw new Error('missing RadioGroup fixture');

  render(false);
  await expect
    .poll(() => [group.disabled, group.required, radio.disabled])
    .toEqual([false, false, false]);
  expect(group.hasAttribute('disabled')).toBe(false);
  expect(group.hasAttribute('required')).toBe(false);
  expect(fieldForm.checkValidity()).toBe(true);
  expect(new FormData(fieldForm).has('country')).toBe(false);
  fieldForm.querySelector('button')?.focus();
  await userEvent.keyboard('{Tab}');
  expect(radio.getRootNode()).toHaveProperty('activeElement', radio);
  await userEvent.keyboard(' ');
  expect(new FormData(fieldForm).get('country')).toBe('es');
});

it(`S7 removes a React ${version} submitter value and restores an ordinary prop default`, async () => {
  expect(version.split('.')[0]).toBe(__KIMEN_EXPECTED_REACT_MAJOR__);
  expect(domVersion.split('.')[0]).toBe(__KIMEN_EXPECTED_REACT_MAJOR__);
  const { KiButton } = await import('../src/ki-button');
  const fieldForm = document.createElement('form');
  document.body.append(fieldForm);
  form = fieldForm;
  root = createRoot(fieldForm);
  const entries: (FormDataEntryValue | null)[] = [];
  fieldForm.addEventListener('submit', (event) => {
    event.preventDefault();
    entries.push(new FormData(fieldForm, event.submitter).get('action'));
  });
  const render = (supplied: boolean) => {
    flushSync(() =>
      root?.render(
        <KiButton name="action" {...(supplied ? { value: 'approve', variant: 'primary' } : {})}>
          Submit
        </KiButton>,
      ),
    );
  };
  render(true);
  const field = fieldForm.querySelector('ki-button');
  const button = () => field?.shadowRoot?.querySelector('button');
  await expect.poll(button).toBeTruthy();
  button()?.click();
  expect(entries).toEqual(['approve']);

  render(false);
  await expect.poll(() => field?.hasAttribute('value')).toBe(false);
  expect(field?.variant).toBe('secondary');
  button()?.click();
  expect(entries).toEqual(['approve', '']);
});

it(`${pendingReleaseCase.name} in React ${version}`, async () => {
  expect(version.split('.')[0]).toBe(__KIMEN_EXPECTED_REACT_MAJOR__);
  expect(domVersion.split('.')[0]).toBe(__KIMEN_EXPECTED_REACT_MAJOR__);
  const { KiSelect } = await import('../src/ki-select');
  const fieldForm = document.createElement('form');
  document.body.append(fieldForm);
  form = fieldForm;
  root = createRoot(fieldForm);
  let value = pendingReleaseCase.initialValue;
  let choices = pendingReleaseCase.start;
  const changed = vi.fn();
  fieldForm.addEventListener('input', changed);
  fieldForm.addEventListener('change', changed);
  const render = () => {
    flushSync(() =>
      root?.render(
        <KiSelect
          label="Country"
          name="country"
          placeholder={placeholder}
          {...(value === undefined ? {} : { value })}
        >
          {choices.map((choice) => (
            <KiOption
              key={choice.id}
              {...(choice.value === undefined ? {} : { value: choice.value })}
            >
              {choice.label}
            </KiOption>
          ))}
        </KiSelect>,
      ),
    );
  };
  const check = async ({ selected, formValue }: typeof pendingReleaseCase.expected) => {
    const option = choices.find(({ id }) => id === selected);
    await expect.poll(() => labels(fieldForm)).toEqual([option?.label ?? placeholder]);
    const field = fieldForm.querySelector('ki-select');
    await expect
      .poll(() => field?.shadowRoot?.querySelectorAll('[role="option"]').length)
      .toBe(choices.length);
    expect(new FormData(fieldForm).get('country')).toBe(formValue);
    expect(changed).not.toHaveBeenCalled();
  };

  render();
  await check(pendingReleaseCase.expected);
  for (const { operation, expected } of pendingReleaseCase.steps) {
    if (operation.kind === 'release') value = undefined;
    if (operation.kind === 'request') value = operation.value;
    choices = updateChoices(choices, operation);
    render();
    await check(expected);
  }
});

const selectDeliveryEntries = {
  'per-tag entry': `
    import { defineCustomElement as defineOption } from '/kimen-loader-fixture/dist/components/ki-option.js';
    import { defineCustomElement as defineSelect } from '/kimen-loader-fixture/dist/components/ki-select.js';
    defineOption();
    defineSelect();
  `,
  'npm loader': `
    import { defineCustomElements } from '/kimen-loader-fixture/loader/index.js';
    await defineCustomElements();
  `,
  'site lazy bundle': "import '/kimen-loader-fixture/dist/kimen/kimen.esm.js';",
};

it.each(Object.entries(selectDeliveryEntries))(
  `S5 S25 S34 preserves React ${version} release order with the %s`,
  async (_, entry) => {
    expect(version.split('.')[0]).toBe(__KIMEN_EXPECTED_REACT_MAJOR__);
    expect(domVersion.split('.')[0]).toBe(__KIMEN_EXPECTED_REACT_MAJOR__);
    const frame = document.createElement('iframe');
    document.body.append(frame);
    const realm = frame.contentWindow as (Window & typeof globalThis) | null;
    if (!realm) throw new Error('missing Select upgrade realm');
    const fieldForm = realm.document.createElement('form');
    realm.document.body.append(fieldForm);
    const frameRoot = createRoot(fieldForm);
    const changed = vi.fn();
    fieldForm.addEventListener('input', changed);
    fieldForm.addEventListener('change', changed);
    const cases = [
      { name: 'released-empty', value: '', label: placeholder, submit: null },
      { name: 'released-fr', value: 'fr', label: placeholder, submit: null },
      { name: 'new-empty', value: '', label: 'All', submit: '' },
      { name: 'new-fr', value: 'fr', label: 'France', submit: 'fr' },
    ];
    const render = (supplied: boolean) => {
      flushSync(() => {
        frameRoot.render(
          cases.map(({ name, value }) => (
            <BeforeUpgradeSelect
              key={name}
              data-select-fixture-name={name}
              label="Country"
              name={name}
              placeholder={placeholder}
              ref={authorBeforeUpgrade}
              {...(supplied ? { value } : {})}
            />
          )),
        );
      });
    };

    try {
      expect(realm.customElements.get('ki-select')).toBeUndefined();
      render(true);
      const fields = [...fieldForm.querySelectorAll('ki-select')];
      expect(fields.map(({ value }) => value)).toEqual(cases.map(({ value }) => value));
      render(false);
      expect(fields.map(({ value }) => value)).toEqual(cases.map(() => undefined));
      for (const [index, field] of fields.entries()) {
        const fixture = cases[index];
        if (fixture?.submit != null) field.value = fixture.value;
      }

      const script = realm.document.createElement('script');
      script.type = 'module';
      const fixtureRealm = realm as typeof realm & { selectFixtureReady: () => void };
      const loaded = new Promise<void>((resolve, reject) => {
        fixtureRealm.selectFixtureReady = resolve;
        script.addEventListener('error', reject, { once: true });
      });
      script.textContent = `${entry}\nglobalThis.selectFixtureReady();`;
      realm.document.head.append(script);
      await loaded;
      await expect.poll(() => labels(fieldForm)).toEqual(cases.map(() => placeholder));

      for (const field of fields) {
        field.innerHTML =
          '<ki-option value="">All</ki-option><ki-option value="fr">France</ki-option>';
      }
      await expect
        .poll(() =>
          fields.map((field) => field.shadowRoot?.querySelectorAll('[role="option"]').length),
        )
        .toEqual(cases.map(() => 2));
      await expect.poll(() => labels(fieldForm)).toEqual(cases.map(({ label }) => label));
      expect(cases.map(({ name }) => new realm.FormData(fieldForm).get(name))).toEqual(
        cases.map(({ submit }) => submit),
      );
      expect(changed).not.toHaveBeenCalled();

      for (const resetFirst of [true, false]) {
        const resetForm = realm.document.createElement('form');
        const nativeForm = realm.document.createElement('form');
        resetForm.addEventListener('input', changed);
        resetForm.addEventListener('change', changed);
        nativeForm.innerHTML =
          '<select name="country"><option value="">All</option><option value="fr">France</option></select>';
        realm.document.body.append(resetForm, nativeForm);
        const resetRoot = createRoot(resetForm);
        const native = nativeForm.querySelector('select');
        if (!native) throw new Error('missing native release oracle');
        native.value = 'fr';
        const renderField = (supplied: boolean) => {
          flushSync(() => {
            resetRoot.render(
              <BeforeUpgradeSelect
                label="Country"
                name="country"
                placeholder={placeholder}
                {...(supplied ? { value: 'fr' } : {})}
              >
                {createElement('ki-option', { value: '' }, 'All')}
                {createElement('ki-option', { value: 'fr' }, 'France')}
              </BeforeUpgradeSelect>,
            );
          });
        };

        try {
          renderField(true);
          expect(
            resetForm.querySelector('ki-select')?.shadowRoot?.querySelector('[part="value"]') ??
              null,
          ).toBeNull();
          if (resetFirst) resetForm.reset();
          renderField(false);
          if (!resetFirst) resetForm.reset();
          nativeForm.reset();

          await expect
            .poll(() => labels(resetForm))
            .toEqual([native.selectedOptions[0]?.textContent]);
          const resetField = resetForm.querySelector<ValidatingSelect>('ki-select');
          if (!resetField) throw new Error('missing released Select');
          expect(selectFormSnapshot(resetField, resetForm, realm)).toEqual(
            selectFormSnapshot(native, nativeForm, realm),
          );
          expect(changed).not.toHaveBeenCalled();
        } finally {
          resetRoot.unmount();
          resetForm.remove();
          nativeForm.remove();
        }
      }
    } finally {
      frameRoot.unmount();
      frame.remove();
    }
  },
);

it.each([
  { reassert: false, value: 'es', label: 'Spain' },
  { reassert: true, value: 'fr', label: 'France' },
])(
  `S7 S14 S15 S34 orders a React ${version} commit after a pre-render reset ($reassert)`,
  async ({ reassert, value, label }) => {
    expect(version.split('.')[0]).toBe(__KIMEN_EXPECTED_REACT_MAJOR__);
    expect(domVersion.split('.')[0]).toBe(__KIMEN_EXPECTED_REACT_MAJOR__);
    const { KiSelect } = await import('../src/ki-select');
    const fieldForm = document.createElement('form');
    document.body.append(fieldForm);
    form = fieldForm;
    root = createRoot(fieldForm);
    const changed = vi.fn();
    fieldForm.addEventListener('input', changed);
    fieldForm.addEventListener('change', changed);
    const authorDefault = (node: SelectElement | null) => {
      node?.setAttribute('value', 'es');
      node?.setAttribute('custom-error', 'Server error');
    };
    const render = (hint: string) => {
      flushSync(() =>
        root?.render(
          <KiSelect label="Country" labelHint={hint} name="country" value="fr" ref={authorDefault}>
            {options}
            <KiOption value="es">Spain</KiOption>
          </KiSelect>,
        ),
      );
    };

    render('Before reset');
    const field = fieldForm.querySelector<
      SelectElement & { setCustomValidity(message: string): void }
    >('ki-select');
    if (!field) throw new Error('missing Select');
    expect(field.value).toBe('fr');
    expect(field.shadowRoot?.querySelector('[part="value"]') ?? null).toBeNull();
    field.setCustomValidity('Application error');
    fieldForm.reset();
    if (reassert) render('After reset');

    await expect.poll(() => labels(fieldForm)).toEqual([label]);
    expect(new FormData(fieldForm).get('country')).toBe(value);
    expect(field.getAttribute('value')).toBe('es');
    expect(field.matches(':invalid')).toBe(true);
    expect(changed).not.toHaveBeenCalled();
  },
);

it.each([
  { value: '', label: 'All', writeAfterRelease: true },
  { value: 'fr', label: 'France', writeAfterRelease: true },
  { value: '', label: placeholder, writeAfterRelease: false },
  { value: 'fr', label: placeholder, writeAfterRelease: false },
])(
  `S5 S25 S34 orders a bare value write after early React ${version} release ($value, $writeAfterRelease)`,
  async ({ value, label, writeAfterRelease }) => {
    expect(version.split('.')[0]).toBe(__KIMEN_EXPECTED_REACT_MAJOR__);
    expect(domVersion.split('.')[0]).toBe(__KIMEN_EXPECTED_REACT_MAJOR__);
    const { KiSelect } = await import('../src/ki-select');
    const fieldForm = document.createElement('form');
    document.body.append(fieldForm);
    form = fieldForm;
    root = createRoot(fieldForm);
    const changed = vi.fn();
    fieldForm.addEventListener('input', changed);
    fieldForm.addEventListener('change', changed);
    const render = (supplied?: string, ready = false) => {
      flushSync(() =>
        root?.render(
          <KiSelect
            label="Country"
            name="country"
            placeholder={placeholder}
            {...(supplied === undefined ? {} : { value: supplied })}
          >
            {ready && options}
          </KiSelect>,
        ),
      );
    };
    render(value);
    const field = fieldForm.querySelector('ki-select');
    if (!field) throw new Error('missing Select');
    expect(field.shadowRoot?.querySelector('[part="value"]') ?? null).toBeNull();
    render();
    if (writeAfterRelease) field.value = value;
    await expect.poll(() => labels(fieldForm)).toEqual([placeholder]);
    render(undefined, true);

    await expect
      .poll(() => field.shadowRoot?.querySelectorAll('[role="option"]').length)
      .toBe(options.length);
    await expect.poll(() => labels(fieldForm)).toEqual([label]);
    expect(new FormData(fieldForm).get('country')).toBe(writeAfterRelease ? value : null);
    expect(changed).not.toHaveBeenCalled();
  },
);

it.each([false, true])(
  `S7 cancels React ${version} CheckboxGroup requests for late options (authored check: %s)`,
  async (authored) => {
    expect(version.split('.')[0]).toBe(__KIMEN_EXPECTED_REACT_MAJOR__);
    expect(domVersion.split('.')[0]).toBe(__KIMEN_EXPECTED_REACT_MAJOR__);
    const { KiCheckboxGroup } = await import('../src/ki-checkbox-group');
    const { KiCheckbox } = await import('../src/ki-checkbox');
    const fieldForm = document.createElement('form');
    document.body.append(fieldForm);
    form = fieldForm;
    root = createRoot(fieldForm);
    const kept = authored ? ['kept'] : [];
    const render = (supplied: boolean, late: boolean) => {
      flushSync(() =>
        root?.render(
          <KiCheckboxGroup
            label="Topics"
            name="topics"
            {...(supplied ? { value: [...kept, 'late'] } : {})}
          >
            {authored && (
              <KiCheckbox key="kept" value="kept" checked>
                Kept
              </KiCheckbox>
            )}
            {late && (
              <KiCheckbox key="late" value="late">
                Late
              </KiCheckbox>
            )}
          </KiCheckboxGroup>,
        ),
      );
    };
    const submitted = () => new FormData(fieldForm).getAll('topics');
    render(!authored, false);
    const group = fieldForm.querySelector('ki-checkbox-group');
    await expect.poll(() => group?.shadowRoot?.querySelector('fieldset')).toBeTruthy();
    await expect.poll(() => group?.value).toEqual(kept);
    if (authored) render(true, false);
    render(false, false);
    render(false, true);

    const lateCheckbox = () =>
      fieldForm.querySelector<HTMLKiCheckboxElement>('ki-checkbox[value="late"]');
    await expect.poll(() => lateCheckbox()?.shadowRoot?.querySelector('input')).toBeTruthy();
    expect(lateCheckbox()?.checked).toBe(false);
    expect(submitted()).toEqual(kept);
    if (authored) {
      fieldForm.reset();
      expect(submitted()).toEqual(kept);
    }
  },
);

it(`S7 cancels a React ${version} SegmentedControl request before the first render`, async () => {
  expect(version.split('.')[0]).toBe(__KIMEN_EXPECTED_REACT_MAJOR__);
  expect(domVersion.split('.')[0]).toBe(__KIMEN_EXPECTED_REACT_MAJOR__);
  const { KiSegmentedControl } = await import('../src/ki-segmented-control');
  const { KiSegment } = await import('../src/ki-segment');
  const fieldForm = document.createElement('form');
  document.body.append(fieldForm);
  form = fieldForm;
  root = createRoot(fieldForm);
  const render = (supplied: boolean, late: boolean) => {
    flushSync(() =>
      root?.render(
        <KiSegmentedControl label="Filter" {...(supplied ? { value: 'late' } : {})}>
          <KiSegment key="first" value="first">
            First
          </KiSegment>
          {late && (
            <KiSegment key="late" value="late">
              Late
            </KiSegment>
          )}
        </KiSegmentedControl>,
      ),
    );
  };
  render(true, false);
  render(false, false);
  const field = fieldForm.querySelector('ki-segmented-control');
  await expect.poll(() => field?.value).toBe('first');
  render(false, true);
  const lateButton = () =>
    fieldForm.querySelector('ki-segment[value="late"]')?.shadowRoot?.querySelector('button');
  await expect.poll(() => lateButton()?.disabled).toBe(false);
  expect(lateButton()?.getAttribute('aria-checked')).toBe('false');
  expect(field?.value).toBe('first');
});

it(`S25 releases a React ${version} option's explicit value when its prop is removed`, async () => {
  const { KiSelect } = await import('../src/ki-select');
  const fieldForm = document.createElement('form');
  document.body.append(fieldForm);
  form = fieldForm;
  root = createRoot(fieldForm);
  const render = (explicit: boolean) => {
    flushSync(() =>
      root?.render(
        <KiSelect label="Country" name="country">
          <KiOption {...(explicit ? { value: 'fr' } : {})}>
            {explicit ? 'France' : 'Frankreich'}
          </KiOption>
        </KiSelect>,
      ),
    );
  };
  render(true);
  const field = fieldForm.querySelector('ki-select');
  const part = (name: string) => field?.shadowRoot?.querySelector<HTMLElement>(`[part="${name}"]`);
  await expect.poll(() => part('option')?.textContent.trim()).toBe('France');
  part('trigger')?.click();
  await expect.poll(() => part('trigger')?.getAttribute('aria-expanded')).toBe('true');
  part('option')?.click();
  expect(new FormData(fieldForm).get('country')).toBe('fr');

  render(false);
  await expect.poll(() => labels(fieldForm)).toEqual(['Frankreich']);
  await expect.poll(() => new FormData(fieldForm).get('country')).toBe('Frankreich');
});
