import { expectFocusRing } from '../../../browser-tests/design-rules';
import { requireForcedColorsQuery } from '../../../browser-tests/suite-applicability';
// @spec:124-ki-date-picker
import material3Css from '@kimen/tokens/css/material3?raw';
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';

import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-date-picker.js';

const browser = commands as unknown as {
  emulateForcedColors: (value: 'active' | null) => Promise<boolean | undefined>;
  emulateReducedMotion: (value: 'reduce' | 'no-preference' | null) => Promise<void>;
};

const fixture = document.createElement('main');
const style = document.createElement('style');
const themeStyle = document.createElement('style');
const trigger = () => page.getByRole('button', { name: /^(Choose date|Change date,)/ });
const dialog = () => page.getByRole('dialog', { name: 'Choose date' });
const field = () => page.getByRole('textbox', { name: 'Departure' });
const day = (date: string) => page.getByRole('button', { name: date });
const savedDate = 'value="2026-11-12"';
const monthBounds = `${savedDate} min="2026-11-01" max="2026-11-30"`;
const monthArrows = () =>
  ['Previous month', 'Next month'].map((name) => dialog().getByRole('button', { name }));

beforeAll(() => {
  defineCustomElement();
  style.textContent = tokensCss;
  themeStyle.textContent = material3Css;
  document.head.append(style, themeStyle);
  document.body.append(fixture);
});

afterEach(async () => {
  fixture.replaceChildren();
  fixture.removeAttribute('style');
  fixture.removeAttribute('dir');
  fixture.removeAttribute('data-ki-theme');
  await parkPointer();
});

afterAll(() => {
  fixture.remove();
  style.remove();
  themeStyle.remove();
});

function mount(attributes = savedDate, label = 'Departure') {
  fixture.lang = 'en-GB';
  fixture.innerHTML = `
    <form>
      <ki-date-picker name="${label.toLowerCase()}" label="${label}" ${attributes}></ki-date-picker>
      <button type="submit" tabindex="0">Book</button>
    </form>`;
  const picker = fixture.querySelector<HTMLElement & { value: string }>('ki-date-picker');
  const form = fixture.querySelector('form');
  if (!picker || !form) throw new Error('Missing date picker form');
  form.addEventListener('submit', (event) => {
    event.preventDefault();
  });
  const events: unknown[] = [];
  picker.addEventListener('ki-change', (event) =>
    events.push((event as CustomEvent<unknown>).detail),
  );
  return { picker, form, events };
}

async function openCalendar() {
  await trigger().click();
  await expect.element(dialog().getByRole('grid')).toBeVisible();
}

async function expectFocused(date: string) {
  await expect.poll(() => day(date).query()?.matches(':focus')).toBe(true);
}

async function expectClosed() {
  await expect.element(trigger()).toHaveAttribute('aria-expanded', 'false');
  await expect.element(dialog()).not.toBeInTheDocument();
}

it('S1 commits a single ISO date once', async () => {
  const { picker, events } = mount();
  await openCalendar();
  await day('20 November 2026').click();
  await expectClosed();
  expect(picker.value).toBe('2026-11-20');
  expect(events).toEqual([{ value: '2026-11-20' }]);
});

it('S2 waits for the second endpoint before reporting a range', async () => {
  const { events } = mount('mode="range" min="2026-11-01" max="2026-11-30"', 'Stay');
  await openCalendar();
  await day('12 November 2026').click();
  expect(events).toEqual([]);
  await day('16 November 2026').click();
  await expectClosed();
  expect(events).toEqual([{ value: '2026-11-12/2026-11-16' }]);
});

it('S3 applies the draft range and keeps the previous saved value until then', async () => {
  const { picker, events } = mount('mode="range" confirm value="2026-11-08/2026-11-10"', 'Stay');
  await openCalendar();
  await day('16 November 2026').click();
  await expect.element(page.getByRole('button', { name: 'Apply' })).toBeDisabled();
  await day('12 November 2026').click();
  expect(events).toEqual([]);
  expect(picker.value).toBe('2026-11-08/2026-11-10');
  await page.getByRole('button', { name: 'Apply' }).click();
  await expectClosed();
  expect(events).toEqual([{ value: '2026-11-12/2026-11-16' }]);
});

it('S4 discards a draft when the user cancels', async () => {
  const { picker, events } = mount(`${savedDate} confirm`);
  await openCalendar();
  await day('20 November 2026').click();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expectClosed();
  expect(picker.value).toBe('2026-11-12');
  expect(events).toEqual([]);
});

it('S5 commits a localized typed date', async () => {
  const { picker, form, events } = mount('');
  const submitted: FormDataEntryValue[] = [];
  form.addEventListener('submit', () => {
    submitted.push(...new FormData(form).getAll('departure'));
  });
  await field().fill('20/11/2026');
  await userEvent.keyboard('{Enter}');
  expect(picker.value).toBe('2026-11-20');
  expect(events).toEqual([{ value: '2026-11-20' }]);
  expect(submitted).toEqual(['2026-11-20']);
});

it.each([
  ['{ArrowLeft}', '11 November 2026'],
  ['{ArrowRight}', '13 November 2026'],
  ['{ArrowUp}', '5 November 2026'],
  ['{ArrowDown}', '19 November 2026'],
  ['{Home}', '9 November 2026'],
  ['{End}', '15 November 2026'],
  ['{PageUp}', '12 October 2026'],
  ['{PageDown}', '12 December 2026'],
  ['{Shift>}{PageUp}{/Shift}', '12 November 2025'],
  ['{Shift>}{PageDown}{/Shift}', '12 November 2027'],
])('S6 moves focus with %s', async (key, date) => {
  mount(`${savedDate} first-day-of-week="1"`);
  await openCalendar();
  await expectFocused('12 November 2026');
  await userEvent.keyboard(key);
  await expectFocused(date);
});

it('S7 exposes and skips days outside the bounds', async () => {
  mount(`${savedDate} first-day-of-week="1" min="2026-11-12" max="2026-11-22"`);
  await openCalendar();
  await expectFocused('12 November 2026');
  await userEvent.keyboard('{Home}');
  await expectFocused('12 November 2026');
  await expect.element(day('11 November 2026')).toHaveAttribute('aria-disabled', 'true');
  await expect.element(day('23 November 2026')).toHaveAttribute('aria-disabled', 'true');
});

it.each(['{Enter}', ' '])('S8 commits the focused day with %s', async (key) => {
  const { events } = mount('min="2026-11-20" max="2026-11-20"');
  await openCalendar();
  await expectFocused('20 November 2026');
  await userEvent.keyboard(key);
  await expectClosed();
  expect(events).toEqual([{ value: '2026-11-20' }]);
});

it('S9 closes on Escape and restores text field focus', async () => {
  mount();
  await openCalendar();
  await expectFocused('12 November 2026');
  await userEvent.keyboard('{Escape}');
  await expectClosed();
  await expect.poll(() => field().query()?.matches(':focus')).toBe(true);
});

it('S10 names the controls, announces the month and exposes one tab stop', async () => {
  mount();
  await expect.element(trigger()).toHaveAccessibleName('Change date, 12 Nov 2026');
  await expect.element(trigger()).not.toHaveAttribute('aria-controls');
  await openCalendar();
  const grid = page.getByRole('grid', { name: 'November 2026' });
  await expect.element(grid).toBeVisible();
  await expect.element(dialog()).toHaveAttribute('aria-modal', 'false');
  await expect.element(trigger()).toHaveAttribute('aria-haspopup', 'dialog');
  await expect.element(trigger()).toHaveAttribute('aria-expanded', 'true');
  const calendarButton = trigger().element();
  if (!(calendarButton instanceof HTMLButtonElement)) throw new Error('Missing calendar button');
  expect(calendarButton.popoverTargetElement).toBe(dialog().element());
  await expect
    .element(page.getByRole('heading', { name: 'November 2026' }))
    .toHaveAttribute('aria-live', 'polite');
  const chosen = day('12 November 2026').element();
  expect(page.getByRole('gridcell', { selected: true }).element()).toBe(chosen.closest('td'));
  expect([...grid.element().querySelectorAll('button[tabindex="0"]')]).toEqual([chosen]);
  await expectAccessible({ include: ['ki-date-picker'] });
});

it.each([
  ['en-840', 'Sunday'],
  ['en-GB-u-rg-uszzzz', 'Sunday'],
  ['en-GB-u-rg-usca', 'Sunday'],
  ['en-US-u-rg-gbfoo', 'Sunday'],
  ['en-US-u-rg-419zzzz', 'Sunday'],
  ['en-u-sd-gbfoo', 'Sunday'],
  ['en-US-u-fw-thu-rg-afzzzz', 'Thursday'],
  ['en', 'Sunday'],
] as const)('S11 places %s weekdays in locale order without Intl.Locale', async (locale, first) => {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, 'Locale');
  Reflect.deleteProperty(Intl, 'Locale');
  try {
    mount(`${savedDate} locale="${locale}"`);
    await trigger().click();
    await expect.element(dialog().getByRole('columnheader').first()).toHaveAccessibleName(first);
  } finally {
    if (descriptor) Object.defineProperty(Intl, 'Locale', descriptor);
  }
});

it('S11 uses full weekday names in the requested weekday order', async () => {
  mount(`${savedDate} first-day-of-week="0"`);
  await openCalendar();
  await expect.element(page.getByRole('columnheader').first()).toHaveAccessibleName('Sunday');
});

it('S12 contributes a single named ISO range to submitted form data', async () => {
  const { form } = mount('mode="range" value="2026-11-12/2026-11-16"', 'Stay');
  const submissions: FormData[] = [];
  form.addEventListener('submit', () => {
    submissions.push(new FormData(form));
  });
  await page.getByRole('button', { name: 'Book' }).click();
  expect(submissions.map((data) => data.getAll('stay'))).toEqual([['2026-11-12/2026-11-16']]);
});

it('S13 blocks a submission with impossible input and exposes its error', async () => {
  const { form } = mount('required error-text="Enter a real date"');
  const submitted = vi.fn();
  form.addEventListener('submit', submitted);
  await field().fill('31/02/2026');
  await page.getByRole('button', { name: 'Book' }).click();
  await expect.element(field()).toHaveAttribute('aria-invalid', 'true');
  await expect.element(field()).toHaveAccessibleDescription('Enter a real date');
  expect(submitted).not.toHaveBeenCalled();
});

it('S14 resets the live value to its authored default', async () => {
  const { picker, form } = mount();
  const submissions: FormData[] = [];
  form.addEventListener('submit', () => {
    submissions.push(new FormData(form));
  });
  await field().fill('20/11/2026');
  await userEvent.keyboard('{Enter}');
  expect(picker.value).toBe('2026-11-20');
  expect(submissions.map((data) => data.getAll('departure'))).toEqual([['2026-11-20']]);
  form.reset();
  await expect.poll(() => picker.value).toBe('2026-11-12');
  await expect.element(field()).toHaveValue('12/11/2026');
  expect(new FormData(form).get('departure')).toBe('2026-11-12');
});

it('resets an uncommitted entry before it renders', async () => {
  const { picker, form } = mount();
  await field().click();
  const input = field().element() as HTMLInputElement;
  // The value stays at its default, so only the reset itself can restore the field.
  input.value = '20/11/2026';
  input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  form.reset();
  await new Promise((resolve) => requestAnimationFrame(resolve));
  await new Promise((resolve) => requestAnimationFrame(resolve));
  expect(picker.value).toBe('2026-11-12');
  await expect.element(field()).toHaveValue('12/11/2026');
});

it('clears the field and form value when the value attribute is removed', async () => {
  const { picker, form, events } = mount();
  await expect.element(field()).toHaveValue('12/11/2026');
  picker.removeAttribute('value');
  await expect.element(field()).toHaveValue('');
  expect(picker.value).toBe('');
  expect(new FormData(form).get('departure')).toBe('');
  expect(events).toEqual([]);
});

it('clears the field when code empties the value before a typed commit renders', async () => {
  const { picker, form, events } = mount('');
  await field().click();
  const input = field().element() as HTMLInputElement;
  // The entry, its commit and the outside clear land in one task, so the
  // clear arrives before the commit's pending render.
  input.value = '24/12/2026';
  input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  input.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, composed: true }),
  );
  picker.value = '';
  await new Promise((resolve) => requestAnimationFrame(resolve));
  await new Promise((resolve) => requestAnimationFrame(resolve));
  expect(events).toEqual([{ value: '2026-12-24' }]);
  expect(picker.value).toBe('');
  await expect.element(field()).toHaveValue('');
  expect(new FormData(form).get('departure')).toBe('');
});

it('S15 gets its popup surface from the raised semantic color', async () => {
  mount();
  const token = '--ki-surface-raised';
  const root = document.documentElement.style;
  const original = root.getPropertyValue(token);
  const priority = root.getPropertyPriority(token);
  const witness = document.createElement('div');
  witness.style.backgroundColor = `var(${token})`;
  fixture.append(witness);
  const originalColor = getComputedStyle(witness).backgroundColor;

  try {
    root.setProperty(token, 'rgb(249, 247, 243)');
    expect(getComputedStyle(witness).backgroundColor).not.toBe(originalColor);
    await openCalendar();
    await expect
      .poll(
        () =>
          getComputedStyle(dialog().element()).backgroundColor ===
          getComputedStyle(witness).backgroundColor,
      )
      .toBe(true);
  } finally {
    root.setProperty(token, original, priority);
  }
});

it('S16 moves left visually in an RTL grid', async () => {
  fixture.dir = 'rtl';
  mount();
  await openCalendar();
  await expectFocused('12 November 2026');
  await userEvent.keyboard('{ArrowLeft}');
  await expectFocused('13 November 2026');
});

it('S17 preserves a visible today outline in forced colors', async (context) => {
  try {
    await browser.emulateForcedColors('active');
    await requireForcedColorsQuery(context);
    const { picker } = mount('');
    await openCalendar();
    const todayIndicator = () => picker.shadowRoot?.querySelector('[aria-current="date"]');
    await expect.poll(() => Boolean(todayIndicator())).toBe(true);
    const today = todayIndicator();
    if (!today) throw new Error('Missing today indicator');
    const witness = document.createElement('div');
    witness.style.color = 'CanvasText';
    fixture.append(witness);
    const border = getComputedStyle(today);
    expect(border.borderBlockStartStyle).toBe('solid');
    expect(parseFloat(border.borderBlockStartWidth)).toBeGreaterThan(0);
    expect(border.borderBlockStartColor).toBe(getComputedStyle(witness).color);
    const ordinary = picker.shadowRoot?.querySelector('[part="day"]:not([aria-current])');
    if (!ordinary) throw new Error('Missing comparison day');
    expect(parseFloat(getComputedStyle(ordinary).borderBlockStartWidth)).toBe(0);
  } finally {
    await browser.emulateForcedColors(null);
  }
});

it('S18 opens and focuses without animation under reduced motion', async () => {
  try {
    await browser.emulateReducedMotion('reduce');
    expect(matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);
    mount();
    await openCalendar();
    await expectFocused('12 November 2026');
    expect(dialog().element().getAnimations({ subtree: true })).toEqual([]);
  } finally {
    await browser.emulateReducedMotion('no-preference');
  }
});

it('S20 prevents pointer activation of either disabled month arrow', async () => {
  mount(monthBounds);
  await openCalendar();
  for (const arrow of monthArrows()) {
    await expect.element(arrow).toHaveAttribute('aria-disabled', 'true');
    // Bypass Playwright's enabled check to exercise the handler on the real button.
    await arrow.click({ force: true });
    await expect.element(dialog().getByRole('heading')).toHaveTextContent('November 2026');
  }
});

it('S21 keeps disabled month arrows in the tab order and ignores keyboard activation', async () => {
  mount(monthBounds);
  await openCalendar();
  await expectFocused('12 November 2026');
  for (const arrow of monthArrows().reverse()) {
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    await expect.poll(() => arrow.element().matches(':focus')).toBe(true);
    await userEvent.keyboard('{Enter} ');
    await expect.poll(() => arrow.element().matches(':focus')).toBe(true);
    await expect.element(dialog().getByRole('heading')).toHaveTextContent('November 2026');
  }
});

function dockField() {
  fixture.style.cssText = 'position:fixed;inset-block-start:0;inset-inline-start:0';
  const { picker } = mount(`${savedDate} confirm`);
  const gap = document.createElement('div');
  gap.style.cssText = 'position:absolute;block-size:var(--ki-layout-spacing-xs)';
  fixture.append(gap);
  return { picker, gap: gap.getBoundingClientRect().height };
}

it.each([
  { title: 'S22 uses the full short window and scrolls to the calendar actions', short: true },
  { title: 'S23 keeps the full calendar visible when neither anchored side fits', short: false },
])('$title', async ({ short }) => {
  const original = [window.innerWidth, window.innerHeight] as const;
  try {
    await page.viewport(600, 800);
    const { gap } = dockField();
    await openCalendar();
    const naturalHeight = dialog().element().getBoundingClientRect().height;
    expect(naturalHeight).toBeGreaterThan(200);
    await userEvent.keyboard('{Escape}');
    await expectClosed();

    const height = short ? 200 : Math.ceil(naturalHeight + 2 * gap);
    await page.viewport(600, height);
    if (!short) fixture.style.insetBlockStart = '50%';
    await openCalendar();

    const popup = dialog().element();
    const floor = Math.min(naturalHeight, height - 2 * gap);
    await expect
      .poll(() => {
        const rect = popup.getBoundingClientRect();
        return rect.height >= floor - 1 && rect.top >= 0 && rect.bottom <= height;
      })
      .toBe(true);
    expect(popup.scrollHeight > popup.clientHeight).toBe(short);
    if (short) {
      const lastDay = dialog().getByRole('row').last().getByRole('button').last().element();
      const apply = dialog().getByRole('button', { name: 'Apply' }).element();
      apply.scrollIntoView({ block: 'end' });
      const popupRect = popup.getBoundingClientRect();
      expect(lastDay.getBoundingClientRect().top).toBeGreaterThanOrEqual(popupRect.top);
      expect(apply.getBoundingClientRect().bottom).toBeLessThanOrEqual(popupRect.bottom);
    }
  } finally {
    await page.viewport(...original);
  }
});

it('S24 keeps the full calendar below the field when there is room', async () => {
  const original = [window.innerWidth, window.innerHeight] as const;
  try {
    await page.viewport(600, 800);
    const { picker, gap } = dockField();
    await openCalendar();
    const control = picker.shadowRoot?.querySelector<HTMLElement>('[part="field"]');
    if (!control) throw new Error('Missing date control');
    const popup = dialog().element();
    await expect
      .poll(() => popup.getBoundingClientRect().top - control.getBoundingClientRect().bottom)
      .toBeCloseTo(gap, 0);
    expect(popup.scrollHeight).toBe(popup.clientHeight);
  } finally {
    await page.viewport(...original);
  }
});

it.each(['onmars', 'material3'])(
  'S25 uses disabled control ink without hover feedback in %s',
  async (theme) => {
    try {
      await browser.emulateReducedMotion('reduce');
      fixture.dataset.kiTheme = theme;
      mount(monthBounds);
      const witness = document.createElement('span');
      witness.style.color = 'var(--ki-button-ghost-neutral-disabled-fg)';
      fixture.append(witness);
      const color = getComputedStyle(witness).color;

      await openCalendar();
      for (const arrow of monthArrows()) {
        const paint = getComputedStyle(arrow.element());
        expect(paint.color).toBe(color);
        expect(paint.cursor).toBe('default');
        const { backgroundColor } = paint;
        await arrow.hover();
        expect(paint.color).toBe(color);
        expect(paint.backgroundColor).toBe(backgroundColor);
      }
    } finally {
      await browser.emulateReducedMotion(null);
    }
  },
);

it('S26 allows a date picker to override the disabled arrow color', async () => {
  try {
    await browser.emulateReducedMotion('reduce');
    const { picker } = mount(monthBounds);
    const color = 'rgb(51, 80, 119)';
    picker.style.setProperty('--ki-date-picker-nav-disabled-fg', color);
    await openCalendar();
    for (const arrow of monthArrows()) {
      expect(getComputedStyle(arrow.element()).color).toBe(color);
    }
  } finally {
    await browser.emulateReducedMotion(null);
  }
});

it('S27 uses GrayText on both disabled month arrows in forced colors', async (context) => {
  try {
    await browser.emulateReducedMotion('reduce');
    await browser.emulateForcedColors('active');
    await requireForcedColorsQuery(context);
    mount(monthBounds);
    const witness = document.createElement('span');
    witness.style.cssText = 'forced-color-adjust:none;color:GrayText';
    fixture.append(witness);
    await openCalendar();
    for (const arrow of monthArrows()) {
      expect(getComputedStyle(arrow.element()).color).toBe(getComputedStyle(witness).color);
    }
  } finally {
    await browser.emulateForcedColors(null);
    await browser.emulateReducedMotion(null);
  }
});

it('dismisses when the user clicks outside', async () => {
  mount();
  await openCalendar();
  const book = page.getByRole('button', { name: 'Book' });
  await book.click();
  await expectClosed();
});

it.each(['calendar', 'text'])('S30 reports one composed pair for a %s commit', async (editor) => {
  const { picker, form } = mount();
  const native: [string, FormDataEntryValue | null][] = [];
  const record = (event: Event) => {
    expect(event.composed).toBe(true);
    native.push([event.type, new FormData(form).get('departure')]);
  };
  form.addEventListener('input', record);
  form.addEventListener('change', record);
  if (editor === 'calendar') {
    await openCalendar();
    await day('20 November 2026').click();
  } else {
    await field().fill('20/11/2026');
    await userEvent.tab();
  }
  picker.value = '2026-11-22';
  await expect.element(field()).toHaveValue('22/11/2026');
  expect(native).toEqual([
    ['input', '2026-11-20'],
    ['change', '2026-11-20'],
  ]);
});

it('matches Input field height, surface and focus across densities', async () => {
  const { picker } = mount();
  await expect.element(field()).toBeVisible();
  const enclosure = picker.shadowRoot?.querySelector('[part="field"]');
  if (!enclosure) throw new Error('Missing date field');
  const probe = document.createElement('span');
  probe.style.backgroundColor = 'var(--ki-input-rest-bg)';
  fixture.append(probe);
  expect(enclosure.getBoundingClientRect().height).toBe(40);
  expect(getComputedStyle(enclosure).backgroundColor).toBe(getComputedStyle(probe).backgroundColor);
  fixture.dataset.kiDensity = 'compact';
  try {
    expect(enclosure.getBoundingClientRect().height).toBe(32);
    await userEvent.tab();
    expectFocusRing(enclosure);
  } finally {
    delete fixture.dataset.kiDensity;
  }
});

it('S31 a hidden label leaves the screen, keeps naming the field and spares the help text', async () => {
  const { picker } = mount(`${savedDate} label-hidden help-text="Local time"`);

  await expect.element(field()).toBeInTheDocument();
  const label = picker.shadowRoot?.querySelector('[part="label"]');
  if (!(label instanceof HTMLElement)) throw new Error('missing label part');
  await expect
    .poll(() => getComputedStyle(label).clipPath, { message: 'the label is out of view' })
    .toBe('inset(50%)');
  // Still rendered (never display: none), so it keeps naming the control.
  expect(label.getClientRects()).toHaveLength(1);
  await expect.element(page.getByText('Local time', { exact: true })).toBeVisible();

  picker.removeAttribute('label-hidden');
  await expect.poll(() => getComputedStyle(label).clipPath).toBe('none');
});
