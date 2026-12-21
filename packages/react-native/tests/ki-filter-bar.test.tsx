// @native:ki-filter-bar
// @spec:224-ki-filter-bar

import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Platform, Text, TextInput, View } from 'react-native';
import { mockScreenReaderTarget } from './overlay-support.js';
import { KiFilterBar } from '@kimen/react-native/ki-filter-bar';
import { tokens as chip } from '@kimen/react-native/theme/onmars/ki-chip';
import { tokens as chipGroup } from '@kimen/react-native/theme/onmars/ki-chip-group';
import { tokens as filterBar } from '@kimen/react-native/theme/onmars/ki-filter-bar';
import { tokens as segmented } from '@kimen/react-native/theme/onmars/ki-segmented-control';
import { tokens as select } from '@kimen/react-native/theme/onmars/ki-select';
import {
  announce,
  first,
  hosts,
  renderThemed,
  state,
  styles,
  themed,
  paintContrast,
  paintOpacity,
} from './support.js';
import { themeGroups, themeProfiles, themeSelector } from './theme-support.js';

const groups = [chip, chipGroup, filterBar, segmented, select];
const filters = [
  {
    key: 'city',
    label: 'City',
    multiple: true,
    options: [
      { value: 'rome', label: 'Rome' },
      { value: 'paris', label: 'Paris' },
    ],
  },
];
const timeRanges = [
  { value: 'all', label: 'All time' },
  { value: 'week', label: 'Week' },
];

it('S1 S2 S4 S5 S8 S9 combines search, time range and multiselect updates', async () => {
  const change = jest.fn();
  await renderThemed(
    <KiFilterBar filters={filters} timeRanges={timeRanges} onKiFilterChange={change} />,
    { groups },
  );
  await fireEvent.changeText(screen.getByRole('searchbox'), 'Walk');
  expect(change).toHaveBeenLastCalledWith({ value: { search: 'Walk', timeRange: 'all' } });
  await fireEvent.press(await screen.findByRole('radio', { name: 'Week' }));
  await fireEvent.press(screen.getByRole('button', { name: 'City' }));
  await fireEvent.press(await screen.findByRole('option', { name: 'Rome' }));
  await fireEvent.press(screen.getByRole('option', { name: 'Paris' }));
  expect(change).toHaveBeenLastCalledWith({
    value: { search: 'Walk', timeRange: 'week', city: ['rome', 'paris'] },
  });
  await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
  await fireEvent.press(await screen.findByRole('button', { name: 'Remove City: Rome' }));
  expect(change).toHaveBeenLastCalledWith({
    value: { search: 'Walk', timeRange: 'week', city: ['paris'] },
  });
  await fireEvent.press(screen.getByRole('button', { name: 'Clear all' }));
  expect(change).toHaveBeenLastCalledWith({ value: { search: '', timeRange: 'all' } });
});

it('S3 S6 S7 S10 S11 announces and normalizes against the current input roster', async () => {
  const spoken = announce();
  const change = jest.fn();
  const settings = { groups, tokens: { 'ki-filter-bar-bg': '#345678' } };
  const view = await renderThemed(
    <KiFilterBar filters={filters} results={8} onKiFilterChange={change} />,
    settings,
  );
  expect(spoken).toHaveBeenCalledWith('8 results', { queue: true });
  expect(hosts('View').map(styles)).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ backgroundColor: '#345678' }),
      expect.objectContaining({ flexWrap: 'wrap' }),
    ]),
  );
  await view.rerender(
    themed(
      <KiFilterBar
        filters={filters}
        results={1}
        value={{ city: ['rome', 'ghost'], search: 'Port' }}
        onKiFilterChange={change}
      />,
      settings,
    ),
  );
  expect(change).not.toHaveBeenCalled();
  expect(spoken).toHaveBeenLastCalledWith('1 results', { queue: true });
  expect(await screen.findByRole('button', { name: 'Remove City: Rome' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Remove City: ghost' })).toBeNull();
  await fireEvent.changeText(screen.getByRole('searchbox'), 'Porto');
  expect(change).toHaveBeenLastCalledWith({
    value: { search: 'Porto', timeRange: '', city: ['rome'] },
  });
});

it('S2 opens a modal for longer time-range lists', async () => {
  const change = jest.fn();
  const ranges = Array.from({ length: 6 }, (_, index) => ({
    value: String(index),
    label: `Period ${String(index)}`,
  }));
  await renderThemed(<KiFilterBar timeRanges={ranges} onKiFilterChange={change} />, { groups });
  const trigger = () => screen.getByRole('button', { name: 'Time range' });
  expect(trigger()).toHaveAccessibilityValue({ text: 'Period 0' });
  await fireEvent.press(trigger());
  await fireEvent.press(await screen.findByRole('option', { name: 'Period 5' }));
  expect(trigger()).toHaveAccessibilityValue({ text: 'Period 5' });
  expect(change).toHaveBeenLastCalledWith({ value: { search: '', timeRange: '5' } });
  expect(screen.queryByRole('option')).toBeNull();
});

it('S1 ignores a queued filter row and remove action once close begins', async () => {
  const change = jest.fn();
  await renderThemed(
    <KiFilterBar filters={filters} value={{ city: ['rome'] }} onKiFilterChange={change} />,
    { groups },
  );
  await fireEvent.press(screen.getByRole('button', { name: 'City' }));
  const activate = (await screen.findByRole('option', { name: 'Paris' })).props
    .onAccessibilityTap as () => void;
  const remove = (await screen.findByRole('button', { name: 'Remove City: Rome' })).props
    .onAccessibilityTap as () => void;
  const close = screen.getByRole('button', { name: 'Close' }).props
    .onAccessibilityTap as () => void;
  await act(() => {
    close();
    activate();
    remove();
  });
  expect(change).not.toHaveBeenCalled();
});

it('S10 retires a removed menu and ignores its detached opener at dismissal', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.useFakeTimers();
  const focus = jest
    .spyOn(AccessibilityInfo, 'setAccessibilityFocus')
    .mockImplementation(() => undefined);
  const prototype = (View as unknown as { prototype: object }).prototype;
  const previous = Object.getOwnPropertyDescriptor(prototype, 'canonical');
  Object.defineProperty(prototype, 'canonical', { configurable: true, value: { nativeTag: 781 } });
  try {
    const sample = (show: boolean) => <KiFilterBar filters={show ? filters : []} />;
    const view = await renderThemed(sample(true), { groups });
    await fireEvent.press(screen.getByRole('button', { name: 'City' }));
    expect(await screen.findByRole('option', { name: 'Paris' })).toBeTruthy();
    await view.rerender(themed(sample(false), { groups }));
    await act(() => jest.advanceTimersByTimeAsync(17));
    expect(focus).not.toHaveBeenCalled();
    await view.rerender(themed(sample(true), { groups }));
    expect(screen.queryByRole('option')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'City' }));
    expect(await screen.findByRole('option', { name: 'Paris' })).toBeTruthy();
  } finally {
    if (previous) Object.defineProperty(prototype, 'canonical', previous);
    else Reflect.deleteProperty(prototype, 'canonical');
    jest.useRealTimers();
  }
});

it('S4 requests screen-reader focus on the next filter and input focus on the linked editor', async () => {
  const hardware = jest
    .spyOn((TextInput as unknown as { prototype: { focus: () => void } }).prototype, 'focus')
    .mockClear();
  await renderThemed(<KiFilterBar filters={filters} valueJson='{"city":["rome","paris"]}' />, {
    groups,
  });
  const remove = (name: string) => screen.findByRole('button', { name: `Remove City: ${name}` });
  const rome = await remove('Rome');
  await fireEvent(rome, 'focusCapture');
  const reader = mockScreenReaderTarget('Remove City: Paris');
  try {
    await fireEvent.press(rome);
    expect(screen.queryByRole('button', { name: 'Remove City: Rome' })).toBeNull();
    expect(reader.focus).toHaveBeenCalledWith(reader.nativeTag);
    expect(hardware).not.toHaveBeenCalled();
  } finally {
    reader.restore();
  }
  const paris = await remove('Paris');
  await fireEvent(paris, 'focusCapture');
  await fireEvent.press(paris);
  expect(screen.queryByRole('button', { name: 'Remove City: Paris' })).toBeNull();
  expect(hardware.mock.instances[0]).toMatchObject({ props: { role: 'searchbox' } });
});

it('S12 toggles quick options directly and renders the toolbar action', async () => {
  const change = jest.fn();
  await renderThemed(
    <KiFilterBar
      quick
      filters={filters}
      valueJson='{"city":["rome"]}'
      onKiFilterChange={change}
      actions={<Text>New ticket</Text>}
    />,
    { groups },
  );
  expect(await screen.findByRole('group', { name: 'City' })).toBeTruthy();
  // The role matcher filters checked state for checkbox, radio and switch roles only.
  const rome = await screen.findByRole('togglebutton', { name: 'Rome' });
  expect(state(rome).checked).toBe(true);
  await fireEvent.press(await screen.findByRole('togglebutton', { name: 'Paris' }));
  expect(change).toHaveBeenLastCalledWith({
    value: { city: ['rome', 'paris'], search: '', timeRange: '' },
  });
  expect(state(await screen.findByRole('togglebutton', { name: 'Paris' })).checked).toBe(true);
  await fireEvent.press(await screen.findByRole('togglebutton', { name: 'Rome' }));
  expect(change).toHaveBeenLastCalledWith({
    value: { city: ['paris'], search: '', timeRange: '' },
  });
  expect(state(await screen.findByRole('togglebutton', { name: 'Rome' })).checked).toBe(false);
  expect(screen.getByText('New ticket')).toBeTruthy();
});

it.each(themeProfiles)(
  'S6 S8 paints an accessible search field in $name $scheme contrast=$increasedContrast',
  async ({ name, scheme, increasedContrast }) => {
    const selectTheme = themeSelector(name);
    await renderThemed(<KiFilterBar searchLabel="Search runs" />, {
      theme: (input) => selectTheme({ ...input, increasedContrast }),
      groups: themeGroups(name, 'ki-filter-bar'),
      scheme,
      density: 'touch',
    });
    const input = screen.getByRole('searchbox', { name: 'Search runs' });
    const parent = input.parent;
    if (!parent) throw new Error('Expected the input shell');
    const shell = styles(parent);
    expect(styles(input).fontSize).toBeGreaterThanOrEqual(16);
    expect(shell.borderBottomWidth).toBeGreaterThan(0);
    expect(shell.borderStartWidth).toBe(name === 'onmars' ? 1 : 0);
    expect(
      paintContrast(input.props.placeholderTextColor, shell.backgroundColor),
    ).toBeGreaterThanOrEqual(increasedContrast ? 7 : 4.5);
  },
);

it('S5 S6 paints the panel and applied divider as hairlines and clears through a neutral tool action', async () => {
  await renderThemed(<KiFilterBar testID="filter" valueJson='{"search":"runs"}' />, {
    groups,
    scheme: 'light',
  });
  const frame = styles(screen.getByTestId('filter'));
  expect(frame.borderWidth).toBe(1);
  expect(paintContrast(frame.borderColor, frame.backgroundColor)).toBeLessThan(3);
  const applied = first(
    hosts('View').filter(
      (node) =>
        styles(node).borderTopWidth === 1 && styles(node).borderTopColor === frame.borderColor,
    ),
  );
  expect(styles(applied).borderTopWidth).toBe(1);
  const clear = screen.getByRole('button', { name: 'Clear all' });
  expect(paintOpacity(styles(clear).borderColor)).toBe(0);
});
