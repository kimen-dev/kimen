// @native:ki-calendar
// @spec:234-ki-calendar
import { afterEach, expect, it, jest } from '@jest/globals';
import { KiCalendar } from '@kimen/react-native/ki-calendar';
import { tokens as calendar } from '@kimen/react-native/theme/onmars/ki-calendar';
import { fireEvent, screen, within } from '@testing-library/react-native';
import { Dimensions, I18nManager } from 'react-native';
import { dataView, renderData } from './data-support.js';
import { first, hosts, state, styles, paintContrast, paintOpacity } from './support.js';
import { themeGroups, themeProfiles, themeSelector } from './theme-support.js';

const groups = [calendar];
const date = '2026-11-18';
const eventData = [
  { id: 'release', title: 'Release review', start: '2026-11-18T14:30' },
  { id: 'support', title: 'Support', start: '2026-11-18T15:00' },
  { id: 'planning', title: 'Planning', start: '2026-11-18T16:00' },
];

afterEach(() => {
  jest.useRealTimers();
});

it('S1 emits a distinct exclusive interval after the commit and follows silent host changes', async () => {
  const range = jest.fn(({ start }: { start: string; end: string }) => {
    if (start === '2026-12-01') {
      expect(screen.getByRole('header', { name: 'December 2026' })).toBeOnTheScreen();
    }
  });
  const view = await renderData(
    <KiCalendar date={date} locale="en-US" onKiRangeChange={range} />,
    groups,
  );
  expect(range).toHaveBeenLastCalledWith({ start: '2026-11-01', end: '2026-12-01' });
  await fireEvent.press(screen.getByRole('button', { name: 'Next period' }));
  expect(screen.getByRole('header', { name: 'December 2026' })).toBeOnTheScreen();
  expect(range).toHaveBeenLastCalledWith({ start: '2026-12-01', end: '2027-01-01' });
  await view.rerender(
    dataView(<KiCalendar date="2027-02-14" locale="en-US" onKiRangeChange={range} />, groups),
  );
  expect(screen.getByRole('header', { name: 'February 2027' })).toBeOnTheScreen();
  expect(range.mock.calls).toHaveLength(3);
  expect(range).toHaveBeenLastCalledWith({ start: '2027-02-01', end: '2027-03-01' });
});

it('S2 uses the locale weekday order and exposes separately named day actions in RTL', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await renderData(<KiCalendar date={date} view="week" locale="es-ES" />, groups);
  const grid = first(hosts('View').filter(({ props }) => props.accessibilityRole === 'grid'));
  const [header, days] = grid.queryAll((node) => node.props.role === 'row');
  if (!header || !days || !header.parent) throw new Error('Expected the scrollable week grid');
  expect(days.parent).toBe(header.parent);
  expect(styles(header.parent).direction).toBe('rtl');
  expect(styles(header).flexDirection).toBe('row');
  expect(styles(days).flexDirection).toBe('row');
  const week = header.queryAll((node) => node.props.role === 'columnheader');
  expect(week.map(({ props }) => props.accessibilityLabel)).toEqual([
    'lunes',
    'martes',
    'miércoles',
    'jueves',
    'viernes',
    'sábado',
    'domingo',
  ]);
  const actions = within(days).getAllByRole('button');
  expect(actions).toHaveLength(7);
  expect(actions[2]).toBe(screen.getByRole('button', { name: '18 de noviembre de 2026' }));
  expect(actions[2]).toHaveProp('accessibilityState', expect.objectContaining({ selected: true }));
});

it('S3 S4 S9 names events with local times and opens overflow inline in traversal order', async () => {
  const activated = jest.fn();
  await renderData(
    <KiCalendar date={date} locale="es-ES" events={eventData} onKiEventActivate={activated} />,
    groups,
  );
  expect(
    screen.getByRole('button', { name: '14:30 Release review, 18 de noviembre de 2026' }),
  ).toBeOnTheScreen();
  const overflow = () => screen.getByRole('button', { name: '+1 more' });
  expect(
    screen.queryByRole('button', { name: 'Planning, 16:00, 18 de noviembre de 2026' }),
  ).toBeNull();
  await fireEvent.press(overflow());
  expect(state(overflow()).expanded).toBe(true);
  const actions = screen.getAllByRole('button');
  expect(actions.indexOf(overflow())).toBeLessThan(
    actions.indexOf(
      screen.getByRole('button', { name: 'Planning, 16:00, 18 de noviembre de 2026' }),
    ),
  );
  await fireEvent.press(
    screen.getByRole('button', { name: 'Planning, 16:00, 18 de noviembre de 2026' }),
  );
  expect(activated.mock.calls).toEqual([[{ id: 'planning' }]]);
  expect(state(overflow()).expanded).toBe(false);
});

it('S5 S6 paints today with tokens and narrows a mounted week to one day at scaled text', async () => {
  jest.useFakeTimers({ now: new Date(2026, 10, 19, 12) });
  const size = Dimensions.get('window');
  jest.spyOn(Dimensions, 'get').mockReturnValue({ ...size, fontScale: 2 });
  const range = jest.fn();
  await renderData(
    <KiCalendar date={date} view="week" locale="en-US" onKiRangeChange={range} />,
    groups,
    {
      scheme: 'dark',
      tokens: { 'ki-calendar-today-bg': '#6688bb' },
    },
  );
  const today = screen.getByRole('button', { name: 'November 19, 2026, Today' });
  expect(styles(today)).toMatchObject({ backgroundColor: '#6688bb', minHeight: 44 });
  await fireEvent.press(screen.getByRole('button', { name: 'Day' }));
  expect(screen.queryByRole('button', { name: 'November 19, 2026, Today' })).toBeNull();
  expect(range).toHaveBeenLastCalledWith({ start: date, end: '2026-11-19' });
});

it('S7 S8 preserves exclusive ends and names overnight continuations from each calendar', async () => {
  const events = [
    { id: 'release', title: 'Release review', start: '2026-11-17T22:00', end: '2026-11-18T00:00' },
    {
      id: 'eng',
      title: 'On call',
      start: '2026-11-17T22:00',
      end: '2026-11-18T02:00',
      calendar: 'Engineering',
    },
    {
      id: 'ops',
      title: 'On call',
      start: '2026-11-17T22:00',
      end: '2026-11-18T02:00',
      calendar: 'Operations',
    },
  ];
  await renderData(<KiCalendar date={date} view="day" locale="es-ES" events={events} />, groups);
  expect(screen.queryByRole('button', { name: /Release review/u })).toBeNull();
  expect(
    screen.getByRole('button', {
      name: 'On call, Continues until 2:00, Engineering, 18 de noviembre de 2026',
    }),
  ).toBeOnTheScreen();
  expect(
    screen.getByRole('button', {
      name: 'On call, Continues until 2:00, Operations, 18 de noviembre de 2026',
    }),
  ).toBeOnTheScreen();
});

it('S6 applies an explicit default view after local navigation from an omitted view', async () => {
  const view = await renderData(<KiCalendar date={date} locale="en-US" />, groups);
  await fireEvent.press(screen.getByRole('button', { name: 'Week' }));
  expect(state(screen.getByRole('button', { name: 'Week' })).selected).toBe(true);
  await view.rerender(dataView(<KiCalendar date={date} view="month" locale="en-US" />, groups));
  expect(state(screen.getByRole('button', { name: 'Month' })).selected).toBe(true);
});

it('S7 keeps an event off the next day when that local day begins at 01:00', async () => {
  // São Paulo skipped midnight at this instant in 2018. Model the local clock boundary.
  const transition = Date.parse('2018-11-04T03:00:00Z');
  jest.spyOn(Date.prototype, 'getTimezoneOffset').mockImplementation(function (this: Date) {
    return this.getTime() < transition ? 180 : 120;
  });
  const events = [
    {
      id: 'release',
      title: 'Release',
      start: '2018-11-03T23:00:00-03:00',
      end: '2018-11-04T01:00:00-02:00',
    },
  ];
  const view = await renderData(
    <KiCalendar date="2018-11-03" view="day" events={events} />,
    groups,
  );
  expect(screen.getByRole('button', { name: /Release/u })).toBeOnTheScreen();
  await view.rerender(
    dataView(<KiCalendar date="2018-11-04" view="day" events={events} />, groups),
  );
  expect(screen.queryByRole('button', { name: /Release/u })).toBeNull();
});

it('S10 shows one compact localized line with the complete spoken name', async () => {
  await renderData(
    <KiCalendar
      date={date}
      locale="es-ES"
      events={[{ ...first(eventData), calendar: 'Engineering' }]}
    />,
    groups,
  );
  expect(
    screen.getByRole('button', {
      name: '14:30 Release review, Engineering, 18 de noviembre de 2026',
    }),
  ).toBeOnTheScreen();
  const line = screen.getByText('14:30 Release review');
  expect(line.props).toMatchObject({ numberOfLines: 1, ellipsizeMode: 'tail' });
});

it('S10 shows the title alone in a month narrower than 12rem a column', async () => {
  await renderData(
    <KiCalendar
      date={date}
      locale="es-ES"
      events={[{ ...first(eventData), calendar: 'Engineering' }]}
    />,
    groups,
  );
  const grid = first(hosts('View').filter(({ props }) => props.accessibilityRole === 'grid'));
  await fireEvent(grid, 'layout', { nativeEvent: { layout: { width: 7 * 150 } } });
  expect(screen.getByText('Release review').props).toMatchObject({ numberOfLines: 1 });
  expect(screen.queryByText('14:30 Release review')).toBeNull();
  expect(
    screen.getByRole('button', {
      name: '14:30 Release review, Engineering, 18 de noviembre de 2026',
    }),
  ).toBeOnTheScreen();
  await fireEvent(grid, 'layout', { nativeEvent: { layout: { width: 7 * 200 } } });
  expect(screen.getByText('14:30 Release review')).toBeOnTheScreen();
});

it('S15 shows dots and a compact count in a narrow month with complete accessible names', async () => {
  await renderData(<KiCalendar date={date} locale="en-GB" events={eventData} />, groups);
  const grid = first(hosts('View').filter(({ props }) => props.accessibilityRole === 'grid'));
  await fireEvent(grid, 'layout', { nativeEvent: { layout: { width: 320 } } });
  expect(screen.queryByText('14:30 Release review')).toBeNull();
  expect(screen.getByRole('button', { name: /14:30 Release review/ })).toBeOnTheScreen();
  const more = screen.getByRole('button', { name: '+1 more' });
  expect(within(more).getByText('1')).toBeOnTheScreen();
  await fireEvent.press(more);
  expect(screen.getByRole('button', { name: /Planning, 16:00/ })).toBeOnTheScreen();
});

it('S2 S15 keeps weekday headings, blank slots and busy days on the same column tracks', async () => {
  await renderData(<KiCalendar date={date} locale="en-GB" events={eventData} />, groups);
  const grid = first(hosts('View').filter(({ props }) => props.accessibilityRole === 'grid'));
  await fireEvent(grid, 'layout', { nativeEvent: { layout: { width: 320 } } });
  const rows = hosts('View').filter(({ props }) => props.role === 'row');
  const widths = rows.flatMap((row) =>
    row.children.filter((child) => typeof child !== 'string').map((child) => styles(child).width),
  );
  expect(new Set(widths).size).toBe(1);
  expect(widths[0]).toBeGreaterThanOrEqual(44);
  expect(styles(first(rows)).borderTopWidth).toBeUndefined();
  const secondWeek = first(rows.slice(2));
  expect(styles(secondWeek).borderTopWidth).toBe(1);
  expect(
    styles(first(secondWeek.children.filter((child) => typeof child !== 'string'))).borderWidth,
  ).toBeUndefined();
});

it.each(themeProfiles)(
  'S2 S5 styles the aligned grid and toolbar in $name $scheme contrast=$increasedContrast',
  async ({ name, scheme, increasedContrast }) => {
    const select = themeSelector(name);
    await renderData(
      <KiCalendar testID="calendar" date={date} locale="en-GB" events={eventData} />,
      themeGroups(name, 'ki-calendar'),
      { theme: (input) => select({ ...input, increasedContrast }), scheme },
    );
    const frame = styles(screen.getByTestId('calendar'));
    const ratio = paintContrast(frame.borderColor, frame.backgroundColor);
    expect(frame.borderWidth).toBe(1);
    if (increasedContrast) expect(ratio).toBeGreaterThanOrEqual(3);
    else expect(ratio).toBeLessThan(3);
    const header = screen.getByRole('header');
    const weekday = screen.getByRole('columnheader', { name: 'Monday' });
    expect(Number(styles(header).fontSize)).toBeGreaterThan(Number(styles(weekday).fontSize));
    const previous = screen.getByRole('button', { name: 'Previous period' });
    expect(previous.queryAll((node) => node.type.startsWith('RNSVGPath'))).toHaveLength(1);
    expect(
      paintOpacity(styles(first(previous.queryAll((node) => node.type === 'View'))).borderColor),
    ).toBe(0);
    expect(styles(screen.getByLabelText('View')).backgroundColor).toBeDefined();
  },
);

it('[234 S16] heads the week view with the range of its days', async () => {
  await renderData(<KiCalendar date={date} view="week" locale="en-US" />, groups);
  const title = String(screen.getByRole('header', { name: /2026/ }).props.children);
  expect(title.replace(/\s/gu, '')).toBe('November15–21,2026');
});
