// @spec:281-react-native-form-composites

import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Platform, View } from 'react-native';
import { KiChip } from '@kimen/react-native/ki-chip';
import { KiChipGroup } from '@kimen/react-native/ki-chip-group';
import { KiForm, useKiFormField } from '@kimen/react-native/ki-form';
import { KiOption } from '@kimen/react-native/ki-option';
import { KiRating } from '@kimen/react-native/ki-rating';
import { KiSegment } from '@kimen/react-native/ki-segment';
import { KiSegmentedControl } from '@kimen/react-native/ki-segmented-control';
import { KiSelect } from '@kimen/react-native/ki-select';
import { KiSlider } from '@kimen/react-native/ki-slider';
import { tokens as chip } from '@kimen/react-native/theme/onmars/ki-chip';
import { tokens as group } from '@kimen/react-native/theme/onmars/ki-chip-group';
import { tokens as form } from '@kimen/react-native/theme/onmars/ki-form';
import { tokens as rating } from '@kimen/react-native/theme/onmars/ki-rating';
import { tokens as segmented } from '@kimen/react-native/theme/onmars/ki-segmented-control';
import { tokens as select } from '@kimen/react-native/theme/onmars/ki-select';
import { tokens as slider } from '@kimen/react-native/theme/onmars/ki-slider';
import { modal } from './overlay-support.js';
import { renderThemed, state, styles } from './support.js';

it('S1 reorders a chip through one platform accessibility action', async () => {
  const change = jest.fn();
  await renderThemed(
    <KiChipGroup type="input" reorderable onKiReorder={change}>
      <KiChip value="eu" removable>
        Europe
      </KiChip>
      <KiChip value="am" removable>
        Americas
      </KiChip>
    </KiChipGroup>,
    { groups: [chip, group] },
  );
  await fireEvent(screen.getByRole('button', { name: 'Move Europe' }), 'accessibilityAction', {
    nativeEvent: { actionName: 'next' },
  });
  expect(screen.getAllByRole('button').map((row) => row.props.accessibilityLabel)).toEqual([
    'Move Americas',
    'Remove Americas',
    'Move Europe',
    'Remove Europe',
  ]);
  expect(change).toHaveBeenCalledWith({ value: 'eu', fromIndex: 0, toIndex: 1 });
});

it('S2 does not select a segment on focus', async () => {
  const change = jest.fn();
  await renderThemed(
    <KiSegmentedControl label="View" onKiChange={change}>
      <KiSegment value="list">List</KiSegment>
      <KiSegment value="grid">Grid</KiSegment>
    </KiSegmentedControl>,
    { groups: [segmented] },
  );
  await fireEvent(screen.getByRole('radio', { name: 'Grid' }), 'focus');
  expect(state(screen.getByRole('radio', { name: 'List' })).checked).toBe(true);
  expect(change).not.toHaveBeenCalled();
});

it('S3 increments a rating by its configured precision', async () => {
  const change = jest.fn();
  await renderThemed(<KiRating label="Quality" value={2} precision={0.5} onKiChange={change} />, {
    groups: [rating],
  });
  await fireEvent(screen.getByRole('adjustable'), 'accessibilityAction', {
    nativeEvent: { actionName: 'increment' },
  });
  expect(change).toHaveBeenCalledTimes(1);
  expect(change).toHaveBeenCalledWith({ value: 2.5 });
});

it('S4 commits the slider step through the adjustable action', async () => {
  const change = jest.fn();
  await renderThemed(<KiSlider value={3} max={4} onChange={change} />, { groups: [slider] });
  await fireEvent(screen.getByRole('adjustable'), 'accessibilityAction', {
    nativeEvent: { actionName: 'increment' },
  });
  expect(change).toHaveBeenCalledWith({ value: 4 });
});

it('S5 restores the picker trigger via the platform accessibility API', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.useFakeTimers();
  const focus = jest
    .spyOn(AccessibilityInfo, 'setAccessibilityFocus')
    .mockImplementation(() => undefined);
  const prototype = (View as unknown as { prototype: object }).prototype;
  const previous = Object.getOwnPropertyDescriptor(prototype, 'canonical');
  Object.defineProperty(prototype, 'canonical', { configurable: true, value: { nativeTag: 381 } });
  try {
    await renderThemed(
      <KiSelect label="Region" value="eu">
        <KiOption value="eu">Europe</KiOption>
      </KiSelect>,
      { groups: [select] },
    );
    await fireEvent.press(screen.getByRole('combobox'));
    await fireEvent(modal(), 'requestClose');
    await act(() => jest.advanceTimersByTimeAsync(17));
    expect(focus).toHaveBeenCalledWith(381);
    expect(screen.getByRole('combobox').props.accessibilityValue).toMatchObject({ text: 'Europe' });
  } finally {
    if (previous) Object.defineProperty(prototype, 'canonical', previous);
    else Reflect.deleteProperty(prototype, 'canonical');
    jest.useRealTimers();
  }
});

it('S6 submits portable files alongside repeated scalar values', async () => {
  const submit = jest.fn();
  const csv = { name: 'routes.csv', type: 'text/csv', size: 12, uri: 'file:///routes.csv' };
  const jpg = { name: 'map.jpg', type: 'image/jpeg', size: 250, uri: 'file:///map.jpg' };
  function HostFields() {
    useKiFormField({ name: 'route', value: csv });
    useKiFormField({ name: 'notes', value: ['North', jpg] });
    return null;
  }
  await renderThemed(
    <KiForm onKiSubmit={submit}>
      <HostFields />
    </KiForm>,
    { groups: [form] },
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Submit' }));
  expect(submit).toHaveBeenCalledWith({ values: { route: csv, notes: ['North', jpg] } });
});

it('S2 S3 S5 supports iOS activation and adjustable actions without view focus events', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const segmentChange = jest.fn();
  const chipChange = jest.fn();
  const ratingChange = jest.fn();
  const selectChange = jest.fn();
  await renderThemed(
    <>
      <KiSegmentedControl label="View" onKiChange={segmentChange}>
        <KiSegment value="list">List</KiSegment>
        <KiSegment value="grid">Grid</KiSegment>
      </KiSegmentedControl>
      <KiChip onKiChange={chipChange}>Urgent</KiChip>
      <KiRating label="Quality" value={2} precision={0.5} onKiChange={ratingChange} />
      <KiSelect label="Region" onChange={selectChange}>
        <KiOption value="eu">Europe</KiOption>
      </KiSelect>
    </>,
    { groups: [chip, rating, segmented, select] },
  );
  expect(state(screen.getByRole('radio', { name: 'List' })).checked).toBe(true);
  await fireEvent(screen.getByRole('radio', { name: 'Grid' }), 'accessibilityTap');
  expect(state(screen.getByRole('radio', { name: 'Grid' })).checked).toBe(true);
  expect(segmentChange).toHaveBeenCalledWith({ value: 'grid' });
  await fireEvent(screen.getByRole('togglebutton', { name: 'Urgent' }), 'accessibilityTap');
  expect(chipChange).toHaveBeenCalledWith({ selected: true });
  await fireEvent(screen.getByRole('adjustable'), 'accessibilityAction', {
    nativeEvent: { actionName: 'increment' },
  });
  expect(ratingChange).toHaveBeenCalledWith({ value: 2.5 });
  await fireEvent(screen.getByRole('combobox'), 'accessibilityTap');
  await fireEvent(screen.getByRole('option', { name: 'Europe' }), 'accessibilityTap');
  expect(selectChange).toHaveBeenCalledWith({ value: 'eu' });
});

it('S13 opens with no row marked when nothing is chosen and labels the filter', async () => {
  await renderThemed(
    <KiSelect label="Country">
      <KiOption>Spain</KiOption>
      <KiOption>France</KiOption>
    </KiSelect>,
    { groups: [select] },
  );
  await fireEvent.press(screen.getByRole('combobox'));
  const row = (name: string) => screen.getByRole('option', { name });
  expect(styles(row('Spain')).backgroundColor).toBe(styles(row('France')).backgroundColor);
  expect(styles(row('Spain')).borderStartColor).toBe(styles(row('France')).borderStartColor);
  expect(screen.getByPlaceholderText('Country')).toBeOnTheScreen();
});
