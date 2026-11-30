// @spec:211-ki-context-meter
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { expectAccessible } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-context-meter.js';

const styles = document.createElement('style');
const fixture = document.createElement('main');

beforeAll(() => {
  defineCustomElement();
  styles.textContent = tokensCss;
  document.head.appendChild(styles);
  document.body.appendChild(fixture);
});

afterEach(() => {
  fixture.replaceChildren();
});
afterAll(() => {
  fixture.remove();
  styles.remove();
});

function mount() {
  const meter = document.createElement('ki-context-meter');
  meter.used = 128000;
  meter.max = 200000;
  meter.segments = [{ label: 'Files', value: 52100 }];
  fixture.append(meter);
  return meter;
}

it('S1: shows the breakdown and free capacity', async () => {
  mount();
  await page.getByRole('button', { name: /Context used/ }).click();
  await expect.element(page.getByRole('dialog', { name: 'Context window' })).toBeVisible();
  await expect.element(page.getByText('52.1K')).toBeVisible();
  await expect.element(page.getByText('72K')).toBeVisible();
});

it('S2: opens by Enter and returns focus after Escape', async () => {
  mount();
  const trigger = page.getByRole('button', { name: /Context used/ });
  await expect.element(trigger).toBeVisible();
  (trigger.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  await expect.element(page.getByRole('dialog')).toBeVisible();
  await userEvent.keyboard('{Escape}');
  await expect.element(trigger).toHaveFocus();
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
});

it('S3: exposes the named meter and exact counts', async () => {
  mount();
  const meter = page.getByRole('meter', { name: 'Context used' });
  await expect.element(meter).toHaveAttribute('aria-valuenow', '128000');
  await expect.element(meter).toHaveAttribute('aria-valuemax', '200000');
  await expectAccessible(fixture);
});

it('S4: shows a warning when the threshold is crossed', async () => {
  const meter = mount();
  await expect.element(page.getByRole('button', { name: /64%/ })).toBeVisible();
  meter.used = 182000;
  await expect.element(page.getByText('Almost full')).toBeVisible();
});

it('S5: paints the custom trigger foreground', async () => {
  const meter = mount();
  meter.style.setProperty('--ki-context-meter-trigger-fg', 'rgb(15, 35, 55)');
  await expect
    .element(page.getByRole('button', { name: /Context used/ }))
    .toHaveStyle({ color: 'rgb(15, 35, 55)' });
});
