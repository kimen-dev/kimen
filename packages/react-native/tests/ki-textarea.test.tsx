// @native:ki-textarea
// @spec:004-ki-textarea

import { KiFormFieldset } from '@kimen/react-native/ki-form';
import { renderAuthoredForm } from './authored-form-support.js';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { I18nManager, Platform } from 'react-native';

import { KiTextarea } from '@kimen/react-native/ki-textarea';
import { tokens } from '@kimen/react-native/theme/onmars/ki-textarea';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as materialTokens } from '@kimen/react-native/theme/material3/ki-textarea';
import {
  expectMaterialFieldGeometry,
  expectOnmarsFieldGeometry,
  fields,
  fieldSizes,
  renderFields,
} from './fields-support.js';
import { first, hosts, state, styles } from './support.js';

const editor = () => screen.getByLabelText(/^Instructions(?: \(required\))?$/u);

it('S1 S2 S8 S9 S19 S20 preserves line breaks and reports commit timing', async () => {
  const edit = jest.fn();
  const change = jest.fn();
  function Example() {
    const [value, setValue] = useState('');
    return (
      <KiTextarea
        label="Instructions"
        value={value}
        placeholder="Details"
        onInput={edit}
        onChange={(detail) => {
          setValue(detail.value);
          change(detail);
        }}
      />
    );
  }
  await renderFields(<Example />, [tokens]);
  expect(editor()).toHaveProp('multiline', true);
  expect(editor()).toHaveProp('submitBehavior', 'newline');
  expect(screen.getByPlaceholderText('Details')).toHaveProp('value', '');
  await fireEvent.changeText(editor(), 'One\nTwo');
  expect(editor()).toHaveProp('value', 'One\nTwo');
  expect(edit).toHaveBeenCalledWith({ value: 'One\nTwo' });
  expect(change).not.toHaveBeenCalled();
  await fireEvent(editor(), 'blur');
  expect(change.mock.calls).toEqual([[{ value: 'One\nTwo' }]]);
  expect(editor()).toHaveProp('value', 'One\nTwo');
});

it('S4 S5 S7 S10 S11 S21 S22 S25 exposes editable, focusable and autofill state', async () => {
  const input = jest.fn();
  const view = await renderFields(
    <KiTextarea
      label="Instructions"
      readonly
      value="saved"
      autocomplete="street-address"
      helpText="Required for delivery"
      required
      onInput={input}
    />,
    [tokens],
  );
  expect(editor()).toHaveProp('accessibilityHint', 'Required for delivery');
  expect(editor()).toHaveProp('autoComplete', 'street-address');
  expect(editor()).toHaveProp('editable', false);
  expect(editor()).toHaveProp('focusable', true);
  await fireEvent.changeText(editor(), 'replaced');
  expect(editor()).toHaveProp('value', 'saved');
  expect(input).not.toHaveBeenCalled();
  await view.rerender(fields(<KiTextarea label="Instructions" value="saved" />, [tokens]));
  await fireEvent(editor(), 'focus');
  expect(hosts('View').some((node) => Number(styles(node).outlineWidth) > 0)).toBe(true);
  await view.rerender(
    fields(<KiTextarea label="Instructions" disabled onInput={input} />, [tokens]),
  );
  expect(state(editor()).disabled).toBe(true);
  expect(editor()).toHaveProp('focusable', false);
  await fireEvent.changeText(editor(), 'replaced');
  expect(input).not.toHaveBeenCalled();
});

it('S3 S6 S17 S18 S24 S28 applies sized rows, scheme and error styling in RTL', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const shell = () =>
    first(hosts('View').filter((node) => styles(node).borderRadius !== undefined));
  const view = await renderFields(
    <KiTextarea label="Instructions" rows={4} size="lg" customError="Too long" />,
    [tokens],
    { scheme: 'light' },
  );
  const rowsHeight = Number(styles(editor()).minHeight);
  const daylight = styles(shell()).backgroundColor;
  expect(styles(editor()).writingDirection).toBe('rtl');
  expect(editor()).toHaveProp('accessibilityHint', 'Too long');
  await view.rerender(
    fields(
      <KiTextarea label="Instructions" rows={0} size="lg" customError="Too long" />,
      [tokens],
      { scheme: 'dark' },
    ),
  );
  expect(styles(editor()).minHeight).toBeLessThan(rowsHeight);
  expect(styles(shell()).backgroundColor).not.toBe(daylight);
  await view.rerender(
    fields(
      <KiTextarea label="Instructions" appearance="filled" showCount maxlength={3} value="four" />,
      [materialTokens],
      { theme: material },
    ),
  );
  expect(screen.getByText('4 / 3')).toBeOnTheScreen();
  expect(editor()).toHaveProp('accessibilityHint', 'Shorten the text to fit the character limit.');
  expect(styles(shell()).borderBottomWidth).toBeGreaterThan(
    Number(styles(shell()).borderStartWidth),
  );
});

it.each(fieldSizes)(
  'S26 preserves onmars %s corners and bottom edge while showing focus',
  (size, radius) =>
    expectOnmarsFieldGeometry(
      (appearance) => <KiTextarea label="Geometry" size={size} appearance={appearance} />,
      [tokens],
      radius,
    ),
);

it.each(fieldSizes.map(([size]) => size))(
  'S27 keeps Material 3 %s geometry and thickens the filled focus indicator',
  (size) =>
    expectMaterialFieldGeometry(
      (appearance) => <KiTextarea label="Geometry" size={size} appearance={appearance} />,
      [materialTokens],
      'ki-textarea',
    ),
);

it.each(['', 'saved\nnotes'])(
  'S22 paints an Android read-only field on focus and clears it on blur (%j)',
  async (value) => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const input = jest.fn();
    await renderFields(<KiTextarea label="Instructions" value={value} readonly onInput={input} />, [
      tokens,
    ]);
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

it('S12 S13 S14 S16 S23 submits multiline and readonly text, validates and resets', async () => {
  const form = await renderAuthoredForm(
    <>
      <KiTextarea
        {...{ name: 'note', defaultValue: 'initial' }}
        label="Note"
        required
        errorText="Write a note"
      />
      <KiTextarea {...{ name: 'readonly' }} label="Readonly" readonly value="kept" />
      <KiTextarea {...{ name: 'disabled' }} label="Disabled" disabled value="ignored" />
    </>,
    [tokens],
  );
  const editor = screen.getByLabelText('Note', { exact: false });
  await fireEvent.changeText(editor, '');
  await form.submit();
  expect(form.submitted).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Note: Write a note' })).toBeTruthy();
  await fireEvent.changeText(editor, 'First\nSecond');
  await form.submit();
  expect(form.submitted).toHaveBeenCalledWith({
    values: { note: 'First\nSecond', readonly: 'kept' },
  });
  await form.reset();
  expect(await form.entries()).toEqual([
    ['note', 'initial'],
    ['readonly', 'kept'],
  ]);
});

it('S15 inherits disabled fieldset state and contributes no form entry', async () => {
  const form = await renderAuthoredForm(
    <KiFormFieldset disabled>
      <KiTextarea {...{ name: 'choice' }} label="Choice" value="north" required />
    </KiFormFieldset>,
    [tokens],
  );
  expect(state(screen.getByLabelText('Choice', { exact: false })).disabled).toBe(true);
  await form.submit();
  expect(form.submitted).toHaveBeenCalledWith({ values: {} });
});

it('S29 keeps the English maximum message on a Spanish device until one with {max} replaces it', async () => {
  const defaults = new Intl.DateTimeFormat().resolvedOptions();
  const locale = jest.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
    ...defaults,
    locale: 'es-ES',
  });
  try {
    const view = await renderFields(<KiTextarea label="Notes" maxlength={3} />, [tokens]);
    const editor = () => screen.getByLabelText('Notes');
    await fireEvent.changeText(editor(), 'ABCD');
    expect(editor()).toHaveProp(
      'accessibilityHint',
      'Shorten the text to fit the character limit.',
    );
    await view.rerender(
      fields(
        <KiTextarea
          label="Notes"
          maxlength={3}
          maxlengthErrorText="Acorta el texto a {max} caracteres."
          value="ABCD"
        />,
        [tokens],
      ),
    );
    expect(editor()).toHaveProp('accessibilityHint', 'Acorta el texto a 3 caracteres.');
  } finally {
    locale.mockRestore();
  }
});

it('S30 hides the label from view and keeps it as the field name', async () => {
  await renderFields(<KiTextarea label="Instructions" labelHidden />, [tokens]);
  expect(screen.queryByText('Instructions')).toBeNull();
  expect(editor()).toBeOnTheScreen();
});

it('S6 S18 places the decorative error glyph and character count in a wrapping message row', async () => {
  await renderFields(<KiTextarea label="Instructions" value="four" maxlength={3} showCount />, [
    tokens,
  ]);
  const message = screen.getByText('Shorten the text to fit the character limit.');
  const count = screen.getByText('4 / 3');
  expect(message.parent?.parent).toBe(count.parent);
  expect(styles(count.parent ?? count)).toMatchObject({ flexDirection: 'row', flexWrap: 'wrap' });
  expect(hosts('RNSVGSvgView')).toHaveLength(1);
  expect(editor()).toHaveProp('value', 'four');
});
