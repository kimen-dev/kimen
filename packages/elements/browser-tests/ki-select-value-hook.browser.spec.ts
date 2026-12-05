// @spec:005-ki-select
import { expect, it } from 'vitest';
import { defineCustomElement as defineKiOption } from '../dist/components/ki-option.js';
import { KiSelect } from '../dist/components/ki-select.js';
import type { KiSelect as SelectImplementation } from '../dist/types/components/ki-select/ki-select.js';

it('S34 lets a subclass handle an explicit same-empty property write', async () => {
  const values: string[] = [];
  // The DOM facade omits protected members, which live on the implementation declaration.
  const SelectClass = KiSelect as unknown as new () => SelectImplementation & HTMLElement;
  class ExtendedSelect extends SelectClass {
    protected override valueChanged(value: string): void {
      values.push(value);
      super.valueChanged(value);
    }
  }

  customElements.define('ki-select', ExtendedSelect);
  defineKiOption();
  const form = document.createElement('form');
  form.innerHTML = `
    <ki-select name="country" label="Country" placeholder="Choose">
      <ki-option value="">All</ki-option>
    </ki-select>`;
  document.body.append(form);
  try {
    const select = form.querySelector('ki-select');
    if (!select) throw new Error('Missing fixture Select');
    const label = () => select.shadowRoot?.querySelector('[part="value"]')?.textContent;
    await expect.poll(label).toBe('Choose');
    select.value = '';
    await expect.poll(label).toBe('All');
    expect(values).toEqual(['']);
    expect(new FormData(form).get('country')).toBe('');
  } finally {
    form.remove();
  }
});
