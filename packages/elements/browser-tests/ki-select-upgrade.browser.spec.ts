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
  `;
  const controls = [...form.querySelectorAll<HTMLElement & { value: string }>('ki-select')];
  const before = controls[1];
  const delayed = controls[2];
  if (!before || !delayed) throw new Error('missing pre-upgrade controls');
  before.value = '';
  delayed.value = '';
  const labels = () =>
    controls.map((el) => el.shadowRoot?.querySelector('[part="value"]')?.textContent);

  document.body.append(form);
  try {
    expect(customElements.get('ki-select')).toBeUndefined();
    defineKiSelect();
    await expect.poll(labels).toEqual(['Choose', 'All', 'Choose']);
    expect([...new FormData(form)]).toEqual([['before', '']]);

    delayed.append(
      Object.assign(document.createElement('ki-option'), { value: '', textContent: 'All' }),
    );
    await expect.poll(labels).toEqual(['Choose', 'All', 'All']);
    expect([...new FormData(form)]).toEqual([
      ['before', ''],
      ['delayed', ''],
    ]);
  } finally {
    form.remove();
  }
});
