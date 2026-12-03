// @native:ki-date-picker
// @spec:124-ki-date-picker
import { expect, it, jest } from '@jest/globals';
import { KiDatePicker } from '@kimen/react-native/ki-date-picker';
import { KiForm } from '@kimen/react-native/ki-form';
import type { KiNativeFormController } from '@kimen/react-native/ki-form';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as calendar } from '@kimen/react-native/theme/onmars/ki-calendar';
import { tokens as date } from '@kimen/react-native/theme/onmars/ki-date-picker';
import { tokens as form } from '@kimen/react-native/theme/onmars/ki-form';
import { tokens as input } from '@kimen/react-native/theme/onmars/ki-input';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createRef } from 'react';
import { AccessibilityInfo, Dimensions, I18nManager, Platform } from 'react-native';
import { dataView, renderData } from './data-support.js';
import { modal, modalContainer } from './overlay-support.js';
import { first, hosts, state, styles } from './support.js';

const groups = [calendar, date, form, input];
const november = { locale: 'en-GB', min: '2026-11-01', max: '2026-11-30' };
const editor = () => screen.getByLabelText('Departure');
const trigger = () => screen.getByRole('button', { name: /^(Choose date|Change date,)/ });
const day = (number: number) =>
  screen.getByRole('button', { name: new RegExp(`^${String(number)} November 2026`) });

it('S1 S8 activates a date once and closes after an accessibility tap', async () => {
  const change = jest.fn();
  const input = jest.fn();
  await renderData(
    <KiDatePicker label="Departure" {...november} onInput={input} onKiChange={change} />,
    groups,
  );
  await fireEvent.press(trigger());
  await fireEvent(day(20), 'accessibilityTap');
  expect(change.mock.calls).toEqual([[{ value: '2026-11-20' }]]);
  expect(input.mock.calls).toEqual(change.mock.calls);
  expect(state(trigger()).expanded).toBe(false);
  expect(editor()).toHaveDisplayValue('20/11/2026');
});

it('S2 waits for the second day before reporting the sorted range', async () => {
  const change = jest.fn();
  await renderData(
    <KiDatePicker label="Departure" mode="range" {...november} onKiChange={change} />,
    groups,
  );
  await fireEvent.press(trigger());
  await fireEvent.press(day(16));
  expect(change).not.toHaveBeenCalled();
  await fireEvent.press(day(12));
  expect(change.mock.calls).toEqual([[{ value: '2026-11-12/2026-11-16' }]]);
});

it('S3 S4 stages a complete range, cancels cleanly and applies a later draft', async () => {
  const change = jest.fn();
  await renderData(
    <KiDatePicker
      label="Departure"
      mode="range"
      confirm
      {...november}
      value="2026-11-12/2026-11-16"
      onKiChange={change}
    />,
    groups,
  );
  await fireEvent.press(trigger());
  await fireEvent.press(day(20));
  expect(state(screen.getByRole('button', { name: 'Apply' })).disabled).toBe(true);
  await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
  expect(change).not.toHaveBeenCalled();
  await fireEvent.press(trigger());
  await fireEvent.press(day(20));
  await fireEvent.press(day(22));
  await fireEvent.press(screen.getByRole('button', { name: 'Apply' }));
  expect(change.mock.calls).toEqual([[{ value: '2026-11-20/2026-11-22' }]]);
});

it('S5 accepts a localized typed date and silently follows a host update on the same field', async () => {
  const change = jest.fn();
  const view = (value: string) =>
    dataView(
      <KiDatePicker label="Departure" {...november} value={value} onKiChange={change} />,
      groups,
    );
  const mounted = await render(view(''));
  await fireEvent.changeText(editor(), '20/11/2026');
  await fireEvent(editor(), 'blur');
  expect(change.mock.calls).toEqual([[{ value: '2026-11-20' }]]);
  await fireEvent.press(trigger());
  await mounted.rerender(view('2026-11-16'));
  expect(state(day(16)).selected).toBe(true);
  expect(state(day(20)).selected).toBe(false);
  expect(change).toHaveBeenCalledTimes(1);
});

it('S6 S7 S10 S11 S16 S19 S20 S21 exposes only enabled days for platform traversal, in localized week order', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const change = jest.fn();
  await renderData(
    <KiDatePicker
      label="Departure"
      {...november}
      min="2026-11-12"
      value="2026-11-12"
      firstDayOfWeek={0}
      onKiChange={change}
    />,
    groups,
  );
  await fireEvent.press(trigger());
  expect(modalContainer().props.accessibilityLabel).toBe('Choose date');
  expect(
    first(hosts('Text').filter(({ props }) => props.role === 'columnheader')).props
      .accessibilityLabel,
  ).toBe('Sunday');
  expect(state(day(11)).disabled).toBe(true);
  expect(day(11).props.focusable).toBe(false);
  expect(state(day(12)).selected).toBe(true);
  expect(day(13).props.focusable).toBe(true);
  expect(styles(day(13))).toMatchObject({ minWidth: 44, minHeight: 44, direction: 'rtl' });
  await fireEvent(day(13), 'focus');
  expect(change).not.toHaveBeenCalled();
  for (const name of ['Previous month', 'Next month']) {
    const arrow = screen.getByRole('button', { name });
    expect(state(arrow).disabled).toBe(true);
    expect(arrow.props.focusable).toBe(false);
  }
  expect(screen.getByRole('header', { name: 'November 2026' })).toBeOnTheScreen();
});

it('S9 S10 puts screen-reader focus on the saved date and returns to the opener after dismissal', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const native = jest.requireActual<{ findNodeHandle: unknown }>('react-native');
  jest
    .spyOn(native, 'findNodeHandle', 'get')
    .mockReturnValue(({ props }: { props: { accessibilityLabel?: string } }) =>
      props.accessibilityLabel === '12 November 2026'
        ? 101
        : props.accessibilityLabel?.startsWith('Change date,')
          ? 102
          : 103,
    );
  const focus = jest
    .spyOn(AccessibilityInfo, 'setAccessibilityFocus')
    .mockImplementation(() => undefined)
    .mockClear();
  const change = jest.fn();
  await renderData(
    <KiDatePicker label="Departure" {...november} confirm value="2026-11-12" onKiChange={change} />,
    groups,
  );
  await fireEvent.press(trigger());
  const finish = modal().props.onDismiss as () => void;
  await fireEvent(modal(), 'show');
  expect(focus.mock.calls).toEqual([[101]]);
  await fireEvent.press(day(20));
  await fireEvent(modalContainer(), 'accessibilityEscape');
  expect(focus.mock.calls).toEqual([[101]]);
  await act(finish);
  expect(focus.mock.calls).toEqual([[101], [102]]);
  expect(state(trigger()).expanded).toBe(false);
  expect(editor()).toHaveDisplayValue('12/11/2026');
  expect(change).not.toHaveBeenCalled();
});

it('S10 focuses the first enabled day when there is no saved date', async () => {
  const native = jest.requireActual<{ findNodeHandle: unknown }>('react-native');
  jest
    .spyOn(native, 'findNodeHandle', 'get')
    .mockReturnValue(({ props }: { props: { accessibilityLabel?: string } }) =>
      props.accessibilityLabel?.startsWith('12 November 2026') ? 101 : 102,
    );
  const focus = jest
    .spyOn(AccessibilityInfo, 'setAccessibilityFocus')
    .mockImplementation(() => undefined)
    .mockClear();
  await renderData(<KiDatePicker label="Departure" {...november} min="2026-11-12" />, groups);
  await fireEvent.press(trigger());
  await fireEvent(modal(), 'show');
  expect(focus.mock.calls).toEqual([[101]]);
});

it('S12 S13 S14 submits one range, prevents invalid submission, and resets an uncontrolled date', async () => {
  const controller = createRef<KiNativeFormController>();
  const onKiSubmit = jest.fn();
  await renderData(
    <KiForm formRef={controller} onKiSubmit={onKiSubmit}>
      <KiDatePicker label="Departure" {...november} required name="departure" />
      <KiDatePicker
        label="Stay"
        {...november}
        mode="range"
        value="2026-11-12/2026-11-16"
        name="stay"
      />
    </KiForm>,
    groups,
  );
  await fireEvent.changeText(editor(), '31/02/2026');
  await act(() => controller.current?.submit());
  expect(onKiSubmit).not.toHaveBeenCalled();
  expect(screen.getByText('Enter a valid date within the allowed range.')).toBeOnTheScreen();
  await fireEvent.changeText(editor(), '20/11/2026');
  await fireEvent(editor(), 'blur');
  await act(() => controller.current?.submit());
  expect(onKiSubmit).toHaveBeenLastCalledWith({
    values: { departure: '2026-11-20', stay: '2026-11-12/2026-11-16' },
  });
  await act(() => controller.current?.reset());
  expect(editor()).toHaveDisplayValue('');
});

it('S15 S17 S18 S22 S23 S24 S25 S26 S27 uses native modal, scrolling and increased-contrast tokens', async () => {
  jest.useFakeTimers({ now: new Date(2026, 10, 12, 12) });
  const window = Dimensions.get('window');
  jest.spyOn(Dimensions, 'get').mockReturnValue({ ...window, height: 200, fontScale: 2 });
  await renderData(<KiDatePicker label="Departure" {...november} />, groups, {
    scheme: 'dark',
    theme: (settings) => selectNativeTheme({ ...settings, increasedContrast: true }),
    tokens: { 'ki-surface-raised': '#221144', 'ki-date-picker-nav-disabled-fg': '#778899' },
  });
  await fireEvent.press(trigger());
  expect(day(12).props.accessibilityLabel).toMatch(/Today/);
  expect(modalContainer()).toBeOnTheScreen();
  expect(
    screen.container.queryAll(({ type }) => type.includes('ScrollView')).length,
  ).toBeGreaterThan(0);
  expect(hosts('View').some((view) => styles(view).backgroundColor === '#221144')).toBe(true);
  expect(hosts('Text').some((view) => styles(view).color === '#778899')).toBe(true);
  jest.useRealTimers();
});

it('S10 S11 uses the device week for an unsupported locale and honors an explicit override', async () => {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, 'Locale');
  Reflect.deleteProperty(Intl, 'Locale');
  jest
    .spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions')
    .mockReturnValue(new Intl.DateTimeFormat('en-US').resolvedOptions());
  const firstHeading = () =>
    first(hosts('Text').filter(({ props }) => props.role === 'columnheader')).props
      .accessibilityLabel;
  const view = (firstDayOfWeek?: number) =>
    dataView(
      <KiDatePicker
        label="Departure"
        {...november}
        locale="zz-001"
        {...(firstDayOfWeek === undefined ? {} : { firstDayOfWeek })}
      />,
      groups,
    );
  try {
    const mounted = await render(view());
    await fireEvent.press(trigger());
    expect(firstHeading()).toBe('Sunday');
    await mounted.rerender(view(6));
    expect(firstHeading()).toBe('Saturday');
  } finally {
    if (descriptor) Object.defineProperty(Intl, 'Locale', descriptor);
  }
});
