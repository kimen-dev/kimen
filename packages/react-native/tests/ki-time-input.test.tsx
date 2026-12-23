// @native:ki-time-input
// @spec:108-ki-time-input
import { expect, it, jest } from '@jest/globals';
import { KiForm, KiFormFieldset } from '@kimen/react-native/ki-form';
import type { KiNativeFormController, KiNativeFormEntry } from '@kimen/react-native/ki-form';
import { KiTimeInput } from '@kimen/react-native/ki-time-input';
import { tokens as form } from '@kimen/react-native/theme/onmars/ki-form';
import { tokens as input } from '@kimen/react-native/theme/onmars/ki-input';
import { tokens as time } from '@kimen/react-native/theme/onmars/ki-time-input';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { createRef, forwardRef, useImperativeHandle, useLayoutEffect } from 'react';
import { AccessibilityInfo, Platform, View } from 'react-native';
import type { ScrollViewProps } from 'react-native';
import { dataView, renderData } from './data-support.js';
import { measurePanel, modal, modalContainer } from './overlay-support.js';
import { state, styles } from './support.js';

const groups = [input, time, form];
const editor = () => screen.getByLabelText('Start time');
const picker = () => screen.getByRole('button', { name: 'Choose time' });
const suggestion = (name: string) =>
  screen.getByRole('option', { name: new RegExp(`^0?${name.replace(/^0/u, '')}$`) });

it('S1 commits precise localized minutes and keeps the modal closed', async () => {
  const change = jest.fn();
  await renderData(<KiTimeInput label="Start time" lang="en-US" onKiChange={change} />, groups);
  await fireEvent.changeText(editor(), '9:17 AM');
  await fireEvent(editor(), 'blur');
  expect(change.mock.calls).toEqual([[{ value: '09:17' }]]);
  expect(state(picker()).expanded).toBe(false);
});

it('S1 masks a compact 24-hour entry and commits the same precise minutes', async () => {
  const change = jest.fn();
  await renderData(
    <KiTimeInput label="Start time" lang="en-GB" onKiChange={change} start={<>UTC {2}</>} />,
    groups,
  );
  expect(screen.getByText('UTC')).toBeOnTheScreen();
  expect(screen.getByText('2')).toBeOnTheScreen();
  await fireEvent.changeText(editor(), '2117');
  expect(editor()).toHaveDisplayValue('21:17');
  await fireEvent(editor(), 'blur');
  expect(change.mock.calls).toEqual([[{ value: '21:17' }]]);
});

it('S15 commits a shorthand time as the canonical value and shows it in Spanish', async () => {
  const change = jest.fn();
  await renderData(<KiTimeInput label="Start time" lang="es-ES" onKiChange={change} />, groups);
  await fireEvent.changeText(editor(), '930');
  await fireEvent(editor(), 'blur');
  expect(change.mock.calls).toEqual([[{ value: '09:30' }]]);
  expect(editor()).toHaveDisplayValue('9:30');
});

it('S2 shows the configured error instead of help after blur', async () => {
  await renderData(
    <KiTimeInput
      label="Start time"
      min="08:00"
      max="18:00"
      timeZone="Europe/Madrid"
      errorText="Choose office hours"
    />,
    groups,
  );
  expect(screen.getByText('Europe/Madrid')).toBeOnTheScreen();
  await fireEvent.changeText(editor(), '20:00');
  await fireEvent(editor(), 'blur');
  expect(screen.getByText('Choose office hours')).toBeOnTheScreen();
  expect(screen.queryByText('Europe/Madrid')).toBeNull();
});

it('S3 S13 sends input then both completion callbacks exactly once on activation', async () => {
  const events: unknown[] = [];
  await renderData(
    <KiTimeInput
      label="Start time"
      lang="en-GB"
      min="09:00"
      max="10:00"
      onInput={(detail) => events.push(['input', detail])}
      onChange={(detail) => {
        expect(screen.queryByRole('option')).toBeNull();
        events.push(['change', detail]);
      }}
      onKiChange={(detail) => events.push(['ki-change', detail])}
    />,
    groups,
  );
  await fireEvent.press(picker());
  const slot = suggestion('09:30');
  await fireEvent(slot, 'focus');
  expect(events).toHaveLength(0);
  await fireEvent(slot, 'accessibilityTap');
  expect(events).toEqual([
    ['input', { value: '09:30' }],
    ['change', { value: '09:30' }],
    ['ki-change', { value: '09:30' }],
  ]);
});

it('S4 preserves the edit and returns screen-reader focus to the opener after iOS dismissal', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const native = jest.requireActual<{ findNodeHandle: unknown }>('react-native');
  jest
    .spyOn(native, 'findNodeHandle', 'get')
    .mockReturnValue(({ props }: { props: { accessibilityLabel?: string } }) =>
      props.accessibilityLabel === 'Choose time' ? 101 : 102,
    );
  const focus = jest
    .spyOn(AccessibilityInfo, 'setAccessibilityFocus')
    .mockImplementation(() => undefined)
    .mockClear();
  const change = jest.fn();
  await renderData(<KiTimeInput label="Start time" onKiChange={change} />, groups);
  await fireEvent.changeText(editor(), '09:');
  await fireEvent.press(picker());
  const finish = modal().props.onDismiss as () => void;
  await fireEvent(modalContainer(), 'accessibilityEscape');
  expect(editor()).toHaveDisplayValue('09:');
  expect(change).not.toHaveBeenCalled();
  expect(focus).not.toHaveBeenCalled();
  await act(finish);
  expect(focus.mock.calls).toEqual([[101]]);
});

it('S5 scrolls the active late-day slot into view before requesting screen-reader focus', async () => {
  const scrollTo = jest.fn();
  const content = {};
  const ScrollViewDouble = forwardRef<
    { scrollTo: typeof scrollTo; getInnerViewRef: () => object },
    ScrollViewProps
  >(function ScrollViewDouble(props, ref) {
    useImperativeHandle(ref, () => ({ getInnerViewRef: () => content, scrollTo }));
    return <View {...props} />;
  });
  const native = jest.requireActual<{ ScrollView: unknown; findNodeHandle: unknown }>(
    'react-native',
  );
  jest.spyOn(native, 'ScrollView', 'get').mockReturnValue(ScrollViewDouble);
  jest
    .spyOn(native, 'findNodeHandle', 'get')
    .mockReturnValue(({ props }: { props: { accessibilityState?: { selected?: boolean } } }) =>
      props.accessibilityState?.selected ? 101 : 102,
    );
  measurePanel(0, 1496, 250, 44);
  const focus = jest
    .spyOn(AccessibilityInfo, 'setAccessibilityFocus')
    .mockImplementation(() => {
      expect(scrollTo.mock.calls).toEqual([[{ y: 1496, animated: false }]]);
    })
    .mockClear();
  await renderData(<KiTimeInput label="Start time" lang="en-GB" value="17:00" />, groups);
  await fireEvent.press(picker());
  expect(state(suggestion('17:00')).selected).toBe(true);
  await fireEvent(modal(), 'show');
  expect(focus.mock.calls).toEqual([[101]]);
});

it('S5 S8 tracks a new host value silently and paints the selected slot', async () => {
  const change = jest.fn();
  const view = (value: string) =>
    dataView(
      <KiTimeInput
        label="Start time"
        lang="en-GB"
        value={value}
        min="09:00"
        max="10:00"
        onKiChange={change}
      />,
      groups,
      {
        scheme: 'dark',
        tokens: { 'ki-time-input-selected-bg': '#523456', 'ki-time-input-selected-fg': '#eeeefa' },
      },
    );
  const mounted = await render(view('09:00'));
  await fireEvent.press(picker());
  expect(modalContainer().props.accessibilityLabel).toBe('Suggested times');
  expect(state(suggestion('09:00')).selected).toBe(true);
  await mounted.rerender(view('09:30'));
  expect(state(suggestion('09:30')).selected).toBe(true);
  expect(styles(suggestion('09:30')).backgroundColor).toBe('#523456');
  expect(styles(within(suggestion('09:30')).getByText(/^0?9:30$/u)).color).toBe('#eeeefa');
  expect(change).not.toHaveBeenCalled();
});

it('S6 S7 registers canonical time and resets the same mounted field', async () => {
  const controller = createRef<KiNativeFormController>();
  const onKiSubmit = jest.fn();
  await renderData(
    <KiForm formRef={controller} onKiSubmit={onKiSubmit}>
      <KiTimeInput name="start" label="Start time" lang="en-US" />
    </KiForm>,
    groups,
  );
  await fireEvent.changeText(editor(), '9:30 AM');
  await fireEvent(editor(), 'blur');
  await act(() => controller.current?.submit());
  expect(onKiSubmit).toHaveBeenLastCalledWith({ values: { start: '09:30' } });
  await act(() => controller.current?.reset());
  expect(editor()).toHaveDisplayValue('');
  await expect(controller.current?.getFormData()).resolves.toEqual([['start', '']]);
});

it('keeps a cleared required time empty and blocks submission after blur', async () => {
  const controller = createRef<KiNativeFormController>();
  const onInput = jest.fn();
  const onChange = jest.fn();
  const onKiChange = jest.fn();
  await renderData(
    <KiForm formRef={controller}>
      <KiTimeInput
        name="start"
        label="Start time"
        value="09:30"
        required
        onInput={onInput}
        onChange={onChange}
        onKiChange={onKiChange}
      />
    </KiForm>,
    groups,
  );
  await fireEvent.changeText(editor(), '');
  await fireEvent(editor(), 'blur');
  await act(async () => {
    await expect(controller.current?.validate(false)).resolves.toBe(false);
  });
  expect(editor()).toHaveDisplayValue('');
  expect(screen.getByText('Enter a valid time within the allowed range.')).toBeOnTheScreen();
  expect(onInput).not.toHaveBeenCalled();
  expect(onChange).not.toHaveBeenCalled();
  expect(onKiChange).not.toHaveBeenCalled();
});

it('withdraws the server error when the user chooses the saved time', async () => {
  const controller = createRef<KiNativeFormController>();
  const onKiSubmit = jest.fn();
  const onInput = jest.fn();
  const onChange = jest.fn();
  const onKiChange = jest.fn();
  await renderData(
    <KiForm formRef={controller} onKiSubmit={onKiSubmit}>
      <KiTimeInput
        name="start"
        label="Start time"
        value="09:30"
        lang="en-GB"
        min="09:00"
        max="10:00"
        customError="Retry this time"
        onInput={onInput}
        onChange={onChange}
        onKiChange={onKiChange}
      />
    </KiForm>,
    groups,
  );
  expect(screen.getByText('Retry this time')).toBeOnTheScreen();
  await fireEvent.press(picker());
  await fireEvent.press(suggestion('09:30'));
  await act(() => controller.current?.submit());
  expect(onKiSubmit).toHaveBeenLastCalledWith({ values: { start: '09:30' } });
  expect(screen.queryByText('Retry this time')).toBeNull();
  expect(onInput).not.toHaveBeenCalled();
  expect(onChange).not.toHaveBeenCalled();
  expect(onKiChange).not.toHaveBeenCalled();
});

it('publishes the new time before a descendant layout effect reads the form', async () => {
  const controller = createRef<KiNativeFormController>();
  const observed: Promise<readonly KiNativeFormEntry[]>[] = [];
  function ReadTime({ value }: { value: string }) {
    useLayoutEffect(() => {
      if (value === '17:00' && controller.current) observed.push(controller.current.getFormData());
    }, [value]);
    return null;
  }
  const view = (value: string) =>
    dataView(
      <KiForm formRef={controller}>
        <KiTimeInput
          name="start"
          label="Start time"
          value={value}
          start={<ReadTime value={value} />}
        />
      </KiForm>,
      groups,
    );
  const mounted = await render(view('09:30'));
  const api = controller.current;
  await mounted.rerender(view('17:00'));
  expect(controller.current).toBe(api);
  expect(await Promise.all(observed)).toEqual([[['start', '17:00']]]);
});

it('registers a newly mounted time before its start slot reads the form', async () => {
  const controller = createRef<KiNativeFormController>();
  const observed: Promise<readonly KiNativeFormEntry[]>[] = [];
  function ReadTimes() {
    useLayoutEffect(() => {
      if (controller.current) observed.push(controller.current.getFormData());
    }, []);
    return null;
  }
  const view = (showEnd: boolean) =>
    dataView(
      <KiForm formRef={controller}>
        <KiTimeInput name="start" label="Start time" value="09:30" />
        {showEnd && <KiTimeInput name="end" label="End time" value="17:00" start={<ReadTimes />} />}
      </KiForm>,
      groups,
    );
  const mounted = await render(view(false));
  const api = controller.current;
  await mounted.rerender(view(true));
  expect(controller.current).toBe(api);
  expect(await Promise.all(observed)).toEqual([
    [
      ['start', '09:30'],
      ['end', '17:00'],
    ],
  ]);
});

it('S2 reveals validation again only after a new invalid blur', async () => {
  const view = () =>
    dataView(<KiTimeInput label="Start time" errorText="Check the time" />, groups);
  const mounted = await render(view());
  await fireEvent.changeText(editor(), '09:30');
  await fireEvent(editor(), 'blur');
  await fireEvent(editor(), 'focus');
  await fireEvent.changeText(editor(), '09:');
  expect(screen.queryByText('Check the time')).toBeNull();
  await fireEvent(editor(), 'blur');
  expect(screen.getByText('Check the time')).toBeOnTheScreen();
  await mounted.rerender(view());
  expect(screen.getByText('Check the time')).toBeOnTheScreen();
  await fireEvent.changeText(editor(), '09:30');
  expect(screen.queryByText('Check the time')).toBeNull();
  await fireEvent.changeText(editor(), '09:');
  expect(screen.queryByText('Check the time')).toBeNull();
});

it('S5 lets exposed option text supply the name and falls back for an empty close action', async () => {
  await renderData(
    <KiTimeInput label="Start time" lang="en-GB" min="09:30" max="09:30" closeLabel="" />,
    groups,
  );
  await fireEvent.press(picker());
  expect(suggestion('09:30').props.accessibilityLabel).toBeUndefined();
  expect(screen.getByRole('button', { name: 'Close' }).props.accessibilityLabel).toBe('Close');
});

it('S14 hides the label from view and keeps it as the field name', async () => {
  await renderData(<KiTimeInput label="Start time" labelHidden lang="en-US" />, groups);
  expect(screen.queryByText('Start time')).toBeNull();
  expect(editor()).toBeOnTheScreen();
});

it('S3 S6 S13 disables typing and picking within a disabled fieldset', async () => {
  const change = jest.fn();
  const controller = createRef<KiNativeFormController>();
  const submit = jest.fn();
  const example = (disabled: boolean) =>
    dataView(
      <KiForm formRef={controller} onKiSubmit={submit}>
        <KiFormFieldset disabled={disabled}>
          <KiTimeInput name="time" label="Start time" value="09:30" onKiChange={change} />
        </KiFormFieldset>
      </KiForm>,
      groups,
    );
  const view = await render(example(false));
  await fireEvent.press(picker());
  expect(screen.getAllByRole('option').length).toBeGreaterThan(0);
  await view.rerender(example(true));
  expect(screen.queryByRole('option')).toBeNull();
  expect(editor()).toHaveProp('editable', false);
  expect(picker()).toBeDisabled();
  await fireEvent.changeText(editor(), '10:00');
  await fireEvent(editor(), 'blur');
  await fireEvent.press(picker());
  expect(change).not.toHaveBeenCalled();
  await act(() => controller.current?.submit());
  expect(submit).toHaveBeenLastCalledWith({ values: {} });
});

it('S2 announces that an empty required time is required before validation', async () => {
  await renderData(<KiTimeInput label="Start time" required />, groups);
  expect(editor().props.accessibilityHint).toContain('Required');
  expect(screen.queryByText('Enter a valid time within the allowed range.')).toBeNull();
});
