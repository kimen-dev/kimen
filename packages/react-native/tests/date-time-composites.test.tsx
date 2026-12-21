import { themeGroups } from './theme-support.js';
// @spec:289-react-native-date-time-composites
import { expect, it, jest } from '@jest/globals';
import { KiDatePicker } from '@kimen/react-native/ki-date-picker';
import { KiTimeInput } from '@kimen/react-native/ki-time-input';
import { KiTimeSlotPicker } from '@kimen/react-native/ki-time-slot-picker';
import { tokens as date } from '@kimen/react-native/theme/onmars/ki-date-picker';
import { tokens as input } from '@kimen/react-native/theme/onmars/ki-input';
import { tokens as time } from '@kimen/react-native/theme/onmars/ki-time-input';
import { tokens as slots } from '@kimen/react-native/theme/onmars/ki-time-slot-picker';
import { fireEvent, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { renderData } from './data-support.js';
import { modal, modalContainer } from './overlay-support.js';

it('S1 Android Back discards an unconfirmed date', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const change = jest.fn();
  await renderData(
    <KiDatePicker
      label="Departure"
      locale="en-GB"
      confirm
      value="2026-11-12"
      onKiChange={change}
    />,
    [date, input],
  );
  await fireEvent.press(screen.getByRole('button', { name: /Change date/ }));
  await fireEvent.press(screen.getByRole('button', { name: /^20 November 2026/ }));
  await fireEvent(modal(), 'requestClose');
  expect(screen.queryByRole('button', { name: 'Apply' })).toBeNull();
  expect(screen.getByLabelText('Departure')).toHaveDisplayValue('12/11/2026');
  expect(change).not.toHaveBeenCalled();
});

it('S2 iOS Accessibility Escape preserves an unfinished but parseable edit through modal blur', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const change = jest.fn();
  await renderData(
    <KiTimeInput label="Time" lang="en-GB" min="09:00" max="10:00" onKiChange={change} />,
    [time, input],
  );
  const editor = () => screen.getByLabelText('Time');
  await fireEvent.changeText(editor(), '09:17');
  await fireEvent.press(screen.getByRole('button', { name: 'Choose time' }));
  await fireEvent(editor(), 'blur');
  await fireEvent(modalContainer(), 'accessibilityEscape');
  expect(editor()).toHaveDisplayValue('09:17');
  expect(change).not.toHaveBeenCalled();
  await fireEvent(editor(), 'blur');
  expect(change.mock.calls).toEqual([[{ value: '09:17' }]]);
});

it('S3 exposes an Android slot as its own target and reports one change for a simulated press', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const change = jest.fn();
  const start = '2026-12-01T10:00:00+01:00';
  await renderData(
    <KiTimeSlotPicker
      locale="en-GB"
      timeZone="Europe/Madrid"
      onKiChange={change}
      slots={[
        { start, available: true },
        { start: '2026-12-01T11:00:00+01:00', available: false },
      ]}
    />,
    [slots, ...themeGroups('onmars', 'ki-select', 'ki-segmented-control')],
  );
  const choice = screen.getByRole('button', { name: '10:00, Tuesday, 1 December 2026' });
  expect(choice.props.accessibilityLabel).toBe('10:00, Tuesday, 1 December 2026');
  const booked = screen.getByLabelText('11:00, Tuesday, 1 December 2026');
  expect(booked.props).toMatchObject({
    focusable: false,
    accessible: false,
    screenReaderFocusable: true,
  });
  await fireEvent.press(choice);
  expect(change.mock.calls).toEqual([[{ value: start }]]);
  expect(
    screen.getByRole('button', { name: '10:00, Tuesday, 1 December 2026', selected: true }),
  ).toBeOnTheScreen();
});
