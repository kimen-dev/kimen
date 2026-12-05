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
  'S5 S8 S9 defaults to soft editing and fits hard-mode edits on %s',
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
      fields(
        <KiTextarea label="Notes" maxlength={3} maxlengthMode="hard" helpText="Keep it short" />,
        [tokens],
      ),
    );
    expect(editor().props.maxLength).toBeUndefined();
    expect(editor()).toHaveProp('value', 'ABCD');
    await fireEvent.changeText(editor(), 'AB');
    await fireEvent.changeText(editor(), 'ABCDE');
    expect(editor()).toHaveProp('value', 'ABC');
    expect(editor()).toHaveProp('accessibilityHint', 'Keep it short');
    expect(editor().props.maxLength).toBeUndefined();
  },
);

it('S2 S10 preserves an over-limit host draft on Android', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await renderFields(
    <KiTextarea label="Notes" maxlength={3} maxlengthMode="hard" showCount value="ABCD" />,
    [tokens],
  );
  const editor = screen.getByLabelText('Notes');
  expect(editor.props.maxLength).toBeUndefined();
  expect(screen.getByText('4 / 3')).toBeOnTheScreen();
  expect(editor).toHaveProp('value', 'ABCD');
  expect(editor).toHaveProp('accessibilityHint', 'Shorten the text to fit the character limit.');
});

it('S5 shows and announces the host error for a soft edit beyond the maximum', async () => {
  const message = 'Reduce el texto a tres caracteres.';
  await renderFields(<KiTextarea label="Notes" maxlength={3} errorText={`  ${message}  `} />, [
    tokens,
  ]);
  const editor = () => screen.getByLabelText('Notes');
  await fireEvent.changeText(editor(), 'ABCD');
  expect(editor()).toHaveProp('value', 'ABCD');
  expect(screen.getByText(message)).toBeOnTheScreen();
  expect(editor()).toHaveProp('accessibilityHint', message);
});

it('S5 shows and announces the default length error for a blank override', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const message = 'Shorten the text to fit the character limit.';
  const speak = announce();
  await renderFields(
    <KiTextarea
      label="Notes"
      maxlength={3}
      maxlengthMode="hard"
      maxlengthErrorText=" "
      value="ABCD"
    />,
    [tokens],
  );
  const editor = screen.getByLabelText('Notes');
  expect(editor).toHaveProp('value', 'ABCD');
  expect(screen.getByText(message)).toBeOnTheScreen();
  expect(editor).toHaveProp('accessibilityHint', message);
  expect(speak).toHaveBeenCalledWith(message, { queue: true });
});

it.each(['android', 'ios'] as const)(
  'S8 S9 pastes CRLF before applying the hard length limit on %s',
  async (os) => {
    jest.replaceProperty(Platform, 'OS', os);
    const onInput = jest.fn();
    await renderFields(
      <KiTextarea label="Notes" maxlength={3} maxlengthMode="hard" showCount onInput={onInput} />,
      [tokens],
    );
    const editor = () => screen.getByLabelText('Notes');
    const clipboard = 'A\r\nB';
    const platformLimit: unknown = editor().props.maxLength;
    // Model a raw length filter running before the native change callback.
    const input = typeof platformLimit === 'number' ? clipboard.slice(0, platformLimit) : clipboard;
    await fireEvent.changeText(editor(), input);
    expect(editor()).toHaveProp('value', 'A\nB');
    expect(screen.getByText('3 / 3')).toBeOnTheScreen();
    expect(onInput).toHaveBeenCalledTimes(1);
    expect(onInput).toHaveBeenCalledWith({ value: 'A\nB' });
    expect(platformLimit).toBeUndefined();
  },
);

it.each(['android', 'ios'] as const)(
  'S10 counts CRLF as one unit and fits a replacement at the limit on %s',
  async (os) => {
    jest.replaceProperty(Platform, 'OS', os);
    const onInput = jest.fn();
    await renderFields(
      <KiTextarea
        label="Notes"
        maxlength={3}
        maxlengthMode="hard"
        showCount
        value={'A\r\nB'}
        onInput={onInput}
      />,
      [tokens],
    );
    const editor = () => screen.getByLabelText('Notes');
    expect(editor()).toHaveProp('value', 'A\nB');
    expect(editor().props.maxLength).toBeUndefined();
    expect(screen.getByText('3 / 3')).toBeOnTheScreen();
    expect(editor().props.accessibilityHint).toBeUndefined();
    expect(screen.queryByText('Shorten the text to fit the character limit.')).toBeNull();

    await fireEvent(editor(), 'selectionChange', {
      nativeEvent: { selection: { start: 2, end: 3 } },
    });
    await fireEvent.changeText(editor(), 'A\r\nCD');
    expect(editor()).toHaveProp('value', 'A\nC');
    expect(screen.getByText('3 / 3')).toBeOnTheScreen();
    expect(onInput).toHaveBeenCalledTimes(1);
    expect(onInput).toHaveBeenCalledWith({ value: 'A\nC' });
  },
);

it.each(['android', 'ios'] as const)(
  'S8 S9 S10 limits native replacement edits in a host-supplied draft on %s',
  async (os) => {
    jest.replaceProperty(Platform, 'OS', os);
    const onInput = jest.fn();
    const textarea = (value: string) => (
      <KiTextarea
        label="Notes"
        maxlength={3}
        maxlengthMode="hard"
        value={value}
        onInput={onInput}
      />
    );
    const view = await renderFields(textarea('AB'), [tokens]);
    await view.rerender(fields(textarea('ABCDE'), [tokens]));
    const editor = () => screen.getByLabelText('Notes');
    expect(editor()).toHaveProp('value', 'ABCDE');

    await fireEvent(editor(), 'selectionChange', {
      nativeEvent: { selection: { start: 4, end: 5 } },
    });
    await fireEvent.changeText(editor(), 'ABCDX');
    expect(editor()).toHaveProp('value', 'ABCDE');
    expect(onInput).not.toHaveBeenCalled();

    await fireEvent.changeText(editor(), 'ABCD');
    expect(editor()).toHaveProp('value', 'ABCD');
    expect(onInput).toHaveBeenLastCalledWith({ value: 'ABCD' });

    await fireEvent(editor(), 'selectionChange', {
      nativeEvent: { selection: { start: 3, end: 4 } },
    });
    await fireEvent.changeText(editor(), 'ABC😀');
    expect(editor()).toHaveProp('value', 'ABCD');
    expect(onInput).toHaveBeenCalledTimes(1);

    await fireEvent(editor(), 'selectionChange', {
      nativeEvent: { selection: { start: 1, end: 4 } },
    });
    await fireEvent.changeText(editor(), 'A😀B');
    expect(editor()).toHaveProp('value', 'A😀');
    expect(onInput.mock.calls).toEqual([[{ value: 'ABCD' }], [{ value: 'A😀' }]]);

    await view.rerender(fields(textarea('ABCDEF'), [tokens]));
    await fireEvent(editor(), 'selectionChange', {
      nativeEvent: { selection: { start: 0, end: 5 } },
    });
    await fireEvent.changeText(editor(), 'ABCZTF');
    expect(editor()).toHaveProp('value', 'ABF');
    expect(onInput).toHaveBeenLastCalledWith({ value: 'ABF' });
  },
);

it.each(['android', 'ios'] as const)(
  'S9 uses the current selection after switching length modes on %s',
  async (os) => {
    jest.replaceProperty(Platform, 'OS', os);
    const onInput = jest.fn();
    const textarea = (maxlengthMode: 'soft' | 'hard') => (
      <KiTextarea
        label="Notes"
        value="ABCDEF"
        maxlength={3}
        maxlengthMode={maxlengthMode}
        onInput={onInput}
      />
    );
    const view = await renderFields(textarea('hard'), [tokens]);
    const editor = () => screen.getByLabelText('Notes');
    await fireEvent(editor(), 'selectionChange', {
      nativeEvent: { selection: { start: 0, end: 5 } },
    });
    await view.rerender(fields(textarea('soft'), [tokens]));
    await fireEvent(editor(), 'selectionChange', {
      nativeEvent: { selection: { start: 3, end: 5 } },
    });
    await view.rerender(fields(textarea('hard'), [tokens]));
    await fireEvent.changeText(editor(), 'ABCZTF');
    expect(editor()).toHaveProp('value', 'ABCDEF');
    expect(onInput).not.toHaveBeenCalled();
  },
);

it('S9 does not split a shared surrogate when native selection is unavailable', async () => {
  const onInput = jest.fn();
  await renderFields(
    <KiTextarea
      label="Notes"
      maxlength={4}
      maxlengthMode="hard"
      value="ABC😀Z"
      onInput={onInput}
    />,
    [tokens],
  );
  // The two supplementary characters share a low surrogate, so comparing
  // the strings alone identifies a suffix beginning inside a character.
  await fireEvent.changeText(screen.getByLabelText('Notes'), 'A123\u{1FA00}Z');
  expect(screen.getByLabelText('Notes')).toHaveProp('value', 'A12Z');
  expect(onInput).toHaveBeenCalledWith({ value: 'A12Z' });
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
