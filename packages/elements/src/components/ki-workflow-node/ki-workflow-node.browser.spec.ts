// @spec:242-ki-workflow-node
import '../../../icons/circle-check.js';
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { commands, page } from 'vitest/browser';

import { expectAccessible } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-workflow-node.js';

const styles = document.createElement('style');
const fixture = document.createElement('main');

beforeAll(() => {
  defineCustomElement();
  styles.textContent = tokensCss;
  document.head.append(styles);
  document.body.append(fixture);
});
afterEach(() => {
  fixture.replaceChildren();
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

it('uses the flat card surface and the onmars card corner', async () => {
  const node = mount('done');
  await expect
    .poll(() => {
      const card = node.shadowRoot?.querySelector('[part="card"]');
      return card && getComputedStyle(card).borderStartStartRadius;
    })
    .toBe('14px');
  const card = node.shadowRoot?.querySelector('[part="card"]');
  if (!card) throw new Error('Step card did not render');
  expect(getComputedStyle(card).boxShadow).toBe('none');
});
