// @spec:234-ki-calendar
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { defineAllComponents } from '../../../browser-tests/all-components';
import { expectAccessible } from '../../../browser-tests/axe';
import { liveDemoMarkup } from '../../../browser-tests/doc-example-markdown';
import { paintedPixels } from '../../../browser-tests/painted-pixels';
import { expectFocused } from '../../../browser-tests/release-focus';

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

it.each(['month', 'week', 'day'].flatMap((view) => ['ltr', 'rtl'].map((dir) => ({ view, dir }))))(
  'clips filled $dir $view cells inside all four grid corners',
  async ({ view, dir }) => {
    const element = calendar(`view="${view}" dir="${dir}"`);
    const gridLocator = page.getByRole('grid');
    await expect.element(gridLocator).toBeVisible();
    const grid = gridLocator.element() as HTMLElement;
    element.style.setProperty('--ki-calendar-bg', 'rgb(0, 255, 0)');
    const rows = [...grid.querySelectorAll('[role="row"]')];
    for (const row of [rows[0], rows.at(-1)]) {
      for (const cell of row?.children ?? []) {
        (cell as HTMLElement).style.setProperty('background', 'rgb(255, 0, 255)', 'important');
      }
    }
    const pixel = await paintedPixels(grid);
    const { width, height } = grid.getBoundingClientRect();
    const inset = Number.parseFloat(getComputedStyle(grid).borderBlockStartWidth) + 1;
    for (const [y, blockSign] of [
      [0, 1],
      [height, -1],
    ] as const) {
      for (const [x, inlineSign] of [
        [0, 1],
        [width, -1],
      ] as const) {
        const sample = (offset: number) => pixel(x + inlineSign * offset, y + blockSign * offset);
        expect(sample(inset + 8)).toEqual([255, 0, 255, 255]);
        expect(sample(inset)).not.toEqual([255, 0, 255, 255]);
      }
    }
  },
);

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
  const current = page.getByRole('gridcell', { name: /^18 de noviembre de 2026\b/u });
  await expect.element(current).toBeVisible();
  (current.element() as HTMLElement).focus();
  await userEvent.keyboard('[ArrowRight]');
  await expectFocused(page.getByRole('gridcell', { name: /^19 de noviembre de 2026\b/u }));
  expect(page.getByRole('columnheader').all()[0]?.element().getAttribute('aria-label')).toBe(
    'lunes',
  );
});

it.each(['absent', 'getWeekInfo', 'weekInfo'] as const)(
  'S2 resolves subdivision aliases and ignores invalid overrides with week info %s',
  async (api) => {
    const descriptor = Object.getOwnPropertyDescriptor(Intl, 'Locale');
    class LocaleWithMethod {
      getWeekInfo() {
        return { firstDay: 1 };
      }
    }
    class LocaleWithGetter {
      get weekInfo() {
        return { firstDay: 1 };
      }
    }
    if (api === 'absent') Reflect.deleteProperty(Intl, 'Locale');
    else {
      Object.defineProperty(Intl, 'Locale', {
        ...descriptor,
        value: api === 'getWeekInfo' ? LocaleWithMethod : LocaleWithGetter,
      });
    }
    const canonicalize = vi
      .spyOn(Intl, 'getCanonicalLocales')
      .mockImplementation((tag) => [String(tag)]);
    const supported = vi
      .spyOn(Intl.DateTimeFormat, 'supportedLocalesOf')
      .mockImplementation((tag) => [String(tag)]);
    try {
      const element = calendar('view="week"');
      const heading = page.getByRole('columnheader').first();
      await expect.element(heading).toHaveAccessibleName('Monday');
      for (const locale of [
        'en-GB-u-rg-cn71',
        'en-US-u-rg-gbfoo',
        'en-US-u-rg-419zzzz',
        'en-u-sd-gbfoo',
      ]) {
        element.setAttribute('locale', 'en-GB');
        await expect.element(heading).toHaveAccessibleName('Monday');
        element.setAttribute('locale', locale);
        await expect.element(heading).toHaveAccessibleName('Sunday');
      }
    } finally {
      canonicalize.mockRestore();
      supported.mockRestore();
      if (descriptor) Object.defineProperty(Intl, 'Locale', descriptor);
      else Reflect.deleteProperty(Intl, 'Locale');
    }
  },
);

it('S3: an event button exposes its title and time', async () => {
  calendar();
  await expect
    .element(page.getByRole('button', { name: '14:30 Release review, 18 November 2026' }))
    .toBeVisible();
  await expectAccessible(fixture);
});

it('S4: overflow offers event activation', async () => {
  const element = calendar();
  const activated = vi.fn<(event: Event) => void>();
  element.addEventListener('ki-event-activate', activated);
  await page.getByRole('button', { name: '+1 more' }).click();
  await page.getByRole('button', { name: 'Retro, 16:00, 18 November 2026' }).click();
  expect((activated.mock.lastCall?.[0] as CustomEvent<unknown> | undefined)?.detail).toEqual({
    id: 'retro',
  });
});

it('S9: the grid has one Tab stop and its action mode reaches overflow by keyboard', async () => {
  const element = calendar();
  fixture.insertAdjacentHTML('beforeend', '<input aria-label="After calendar">');
  const cell = page.getByRole('gridcell', { name: /^18 November 2026\b/u });
  await expect.element(cell).toBeVisible();
  (cell.element() as HTMLElement).focus();
  await userEvent.keyboard('[Tab]');
  await expectFocused(page.getByRole('textbox', { name: 'After calendar' }));
  await userEvent.keyboard('[ShiftLeft>][Tab][/ShiftLeft]');
  await expectFocused(cell);

  const activated = vi.fn<(event: Event) => void>();
  element.addEventListener('ki-event-activate', activated);
  const review = page.getByRole('button', {
    name: '14:30 Release review, 18 November 2026',
  });
  const more = page.getByRole('button', { name: '+1 more' });
  const retro = page.getByRole('button', { name: 'Retro, 16:00, 18 November 2026' });
  await userEvent.keyboard('{F2}');
  await expectFocused(review);
  await userEvent.keyboard('[ArrowDown][ArrowDown]');
  await expectFocused(more);
  await userEvent.keyboard('[Enter]');
  await expectFocused(retro);
  await userEvent.keyboard('[Escape]');
  await expectFocused(cell);

  await userEvent.keyboard('[Enter][ArrowDown][ArrowDown][Enter]');
  await expectFocused(retro);
  await userEvent.keyboard('[Enter]');
  expect((activated.mock.lastCall?.[0] as CustomEvent<unknown>).detail).toEqual({ id: 'retro' });
  await expectFocused(more);
  await userEvent.keyboard('[Escape]');
  await expectFocused(cell);
});

it('S9: a redrawn action moves into overflow and falls back to its day if removed', async () => {
  const element = calendar() as HTMLKiCalendarElement;
  element.view = 'week';
  element.events = ['Planning', 'Review', 'Reminder', 'Release'].map((title) => ({
    id: title,
    title,
    start: '2026-11-18',
  }));
  const cell = page.getByRole('gridcell', { name: /^18 November 2026\b/u });
  const release = cell.getByRole('button', { name: /Release/u });
  await expect.element(release).toBeVisible();
  (cell.element() as HTMLElement).focus();
  await userEvent.keyboard('{F2}{ArrowDown}{ArrowDown}{ArrowDown}');
  await expectFocused(release);

  element.view = 'month';
  await expectFocused(release);

  element.events = element.events.filter(({ id }) => id !== 'Release');
  await expect.element(release).not.toBeInTheDocument();
  await expectFocused(cell);
});

it('S8: a timed continuation exposes local timing and a distinct calendar name, including in overflow', async () => {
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
  const first = page.getByRole('gridcell', { name: /^17 November 2026\b/u });
  const continued = page.getByRole('gridcell', { name: /^18 November 2026\b/u });
  await expect
    .element(first.getByRole('button', { name: '23:00 On call, Engineering, 17 November 2026' }))
    .toBeVisible();
  for (const team of ['Engineering', 'Operations']) {
    const action = continued.getByRole('button', {
      name: `Continues until 02:00 On call, ${team}, 18 November 2026`,
    });
    await expect.element(action).toBeVisible();
    await expect.element(action).toMatchTextContent('Continues until 02:00');
  }
  await continued.getByRole('button', { name: '+1 more' }).click();
  const overflow = page.getByRole('button', {
    name: 'On call, Continues until 02:00, Security, 18 November 2026',
  });
  await expect.element(overflow).toBeVisible();
  await expect.element(overflow).toMatchTextContent('Continues until 02:00');
  await expect.element(overflow).toMatchTextContent('Security');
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
  await page.getByRole('radio', { name: 'Day' }).click();
  await expect.element(page.getByRole('gridcell', { name: /^18 November 2026\b/u })).toBeVisible();
  await expect.element(page.getByRole('gridcell')).toHaveLength(1);
});

it.each(['month', 'week', 'day'] as const)(
  'S10: %s shows the event with its complete accessible name',
  async (view) => {
    const element = calendar(`view="${view}"`) as HTMLKiCalendarElement;
    const title = 'Release review with the distributed engineering team';
    element.style.inlineSize = view === 'month' ? '720px' : '320px';
    element.events = [{ id: 'release', title, start: '2026-11-18T14:30', calendar: 'Engineering' }];
    const visible = view === 'month' ? `14:30 ${title}` : `${title}, 14:30, Engineering`;
    const details = view === 'month' ? ', Engineering' : '';
    const name = `${visible}${details}, 18 November 2026`;
    const action = page.getByRole('button', { name, exact: true });
    await expect.element(action).toBeVisible();
    if (view === 'month') {
      // A 720px month has cells narrower than 12rem: the title stands alone.
      await expect.element(action).toHaveTextContent(`14:30 ${title}`);
      const time = action.element().querySelector('.time');
      expect(time?.textContent).toBe('14:30');
      expect(time?.checkVisibility()).toBe(false);
      element.style.inlineSize = '1800px';
      await expect.poll(() => time?.checkVisibility()).toBe(true);
      element.style.inlineSize = '720px';
      await expect.poll(() => time?.checkVisibility()).toBe(false);
      const label = action.element().querySelector('span:last-child');
      if (!(label instanceof HTMLElement)) throw new Error('Missing event label');
      const style = getComputedStyle(label);
      expect(style.whiteSpace).toBe('nowrap');
      expect(style.textOverflow).toBe('ellipsis');
      expect(style.overflowWrap).toBe('normal');
      expect(label.clientWidth).toBeLessThan(label.scrollWidth);
    } else {
      await expect.element(action).toHaveTextContent(visible);
    }
  },
);

it('S15 shows dots and a compact count at 320px with complete accessible names', async () => {
  const element = calendar('style="inline-size: 320px"');
  const event = page.getByRole('button', { name: /14:30 Release review/ });
  await expect.element(event).toBeVisible();
  expect(event.element().querySelector('.dot')?.checkVisibility()).toBe(true);
  expect(event.element().querySelector('.compact-label')?.checkVisibility()).toBe(false);
  const more = page.getByRole('button', { name: '+1 more' });
  await expect.element(more).toBeVisible();
  expect(more.element().querySelector('.more-count')?.checkVisibility()).toBe(true);
  await more.click();
  await expect.element(page.getByRole('button', { name: /Retro.*16:00/ })).toBeVisible();
  element.style.inlineSize = '1000px';
  await expect
    .poll(() => event.element().querySelector('.compact-label')?.checkVisibility())
    .toBe(true);
});

it('documents the extra details available in week, day and month overflow', async () => {
  const docs =
    Object.values(
      import.meta.glob<string>('./docs/site.mdx', {
        eager: true,
        import: 'default',
        query: '?raw',
      }),
    )[0] ?? '';
  expect(docs).toMatch(
    /Week and Day views and the Month overflow list show.*time and calendar name/u,
  );
  expect(docs).toMatch(/Month cells show.*hide the time.*accessible name includes both/u);
  const [demo] = liveDemoMarkup(docs);
  fixture.style.inlineSize = '1000px';
  try {
    fixture.innerHTML = demo ?? '';
    const action = page.getByRole('button', { name: /14:30 Design review, Design,/u });
    await expect.element(action).toBeVisible();
    expect((action.element() as HTMLElement).innerText.trim()).toBe('Design review');
  } finally {
    fixture.style.removeProperty('inline-size');
  }
});

it.each([
  ['en-GB', '16–22 November 2026'],
  ['es-ES', '16–22 de noviembre de 2026'],
])('S16: in %s the week view is headed by its days', async (locale, title) => {
  const element = calendar('view="week"');
  element.setAttribute('locale', locale);
  await expect
    // ICU versions space the dash differently.
    .poll(() => element.shadowRoot?.querySelector('h2')?.textContent.replace(/\s/gu, ''))
    .toBe(title.replace(/\s/gu, ''));
});

it.each(['ltr', 'rtl'])('S17: a 350px %s week lists its days one under another', async (dir) => {
  const element = calendar(`view="week" dir="${dir}" style="inline-size: 350px"`);
  const cells = () => [...(element.shadowRoot?.querySelectorAll('.cell') ?? [])];
  await expect.poll(() => cells().length).toBe(7);
  const boxes = cells().map((cell) => cell.getBoundingClientRect());
  expect(new Set(boxes.map((box) => Math.round(box.left))).size).toBe(1);
  expect(boxes[0]?.width).toBeGreaterThan(250);
  expect(element.shadowRoot?.querySelector('.weekday')?.checkVisibility()).toBe(true);
  const scroll = element.shadowRoot?.querySelector('.scroll');
  expect(scroll?.scrollWidth).toBeLessThanOrEqual(scroll?.clientWidth ?? 0);
  await expectAccessible(fixture);

  const focused = () => element.shadowRoot?.activeElement?.getAttribute('data-date');
  element.shadowRoot?.querySelector<HTMLElement>('[data-date="2026-11-18"]')?.focus();
  await userEvent.keyboard('{ArrowDown}');
  await expect.poll(focused).toBe('2026-11-19');
  await userEvent.keyboard('{ArrowUp}');
  await expect.poll(focused).toBe('2026-11-18');

  element.style.inlineSize = '900px';
  await expect
    .poll(() => element.shadowRoot?.querySelector('.weekday')?.checkVisibility())
    .toBe(false);
});

it('S18: the period arrows share a line at every width that wraps the controls', async () => {
  const element = calendar('view="week"');
  element.setAttribute('locale', 'es');
  element.setAttribute('date', '2026-12-30');
  const arrows = () => [...(element.shadowRoot?.querySelectorAll('.toolbar ki-icon-button') ?? [])];
  await expect.poll(() => arrows().length).toBe(2);
  for (let width = 300; width <= 620; width += 10) {
    element.style.inlineSize = `${String(width)}px`;
    const [previous, next] = arrows().map((arrow) => arrow.getBoundingClientRect());
    expect(previous?.width, `${String(width)}px`).toBeGreaterThan(0);
    expect(next?.top, `${String(width)}px`).toBe(previous?.top);
  }
});
