import tokensCss from '@kimen/tokens/css?raw';
import { afterEach, beforeAll, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { parkPointer } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-menu-item.js';

beforeAll(() => {
  defineCustomElement();
});
afterEach(async () => {
  document.body.replaceChildren();
  await parkPointer();
});

it('renders the start slot and a display-only shortcut without changing the action name', async () => {
  const style = document.createElement('style');
  style.textContent = tokensCss;
  const item = document.createElement('ki-menu-item');
  item.setAttribute('value', 'rename');
  item.setAttribute('shortcut', 'F2');
  item.innerHTML = '<span slot="start">✎</span>Rename';
  document.body.append(style, item);

  await expect.element(page.getByRole('menuitem', { name: 'Rename', exact: true })).toBeVisible();
  await expect.element(page.getByText('✎')).toBeVisible();
  await expect.element(page.getByText('F2')).toBeVisible();
  const key = page.getByText('F2', { exact: true }).element();
  expect(getComputedStyle(key).fontSize).toBe('12px');
  expect(getComputedStyle(key).borderBlockEndWidth).toBe('0px');
});

it('keeps punctuation after the modifier in an RTL shortcut hint', async () => {
  document.body.innerHTML = '<ki-menu-item dir="rtl" shortcut="Mod+,">Settings</ki-menu-item>';
  const printed = /Mac|iPhone|iPad|iPod/u.test(navigator.platform) ? '⌘,' : 'Ctrl+,';
  const hint = page.getByText(printed, { exact: true });
  await expect.element(hint).toBeVisible();
  const text = hint.element().firstChild;
  if (!text) throw new Error('Missing shortcut text.');
  const range = document.createRange();
  const visualOrder = Array.from(text.textContent ?? '', (character, index) => {
    range.setStart(text, index);
    range.setEnd(text, index + 1);
    return { character, x: range.getBoundingClientRect().left };
  });
  expect(
    visualOrder
      .sort((a, b) => a.x - b.x)
      .map(({ character }) => character)
      .join(''),
  ).toBe(printed);
});
