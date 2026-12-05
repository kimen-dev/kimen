// @spec:005-ki-select
import tokensCss from '@kimen/tokens/css?raw';
import { expect, it, vi } from 'vitest';
import { commands, userEvent } from 'vitest/browser';
import { defineCustomElement as defineKiOption } from '../dist/components/ki-option.js';
import { defineCustomElement as defineKiSelect } from '../dist/components/ki-select.js';

const browserCommands = commands as unknown as {
  holdSelectPositionImport: () => Promise<void>;
  waitForSelectPositionImport: () => Promise<string>;
  releaseSelectPositionImport: () => Promise<void>;
};

it('S7 S8 S12 retains ArrowDown while the managed positioner loads', async () => {
  defineKiSelect();
  defineKiOption();
  const style = document.createElement('style');
  style.textContent = tokensCss;
  document.head.append(style);
  const form = document.createElement('form');
  form.innerHTML = `
    <ki-select name="country" label="Country" value="es">
      <ki-option value="es">Spain</ki-option>
      <ki-option value="fr">France</ki-option>
    </ki-select>`;
  document.body.append(form);
  const supports = vi.spyOn(CSS, 'supports').mockReturnValue(false);
  try {
    const select = form.querySelector('ki-select');
    await expect.poll(() => select?.shadowRoot?.querySelector('[role="option"]')).toBeTruthy();
    const trigger = select?.shadowRoot?.querySelector<HTMLButtonElement>('[role="combobox"]');
    const listbox = select?.shadowRoot?.querySelector<HTMLElement>('[role="listbox"]');
    if (!trigger || !listbox) throw new Error('missing Select trigger and listbox');
    const change = vi.fn();
    form.addEventListener('change', change);

    await browserCommands.holdSelectPositionImport();
    trigger.focus();
    await userEvent.keyboard('{ArrowDown}');
    await browserCommands.waitForSelectPositionImport();
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.hasAttribute('aria-activedescendant')).toBe(false);
    expect(new FormData(form).get('country')).toBe('es');
    expect(change).not.toHaveBeenCalled();

    await browserCommands.releaseSelectPositionImport();
    await expect.poll(() => trigger.getAttribute('aria-expanded')).toBe('true');
    expect(listbox.matches(':popover-open')).toBe(true);
    const activeId = trigger.getAttribute('aria-activedescendant');
    expect(select?.shadowRoot?.getElementById(activeId ?? '')?.textContent).toBe('France');
    expect(new FormData(form).get('country')).toBe('es');
    expect(change).not.toHaveBeenCalled();

    await userEvent.keyboard('{Enter}');
    expect(new FormData(form).get('country')).toBe('fr');
    expect(change).toHaveBeenCalledTimes(1);
  } finally {
    await browserCommands.releaseSelectPositionImport();
    supports.mockRestore();
    form.remove();
    style.remove();
  }
});
