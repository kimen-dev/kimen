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

it('S5 S6 uses the device language for default maximum and minimum error messages', async () => {
  const defaults = new Intl.DateTimeFormat().resolvedOptions();
  const locale = jest.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
    ...defaults,
    locale: 'es-MX',
  });
  try {
    const view = await renderFields(<KiTextarea label="Notes" maxlength={3} minlength={3} />, [
      tokens,
    ]);
    const editor = () => screen.getByLabelText('Notes');
    await fireEvent.changeText(editor(), 'ABCD');
    expect(editor()).toHaveProp(
      'accessibilityHint',
      'Acorta el texto para ajustarte al límite de caracteres.',
    );
    await fireEvent.changeText(editor(), 'AB');
    await fireEvent(editor(), 'blur');
    expect(editor()).toHaveProp('accessibilityHint', 'Escribe al menos 3 caracteres.');

    const customMessage = 'Shorten the text to fit the character limit.';
    await view.rerender(
      fields(
        <KiTextarea label="Notes" maxlength={3} maxlengthErrorText={customMessage} value="ABCD" />,
        [tokens],
      ),
    );
    expect(editor()).toHaveProp('accessibilityHint', customMessage);
  } finally {
    locale.mockRestore();
  }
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

it.each([
  ['soft', 3, 'AX\r\nB', 'AX\nB'],
  ['hard', 5, 'AX\r\nB', 'AX\nB'],
  ['soft', 3, 'AX\r\n\nB', 'AX\n\nB'],
] as const)(
  'S9 S10 keeps the CR/LF boundary intact in %s mode',
  async (mode, maxlength, input, value) => {
    const onInput = jest.fn();
    await renderFields(
      <KiTextarea
        label="Notes"
        value={'A\nB'}
        maxlength={maxlength}
        maxlengthMode={mode}
        onInput={onInput}
      />,
      [tokens],
    );
    const editor = () => screen.getByLabelText('Notes');
    await fireEvent(editor(), 'selectionChange', {
      nativeEvent: { selection: { start: 1, end: 1 } },
    });
    await fireEvent.changeText(editor(), input);

    expect(editor()).toHaveProp('value', value);
    expect(onInput).toHaveBeenCalledTimes(1);
    expect(onInput).toHaveBeenCalledWith({ value });
  },
);

it.each([
  ['CR adjoining a retained LF', 'A\nB', 1, 1, 'X\r', 5, 'AX\nB'],
  ['CR adjoining a retained LF at the limit', 'A\nB', 1, 1, 'X\r', 4, 'AX\nB'],
  ['CRLF at the clipping boundary', 'AB', 1, 1, 'X\r\nY', 4, 'AX\nB'],
  ['a replacement preserves the suffix', 'AyzB', 1, 3, 'X\r\nY', 4, 'AX\nB'],
  ['a surrogate pair cannot fit in one unit', 'AB', 1, 1, 'X😀', 4, 'AXB'],
  ['a surrogate pair fits in two units', 'AB', 1, 1, '😀X', 4, 'A😀B'],
] as const)(
  'S9 S10 fits a paste with %s',
  async (_case, draft, start, end, clip, max, expected) => {
    const onInput = jest.fn();
    await renderFields(
      <KiTextarea
        label="Notes"
        value={draft}
        maxlength={max}
        maxlengthMode="hard"
        showCount
        onInput={onInput}
      />,
      [tokens],
    );
    const editor = () => screen.getByLabelText('Notes');
    await fireEvent(editor(), 'selectionChange', { nativeEvent: { selection: { start, end } } });
    await fireEvent.changeText(editor(), draft.slice(0, start) + clip + draft.slice(end));
    expect(editor()).toHaveProp('value', expected);
    expect(screen.getByText(`${String(expected.length)} / ${String(max)}`)).toBeOnTheScreen();
    expect(onInput).toHaveBeenCalledTimes(1);
    expect(onInput).toHaveBeenCalledWith({ value: expected });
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

it.each([false, true])(
  'S9 S10 anchors paste after a host write (caret moved: %s)',
  async (move) => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const onInput = jest.fn();
    const textarea = (value: string) => (
      <KiTextarea
        label="Notes"
        value={value}
        maxlength={5}
        maxlengthMode="hard"
        onInput={onInput}
      />
    );
    const view = await renderFields(textarea('CDCD'), [tokens]);
    const editor = () => screen.getByLabelText('Notes');
    const start = { start: 0, end: 0 };
    await fireEvent(editor(), 'focus');
    await fireEvent(editor(), 'selectionChange', { nativeEvent: { selection: start } });
    await view.rerender(fields(textarea('ABAB'), [tokens]));
    if (move) {
      await fireEvent(editor(), 'selectionChange', { nativeEvent: { selection: start } });
    }
    const selection = (editor().props.selection as typeof start | undefined) ?? start;
    const offset = selection.start;
    await fireEvent.changeText(editor(), 'ABAB'.slice(0, offset) + 'ABX' + 'ABAB'.slice(offset));

    const fitted = move ? 'AABAB' : 'ABABA';
    expect(editor()).toHaveProp('value', fitted);
    expect(onInput.mock.calls).toEqual([[{ value: fitted }]]);
    expect(editor()).not.toHaveProp('selection', { start: 4, end: 4 });
  },
);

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
