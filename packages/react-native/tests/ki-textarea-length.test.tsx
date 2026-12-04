// @native:ki-textarea
// @spec:112-input-variants
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { KiTextarea } from '@kimen/react-native/ki-textarea';
import { tokens } from '@kimen/react-native/theme/onmars/ki-textarea';
import { Platform } from 'react-native';
import { announce } from './support.js';
import { fields, renderFields } from './fields-support.js';

it.each(['android', 'ios'] as const)(
  'S5 S8 S9 defaults to soft editing and applies the native hard cap on %s',
  async (os) => {
    jest.replaceProperty(Platform, 'OS', os);
    const view = await renderFields(<KiTextarea label="Notes" maxlength={3} />, [tokens]);
    const editor = () => screen.getByLabelText('Notes');
    expect(editor().props.maxLength).toBeUndefined();
    await fireEvent.changeText(editor(), 'ABCD');
    expect(editor()).toHaveProp('value', 'ABCD');
    expect(editor()).toHaveProp(
      'accessibilityHint',
      'Shorten the text to fit the character limit.',
    );

    await view.rerender(
      fields(<KiTextarea label="Notes" maxlength={3} maxlengthMode="hard" />, [tokens]),
    );
    expect(editor()).toHaveProp('maxLength', 4);
    expect(editor()).toHaveProp('value', 'ABCD');
    await fireEvent.changeText(editor(), 'AB');
    expect(editor()).toHaveProp('maxLength', 3);
  },
);

it('S2 S10 preserves a host draft through the Android text filter', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await renderFields(
    <KiTextarea label="Notes" maxlength={3} maxlengthMode="hard" showCount value="ABCD" />,
    [tokens],
  );
  const editor = screen.getByLabelText('Notes');
  expect(editor).toHaveProp('maxLength', 4);
  expect(screen.getByText('4 / 3')).toBeOnTheScreen();
  expect(editor).toHaveProp('value', 'ABCD');
  expect(editor).toHaveProp('accessibilityHint', 'Shorten the text to fit the character limit.');
});

it('S4 exposes help and announces when a native edit reaches the limit', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const speak = announce();
  await renderFields(
    <KiTextarea label="Notes" helpText="Keep it short" maxlength={3} showCount />,
    [tokens],
  );
  const editor = screen.getByLabelText('Notes');
  expect(editor).toHaveProp('accessibilityHint', 'Keep it short');
  await fireEvent.changeText(editor, 'ABC');
  expect(speak).toHaveBeenLastCalledWith('3 / 3', { queue: true });
});
