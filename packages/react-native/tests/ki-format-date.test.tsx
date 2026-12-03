// @native:ki-format-date
// @spec:093-ki-format
import { expect, it, jest } from '@jest/globals';
import { KiFormatDate } from '@kimen/react-native/ki-format-date';
import { screen } from '@testing-library/react-native';
import { I18nManager, Text } from 'react-native';
import { dataView, renderData } from './data-support.js';
import { styles } from './support.js';

it('S1 S9 preserves a Spanish calendar date in another time zone', async () => {
  await renderData(
    <KiFormatDate date="2026-11-19" dateStyle="long" locale="es-es" timeZone="Pacific/Honolulu" />,
  );
  expect(screen.getByText('19 de noviembre de 2026')).toBeOnTheScreen();
});

it('S2 formats a timestamp in the requested language and time zone', async () => {
  await renderData(
    <KiFormatDate
      date="2026-11-19T23:41:00Z"
      dateStyle="long"
      timeStyle="short"
      timeZone="Europe/Madrid"
      locale="es-ES"
    />,
  );
  expect(screen.getByText(/20 de noviembre de 2026.*0?0:41/u)).toBeOnTheScreen();
});

it('S7 omits impossible dates and invalid time zones on mounted updates', async () => {
  const view = await renderData(<KiFormatDate date="2026-11-19" locale="en-US" />);
  expect(screen.getByText('Nov 19, 2026')).toBeOnTheScreen();
  await view.rerender(dataView(<KiFormatDate date="2026-11-31" />));
  expect(screen.queryByText(/Nov/u)).toBeNull();
  await view.rerender(dataView(<KiFormatDate date="2026-11-19T00:00:00Z" timeZone="invalid" />));
  expect(screen.queryByText(/Nov/u)).toBeNull();
});

it('S8 S11 stays inline in RTL styled text with normal font scaling', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await renderData(
    <Text>
      <KiFormatDate date="2026-11-19" locale="en-US" />
    </Text>,
  );
  const date = screen.getByText('Nov 19, 2026');
  expect(styles(date)).toMatchObject({ writingDirection: 'rtl' });
  expect(date.props.focusable).toBeUndefined();
  expect(date.props.allowFontScaling).not.toBe(false);
});
