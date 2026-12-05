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
    handleBeforeInput(event: InputEvent): void;
    handleCompositionStart(event: Pick<CompositionEvent, 'isTrusted'>): void;
    handleCompositionEnd(event: Pick<CompositionEvent, 'isTrusted'>): void;
    handleInput(event: InputEvent): void;
    handleBlur(event: Pick<FocusEvent, 'isTrusted'>): void;
    valueChanged(): void;
    customErrorChanged(): void;
  };
  const view = new EventTarget();
  const host = {
    dispatchEvent: vi.fn(),
    getAttribute: vi.fn<(name: string) => string | null>(),
    setAttribute: vi.fn(),
    removeAttribute: vi.fn(),
    matches: vi.fn<(selector: string) => boolean>(),
  };
  const control = {
    ownerDocument: { defaultView: view },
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
  return { field, handlers, host, control, internals, view };
}

function editingEvent(
  inputType: string,
  data: string | null = null,
  isTrusted = true,
  type = 'input',
): InputEvent {
  return Object.assign(Object.defineProperty(new Event(type), 'isTrusted', { value: isTrusted }), {
    inputType,
    data,
  }) as InputEvent;
}

it.for([
  ['ABAB', 5, 4, 4, 0, 0, 'ABXABAB', 3, 'AABAB', 1],
  ['ABCD', 3, 0, 4, 0, 4, 'ABCXY', 5, 'ABC', 3],
] as const)(
  'S9 S10 fits an untruncated replacement of %s using the final selection',
  ([draft, maximum, firstStart, firstEnd, start, end, edited, caret, value, fittedCaret]) => {
    const fixture = textareaFixture();
    const { field, handlers, control, internals, view } = fixture;
    field.maxlength = maximum;
    field.maxlengthMode = 'hard';
    field.value = draft;
    handlers.valueChanged();

    control.selectionStart = firstStart;
    control.selectionEnd = firstEnd;
    const before = editingEvent('insertFromPaste', null, true, 'beforeinput');
    handlers.handleBeforeInput(before);
    view.dispatchEvent(editingEvent('insertText', null, false, 'beforeinput'));
    control.selectionStart = start;
    control.selectionEnd = end;
    view.dispatchEvent(before);
    applyBrowserPaste(fixture, edited, caret);

    expect(control.value).toBe(value);
    expect(field.value).toBe(value);
    expect(control.setSelectionRange).toHaveBeenCalledExactlyOnceWith(fittedCaret, fittedCaret);
    expect(internals.setFormValue).toHaveBeenLastCalledWith(value);
  },
);

it.for([
  ['A', 3, 1, 'Akya', 'Aきゃ', 'Aきゃ', []],
  ['ABAB', 5, 0, 'ABXYABAB', 'ABXABAB', 'AABAB', [[1, 1]]],
] as const)(
  'S8 S9 leaves provisional composition in %s alone and fits the committed text once',
  ([draft, maximum, start, provisional, committed, value, selectionChanges]) => {
    const { field, handlers, control, internals, host } = textareaFixture();
    field.maxlength = maximum;
    field.maxlengthMode = 'hard';
    field.value = draft;
    handlers.valueChanged();
    internals.setFormValue.mockClear();
    control.selectionStart = control.selectionEnd = start;

    handlers.handleCompositionStart(trustedEvent);
    control.value = provisional;
    control.selectionStart = control.selectionEnd = start + provisional.length - draft.length;
    const update = Object.assign(editingEvent('insertCompositionText'), { isComposing: true });
    const stop = vi.spyOn(update, 'stopPropagation');
    handlers.handleInput(update);

    expect(control.value).toBe(provisional);
    expect(control.setSelectionRange).not.toHaveBeenCalled();
    expect(field.value).toBe(draft);
    expect(internals.setFormValue).not.toHaveBeenCalled();
    expect(stop).toHaveBeenCalledOnce();

    control.value = committed;
    control.selectionStart = control.selectionEnd = start + committed.length - draft.length;
    handlers.handleInput(
      Object.assign(editingEvent('insertCompositionText'), { isComposing: true }),
    );
    handlers.handleCompositionEnd(trustedEvent);
    handlers.handleInput(editingEvent('insertCompositionText'));

    expect(control.value).toBe(value);
    expect(field.value).toBe(value);
    expect(control.setSelectionRange.mock.calls).toEqual(selectionChanges);
    expect(internals.setFormValue).toHaveBeenCalledExactlyOnceWith(value);
    expect(host.dispatchEvent).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ type: 'input', bubbles: true, composed: true }),
    );
  },
);

function applyBrowserPaste(
  { control, handlers }: ReturnType<typeof textareaFixture>,
  text: string,
  caret = text.length,
) {
  control.value = text;
  control.selectionStart = control.selectionEnd = caret;
  handlers.handleInput(editingEvent('insertFromPaste'));
}

it.for([
  ['native fit', 'ABC', []],
  ['different browser fit', 'ABCD', [[3, 3]]],
] as const)('S9 applies the accepted paste once with %s', ([, nativeText, selectionChanges]) => {
  const fixture = textareaFixture();
  const { field, control, internals } = fixture;
  field.maxlength = 3;
  field.maxlengthMode = 'hard';

  applyBrowserPaste(fixture, nativeText);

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

    field.maxlength = maximum;
    field.minlength = maximum + 1;
    control.value = result;
    control.selectionStart = control.selectionEnd = result.length;
    handlers.handleInput(editingEvent('insertFromPaste'));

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

    // An ancestor moves the selection from AB to CD before the browser edits.
    control.selectionStart = 2;
    control.selectionEnd = 4;
    control.value = native;
    control.selectionStart = control.selectionEnd = caret;
    handlers.handleInput(editingEvent('insertFromPaste'));

    expect(field.value).toBe(result);
    expect(control.value).toBe(result);
    expect(control.setSelectionRange.mock.calls).toEqual(selectionChanges);
    expect(internals.setFormValue).toHaveBeenLastCalledWith(result);
  },
);

it.for(['ABCXY', null])(
  'S9 S10 preserves the native correction of an over-limit draft with payload %s',
  (data) => {
    const { field, handlers, control, internals } = textareaFixture();
    field.maxlength = 3;
    field.maxlengthMode = 'hard';
    field.value = 'ABCD';
    handlers.valueChanged();
    control.selectionEnd = 4;

    control.value = 'ABC';
    control.selectionStart = control.selectionEnd = 3;
    const input = editingEvent('insertFromPaste', data);
    const stop = vi.spyOn(input, 'stopPropagation');
    handlers.handleInput(input);

    expect(control.value).toBe('ABC');
    expect(field.value).toBe('ABC');
    expect(control.setSelectionRange).not.toHaveBeenCalled();
    expect(stop).not.toHaveBeenCalled();
    expect(internals.setFormValue).toHaveBeenLastCalledWith('ABC');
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

    control.value = 'ABCXY';
    control.selectionStart = control.selectionEnd = 5;
    handlers.handleInput(editingEvent('insertFromPaste', data));

    expect(field.value).toBe('ABCX');
    expect(control.setSelectionRange).toHaveBeenCalledExactlyOnceWith(4, 4);
  },
);

it.for([
  ['ABCD', 'AXYBCD', 5, 3, 'AXBCD', 2],
  ['A\nB', 'AX\r\nY\nB', 5, 5, 'AX\n\nB', 3],
  ['AxyB', 'A😀💩B', 4, 5, 'A😀B', 3],
] as const)(
  'S9 fits only the browser insertion in %j',
  ([draft, native, max, caret, value, end]) => {
    const fixture = textareaFixture();
    const { field, handlers, control } = fixture;
    field.maxlength = max;
    field.maxlengthMode = 'hard';
    field.value = draft;
    handlers.valueChanged();

    applyBrowserPaste(fixture, native, caret);

    expect(field.value).toBe(value);
    expect(control.value).toBe(value);
    expect(control.setSelectionRange).toHaveBeenCalledExactlyOnceWith(end, end);
  },
);

it('S9 S20 does not apply an old paste fit after the host replaces the draft in beforeinput', () => {
  const { field, handlers, control } = textareaFixture();
  field.maxlength = 3;
  field.maxlengthMode = 'hard';
  field.value = 'A';
  handlers.valueChanged();
  control.selectionStart = control.selectionEnd = 1;

  field.value = 'B';
  handlers.valueChanged();
  control.value = 'BCD';
  handlers.handleInput(editingEvent('insertFromPaste'));

  expect(field.value).toBe('BCD');
  expect(control.setSelectionRange).not.toHaveBeenCalled();
});

it('S9 ignores an input dispatched by a script', () => {
  const { field, handlers, host, control } = textareaFixture();
  field.maxlength = 3;
  field.maxlengthMode = 'hard';
  control.value = 'ABCD';
  handlers.handleInput(editingEvent('insertFromPaste', null, false));
  expect(control.value).toBe('ABCD');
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

  applyBrowserPaste(fixture, 'ABC');

  expect(control.value).toBe('ABC');
  expect(control.setCustomValidity).toHaveBeenLastCalledWith('Server rejected ABC');
  expect(internals.setFormValue).not.toHaveBeenCalled();
  expect([control.selectionStart, control.selectionEnd]).toEqual([3, 3]);
});

it.for([
  ['user paste', undefined, 1],
  ['host replacement', 'XYZ', 0],
  ['host write of the current text', 'ABC', 1],
] as const)('S20 blur commits against the baseline after %s', ([, assigned, commits]) => {
  const fixture = textareaFixture();
  const { field, handlers, host, control } = fixture;
  field.maxlength = 3;
  field.maxlengthMode = 'hard';
  applyBrowserPaste(fixture, 'ABC');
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
  handlers.handleInput(editingEvent('insertText'));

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
  handlers.handleInput(editingEvent('insertText'));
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
  handlers.handleInput(editingEvent('insertText'));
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

  applyBrowserPaste(fixture, 'AB');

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
