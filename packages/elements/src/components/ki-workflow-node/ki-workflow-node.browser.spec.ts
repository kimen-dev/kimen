// @spec:242-ki-workflow-node
import '../../../icons/circle-check.js';
import tokensCss from '@kimen/tokens/css?raw';
import material3Css from '@kimen/tokens/css/material3?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { commands, page } from 'vitest/browser';

import { expectAccessible } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-workflow-node.js';

const styles = document.createElement('style');
const fixture = document.createElement('main');

beforeAll(() => {
  defineCustomElement();
  styles.textContent = `${tokensCss}\n${material3Css}`;
  document.head.append(styles);
  document.body.append(fixture);
});
afterEach(() => {
  fixture.replaceChildren();
  fixture.removeAttribute('data-ki-theme');
  fixture.removeAttribute('data-ki-color-scheme');
});
afterAll(() => {
  fixture.remove();
  styles.remove();
});

function mount(status: 'done' | 'running') {
  const node = document.createElement('ki-workflow-node');
  node.type = 'Agent';
  node.textContent = 'Classify ticket';
  node.status = status;
  fixture.append(node);
  return node;
}

it('S1 exposes the step type, slotted title and status', async () => {
  const node = mount('running');
  await expect.element(page.getByText('Agent', { exact: true })).toBeVisible();
  await expect
    .poll(() => node.shadowRoot?.querySelector('[part="heading"]')?.checkVisibility())
    .toBe(true);
  expect(
    node.shadowRoot
      ?.querySelector('slot')
      ?.assignedNodes({ flatten: true })
      .map((child) => child.textContent),
  ).toEqual(['Classify ticket']);
  await expect
    .poll(() => node.shadowRoot?.querySelector('[part="status"] > bdi')?.textContent)
    .toBe('Running');
});

it('S2 presents explicit status text with decorative ports and status icon', async () => {
  const node = mount('done');
  node.statusText = 'Done in 1.2 seconds';
  await expect.element(page.getByText('Done in 1.2 seconds', { exact: true })).toBeVisible();
  expect(node.shadowRoot?.querySelector('[part="output-port"]')?.getAttribute('aria-hidden')).toBe(
    'true',
  );
  const browser = commands as unknown as {
    ariaSnapshot(selector: string): Promise<string>;
  };
  expect(await browser.ariaSnapshot('ki-workflow-node')).toContain('Done in 1.2 seconds');
  await expectAccessible(fixture);
});

it.each(['light', 'dark'])(
  'S1 keeps the ports clear of Material 3 %s step text',
  async (scheme) => {
    fixture.setAttribute('data-ki-theme', 'material3');
    fixture.setAttribute('data-ki-color-scheme', scheme);
    const node = mount('done');
    await expect.element(page.getByText('Done', { exact: true })).toBeVisible();
    const root = node.shadowRoot;
    const input = root?.querySelector('[part="input-port"]');
    const output = root?.querySelector('[part="output-port"]');
    const labels = root?.querySelectorAll('[part="type"], [part="heading"], [part="status"] > bdi');
    if (!input || !output || !labels) throw new Error('Step ports or labels did not render');

    expect(labels).toHaveLength(3);
    for (const label of labels) {
      const text = label.getBoundingClientRect();
      expect(input.getBoundingClientRect().right).toBeLessThan(text.left);
      expect(output.getBoundingClientRect().left).toBeGreaterThan(text.right);
    }
    await expectAccessible(fixture);
  },
);

it('S3 applies the selected step token override', async () => {
  const node = mount('done');
  node.selected = true;
  node.style.setProperty('--ki-workflow-node-selected-bg', 'rgb(220, 207, 240)');
  await expect
    .poll(() => {
      const card = node.shadowRoot?.querySelector('[part="card"]');
      return card && getComputedStyle(card).backgroundColor;
    })
    .toBe('rgb(220, 207, 240)');
});

it('S1 uses the registered icon named by the icon-name attribute', async () => {
  const node = mount('done');
  node.setAttribute('icon-name', 'circle-check');
  await expect
    .poll(() => node.shadowRoot?.querySelector<HTMLKiIconElement>('.type-row ki-icon')?.name)
    .toBe('circle-check');
});

it.each([
  ['onmars', 'light', 14, 6],
  ['onmars', 'dark', 14, 6],
  ['material3', 'light', 12, 4],
  ['material3', 'dark', 12, 4],
] as const)(
  'S3 keeps the selection inside the flat %s %s card',
  async (theme, scheme, radius, iconRadius) => {
    fixture.setAttribute('data-ki-theme', theme);
    fixture.setAttribute('data-ki-color-scheme', scheme);
    const node = mount('done');
    node.selected = true;
    await expect.element(page.getByText('Done', { exact: true })).toBeVisible();
    const card = node.shadowRoot?.querySelector('[part="card"]');
    const marker = card?.querySelector('.selection-marker');
    const icon = card?.querySelector('.icon');
    if (!card || !marker || !icon) throw new Error('Selected step card did not render');

    const style = getComputedStyle(card);
    expect(style.boxShadow).toBe('none');
    expect(style.borderRadius).toBe(`${String(radius)}px`);
    const cardBounds = card.getBoundingClientRect();
    const barBounds = marker.getBoundingClientRect();
    expect(radius).toBeLessThanOrEqual(cardBounds.height / 4);
    expect(barBounds.width).toBeGreaterThan(0);
    expect(barBounds.height).toBeGreaterThan(0);
    expect(barBounds.left).toBeGreaterThanOrEqual(cardBounds.left + radius / 4);
    expect(barBounds.right).toBeLessThan(cardBounds.right);
    expect(barBounds.top).toBeGreaterThanOrEqual(cardBounds.top + radius / 2);
    expect(barBounds.bottom).toBeLessThanOrEqual(cardBounds.bottom - radius / 2);
    expect(getComputedStyle(icon).borderRadius).toBe(`${String(iconRadius)}px`);
    node.style.setProperty('--ki-button-xs-radius', '3px');
    expect(getComputedStyle(icon).borderRadius).toBe(`${String(iconRadius)}px`);
    node.style.setProperty('--ki-workflow-node-icon-radius', 'initial');
    expect(getComputedStyle(icon).borderRadius).toBe('3px');
  },
);

it('draws an icon beside Failed as it does beside Done', async () => {
  const node = mount('done');
  node.status = 'failed';
  await expect
    .poll(() => node.shadowRoot?.querySelector<HTMLKiIconElement>('[part="status"] ki-icon')?.name)
    .toBe('circle-x');
});
