// @spec:005-ki-select
import { expect, it } from 'vitest';
import { selectFormSnapshot, type ValidatingSelect } from './fixtures/select-native-oracle';

type Realm = Window & typeof globalThis & { selectFixtureReady: () => void };
type Select = HTMLElement & { value: string };

const entrypoints = {
  'per-tag modules': `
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

async function registerDelivery(realm: Realm, entrypoint: string): Promise<void> {
  const script = realm.document.createElement('script');
  script.type = 'module';
  script.textContent = `${entrypoint}\nglobalThis.selectFixtureReady();`;
  const loaded = new Promise<void>((resolve, reject) => {
    realm.selectFixtureReady = resolve;
    script.addEventListener('error', reject, { once: true });
  });
  realm.document.head.append(script);
  await loaded;
  await realm.customElements.whenDefined('ki-select');
}

async function registerFreshDelivery(realm: Realm, entrypoint: string): Promise<void> {
  // The npm loader registers tags found in the document.
  const witness = realm.document.createElement('div');
  witness.hidden = true;
  witness.innerHTML = '<ki-select></ki-select><ki-option></ki-option>';
  realm.document.body.append(witness);
  await registerDelivery(realm, entrypoint);
  witness.remove();
}

it.each(Object.entries(entrypoints))(
  'S34 preserves empty property writes across definition and first render with %s',
  async (_, entrypoint) => {
    const frame = document.createElement('iframe');
    document.body.append(frame);
    try {
      const realm = frame.contentWindow as Realm;
      const form = realm.document.createElement('form');
      const addSelect = (name: string, defaultValue = '') => {
        const select = realm.document.createElement('ki-select') as Select;
        select.setAttribute('name', name);
        select.setAttribute('label', 'Country');
        select.setAttribute('placeholder', 'Choose');
        if (defaultValue) select.setAttribute('value', defaultValue);
        if (name !== 'delayed') {
          select.innerHTML = `
            <ki-option value="">All</ki-option>
            <ki-option value="fr">France</ki-option>
            <ki-option value="es">Spain</ki-option>
          `;
        }
        form.append(select);
        return select;
      };
      const label = (select: Select) => select.shadowRoot?.querySelector('[part="value"]');
      const entries = () => [...new realm.FormData(form)];

      const omitted = addSelect('omitted');
      const before = addSelect('before');
      const delayed = addSelect('delayed');
      const declared = addSelect('declared', 'fr');
      const updated = addSelect('updated', 'fr');
      for (const select of [before, delayed, declared, updated]) select.value = '';
      realm.document.body.append(form);

      expect(realm.customElements.get('ki-select')).toBeUndefined();
      await registerDelivery(realm, entrypoint);
      updated.setAttribute('value', 'es');

      const after = addSelect('after');
      const afterDeclared = addSelect('after-declared', 'fr');
      for (const select of [after, afterDeclared]) {
        expect(label(select)?.textContent).toBeUndefined();
        select.value = '';
      }

      const labels = () =>
        [omitted, before, delayed, declared, updated, after, afterDeclared].map(
          (select) => label(select)?.textContent,
        );
      await expect.poll(labels).toEqual(['Choose', 'All', 'Choose', 'All', 'Spain', 'All', 'All']);
      expect(entries()).toEqual([
        ['before', ''],
        ['declared', ''],
        ['updated', 'es'],
        ['after', ''],
        ['after-declared', ''],
      ]);
      expect(declared.getAttribute('value')).toBe('fr');
      expect(afterDeclared.getAttribute('value')).toBe('fr');

      delayed.innerHTML = '<ki-option value="">All</ki-option>';
      await expect.poll(() => label(delayed)?.textContent).toBe('All');
      expect(new realm.FormData(form).get('delayed')).toBe('');

      form.reset();
      await expect
        .poll(() => [label(declared)?.textContent, label(afterDeclared)?.textContent])
        .toEqual(['France', 'France']);
      expect(new realm.FormData(form).get('declared')).toBe('fr');
      expect(new realm.FormData(form).get('after-declared')).toBe('fr');
    } finally {
      frame.remove();
    }
  },
);

it.each(Object.entries(entrypoints))(
  'S14 S15 S34 renders a required Select after an early reset and later write with %s',
  async (_, entrypoint) => {
    const frame = document.createElement('iframe');
    document.body.append(frame);
    try {
      const realm = frame.contentWindow as Realm;
      await registerFreshDelivery(realm, entrypoint);
      const form = realm.document.createElement('form');
      form.innerHTML = `
        <ki-select name="country" label="Country" value="es" required custom-error="Server error">
          <ki-option value="">All</ki-option>
          <ki-option value="es">Spain</ki-option>
          <ki-option value="fr">France</ki-option>
        </ki-select>
      `;
      const select = form.querySelector('ki-select');
      if (!select) throw new Error('missing Select');
      const label = () => select.shadowRoot?.querySelector('[part="value"]')?.textContent;
      const events: string[] = [];
      form.addEventListener('input', (event) => events.push(event.type));
      form.addEventListener('change', (event) => events.push(event.type));
      realm.document.body.append(form);

      expect(label()).toBeUndefined();
      form.reset();
      select.value = 'fr';

      await expect.poll(label).toBe('France');
      expect(new realm.FormData(form).get('country')).toBe('fr');
      expect(select.matches(':valid')).toBe(true);
      expect(
        select.shadowRoot?.querySelector('[role="combobox"]')?.getAttribute('aria-invalid'),
      ).toBe('false');
      expect(events).toEqual([]);
    } finally {
      frame.remove();
    }
  },
);

it.each(Object.entries(entrypoints))(
  'S15 S24 S34 resets only to an empty option present at reset time with %s',
  async (_, entrypoint) => {
    const frame = document.createElement('iframe');
    document.body.append(frame);
    try {
      const realm = frame.contentWindow as Realm;
      await registerFreshDelivery(realm, entrypoint);

      const form = realm.document.createElement('form');
      const addField = (name: string, options: string) => {
        const field = realm.document.createElement('ki-select');
        field.setAttribute('name', name);
        field.setAttribute('label', 'Country');
        field.setAttribute('placeholder', 'Choose');
        field.innerHTML = options;
        form.append(field);
        return field;
      };
      const empty = '<ki-option value="">All</ki-option>';
      const eager = addField('eager', empty);
      const delayed = addField('delayed', '');
      const replaced = addField('replaced', empty);
      const superseded = addField('superseded', `${empty}<ki-option value="fr">France</ki-option>`);
      const readLabel = (field: HTMLElement) =>
        field.shadowRoot?.querySelector('[part="value"]')?.textContent;
      const fields = [eager, delayed, replaced, superseded];
      const labels = () => fields.map(readLabel);
      const entries = () => [...new realm.FormData(form)];
      const events: string[] = [];
      form.addEventListener('input', (event) => events.push(event.type));
      form.addEventListener('change', (event) => events.push(event.type));
      realm.document.body.append(form);

      expect(labels()).toEqual(fields.map(() => undefined));
      form.reset();
      delayed.innerHTML = empty;
      replaced.innerHTML = '<ki-option value="">Everywhere</ki-option>';
      superseded.value = 'fr';

      await expect.poll(labels).toEqual(['All', 'Choose', 'Choose', 'France']);
      expect(entries()).toEqual([
        ['eager', ''],
        ['superseded', 'fr'],
      ]);

      form.reset();
      await expect.poll(labels).toEqual(['All', 'All', 'Everywhere', 'All']);
      expect(entries()).toEqual(fields.map((field) => [field.getAttribute('name'), '']));
      expect(events).toEqual([]);

      const forwarding = realm.document.createElement('div');
      const shadow = forwarding.attachShadow({ mode: 'open' });
      shadow.innerHTML = `
        <form><ki-select name="forwarded" label="Country" placeholder="Choose">
          <slot name="options"></slot>
        </ki-select></form>
      `;
      forwarding.innerHTML = '<ki-option slot="options" value="">All</ki-option>';
      realm.document.body.append(forwarding);
      const forwardedForm = shadow.querySelector('form');
      const forwarded = shadow.querySelector('ki-select');
      if (!forwardedForm || !forwarded) throw new Error('missing forwarded Select');

      expect(readLabel(forwarded)).toBeUndefined();
      forwardedForm.reset();
      await expect.poll(() => readLabel(forwarded)).toBe('All');
      expect(new realm.FormData(forwardedForm).get('forwarded')).toBe('');

      forwarded.value = 'missing';
      await expect.poll(() => readLabel(forwarded)).toBe('Choose');
      forwardedForm.reset();
      await expect.poll(() => readLabel(forwarded)).toBe('All');
      expect(new realm.FormData(forwardedForm).get('forwarded')).toBe('');
    } finally {
      frame.remove();
    }
  },
);

type Operation =
  | { kind: 'value' | 'imperative' | 'declarative'; value: string }
  | { kind: 'required'; value: boolean }
  | { kind: 'reset' | 'add' | 'replace' | 'remove' };

function requiredField<T extends Element>(field: T | null, tag: string): T {
  if (!field) throw new Error(`missing ${tag} oracle field`);
  return field;
}

const allowedDifferences = {
  omitted: {
    spec: '005 S24/S34: omission leaves the placeholder and omits the form entry',
    native: { value: '', selected: 'All', formData: [['country', '']] },
    kimen: { value: '', selected: null, formData: [] },
  },
  removedSelection: {
    spec: '005 S25: removal or replacement clears the selected option by identity',
    native: { value: '', selected: 'All', formData: [['country', '']] },
    kimen: { value: '', selected: null, formData: [] },
  },
} as const;

it.each(Object.entries(entrypoints))(
  'S5 S14 S15 S24 S25 S34 agrees with the native form lifecycle in %s',
  async (_, entrypoint) => {
    const frame = document.createElement('iframe');
    document.body.append(frame);
    try {
      const realm = frame.contentWindow as Realm;
      await registerFreshDelivery(realm, entrypoint);
      const doc = realm.document;
      for (const timing of ['before render', 'after render'] as const) {
        for (const requested of ['', 'fr']) {
          const omitDefault = requested === 'fr';
          const nativeForm = doc.createElement('form');
          const kimenForm = doc.createElement('form');
          nativeForm.innerHTML = `
            <select name="country" required>
              <option value="">All</option><option value="es" ${omitDefault ? '' : 'selected'}>Spain</option>
              <option value="fr">France</option>
            </select>`;
          kimenForm.innerHTML = `
            <ki-select name="country" label="Country" ${omitDefault ? '' : 'value="es"'} required>
              <ki-option value="">All</ki-option><ki-option value="es">Spain</ki-option>
              <ki-option value="fr">France</ki-option>
            </ki-select>`;
          const native = requiredField(nativeForm.querySelector('select'), 'select');
          const kimen = requiredField(
            kimenForm.querySelector<ValidatingSelect>('ki-select'),
            'ki-select',
          );
          const events: string[] = [];
          kimenForm.addEventListener('input', (event) => events.push(event.type));
          kimenForm.addEventListener('change', (event) => events.push(event.type));
          doc.body.append(nativeForm, kimenForm);
          const rendered = () => kimen.shadowRoot?.querySelector('[part="value"]') != null;
          if (timing === 'before render') expect(rendered()).toBe(false);
          else await expect.poll(rendered).toBe(true);

          // Native has one custom validity channel. The Kimen declarative
          // overlay (005 S15, 036 FR-003) is adapted at the input, so it
          // cannot mask a difference in the observed validity or message.
          let imperative = '';
          let declarative = '';
          function apply(operation: Operation, index: number) {
            switch (operation.kind) {
              case 'value':
                native.value = kimen.value = operation.value;
                break;
              case 'required':
                native.required = operation.value;
                kimen.toggleAttribute('required', operation.value);
                break;
              case 'imperative':
                imperative = operation.value;
                kimen.setCustomValidity(imperative);
                native.setCustomValidity(declarative || imperative);
                expect(kimen.validity.customError).toBe(native.validity.customError);
                expect(kimen.validationMessage).toBe(native.validationMessage);
                expect(kimenForm.checkValidity()).toBe(nativeForm.checkValidity());
                break;
              case 'declarative': {
                const previous = native.getAttribute('custom-error');
                for (const field of [native, kimen]) {
                  if (operation.value) field.setAttribute('custom-error', operation.value);
                  else field.removeAttribute('custom-error');
                }
                const authored = native.getAttribute('custom-error');
                // Reset withdraws the overlay and leaves its authored text in
                // place. Rewriting that text does not issue a new error.
                if (authored !== previous) {
                  declarative = authored ?? '';
                  native.setCustomValidity(declarative || imperative);
                }
                break;
              }
              case 'reset':
                nativeForm.reset();
                kimenForm.reset();
                if (declarative) native.setCustomValidity(imperative);
                declarative = '';
                break;
              case 'add':
              case 'replace':
              case 'remove':
                for (const [field, tag] of [
                  [native, 'option'],
                  [kimen, 'ki-option'],
                ] as const) {
                  const extra = field.querySelector('[value="pt"]');
                  if (operation.kind === 'remove') extra?.remove();
                  else {
                    const option = doc.createElement(tag);
                    option.setAttribute('value', 'pt');
                    option.textContent = `Portugal ${String(index)}`;
                    if (operation.kind === 'replace') extra?.replaceWith(option);
                    else field.append(option);
                  }
                }
                break;
            }
          }

          async function compare(step: string, difference?: keyof typeof allowedDifferences) {
            await expect.poll(rendered).toBe(true);
            const expected = selectFormSnapshot(native, nativeForm, realm);
            const allowed = difference && allowedDifferences[difference];
            if (allowed) expect(expected, allowed.spec).toMatchObject(allowed.native);
            await expect
              .poll(() => selectFormSnapshot(kimen, kimenForm, realm), {
                message: allowed ? allowed.spec : step,
              })
              .toEqual(allowed ? { ...expected, ...allowed.kimen } : expected);
            expect(events).toEqual([]);
          }
          if (timing === 'after render' && omitDefault) await compare('initial state', 'omitted');

          const early: Operation[] = [
            { kind: 'imperative', value: 'Application error' },
            { kind: 'declarative', value: 'Server error' },
            { kind: 'reset' },
            { kind: 'value', value: requested },
            { kind: 'add' },
            { kind: 'replace' },
            { kind: 'remove' },
          ];
          for (const [index, operation] of early.entries()) {
            apply(operation, index);
            if (timing === 'after render') {
              await compare(
                `${timing}: ${operation.kind}`,
                omitDefault && index < 2 ? 'omitted' : undefined,
              );
            }
          }
          await compare(`${timing}: reset followed by ${JSON.stringify(requested)}`);

          const live: (Operation & { nativeMessage?: string })[] = [
            { kind: 'declarative', value: 'Server error', nativeMessage: 'Application error' },
            { kind: 'declarative', value: '' },
            { kind: 'declarative', value: 'Server error', nativeMessage: 'Server error' },
            { kind: 'declarative', value: '' },
            { kind: 'imperative', value: '' },
            { kind: 'required', value: false },
            { kind: 'add' },
            { kind: 'value', value: 'pt' },
            { kind: 'replace' },
            { kind: 'value', value: 'pt' },
            { kind: 'remove' },
            { kind: 'value', value: '' },
            { kind: 'required', value: true },
            { kind: 'reset' },
          ];
          for (const [index, operation] of live.entries()) {
            apply(operation, index);
            if (operation.nativeMessage !== undefined) {
              expect(native.validationMessage).toBe(operation.nativeMessage);
            }
            const removedChoice = operation.kind === 'remove' || operation.kind === 'replace';
            await compare(
              `live: ${String(index + 1)} ${operation.kind}`,
              removedChoice ? 'removedSelection' : undefined,
            );
          }
          nativeForm.remove();
          kimenForm.remove();
        }
      }
    } finally {
      frame.remove();
    }
  },
);
