// @spec:005-ki-select
import { expect, it } from 'vitest';
import { defineCustomElement as defineKiOption } from '../dist/components/ki-option.js';
import { defineCustomElement as defineKiSelect } from '../dist/components/ki-select.js';

it('S34 preserves a bare property authored before definition with eager and delayed options', async () => {
  const form = document.createElement('form');
  defineKiOption();
  form.innerHTML = `
    <ki-select name="omitted" label="Country" placeholder="Choose">
      <ki-option value="">All</ki-option>
    </ki-select>
    <ki-select name="before" label="Country" placeholder="Choose">
      <ki-option value="">All</ki-option>
    </ki-select>
    <ki-select name="delayed" label="Country" placeholder="Choose"></ki-select>
    <ki-select name="declared" value="fr" label="Country" placeholder="Choose">
      <ki-option value="">All</ki-option>
      <ki-option value="fr">France</ki-option>
    </ki-select>
    <ki-select name="updated" value="fr" label="Country" placeholder="Choose">
      <ki-option value="">All</ki-option>
      <ki-option value="fr">France</ki-option>
      <ki-option value="es">Spain</ki-option>
    </ki-select>
  `;
  const controls = [...form.querySelectorAll<HTMLElement & { value: string }>('ki-select')];
  const [, before, delayed, declared, updated] = controls;
  if (!before || !delayed || !declared || !updated) throw new Error('missing pre-upgrade controls');
  for (const control of [before, delayed, declared, updated]) control.value = '';
  const labels = () =>
    controls.map((el) => el.shadowRoot?.querySelector('[part="value"]')?.textContent);

  document.body.append(form);
  try {
    expect(customElements.get('ki-select')).toBeUndefined();
    defineKiSelect();
    updated.setAttribute('value', 'es');
    await expect.poll(labels).toEqual(['Choose', 'All', 'Choose', 'All', 'Spain']);
    expect([...new FormData(form)]).toEqual([
      ['before', ''],
      ['declared', ''],
      ['updated', 'es'],
    ]);
    expect(declared.getAttribute('value')).toBe('fr');

    delayed.append(
      Object.assign(document.createElement('ki-option'), { value: '', textContent: 'All' }),
    );
    await expect.poll(labels).toEqual(['Choose', 'All', 'All', 'All', 'Spain']);
    expect([...new FormData(form)]).toEqual([
      ['before', ''],
      ['delayed', ''],
      ['declared', ''],
      ['updated', 'es'],
    ]);

    form.reset();
    await expect.poll(() => labels()[3]).toBe('France');
    expect(new FormData(form).get('declared')).toBe('fr');
  } finally {
    form.remove();
  }
});
