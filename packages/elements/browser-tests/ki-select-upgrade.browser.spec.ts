// @spec:005-ki-select
import { expect, it } from 'vitest';

type Realm = Window & typeof globalThis & { selectFixtureReady: () => void };
type Select = HTMLElement & { value: string };
type ValidatingSelect = Select & { setCustomValidity(message: string): void };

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
  'S14 S15 S34 clears reset errors before applying a newer value with %s',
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
      const select = form.querySelector<ValidatingSelect>('ki-select');
      if (!select) throw new Error('missing Select');
      const label = () => select.shadowRoot?.querySelector('[part="value"]')?.textContent;
      const invalid = () =>
        select.shadowRoot?.querySelector('[role="combobox"]')?.getAttribute('aria-invalid');
      const submitted = () => new realm.FormData(form).get('country');
      const events: string[] = [];
      form.addEventListener('input', (event) => events.push(event.type));
      form.addEventListener('change', (event) => events.push(event.type));
      realm.document.body.append(form);

      expect(label()).toBeUndefined();
      select.setCustomValidity('Early application error');
      form.reset();
      select.value = 'fr';

      await expect.poll(label).toBe('France');
      expect(submitted()).toBe('fr');
      expect(select.matches(':valid')).toBe(true);
      expect(invalid()).toBe('false');

      select.setCustomValidity('Application error');
      expect(select.matches(':invalid')).toBe(true);
      form.reset();
      await expect.poll(label).toBe('Spain');
      expect(submitted()).toBe('es');
      expect(select.matches(':valid')).toBe(true);

      select.setCustomValidity('Another error');
      form.reset();
      select.value = '';
      await expect.poll(label).toBe('All');
      expect(submitted()).toBe('');
      expect(select.matches(':invalid')).toBe(true);
      select.value = 'fr';
      await expect.poll(label).toBe('France');
      expect(select.matches(':valid')).toBe(true);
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

      await expect.poll(() => readLabel(forwarded)).toBe('Choose');
      forwardedForm.reset();
      await expect.poll(() => readLabel(forwarded)).toBe('All');
      expect(new realm.FormData(forwardedForm).get('forwarded')).toBe('');
    } finally {
      frame.remove();
    }
  },
);
