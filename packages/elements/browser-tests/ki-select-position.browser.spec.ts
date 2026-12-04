// @spec:005-ki-select
import tokensCss from '@kimen/tokens/css?raw';
import { expect, it, vi } from 'vitest';
import { defineCustomElement as defineKiOption } from '../dist/components/ki-option.js';
import { defineCustomElement as defineKiSelect } from '../dist/components/ki-select.js';

it('S32 downloads managed positioning only when CSS anchoring is unavailable', async () => {
  const requests = () =>
    performance
      .getEntriesByType('resource')
      .filter(({ name }) =>
        /\/(?:ki-select-managed-position|anchored-overlay-tracker)/u.test(new URL(name).pathname),
      );
  defineKiSelect();
  defineKiOption();
  const style = document.createElement('style');
  style.textContent = tokensCss;
  document.head.append(style);
  const fixture = document.createElement('main');
  fixture.innerHTML = `
    <ki-select label="Country" value="es">
      <ki-option value="es">Spain</ki-option>
      <ki-option value="fr">France</ki-option>
    </ki-select>
  `;
  document.body.append(fixture);
  try {
    const select = fixture.querySelector('ki-select');
    await expect.poll(() => select?.shadowRoot?.querySelector('[role="option"]')).toBeTruthy();
    const trigger = select?.shadowRoot?.querySelector<HTMLButtonElement>('[part="trigger"]');
    const list = select?.shadowRoot?.querySelector<HTMLElement>('[part="listbox"]');
    if (!trigger || !list) throw new Error('missing Select trigger and listbox');

    const open = async () => {
      trigger.click();
      await expect.poll(() => list.matches(':popover-open')).toBe(true);
      await expect
        .poll(() =>
          Math.abs(list.getBoundingClientRect().left - trigger.getBoundingClientRect().left),
        )
        .toBeLessThan(1);
    };
    expect(requests()).toHaveLength(0);
    if (
      CSS.supports('inline-size', 'anchor-size(inline)') &&
      CSS.supports('position-anchor', '--ki-select-trigger') &&
      CSS.supports('position-area', 'block-end span-inline-end')
    ) {
      await open();
      expect(list.hasAttribute('data-managed-position')).toBe(false);
      expect(requests()).toHaveLength(0);
      trigger.click();
      await expect.poll(() => list.matches(':popover-open')).toBe(false);
    }

    const supports = vi.spyOn(CSS, 'supports').mockReturnValue(false);
    try {
      await open();
      expect(list.hasAttribute('data-managed-position')).toBe(true);
      await expect.poll(() => requests().length).toBeGreaterThan(0);
      const france = list.querySelector<HTMLElement>('[role="option"]:last-child');
      france?.click();
      await expect.poll(() => select?.value).toBe('fr');
    } finally {
      supports.mockRestore();
    }
  } finally {
    fixture.remove();
    style.remove();
  }
});
