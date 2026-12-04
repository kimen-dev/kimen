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

it('S7 S8 S9 S12 S27 S32 keeps the Select collapsed until lazy positioning can show the list', async () => {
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
  const fixture = document.createElement('form');
  fixture.innerHTML = `
    <ki-select label="Country" name="country" value="es">
      <ki-option value="es">Spain</ki-option>
      <ki-option value="fr">France</ki-option>
    </ki-select>
    <ki-select label="Search" name="search" value="es">
      <ki-option value="es">Spain</ki-option>
      <ki-option value="pt">Portugal</ki-option>
      <ki-option value="pl">Poland</ki-option>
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
    await browserCommands.holdSelectPositionImport();
    try {
      const change = vi.fn();
      select?.addEventListener('change', change);
      trigger.focus();
      await userEvent.keyboard('{ArrowDown}');
      const positionModule = await browserCommands.waitForSelectPositionImport();
      expect.soft(trigger.getAttribute('aria-expanded')).toBe('false');
      expect.soft(trigger.hasAttribute('aria-activedescendant')).toBe(false);
      await userEvent.keyboard('{ArrowDown}{Enter}');
      expect(list.matches(':popover-open')).toBe(false);
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
      expect(trigger.hasAttribute('aria-activedescendant')).toBe(false);
      expect(new FormData(fixture).get('country')).toBe('es');
      expect(change).not.toHaveBeenCalled();

      await userEvent.keyboard('{Escape}');
      const search = fixture.querySelector('ki-select[name="search"]');
      const searchTrigger =
        search?.shadowRoot?.querySelector<HTMLButtonElement>('[part="trigger"]');
      const searchList = search?.shadowRoot?.querySelector('[part="listbox"]');
      if (!searchTrigger || !searchList) throw new Error('missing search fixture');
      const searchChange = vi.fn();
      search?.addEventListener('change', searchChange);
      searchTrigger.focus();
      await userEvent.keyboard('pol');
      expect(searchTrigger.getAttribute('aria-expanded')).toBe('false');
      expect(searchTrigger.hasAttribute('aria-activedescendant')).toBe(false);
      expect(new FormData(fixture).get('search')).toBe('es');

      await browserCommands.releaseSelectPositionImport();
      await import(/* @vite-ignore */ positionModule);
      await expect.poll(() => requests().length).toBeGreaterThan(0);
      expect(list.matches(':popover-open')).toBe(false);
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
      await expect.poll(() => searchTrigger.getAttribute('aria-expanded')).toBe('true');
      const activeId = searchTrigger.getAttribute('aria-activedescendant');
      expect(searchList.querySelector(`[id="${activeId ?? ''}"]`)?.textContent).toBe('Poland');
      expect(new FormData(fixture).get('search')).toBe('es');
      expect(searchChange).not.toHaveBeenCalled();
      await userEvent.keyboard('{Enter}');
      expect(new FormData(fixture).get('search')).toBe('pl');
      expect(searchChange).toHaveBeenCalledTimes(1);

      trigger.focus();
      await userEvent.keyboard('{ArrowDown}');
      await expect.poll(() => trigger.getAttribute('aria-expanded')).toBe('true');
      expect(list.hasAttribute('data-managed-position')).toBe(true);
      expect(list.matches(':popover-open')).toBe(true);
      expect(trigger.getAttribute('aria-activedescendant')).toBe(list.firstElementChild?.id);
      await userEvent.keyboard('{ArrowDown}{Enter}');
      expect(new FormData(fixture).get('country')).toBe('fr');
      expect(change).toHaveBeenCalledTimes(1);
    } finally {
      await browserCommands.releaseSelectPositionImport();
      supports.mockRestore();
    }
  } finally {
    fixture.remove();
    style.remove();
  }
});
