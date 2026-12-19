// @spec:224-ki-filter-bar
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-filter-bar.js';
import type { KiFilterState, KiFilterValue } from './ki-filter-bar.state';

const fixture = document.createElement('main');
const style = document.createElement('style');
const { emulateReducedMotion } = commands as unknown as {
  emulateReducedMotion: (mode: 'reduce' | null) => Promise<void>;
};

beforeAll(() => {
  // Exercise the standalone component entry: filter controls load as the
  // application supplies their configuration, including when it arrives late.
  defineCustomElement();
  style.textContent = tokensCss;
  document.head.append(style);
  document.body.append(fixture);
});

afterEach(() => {
  fixture.replaceChildren();
});

afterAll(() => {
  fixture.remove();
  style.remove();
});

const menus = [
  {
    key: 'status',
    label: 'Status',
    options: [
      { value: 'failed', label: 'Failed' },
      { value: 'succeeded', label: 'Succeeded' },
    ],
    multiple: true,
  },
  { key: 'owner', label: 'Owner', options: [{ value: 'ana', label: 'Ana' }] },
];
const ranges = [
  { value: 'all', label: 'Any time' },
  { value: 'week', label: 'Last week' },
];

function mount(value: KiFilterValue = {}) {
  const bar = document.createElement('ki-filter-bar');
  bar.label = 'Filter runs';
  bar.filters = menus;
  bar.timeRanges = ranges;
  bar.value = value;
  const changed = vi.fn();
  bar.addEventListener('ki-filter-change', changed);
  fixture.append(bar);
  return {
    bar,
    changed,
    lastValue: () =>
      (changed.mock.lastCall?.[0] as CustomEvent<{ value: KiFilterState }> | undefined)?.detail
        .value,
  };
}

const search = () => page.getByRole('searchbox', { name: 'Search', exact: true });
const statusMenu = () => page.getByRole('button', { name: 'Status', exact: true });
const remove = (label: string) =>
  page.getByRole('button', { name: `Remove ${label}`, exact: true });

function expectFocus(control: ReturnType<typeof page.getByRole>) {
  return expect.poll(() => control.element().matches(':focus')).toBe(true);
}

it('S10 makes controls available when menu and range definitions arrive after search', async () => {
  const bar = document.createElement('ki-filter-bar');
  fixture.append(bar);
  await expect.element(search()).toBeVisible();
  await search().fill('billing');
  await expect.element(remove('billing')).toBeVisible();

  bar.filters = menus;
  bar.timeRanges = ranges;
  await expect.element(page.getByRole('radio', { name: 'Any time' })).toBeChecked();
  await statusMenu().click();
  await page.getByRole('menuitemcheckbox', { name: 'Failed' }).click();
  await userEvent.keyboard('{Escape}');
  await expect.element(remove('Status: Failed')).toBeVisible();

  bar.timeRanges = [
    ...ranges,
    { value: 'month', label: 'Last month' },
    { value: 'quarter', label: 'Last quarter' },
    { value: 'year', label: 'Last year' },
    { value: 'older', label: 'Older' },
  ];
  await page.getByRole('combobox', { name: 'Time range' }).click();
  await page.getByRole('option', { name: 'Last quarter' }).click();
  await expect.element(remove('Last quarter')).toBeVisible();
  expect(bar.value).toEqual({ search: 'billing', status: ['failed'], timeRange: 'quarter' });
});

it('S1 S9 unchecking a menu option removes only its applied chip', async () => {
  const { changed, lastValue } = mount({ status: ['failed', 'succeeded'], owner: 'ana' });
  await statusMenu().click();
  const failed = page.getByRole('menuitemcheckbox', { name: 'Failed' });
  await expect.element(failed).toBeChecked();
  await failed.click();
  await expect.element(failed).not.toBeChecked();
  await expect.element(page.getByRole('menuitemcheckbox', { name: 'Succeeded' })).toBeChecked();
  await userEvent.keyboard('{Escape}');

  await expect.element(remove('Status: Failed')).not.toBeInTheDocument();
  await expect.element(remove('Status: Succeeded')).toBeVisible();
  await expect.element(remove('Owner: Ana')).toBeVisible();
  expect(changed).toHaveBeenCalledOnce();
  expect(lastValue()).toEqual({
    search: '',
    timeRange: 'all',
    status: ['succeeded'],
    owner: 'ana',
  });
});

it('S1 publishes one complete snapshot when a menu choice changes', async () => {
  const { changed, lastValue } = mount({ owner: 'ana' });
  await statusMenu().click();
  await page.getByRole('menuitemcheckbox', { name: 'Failed', exact: true }).click();
  expect(changed).toHaveBeenCalledTimes(1);
  expect(lastValue()).toEqual({ owner: 'ana', status: ['failed'], timeRange: 'all', search: '' });
  await userEvent.keyboard('{Escape}');
  await expect.element(remove('Status: Failed')).toBeVisible();
  await expect.element(remove('Owner: Ana')).toBeVisible();
});

it('S2 changes the time range with the keyboard', async () => {
  const { lastValue } = mount();
  const any = page.getByRole('radio', { name: 'Any time', exact: true });
  await expect.element(any).toBeVisible();
  (any.element() as HTMLElement).focus();
  await expectFocus(any);
  await userEvent.keyboard('{ArrowRight}');
  const week = page.getByRole('radio', { name: 'Last week', exact: true });
  await expect.element(week).toBeChecked();
  await expectFocus(week);
  expect(lastValue()).toEqual({ timeRange: 'week', search: '' });
});

it('S3 exposes search and a result status the application can update', async () => {
  const { bar, changed } = mount();
  await expect.element(page.getByRole('search', { name: 'Filter runs' })).toBeVisible();
  bar.results = 24;
  const results = page.getByRole('status').filter({ hasText: /^24 results$/u });
  await expect.element(results).toHaveTextContent('24 results');
  expect(changed).not.toHaveBeenCalled();
  await expectAccessible(fixture);
});

it('uses the chip corner on the extra-small remove target', async () => {
  mount({ owner: 'ana' });
  const button = remove('Owner: Ana');
  await expect.element(button).toBeVisible();
  expect(button.element().getBoundingClientRect().height).toBe(24);
  expect(getComputedStyle(button.element()).borderStartStartRadius).toBe('8px');
});

it('S4 focuses the next remove action after a keyboard removal', async () => {
  const { lastValue } = mount({ status: ['failed'], owner: 'ana' });
  const failed = remove('Status: Failed');
  await expect.element(failed).toBeVisible();
  (failed.element() as HTMLElement).focus();
  await expectFocus(failed);
  await userEvent.keyboard('{Enter}');
  await expect.element(failed).not.toBeInTheDocument();
  await expectFocus(remove('Owner: Ana'));
  expect(lastValue()).toEqual({ owner: 'ana', timeRange: 'all', search: '' });
});

it('S5 clears all choices with one event and returns focus to search', async () => {
  const { changed, lastValue } = mount({ owner: 'ana', search: 'logs', timeRange: 'week' });
  await page.getByRole('button', { name: 'Clear all' }).click();
  expect(changed).toHaveBeenCalledTimes(1);
  expect(lastValue()).toEqual({ search: '', timeRange: 'all' });
  await expect.element(search()).toHaveValue('');
  await expectFocus(search());
  await expect.element(page.getByRole('button', { name: 'Clear all' })).not.toBeInTheDocument();
});

it('S6 inherits a reassigned card surface token', async () => {
  const { bar } = mount();
  const theme = document.documentElement.style;
  const previous = theme.getPropertyValue('--ki-card-bg');
  try {
    await emulateReducedMotion('reduce');
    theme.setProperty('--ki-card-bg', 'rgb(25, 45, 70)');
    await expect
      .poll(() => {
        const surface = bar.shadowRoot?.querySelector('[part="bar"]');
        return surface && getComputedStyle(surface).backgroundColor;
      })
      .toBe('rgb(25, 45, 70)');
  } finally {
    theme.setProperty('--ki-card-bg', previous);
    await emulateReducedMotion(null);
  }
});

it('S6 gives the onmars card a 16px inset on both axes', async () => {
  const { bar } = mount();
  bar.setAttribute('data-ki-theme', 'onmars');
  await expect.element(search()).toBeVisible();
  const surface = bar.shadowRoot?.querySelector('[part="bar"]');
  if (!surface) throw new Error('Filter card did not render');
  const paint = getComputedStyle(surface);
  const rootFont = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
  expect(Number.parseFloat(paint.paddingBlockStart)).toBeCloseTo(rootFont);
  expect(Number.parseFloat(paint.paddingInlineStart)).toBeCloseTo(rootFont);
});

it('S7 wraps the rows without obscuring an anchored menu', async () => {
  const { bar } = mount({ owner: 'ana', status: ['failed'] });
  await expect.element(page.getByRole('radio', { name: 'Any time' })).toBeVisible();
  bar.timeRanges = [
    ...ranges,
    ...Array.from({ length: 10 }, (_, index) => ({
      value: `range-${String(index)}`,
      label: `Range ${String(index)}`,
    })),
  ];
  bar.style.inlineSize = '245px';
  const rangePicker = page.getByRole('combobox', { name: 'Time range' });
  await expect.element(rangePicker).toBeVisible();
  await rangePicker.click();
  await page.getByRole('option', { name: 'Range 9', exact: true }).click();
  await expect.element(rangePicker).toHaveTextContent('Range 9');
  expect(bar.value?.timeRange).toBe('range-9');
  await expect.element(statusMenu()).toBeVisible();
  await expect.poll(() => bar.scrollWidth).toBeLessThanOrEqual(245);
  for (const [name, role, option] of [
    ['Status', 'menuitemcheckbox', 'Failed'],
    ['Owner', 'menuitemradio', 'Ana'],
  ] as const) {
    await page.getByRole('button', { name, exact: true }).click();
    await expect.element(page.getByRole(role, { name: option, exact: true })).toBeVisible();
    await userEvent.keyboard('{Escape}');
  }
});

it('S8 retains the selected status while searching', async () => {
  const { lastValue } = mount({ status: ['failed'] });
  await search().fill('disk quota');
  expect(lastValue()).toEqual({ search: 'disk quota', timeRange: 'all', status: ['failed'] });
});

it('S9 removes one checked choice from a multi-select filter', async () => {
  const { lastValue } = mount({ status: ['failed', 'succeeded'] });
  await remove('Status: Failed').click();
  expect(lastValue()).toEqual({ search: '', timeRange: 'all', status: ['succeeded'] });
  await statusMenu().click();
  await expect.element(page.getByRole('menuitemcheckbox', { name: 'Succeeded' })).toBeChecked();
  await expect.element(page.getByRole('menuitemcheckbox', { name: 'Failed' })).not.toBeChecked();
});

it.each([true, false])(
  'S10 reconciles value and filter definitions in either order (%s)',
  async (valueFirst) => {
    const bar = document.createElement('ki-filter-bar');
    fixture.append(bar);
    await expect.element(search()).toBeVisible();
    const definitions = JSON.stringify(menus);
    if (valueFirst) bar.setAttribute('value', '{"status":"failed"}');
    else bar.setAttribute('filters', definitions);
    if (valueFirst) bar.setAttribute('filters', definitions);
    else bar.setAttribute('value', '{"status":"failed"}');

    await statusMenu().click();
    await expect.element(page.getByRole('menuitemcheckbox', { name: 'Failed' })).toBeChecked();
    expect(bar.value).toEqual({ status: ['failed'], search: '', timeRange: '' });
  },
);

it('S10 applies a JSON value set before the filter bar is connected', async () => {
  const bar = document.createElement('ki-filter-bar');
  bar.setAttribute('value', '{"search":"logs"}');
  fixture.append(bar);

  await expect.element(search()).toHaveValue('logs');
  expect(bar.value).toEqual({ search: 'logs', timeRange: '' });
});

it('S10 exposes the same normalized snapshot through the property, control and event', async () => {
  const { bar, lastValue, changed } = mount();
  await expect.element(search()).toBeVisible();
  bar.value = { search: 'logs' };

  await expect.element(search()).toHaveValue('logs');
  await expect.element(page.getByRole('radio', { name: 'Any time' })).toBeChecked();
  expect(bar.value).toEqual({ search: 'logs', timeRange: 'all' });
  expect(changed).not.toHaveBeenCalled();

  await search().fill('disk quota');
  expect(lastValue()).toEqual(bar.value);
});

it('S4 preserves the full localized remove name template', async () => {
  const { bar } = mount({ status: ['failed'] });
  bar.removeLabel = '{label} entfernen';

  await expect
    .element(
      page.getByRole('button', {
        name: 'Status: Failed entfernen',
        exact: true,
      }),
    )
    .toBeVisible();
});

it('S12 toggles quick options directly and reports their combined state', async () => {
  const { bar, lastValue } = mount({ status: ['failed'] });
  bar.quick = true;
  const succeeded = page.getByRole('button', { name: 'Succeeded', exact: true });
  await succeeded.click();
  await expect.element(succeeded).toHaveAttribute('aria-pressed', 'true');
  await expect
    .element(page.getByRole('button', { name: 'Failed', exact: true }))
    .toHaveAttribute('aria-pressed', 'true');
  expect(lastValue()?.status).toEqual(['failed', 'succeeded']);
});
