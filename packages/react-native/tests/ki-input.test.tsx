// @native:ki-input
// @spec:003-ki-input

import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { I18nManager, Platform, Text } from 'react-native';

import { KiInput } from '@kimen/react-native/ki-input';
import { tokens } from '@kimen/react-native/theme/onmars/ki-input';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as materialTokens } from '@kimen/react-native/theme/material3/ki-input';
import {
  expectMaterialFieldGeometry,
  expectOnmarsFieldGeometry,
  fields,
  fieldSizes,
  renderFields,
} from './fields-support.js';
import { first, hosts, state, styles } from './support.js';

const editor = () => screen.getByLabelText('Email');

it('S1 S2 S9 S19 S20 sends live edits and commits once, with silent host updates', async () => {
  const change = jest.fn();
  const input = jest.fn();
  function Example({ assigned }: { assigned?: string }) {
    const [value, setValue] = useState('');
    return (
      <KiInput
        label="Email"
        value={assigned ?? value}
        onInput={(detail) => {
          input(detail);
          setValue(detail.value);
        }}
        onChange={change}
      />
    );
  }
  const view = await renderFields(<Example />, [tokens]);
  expect(screen.getByText('Email')).toBeOnTheScreen();
  await fireEvent(editor(), 'focus');
  await fireEvent.changeText(editor(), 'a');
  await fireEvent.changeText(editor(), 'ab');
  expect(editor()).toHaveProp('value', 'ab');
  expect(input.mock.calls).toEqual([[{ value: 'a' }], [{ value: 'ab' }]]);
  expect(change).not.toHaveBeenCalled();
  await fireEvent(editor(), 'blur');
  await fireEvent(editor(), 'blur');
  expect(change.mock.calls).toEqual([[{ value: 'ab' }]]);
  await view.rerender(fields(<Example assigned="host" />, [tokens]));
  expect(editor()).toHaveProp('value', 'host');
  expect(change).toHaveBeenCalledTimes(1);
});

it('S3 S4 S7 S11 S22 S24 guards disabled and read-only input', async () => {
  const input = jest.fn();
  const view = await renderFields(
    <KiInput label="Email" value="saved" disabled onInput={input} />,
    [tokens],
  );
  expect(state(editor()).disabled).toBe(true);
  expect(editor()).toHaveProp('editable', false);
  await fireEvent.changeText(editor(), 'override');
  expect(input).not.toHaveBeenCalled();
  await view.rerender(
    fields(<KiInput label="Email" value="saved" readonly onInput={input} />, [tokens]),
  );
  expect(state(editor()).disabled).toBe(false);
  expect(editor()).toHaveProp('focusable', true);
  const readonlyInput = screen.getByDisplayValue('saved');
  expect(readonlyInput).toHaveProp('editable', false);
  await fireEvent.changeText(readonlyInput, 'override');
  expect(input).not.toHaveBeenCalled();
  await view.rerender(fields(<KiInput label="Email" value="saved" />, [tokens]));
  await fireEvent(editor(), 'focus');
  expect(hosts('View').some((node) => Number(styles(node).outlineWidth) > 0)).toBe(true);
});

it('S5 S6 S10 S23 S25 S33 S34 exposes type, label and autofill independently', async () => {
  const view = await renderFields(
    <KiInput
      label="Email"
      labelHidden
      type="search"
      required
      placeholder="Search..."
      helpText="Required field"
      autocomplete="email"
    />,
    [tokens],
  );
  expect(screen.getByLabelText('Email (required)')).toHaveProp(
    'accessibilityHint',
    'Required field',
  );
  expect(screen.getByLabelText('Email (required)')).toHaveProp('autoComplete', 'email');
  expect(screen.queryByText('Email')).toBeNull();
  expect(screen.queryByLabelText('Search...')).toBeNull();
  expect(screen.getByText('Required field')).toBeOnTheScreen();
  await view.rerender(fields(<KiInput label="Email" type="password" />, [tokens]));
  expect(editor()).toHaveProp('secureTextEntry', true);
  await view.rerender(fields(<KiInput label="Email" type={'bogus' as 'text'} />, [tokens]));
  expect(editor()).toHaveProp('keyboardType', 'default');
  expect(editor()).toHaveProp('secureTextEntry', false);
});

it('S16 S17 S18 S29 S32 applies appearance, error and layout tokens', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const control = (
    <KiInput
      label="Email"
      size="xl"
      appearance="outlined"
      start="@"
      end=".org"
      action={<Text>Go</Text>}
      customError="Enter an email address"
    />
  );
  const view = await renderFields(control, [tokens], {
    scheme: 'light',
    tokens: { 'ki-input-min-target': 56, 'ki-input-invalid-border': '#9c0000' },
  });
  const shell = () =>
    first(hosts('View').filter((node) => styles(node).borderRadius !== undefined));
  expect(styles(shell())).toMatchObject({
    minHeight: 56,
    direction: 'rtl',
    borderColor: '#9c0000',
  });
  expect(screen.getByText('@')).toBeOnTheScreen();
  expect(screen.getByText('.org')).toBeOnTheScreen();
  expect(screen.getByText('Go')).toBeOnTheScreen();
  expect(editor()).toHaveProp('accessibilityHint', 'Enter an email address');
  const daylight = styles(shell()).backgroundColor;
  await view.rerender(fields(control, [tokens], { scheme: 'dark' }));
  expect(styles(shell()).backgroundColor).not.toBe(daylight);
  await view.rerender(
    fields(<KiInput label="Email" appearance="filled" />, [materialTokens], {
      theme: material,
      scheme: 'light',
    }),
  );
  expect(styles(shell()).borderBottomWidth).toBeGreaterThan(
    Number(styles(shell()).borderStartWidth),
  );
});

it('S2 returns ownership of the displayed value to the host on commit', async () => {
  const change = jest.fn();
  await renderFields(<KiInput label="Email" value="host" onChange={change} />, [tokens]);
  await fireEvent.changeText(editor(), 'draft');
  expect(editor()).toHaveProp('value', 'draft');
  await fireEvent(editor(), 'blur');
  expect(editor()).toHaveProp('value', 'host');
  await fireEvent(editor(), 'blur');
  expect(change.mock.calls).toEqual([[{ value: 'draft' }]]);
});

it('S10 announces the localized required instruction and the AI affix independently', async () => {
  await renderFields(
    <KiInput
      label="Destino"
      required
      labelHint="(obligatorio)"
      end={
        <Text accessible accessibilityLabel="Sugerido por IA">
          IA
        </Text>
      }
    />,
    [tokens],
  );
  expect(screen.getByLabelText('Destino (obligatorio)')).toBeOnTheScreen();
  expect(screen.getByLabelText('Sugerido por IA')).toHaveProp('accessible', true);
});

it.each(fieldSizes)(
  'S30 preserves onmars %s corners and bottom edge while showing focus',
  (size, radius) =>
    expectOnmarsFieldGeometry(
      (appearance) => <KiInput label="Geometry" size={size} appearance={appearance} />,
      [tokens],
      radius,
    ),
);

it.each(fieldSizes.map(([size]) => size))(
  'S31 keeps Material 3 %s geometry and thickens the filled focus indicator',
  (size) =>
    expectMaterialFieldGeometry(
      (appearance) => <KiInput label="Geometry" size={size} appearance={appearance} />,
      [materialTokens],
      'ki-input',
    ),
);

it.each(['', 'saved'])(
  'S22 paints an Android read-only field on focus and clears it on blur (%j)',
  async (value) => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const input = jest.fn();
    await renderFields(<KiInput label="Email" value={value} readonly onInput={input} />, [tokens]);
    const hasRing = () => hosts('View').some((node) => Number(styles(node).outlineWidth) > 0);
    expect(hasRing()).toBe(false);
    await fireEvent(editor(), 'focus');
    expect(hasRing()).toBe(true);
    await fireEvent.changeText(editor(), 'edited');
    expect(input).not.toHaveBeenCalled();
    await fireEvent(editor(), 'blur');
    expect(hasRing()).toBe(false);
  },
);
