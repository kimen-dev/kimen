// @native:ki-time-slot-picker
// @spec:220-ki-time-slot-picker
import { expect, it, jest } from '@jest/globals';
import { KiForm } from '@kimen/react-native/ki-form';
import type { KiNativeFormController } from '@kimen/react-native/ki-form';
import { KiTimeSlotPicker } from '@kimen/react-native/ki-time-slot-picker';
import { tokens as form } from '@kimen/react-native/theme/onmars/ki-form';
import { tokens as picker } from '@kimen/react-native/theme/onmars/ki-time-slot-picker';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { createRef } from 'react';
import { Platform } from 'react-native';
import { dataView, renderData } from './data-support.js';
import { announce, state, styles } from './support.js';

const groups = [picker, form];
const start = '2026-12-01T10:00:00+01:00';
const slots = [
  { start, available: true },
  { start: '2026-12-01T11:00:00+01:00', available: false },
  { start: '2026-12-01T12:00:00+01:00', available: true },
];

it('S1 S7 shows the range and reports the original start on confirmation', async () => {
  const change = jest.fn();
  const confirm = jest.fn();
  await renderData(
    <KiTimeSlotPicker
      slots={slots}
      locale="en-GB"
      timeZone="Europe/Madrid"
      onKiChange={change}
      onKiConfirm={confirm}
    />,
    groups,
  );
  await fireEvent.press(screen.getByRole('button', { name: /10:00.*1 December 2026/ }));
  expect(screen.getByText(/10:00.*10:30.*Europe\/Madrid/)).toBeOnTheScreen();
  expect(change.mock.calls).toEqual([[{ value: start }]]);
  await fireEvent.press(screen.getByRole('button', { name: 'Confirm' }));
  expect(confirm.mock.calls).toEqual([[{ value: start }]]);
});

it('S2 S3 preserves chronological traversal and exposes the unavailable slot without making it focusable', async () => {
  const rendered = jest.fn();
  await renderData(
    <KiTimeSlotPicker
      slots={slots}
      locale="en-GB"
      timeZone="Europe/Madrid"
      onKiChange={rendered}
    />,
    groups,
  );
  const group = screen.getByLabelText('Times on Tuesday, 1 December 2026');
  const [first, booked, last] = within(group).getAllByRole('button');
  if (!first || !booked || !last) throw new Error('Expected three accessible slots.');
  expect(first.props.focusable).toBe(true);
  expect(state(booked).disabled).toBe(true);
  expect(booked.props.focusable).toBe(false);
  expect(last.props.focusable).toBe(true);
  await fireEvent(last, 'focus');
  await fireEvent(booked, 'accessibilityTap');
  expect(rendered).not.toHaveBeenCalled();
});

it('S4 submits the unchanged ISO start through KiForm', async () => {
  const controller = createRef<KiNativeFormController>();
  const onKiSubmit = jest.fn();
  await renderData(
    <KiForm formRef={controller} onKiSubmit={onKiSubmit}>
      <KiTimeSlotPicker name="appointment" slots={slots} value={start} />
    </KiForm>,
    groups,
  );
  await act(() => controller.current?.submit());
  expect(onKiSubmit).toHaveBeenLastCalledWith({ values: { appointment: start } });
});

it('S5 uses the generated grid gap in RTL', async () => {
  await renderData(<KiTimeSlotPicker slots={slots} locale="en-GB" />, groups, {
    tokens: { 'ki-time-slot-picker-gap': 22 },
  });
  expect(styles(screen.getByLabelText(/Times on/)).gap).toBe(22);
});

it('S6 regroups across midnight on the same instance and supports the zone selector', async () => {
  const late = [{ start: '2026-12-01T23:30:00Z', available: true }];
  const change = jest.fn();
  const view = (zone: string) =>
    dataView(
      <KiTimeSlotPicker
        locale="en-GB"
        timeZone={zone}
        timeZones="UTC,Europe/Madrid"
        slots={late}
        onKiChange={change}
      />,
      groups,
    );
  const mounted = await render(view('UTC'));
  expect(screen.getByLabelText(/^Times on.*1 December 2026/)).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Europe/Madrid' }));
  expect(screen.getByLabelText(/^Times on.*2 December 2026/)).toBeOnTheScreen();
  await mounted.rerender(view('Europe/Madrid'));
  expect(screen.getByRole('button', { name: /00:30.*2 December/ })).toBeOnTheScreen();
  expect(change).not.toHaveBeenCalled();
});

it('S1 announces that no appointments remain through the summary announcement', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const spoken = announce();
  const view = (available: boolean) =>
    dataView(
      <KiTimeSlotPicker
        slots={[{ start, available }]}
        value={start}
        locale="en-GB"
        timeZone="Europe/Madrid"
        emptyLabel="No appointments left"
      />,
      groups,
    );
  const mounted = await render(view(true));
  expect(spoken).toHaveBeenLastCalledWith(expect.stringContaining('Europe/Madrid'), {
    queue: true,
  });
  spoken.mockClear();
  await mounted.rerender(view(false));
  expect(screen.getByText('No appointments left')).toBeOnTheScreen();
  expect(spoken.mock.calls).toEqual([['No appointments left', { queue: true }]]);
  await mounted.rerender(view(false));
  expect(spoken).toHaveBeenCalledTimes(1);
});

it('S8 lets users browse a fully booked day without changing the selected value', async () => {
  const onKiChange = jest.fn();
  await renderData(
    <KiTimeSlotPicker
      slots={[...slots, { start: '2026-12-02T12:45:00+01:00', available: false }]}
      locale="en-GB"
      timeZone="Europe/Madrid"
      onKiChange={onKiChange}
    />,
    groups,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Wednesday, 2 December 2026' }));
  expect(screen.getByRole('button', { name: /12:45.*2 December/ })).toBeDisabled();
  expect(onKiChange).not.toHaveBeenCalled();
});
