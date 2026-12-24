// @native:ki-number-input
// @spec:091-ki-number-input

import { KiForm } from '@kimen/react-native/ki-form';
import { tokens as formTokens } from '@kimen/react-native/theme/onmars/ki-form';
import { renderThemed, themed } from './support.js';
import { KiFormFieldset } from '@kimen/react-native/ki-form';
import { renderAuthoredForm } from './authored-form-support.js';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { I18nManager } from 'react-native';

import { KiNumberInput } from '@kimen/react-native/ki-number-input';
import type { KiNumberInputProps } from '@kimen/react-native/ki-number-input';
import { tokens } from '@kimen/react-native/theme/onmars/ki-number-input';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { fields, renderFields } from './fields-support.js';
import { first, announce, hosts, state, styles } from './support.js';

const editor = () => screen.getByLabelText('Seats');
const increment = () => screen.getByRole('button', { name: 'Increase Seats' });
const decrement = () => screen.getByRole('button', { name: 'Decrease Seats' });

function Controlled(options: KiNumberInputProps) {
  const [value, setValue] = useState(options.value);
  return (
    <KiNumberInput
      {...options}
      {...(value === undefined ? { value: undefined } : { value })}
      onChange={(detail) => {
        setValue(detail.value);
        options.onChange?.(detail);
      }}
    />
  );
}

it('S1 S3 S4 steps once, in callback order, and disables the reached bound', async () => {
  const events: unknown[] = [];
  await renderFields(
    <Controlled
      label="Seats"
      value={3}
      min={1}
      max={4}
      steppers
      unit="seats"
      helpText="Team size"
      onInput={(detail) => events.push(['input', detail.value])}
      onChange={(detail) => events.push(['change', detail.value])}
    />,
    [tokens],
  );
  expect(editor()).toHaveProp('accessibilityValue', { min: 1, max: 4, now: 3, text: '3 seats' });
  expect(editor()).toHaveProp('accessibilityHint', 'Team size · seats');
  expect(screen.getAllByRole('button')).toEqual([decrement(), increment()]);
  await fireEvent.press(increment());
  expect(events).toEqual([
    ['input', 4],
    ['change', 4],
  ]);
  expect(editor()).toHaveProp('value', '4');
  expect(state(increment()).disabled).toBe(true);
  await fireEvent(increment(), 'accessibilityTap');
  expect(events).toHaveLength(2);
  await fireEvent(editor(), 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
  expect(events).toEqual([
    ['input', 4],
    ['change', 4],
    ['input', 3],
    ['change', 3],
  ]);
});

it.each([
  ['-3', 1, 'Value adjusted to the minimum of 1.'],
  ['85', 50, 'Value adjusted to the maximum of 50.'],
])('S5 clamps %s on commit and announces the adjusted bound', async (text, value, message) => {
  const spoken = announce();
  const events: unknown[] = [];
  await renderFields(
    <Controlled
      label="Seats"
      min={1}
      max={50}
      value={3}
      onInput={(detail) => events.push(['input', detail.value])}
      onChange={(detail) => events.push(['change', detail.value])}
    />,
    [tokens],
  );
  await fireEvent(editor(), 'focus');
  await fireEvent.changeText(editor(), text);
  expect(editor()).toHaveProp('value', text);
  await fireEvent(editor(), 'blur');
  expect(editor()).toHaveProp('value', String(value));
  expect(events).toEqual([
    ['input', Number(text)],
    ['input', value],
    ['change', value],
  ]);
  expect(spoken).toHaveBeenCalledWith(message, { queue: true });
  expect(screen.getByText(message)).toBeOnTheScreen();
  await fireEvent.changeText(editor(), '4');
  expect(screen.queryByText(message)).toBeNull();
});

it('S2 S6 S15 keeps an invalid draft and commits a locale-aware percent as a plain number', async () => {
  const change = jest.fn();
  const format = { style: 'percent', maximumFractionDigits: 1 } as const;
  await renderFields(
    <Controlled
      label="Seats"
      lang="de-DE"
      format={format}
      value={0.3}
      unit="seats"
      onChange={change}
    />,
    [tokens],
  );
  expect(screen.getByText('seats')).toBeOnTheScreen();
  expect(screen.queryAllByRole('button')).toHaveLength(0);
  await fireEvent(editor(), 'focus');
  await fireEvent.changeText(editor(), 'oops');
  await fireEvent(editor(), 'blur');
  expect(editor()).toHaveProp('value', 'oops');
  expect(editor()).toHaveProp('accessibilityHint', 'Enter a number. · seats');
  await fireEvent(editor(), 'focus');
  await fireEvent.changeText(editor(), '12,5');
  await fireEvent(editor(), 'blur');
  expect(change).toHaveBeenLastCalledWith({ value: 0.125 });
  expect(editor().props.value).toMatch(/12,5\s?%/u);
  expect(screen.queryByText('Enter a number.')).toBeNull();
});

it('S10 S11 S12 S13 S14 styles logical touch targets and focus without motion', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const control = <KiNumberInput label="Seats" value={3} steppers unit="seats" />;
  const view = await renderFields(control, [tokens], {
    density: 'touch',
    tokens: { 'ki-number-input-stepper-bg': '#123456' },
  });
  const button = increment();
  expect(styles(button)).toMatchObject({ minHeight: 44, minWidth: 44, backgroundColor: '#123456' });
  expect(styles(editor()).writingDirection).toBe('rtl');
  const row = () => first(hosts('View').filter((node) => styles(node).borderRadius !== undefined));
  await fireEvent(editor(), 'focus');
  expect(styles(row()).outlineWidth).toBeGreaterThan(0);
  expect(styles(row()).transform).toBeUndefined();
  await view.rerender(fields(control, [tokens], { scheme: 'dark' }));
  expect(styles(button).backgroundColor).not.toBe('#123456');
});

it('S3 step actions do not create a pending edit when the host declines the value', async () => {
  const change = jest.fn();
  const edit = jest.fn();
  await renderFields(
    <KiNumberInput label="Seats" value={3} min={1} max={5} onChange={change} onInput={edit} />,
    [tokens],
  );
  await fireEvent(editor(), 'focus');
  await fireEvent(editor(), 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
  await fireEvent(editor(), 'blur');
  expect(edit.mock.calls).toEqual([[{ value: 4 }]]);
  expect(change.mock.calls).toEqual([[{ value: 4 }]]);
  expect(editor()).toHaveProp('value', '3');
});

it('S7 S8 blocks an empty required number and resets its uncontrolled value', async () => {
  const named = { name: 'quantity', defaultValue: 3 };
  const form = await renderAuthoredForm(
    <KiNumberInput {...named} label="Quantity" required errorText="Enter a quantity" />,
    [tokens],
  );
  const input = screen.getByLabelText('Quantity', { exact: false });
  expect(await form.entries()).toEqual([['quantity', 3]]);
  await fireEvent.changeText(input, '');
  await form.submit();
  expect(form.submitted).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Quantity: Enter a quantity' })).toBeTruthy();
  await form.reset();
  expect(await form.entries()).toEqual([['quantity', 3]]);
});

it('S9 inherits disabled fieldset state and contributes no form entry', async () => {
  const form = await renderAuthoredForm(
    <KiFormFieldset disabled>
      <KiNumberInput {...{ name: 'choice' }} label="Choice" value={3} required />
    </KiFormFieldset>,
    [tokens],
  );
  expect(state(screen.getByLabelText('Choice', { exact: false })).disabled).toBe(true);
  await form.submit();
  expect(form.submitted).toHaveBeenCalledWith({ values: {} });
});

it('S7 respects an explicitly empty controlled number when the host declines a step', async () => {
  const change = jest.fn();
  const form = await renderAuthoredForm(
    <KiNumberInput
      name="seats"
      label="Seats"
      value={undefined}
      required
      steppers
      onChange={change}
    />,
    [tokens],
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Increase Seats' }));
  expect(change).toHaveBeenCalledWith({ value: 1 });
  await form.submit();
  expect(form.submitted).not.toHaveBeenCalled();
  expect(await form.entries()).toEqual([]);
});

it('S7 blocks out-of-range drafts until the visible editor value is corrected', async () => {
  const form = await renderAuthoredForm(
    <KiNumberInput
      name="quantity"
      label="Quantity"
      min={1}
      max={10}
      errorText="Enter 1 through 10"
    />,
    [tokens],
  );
  const input = screen.getByLabelText('Quantity');
  for (const invalid of ['0', '100']) {
    await fireEvent.changeText(input, invalid);
    expect(input.props.value).toBe(invalid);
    await form.submit();
    expect(form.submitted).not.toHaveBeenCalled();
    expect(await form.entries()).toEqual([]);
  }
  await fireEvent(input, 'blur');
  expect(input.props.value).toBe('10');
  await form.submit();
  expect(form.submitted).toHaveBeenCalledWith({ values: { quantity: 10 } });
});

it('S7 validates the displayed controlled number when a bound changes', async () => {
  const submit = jest.fn();
  const groups = [tokens, formTokens];
  const form = (max: number) => (
    <KiForm onKiSubmit={submit}>
      <KiNumberInput
        name="quantity"
        label="Quantity"
        value={100}
        max={max}
        errorText="Outside the range"
      />
    </KiForm>
  );
  const view = await renderThemed(form(150), { groups });
  await view.rerender(themed(form(10), { groups }));
  expect(screen.getByLabelText('Quantity').props.value).toBe('100');
  await fireEvent.press(screen.getByRole('button', { name: 'Submit' }));
  expect(submit).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Quantity: Outside the range' })).toBeTruthy();
});

it('S3 paints shared focus independently on either enabled stepper', async () => {
  await renderFields(<KiNumberInput label="Seats" value={3} steppers />, [tokens], {
    tokens: { 'ki-focus-ring-color': '#226699' },
  });
  for (const stepper of [decrement, increment]) {
    expect(styles(stepper()).outlineWidth).toBeUndefined();
    await fireEvent(stepper(), 'focus');
    expect(styles(stepper())).toMatchObject({ outlineColor: '#226699', outlineWidth: 2 });
    await fireEvent(stepper(), 'blur');
    expect(styles(stepper()).outlineWidth).toBeUndefined();
  }
});

it('S16 leaves the number editor room beside a long unit', async () => {
  const unit = 'milliseconds per calculation';
  await renderFields(<KiNumberInput label="Seats" value={12500} unit={unit} steppers />, [tokens]);
  expect(styles(editor()).flex).toBe(1);
  expect(Number.parseFloat(String(styles(screen.getByText(unit)).maxWidth))).toBeCloseTo(100 / 3);
});

it('S17 hides the label from view and keeps it as the field name', async () => {
  await renderFields(<KiNumberInput label="Seats" labelHidden value={3} />, [tokens]);
  expect(screen.queryByText('Seats')).toBeNull();
  expect(editor()).toBeOnTheScreen();
});

it('S2 S4 describes the unit before a value is entered', async () => {
  await renderFields(<KiNumberInput label="Seats" unit="seats" />, [tokens]);
  expect(editor()).toHaveProp('accessibilityHint', 'seats');
});

it.each([false, true])(
  'S3 S14 gives the stepper press feedback with reduced motion=%s',
  async (reducedMotion) => {
    await renderFields(<KiNumberInput label="Seats" value={3} steppers />, [tokens], {
      theme: (options) => selectNativeTheme({ ...options, reducedMotion }),
    });
    const base = styles(increment()).backgroundColor;
    await fireEvent(increment(), 'pressIn');
    expect(styles(increment()).backgroundColor).not.toBe(base);
    expect(styles(increment()).transform).toEqual(reducedMotion ? undefined : [{ scale: 0.98 }]);
    await fireEvent(increment(), 'pressOut');
    expect(styles(increment()).backgroundColor).toBe(base);
  },
);

it('S5 S7 commits the clamped draft before implicit form submission on Enter', async () => {
  const change = jest.fn();
  const authored = await renderAuthoredForm(
    <KiNumberInput label="Seats" name="seats" min={1} max={10} onChange={change} />,
    [tokens],
  );
  await fireEvent.changeText(editor(), '15');
  await fireEvent(editor(), 'submitEditing');
  expect(editor()).toHaveProp('value', '10');
  expect(change.mock.calls).toEqual([[{ value: 10 }]]);
  expect(authored.submitted).toHaveBeenCalledWith({ values: { seats: 10 } });
  await fireEvent(editor(), 'blur');
  expect(change).toHaveBeenCalledTimes(1);
  expect(authored.submitted).toHaveBeenCalledTimes(1);
});

it('S18 dims the label of a disabled control', async () => {
  const theme = { groups: [tokens], tokens: { 'ki-text-base-em': '#abcdef' } };
  const view = await renderThemed(<KiNumberInput label="Quality" />, theme);
  expect(styles(screen.getByText('Quality')).color).not.toBe('#abcdef');
  await view.rerender(themed(<KiNumberInput label="Quality" disabled />, theme));
  expect(styles(screen.getByText('Quality')).color).toBe('#abcdef');
});
