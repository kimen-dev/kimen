// @spec:103-ki-drawer
// @spec:128-ki-fab-menu
// @spec:197-ki-user-menu
// @spec:198-ki-notification-center
// @spec:199-ki-tour
import tokensCss from '@kimen/tokens/css?raw';
import { expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { defineCustomElement as defineDrawer } from '../dist/components/ki-drawer.js';
import { defineCustomElement as defineFabItem } from '../dist/components/ki-fab-menu-item.js';
import { defineCustomElement as defineFabMenu } from '../dist/components/ki-fab-menu.js';
import { defineCustomElement as defineNotifications } from '../dist/components/ki-notification-center.js';
import { defineCustomElement as defineTour } from '../dist/components/ki-tour.js';
import { defineCustomElement as defineUserMenu } from '../dist/components/ki-user-menu.js';

it('S8 S10 S11 S19 S30: late upgrades display initially open surfaces without moving focus', async () => {
  const style = document.createElement('style');
  const fixture = document.createElement('main');
  style.textContent = tokensCss;
  document.head.append(style);
  document.body.append(fixture);
  fixture.innerHTML = `
    <input aria-label="Page search">
    <ki-user-menu name="Mars" open></ki-user-menu>
    <ki-notification-center open></ki-notification-center>
    <button id="tour-target" type="button">Import</button>
    <ki-tour open>
      <ki-tour-step for="tour-target" heading="Import records">Choose a CSV.</ki-tour-step>
    </ki-tour>
    <ki-drawer heading="Filters" open modal="false"><p>Saved filters</p></ki-drawer>
    <ki-fab-menu label="Create" open scrim="false">
      <ki-fab-menu-item value="note">New note</ki-fab-menu-item>
      <ki-fab-menu-item value="event">New event</ki-fab-menu-item>
    </ki-fab-menu>
  `;
  try {
    const search = fixture.querySelector('input');
    search?.focus();
    for (const tag of [
      'ki-user-menu',
      'ki-notification-center',
      'ki-fab-menu',
      'ki-tour',
      'ki-drawer',
    ]) {
      expect(customElements.get(tag)).toBeUndefined();
    }
    defineUserMenu();
    defineNotifications();
    defineFabItem();
    defineFabMenu();
    defineTour();
    defineDrawer();

    await expect.element(page.getByRole('menu', { name: 'Account' })).toBeVisible();
    await expect.element(page.getByRole('dialog', { name: 'Notifications' })).toBeVisible();
    await expect.element(page.getByRole('menuitem', { name: 'New note' })).toBeVisible();
    await expect.element(page.getByRole('dialog', { name: 'Import records' })).toBeVisible();
    await expect.element(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();
    expect(document.activeElement).toBe(search);
  } finally {
    fixture.remove();
    style.remove();
  }
});
