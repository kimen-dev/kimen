// @native:ki-calendar-event
// @spec:234-ki-calendar
import { expect, it, jest } from '@jest/globals';
import { KiCalendar } from '@kimen/react-native/ki-calendar';
import { KiCalendarEvent } from '@kimen/react-native/ki-calendar-event';
import { tokens as calendar } from '@kimen/react-native/theme/onmars/ki-calendar';
import { fireEvent, screen } from '@testing-library/react-native';
import { dataView, renderData } from './data-support.js';
import { Dimensions } from 'react-native';
import { themeGroups, themeProfiles, themeSelector } from './theme-support.js';
import { first, hosts, state, styles, paintOpacity } from './support.js';

const date = '2026-11-18';
const event = (
  <KiCalendarEvent eventId="release" heading="Release review" start="2026-11-18T14:30" />
);
const groups = [calendar];

it('S3 resolves authored declarations, with an explicit empty event array taking precedence', async () => {
  const view = await renderData(
    <KiCalendar date={date} view="day" locale="es-ES">
      {event}
    </KiCalendar>,
    groups,
  );
  expect(
    screen.getByRole('button', { name: 'Release review, 14:30, 18 de noviembre de 2026' }),
  ).toBeOnTheScreen();
  await view.rerender(
    dataView(
      <KiCalendar date={date} view="day" locale="es-ES" events={[]}>
        {event}
      </KiCalendar>,
      groups,
    ),
  );
  expect(
    screen.queryByRole('button', { name: 'Release review, 14:30, 18 de noviembre de 2026' }),
  ).toBeNull();
  await view.rerender(
    dataView(
      <KiCalendar date={date} view="day" locale="es-ES">
        {event}
      </KiCalendar>,
      groups,
    ),
  );
  expect(
    screen.getByRole('button', { name: 'Release review, 14:30, 18 de noviembre de 2026' }),
  ).toBeOnTheScreen();
});

it('S4 S9 keeps the declared overflow event reachable and passes its ID on activation', async () => {
  const activate = jest.fn();
  await renderData(
    <KiCalendar date={date} locale="es-ES" onKiEventActivate={activate}>
      {event}
      <KiCalendarEvent eventId="support" heading="Support" start="2026-11-18T15:00" />
      <KiCalendarEvent eventId="planning" heading="Planning" start="2026-11-18T16:00" />
    </KiCalendar>,
    groups,
  );
  const more = screen.getByRole('button', { name: '+1 more' });
  await fireEvent(more, 'accessibilityTap');
  expect(state(more).expanded).toBe(true);
  await fireEvent(
    screen.getByRole('button', { name: 'Planning, 16:00, 18 de noviembre de 2026' }),
    'accessibilityTap',
  );
  expect(activate.mock.calls).toEqual([[{ id: 'planning' }]]);
});

it('S7 S8 uses the shared exclusive interval and exposes an authored continuation', async () => {
  await renderData(
    <KiCalendar date={date} view="day" locale="es-ES">
      <KiCalendarEvent eventId="closed" heading="Closed" start="2026-11-17" end="2026-11-18" />
      <KiCalendarEvent
        eventId="night"
        heading="On call"
        start="2026-11-17T18:00"
        end="2026-11-18T02:00"
        calendar="Operations"
      />
    </KiCalendar>,
    groups,
  );
  expect(screen.queryByRole('button', { name: /Closed/u })).toBeNull();
  expect(
    screen.getByRole('button', {
      name: 'On call, Continues until 2:00, Operations, 18 de noviembre de 2026',
    }),
  ).toBeOnTheScreen();
});

it('S10 renders a declared month event as compact text with its localized date in the spoken name', async () => {
  await renderData(
    <KiCalendar date={date} locale="es-ES">
      <KiCalendarEvent
        eventId="release"
        heading="Release review"
        start="2026-11-18T14:30"
        calendar="Engineering"
      />
    </KiCalendar>,
    groups,
  );
  expect(
    screen.getByRole('button', {
      name: '14:30 Release review, Engineering, 18 de noviembre de 2026',
    }),
  ).toBeOnTheScreen();
  expect(screen.getByText('14:30 Release review').props.numberOfLines).toBe(1);
});

it('S15 retains the accessible event name when the narrow month displays only a mark', async () => {
  await renderData(
    <KiCalendar date={date} locale="en-GB">
      {event}
    </KiCalendar>,
    groups,
  );
  const grid = first(hosts('View').filter(({ props }) => props.accessibilityRole === 'grid'));
  await fireEvent(grid, 'layout', { nativeEvent: { layout: { width: 320 } } });
  expect(screen.queryByText('14:30 Release review')).toBeNull();
  expect(screen.getByRole('button', { name: /14:30 Release review/ })).toBeOnTheScreen();
});

it.each(themeProfiles)(
  'S3 bounds and wraps the borderless day actions at large text in $name $scheme contrast=$increasedContrast',
  async ({ name, scheme, increasedContrast }) => {
    const size = Dimensions.get('window');
    jest.spyOn(Dimensions, 'get').mockReturnValue({ ...size, fontScale: 2 });
    const select = themeSelector(name);
    await renderData(
      <KiCalendar date={date} view="day" locale="en-GB">
        {event}
      </KiCalendar>,
      themeGroups(name, 'ki-calendar'),
      { theme: (input) => select({ ...input, increasedContrast }), scheme },
    );
    const grid = first(hosts('View').filter(({ props }) => props.accessibilityRole === 'grid'));
    await fireEvent(grid, 'layout', { nativeEvent: { layout: { width: 280 } } });
    const day = first(hosts('View').filter(({ props }) => props.role === 'cell'));
    expect(styles(day).width).toBeLessThanOrEqual(280);
    const action = screen.getByRole('button', { name: /Release review/u });
    expect(styles(action).alignSelf).toBe('stretch');
    expect(styles(action).minHeight).toBeGreaterThanOrEqual(44);
    const paint = first(action.queryAll((node) => node.type.startsWith('View')));
    expect(paintOpacity(styles(paint).borderColor)).toBe(0);
    expect(screen.getByText(/Release review, 14:30/u).props.numberOfLines).toBeUndefined();
  },
);
