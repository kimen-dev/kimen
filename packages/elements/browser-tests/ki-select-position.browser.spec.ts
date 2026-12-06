// @spec:005-ki-select
import tokensCss from '@kimen/tokens/css?raw';
import { expect, it, vi } from 'vitest';
import { commands, userEvent } from 'vitest/browser';
import { defineCustomElement as defineKiOption } from '../dist/components/ki-option.js';
import { defineCustomElement as defineKiSelect } from '../dist/components/ki-select.js';
import type * as Position from '../src/components/ki-select/ki-select-managed-position';

const browserCommands = commands as unknown as {
  holdSelectPositionImport: () => Promise<void>;
  selectPositionImportRequested: () => Promise<boolean>;
  waitForSelectPositionImport: () => Promise<string>;
  releaseSelectPositionImport: () => Promise<void>;
};

it('S7 S8 S9 S12 S32 cancels a held positioning import with Escape alone', async () => {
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
    const expectCollapsed = () => {
      expect(list.matches(':popover-open')).toBe(false);
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
      expect(trigger.hasAttribute('aria-activedescendant')).toBe(false);
    };
    const supports = vi.spyOn(CSS, 'supports');
    try {
      await browserCommands.holdSelectPositionImport();
      trigger.focus();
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
        expectCollapsed();
      }

      const change = vi.fn();
      select?.addEventListener('input', change);
      select?.addEventListener('change', change);
      supports.mockReturnValue(false);
      // Reopen in the same task as the CSS popup closed, before Stencil renders.
      trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      expectCollapsed();
      const positionModule = await browserCommands.waitForSelectPositionImport();
      expect(await browserCommands.selectPositionImportRequested()).toBe(true);
      expectCollapsed();
      await userEvent.keyboard('{ArrowDown}{Enter}');
      expectCollapsed();
      expect(new FormData(fixture).get('country')).toBe('es');
      expect(change).not.toHaveBeenCalled();

      await userEvent.keyboard('{Escape}');
      expect(select?.shadowRoot?.activeElement).toBe(trigger);
      await browserCommands.releaseSelectPositionImport();
      const position: typeof Position = await import(/* @vite-ignore */ positionModule);
      expect(position.createManagedListbox).toBeTypeOf('function');
      await new Promise((resolve) => requestAnimationFrame(resolve));
      expect(select?.shadowRoot?.activeElement).toBe(trigger);
      expectCollapsed();
      expect(new FormData(fixture).get('country')).toBe('es');
      expect(change).not.toHaveBeenCalled();

      await userEvent.keyboard('{ArrowDown}');
      await expect.poll(() => trigger.getAttribute('aria-expanded')).toBe('true');
      expect(list.hasAttribute('data-managed-position')).toBe(true);
      expect(list.matches(':popover-open')).toBe(true);
      expect(trigger.getAttribute('aria-activedescendant')).toBe(list.firstElementChild?.id);
      await userEvent.keyboard('{ArrowDown}{Enter}');
      expect(new FormData(fixture).get('country')).toBe('fr');
      expect(change).toHaveBeenCalledTimes(2);
    } finally {
      supports.mockRestore();
      await browserCommands.releaseSelectPositionImport();
    }
  } finally {
    fixture.remove();
    style.remove();
  }
});
