// @spec:234-ki-calendar
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { defineAllComponents } from '../../../browser-tests/all-components';
import { expectAccessible } from '../../../browser-tests/axe';

const fixture = document.createElement('main');
const styles = document.createElement('style');

beforeAll(() => {
  defineAllComponents();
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

function calendar(attributes = '') {
  fixture.innerHTML = `<ki-calendar locale="en-GB" date="2026-11-18" ${attributes}>
    <ki-calendar-event id="review" heading="Release review" start="2026-11-18T14:30"></ki-calendar-event>
    <ki-calendar-event id="deploy" heading="Deploy" start="2026-11-18T15:00"></ki-calendar-event>
    <ki-calendar-event id="retro" heading="Retro" start="2026-11-18T16:00"></ki-calendar-event>
  </ki-calendar>`;
  return fixture.firstElementChild as HTMLElement;
}

it('S1: Next requests the next visible month', async () => {
  const element = calendar();
  const requested = vi.fn<(event: Event) => void>();
  element.addEventListener('ki-range-change', requested);
  await page.getByRole('button', { name: 'Next period' }).click();
  await expect.element(page.getByRole('grid', { name: 'December 2026' })).toBeVisible();
  expect((requested.mock.lastCall?.[0] as CustomEvent<unknown> | undefined)?.detail).toEqual({
    start: '2026-12-01',
    end: '2027-01-01',
  });
});

it('S2: the locale supplies week order and arrows move the day focus', async () => {
  const element = calendar('view="week"');
  element.setAttribute('locale', 'es-ES');
  const current = page.getByRole('gridcell', { name: '18 de noviembre de 2026' });
  await expect.element(current).toBeVisible();
  (current.element() as HTMLElement).focus();
  await userEvent.keyboard('[ArrowRight]');
  await expect
    .element(page.getByRole('gridcell', { name: '19 de noviembre de 2026' }))
    .toHaveFocus();
  expect(page.getByRole('columnheader').all()[0]?.element().getAttribute('aria-label')).toBe(
    'lunes',
  );
});

it('S3: an event button exposes its title and time', async () => {
  calendar();
  await expect.element(page.getByRole('button', { name: 'Release review, 14:30' })).toBeVisible();
  await expectAccessible(fixture);
});

it('S4: overflow offers event activation', async () => {
  const element = calendar();
  const activated = vi.fn<(event: Event) => void>();
  element.addEventListener('ki-event-activate', activated);
  await page.getByRole('button', { name: '+1 more' }).click();
  await page.getByRole('button', { name: 'Retro, 16:00' }).click();
  expect((activated.mock.lastCall?.[0] as CustomEvent<unknown> | undefined)?.detail).toEqual({
    id: 'retro',
  });
});

it('S9: the grid has one Tab stop and its action mode reaches overflow by keyboard', async () => {
  const element = calendar();
  fixture.insertAdjacentHTML('beforeend', '<input aria-label="After calendar">');
  const cell = page.getByRole('gridcell', { name: '18 November 2026' });
  await expect.element(cell).toBeVisible();
  (cell.element() as HTMLElement).focus();
  await userEvent.keyboard('[Tab]');
  await expect.element(page.getByRole('textbox', { name: 'After calendar' })).toHaveFocus();
  await userEvent.keyboard('[ShiftLeft>][Tab][/ShiftLeft]');
  await expect.element(cell).toHaveFocus();

  const activated = vi.fn<(event: Event) => void>();
  element.addEventListener('ki-event-activate', activated);
  const review = page.getByRole('button', { name: 'Release review, 14:30' });
  const more = page.getByRole('button', { name: '+1 more' });
  const retro = page.getByRole('button', { name: 'Retro, 16:00' });
  await userEvent.keyboard('[F2]');
  await expect.element(review).toHaveFocus();
  await userEvent.keyboard('[ArrowDown][ArrowDown]');
  await expect.element(more).toHaveFocus();
  await userEvent.keyboard('[Enter]');
  await expect.element(retro).toHaveFocus();
  await userEvent.keyboard('[Escape]');
  await expect.element(cell).toHaveFocus();

  await userEvent.keyboard('[Enter][ArrowDown][ArrowDown][Enter]');
  await expect.element(retro).toHaveFocus();
  await userEvent.keyboard('[Enter]');
  expect((activated.mock.lastCall?.[0] as CustomEvent<unknown>).detail).toEqual({ id: 'retro' });
  await expect.element(more).toHaveFocus();
  await userEvent.keyboard('[Escape]');
  await expect.element(cell).toHaveFocus();
});

it('S8: a timed continuation shows local timing and a distinct calendar name, including in overflow', async () => {
  const element = calendar() as HTMLKiCalendarElement;
  element.events = [
    {
      id: 'a',
      title: 'On call',
      start: '2026-11-17T23:00',
      end: '2026-11-18T02:00',
      calendar: 'Engineering',
    },
    {
      id: 'b',
      title: 'On call',
      start: '2026-11-17T23:00',
      end: '2026-11-18T02:00',
      calendar: 'Operations',
    },
    {
      id: 'c',
      title: 'On call',
      start: '2026-11-17T23:00',
      end: '2026-11-18T02:00',
      calendar: 'Security',
    },
  ];
  const first = page.getByRole('gridcell', { name: '17 November 2026' });
  const continued = page.getByRole('gridcell', { name: '18 November 2026' });
  await expect
    .element(first.getByRole('button', { name: 'On call, 23:00, Engineering' }))
    .toBeVisible();
  for (const team of ['Engineering', 'Operations']) {
    const action = continued.getByRole('button', {
      name: `On call, Continues until 02:00, ${team}`,
    });
    await expect.element(action).toBeVisible();
    await expect.element(action).toHaveTextContent(team);
    await expect.element(action).toHaveTextContent('Continues until 02:00');
  }
  await continued.getByRole('button', { name: '+1 more' }).click();
  const overflow = page.getByRole('button', { name: 'On call, Continues until 02:00, Security' });
  await expect.element(overflow).toBeVisible();
  await expect.element(overflow).toHaveTextContent('Continues until 02:00');
  await expect.element(overflow).toHaveTextContent('Security');
});

it('S5: the current day follows its component token', async () => {
  const element = calendar();
  element.style.setProperty('--ki-calendar-today-bg', 'rgb(225, 228, 230)');
  await page.getByRole('button', { name: 'Today' }).click();
  const current = () => element.shadowRoot?.querySelector('[aria-current="date"] [part="day"]');
  await expect.poll(current).toBeTruthy();
  const day = current();
  if (!day) throw new Error('Missing current date');
  expect(getComputedStyle(day).backgroundColor).toBe('rgb(225, 228, 230)');
});

it('S6: day view shows only the focused date', async () => {
  calendar('view="week"');
  await page.getByText('Day', { exact: true }).click();
  await expect.element(page.getByRole('gridcell', { name: '18 November 2026' })).toBeVisible();
  expect(page.getByRole('gridcell').all()).toHaveLength(1);
});
