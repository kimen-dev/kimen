// @native:ki-date-picker
// @spec:124-ki-date-picker
import { execFileSync } from 'node:child_process';
import { expect, it, jest } from '@jest/globals';
import { KiDatePicker } from '@kimen/react-native/ki-date-picker';
import { KiForm, KiFormFieldset } from '@kimen/react-native/ki-form';
import type { KiNativeFormController } from '@kimen/react-native/ki-form';
import { KimenThemeProvider } from '@kimen/react-native/theme';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as calendar } from '@kimen/react-native/theme/onmars/ki-calendar';
import { tokens as date } from '@kimen/react-native/theme/onmars/ki-date-picker';
import { tokens as form } from '@kimen/react-native/theme/onmars/ki-form';
import { tokens as input } from '@kimen/react-native/theme/onmars/ki-input';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { createRef, forwardRef, useImperativeHandle } from 'react';
import { AccessibilityInfo, Dimensions, I18nManager, Platform, View } from 'react-native';
import type { ScrollViewProps } from 'react-native';
import { renderAuthoredForm } from './authored-form-support.js';
import { formContrast } from '../src/form-contrast.js';
import { dataView, renderData } from './data-support.js';
import { modal, modalContainer } from './overlay-support.js';
import { announce, first, hosts, state, styles } from './support.js';
import { themeGroups, themeProfiles, themeSelector } from './theme-support.js';

const groups = [calendar, date, form, input];
const november = { locale: 'en-GB', min: '2026-11-01', max: '2026-11-30' };
const editor = () => screen.getByLabelText('Departure');
const trigger = () => screen.getByRole('button', { name: /^(Choose date|Change date,)/ });
const day = (number: number) => {
  const name = `${String(number)} November 2026`;
  return (
    screen.queryByRole('button', { name }) ?? screen.getByRole('button', { name: `${name}, Today` })
  );
};

type Host = ReturnType<typeof screen.getByText>;

function measurePanelBounds(
  probe: string,
  viewport: { width: number; height: number },
  center: Host,
  panel: Host,
  scroll: Host,
  cancel: Host,
  apply: Host,
) {
  // The fixture uses four output handles. Measure Apply as text and the
  // remaining text hosts as boxes using their rendered line heights.
  const handles = new Map([
    [panel, 'note'],
    [scroll, 'body'],
    [cancel, 'glyph'],
    [apply, 'text'],
  ]);
  const rows = [`-1 view 1 height "${String(viewport.height)}"`];
  function add(host: Host, parent: number) {
    const style = styles(host);
    const layout =
      host === scroll
        ? { flexGrow: 1, flexShrink: 1, overflow: 'scroll', ...style }
        : host.type === 'Text' && host !== apply
          ? { height: style.lineHeight, ...style }
          : style;
    const fields = Object.entries(layout).flatMap(([name, value]) =>
      typeof value === 'string' || typeof value === 'number'
        ? [`${name} ${JSON.stringify(String(value))}`]
        : [],
    );
    const index = rows.length;
    rows.push([parent, handles.get(host) ?? 'view', fields.length, ...fields].join(' '));
    if (host === apply) return;
    for (const child of host.children) {
      if (typeof child !== 'string') add(child, index);
    }
  }
  add(center, 0);

  const { fontSize, lineHeight } = styles(apply);
  const [dialog, list, close, action] = execFileSync(
    probe,
    ['Apply', viewport.width, Number(fontSize), Number(lineHeight)].map(String),
    { encoding: 'utf8', input: rows.join('\n') },
  )
    .trim()
    .split('\n')
    .map((row) => {
      const [left = NaN, top = NaN, right = NaN, bottom = NaN] = row.split(' ').map(Number);
      return { left, top, right, bottom };
    });
  if (!dialog || !list || !close || !action) throw new Error('Yoga must return all picker bounds');
  return { dialog, list, close, action };
}

const todayProfiles = themeProfiles.flatMap((profile) =>
  [
    { position: 'endpoint', start: 12, other: 16 },
    { position: 'interior', start: 10, other: 13 },
  ].map((range) => ({ ...profile, ...range })),
);

it('S1 S8 S30 activates a date once and closes after an accessibility tap', async () => {
  const change = jest.fn();
  const input = jest.fn();
  const nativeChange = jest.fn();
  await renderData(
    <KiDatePicker
      label="Departure"
      {...november}
      onInput={input}
      onChange={nativeChange}
      onKiChange={change}
    />,
    groups,
  );
  await fireEvent.press(trigger());
  await fireEvent(day(20), 'accessibilityTap');
  expect(change.mock.calls).toEqual([[{ value: '2026-11-20' }]]);
  expect(input.mock.calls).toEqual(change.mock.calls);
  expect(nativeChange.mock.calls).toEqual(change.mock.calls);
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
  expect(styles(within(day(11)).getByText('11')).textDecorationLine).toBe('line-through');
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

const narrowCalendar = {
  window: [248, 600],
  list: [24, 24, 200, 500, 200, 400],
  grid: [24, 124, 200, 340, 332, 340],
} as const;

it.each([
  {
    name: 'an Android window 200 dp tall',
    os: 'android',
    rtl: false,
    value: '2026-11-30',
    window: [360, 200],
    list: [24, 16, 312, 120, 312, 400],
    grid: [24, 116, 312, 280, 332, 280],
    cell: [72, 356],
    expected: { x: [28, 72], y: [60, 104] },
  },
  {
    ...narrowCalendar,
    name: 'a narrow iOS LTR grid',
    os: 'ios',
    rtl: false,
    value: '2026-11-29',
    cell: [312, 360],
    expected: { x: [156, 200], y: [336, 380] },
  },
  {
    ...narrowCalendar,
    name: 'the left edge of an iOS RTL grid',
    os: 'ios',
    rtl: true,
    value: '2026-11-29',
    cell: [24, 360],
    expected: { x: [0, 44], y: [336, 380] },
  },
  {
    name: 'a 238 dp iOS RTL grid with Tuesday 24 November saved',
    os: 'ios',
    rtl: true,
    value: '2026-11-24',
    window: [286, 600],
    list: [24, 24, 238, 500, 238, 400],
    grid: [24, 124, 238, 340, 332, 340],
    cell: [264, 360],
    expected: { x: [146, 190], y: [336, 380] },
  },
  {
    name: 'the original 200 dp iOS RTL grid with Sunday 29 November saved',
    os: 'ios',
    rtl: true,
    value: '2026-11-29',
    window: [248, 600],
    list: [24, 24, 200, 440, 200, 400],
    grid: [24, 80, 200, 440, 332, 340],
    cell: [24, 280],
    expected: { x: [0, 44], y: [256, 300] },
  },
] as const)(
  'S18 reveals the active day in $name before requesting accessibility focus',
  async (test) => {
    jest.replaceProperty(Platform, 'OS', test.os);
    jest.replaceProperty(I18nManager, 'isRTL', test.rtl);
    const [width, height] = test.window;
    jest.spyOn(Dimensions, 'get').mockReturnValue({
      width,
      height,
      scale: 1,
      fontScale: height === 200 ? 2 : 1,
    });
    const offset = { x: 0, y: 0 };
    const rtl = test.os === 'ios' && test.rtl;
    interface ScrollCommand {
      x?: number;
      y?: number;
      animated?: boolean;
    }
    const scrollTo = jest.fn(({ x = 0, y = 0 }: ScrollCommand, horizontal: boolean) => {
      if (horizontal) {
        const max = Math.max(0, test.grid[4] - test.grid[2]);
        const clamped = Math.max(0, Math.min(max, x));
        // Fabric clamps the command before applying the iOS RTL conversion.
        offset.x = rtl ? max - clamped : clamped;
      } else {
        const max = Math.max(0, test.list[5] - test.list[3]);
        offset.y = Math.max(0, Math.min(max, y));
      }
    });
    const native = jest.requireActual<{ ScrollView: unknown; findNodeHandle: unknown }>(
      'react-native',
    );
    const frame = (left: number, top: number, width: number, height: number) => ({
      left,
      top,
      measure: (callback: (x: number, y: number, w: number, h: number) => void) => {
        callback(left, top, width, height);
      },
    });
    const ScrollViewDouble = forwardRef<
      {
        getNativeScrollRef: () => ReturnType<typeof frame>;
        getInnerViewRef: () => ReturnType<typeof frame>;
        scrollTo: (options: ScrollCommand) => void;
      },
      ScrollViewProps
    >(function ScrollViewDouble(props, ref) {
      const horizontal = props.horizontal === true;
      const [left, top, width, height, contentWidth, contentHeight] = horizontal
        ? test.grid
        : test.list;
      useImperativeHandle(ref, () => ({
        scrollTo: (options) => {
          scrollTo(options, horizontal);
        },
        getNativeScrollRef: () => frame(left, top, width, height),
        getInnerViewRef: () => frame(left, top, contentWidth, contentHeight),
      }));
      return <View {...props} />;
    });
    jest.spyOn(native, 'ScrollView', 'get').mockReturnValue(ScrollViewDouble);
    const dayLabel = new Intl.DateTimeFormat('en-GB', {
      dateStyle: 'long',
      timeZone: 'UTC',
    }).format(new Date(test.value));
    jest
      .spyOn(native, 'findNodeHandle', 'get')
      .mockReturnValue(({ props }: { props: { accessibilityLabel?: string } }) =>
        props.accessibilityLabel?.startsWith(dayLabel) ? 101 : 102,
      );
    const viewMethods = (
      View as unknown as {
        prototype: {
          measureLayout: (
            ancestor: ReturnType<typeof frame>,
            callback: (x: number, y: number, width: number, height: number) => void,
          ) => void;
        };
      }
    ).prototype;
    jest.spyOn(viewMethods, 'measureLayout').mockImplementation(({ left, top }, callback) => {
      callback(test.cell[0] - left, test.cell[1] - top, 44, 44);
    });
    const focus = jest
      .spyOn(AccessibilityInfo, 'setAccessibilityFocus')
      .mockImplementation(() => {
        // UIKit mirrors both the scroll view and its content container.
        const shiftX = rtl ? test.grid[2] - test.grid[4] + offset.x : -offset.x;
        const x = test.cell[0] - test.grid[0] + shiftX;
        const y = test.cell[1] - test.list[1] - offset.y;
        expect({ x: [x, x + 44], y: [y, y + 44] }).toEqual(test.expected);
        expect(scrollTo.mock.calls.map(([command]) => command.animated)).toEqual([false, false]);
      })
      .mockClear();
    await renderData(
      <KiDatePicker label="Departure" {...november} firstDayOfWeek={1} value={test.value} />,
      groups,
    );
    await fireEvent.press(trigger());
    await fireEvent(modal(), 'show');
    expect(focus.mock.calls).toEqual([[101]]);
  },
);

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

it('S10 S17 S18 announces the month and paints today in an unanimated modal', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const spoken = announce();
  jest.useFakeTimers({ now: new Date(2026, 10, 12, 12) });
  try {
    await renderData(<KiDatePicker label="Departure" {...november} />, groups, {
      scheme: 'dark',
      theme: (settings) =>
        selectNativeTheme({ ...settings, increasedContrast: true, reducedMotion: true }),
    });
    await fireEvent.press(trigger());
    expect(spoken.mock.calls).toEqual([['November 2026', { queue: true }]]);
    expect(day(12).props.accessibilityLabel).toBe('12 November 2026, Today');
    expect(styles(day(12)).borderColor).toBe(
      date.select({ scheme: 'dark', increasedContrast: true })['ki-date-picker-today-border'],
    );
    expect(modal().props.animationType).toBe('none');
  } finally {
    jest.useRealTimers();
  }
});

it.each(todayProfiles)(
  'S17 preserves the today border at the range $position in $name $scheme (increased=$increasedContrast)',
  async ({ name, scheme, increasedContrast, start, other }) => {
    const theme = themeSelector(name);
    const groups = themeGroups(name, 'ki-calendar', 'ki-date-picker', 'ki-input');
    jest.useFakeTimers({ now: new Date(2026, 10, 12, 12) });
    const palette = theme({ scheme, increasedContrast });
    try {
      await render(
        <KimenThemeProvider scheme={scheme} theme={() => palette} groups={groups}>
          <KiDatePicker
            label="Departure"
            {...november}
            mode="range"
            value={`2026-11-${String(start)}/2026-11-16`}
          />
        </KimenThemeProvider>,
      );
      await fireEvent.press(trigger());
      const current = day(12);
      const ordinary = day(other);
      const mark = styles(current);
      expect(current.props.accessibilityLabel).toBe('12 November 2026, Today');
      expect(state(current).selected).toBe(true);
      expect(state(ordinary).selected).toBe(true);
      expect(mark.backgroundColor).toBe(styles(ordinary).backgroundColor);
      expect(mark.borderColor).not.toBe(styles(ordinary).borderColor);
      expect(
        formContrast(
          String(mark.borderColor),
          String(mark.backgroundColor),
          palette.tokens['ki-surface-raised'],
        ),
      ).toBeGreaterThanOrEqual(3);
    } finally {
      jest.useRealTimers();
    }
  },
);

it('S15 S22 S23 S24 places a shrinkable scroll panel with side margins inside the centered modal', async () => {
  const window = Dimensions.get('window');
  const viewport = jest.spyOn(Dimensions, 'get');
  const themed = selectNativeTheme();
  for (const height of [200, 600, 800]) {
    viewport.mockReturnValue({ ...window, height });
    const mounted = await renderData(
      <KiDatePicker label="Departure" {...november} confirm />,
      groups,
      {
        tokens: { 'ki-surface-raised': '#221144' },
      },
    );
    await fireEvent.press(trigger());
    expect(modal().props.presentationStyle).toBe('overFullScreen');
    const panel = first(hosts('View').filter((view) => styles(view).backgroundColor === '#221144'));
    expect(styles(panel)).toMatchObject({
      flexShrink: 1,
      marginStart: themed.tokens['ki-layout-spacing-md'],
      marginEnd: themed.tokens['ki-layout-spacing-md'],
    });
    const center = first(
      hosts('View').filter((view) => {
        const layout = styles(view);
        return layout.flex === 1 && layout.justifyContent === 'center';
      }),
    );
    const scroll = first(
      screen.container.queryAll(
        ({ type, props }) => type.includes('ScrollView') && props.role === 'list',
      ),
    );
    expect(scroll.props.keyboardShouldPersistTaps).toBe('handled');
    expect(within(scroll).getByRole('button', { name: /^30 November 2026/ })).toBeOnTheScreen();
    expect(within(scroll).getByRole('button', { name: 'Apply' })).toBeOnTheScreen();
    const cancel = screen.getByRole('button', { name: 'Cancel' });
    expect(cancel).toBeOnTheScreen();
    const probe = process.env.KIMEN_NOTE_YOGA;
    if (probe) {
      const apply = within(scroll).getByText('Apply');
      const { dialog, list, close, action } = measurePanelBounds(
        probe,
        { width: window.width, height },
        center,
        panel,
        scroll,
        cancel,
        apply,
      );
      const margin = themed.tokens['ki-layout-spacing-md'];
      expect(dialog.left).toBe(margin);
      expect(dialog.right).toBe(window.width - margin);
      expect(dialog.top).toBeGreaterThanOrEqual(0);
      expect(dialog.bottom).toBeLessThanOrEqual(height);
      expect(dialog.top + dialog.bottom).toBeCloseTo(height, 0);
      expect(list.bottom).toBeGreaterThan(list.top);
      expect(close.top).toBeGreaterThanOrEqual(list.bottom);
      expect(close.bottom).toBeLessThanOrEqual(dialog.bottom);
      if (height === 200) {
        expect(dialog.bottom - dialog.top).toBeCloseTo(height, 0);
        expect(action.bottom).toBeGreaterThan(list.bottom);
      } else {
        expect(action.bottom).toBeLessThanOrEqual(list.bottom);
      }
    }
    await mounted.unmount();
  }
});

it('S25 S26 S27 paints disabled month actions with increased-contrast ink and accepts a token override', async () => {
  const view = (custom?: string) =>
    dataView(<KiDatePicker label="Departure" {...november} />, groups, {
      scheme: 'dark',
      theme: (settings) => selectNativeTheme({ ...settings, increasedContrast: true }),
      ...(custom ? { tokens: { 'ki-date-picker-nav-disabled-fg': custom } } : {}),
    });
  const mounted = await render(view());
  await fireEvent.press(trigger());
  const renderedInk = (label: string) => {
    const arrow = screen.getByRole('button', { name: label, disabled: true });
    return styles(within(arrow).getByText(label)).color;
  };
  const expected = date.select({ scheme: 'dark', increasedContrast: true })[
    'ki-date-picker-nav-disabled-fg'
  ];
  expect(renderedInk('Previous month')).toBe(expected);
  expect(renderedInk('Next month')).toBe(expected);
  await mounted.rerender(view('#778899'));
  expect(renderedInk('Previous month')).toBe('#778899');
  const next = screen.getByRole('button', { name: 'Next month', disabled: true });
  await fireEvent.press(next);
  expect(screen.getByRole('header', { name: 'November 2026' })).toBeOnTheScreen();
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

it.each([
  ['en-840', 'Sunday'],
  ['en-GB-u-rg-uszzzz', 'Sunday'],
  ['en-US-u-rg-gbfoo', 'Monday'],
  ['en-US-u-rg-419zzzz', 'Sunday'],
  ['en-u-sd-gbfoo', 'Monday'],
  ['en-US-u-fw-thu-rg-afzzzz', 'Thursday'],
  ['en', 'Sunday'],
])('S11 honors %s without Intl.Locale', async (locale, firstWeekday) => {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, 'Locale');
  Reflect.deleteProperty(Intl, 'Locale');
  try {
    await render(
      dataView(<KiDatePicker label="Departure" {...november} locale={locale} />, groups),
    );
    await fireEvent.press(trigger());
    const heading = first(hosts('Text').filter(({ props }) => props.role === 'columnheader'));
    expect(heading.props.accessibilityLabel).toBe(firstWeekday);
  } finally {
    if (descriptor) Object.defineProperty(Intl, 'Locale', descriptor);
  }
});

it('S19 fits seven native touch targets in a 320 dp wide calendar', async () => {
  const window = Dimensions.get('window');
  const viewport = jest.spyOn(Dimensions, 'get').mockReturnValue({ ...window, width: 320 });
  try {
    await renderData(<KiDatePicker label="Departure" {...november} />, groups, {
      tokens: { 'ki-surface-raised': '#221144' },
    });
    await fireEvent.press(trigger());
    const grid = first(hosts('View').filter((view) => view.props.accessibilityRole === 'grid'));
    const panel = first(hosts('View').filter((view) => styles(view).backgroundColor === '#221144'));
    const { marginStart, marginEnd, paddingStart, paddingEnd } = styles(panel);
    expect(
      Number(styles(grid).minWidth) +
        Number(marginStart) +
        Number(marginEnd) +
        Number(paddingStart) +
        Number(paddingEnd),
    ).toBeLessThanOrEqual(320);
    expect(styles(day(20)).minWidth).toBeGreaterThanOrEqual(44);
  } finally {
    viewport.mockRestore();
  }
});

it('S31 hides the label from view and keeps it as the field name', async () => {
  await renderData(<KiDatePicker label="Departure" labelHidden />, groups);
  expect(screen.queryByText('Departure')).toBeNull();
  expect(screen.getByLabelText('Departure')).toBeOnTheScreen();
});

it('S12 S13 inherits the fieldset disabled state for both date entry and calendar activation', async () => {
  const change = jest.fn();
  const authored = await renderAuthoredForm(
    <KiFormFieldset disabled>
      <KiDatePicker
        label="Departure"
        name="departure"
        value="2026-11-12"
        onKiChange={change}
        {...november}
      />
    </KiFormFieldset>,
    [calendar, date, input],
  );
  expect(editor()).toHaveProp('editable', false);
  expect(state(trigger()).disabled).toBe(true);
  await fireEvent.changeText(editor(), '20/11/2026');
  await fireEvent(editor(), 'blur');
  await fireEvent.press(trigger());
  expect(state(trigger()).expanded).toBe(false);
  expect(change).not.toHaveBeenCalled();
  expect(await authored.entries()).toEqual([]);
});

it('S15 paints the material3 date field with a complete outline and touch-sized editor', async () => {
  const theme = themeSelector('material3');
  await render(
    <KimenThemeProvider
      theme={theme}
      scheme="light"
      density="touch"
      groups={themeGroups('material3', 'ki-calendar', 'ki-date-picker', 'ki-input')}
    >
      <KiDatePicker label="Departure" {...november} />
    </KimenThemeProvider>,
  );
  const shell = styles(editor().parent ?? editor());
  expect(shell).toMatchObject({
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderStartWidth: 1,
    borderEndWidth: 1,
  });
  expect(styles(editor()).fontSize).toBeGreaterThanOrEqual(16);
});
