// @spec:128-ki-fab-menu
import '../../../icons/calendar.js';
import tokensCss from '@kimen/tokens/css?raw';
import material3Css from '@kimen/tokens/css/material3?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { parkPointer } from '../../../browser-tests/axe';
import { expectFabStates } from '../../../browser-tests/fab-state';
import { renderStory } from '../../../browser-tests/render-story';
import { defineCustomElement } from '../../../dist/components/ki-fab-menu-item.js';
import { defineCustomElement as defineMenu } from '../../../dist/components/ki-fab-menu.js';
import storyMeta, { Playground } from './ki-fab-menu-item.stories';

const fixture = document.createElement('main');
const styles = document.createElement('style');

beforeAll(() => {
  defineCustomElement();
  defineMenu();
  styles.textContent = tokensCss + material3Css;
  document.head.append(styles);
});

it('the item Playground closes and follows New event to its destination', async () => {
  document.body.append(fixture);
  renderStory(fixture, Playground, storyMeta.args);
  try {
    await page.getByRole('menuitem', { name: 'New event' }).click();
    await expect.poll(() => location.hash).toBe('#event');
    await expect.element(fixture.querySelector<HTMLElement>('#event')).toBeVisible();
    await expect
      .element(page.getByRole('button', { name: 'Create' }))
      .toHaveAttribute('aria-expanded', 'false');
  } finally {
    history.replaceState(null, '', location.pathname + location.search);
  }
});

afterAll(() => {
  styles.remove();
});

afterEach(async () => {
  fixture.remove();
  delete fixture.dataset.kiTheme;
  await parkPointer();
});

it('S11: the item exposes its visible name and a native link without announcing the glyph', async () => {
  document.body.append(fixture);
  fixture.innerHTML =
    '<div role="menu" aria-label="Create">' +
    '<ki-fab-menu-item icon-name="calendar" href="#event">New event</ki-fab-menu-item></div>';

  const item = page.getByRole('menuitem', { name: 'New event', exact: true });
  await expect.element(item).toHaveAttribute('href', '#event');
  await expect.element(item).toHaveAttribute('tabindex', '-1');
  const icon = fixture
    .querySelector('ki-fab-menu-item')
    ?.shadowRoot?.querySelector('[part="icon"]');
  expect(icon?.getAttribute('aria-hidden')).toBe('true');
});

async function mountItem(attributes: string): Promise<HTMLElement> {
  document.body.append(fixture);
  fixture.innerHTML = `<div role="menu"><ki-fab-menu-item ${attributes}>New event</ki-fab-menu-item></div>`;
  await expect.element(page.getByRole('menuitem', { name: 'New event' })).toBeVisible();
  const control = fixture
    .querySelector('ki-fab-menu-item')
    ?.shadowRoot?.querySelector<HTMLElement>('[part="control"]');
  if (!control) throw new Error('Missing menu action');
  return control;
}

it.each([
  ['onmars', ''],
  ['material3', 'href="#event"'],
] as const)('S19: the %s action responds to hover and press', async (theme, attributes) => {
  fixture.dataset.kiTheme = theme;
  await expectFabStates(await mountItem(attributes), '--ki-fab-menu-item', 'no-preference', {
    raises: theme === 'material3',
  });
});

it.each(['secondary', 'primary', 'surface'])(
  'S22: the %s action reads its own state tokens',
  async (variant) => {
    const suffix = variant === 'secondary' ? '' : `-${variant}`;
    await expectFabStates(
      await mountItem(`variant="${variant}"`),
      `--ki-fab-menu-item${suffix}`,
      'reduce',
      { override: true, raises: false },
    );
  },
);
