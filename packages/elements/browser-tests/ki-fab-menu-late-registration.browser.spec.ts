// @spec:128-ki-fab-menu
import tokensCss from '@kimen/tokens/css?raw';
import { expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { defineCustomElement as defineItem } from '../dist/components/ki-fab-menu-item.js';
import { defineCustomElement as defineMenu } from '../dist/components/ki-fab-menu.js';
import { expectFocused } from './release-focus';

it('S31 S32: an opened FAB menu transfers focus when its actions register later', async () => {
  const style = document.createElement('style');
  const fixture = document.createElement('main');
  style.textContent = tokensCss;
  document.head.append(style);
  document.body.append(fixture);
  defineMenu();
  try {
    fixture.innerHTML = `
      <ki-fab-menu label="Create" scrim="false">
        <ki-fab-menu-item value="note">New note</ki-fab-menu-item>
        <ki-fab-menu-item value="event">New event</ki-fab-menu-item>
      </ki-fab-menu>
    `;
    const trigger = page.getByRole('button', { name: 'Create', exact: true });
    const panel = page.getByRole('menu', { name: 'Create', exact: true });
    expect(customElements.get('ki-fab-menu-item')).toBeUndefined();
    await trigger.click();
    await expectFocused(panel);
    await new Promise<number>((resolve) => requestAnimationFrame(resolve));
    await new Promise<number>((resolve) => requestAnimationFrame(resolve));
    defineItem();
    await expectFocused(page.getByRole('menuitem', { name: 'New note' }));
  } finally {
    fixture.remove();
    style.remove();
  }
});
