// @spec:280-react-native-forms

import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { KiCheckbox } from '@kimen/react-native/ki-checkbox';
import { KiNumberInput } from '@kimen/react-native/ki-number-input';
import { KiRadio } from '@kimen/react-native/ki-radio';
import { KiRadioGroup } from '@kimen/react-native/ki-radio-group';
import { KiTextarea } from '@kimen/react-native/ki-textarea';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as checkbox } from '@kimen/react-native/theme/onmars/ki-checkbox';
import { tokens as numberInput } from '@kimen/react-native/theme/onmars/ki-number-input';
import { tokens as radio } from '@kimen/react-native/theme/onmars/ki-radio';
import { tokens as radioGroup } from '@kimen/react-native/theme/onmars/ki-radio-group';
import { tokens as textarea } from '@kimen/react-native/theme/onmars/ki-textarea';
import { fields, renderFields } from './fields-support.js';
import { renderThemed, state, styles } from './support.js';
import { Platform } from 'react-native';
import { KiInput } from '@kimen/react-native/ki-input';
import { tokens as input } from '@kimen/react-native/theme/onmars/ki-input';

it('S1 routes accessibility tap through the guarded activation exactly once', async () => {
  const change = jest.fn();
  await renderFields(<KiCheckbox onChange={change}>Europe</KiCheckbox>, [checkbox]);
  await fireEvent(screen.getByRole('checkbox', { name: 'Europe' }), 'accessibilityTap');
  expect(change.mock.calls).toEqual([[{ checked: true }]]);
});

it('S2 leaves selection alone when the platform moves focus', async () => {
  const change = jest.fn();
  await renderFields(
    <KiRadioGroup label="Regions" value="eu" onChange={change}>
      <KiRadio value="eu">Europe</KiRadio>
      <KiRadio value="am">Americas</KiRadio>
    </KiRadioGroup>,
    [radio, radioGroup],
  );
  const target = screen.getByRole('radio', { name: 'Americas' });
  expect(target).toHaveProp('focusable', true);
  await fireEvent(target, 'focus');
  expect(state(target).checked).toBe(false);
  expect(state(screen.getByRole('radio', { name: 'Europe' })).checked).toBe(true);
  expect(change).not.toHaveBeenCalled();
  await fireEvent.press(target);
  expect(change).toHaveBeenCalledWith({ value: 'am' });
});

it('S3 increases the minimum editor height at 200 percent without opting out of text scaling', async () => {
  const field = <KiTextarea label="Shipping instructions" rows={3} />;
  const view = await renderFields(field, [textarea], {
    theme: (options) => selectNativeTheme({ ...options, fontScale: 1 }),
  });
  const editor = () => screen.getByLabelText('Shipping instructions');
  const before = Number(styles(editor()).minHeight);
  await view.rerender(
    fields(field, [textarea], {
      theme: (options) => selectNativeTheme({ ...options, fontScale: 2 }),
    }),
  );
  expect(styles(editor()).minHeight).toBeGreaterThan(before);
  expect(editor().props.allowFontScaling).not.toBe(false);
  expect(screen.getByText('Shipping instructions').props.allowFontScaling).not.toBe(false);
});

it('S4 permits the native increment action even when steppers are hidden', async () => {
  const change = jest.fn();
  await renderFields(<KiNumberInput label="Seats" min={1} max={4} value={3} onChange={change} />, [
    numberInput,
  ]);
  const editor = screen.getByLabelText('Seats');
  expect(editor).toHaveProp('accessibilityActions', [{ name: 'decrement' }, { name: 'increment' }]);
  await fireEvent(editor, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
  expect(change.mock.calls).toEqual([[{ value: 4 }]]);
});

it.each(['ios', 'android'] as const)(
  'S6 leaves the iOS line box to UIKit so a single-line %s value centres and grows',
  async (os) => {
    jest.replaceProperty(Platform, 'OS', os);
    await renderThemed(
      <>
        <KiInput label="Name" value="Ada" />
        <KiTextarea label="Notes" value="Long text" />
      </>,
      { groups: [input, textarea] },
    );
    const single = styles(screen.getByDisplayValue('Ada'));
    const multi = styles(screen.getByDisplayValue('Long text'));
    // UIKit draws a single-line field's text on its bottom edge when lineHeight is set.
    if (os === 'ios') expect(single.lineHeight).toBeUndefined();
    else expect(single.lineHeight).toBeGreaterThan(0);
    expect(multi.lineHeight).toBeGreaterThan(0);
  },
);
