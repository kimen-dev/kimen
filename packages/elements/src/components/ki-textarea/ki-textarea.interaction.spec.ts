// @spec:112-input-variants
// @spec:004-ki-textarea
// @spec:156-field-custom-error
import { expect, it, vi } from 'vitest';
import { KiTextarea } from './ki-textarea';

vi.mock('@stencil/core', () => ({
  AttachInternals: () => vi.fn(),
  AttrDeserialize: () => vi.fn(),
  Component: () => vi.fn(),
  Element: () => vi.fn(),
  Listen: () => vi.fn(),
  Prop: () => vi.fn(),
  State: () => vi.fn(),
  Watch: () => vi.fn(),
}));

const trustedEvent = { isTrusted: true };

function textareaFixture() {
  const field = new KiTextarea();
  const handlers = field as unknown as {
    handleInput(event: InputEvent): void;
    handlePaste(event: ClipboardEvent): void;
    handleBeforeInput(event: InputEvent): void;
    handleBlur(event: Pick<FocusEvent, 'isTrusted'>): void;
    valueChanged(): void;
    customErrorChanged(): void;
  };
  const host = {
    dispatchEvent: vi.fn(),
    getAttribute: vi.fn<(name: string) => string | null>(),
    setAttribute: vi.fn(),
    removeAttribute: vi.fn(),
    matches: vi.fn<(selector: string) => boolean>(),
  };
  const control = {
    value: '',
    selectionStart: 0,
    selectionEnd: 0,
    setSelectionRange: vi.fn(),
    validity: { customError: false, valueMissing: false, tooShort: false, tooLong: false },
    validationMessage: '',
    setCustomValidity: vi.fn(),
  };
  const internals = {
    setFormValue: vi.fn(),
    setValidity: vi.fn(),
    validity: { valid: false },
    validationMessage: '',
    states: { add: vi.fn(), delete: vi.fn() },
  };
  Reflect.set(field, 'host', host);
  Reflect.set(field, 'textarea', control);
  Reflect.set(field, 'internals', internals);
  return { field, handlers, host, control, internals };
}

function pasteEvent(text: string, isTrusted = true): ClipboardEvent {
  const event = new Event('paste', { cancelable: true });
  return Object.assign(Object.defineProperty(event, 'isTrusted', { value: isTrusted }), {
    clipboardData: { getData: () => text },
  }) as unknown as ClipboardEvent;
}

function editingEvent(type: string, inputType: string, data: string | null = null): InputEvent {
  const event = new Event(type, { cancelable: type === 'beforeinput' });
  return Object.assign(Object.defineProperty(event, 'isTrusted', { value: true }), {
    inputType,
    data,
  }) as InputEvent;
}

function pasteInto(
  fixture: ReturnType<typeof textareaFixture>,
  clipboard: string,
  nativeText: string,
  nativeCaret = nativeText.length,
) {
  const { control, handlers } = fixture;
  handlers.handlePaste(pasteEvent(clipboard));
  const before = editingEvent('beforeinput', 'insertFromPaste');
  handlers.handleBeforeInput(before);
  if (!before.defaultPrevented) {
    control.value = nativeText;
    control.selectionStart = control.selectionEnd = nativeCaret;
    handlers.handleInput(editingEvent('input', 'insertFromPaste'));
  }
  return before;
}

it('S8 S9 leaves clipping to a paste that clears beforeinput cancellation', () => {
  const { field, handlers, control } = textareaFixture();
  field.maxlength = 3;
  field.maxlengthMode = 'hard';
  const clipboard = pasteEvent('ABCD');

  handlers.handlePaste(clipboard);

  expect(clipboard.defaultPrevented).toBe(false);
  expect(control.value).toBe('');
  const before = editingEvent('beforeinput', 'insertFromPaste');
  handlers.handleBeforeInput(before);
  before.preventDefault();
  expect(control.value).toBe('');
  expect(field.value).toBe('');
});

it.for([
  ['native fit', 'ABC', []],
  ['different browser fit', 'ABCD', [[3, 3]]],
] as const)('S9 applies the accepted paste once with %s', ([, nativeText, selectionChanges]) => {
  const fixture = textareaFixture();
  const { field, control, internals } = fixture;
  field.maxlength = 3;
  field.maxlengthMode = 'hard';

  expect(pasteInto(fixture, 'ABCD', nativeText, nativeText.length).defaultPrevented).toBe(false);

  expect(control.value).toBe('ABC');
  expect(field.value).toBe('ABC');
  expect(internals.setFormValue).toHaveBeenCalledExactlyOnceWith('ABC');
  expect(control.setSelectionRange.mock.calls).toEqual(selectionChanges);
});

it.for([
  [5, 3, 'ABC'],
  [3, 5, 'ABCDE'],
] as const)(
  'S8 S9 applies live paste limits when the maximum changes from %i to %i',
  ([initial, maximum, result]) => {
    const { field, handlers, control, internals } = textareaFixture();
    field.maxlength = initial;
    field.maxlengthMode = 'hard';
    field.value = 'A';
    handlers.valueChanged();
    control.selectionStart = control.selectionEnd = 1;

    handlers.handlePaste(pasteEvent('BCDE'));
    handlers.handleBeforeInput(editingEvent('beforeinput', 'insertFromPaste'));

    field.maxlength = maximum;
    field.minlength = maximum + 1;
    control.value = result;
    control.selectionStart = control.selectionEnd = result.length;
    handlers.handleInput(editingEvent('input', 'insertFromPaste'));

    expect(control.value).toBe(result);
    expect(field.value).toBe(result);
    expect(internals.setFormValue).toHaveBeenLastCalledWith(result);
    expect(internals.setValidity).toHaveBeenLastCalledWith(
      expect.objectContaining({ tooShort: true, tooLong: false }),
      expect.any(String),
      control,
    );
  },
);

it.for([
  ['ABXY', 4, 'ABXY', []],
  ['ABXYZZ', 6, 'ABXY', [[4, 4]]],
] as const)(
  'S9 uses the moved selection when the browser inserts %s',
  ([native, caret, result, selectionChanges]) => {
    const { field, handlers, control, internals } = textareaFixture();
    field.maxlength = 4;
    field.maxlengthMode = 'hard';
    field.value = 'ABCD';
    handlers.valueChanged();
    control.selectionEnd = 2;

    handlers.handlePaste(pasteEvent('XYZZ'));
    handlers.handleBeforeInput(editingEvent('beforeinput', 'insertFromPaste'));
    // An ancestor moves the selection from AB to CD before the browser edits.
    control.selectionStart = 2;
    control.selectionEnd = 4;
    control.value = native;
    control.selectionStart = control.selectionEnd = caret;
    handlers.handleInput(editingEvent('input', 'insertFromPaste'));

    expect(field.value).toBe(result);
    expect(control.value).toBe(result);
    expect(control.setSelectionRange.mock.calls).toEqual(selectionChanges);
    expect(internals.setFormValue).toHaveBeenLastCalledWith(result);
  },
);

it.for(['CXY', 'CXYZ', null])(
  'S9 corrects a shared-prefix paste when the native payload is %s',
  (data) => {
    const { field, handlers, control } = textareaFixture();
    field.maxlength = 4;
    field.maxlengthMode = 'hard';
    field.value = 'ABCD';
    handlers.valueChanged();
    control.selectionEnd = 2;
    handlers.handlePaste(pasteEvent('CXYZ'));
    handlers.handleBeforeInput(editingEvent('beforeinput', 'insertFromPaste'));

    control.value = 'ABCXY';
    control.selectionStart = control.selectionEnd = 5;
    handlers.handleInput(editingEvent('input', 'insertFromPaste', data));

    expect(field.value).toBe('ABCX');
    expect(control.setSelectionRange).toHaveBeenCalledExactlyOnceWith(4, 4);
  },
);

it('S9 collapses the moved selection when an unchanged paste emits no input', () => {
  vi.useFakeTimers();
  try {
    const { field, handlers, control } = textareaFixture();
    field.maxlength = 4;
    field.maxlengthMode = 'hard';
    field.value = 'ABCD';
    handlers.valueChanged();
    control.selectionEnd = 2;
    handlers.handlePaste(pasteEvent('CDZZ'));
    handlers.handleBeforeInput(editingEvent('beforeinput', 'insertFromPaste'));
    control.selectionStart = 2;
    control.selectionEnd = 4;

    vi.runAllTimers();

    expect(control.value).toBe('ABCD');
    expect(control.setSelectionRange).toHaveBeenCalledExactlyOnceWith(4, 4);
  } finally {
    vi.useRealTimers();
  }
});

it('S9 S20 does not apply an old paste fit after the host replaces the draft in beforeinput', () => {
  const { field, handlers, control } = textareaFixture();
  field.maxlength = 3;
  field.maxlengthMode = 'hard';
  field.value = 'A';
  handlers.valueChanged();
  control.selectionStart = control.selectionEnd = 1;

  handlers.handlePaste(pasteEvent('CDE'));
  handlers.handleBeforeInput(editingEvent('beforeinput', 'insertFromPaste'));

  field.value = 'B';
  handlers.valueChanged();
  control.value = 'BCD';
  handlers.handleInput(editingEvent('input', 'insertFromPaste'));

  expect(field.value).toBe('BCD');
  expect(control.setSelectionRange).not.toHaveBeenCalled();
});

it('S9 ignores a paste dispatched by a script', () => {
  const { field, handlers, host, control } = textareaFixture();
  field.maxlength = 3;
  field.maxlengthMode = 'hard';
  handlers.handlePaste(pasteEvent('ABCD', false));
  expect(control.value).toBe('');
  expect(field.value).toBe('');
  handlers.handleBlur(trustedEvent);
  expect(host.dispatchEvent).not.toHaveBeenCalled();
});

it('S2 S6 preserves the custom error when a fitted paste leaves the value unchanged', () => {
  const fixture = textareaFixture();
  const { field, handlers, control, internals } = fixture;
  field.maxlength = 3;
  field.maxlengthMode = 'hard';
  field.value = 'ABC';
  handlers.valueChanged();
  field.customError = 'Server rejected ABC';
  handlers.customErrorChanged();
  control.selectionEnd = 3;
  internals.setFormValue.mockClear();

  expect(pasteInto(fixture, 'ABCD', 'ABC').defaultPrevented).toBe(false);

  expect(control.value).toBe('ABC');
  expect(control.setCustomValidity).toHaveBeenLastCalledWith('Server rejected ABC');
  expect(internals.setFormValue).not.toHaveBeenCalled();
  expect([control.selectionStart, control.selectionEnd]).toEqual([3, 3]);
});

it.for([false, true])(
  'S9 S6 collapses an unchanged paste without input only if allowed (%s canceled)',
  (cancelled) => {
    vi.useFakeTimers();
    try {
      const { field, handlers, control } = textareaFixture();
      field.maxlength = 3;
      field.maxlengthMode = 'hard';
      field.value = 'ABC';
      handlers.valueChanged();
      control.selectionEnd = 3;
      handlers.handlePaste(pasteEvent('ABCD'));
      const before = editingEvent('beforeinput', 'insertFromPaste');
      handlers.handleBeforeInput(before);
      if (cancelled) before.preventDefault();

      vi.runAllTimers();

      expect(control.value).toBe('ABC');
      expect(control.setSelectionRange.mock.calls).toEqual(cancelled ? [] : [[3, 3]]);
    } finally {
      vi.useRealTimers();
    }
  },
);

it.for([
  ['user paste', undefined, 1],
  ['host replacement', 'XYZ', 0],
  ['host write of the current text', 'ABC', 1],
] as const)('S20 blur commits against the baseline after %s', ([, assigned, commits]) => {
  const fixture = textareaFixture();
  const { field, handlers, host, control } = fixture;
  field.maxlength = 3;
  field.maxlengthMode = 'hard';
  pasteInto(fixture, 'ABCD', 'ABC');
  expect(control.value).toBe('ABC');
  if (assigned !== undefined) {
    field.value = assigned;
    handlers.valueChanged();
    expect(control.value).toBe(assigned);
  }
  handlers.handleBlur({ isTrusted: false });
  expect(host.dispatchEvent).not.toHaveBeenCalled();
  handlers.handleBlur(trustedEvent);
  handlers.handleBlur(trustedEvent);
  expect(host.dispatchEvent).toHaveBeenCalledTimes(commits);
});

it('S13 S20 a same-value form reset leaves the next blur silent', () => {
  const { field, handlers, host, control, internals } = textareaFixture();
  host.getAttribute.mockReturnValue('A');
  field.value = 'B';
  handlers.valueChanged();
  control.value = 'A';
  handlers.handleInput(editingEvent('input', 'insertText'));

  field.formResetCallback();
  handlers.handleBlur(trustedEvent);

  expect(field.value).toBe('A');
  expect(internals.setFormValue).toHaveBeenLastCalledWith('A');
  expect(host.dispatchEvent).not.toHaveBeenCalled();
});

it('S6 computes minimum validity after a fitted edit and after a normalized host write', () => {
  const { field, handlers, control, internals } = textareaFixture();
  field.minlength = 3;
  field.maxlength = 3;
  control.value = 'AB';
  handlers.handleInput(editingEvent('input', 'insertText'));
  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ tooShort: true, tooLong: false }),
    'Enter at least 3 characters.',
    control,
  );
  field.value = 'A\r\nB';
  handlers.valueChanged();
  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ tooShort: false, tooLong: false }),
    '',
    control,
  );
  field.value = 'A\r\n';
  handlers.valueChanged();
  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ tooShort: true, tooLong: false }),
    'Enter at least 3 characters.',
    control,
  );
});

it('S6 preserves the browser minimum message and honors a localized host override', () => {
  const { field, handlers, control, internals } = textareaFixture();
  field.minlength = 3;
  control.value = 'AB';
  control.validity.tooShort = true;
  control.validationMessage = 'Escribe al menos 3 caracteres.';
  handlers.handleInput(editingEvent('input', 'insertText'));
  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ tooShort: true }),
    control.validationMessage,
    control,
  );
  field.errorText = 'Añade más texto.';
  handlers.valueChanged();
  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ tooShort: true }),
    field.errorText,
    control,
  );
});

it('S5 S6 localizes fitted-paste and assigned-draft errors in a Spanish form', () => {
  const fixture = textareaFixture();
  const { field, handlers, host, control, internals } = fixture;
  host.matches.mockImplementation((selector) => selector === ':lang(es)');
  field.maxlength = 3;
  field.minlength = 3;
  field.maxlengthMode = 'hard';

  pasteInto(fixture, 'AB😀', 'AB');

  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ tooShort: true }),
    'Escribe al menos 3 caracteres.',
    control,
  );
  field.value = 'ABCD';
  handlers.valueChanged();
  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ tooLong: true }),
    'Acorta el texto para ajustarte al límite de caracteres.',
    control,
  );
  field.maxlengthErrorText = 'El texto supera el límite.';
  handlers.valueChanged();
  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ tooLong: true }),
    field.maxlengthErrorText,
    control,
  );
  field.value = '';
  field.required = true;
  control.validity.valueMissing = true;
  handlers.valueChanged();
  expect(internals.setValidity).toHaveBeenLastCalledWith(
    expect.objectContaining({ valueMissing: true }),
    'Completa este campo.',
    control,
  );
});

it('S5 keeps an explicit maximum message verbatim in a Spanish form', () => {
  const { field, handlers, host, control, internals } = textareaFixture();
  host.matches.mockImplementation((selector) => selector === ':lang(es)');
  field.maxlength = 3;
  field.value = 'ABCD';

  for (const [maxlengthErrorText, expected] of [
    [
      'Shorten the text to fit the character limit.',
      'Shorten the text to fit the character limit.',
    ],
    ['  El texto supera el límite.  ', '  El texto supera el límite.  '],
    [' ', 'Acorta el texto para ajustarte al límite de caracteres.'],
    [undefined, 'Acorta el texto para ajustarte al límite de caracteres.'],
  ] as const) {
    field.maxlengthErrorText = maxlengthErrorText;
    handlers.valueChanged();
    expect(internals.setValidity).toHaveBeenLastCalledWith(
      expect.objectContaining({ tooLong: true }),
      expected,
      control,
    );
  }
});
