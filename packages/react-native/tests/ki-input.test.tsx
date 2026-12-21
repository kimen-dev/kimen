// @native:ki-input
// @spec:003-ki-input

import { KiButton } from '@kimen/react-native/ki-button';
import { tokens as buttonTokens } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as spinnerTokens } from '@kimen/react-native/theme/onmars/ki-spinner';
import { KiForm, KiFormFieldset } from '@kimen/react-native/ki-form';
import { tokens as formTokens } from '@kimen/react-native/theme/onmars/ki-form';
import { renderAuthoredForm } from './authored-form-support.js';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { Dimensions, I18nManager, Platform, Text } from 'react-native';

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
import { first, hosts, renderThemed, state, styles, themed } from './support.js';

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

it('S8 S12 S13 S14 S21 S26 S27 S28 validates the editor action and submits readonly text', async () => {
  const email = { name: 'email', defaultValue: '' };
  const readonly = { name: 'reference' };
  const empty = { name: 'empty' };
  const form = await renderAuthoredForm(
    <>
      <KiInput {...email} label="Email" type="email" required errorText="Enter a valid email" />
      <KiInput {...readonly} label="Reference" readonly value="A7" />
      <KiInput {...empty} label="Empty reference" required readonly />
    </>,
    [tokens],
  );
  const editor = () => screen.getByLabelText('Email (required)');
  expect(screen.queryByText('Enter a valid email')).toBeNull();
  await fireEvent(editor(), 'submitEditing');
  expect(form.submitted).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Email: Enter a valid email' })).toBeTruthy();
  await fireEvent.changeText(editor(), 'wrong');
  await fireEvent(editor(), 'submitEditing');
  expect(form.submitted).not.toHaveBeenCalled();
  await fireEvent.changeText(editor(), 'person@example.test');
  await fireEvent(editor(), 'submitEditing');
  expect(form.submitted).toHaveBeenCalledWith({
    values: { email: 'person@example.test', reference: 'A7', empty: '' },
  });
  await form.reset();
  expect(editor().props.value).toBe('');
  expect(screen.queryByText('Enter a valid email')).toBeNull();
});

it('S15 inherits disabled fieldset state and contributes no form entry', async () => {
  const form = await renderAuthoredForm(
    <KiFormFieldset disabled>
      <KiInput {...{ name: 'choice' }} label="Choice" value="north" required />
    </KiFormFieldset>,
    [tokens],
  );
  expect(state(screen.getByLabelText('Choice', { exact: false })).disabled).toBe(true);
  await form.submit();
  expect(form.submitted).toHaveBeenCalledWith({ values: {} });
});

it.each([false, true])(
  'S8 respects the first explicit submit action when disabled is %s',
  async (disabled) => {
    const firstAction = jest.fn();
    const secondAction = jest.fn();
    const form = await renderAuthoredForm(
      <KiInput label="Field" name="answer" defaultValue="North" />,
      [tokens, buttonTokens, spinnerTokens],
      <>
        <KiButton
          type="submit"
          disabled={disabled}
          onClick={firstAction}
          name="route"
          value="first"
        >
          First
        </KiButton>
        <KiButton type="submit" onClick={secondAction}>
          Second
        </KiButton>
      </>,
    );
    await fireEvent(screen.getByLabelText('Field'), 'submitEditing');
    expect(firstAction).toHaveBeenCalledTimes(disabled ? 0 : 1);
    expect(secondAction).not.toHaveBeenCalled();
    expect(form.submitted.mock.calls).toEqual(
      disabled ? [] : [[{ values: { answer: 'North', route: 'first' } }]],
    );
  },
);

it('S12 submits the text that remains visible before the host echoes it', async () => {
  const form = await renderAuthoredForm(
    <KiInput name="email" label="Email" required value="" onInput={jest.fn()} />,
    [tokens],
  );
  await fireEvent.changeText(screen.getByLabelText('Email (required)'), 'pending');
  await form.submit();
  expect(form.submitted).toHaveBeenCalledWith({ values: { email: 'pending' } });
  expect(await form.entries()).toEqual([['email', 'pending']]);
});

it.each([false, true])(
  'S8 S12 submits the controlled draft on Enter before the host echoes it (authored action: %s)',
  async (authoredAction) => {
    const change = jest.fn();
    const form = await renderAuthoredForm(
      <KiInput name="route" label="Route" value="North" onChange={change} />,
      [tokens, buttonTokens, spinnerTokens],
      authoredAction ? (
        <KiButton name="action" value="save" type="submit">
          Save
        </KiButton>
      ) : undefined,
    );
    const input = screen.getByLabelText('Route');
    await fireEvent.changeText(input, 'South');
    expect(input).toHaveProp('value', 'South');
    await fireEvent(input, 'submitEditing', { nativeEvent: { text: 'South' } });
    expect(form.submitted.mock.calls).toEqual([
      [{ values: authoredAction ? { route: 'South', action: 'save' } : { route: 'South' } }],
    ]);
    await fireEvent(input, 'blur');
    expect(change.mock.calls).toEqual([[{ value: 'South' }]]);
    expect(input).toHaveProp('value', 'North');
  },
);

it('S28 validates absolute URLs with React Native’s URL installed', async () => {
  const rn = jest.requireActual<{ URL: typeof URL }>('react-native/Libraries/Blob/URL');
  const original = Object.getOwnPropertyDescriptor(globalThis, 'URL');
  Object.defineProperty(globalThis, 'URL', { configurable: true, value: rn.URL, writable: true });
  try {
    const form = await renderAuthoredForm(
      <KiInput name="site" label="Site" type="url" errorText="Enter an absolute URL" />,
      [tokens],
    );
    const input = screen.getByLabelText('Site');
    for (const invalid of ['example.test/path', 'https://example.test:99999']) {
      await fireEvent.changeText(input, invalid);
      await form.submit();
      expect(form.submitted).not.toHaveBeenCalled();
      expect(screen.getByRole('button', { name: 'Site: Enter an absolute URL' })).toBeTruthy();
    }
    for (const valid of ['https://example.test/path', 'mailto:team@example.test']) {
      await fireEvent.changeText(input, valid);
      await form.submit();
      expect(form.submitted).toHaveBeenLastCalledWith({ values: { site: valid } });
    }
  } finally {
    if (original) Object.defineProperty(globalThis, 'URL', original);
  }
});

it.each([false, true])(
  'S8 respects reordered keyed submit actions, first disabled is %s',
  async (disabled) => {
    const submit = jest.fn();
    const draft = jest.fn();
    const publish = jest.fn();
    const groups = [tokens, formTokens, buttonTokens, spinnerTokens];
    const actions = [
      <KiButton key="draft" type="submit" name="action" value="draft" onClick={draft}>
        Save draft
      </KiButton>,
      <KiButton
        key="publish"
        type="submit"
        name="action"
        value="publish"
        onClick={publish}
        disabled={disabled}
      >
        Publish
      </KiButton>,
    ];
    const form = (moved: boolean) => (
      <KiForm onKiSubmit={submit} actions={moved ? [...actions].reverse() : actions}>
        <KiInput name="title" label="Title" value="Article" />
      </KiForm>
    );
    const view = await renderThemed(form(false), { groups });
    await view.rerender(themed(form(true), { groups }));
    await fireEvent(screen.getByLabelText('Title'), 'submitEditing');
    expect(draft).not.toHaveBeenCalled();
    expect(publish).toHaveBeenCalledTimes(disabled ? 0 : 1);
    expect(submit.mock.calls).toEqual(
      disabled ? [] : [[{ values: { title: 'Article', action: 'publish' } }]],
    );
  },
);

it('S10 includes an optional label hint in the editor name and count in its description', async () => {
  await renderFields(
    <KiInput
      label="Workspace name"
      labelHint="(optional)"
      value="Design space"
      maxlength={30}
      showCount
      helpText="Shown to members"
    />,
    [tokens],
  );
  const input = screen.getByLabelText('Workspace name (optional)');
  expect(input.props.accessibilityHint).toBe('Shown to members · 12 / 30');
  expect(screen.getByText('Shown to members').parent).toBe(screen.getByText('12 / 30').parent);
  expect(
    styles(screen.getByText('12 / 30').parent ?? screen.getByText('12 / 30')).flexDirection,
  ).toBe('row');
});

it('S18 insets affixes and reflows the in-field action at 200% text', async () => {
  const window = Dimensions.get('window');
  Dimensions.set({ window: { ...window, fontScale: 2 }, screen: { ...window, fontScale: 2 } });
  try {
    await renderFields(
      <KiInput
        label="Search docs"
        placeholder="Components, tokens…"
        start={<Text>Search icon</Text>}
        action={<Text>Search</Text>}
      />,
      [tokens],
      { density: 'touch' },
    );
    const shell = first(hosts('View').filter((node) => styles(node).borderRadius !== undefined));
    expect(styles(shell).flexDirection).toBe('column');
    expect(styles(shell).paddingStart).toBeGreaterThan(0);
    expect(styles(shell).paddingEnd).toBeGreaterThan(0);
    expect(screen.getByLabelText('Search docs')).toHaveProp('placeholder', 'Components, tokens…');
    expect(screen.getByText('Search')).toBeOnTheScreen();
  } finally {
    Dimensions.set({ window, screen: window });
  }
});

it('S18 S29 pads the Amount field around its prefix and suffix in logical reading order', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await renderFields(<KiInput label="Amount" value="49" start="EUR" end=".00" />, [tokens]);
  const shell = first(hosts('View').filter((node) => styles(node).borderRadius !== undefined));
  expect(styles(shell)).toMatchObject({ paddingStart: 10, paddingEnd: 10, direction: 'rtl' });
  expect(screen.getByText('EUR')).toBeOnTheScreen();
  expect(screen.getByText('.00')).toBeOnTheScreen();
  expect(styles(screen.getByLabelText('Amount'))).toMatchObject({ paddingStart: 0, paddingEnd: 0 });
});
