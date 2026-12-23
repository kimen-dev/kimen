// @spec:185-ki-data-table
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { type Locator, page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-data-table.js';
import type { KiDataTableColumn } from './ki-data-table.model';

const styles = document.createElement('style');
const fixture = document.createElement('main');
const columns = [
  { key: 'name', label: 'Service', sortable: true },
  { key: 'duration', label: 'Duration', type: 'number', sortable: true },
  { key: 'status', label: 'Status', type: 'status' },
] satisfies KiDataTableColumn[];
const deployments = [
  { id: 'api', name: 'Billing API', duration: 418, status: 'Passed' },
  { id: 'search', name: 'Search index', duration: 63, status: 'Passed' },
  { id: 'auth', name: 'Auth API', duration: 12, status: 'Failed' },
  { id: 'web', name: 'Web app', duration: 100, status: 'Failed' },
];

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

function mount(props: Partial<HTMLKiDataTableElement> = {}) {
  const element = document.createElement('ki-data-table');
  element.lang = 'en-US';
  Object.assign(element, { caption: 'Deployments', columns, rows: deployments, ...props });
  fixture.appendChild(element);
  return element;
}

const grid = () => page.getByRole('grid', { name: 'Deployments' });
const column = (name: string) => grid().getByRole('columnheader', { name });
const row = (name: string) => grid().getByRole('rowheader', { name });
const checkbox = (name: string) => grid().getByRole('checkbox', { name, exact: true });
const selectAll = 'Select all rows on this page';
const search = () => page.getByRole('searchbox', { name: 'Search records' });
const rowActions = () => grid().getByRole('button', { name: 'Actions for Billing API' });
const billingAction = () =>
  grid()
    .getByRole('row', { name: /Billing API/ })
    .getByRole('menuitem', { name: 'Inspect' });

async function expectFocus(locator: Locator): Promise<void> {
  // The document reports ki-data-table as the active element for focus inside it.
  await expect.poll(() => locator.query()?.matches(':focus')).toBe(true);
}

const firstHeader = (element: HTMLKiDataTableElement) => {
  const header = element.shadowRoot?.querySelector<HTMLTableCellElement>('th[scope="col"]');
  if (!header) throw new Error('Expected the first column header');
  return header;
};

function report(element: HTMLKiDataTableElement, name: string) {
  const received = vi.fn<(detail: unknown) => void>();
  element.addEventListener(name, (event) => {
    if (event instanceof CustomEvent) received(event.detail);
  });
  return received;
}

it('S1: sorts raw numeric values and exposes the active sort only', async () => {
  mount({ rows: deployments.slice(0, 2) });
  await grid().getByRole('button', { name: 'Duration' }).click();
  await expect.element(column('Duration')).toHaveAttribute('aria-sort', 'ascending');
  expect(
    grid()
      .getByRole('rowheader')
      .elements()
      .map((cell) => cell.textContent),
  ).toEqual(['Search index', 'Billing API']);
  await grid().getByRole('button', { name: 'Service' }).click();
  await expect.element(column('Service')).toHaveAttribute('aria-sort', 'ascending');
  expect(column('Duration').element().hasAttribute('aria-sort')).toBe(false);
});

it('S2: intersects search and filter and updates the result count', async () => {
  mount({ filter: { key: 'status', label: 'Status filter', options: ['Passed', 'Failed'] } });
  await search().fill('api');
  await expect.element(page.getByText('Showing 1–2 of 2', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Failed', exact: true }).click();
  await expect.element(page.getByText('Showing 1–1 of 1', { exact: true })).toBeVisible();
  await expect.element(row('Auth API')).toBeVisible();
  expect(grid().getByRole('rowheader').elements()).toHaveLength(1);
});

it('S3: keeps selected keys across pages and exposes the mixed state', async () => {
  const element = mount({ selectable: true, pageSize: 2 });
  const selection = report(element, 'ki-selection-change');
  await checkbox('Select Billing API').click();
  await page.getByRole('button', { name: 'Next page' }).click();
  await checkbox('Select Auth API').click();
  await page.getByRole('button', { name: 'Previous page' }).click();
  await expect.element(checkbox('Select Billing API')).toBeChecked();
  const control = checkbox(selectAll).element() as HTMLInputElement;
  expect(control.indeterminate).toBe(true);
  await expect
    .element(
      page.getByRole('region', { name: 'Bulk actions' }).getByText('2 selected', { exact: true }),
    )
    .toBeVisible();
  await expect
    .element(page.getByRole('status').filter({ hasText: '2 selected' }))
    .toHaveTextContent('2 selected');
  await expect
    .element(grid().getByRole('row', { name: /Billing API/ }))
    .toHaveAttribute('aria-selected', 'true');
  await expect
    .element(grid().getByRole('row', { name: /Search index/ }))
    .toHaveAttribute('aria-selected', 'false');
  expect(selection).toHaveBeenLastCalledWith({ keys: ['api', 'auth'] });
});

it('S4: selects only the rows on the current page with the header checkbox', async () => {
  const element = mount({ selectable: true, pageSize: 2 });
  const selection = report(element, 'ki-selection-change');
  await checkbox(selectAll).click();
  await expect.element(checkbox('Select Billing API')).toBeChecked();
  await expect.element(checkbox('Select Search index')).toBeChecked();
  expect(selection).toHaveBeenLastCalledWith({ keys: ['api', 'search'] });
});

it('S5: reports a bulk action with the selected keys', async () => {
  const element = mount({ selectable: true, bulkActions: ['Re-run'], pageSize: 2 });
  const action = report(element, 'ki-bulk-action');
  await checkbox(selectAll).click();
  await page
    .getByRole('region', { name: 'Bulk actions' })
    .getByRole('button', { name: 'Re-run' })
    .click();
  expect(action).toHaveBeenCalledExactlyOnceWith({ action: 'Re-run', keys: ['api', 'search'] });
});

it('S6: clears the unsuccessful search and restores focus and records', async () => {
  mount();
  await search().fill('zzz');
  await expect.element(page.getByRole('heading', { name: 'No matching rows' })).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect.element(search()).toHaveValue('');
  await expectFocus(search());
  await expect.element(row('Billing API')).toBeVisible();
});

it('S7: requests a complete server query and retains the supplied rows', async () => {
  const element = mount({ server: true, rows: deployments.slice(0, 1), total: 4, pageSize: 1 });
  const changed = report(element, 'ki-query-change');
  await page.getByRole('button', { name: 'Next page' }).click();
  expect(changed).toHaveBeenLastCalledWith({ q: '', filters: [], sort: null, page: 2 });
  await search().fill('search');
  expect(changed).toHaveBeenLastCalledWith({ q: 'search', filters: [], sort: null, page: 1 });
  await expect.element(row('Billing API')).toBeVisible();
  element.rows = deployments.slice(1, 2);
  await expect.element(row('Search index')).toBeVisible();
});

it('S8: marks the grid busy and hides skeleton rows from assistive technology', async () => {
  const element = mount({ loading: true, rows: [] });
  await expect.element(grid()).toHaveAttribute('aria-busy', 'true');
  await expect.element(page.getByText('Loading records')).toBeVisible();
  expect(grid().getByRole('row').elements()).toHaveLength(1);
  expect(element.shadowRoot?.querySelectorAll('tr[aria-hidden="true"]')).toHaveLength(3);
});

it('S9: gives the grid one tab stop and moves by arrows and boundaries', async () => {
  const element = mount();
  const after = document.createElement('input');
  fixture.appendChild(after);
  await expect.element(grid()).toBeVisible();
  await search().click();
  await userEvent.keyboard('{Tab}');
  await expectFocus(column('Service'));
  await userEvent.keyboard('{ArrowRight}');
  await expectFocus(column('Duration'));
  await userEvent.keyboard('{ArrowDown}{Home}');
  await expectFocus(row('Billing API'));
  await userEvent.keyboard('{Control>}{End}{/Control}');
  expect(element.shadowRoot?.activeElement?.textContent).toBe('Failed');
  await userEvent.keyboard('{Tab}');
  expect(document.activeElement).toBe(after);
});

it('S10: Enter sorts and retains header focus', async () => {
  const element = mount();
  await expect.element(column('Duration')).toBeVisible();
  firstHeader(element).focus();
  await userEvent.keyboard('{ArrowRight}{Enter}');
  await expect.element(column('Duration')).toHaveAttribute('aria-sort', 'ascending');
  await expectFocus(column('Duration'));
});

it('S11: Shift+Space selects the focused row and reports its stable key', async () => {
  const element = mount({ selectable: true });
  const selection = report(element, 'ki-selection-change');
  await expect.element(row('Billing API')).toBeVisible();
  firstHeader(element).focus();
  await userEvent.keyboard('{ArrowDown}{ArrowRight}{Shift>} {/Shift}');
  await expect.element(checkbox('Select Billing API')).toBeChecked();
  expect(selection).toHaveBeenLastCalledWith({ keys: ['api'] });
  await userEvent.keyboard('{Control>}a{/Control}');
  await expect.element(checkbox(selectAll)).toBeChecked();
});

it('S12: opens a row menu with F2, chooses an action and returns focus', async () => {
  const element = mount({ rowActions: ['Inspect'] });
  const action = report(element, 'ki-row-action');
  await expect.element(rowActions()).toHaveAttribute('aria-expanded', 'false');
  firstHeader(element).focus();
  await userEvent.keyboard('{ArrowDown}{End}{F2}');
  await expect.element(rowActions()).toHaveAttribute('aria-expanded', 'true');
  const inspect = billingAction();
  await expectFocus(inspect);
  await userEvent.keyboard('{Enter}');
  expect(action).toHaveBeenCalledExactlyOnceWith({ action: 'Inspect', key: 'api' });
  await expectFocus(rowActions());
});

it('S13: exposes distinct column and row headers and a named grid', async () => {
  mount({ selectable: true, activatable: true, rowActions: ['Inspect'] });
  await expect.element(grid()).toBeVisible();
  await expect.element(column('Service')).toBeVisible();
  await expect
    .element(grid().getByRole('rowheader', { name: 'Billing API', exact: true }))
    .toBeVisible();
  await expectAccessible(fixture);
});

it('S14: applies the frame surface token and keeps compact headers visible during scroll', async () => {
  const element = mount({ density: 'compact', stickyHeader: true });
  element.style.setProperty('--ki-table-bg', 'rgb(236, 240, 244)');
  element.style.setProperty('--ki-data-table-frame-max-block-size', '8rem');
  await expect.element(column('Service')).toBeVisible();
  const frame = element.shadowRoot?.querySelector<HTMLElement>('[part="frame"]');
  if (!frame) throw new Error('Expected the scroll frame');
  expect(getComputedStyle(frame).backgroundColor).toBe('rgb(236, 240, 244)');
  expect(frame.scrollHeight).toBeGreaterThan(frame.clientHeight);
  frame.scrollTop = frame.scrollHeight;
  await expect
    .poll(() => firstHeader(element).getBoundingClientRect().top)
    .toBeCloseTo(frame.getBoundingClientRect().top + frame.clientTop, 0);
});

it('S15: formats percentages, dates, status tones and readable trends', async () => {
  const element = mount({
    columns: [
      { key: 'name', label: 'Service' },
      { key: 'uptime', label: 'Uptime', type: 'number', format: { style: 'percent' } },
      { key: 'date', label: 'Date', type: 'date' },
      { key: 'status', label: 'Status', type: 'status' },
      { key: 'trend', label: 'Latency', type: 'trend' },
    ],
    rows: [
      {
        id: 'api',
        name: 'Billing API',
        uptime: 0.9,
        date: '2025-11-03',
        status: 'Passed',
        trend: [3, 5, 2],
      },
    ],
    tones: { Passed: 'success' },
  });
  await expect.element(grid().getByText('90%')).toBeVisible();
  await expect.element(grid().getByText('Nov 3, 2025')).toBeVisible();
  await expect.element(grid().getByRole('img', { name: 'Trend: 3, 5, 2' })).toBeVisible();
  await expect.element(grid().getByText('Passed', { exact: true })).toBeVisible();
  const badge = element.shadowRoot?.querySelector('ki-badge');
  const paint = () => {
    const control = badge?.shadowRoot?.querySelector('[part="badge"]');
    return control && getComputedStyle(control).backgroundColor;
  };
  await expect.poll(paint).toBeTruthy();
  const success = paint();
  element.tones = { Passed: 'warning' };
  await expect.poll(paint).not.toBe(success);
  await expect.element(grid().getByText('Passed', { exact: true })).toBeVisible();
});

it('reports the same record for pointer and keyboard row activation', async () => {
  const element = mount({ activatable: true });
  const activation = report(element, 'ki-row-activate');
  await grid().getByRole('button', { name: 'Billing API' }).click();
  firstHeader(element).focus();
  await userEvent.keyboard('{ArrowDown}{Enter}');
  expect(activation.mock.calls).toEqual([[{ key: 'api' }], [{ key: 'api' }]]);
});

it('S3: keyboard clearing from an empty result moves focus to search and announces zero', async () => {
  const element = mount({ selectable: true });
  const selected = report(element, 'ki-selection-change');
  await checkbox('Select Billing API').click();
  await search().fill('zzz');
  await expect.element(page.getByRole('heading', { name: 'No matching rows' })).toBeVisible();
  await userEvent.keyboard('{Tab}{Enter}');
  await expectFocus(search());
  await expect
    .element(page.getByRole('status').filter({ hasText: '0 selected' }))
    .toHaveTextContent('0 selected');
  expect(selected).toHaveBeenLastCalledWith({ keys: [] });
});

it('S7: retains the committed page and sort until replacement rows and total arrive', async () => {
  const element = mount({ server: true, rows: deployments.slice(0, 1), total: 4, pageSize: 1 });
  const changed = report(element, 'ki-query-change');
  await grid().getByRole('button', { name: 'Duration' }).click();
  expect(changed).toHaveBeenLastCalledWith({
    q: '',
    filters: [],
    sort: { key: 'duration', direction: 'ascending' },
    page: 1,
  });
  expect(column('Duration').element().hasAttribute('aria-sort')).toBe(false);
  element.rows = deployments.slice(2, 3);
  await expect.element(row('Auth API')).toBeVisible();
  await expect.element(column('Duration')).toHaveAttribute('aria-sort', 'ascending');

  await page.getByRole('button', { name: 'Next page' }).click();
  await expect.element(page.getByText('Showing 1–1 of 4')).toBeVisible();
  await expect
    .element(grid().getByRole('row', { name: /Auth API/ }))
    .toHaveAttribute('aria-rowindex', '2');
  element.total = 3;
  await expect.element(page.getByText('Showing 1–1 of 4')).toBeVisible();
  element.columns = [...columns];
  element.rows = deployments.slice(1, 2);
  await expect.element(page.getByText('Showing 2–2 of 3')).toBeVisible();
  await expect
    .element(grid().getByRole('row', { name: /Search index/ }))
    .toHaveAttribute('aria-rowindex', '3');
  await expect.element(column('Duration')).toHaveAttribute('aria-sort', 'ascending');
  expect(changed).toHaveBeenCalledTimes(2);
});

it('S7: requests the last available page when a server response removes the requested page', async () => {
  const element = mount({ server: true, rows: deployments.slice(0, 1), total: 2, pageSize: 1 });
  const changed = report(element, 'ki-query-change');
  await page.getByRole('button', { name: 'Next page' }).click();
  element.rows = [];
  element.total = 1;
  await expect
    .poll(() => changed.mock.calls.map(([detail]) => detail))
    .toEqual([
      { q: '', filters: [], sort: null, page: 2 },
      { q: '', filters: [], sort: null, page: 1 },
    ]);
  element.rows = deployments.slice(1, 2);
  await expect.element(page.getByText('Showing 1–1 of 1')).toBeVisible();
  await expect.element(row('Search index')).toBeVisible();
  expect(changed).toHaveBeenCalledTimes(2);
});

it('S9: viewport keys move across several compact rows after a tall record', async () => {
  const element = mount({
    stickyHeader: true,
    density: 'compact',
    pageSize: 30,
    rows: Array.from({ length: 20 }, (_, i) => ({ id: String(i), name: `Record ${String(i)}` })),
  });
  element.style.setProperty('--ki-data-table-frame-max-block-size', '16rem');
  await expect.element(row('Record 0')).toBeVisible();
  const tall = row('Record 0').element() as HTMLElement;
  tall.style.blockSize = '14rem';
  // Navigate into the bounds of the body before exercising Page Down.
  firstHeader(element).focus();
  await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}');
  await expectFocus(row('Record 3'));
  await userEvent.keyboard('{PageDown}');
  const down = element.shadowRoot?.activeElement?.closest('tr')?.rowIndex ?? 0;
  expect(down).toBeGreaterThan(5);
  await userEvent.keyboard('{PageUp}');
  const up = element.shadowRoot?.activeElement?.closest('tr')?.rowIndex ?? 0;
  expect(up).toBeLessThan(down - 1);
});

it('S9: arrows navigate from a focused row-header button without adding a tab stop', async () => {
  mount({ activatable: true, selectable: true });
  const after = document.createElement('input');
  fixture.appendChild(after);
  await grid().getByRole('button', { name: 'Billing API' }).click();
  await userEvent.keyboard('{ArrowRight}');
  await expectFocus(grid().getByRole('gridcell', { name: '418' }));
  await userEvent.keyboard('{Tab}');
  expect(document.activeElement).toBe(after);
});

it('S12: Escape returns to the row menu trigger and Tab leaves the grid', async () => {
  const element = mount({ rowActions: ['Inspect'] });
  const after = document.createElement('input');
  fixture.appendChild(after);
  await expect.element(rowActions()).toHaveAttribute('aria-expanded', 'false');
  firstHeader(element).focus();
  await userEvent.keyboard('{ArrowDown}{End}{F2}');
  await expect.element(rowActions()).toHaveAttribute('aria-expanded', 'true');
  const inspect = billingAction();
  await expectFocus(inspect);
  await userEvent.keyboard('{Escape}');
  await expectFocus(rowActions());
  await userEvent.keyboard('{F2}');
  await expectFocus(inspect);
  await userEvent.keyboard('{Tab}');
  await expect.element(rowActions()).toHaveAttribute('aria-expanded', 'false');
  expect(document.activeElement).toBe(after);
});

it('S13: uses the record key to name an activation button for an empty trend', async () => {
  const element = mount({
    activatable: true,
    columns: [
      { key: 'trend', label: 'Trend', type: 'trend' },
      { key: 'deployment', label: 'Deployment' },
    ],
    rows: [{ id: 'api', trend: [], deployment: 'Billing API' }],
  });
  const activation = report(element, 'ki-row-activate');
  const header = grid().getByRole('rowheader', { name: 'api', exact: true });
  await header.getByRole('button', { name: 'api', exact: true }).click();
  expect(activation).toHaveBeenCalledExactlyOnceWith({ key: 'api' });
  await expectAccessible(fixture);
});

it('S21: selection checkboxes are named without prohibited naming attributes', async () => {
  mount({ selectable: true });
  const selectionHeader = column(selectAll);
  await expect.element(selectionHeader).toBeVisible();
  expect(selectionHeader.element().querySelector('span')?.textContent).toBe(selectAll);
  await expect.element(checkbox(selectAll)).toBeVisible();
  await expect.element(checkbox('Select Billing API')).toBeVisible();
  await expectAccessible(fixture);
});

it('S22: reads numeric ids as text in rows, selection, events and actions', async () => {
  const element = mount({
    rows: [
      { id: 1, name: 'Billing API', duration: 418, status: 'Passed' },
      { id: 2, name: 'Search index', duration: 63, status: 'Passed' },
    ],
    selectable: true,
    activatable: true,
    rowActions: ['Inspect'],
  });
  const selection = report(element, 'ki-selection-change');
  const activation = report(element, 'ki-row-activate');

  await checkbox('Select Billing API').click();
  await expect.poll(() => selection.mock.lastCall?.[0]).toEqual({ keys: ['1'] });
  await row('Search index').getByRole('button').click();
  await expect.poll(() => activation.mock.lastCall?.[0]).toEqual({ key: '2' });
  element.rows = JSON.stringify([{ id: 1, name: 'Billing API' }]);
  await expect.element(row('Search index')).not.toBeInTheDocument();
  await expect.element(checkbox('Select Billing API')).toBeChecked();
});

it.each([
  ['en-US', 'avila', 'Ávila'],
  ['en-US', 'AVILA', 'Ávila'],
  ['es-ES', '2,5', 'Ávila'],
  ['es-ES', '12.480', 'León'],
  ['es-ES', '12480', 'León'],
  ['es-ES', '3 mar 2026', 'León'],
  ['tr-TR', 'ışık', 'IŞIK'],
])('S23: in %s finds "%s" as it is read', async (lang, query, name) => {
  const element = mount({
    columns: [
      { key: 'name', label: 'Service' },
      { key: 'ratio', label: 'Ratio', type: 'number' },
      { key: 'day', label: 'Day', type: 'date' },
    ],
    rows: [
      { id: 'a', name: 'Ávila', ratio: 2.5, day: '2026-01-09' },
      { id: 'b', name: 'León', ratio: 12480, day: '2026-03-03' },
      { id: 'c', name: 'IŞIK', ratio: 7, day: '2026-05-05' },
    ],
  });
  element.lang = lang;

  await search().fill(query);

  await expect.poll(() => element.shadowRoot?.querySelectorAll('tbody th').length).toBe(1);
  await expect.element(row(name)).toBeVisible();
});

it('S24: centres the checkbox and the row menu on the row text', async () => {
  const element = mount({ selectable: true, rowActions: ['Inspect'] });
  await expect.element(row('Billing API')).toBeVisible();
  const line = element.shadowRoot?.querySelector('tbody tr');
  const centre = (box: DOMRect) => (box.top + box.bottom) / 2;
  const text = () => {
    const range = document.createRange();
    const header = line?.querySelector('th');
    if (!header) throw new Error('Expected the row header');
    range.selectNodeContents(header);
    return centre(range.getBoundingClientRect());
  };
  const mark = () =>
    centre(
      line
        ?.querySelector('ki-checkbox')
        ?.shadowRoot?.querySelector('[part="control"]')
        ?.getBoundingClientRect() ?? new DOMRect(),
    );
  const menu = () =>
    centre(line?.querySelector('ki-icon-button')?.getBoundingClientRect() ?? new DOMRect());

  await expect.poll(() => Math.abs(mark() - text())).toBeLessThanOrEqual(1);
  await expect.poll(() => Math.abs(menu() - text())).toBeLessThanOrEqual(1);
});
