// @native:ki-textarea
// @spec:112-input-variants
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { KiTextarea } from '@kimen/react-native/ki-textarea';
import { tokens } from '@kimen/react-native/theme/onmars/ki-textarea';
import { Platform } from 'react-native';
import { announce } from './support.js';
import { fields, renderFields } from './fields-support.js';

it('S8 S9 delegates paste after a batched text edit and caret movement', async () => {
  const onInput = jest.fn();
  await renderFields(
    <KiTextarea label="Notes" value="BAB" maxlength={5} maxlengthMode="hard" onInput={onInput} />,
    [tokens],
  );
  const editor = () => screen.getByLabelText('Notes');
  await fireEvent(editor(), 'selectionChange', {
    nativeEvent: { selection: { start: 0, end: 0 } },
  });
  await act(async () => {
    await fireEvent.changeText(editor(), 'ABAB');
    await fireEvent(editor(), 'selectionChange', {
      nativeEvent: { selection: { start: 1, end: 1 } },
    });
  });

  const limit: unknown = editor().props.maxLength;
  const clipboard = 'BAX';
  const inserted = typeof limit === 'number' ? clipboard.slice(0, limit - 4) : clipboard;
  await fireEvent.changeText(editor(), `A${inserted}BAB`);

  expect(editor()).toHaveProp('value', 'ABBAB');
  expect(onInput.mock.calls).toEqual([[{ value: 'ABAB' }], [{ value: 'ABBAB' }]]);
  expect(limit).toBe(5);
});

it.each(['android', 'ios'] as const)(
  'S5 S8 defaults to soft editing and uses the platform limit in hard mode on %s',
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
    expect(editor()).toHaveProp('maxLength', 4);
    expect(editor()).toHaveProp('value', 'ABCD');
    await fireEvent.changeText(editor(), 'ABC');
    expect(editor()).toHaveProp('value', 'ABC');
    expect(editor()).toHaveProp('maxLength', 3);
    expect(editor()).toHaveProp('accessibilityHint', 'Keep it short');
  },
);

it('S2 S10 passes an over-limit host draft to TextInput and reports the error on Android', async () => {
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

it.each(['android', 'ios'] as const)(
  'S10 displays and lets the user shorten a host draft on %s',
  async (os) => {
    jest.replaceProperty(Platform, 'OS', os);
    const onInput = jest.fn();
    const field = (value: string) => (
      <KiTextarea
        label="Notes"
        value={value}
        maxlength={3}
        maxlengthMode="hard"
        showCount
        onInput={onInput}
      />
    );
    const view = await renderFields(field('AB'), [tokens]);
    const editor = () => screen.getByLabelText('Notes');
    await view.rerender(fields(field('ABCD'), [tokens]));

    const draft = editor().props.value as string;
    const ceiling = editor().props.maxLength as number;
    const displayed = os === 'android' ? draft.slice(0, ceiling) : draft;
    expect(displayed).toBe('ABCD');
    expect(screen.getByText('4 / 3')).toBeOnTheScreen();
    expect(editor()).toHaveProp(
      'accessibilityHint',
      'Shorten the text to fit the character limit.',
    );
    const backspaceCapacity = ceiling - displayed.length + 1;
    if (os === 'android' || backspaceCapacity > 0) {
      await fireEvent.changeText(editor(), displayed.slice(0, -1));
    }

    expect(editor()).toHaveProp('value', 'ABC');
    expect(editor()).toHaveProp('maxLength', 3);
    expect(screen.getByText('3 / 3')).toBeOnTheScreen();
    expect(editor().props.accessibilityHint).toBeUndefined();
    expect(onInput.mock.calls).toEqual([[{ value: 'ABC' }]]);
  },
);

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

it('S29 replaces {max} in the soft maximum message', async () => {
  await renderFields(
    <KiTextarea
      label="Notes"
      maxlength={3}
      maxlengthErrorText="Raccourcissez le texte à {max} caractères."
    />,
    [tokens],
  );
  const editor = () => screen.getByLabelText('Notes');
  await fireEvent.changeText(editor(), 'ABCD');
  expect(editor()).toHaveProp('accessibilityHint', 'Raccourcissez le texte à 3 caractères.');
});

it.each(['android', 'ios'] as const)(
  'S9 S10 normalizes CRLF after the platform applies the hard limit on %s',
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
    expect(editor()).toHaveProp('value', 'A\n');
    expect(screen.getByText('2 / 3')).toBeOnTheScreen();
    expect(onInput.mock.calls).toEqual([[{ value: 'A\n' }]]);
    expect(platformLimit).toBe(3);
  },
);

it.each([
  ['AX\r\nB', 'AX\nB'],
  ['AX\r\n\nB', 'AX\n\nB'],
] as const)('S9 S10 keeps the complete soft edit while normalizing %j', async (input, value) => {
  const onInput = jest.fn();
  await renderFields(
    <KiTextarea
      label="Notes"
      value={'A\nB'}
      maxlength={3}
      maxlengthMode="soft"
      onInput={onInput}
    />,
    [tokens],
  );
  const editor = () => screen.getByLabelText('Notes');
  await fireEvent.changeText(editor(), input);

  expect(editor()).toHaveProp('value', value);
  expect(onInput).toHaveBeenCalledTimes(1);
  expect(onInput).toHaveBeenCalledWith({ value });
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
