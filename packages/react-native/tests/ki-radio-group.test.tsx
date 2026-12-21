// @native:ki-radio
// @native:ki-radio-group
// @spec:007-ki-radio-group
// @spec:280-react-native-forms

import { KiFormFieldset } from '@kimen/react-native/ki-form';
import { renderAuthoredForm } from './authored-form-support.js';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { I18nManager, Platform, Pressable, Text } from 'react-native';

import { KiRadio } from '@kimen/react-native/ki-radio';
import { KiRadioGroup } from '@kimen/react-native/ki-radio-group';
import { tokens as radio } from '@kimen/react-native/theme/onmars/ki-radio';
import { tokens as group } from '@kimen/react-native/theme/onmars/ki-radio-group';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as materialRadio } from '@kimen/react-native/theme/material3/ki-radio';
import { tokens as materialGroup } from '@kimen/react-native/theme/material3/ki-radio-group';
import { fields, renderFields } from './fields-support.js';
import { first, hosts, state, styles } from './support.js';
import { mockScreenReaderTarget } from './overlay-support.js';

const groups = [radio, group];
const option = (name: string) => screen.getByRole('radio', { name });

it('[007 S1] [007 S2] [007 S3] [007 S6] [007 S7] [007 S8] [007 S10] [007 S11] selects only when activated and ignores disabled options', async () => {
  const change = jest.fn();
  function Example() {
    const [value, setValue] = useState('');
    return (
      <KiRadioGroup
        label="Regions"
        value={value}
        onChange={(detail) => {
          setValue(detail.value);
          change(detail);
        }}
      >
        <KiRadio value="eu">Europe</KiRadio>
        <KiRadio value="ap" disabled>
          Asia-Pacific
        </KiRadio>
        <KiRadio value="am">Americas</KiRadio>
      </KiRadioGroup>
    );
  }
  await renderFields(<Example />, groups);
  const europe = option('Europe');
  const americas = option('Americas');
  const asia = option('Asia-Pacific');
  expect(state(asia).disabled).toBe(true);
  await fireEvent(asia, 'accessibilityTap');
  expect(change).not.toHaveBeenCalled();
  await fireEvent.press(europe);
  expect(state(europe).checked).toBe(true);
  await fireEvent(americas, 'focus');
  expect(state(europe).checked).toBe(true);
  expect(state(americas).checked).toBe(false);
  await fireEvent(americas, 'accessibilityTap');
  expect(state(europe).checked).toBe(false);
  expect(state(americas).checked).toBe(true);
  expect(change.mock.calls).toEqual([[{ value: 'eu' }], [{ value: 'am' }]]);
});

it('[007 S4] [007 S5] [007 S9] [007 S19] [007 S20] [007 S21] [007 S25] [007 S28] exposes logical focus order and controlled selection', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const change = jest.fn();
  const viewFor = (value: string, disabled = false) => (
    <KiRadioGroup label="Regions" value={value} disabled={disabled} labelHidden onChange={change}>
      <KiRadio value="eu">Europe</KiRadio>
      <KiRadio value="am">Americas</KiRadio>
    </KiRadioGroup>
  );
  const view = await renderFields(viewFor('missing'), groups);
  expect(screen.getByRole('radiogroup', { name: 'Regions' })).toBeOnTheScreen();
  expect(screen.queryByText('Regions')).toBeNull();
  expect(screen.getAllByRole('radio')).toEqual([option('Europe'), option('Americas')]);
  for (const radioOption of screen.getAllByRole('radio')) {
    expect(radioOption).toHaveProp('focusable', true);
    expect(state(radioOption).checked).toBe(false);
    expect(styles(radioOption).direction).toBe('rtl');
  }
  await view.rerender(fields(viewFor('am', true), groups));
  expect(option('Americas')).toHaveProp('focusable', false);
  expect(state(option('Americas')).checked).toBe(true);
  await fireEvent(option('Europe'), 'accessibilityTap');
  expect(change).not.toHaveBeenCalled();
});

it('[007 S16] [007 S17] [007 S18] [007 S22] [007 S34] [007 S35] reapplies generated themes and retains names with large text', async () => {
  const control = (
    <KiRadioGroup label="Regions" required helpText="Choose one region" value="eu">
      <KiRadio value="eu" accessibilityLabel="Europe" />
    </KiRadioGroup>
  );
  const view = await renderFields(control, groups, { scheme: 'light' });
  expect(screen.getByRole('radiogroup', { name: 'Regions (required)' })).toHaveProp(
    'accessibilityHint',
    'Choose one region',
  );
  expect(option('Europe')).toHaveProp('accessibilityLabel', 'Europe');
  const dot = () => first(hosts('View').filter((node) => styles(node).borderRadius !== undefined));
  const daylight = styles(dot()).backgroundColor;
  await view.rerender(fields(control, groups, { scheme: 'dark' }));
  expect(styles(dot()).backgroundColor).not.toBe(daylight);
  await view.rerender(
    fields(control, [materialRadio, materialGroup], { theme: material, scheme: 'light' }),
  );
  expect(styles(dot()).backgroundColor).not.toBe(daylight);
  expect(styles(option('Europe')).minHeight).toBeGreaterThanOrEqual(44);
  expect(screen.queryByText('Europe')).toBeNull();
});

it('[007 S29] [007 S30] combines the authored question with the visible label and keeps options reachable', async () => {
  const question = 'Which plan suits you?';
  const contents = (label: string) => (
    <>
      <Text accessibilityRole="header">{question}</Text>
      <KiRadioGroup label={label} questionLabel={question}>
        <KiRadio value="eu">Europe</KiRadio>
      </KiRadioGroup>
    </>
  );
  const view = await renderFields(contents(''), groups);
  expect(screen.getByRole('header', { name: question })).toBeOnTheScreen();
  expect(screen.getByRole('radiogroup', { name: question })).toBeOnTheScreen();
  await view.rerender(fields(contents('Choose one'), groups));
  expect(screen.getByRole('radiogroup', { name: `${question} Choose one` })).toBeOnTheScreen();
  expect(screen.getByText('Choose one')).toBeOnTheScreen();
  expect(screen.getByRole('radio', { name: 'Europe' })).toBeEnabled();
});

it('[007 S6] [007 S7] [007 S21] [280 S2] maps Android arrow destinations and commits only on activation', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const { restore, nativeTag } = mockScreenReaderTarget('Americas');
  const change = jest.fn();
  try {
    const view = await renderFields(
      <KiRadioGroup label="Regions" value="eu" onChange={change}>
        <KiRadio value="eu" accessibilityLabel="Europe" />
        <KiRadio value="ap" accessibilityLabel="Asia-Pacific" disabled />
        <KiRadio value="am" accessibilityLabel="Americas" />
      </KiRadioGroup>,
      groups,
    );
    expect(option('Europe')).toHaveProp('nextFocusDown', nativeTag);
    expect(option('Europe')).toHaveProp('nextFocusUp', nativeTag);
    await fireEvent(option('Americas'), 'focus');
    expect(change).not.toHaveBeenCalled();
    await fireEvent.press(option('Americas'));
    expect(change.mock.calls).toEqual([[{ value: 'am' }]]);
    expect(option('Europe')).toBeChecked();
    jest.replaceProperty(I18nManager, 'isRTL', true);
    await view.rerender(
      fields(
        <KiRadioGroup label="Regions" value="am" onChange={change}>
          <KiRadio value="eu" accessibilityLabel="Europe" />
          <KiRadio value="ap" accessibilityLabel="Asia-Pacific" disabled />
          <KiRadio value="am" accessibilityLabel="Americas" />
        </KiRadioGroup>,
        groups,
      ),
    );
    expect(option('Europe')).toHaveProp('nextFocusLeft', nativeTag);
    expect(option('Americas')).toBeChecked();
  } finally {
    restore();
  }
});

it('[007 S5] [007 S9] leaves an unanswered Android group unchanged during forward and backward traversal', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const change = jest.fn();
  function Example() {
    const [value, setValue] = useState('');
    return (
      <KiRadioGroup
        label="Regions"
        value={value}
        onChange={(detail) => {
          change(detail);
          setValue(detail.value);
        }}
      >
        <KiRadio value="eu">Europe</KiRadio>
        <KiRadio value="am">Americas</KiRadio>
      </KiRadioGroup>
    );
  }
  await renderFields(<Example />, groups);
  for (const name of ['Europe', 'Americas', 'Europe']) {
    await fireEvent(option(name), 'focus');
    expect(option('Europe')).not.toBeChecked();
    expect(option('Americas')).not.toBeChecked();
    expect(change).not.toHaveBeenCalled();
    await fireEvent(option(name), 'blur');
  }
  await fireEvent.press(option('Europe'));
  expect(option('Europe')).toBeChecked();
  expect(change).toHaveBeenCalledTimes(1);
});

it('[007 S12] [007 S13] [007 S14] [007 S23] [007 S24] validates an authored group, skips its disabled choice and resets', async () => {
  const named = { name: 'route', defaultValue: 'north' };
  const form = await renderAuthoredForm(
    <>
      <KiRadioGroup {...named} label="Route">
        <KiRadio value="north">North</KiRadio>
        <KiRadio value="south">South</KiRadio>
      </KiRadioGroup>
      <KiRadioGroup {...{ name: 'pending' }} label="Pending" required errorText="Choose a route">
        <KiRadio value="open">Open</KiRadio>
      </KiRadioGroup>
      <KiRadioGroup {...{ name: 'closed' }} label="Closed" required value="blocked">
        <KiRadio value="blocked" disabled>
          Blocked
        </KiRadio>
      </KiRadioGroup>
    </>,
    groups,
  );
  await form.submit();
  expect(form.submitted).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Pending: Choose a route' })).toBeTruthy();
  await fireEvent.press(screen.getByRole('radio', { name: 'South' }));
  await fireEvent.press(screen.getByRole('radio', { name: 'Open' }));
  await form.submit();
  expect(form.submitted).toHaveBeenCalledWith({ values: { route: 'south', pending: 'open' } });
  await form.reset();
  expect(await form.entries()).toEqual([['route', 'north']]);
});

it('[007 S15] inherits disabled fieldset state and contributes no form entry', async () => {
  const form = await renderAuthoredForm(
    <KiFormFieldset disabled>
      <KiRadioGroup {...{ name: 'choice' }} label="Options" value="north" required>
        <KiRadio value="north">Choice</KiRadio>
      </KiRadioGroup>
    </KiFormFieldset>,
    groups,
  );
  expect(state(screen.getByRole('radio', { name: 'Choice' })).disabled).toBe(true);
  await form.submit();
  expect(form.submitted).toHaveBeenCalledWith({ values: {} });
});

it('[007 S5] [007 S33] [280 S5] exposes a separate label Copy action and keeps activation on the row', async () => {
  const copy = jest.fn();
  const select = jest.fn();
  await renderFields(
    <KiRadioGroup label="Choice" onChange={select}>
      <KiRadio
        value="primary"
        copyAction={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Copy Primary"
            onPress={() => copy('Primary')}
          />
        }
      >
        Primary
      </KiRadio>
    </KiRadioGroup>,
    groups,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Copy Primary' }));
  expect(copy.mock.calls).toEqual([['Primary']]);
  expect(select).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('radio', { name: 'Primary' }));
  expect(select).toHaveBeenCalledTimes(1);
  expect(copy).toHaveBeenCalledTimes(1);
});

it('[007 S32] activating the same option label twice keeps it selected and nonselectable', async () => {
  const change = jest.fn();
  function Regions() {
    const [value, setValue] = useState('north');
    return (
      <KiRadioGroup
        label="Region"
        value={value}
        onChange={(detail) => {
          setValue(detail.value);
          change(detail);
        }}
      >
        <KiRadio value="north">North</KiRadio>
        <KiRadio value="south">South</KiRadio>
      </KiRadioGroup>
    );
  }
  await renderFields(<Regions />, [radio, group]);
  const option = () => screen.getByRole('radio', { name: 'South' });
  const label = () => screen.getByText('South');
  expect(state(option()).checked).toBe(false);
  await fireEvent.press(label());
  expect(state(option()).checked).toBe(true);
  await fireEvent.press(label());
  expect(state(option()).checked).toBe(true);
  expect(state(screen.getByRole('radio', { name: 'North' })).checked).toBe(false);
  expect(change.mock.calls).toEqual([[{ value: 'south' }]]);
  expect(label().props.selectable).not.toBe(true);
});

it('[007 S36] includes the hint in the hidden group label', async () => {
  await renderFields(
    <KiRadioGroup label="Plan" labelHint="(required)" labelHidden>
      <KiRadio value="basic">Basic</KiRadio>
    </KiRadioGroup>,
    groups,
  );
  expect(screen.getByRole('radiogroup', { name: 'Plan (required)' })).toBeOnTheScreen();
  expect(screen.queryByText('(required)')).toBeNull();
});

it('[007 S16] paints the smaller radio ring, label line and gap within the touch target', async () => {
  await renderFields(
    <KiRadioGroup label="Plan" size="sm" value="eu">
      <KiRadio value="eu">Europe</KiRadio>
    </KiRadioGroup>,
    groups,
  );
  expect(styles(option('Europe'))).toMatchObject({ minHeight: 44, gap: 8 });
  expect(styles(screen.getByText('Europe'))).toMatchObject({ fontSize: 13, lineHeight: 20 });
  expect(hosts('View').map(styles)).toEqual(
    expect.arrayContaining([expect.objectContaining({ width: 18, height: 18 })]),
  );
});

it('[007 S11] [007 S16] keeps the disabled option label in the same readable ink as enabled options', async () => {
  await renderFields(
    <KiRadioGroup label="Plan">
      <KiRadio value="eu">Europe</KiRadio>
      <KiRadio value="as" disabled>
        Asia
      </KiRadio>
    </KiRadioGroup>,
    groups,
    { scheme: 'light' },
  );
  expect(styles(screen.getByText('Asia')).color).toBe(styles(screen.getByText('Europe')).color);
  expect(state(option('Asia')).disabled).toBe(true);
});
