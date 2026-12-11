// @spec:122-ki-tree
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import { defineCustomElement as defineTreeItem } from '../../../dist/components/ki-tree-item.js';
import { defineCustomElement as defineTree } from '../../../dist/components/ki-tree.js';

const styles = document.createElement('style');
const fixture = document.createElement('main');

beforeAll(() => {
  defineTreeItem();
  defineTree();
  styles.textContent = tokensCss;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(async () => {
  fixture.replaceChildren();
  await parkPointer();
});

afterAll(() => {
  fixture.remove();
  styles.remove();
});

it('S5 displays loaded children on later expansions without requesting them again', async () => {
  fixture.innerHTML = '<ki-tree label="Files"><ki-tree-item lazy>Tokens</ki-tree-item></ki-tree>';
  const branch = fixture.querySelector('ki-tree-item');
  if (!branch) throw new Error('Missing lazy branch');
  const requests: Event[] = [];
  branch.addEventListener('ki-load', (event) => {
    requests.push(event);
    const child = document.createElement('ki-tree-item');
    child.textContent = 'Palette';
    branch.append(child);
  });
  const disclosure = () => branch.shadowRoot?.querySelector<HTMLElement>('[part="disclosure"]');
  await expect.poll(disclosure).toBeInstanceOf(HTMLElement);
  const control = disclosure();
  if (!control) throw new Error('Missing disclosure');

  await userEvent.click(control);
  const palette = branch.querySelector('ki-tree-item');
  if (!palette) throw new Error('Missing loaded child');
  await expect.poll(() => palette.getClientRects().length).toBeGreaterThan(0);
  await userEvent.click(control);
  await expect.element(branch).not.toHaveAttribute('expanded');
  // The child stays mounted. A role locator on WebKit misses the hidden
  // group across the slot, so check whether the same child has a layout box.
  await expect.poll(() => palette.getClientRects().length).toBe(0);

  await userEvent.click(control);

  await expect.element(branch).toHaveAttribute('expanded');
  await expect.poll(() => palette.getClientRects().length).toBeGreaterThan(0);
  expect(branch.querySelector('ki-tree-item')).toBe(palette);
  expect(requests).toHaveLength(1);
  await expect.poll(() => branch.shadowRoot?.querySelector('ki-spinner')).toBeNull();
});

function endTree(): HTMLElement {
  fixture.innerHTML = `
    <ki-tree label="Documents">
      <ki-tree-item id="overview">Overview</ki-tree-item>
      <ki-tree-item id="intro">Introduction<span slot="end" id="status">draft</span></ki-tree-item>
      <ki-tree-item id="index">Index</ki-tree-item>
    </ki-tree>
  `;
  const tree = fixture.querySelector<HTMLElement>('ki-tree');
  if (!tree) throw new Error('Missing tree');
  return tree;
}

function itemRow(id: string): HTMLElement {
  const row = fixture
    .querySelector<HTMLElement>(`ki-tree-item#${id}`)
    ?.shadowRoot?.querySelector<HTMLElement>('[part="row"]');
  if (!row) throw new Error(`Missing row of #${id}`);
  return row;
}

async function endRendered(): Promise<void> {
  for (const id of ['overview', 'intro', 'index']) {
    await expect.poll(() => itemRow(id).getAttribute('role')).toBe('treeitem');
  }
}

it('S43 shows the end content after the label at the end of the row', async () => {
  endTree();
  await endRendered();

  const label = itemRow('intro').querySelector('[part="label"]')?.getBoundingClientRect();
  const end = fixture.querySelector('#status')?.getBoundingClientRect();
  const row = itemRow('intro').getBoundingClientRect();
  if (!label || !end) throw new Error('Missing label or end content');

  expect(end.width).toBeGreaterThan(0);
  expect(end.left).toBeGreaterThanOrEqual(label.right - 1);
  expect(end.right).toBeLessThanOrEqual(row.right);
});

it('S44 describes the item by its end content without adding it to the name', async () => {
  endTree();
  await endRendered();

  const row = itemRow('intro');
  const label = row.querySelector('[part="label"]');
  expect(label?.id).toBe('label');
  expect(row.hasAttribute('aria-labelledby')).toBe(false);
  const description = row.getAttribute('aria-describedby');
  expect(description).toBe('end');
  const end = row.querySelector<HTMLElement>(`#${description ?? ''}`);
  expect(end?.getAttribute('aria-hidden')).toBe('true');
  const slot = end?.querySelector('slot');
  expect(slot?.assignedElements().map((element) => element.textContent)).toEqual(['draft']);
  expect(label?.textContent.includes('draft')).toBe(false);
  await expect
    .element(page.getByRole('treeitem', { name: 'Introduction', exact: true }))
    .toBeVisible();
  await expectAccessible(fixture);
});

it('S45 type-ahead matches the label and ignores the end content', async () => {
  endTree();
  await endRendered();
  itemRow('overview').focus();
  await expect
    .poll(() => fixture.querySelector('#overview')?.shadowRoot?.activeElement)
    .toBe(itemRow('overview'));

  await userEvent.keyboard('dr');

  expect(fixture.querySelector('#overview')?.shadowRoot?.activeElement).toBe(itemRow('overview'));
  expect(fixture.querySelector('#intro')?.shadowRoot?.activeElement).toBeNull();
});

it('S46 gives an item without end content no description and no end space', async () => {
  endTree();
  await endRendered();

  const row = itemRow('overview');
  expect(row.hasAttribute('aria-describedby')).toBe(false);
  const end = row.querySelector<HTMLElement>('[part="end"]');
  expect(end?.hidden).toBe(true);
  expect(end?.getBoundingClientRect().width).toBe(0);
});
